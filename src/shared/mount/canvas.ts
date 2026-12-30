const STEP = 48 // pixels the view moves at one press of Shift and an arrow
const FRAME = 1000 / 60 // the milliseconds the two lines under this one are counted over
const GLIDE = 0.88 // what is left of its way, after that time, to a view that was let go: and so of its speed
const PRESS = 0.6 // and to a view that a button or a key sent somewhere: it is there in about 150 ms
/** How far one press of a button or a key zooms in, and `1 / ZOOM` out: the players and their handles zoom by it. */
export const ZOOM = 1.25
const NUDGE: Record<string, [x: number, y: number] | undefined> = {
  ArrowLeft: [-STEP, 0],
  ArrowRight: [STEP, 0],
  ArrowUp: [0, -STEP],
  ArrowDown: [0, STEP],
}

/**
 * The sign on the control that shows the whole drawing again, in a square of 24: four arrows that point out from the
 * middle to the corners, the sign of a view that takes in all there is, which icon sets call `maximize` or
 * `arrows-maximize`. One line, for the two players to draw as they draw their other signs.
 */
export const EXPAND =
  'M8 4.4 3 3l1.4 5M3 3l6.5 6.5M16 4.4 21 3l-1.4 5M21 3l-6.5 6.5M8 19.6 3 21l1.4-5M3 21l6.5-6.5M16 19.6 21 21l-1.4-5M21 21l-6.5-6.5'

/** A pointer can leave before the stage captures it, or another element can take capture during a drag. */
export function onPointerEnd(stage: HTMLElement, signal: AbortSignal, finish: (event: PointerEvent) => void) {
  for (const type of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'] as const) {
    stage.addEventListener(
      type,
      (event) => {
        // A touch transfers capture from the pressed shape to the stage as the drag begins.
        if (type === 'lostpointercapture' && event.target !== stage) return
        finish(event)
      },
      { signal },
    )
  }
}

/**
 * Whether a turn of the wheel zooms: with Ctrl or ⌘, and a pinch on a trackpad arrives as a wheel with Ctrl. Such a
 * wheel is the canvas's whatever its page keeps, and a player that hears a wheel asks the same, so the two say one thing.
 */
export const zooming = (event: WheelEvent) => event.ctrlKey || event.metaKey

/**
 * A scene the reader moves around in. `stage` holds the `<svg>`, and the part of the drawing on screen is its
 * viewBox: a pinch or Ctrl and the wheel zoom on the pointer, a drag moves the view, and so does the wheel alone
 * once the reader has zoomed or moved. While the whole drawing is in sight the wheel is left to the page, and so is
 * one finger that goes up or down, which the stylesheet of a player says with `touch-action`: a diagram in the
 * middle of an article must not stop a reader who is scrolling past it. `pans` says whether a press of the pointer
 * starts a drag of the view: a player keeps the presses it has another use for.
 * On a touch screen two fingers pinch, wherever they are: the view grows about the point between them and follows
 * it. A pinch must not turn a scene or move a shape as well, so a player hears of the first finger only, and no
 * longer of how it moves once a second one pinches with it: it listens to the stage after it has called `canvas`.
 * `start` is the part a reader had chosen before, when a diagram is mounted again.
 * `scrolls` is a page that keeps its scroll over the stage whatever the view, which it asks for with `scroll: 'page'`
 * of `mount`: the wheel alone is left to it always, and so is one finger that goes up or down, since the stage is
 * never marked as moved.
 *
 * The view is numbers: the part the reader chose, the frame of the whole drawing, and where the drawing is in the
 * window. A gesture works on those. It writes nothing to the page, and asks it one thing, where the drawing is,
 * when it names a point of the window. What the gestures of a frame come to is written once, when the browser is
 * about to draw: it lays the drawing out once a frame however many events came, a pinch among them, which is two
 * fingers and four changes of the view at a time. `scaled` is told how many pixels a unit of the drawing takes on
 * screen, and how many it takes with the whole drawing in sight, each time one of the two changes: a zoom, a stage of
 * another size, a drawing with another frame.
 *
 * A view does not always jump to where it is sent. A floor let go while it moves goes on the same way and slows
 * down, and a button or a key takes the view to the next zoom, or to the whole drawing, over a few frames. What a
 * pointer or the wheel holds follows it at once: the wheel of a trackpad glides by itself. A view on its way
 * stops where it is the moment a pointer lands or the wheel turns, and a reader who asked for less motion gets
 * none of it.
 */
export function canvas(
  stage: HTMLElement,
  pans: (event: PointerEvent) => boolean,
  signal: AbortSignal,
  start?: number[],
  scaled?: (scale: number, whole: number) => void,
  reduced = matchMedia('(prefers-reduced-motion: reduce)'),
  scrolls = false,
) {
  // the part of the drawing the reader chose, as a viewBox; none shows the whole drawing
  let box = start
  let held = false
  let shaping = false // a player is moving a shape, from `hold` to `release`: nothing pinches meanwhile
  let full = [0, 0, 0, 0] // the frame of the whole drawing, as `apply` last read it
  let edge = new DOMRect() // where the drawing is in the window, as the page last said
  let scale = 0 // what `scaled` was last told: the pixels of a unit of the drawing
  let fitted = 0 // and those of a unit with the whole drawing in sight
  let frame = 0 // the frame that will write the view, when one is waited for
  let lag: number[] | undefined // what is on screen while the view is on its way to `box`; none once it is there
  let keep = 0 // the part of that way a frame leaves it
  let sight: ((shown: number[]) => number[]) | undefined // what a camera holds the view to on that way: see `go`
  let then = 0 // when the frame before this one was
  let drift = [0, 0] // the pixels a pointer has moved the view by since that frame
  let speed = [0, 0] // and those of a millisecond in that frame
  const svg = () => stage.querySelector('svg')
  /**
   * Asks the page where the drawing is: the one thing a gesture asks of it. A canvas has written nothing since the
   * browser last laid the page out, so the page only answers.
   */
  const look = () => {
    edge = svg()?.getBoundingClientRect() ?? edge
  }

  /**
   * What is on screen: the chosen part, or the whole drawing, fitted in the stage and in the middle of it as the
   * browser fits a viewBox, which is more than that part where the stage has another shape.
   */
  const seen = () => {
    const [x, y, width, height] = box ?? full
    const k = Math.max(width / (edge.width || 1), height / (edge.height || 1)) // the units a pixel shows
    return [x + (width - edge.width * k) / 2, y + (height - edge.height * k) / 2, edge.width * k, edge.height * k]
  }
  /** A point of the window, in the units of the drawing as the next frame will show it. */
  const units = (x: number, y: number) => {
    look() // the page may have scrolled under the stage with no word of it
    const [left, top, width] = seen()
    const k = width / (edge.width || 1)
    return { x: left + (x - edge.left) * k, y: top + (y - edge.top) * k }
  }
  /**
   * Tells the player the pixels of a unit, to a thousandth, and those of a unit with the whole drawing in sight,
   * fitted in the stage on the side it has less room on, when either is no longer what it was last told.
   */
  const told = () => {
    // the first drawing of a player that listens: it is told before anyone sees it, and not a frame later
    if (scaled && !edge.width) look()
    const [now, whole] = [edge.width / (lag ?? seen())[2], Math.min(edge.width / full[2], edge.height / full[3])].map(
      (pixels) => Math.round(pixels * 1e3) / 1e3,
    )
    // a stage the page has not laid out yet has no scale
    if (!Number.isFinite(now) || !Number.isFinite(whole) || (now === scale && whole === fitted)) return
    scale = now
    fitted = whole
    scaled?.(now, whole)
  }
  /**
   * Puts the view on screen: the one place that writes it. A gesture waits for the next frame to call it; a player
   * calls it itself after every redraw, which brought a new `<svg>` or a drawing with another frame. A frame says
   * when it is, and takes a view that is on its way a part of it further.
   */
  const apply = (time?: number) => {
    cancelAnimationFrame(frame)
    frame = 0
    const drawing = svg()
    if (!drawing) return // a player that has not drawn yet
    drawing.dataset.whole ??= drawing.getAttribute('viewBox') ?? ''
    full = drawing.dataset.whole.split(' ').map(Number)
    if (time !== undefined) {
      // a frame that comes after a rest counts as one: a view sets off at its own pace, not by how long it waited
      const dt = time - then > 2 * FRAME ? FRAME : Math.max(time - then, 1)
      then = time
      speed = [drift[0] / dt, drift[1] / dt]
      drift = [0, 0]
      const to = seen()
      lag = lag?.map((value, i) => to[i] + (value - to[i]) * keep ** (dt / FRAME))
      // held by what a camera keeps on screen, the view is sent no further than where that holds it, and rests there
      // once nothing sends it on
      const held = lag && sight?.(lag)
      if (held?.some((value, i) => value !== lag?.[i])) box = lag = held
      // there, to half a pixel
      if (lag?.every((value, i) => Math.abs(to[i] - value) * edge.width < to[2] / 2)) lag = undefined
    }
    const shown = lag ?? box
    // the stylesheet gives a moved view every touch gesture: not over a page that keeps its scroll
    stage.toggleAttribute('data-moved', Boolean(shown) && !scrolls)
    drawing.setAttribute('viewBox', shown ? shown.map((value) => value.toFixed(1)).join(' ') : drawing.dataset.whole)
    told()
    if (lag) frame = requestAnimationFrame(apply)
  }
  /**
   * Keeps what is on screen where it is, for the frames to take it to wherever the view is sent next: each leaves
   * it `part` of the way. Not for a reader who asked for less motion, nor on a stage the page has not laid out yet.
   */
  const ease = (part: number) => {
    sight = undefined
    if (reduced.matches || !edge.width) return
    lag ??= seen()
    keep = part
  }
  /** Stops a view that is on its way where it is: the reader has taken it. */
  const stay = () => {
    if (lag) box = lag
    lag = undefined
    sight = undefined
  }
  // A change of preference can catch the view on its way, even after the pointer has left.
  reduced.addEventListener('change', stay, { signal })
  /** Shows the whole drawing again: over a few frames when a reader asked for it, at once when a gesture ends in it. */
  const fit = (eased?: boolean) => {
    if (eased) ease(PRESS)
    else lag = undefined
    box = undefined
    frame ||= requestAnimationFrame(apply)
  }
  /** Zooms by `factor` about a point of the window, or about the middle of what is on screen. */
  const zoom = (factor: number, x?: number, y?: number) => {
    if (!edge.width) look() // a press that came before the page said the size of the stage
    const at = x === undefined || y === undefined ? undefined : units(x, y)
    if (!at) ease(PRESS) // a button or a key, which name no point
    const [left, top, width, height] = seen()
    if (!width || !height) return
    // Fit takes the tighter side of the stage. A resize can leave the view beyond a limit already:
    // a press in that direction must never send it back the other way.
    const ratio = Math.min(width / full[2], height / full[3])
    const k = factor < 1 ? Math.max(factor, Math.min(1, ratio / 3)) : Math.min(factor, Math.max(1, ratio * 8))
    const [ax, ay] = at ? [at.x, at.y] : [left + width / 2, top + height / 2]
    box = [ax - (ax - left) / k, ay - (ay - top) / k, width / k, height / k]
    frame ||= requestAnimationFrame(apply)
  }
  /** Moves the view by a distance in pixels: the drawing goes the other way. */
  const move = (dx: number, dy: number) => {
    if (!edge.width) look()
    const [left, top, width, height] = seen()
    if (!width) return
    const k = width / edge.width
    box = [left + dx * k, top + dy * k, width, height]
    frame ||= requestAnimationFrame(apply)
  }

  stage.addEventListener(
    'wheel',
    (event) => {
      const zooms = zooming(event)
      if (!zooms && (scrolls || !box)) return
      event.preventDefault()
      stay()
      const lines = event.deltaMode === 1 ? 16 : 1 // a wheel that counts in lines
      if (zooms) zoom(Math.exp(-event.deltaY * lines * 0.01), event.clientX, event.clientY)
      else move(event.deltaX * lines, event.deltaY * lines)
    },
    { signal, passive: false },
  )
  // every pointer that is down on the stage, where it was last, and the one the player hears of: the first to land
  const down = new Map<number, { x: number; y: number }>()
  let lead: number | undefined
  let moves = false // what is down moves the view
  let pinched = false // two fingers have pinched since the first one landed
  let rest: number[] | undefined // the part on screen when the first one landed; none is the whole drawing
  stage.addEventListener(
    'pointerdown',
    (event) => {
      stay()
      // Forget stale presses before a new gesture. A mouse and a finger can both be primary, so keep
      // the first pointer while it is moving a shape.
      if (event.isPrimary && !shaping) down.clear()
      down.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (down.size === 1) {
        lead = event.pointerId
        pinched = false
        rest = box
        // the middle button always moves the view, whatever is under it
        moves = event.button === 1 || (event.button === 0 && pans(event))
        return
      }
      event.stopImmediatePropagation()
      // a shape that follows the first finger goes on doing so: a second finger changes nothing
      if (!shaping) moves = pinched = true
    },
    { signal },
  )
  stage.addEventListener(
    'pointermove',
    (event) => {
      const from = down.get(event.pointerId)
      if (pinched || (from && event.pointerId !== lead)) event.stopImmediatePropagation()
      if (!from || !moves || !event.buttons) return
      stage.setPointerCapture(event.pointerId)
      const to = { x: event.clientX, y: event.clientY }
      down.set(event.pointerId, to)
      const other = [...down.values()].find((point) => point !== to)
      if (!other) {
        move(from.x - to.x, from.y - to.y)
        drift = [drift[0] + from.x - to.x, drift[1] + from.y - to.y]
      } else {
        // the point between the two fingers stays between them, and the drawing grows by as much as they part
        move((from.x - to.x) / 2, (from.y - to.y) / 2)
        zoom(
          Math.hypot(to.x - other.x, to.y - other.y) / (Math.hypot(from.x - other.x, from.y - other.y) || 1),
          (to.x + other.x) / 2,
          (to.y + other.y) / 2,
        )
      }
    },
    { signal },
  )
  onPointerEnd(stage, signal, (event) => {
    if (!down.delete(event.pointerId)) return
    if (event.pointerId !== lead) event.stopImmediatePropagation()
    // A finger the browser takes to scroll the page has moved the view a little before it says so. The drawing
    // is whole again: left moved, it would keep the next finger from scrolling the page. Over a page that keeps its
    // scroll the browser takes a finger on any view, which goes back to where that finger found it.
    if (event.type === 'pointercancel' && event.pointerId === lead && !pinched && (scrolls || !rest)) {
      lag = undefined
      box = rest
      frame ||= requestAnimationFrame(apply)
    }
    // A floor let go while it was moving, three frames ago at most and faster than a hand that wobbles: the
    // view is sent as far as that speed takes it while a frame leaves it GLIDE of it, and goes there as slowly.
    // Now is read on the clock frames are handed, which `performance.now()` is not in a frame loaded lazily.
    else if (
      !reduced.matches &&
      event.type === 'pointerup' &&
      !down.size &&
      Number(document.timeline.currentTime) - then < 50 &&
      Math.hypot(...speed) > 0.2
    ) {
      ease(GLIDE)
      move((speed[0] * FRAME) / (1 - GLIDE), (speed[1] * FRAME) / (1 - GLIDE))
    }
  })
  apply()
  // The size of the stage is not a gesture's to ask: the page says it here, once it has laid the stage out, and
  // again when it changes. That is also when a drawing fitted in the stage takes other pixels for a unit.
  const sizes = new ResizeObserver(() => {
    look()
    told()
  })
  sizes.observe(stage)
  // a diagram mounted over this one must not find its view written by a frame this one was waiting for
  signal.addEventListener('abort', () => {
    cancelAnimationFrame(frame)
    sizes.disconnect()
  })

  return {
    apply,
    fit: () => fit(true),
    zoom,
    units,
    /**
     * Sends the view to a part of the drawing, each frame leaving it `part` of the way there: for a player that
     * moves the view itself, as a camera, and sends it somewhere else before it has arrived. `keeps` is told what the
     * stage would show at each frame of that way, as that frame is written, and says what it may show: what a camera
     * keeps on screen. It holds until the view is sent somewhere else, or the reader takes it.
     */
    go(to: number[], part: number, keeps?: (shown: number[]) => number[]) {
      ease(part)
      sight = keeps
      box = to
      frame ||= requestAnimationFrame(apply)
    },
    /** The keys of the view: `+` and `-` zoom, `0` shows everything, Shift and an arrow moves. True when it took one. */
    key(event: KeyboardEvent) {
      const nudge = event.shiftKey ? NUDGE[event.key] : undefined
      if (event.key === '+' || event.key === '=') zoom(ZOOM)
      else if (event.key === '-') zoom(1 / ZOOM)
      else if (event.key === '0') fit(true)
      else if (nudge) {
        ease(PRESS)
        move(...nudge)
      } else return false
      event.preventDefault()
      return true
    },
    /** Keeps the view where it is while the drawing under it changes shape, then lets it fit again. */
    hold() {
      shaping = true
      if (box) return
      box = seen()
      held = true
    },
    release() {
      shaping = false
      if (held) fit()
      held = false
    },
    /** The pixels of the stage, across and down, as the page last said them. */
    get size() {
      return [edge.width, edge.height]
    },
    /** The part the reader chose, to hand to the next mount; nothing while the whole drawing is shown. */
    get box() {
      return held ? undefined : box
    },
  }
}

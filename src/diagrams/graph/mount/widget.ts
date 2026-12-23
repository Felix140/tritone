import { abilities, type CanvasHandle, type Options, type SelectionHandle } from '../../../shared/diagram'
import { esc } from '../../../shared/escape'
import type { FoundIcon } from '../../../shared/icons'
import { canvas, EXPAND, onPointerEnd, ZOOM } from '../../../shared/mount/canvas'
import { claim, follow, handOver } from '../../../shared/mount/host'
import { UNIT, unproject } from '../render/project'
import { drawScene, renderSvg, tone } from '../render/svg'
import { shift } from '../shift'
import type { Camera, Graph, Scene, Vec3 } from '../types'
import { panelOf } from './panel'
import { widgetCss } from './styles'

const clamp = (value: number, [low, high]: [number, number]) => Math.min(high, Math.max(low, value))
const TURN: Record<string, [yaw: number, pitch: number] | undefined> = {
  ArrowLeft: [5, 0],
  ArrowRight: [-5, 0],
  ArrowUp: [0, -5],
  ArrowDown: [0, 5],
}
// what a press or a key landed on: the id of a node, or the place of a bar among the items of the scene
const pick = (target: EventTarget | null) => {
  const data = (target as Element).closest<HTMLElement>('[data-id],[data-bar]')?.dataset
  return data?.bar ? Number(data.bar) : data?.id
}
const find = (key: string | number) =>
  typeof key === 'number' ? `[data-bar="${key}"]` : `[data-id="${CSS.escape(key)}"]`

/**
 * Puts the interactive diagram in `host`: the scene, the panel of the selected node or bar and the group legend.
 * As a canvas the scene takes the room that is left, and the reader zooms, moves around in it and drags nodes: a
 * drag from a node moves that node, one from the floor or a bar turns the scene.
 * `base` is the scene as the model made it, and `places` how far the text says each moved node went from there.
 * `icons` are those the graph names that the page has: every turn and every zoom is drawn with them.
 */
export function mountScene(
  host: HTMLElement,
  graph: Graph,
  base: Scene,
  options: Options = {},
  places = new Map<string, Vec3>(),
  icons = new Map<string, FoundIcon>(),
) {
  const offsets = new Map(places)
  let scene = shift(graph, base, offsets)
  // on a floor a node slides and keeps its height; with none it moves in the plane of the screen
  const floor = base.items.some((item) => item.kind === 'slab')
  // the class is not `tritone`: that is the one run() looks for
  const on = { signal: claim(host, 'tritone-graph') }
  host.classList.toggle('tritone-canvas', Boolean(options.canvas))
  if (!document.getElementById('tritone-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="tritone-css">${widgetCss}</style>`)
  }

  // the angle and the framing a reader had before this text changed, when they still fit the scene
  const kept = options.view as { box?: number[]; camera?: Camera } | undefined
  const camera = {
    yaw: clamp(kept?.camera?.yaw ?? scene.camera.yaw, scene.yawRange),
    pitch: clamp(kept?.camera?.pitch ?? scene.camera.pitch, scene.pitchRange),
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let selected: string | number | undefined
  // What a page follows of the graph (see `SelectionSnapshot` in shared/diagram.ts): each selection publishes, and the
  // listeners hear of it once that turn is over
  const { publish, followed } = follow(on.signal, () => ({ selected: selected ?? null }))
  // what the panel says of a node: see `panelOf`
  const said = panelOf(graph, icons)

  const legend = graph.groups.map((g) => `<li class="${tone(graph, g.id)}"><i></i>${esc(g.label)}</li>`).join('')
  // the buttons that zoom and show the whole drawing, of a canvas whose page did not ask for none
  const framed = options.canvas && options.controls !== false
  let size = 1 // how many times as large as the drawing has them the labels of a canvas are: see `sized`
  const seen = () => ({ camera, selected, motion: !reduced.matches, labels: options.canvas ? size : undefined, icons })
  let drawing = drawScene(graph, scene, seen())
  host.innerHTML = `<div class="tritone-body"><div class="tritone-stage" tabindex="0" role="group" aria-label="3D diagram. Drag or use the arrow keys to rotate.">${renderSvg(graph, scene, seen(), drawing)}</div><div class="tritone-side"><div class="tritone-panel" aria-live="polite"></div><ul class="tritone-legend">${legend}</ul>${framed ? `<div class="tritone-ctl"><button type="button" data-do="fit" aria-label="Show the whole diagram" title="Show the whole diagram"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${EXPAND}"/></svg></button></div>` : ''}</div>${framed ? '<div class="tritone-zoom"><button type="button" data-do="out" aria-label="Zoom out">−</button><button type="button" data-do="in" aria-label="Zoom in">+</button></div>' : ''}</div>`
  const stage = host.querySelector<HTMLElement>('.tritone-stage')!
  const svg = stage.querySelector('svg')!
  const side = host.querySelector<HTMLElement>('.tritone-side')!
  const panel = host.querySelector<HTMLElement>('.tritone-panel')!
  /**
   * A label of a canvas is a size on the screen and not in the drawing: written 13.5 units tall, it is read at 11
   * pixels at least and 14 at most, whatever the zoom and the width of its place, and between the two it grows with
   * the drawing. When the size changes the labels are written again, the last thing in the drawing, each where it
   * then has room, and the shapes are left as they are.
   */
  const sized = (scale: number) => {
    const now = Math.min(14, Math.max(11, 13.5 * scale)) / (13.5 * scale)
    if (now === size) return
    size = now
    svg.lastElementChild!.outerHTML = drawing.label(size)
  }
  // a drag turns the scene, so the view moves with Shift held, the middle button or the wheel
  const view = options.canvas
    ? canvas(stage, (event) => event.shiftKey, on.signal, kept?.box, sized, reduced, options.scroll === 'page')
    : undefined

  const draw = () => {
    // every draw replaces the nodes and the bars: remember which one had the keyboard focus and give it back
    const focused = stage.contains(document.activeElement) ? pick(document.activeElement) : undefined
    // the <svg> itself stays, and with it the clock the packets run on
    drawing = drawScene(graph, scene, seen())
    svg.innerHTML = drawing.body
    // a node taken further out makes the whole drawing larger
    if (view) {
      svg.dataset.whole = drawing.viewBox
      view.apply()
    } else svg.setAttribute('viewBox', drawing.viewBox)
    if (focused !== undefined) svg.querySelector<SVGElement>(find(focused))?.focus()
  }

  reduced.addEventListener('change', draw, on)

  const describe = () => {
    const label = (id: string) => graph.nodes.find((n) => n.id === id)?.label ?? id
    const bar = typeof selected === 'number' ? base.items[selected] : undefined
    if (bar?.kind === 'bar') {
      // the links the bar counts, each as its two ends: a way to either node
      panel.innerHTML =
        `<p class="tritone-kicker ${tone(graph, bar.group)}"><i></i>${bar.edges.length} ${bar.edges.length === 1 ? 'link' : 'links'}</p>` +
        `<p class="tritone-title">${esc(bar.label)}</p>` +
        `<ul class="tritone-links">${bar.edges
          .map((i) => graph.edges[i])
          .map(
            (e) =>
              `<li><button type="button" data-id="${esc(e.from)}" aria-label="from ${esc(label(e.from))}"><b>${esc(label(e.from))}</b><span>→</span></button><button type="button" data-id="${esc(e.to)}" aria-label="to ${esc(label(e.to))}${e.label ? `: ${esc(e.label)}` : ''}"><b>${esc(label(e.to))}</b>${e.label ? `<span>${esc(e.label)}</span>` : ''}</button></li>`,
          )
          .join('')}</ul>`
      return
    }
    const node = graph.nodes.find((n) => n.id === selected)
    if (!node) {
      const bars = base.items.some((item) => item.kind === 'bar')
      panel.innerHTML = `<p class="tritone-hint">Select a node to read its notes and links${bars ? ', or a bar to read the links it counts' : ''}. Drag to rotate.${view ? ` Drag a node to move it. Pinch to zoom${options.scroll === 'page' ? '' : ', then scroll to move'}.` : ''}</p>`
      return
    }
    panel.innerHTML = said(node)
  }

  const select = (id?: string | number) => {
    selected = id
    draw()
    describe()
    publish()
  }

  let active:
    | {
        pointer: number
        x: number
        y: number
        yaw: number
        pitch: number
        pans: boolean
        // the node under the press, where it had been taken so far, and the press in the units of the drawing
        node?: { id: string; from?: Vec3; x: number; y: number }
      }
    | undefined
  let moved = false // the click after a drag must not select a node
  let queued = 0 // the frame that draws what a drag did, while one is waited for
  // a diagram mounted over this one, or none once the page let the element go, must find nothing drawn by it
  on.signal.addEventListener('abort', () => cancelAnimationFrame(queued))
  stage.addEventListener(
    'pointerdown',
    (e) => {
      const pans = Boolean(view) && (e.shiftKey || e.button === 1)
      const id = view && !pans && !e.button ? pick(e.target) : undefined
      const pressed = view?.units(e.clientX, e.clientY)
      moved = false
      active = {
        pointer: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        ...camera,
        pans,
        node: typeof id === 'string' && pressed ? { id, from: offsets.get(id), x: pressed.x, y: pressed.y } : undefined,
      }
    },
    on,
  )
  stage.addEventListener(
    'pointermove',
    (e) => {
      const drag = active
      if (!drag || drag.pointer !== e.pointerId || !e.buttons) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (!moved && Math.hypot(dx, dy) < 4) return // a click that wobbled is still a click
      moved = true
      if (drag.pans) return // the canvas is moving the view
      stage.setPointerCapture(e.pointerId)
      if (view && drag.node) {
        view.hold() // the frame of the drawing follows the nodes: it stays still until this one is let go
        const under = view.units(e.clientX, e.clientY)
        const by = unproject(camera, (under.x - drag.node.x) / UNIT, (under.y - drag.node.y) / UNIT, floor)
        // a quarter of a unit at a time, so nodes can be lined up by eye
        const to = (drag.node.from ?? [0, 0, 0]).map((value, k) => Math.round((value + by[k]) * 4) / 4) as Vec3
        if (to.some((value) => value)) offsets.set(drag.node.id, to)
        else offsets.delete(drag.node.id)
        scene = shift(graph, base, offsets)
      } else {
        camera.yaw = clamp(drag.yaw - dx * 0.3, scene.yawRange)
        camera.pitch = clamp(drag.pitch + dy * 0.3, scene.pitchRange)
      }
      queued ||= requestAnimationFrame(() => {
        queued = 0
        draw()
      })
    },
    on,
  )
  onPointerEnd(stage, on.signal, (e) => {
    if (active?.pointer !== e.pointerId) return
    const { node, pans, yaw, pitch } = active
    active = undefined
    // A finger the browser takes to scroll the page has turned the scene a little before it says so: the angle is
    // the one that finger found.
    if (e.type === 'pointercancel' && moved && !node && !pans) {
      Object.assign(camera, { yaw, pitch })
      if (!queued) draw()
    }
    if (!view || !node || !moved) return
    view.release()
    if (e.type !== 'pointerup') {
      // Scrolling or losing capture can interrupt a move already drawn in an earlier frame.
      if (node.from) offsets.set(node.id, node.from)
      else offsets.delete(node.id)
      scene = shift(graph, base, offsets)
      if (!queued) draw()
      return
    }
    // A place is a line of the text, written by whoever holds it: see `arrange`. Every node is given, `[]` for one at
    // its place
    const at = Object.fromEntries(graph.nodes.map((node) => [node.id, offsets.get(node.id) ?? []]))
    host.dispatchEvent(
      new CustomEvent('tritone:move', { bubbles: true, detail: { id: node.id, at, model: options.model } }),
    )
  })
  stage.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail) return
      const id = pick(e.target)
      select(id === selected ? undefined : id)
    },
    on,
  )
  host.addEventListener(
    'keydown',
    (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === 'Escape' && selected !== undefined) {
        e.preventDefault()
        // Only a link in the panel disappears. The other controls keep the keyboard.
        const back = panel.contains(e.target as Node) ? selected : undefined
        select()
        if (back !== undefined) svg.querySelector<SVGElement>(find(back))?.focus({ preventScroll: true })
        return
      }
      if (!stage.contains(e.target as Node) || view?.key(e)) return
      const id = pick(e.target)
      if (id !== undefined && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault()
        select(id === selected ? undefined : id)
        return
      }
      const turn = TURN[e.key]
      if (!turn) return
      e.preventDefault()
      camera.yaw = clamp(camera.yaw + turn[0], scene.yawRange)
      camera.pitch = clamp(camera.pitch + turn[1], scene.pitchRange)
      draw()
    },
    on,
  )
  side.addEventListener(
    'click',
    (e) => {
      if ((e.target as Element).closest('[data-do=fit]')) view?.fit()
      const id = pick(e.target)
      if (id === undefined) return
      select(id)
      // the button that was clicked is gone with the old panel: move the focus to the node it led to
      svg.querySelector<SVGElement>(find(id))?.focus({ preventScroll: true })
    },
    on,
  )
  // the two that zoom stand over the bottom right corner of the canvas, out of the side
  host.querySelector('.tritone-zoom')?.addEventListener(
    'click',
    (e) => {
      const act = (e.target as Element).closest<HTMLElement>('[data-do]')?.dataset.do
      if (act) view?.zoom(act === 'in' ? ZOOM : 1 / ZOOM)
    },
    on,
  )

  describe()
  // what a page does with the scene: see `SelectionHandle` in shared/diagram.ts, and `handOver`, which adds `destroy`
  // and stills every command once a later mount or `destroy` ends the player
  const handle = handOver(
    host,
    on.signal,
    Object.assign(
      {
        // a node by its id, a string, a bar by its place, a number, or none; what names neither changes nothing
        select(id?: string | number | null) {
          const known =
            id == null ||
            (typeof id === 'number' ? base.items[id]?.kind === 'bar' : graph.nodes.some((node) => node.id === id))
          if (known && (id ?? undefined) !== selected) select(id ?? undefined)
        },
        get view() {
          return { box: view?.box, camera: { ...camera } }
        },
      },
      // a canvas: what its buttons and keys do to the view
      view && { zoomIn: () => view.zoom(ZOOM), zoomOut: () => view.zoom(1 / ZOOM), fit: () => view.fit() },
    ),
    followed,
  )
  abilities.set(
    handle satisfies SelectionHandle & Partial<CanvasHandle>,
    view ? ['selection', 'canvas'] : ['selection'],
  )
  return handle
}

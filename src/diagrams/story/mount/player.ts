import { BEST } from '../../../advise'
import {
  abilities,
  type CanvasHandle,
  type ChoiceHandle,
  type Options,
  type PositionHandle,
  type SelectionHandle,
  type SelectionSnapshot,
  type StepHandle,
  type StepSnapshot,
} from '../../../shared/diagram'
import { esc } from '../../../shared/escape'
import type { FoundIcon } from '../../../shared/icons'
import { marked, marking } from '../../../shared/marks'
import { canvas, EXPAND, ZOOM, zooming } from '../../../shared/mount/canvas'
import { claim, type Followed, follow, handOver } from '../../../shared/mount/host'
import { CELL, moveActor } from '../layout'
import { lit, shot, TAIL, underway } from '../render/camera'
import { clip } from '../render/labels'
import {
  type Drawing,
  isometric,
  type Play,
  type Projection,
  renderStory,
  SHAPES,
  type StoryView,
  taking,
} from '../render/renderer'
import { type Actor, letter, type Message, type MessageKind, type Step, type Story } from '../types'
import { playerCss } from './styles'

// The signs on the round buttons, each one line drawn in a square of 24: a control says what it does in its label,
// for whoever does not see the sign, and in the words a pointer that waits on it is shown.
const sign = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`
const PAUSE = sign('M9 5v14M15 5v14')
const PLAY = sign('M8 5l11 7-11 7z')
const REPLAY = sign('M4 12a8 8 0 1 0 2.6-5.9M4 4v4.5h4.5')
// an eye, and the line across it once the words are put away
const EYE =
  'M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6z'
const FILM = 'M3 7h11v10H3zM14 10.5l7-3.5v10l-7-3.5'
const STOP = 'M7.5 7.5h9v9h-9z'
// three plates of the floor one over the other, as icon sets draw `layers`: every step of the story at once. Three
// parts and two lines read as a link to share, which this is not
const LINKS = 'M12 3 3 7.5l9 4.5 9-4.5zM3 12l9 4.5 9-4.5M3 16.5l9 4.5 9-4.5'
/**
 * What a frame leaves of the way between the camera of Motion and where it is sent, and between that and the shot
 * of the moment: the camera follows the shots twice removed, so it sets off slowly, and arrives slowly. It is about
 * half a second behind them.
 */
const CAMERA = 0.93
/**
 * The seconds that camera is behind the shots it follows, which it asks for that much ahead: it is then where the
 * shot of the moment is, as one message lands and the next leaves.
 */
const AHEAD = 0.45
/**
 * How near an edge of the stage what runs along a route may come while that camera has the view, as a part of the
 * stage: the camera is held to it, as the camera of a film is to its frame (`EDGE` in `film.ts`).
 */
const EDGE = 0.06
/** The milliseconds an actor takes to glide to where a drag stands it, and the routes that were there to fade. */
const LAND = 250
/** The seconds a film rests on the last shot of a step before it goes on to the next: the time to read the step. */
const REST = 3
/**
 * The pixels a label of a canvas is read at, at the least: smaller, from far, a name is a smudge that says nothing of
 * whose it is, and the stage leaves the names out, and the small details of the shapes, until a zoom brings them back.
 * A name of 4.4 pixels, a sample of eight actors on a phone, is still read, and one of 3 is not.
 */
const FAR = 4
/** The pixels a line of a card of a trail is written in, 17 units tall, under which its stage is far. */
const MAP = 5.5
/**
 * What the legend says of each kind of message a story uses, in this order, where the story gives it no words of its
 * own: what an arrow does in any story, a call to an API and its answer, an invoice and its payment, a brief and the
 * numbers a month later. The kinds are named for the same in the code, where they are classes: a reader is shown these
 * words, and never a class.
 */
const LEGEND: Record<MessageKind, string> = {
  goes: 'goes',
  returns: 'comes back',
  both: 'both ways',
  yes: 'yes',
  no: 'no',
}

/**
 * Where the actors of the story in an element stood before a reader moved any, and the story as that element last
 * told of it. Whoever holds the text writes what it is told into it and mounts the story again: a story that comes
 * back as it was told is the same one, moved, and its actors still have somewhere to go back to. `landing` is the
 * actor a reader had just let go of, how far from its cell in the units of the drawing, and when: it was gliding into
 * that cell, and the story mounted again goes on with the glide.
 */
const starts = new WeakMap<
  HTMLElement,
  { start: Record<string, Actor['at']>; told: string; landing?: { id: string; far: number[]; at: number } }
>()

/**
 * What another diagram hands the player with the story that is its drawing: the model `flat` of a graph hands it the
 * graph as a map (see `mapOf` in diagrams/graph/map.ts), and the player knows nothing of where it comes from. Its one
 * step plays for ever, as a picture with no step does, with every link in its colour, and no legend, since its routes
 * are no arrows of a story. A press on an actor that moves nothing, or Enter on it, picks it, and the side says `side`
 * of it, before any is picked `side()`: markup, written as it is, and a button of it that names an actor in `data-id`
 * picks that one. `css` is the rules of that markup, which the player puts in the page once. A story is handed nothing.
 */
export interface Handed {
  side: (id?: string) => string
  css: string
}

/**
 * Puts the story in `host` with its player: the scene with its controls, Back and Next under it with the steps
 * between them, the metrics and the narration. As a canvas the scene takes the room that is left, the reader moves
 * around in it and drags actors to other cells. `icons` are those the story names that the page has: every step is
 * drawn with them. `projection` is how the story is placed, drawn and seen: on the floor, or flat. `handed` is what
 * another diagram hands it with a map: see `Handed`.
 */
export function mountStory(
  host: HTMLElement,
  story: Story,
  options: Options = {},
  icons = new Map<string, FoundIcon>(),
  projection: Projection = isometric,
  handed?: Handed,
) {
  const steps = story.steps
  // The flows of a story that has them: the flow of each step, -1 where there are none, and the first step of a flow
  // with the one after its last
  const flows = story.flows ?? []
  const flowOf = steps.map((_, i) => flows.filter((flow) => flow.first <= i).length - 1)
  const span = (f: number) => [flows[f]?.first ?? 0, flows[f + 1]?.first ?? steps.length]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let motion = !reduced.matches
  // What a reader chose on a control of a canvas stays with the element, as a class of it, for the story mounted
  // there next: the scene alone, with the words put away, and Motion, which is only offered where things may move,
  // and not for a map that is handed in, whose one step a camera has nothing to follow through: its element keeps the
  // choice for the next story.
  // The clock gives an empty story one still drawing. There is no step for a film to advance to.
  const autoplay = Boolean(options.play && steps.length)
  let cine = !handed && Boolean(options.canvas) && motion && (autoplay || host.classList.contains('tritone-motion'))
  // Every link at once is such a choice too, or what the page asked for (`links`): everyone on the stage and every
  // route in the ink at every step, with the step playing over them. See `links` of a view. A map that is handed in
  // has every link, and leaves the choice to the next story.
  let wired = Boolean(handed) || Boolean(options.links) || host.classList.contains('tritone-links')
  let narrow = false
  let at = Math.min(Math.max(options.step ?? 0, 0), Math.max(steps.length - 1, 0))
  let size = 1 // how many times as large as the drawing has them the labels of a canvas are: see `sized`
  let asked = 1 // and how many times as large the screen asks for them, which the drawing may have no room for
  let ground: ((view: StoryView) => Drawing) | undefined
  let grounded = ''
  // The same layout serves every step until an actor moves, the view changes or a drag needs room.
  const prepare = (moving: boolean, kept?: number[][]) => {
    const shown = {
      step: at,
      narrow,
      loop: Boolean(handed),
      stream: Boolean(handed),
      motion: moving,
      endless: Boolean(options.canvas),
      labels: options.canvas ? size : undefined,
      large: options.canvas ? asked : undefined,
      filmed: cine,
      icons,
      kept,
      links: wired,
    }
    const of = JSON.stringify([story.actors.map((actor) => actor.at), kept, wired, cine, narrow, motion])
    if (of !== grounded) [ground, grounded] = [projection.ground(story, shown), of]
    return { shown, drawing: ground!(shown) }
  }
  // A saved cell may break a plate. Draw before taking the element, so a mistake leaves the last player live.
  // A trail has no saved cells and needs the width of its stage before it can draw its chart.
  let first = story.road ? undefined : prepare(motion)
  const on = { signal: claim(host, 'tritone-story') }
  host.classList.toggle('tritone-canvas', Boolean(options.canvas))
  host.classList.toggle('tritone-map', Boolean(handed))
  if (!document.getElementById('tritone-story-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="tritone-story-css">${playerCss}</style>`)
  }
  if (handed && !document.getElementById('tritone-side-css')) {
    document.head.insertAdjacentHTML('beforeend', `<style id="tritone-side-css">${handed.css}</style>`)
  }

  host.classList.toggle('tritone-bare', Boolean(options.canvas) && host.classList.contains('tritone-bare'))
  if (!handed) {
    host.classList.toggle('tritone-motion', cine)
    host.classList.toggle('tritone-links', wired)
  }
  // A page may ask for a film (`play`): Motion is on, and the story plays on by itself, each step into the next and
  // the last into the first. While it does, its scene takes no pointer: the wheel and a finger that land on it
  // scroll the page, as past a picture. It is the reader's from the moment they take it, with a press anywhere on
  // the player or with the keyboard: the scene answers again, and nothing changes under them any more. But for a
  // player the page asked for with no controls (`controls: false`), which draws none: a film only to watch, which
  // nothing a reader does takes, and which its page holds and lets play on with a button of its own (`hold`).
  let rolling = host.classList.toggle('tritone-film', cine && autoplay)
  const watch = host.classList.toggle('tritone-watch', options.controls === false)
  // A film only to watch, which nobody takes: less motion stops it, and with no control to start it again it plays on
  // once motion is allowed. Not one mounted for less motion, which its page shows still, with nothing to pause it, nor
  // one its page stopped (`stop`).
  let unattended = watch && rolling
  const take = () => {
    if (!watch) rolling = host.classList.toggle('tritone-film', false)
    publish()
  }
  // Reserve one cell per metric, as wide and tall as any of its values across all flows. The dash is the
  // value before the first set in a flow. Only the current value is read and animated.
  const values = new Map<string, Set<string>>()
  for (const step of steps) {
    for (const { metric, value } of step.set) {
      if (!values.has(metric)) values.set(metric, new Set(['—']))
      values.get(metric)!.add(value)
    }
  }
  const metrics = [...values]
  const counters = metrics.map(([metric, all]) => {
    const sizes = Array.from(all, (value) => `<span aria-hidden="true">${esc(value)}</span>`)
    return `<li><small>${esc(metric)}</small>${sizes.join('')}<b></b></li>`
  })
  // What the legend lists, in its order: the entries of the story's own that a message carries, as they are declared,
  // each a sign in its colour and its shape, then each arrow whose own sign runs along a route, in the order of
  // `LEGEND`. Each with the messages it is the sign of, for a step to say which of them travel in it: see `show`
  const own = story.entries ?? []
  const signs = [
    ...own.map((entry, i) => ({
      runs: (m: Message) => m.carries === entry.id,
      item: `<li class="k-${entry.tone} ${SHAPES[i][0]}"><svg viewBox="-8 -8 16 16" aria-hidden="true"><path d="${SHAPES[i][1]}"/></svg>${esc(clip(entry.label, 24))}</li>`,
    })),
    ...(Object.keys(LEGEND) as MessageKind[]).map((kind) => ({
      runs: (m: Message) => m.kind === kind && !own.some((entry) => entry.id === m.carries),
      item: `<li class="${kind}"><i></i>${esc(clip(story.legend?.[kind] ?? LEGEND[kind], 24))}</li>`,
    })),
    // a map that is handed in has no arrows of a story, and on a road one thing travels: neither has a legend
  ].filter(({ runs }) => !handed && !story.road && steps.some((step) => step.messages.some(runs)))
  // a story that has entries of its own says with its legend what travels at each step
  const follows = steps.some((step) => step.messages.some((m) => own.some((entry) => entry.id === m.carries)))
  let still = false // a step drawn at its end stays there when motion is allowed again
  let paused = false
  // what glides from one step to the next on a clock of its own, which a pause holds: the labels (see `relabel`) and
  // the plates that grow or shrink (see `show`), those of the drawing on the stage
  let glides: Animation[] = []
  let holding = false // whether the page holds the story: see `hold`
  let away = false // whether a film is out of sight, where it holds by itself
  let playback: StepSnapshot['playback'] = 'playing' // what the button that runs the step does: see `running`
  let most = 1 // the most `size` may be, which a canvas asks its drawing: see `most` of a drawing
  let fresh = false // while the drawing on the stage was written in this very turn
  let place: Drawing['place'] = () => [] // where the labels of that drawing go at another size
  let play: Play = { hops: [], runs: [], holds: [], group: [], who: [], cast: [], wait: 0, hop: 1, end: 0 } // and what a camera is told of the step it shows
  let ways: Drawing['ways'] = [] // and its routes, each with its two ends
  let feet: Drawing['feet'] = new Map() // and where each actor stands on it
  let hovered: string | undefined // the actor under a pointer that hovers, in a canvas
  let focused: string | undefined // the actor that has the keyboard, on a map that is handed in
  let picked: string | undefined // and the one a press or Enter picked there, which the side says
  let astray = false // whether an actor stands elsewhere than before the first drag: see `resetPositions`
  // What a page follows of the story (see `getSnapshot` of a handle), from what the player keeps: each change it makes
  // publishes, and the listeners hear of it once that turn is over. A map that is handed in says its one step, and
  // which actor is picked, `selected`, as a graph in space says its node
  const { publish, followed } = follow(on.signal, () => ({
    step: at,
    steps: steps.length,
    hasPrevious: at > 0,
    hasNext: at < steps.length - 1,
    playback,
    film: rolling,
    motion: cine,
    canSetMotion: Boolean(film) && motion,
    reducedMotion: !motion,
    bare: host.classList.contains('tritone-bare'),
    canSetBare: Boolean(alone),
    links: wired,
    canSetLinks: Boolean(wiring),
    canResetPositions: astray,
    ...(handed && { selected: picked ?? null }),
  }))
  let directing = 0 // the frame the camera of Motion waits for, while it follows a step
  let taken = false // whether the reader took the view from that camera, which then moves it no more until a step
  let shone = '' // who the clock of Motion lights, as the stage was last marked for it
  let watching = 0 // the timer of the button that runs the step, which says when the step has played all it has
  let aim: number[] = [] // where that camera is sent, which follows the shot of the moment
  let then = 0 // and when its last frame was
  // any other text, one the writer changed or another story, starts from its own places
  const before = starts.get(host)
  const start =
    before?.told === JSON.stringify(story)
      ? before.start
      : Object.fromEntries(story.actors.map((actor) => [actor.id, actor.at]))
  // mounted again after a control of the scene changed the text, the story leaves the keyboard on that control
  const control = host.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.do : ''

  const mark = (text: string) => marking(...marked(text), '<mark>', '</mark>')
  /**
   * The words of a step: where it is among the others, in its flow where the story has flows, its title, what is said
   * of it, the idea to keep. What a writer marked in what is said, `==like this==`, has the stroke of a marker.
   */
  const words = (step: Step | undefined, i: number) => {
    const [first, last] = span(flowOf[i])
    const where = flows.length
      ? `Flow ${letter(flowOf[i])} · Step ${i - first + 1} / ${last - first}`
      : `Step ${i + 1} / ${steps.length}`
    return (
      (steps.length > 1 ? `<p class="tts-count">${where}</p>` : '') +
      (step?.title ? `<div class="tts-step" role="heading" aria-level="3">${esc(step.title)}</div>` : '') +
      (step?.say ?? []).map((text) => `<p>${mark(text)}</p>`).join('') +
      (step?.idea ? `<div class="tts-idea"><small>Key idea</small>${mark(step.idea)}</div>` : '')
    )
  }
  const round = (does: string, label: string, d: string) =>
    `<button type="button" class="tts-btn" ${does} aria-label="${label}" title="${label}">${sign(d)}</button>`

  // The head of the story: its title, the line under it and the control of its flows. A map that is handed in has
  // none of them, and no head, which would be an empty patch over a canvas
  const head =
    story.title || story.subtitle || flows.length
      ? `<div class="tts-head"><div class="tts-title" role="heading" aria-level="2">${esc(story.title)}</div>${story.subtitle ? `<p class="tts-sub">${esc(story.subtitle)}</p>` : ''}${
          flows.length
            ? `<button type="button" class="tts-flow" data-do="flow" title="Choose a flow"><b></b><span>${flows.map((flow) => `<span>${esc(flow.title)}</span>`).join('')}</span>${sign('M6 9l6 6 6-6')}</button><ul class="tts-flows" popover aria-label="Flows">${flows
                .map((flow, f) => {
                  const [first, last] = span(f)
                  const count = `${last - first} step${last - first > 1 ? 's' : ''}`
                  return `<li><button type="button" data-flow="${f}"><b aria-hidden="true">${letter(f)}</b><span>${esc(flow.title)}</span>${flow.subtitle ? `<small>${esc(flow.subtitle)}</small>` : ''}<i>${count}</i></button></li>`
                })
                .join('')}</ul>`
            : ''
        }</div>`
      : ''

  // In the order a reader meets them: the controls of the scene, which stand in the top right corner of the player
  // whatever else is shown, the story, the scene, in a canvas the two buttons that zoom, which the stylesheet puts
  // low at the right edge, Back and Next with the steps between them, then the words for the step on screen. One
  // button runs the step: it pauses it, plays it on, and plays it again once it is over. The one that puts the
  // actors back is there once one was dragged. After Next, in a story where a message travels, the one that shows
  // every link at once. A map that is handed in plays for ever, and the button that runs it pauses it, where something
  // moves at all: where a reader asked for less motion nothing does, and it is not drawn. A narrow player shows them in
  // this order, so the two buttons a reader presses most are under the scene they change; a wide one puts the words
  // beside the scene.
  // Only the words change with the step, so only they are announced. The words of every step are also there
  // unseen, one over the other: the player is as tall as its longest step, and nothing under the words moves
  // when a step says less. A trail shows none of them, since the card of a station says them on the stage: they are
  // there for a screen reader alone, with no copy to give them a height. A step of the row between Back and Next is a
  // bar and nothing else: its title is the
  // name of its button, and what a pointer that waits on it is shown. The control of Motion holds its two signs,
  // the camera and the square that stops it, one over the other: the stylesheet shows the one that applies. A story
  // with flows has a control under its title, the flow on screen, which opens the list of its flows right after it:
  // the browser's own popover, which Escape closes and which gives the keyboard back to the control. The control holds
  // the title of every flow, one over the other, as the narration holds every step: it is as large as the longest, and
  // nothing moves from one flow to the next. Each flow of the list is a button with its letter, its title, its
  // subtitle and how many steps it has.
  host.innerHTML = `<div class="tts-body${story.road ? ' tts-trail' : ''}">
<div class="tts-ctl">${options.canvas ? `${!handed ? `<button type="button" class="tts-btn tts-motion" data-do="motion" aria-label="Motion"><i>${sign(FILM)}${sign(STOP)}</i><span>Motion</span></button>` : ''}<button type="button" class="tts-btn" data-do="bare"></button>${round('data-do="fit"', 'Show the whole diagram', EXPAND)}${round('data-do="reset" hidden', 'Put the actors back', 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11')}` : ''}<button type="button" class="tts-btn" data-do="play"${handed && !motion ? ' hidden' : ''}></button></div>
${head}
<ul class="tts-chips" aria-label="Metrics">${counters.join('')}</ul>
<ul class="tts-legend" aria-label="Legend">${signs.map(({ item }) => item).join('')}</ul>
<div class="tts-stage"></div>
${options.canvas ? `<div class="tts-zoom">${round('data-do="out"', 'Zoom out', 'M5 12h14')}${round('data-do="in"', 'Zoom in', 'M5 12h14M12 5v14')}</div>` : ''}
${
  steps.length > 1
    ? `<div class="tts-nav">${round('data-go="-1"', 'Previous step', 'M19 12H5m6-6-6 6 6 6')}<nav aria-label="Steps"><ol class="tts-steps">${steps.map((step, i) => `<li><button type="button" data-step="${i}" aria-label="Step ${i + 1}${step.title ? `: ${esc(step.title)}` : ''}" title="${esc(step.title)}"></button></li>`).join('')}</ol></nav><button type="button" class="tts-btn go" data-go="1">${sign('M5 12h14m-6-6 6 6-6 6')}</button>${!story.road && steps.some((step) => step.messages.length) ? `<button type="button" class="tts-btn" data-do="links">${sign(LINKS)}</button>` : ''}</div>`
    : ''
}
<div class="tts-side"><div aria-live="polite"></div>${steps.length > 1 && !story.road ? steps.map((step, i) => `<div aria-hidden="true">${words(step, i)}</div>`).join('') : ''}</div>
${steps.length > 1 && options.keys !== false ? `<p class="tts-keys">← → step · R replay · Space pause${options.canvas ? ' · + − zoom · 0 fit' : ''}</p>` : ''}</div>`
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const chart = story.road && options.model === 'flat'
  narrow = Boolean(chart && stage.clientWidth < 520)
  const chips = host.querySelector<HTMLElement>('.tts-chips')!
  const side = host.querySelector<HTMLElement>('.tts-side')!
  const said = side.firstElementChild!
  let told: string | undefined // the words beside the scene, as they were last written
  /**
   * Writes the words beside the scene where they are not already there. Those that follow the first come in, `turned`,
   * but for a reader who asked for less motion: the stylesheet says how. Words that do not change, as when a step is
   * played again, are left as they are.
   */
  const say = (html: string) => {
    if (html === told) return
    said.classList.toggle('turned', motion && told !== undefined)
    said.innerHTML = told = html
  }
  const run = host.querySelector<HTMLElement>('[data-do=play]')!
  const alone = host.querySelector<HTMLElement>('[data-do=bare]')
  const film = host.querySelector<HTMLElement>('[data-do=motion]')
  if (!motion) film?.remove()
  const reset = host.querySelector<HTMLElement>('[data-do=reset]')
  const wiring = host.querySelector<HTMLElement>('[data-do=links]')
  const rail = host.querySelector<HTMLElement>('.tts-steps')
  const legend = host.querySelectorAll<HTMLElement>('.tts-legend li')
  const [back, next] = host.querySelectorAll<HTMLButtonElement>('.tts-nav>button')
  const chooser = host.querySelector<HTMLButtonElement>('.tts-flow')
  const list = host.querySelector<HTMLElement>('.tts-flows')
  if (chooser && list) {
    chooser.popoverTargetElement = list
    // The list opens under the control, from its left edge where the window has the room: in the page and not in the
    // window, so it goes with the control when the page scrolls. It is in the browser's top layer, where nothing of the
    // player cuts it. It ends where the window does, above a scroll bar along its foot (`clientHeight`, which
    // `innerHeight` counts in), and scrolls past that, but is never shorter than two flows
    list.addEventListener(
      'beforetoggle',
      (event) => {
        if (event.newState !== 'open') return
        const { left, bottom } = chooser.getBoundingClientRect()
        list.style.setProperty('--x', `${left + scrollX}px`)
        list.style.setProperty('--y', `${bottom + scrollY + 6}px`)
        list.style.setProperty('--room', `${Math.max(document.documentElement.clientHeight - bottom - 14, 160)}px`)
      },
      on,
    )
  }
  /**
   * A label of a canvas is a size on the screen and not in the drawing: written 12 units tall, it is read at 11
   * pixels at least and 14 at most, whatever the width of its place and however far the reader zooms in, and between
   * the two it grows with the drawing. That holds as far as the drawing has room for its labels, `most` times as
   * large as it has them, which its drawing says: on the floor as large as no more names have to leave their shapes
   * than at its own size, twice at most, since the actors stand as far apart as labels of that first size need and a
   * name that went elsewhere would say nothing of whose it is; on a flat map as large as a name still stands in its
   * card. And a reader who zooms out from the whole drawing sees its labels shrink with it:
   * beside the drawing they are never larger than with the whole of it in sight, `whole` pixels to a unit, or from far
   * they would be all there is to see. Where that makes a label smaller than `FAR` pixels the stage is `far`: the
   * names are left out, but the one of the actor under a pointer, and so are the small details of the shapes, so the
   * plates and their titles are what a reader sees from far, and the names come as the reader zooms in. A map is told
   * besides the size the screen asks for whatever its drawing has room for, `large`: it writes the title of a zone in
   * no other that large, as far as its plate holds it, so a large map still names its parts from far, where the
   * titles of the zones in them are left out with the names. A detail is a
   * mark or a face in `bezel`, `display` or `led`, never a group in `bezel`: that is a part of the shape, the body of a
   * phone or the lid of a laptop. When the size changes every label on the stage is given its place again, and so is
   * the line from a label to its route; the rest of the drawing is left as it is, in the middle of what it plays. A
   * label that has to go around another one glides there, and its line with it, unless the drawing is new, which
   * nobody saw anywhere else, or the reader asked for less motion.
   */
  const sized = (scale: number, whole = scale) => {
    // The type and its station form a single callout on a trail, and zoom together. Where a line of a card would be
    // under `MAP` pixels nobody reads a card: the stage is far, and each station shows its sign in place of its card.
    if (story.road) {
      stage.classList.toggle('far', 17 * scale < MAP)
      return
    }
    const pixels = 12 * Math.max(scale, whole) // of a label as the drawing has it, no smaller than from the fitted view
    const large = Math.min(14, Math.max(11, pixels)) / pixels
    const now = Math.min(most, large)
    stage.classList.toggle('far', 12 * scale * now < FAR)
    if (now === size && large === asked) return
    ;[size, asked] = [now, large]
    const places = place(size, large)
    // a label that leaves the stage is no label of this drawing: see `relabel`
    stage.querySelectorAll<SVGElement>('.lead:not(.out),.pill:not(.out)').forEach((put, i) => {
      const [style, solid, when] = places[i]
      // a name or a title that waits to come, for the shape or the plate it comes with, goes on waiting: see `show`
      const wait = put.style.getPropertyValue('--tts-wait')
      const off = () => put.style.transform.match(/-?[\d.]+/g)?.map(Number) ?? []
      const was = off()
      put.setAttribute('style', style + (wait && `;--tts-wait:${wait}`))
      // The glide is what `relabel` writes, an offset on `translate` that shrinks to nothing, and no transition of
      // `transform`: while one runs Chrome draws the label without its `translate` and its `scale`, off its place.
      // So a line glides with its label as it will lie, its turn and its length the new ones from the first frame
      const [dx, dy] = off().map((to, axis) => (was[axis] - to) * Number(put.style.scale))
      if (!fresh && motion && Math.hypot(dx, dy) > 0.01)
        put.animate({ translate: [`${dx}px ${dy}px`, '0px 0px'] }, { duration: 180, easing: 'ease', composite: 'add' })
      // The patch of a label lets through what runs under it, for the seconds it is under the label where the label
      // now is: its animation is told them again, and goes on playing on the clock of the drawing
      const sheer = when && put.querySelector(':scope>rect>animate')
      if (!sheer || sheer.getAttribute('keyTimes') === when) return
      sheer.setAttribute('values', solid)
      sheer.setAttribute('keyTimes', when)
    })
  }
  /**
   * The actor under a pointer that hovers stands out, and so does what it is linked to: its name is written in the
   * paper on the ink and its contour is heavier, every route on the stage that ends on it is drawn in the ink, and
   * whoever is at the other end of none of them stands aside, dimmed, with its name. So a pointer that rests on an
   * actor says what can be taken and moved, and whom it talks to, which on a map of many links is what a reader
   * looks for. The stylesheet says what each class does. It marks the drawing that is on the stage: a drawing written
   * over it, at a step or as an actor is dragged, is marked again, and one the actor is not on, a step before it
   * comes, is marked for nobody. On a map that is handed in, the actor that has the keyboard is lit the same way, and
   * so is the one that is picked, which stays lit: a pointer that hovers wins over the keyboard, and both over the
   * pick. Every route of a map plays, so what runs along a route is marked with it there: a stream, which is known by
   * the line of its route as a route is.
   */
  const light = () => {
    const drawing = stage.querySelector('svg')
    if (!drawing) return
    const tokens = Array.from(drawing.querySelectorAll<SVGElement>('[data-actor]'))
    const pointed = [hovered, focused, picked].find((id) => tokens.some((token) => token.dataset.actor === id))
    // the line of a message is written the way it goes, so a route is known by its line from either end
    const mine = new Map(
      ways.flatMap(({ ends, d, back }) => (ends.includes(pointed!) ? [[d, ends] as const, [back, ends] as const] : [])),
    )
    const linked = new Set<string>()
    // a line that goes into its tip is no route of the stage any more
    for (const route of drawing.querySelectorAll('.route:not(.out)')) {
      const ends = mine.get(route.getAttribute('d')!)
      route.classList.toggle('over', Boolean(ends))
      for (const end of ends ?? []) linked.add(end)
    }
    if (handed) {
      for (const stream of drawing.querySelectorAll('.pkt'))
        stream.classList.toggle('over', mine.has(stream.getAttribute('d') ?? ''))
    }
    const names = drawing.querySelectorAll('.pill.name') // written in the order of the shapes
    tokens.forEach((token, i) => {
      const id = token.dataset.actor!
      for (const part of [token, names[i]]) {
        part?.classList.toggle('over', id === pointed)
        part?.classList.toggle('aside', pointed !== undefined && id !== pointed && !linked.has(id))
      }
    })
    drawing.classList.toggle('hover', pointed !== undefined)
  }
  /**
   * Picks the actor `id` on a map that is handed in, or lets the one picked go: it is lit, and stays lit (see `light`),
   * its token says it is pressed, and the side says what the map has to say of it, or of none.
   */
  const pick = (id?: string) => {
    picked = id
    for (const token of stage.querySelectorAll<SVGElement>('[data-actor]'))
      token.setAttribute('aria-pressed', String(token.dataset.actor === picked))
    light()
    say(handed!.side(picked))
    publish()
  }
  /**
   * Under Motion whoever plays in the round on the clock is lit, with its name, and a zone with the title of its plate:
   * see `lit` of the camera. The stage is marked when who is lit changes, and at no other frame. The stylesheet says
   * what it looks like: what an actor under a pointer has, with a glow in its colour, and a pointer that hovers wins.
   */
  const shine = (ids: string[]) => {
    const drawing = stage.querySelector('svg')
    if (!drawing || String(ids) === shone) return
    shone = String(ids)
    const names = drawing.querySelectorAll('.pill.name') // written in the order of the shapes
    drawing.querySelectorAll<SVGElement>('[data-actor]').forEach((token, i) => {
      for (const part of [token, names[i]]) part?.classList.toggle('lit', ids.includes(token.dataset.actor!))
    })
    for (const part of drawing.querySelectorAll<SVGElement>('[data-zone]')) {
      part.classList.toggle('lit', ids.includes(part.dataset.zone!))
    }
  }
  /**
   * The labels on the stage as a reader sees them, each with what it is, where its middle is in the drawing, and how
   * solid it is: nothing while it waits for its second, something as soon as it has begun to come. A name is known by
   * its actor, the title of a zone by its zone, a line from a label to its route by where it lies, which is all there
   * is of it, and any other label by its kind, which `pill` writes after `pill`, and its words. Those that leave the
   * stage are none of them.
   */
  const labelled = () => {
    const drawing = stage.querySelector('svg')
    const back = drawing?.getScreenCTM()?.inverse()
    if (!drawing || !back) return []
    const actors = Array.from(drawing.querySelectorAll<SVGElement>('[data-actor]'), (token) => token.dataset.actor)
    let names = 0 // written in the order of the shapes
    return Array.from(drawing.querySelectorAll<SVGGraphicsElement>('.lead:not(.out),.pill:not(.out)'), (label) => {
      const at = back.multiply(label.getScreenCTM() ?? undefined)
      let solid = 1
      for (let part: Element | null = label; part && part !== drawing; part = part.parentElement)
        solid *= Number(getComputedStyle(part).opacity)
      const kind = label.classList.item(1)
      const key = label.classList.contains('lead')
        ? `lead ${[at.a, at.b, at.c, at.d, at.e, at.f].map((value) => value.toFixed(1))}`
        : kind === 'name'
          ? `name ${actors[names++]}`
          : `${kind} ${label.dataset.zone ?? label.textContent}`
      return { label, key, x: at.e, y: at.f, solid }
    })
  }
  /**
   * From one step to the next, what the reader saw said stays said. A label that was on the stage and is on it
   * again from the first frame of the next drawing, as `labelled` knows them (a name, the title of a zone, or a note or
   * the label of a message the next step says too), glides from where it was to where the new drawing puts it, which
   * `settle` may have changed: an offset on its place that shrinks to nothing in 0.4 seconds, or as `timing` says, so
   * a canvas that places it again meanwhile still has it glide. Every other label the new drawing shows from its first frame comes in
   * (`in`), but a name and a title, which come with their shape and their plate. One that is not on the stage any more
   * is carried into the new drawing, as solid as it was and with none of the animations it had on the clock of the
   * drawing it leaves, and fades away (`out`): a title once its plate has waited for what stood on it, which `show`
   * says. It lies where labels lie, over the shapes and the routes and under the labels of the new drawing, so one that
   * comes where it was covers it as it comes; a name lies over them all, where the names stay in the order of the
   * shapes. What comes later in the step comes on its clock: see `write` in render/labels.ts.
   */
  const relabel = (was: ReturnType<typeof labelled>, timing = { duration: 400, easing: 'ease-in-out' }) => {
    const drawing = stage.querySelector('svg')!
    for (const { label, key, x, y, solid } of labelled()) {
      const twin = solid ? was.findIndex((old) => old.solid && old.key === key) : -1
      if (twin < 0) {
        if (solid && !label.matches('.name,.zone')) label.classList.add('in')
        continue
      }
      const [old] = was.splice(twin, 1)
      const [dx, dy] = [old.x - x, old.y - y]
      if (Math.hypot(dx, dy) > 0.5)
        glides.push(label.animate({ translate: [`${dx}px ${dy}px`, '0px 0px'] }, { ...timing, composite: 'add' }))
    }
    let labels = drawing.querySelector('.lead,.pill')
    while (labels && labels.parentNode !== drawing) labels = labels.parentElement
    for (const { label, solid } of was) {
      if (!solid) continue
      for (const smil of label.querySelectorAll('animate,animateTransform')) smil.remove()
      if (solid < 1) label.style.opacity = String(solid)
      // no longer a label of the scene, as a token that leaves is no longer an actor
      label.classList.remove('in', 'rest', 'lit')
      label.classList.add('out')
      label.addEventListener('animationend', () => label.remove(), { once: true })
      if (labels && !label.matches('.name')) labels.before(label)
      else drawing.append(label)
    }
  }
  /**
   * Writes the step on the stage, and keeps what places its labels again and what a camera follows. Under Motion
   * the step is given the time a camera needs, and the actors with no part in it stand back, dimmed with their names:
   * the eye goes to who is playing. `kept` is the cells an actor that is being dragged stood on: see `kept` of a view.
   */
  const draw = (moving: boolean, kept?: number[][]) => {
    still = !moving
    glides = []
    const { shown, drawing } = first ?? prepare(moving, kept)
    first = undefined
    place = drawing.place
    play = drawing.play
    // what a canvas alone asks, which the floor works out the first time
    if (view) most = drawing.most
    ways = drawing.ways
    feet = drawing.feet
    // on a map that is handed in, the actor that has the keyboard keeps it in the drawing written over this one
    const had =
      (handed && stage.contains(document.activeElement) && (document.activeElement as SVGElement).dataset) || {}
    stage.innerHTML = renderStory(story, shown, drawing)
    shone = ''
    if (handed) {
      // On a map that is handed in every actor is a button the keyboard reaches, which says its name and whether it is
      // picked, and the drawing is a group of them, no picture
      const names = new Map(story.actors.map((actor) => [actor.id, actor.label]))
      stage.querySelector('svg')!.setAttribute('role', 'group')
      for (const token of stage.querySelectorAll<SVGElement>('[data-actor]')) {
        token.tabIndex = 0
        token.setAttribute('role', 'button')
        token.setAttribute('aria-label', names.get(token.dataset.actor!)!)
        token.setAttribute('aria-pressed', String(token.dataset.actor === picked))
      }
      if (had.actor)
        stage.querySelector<SVGElement>(`[data-actor="${CSS.escape(had.actor)}"]`)?.focus({ preventScroll: true })
    }
    light()
    const cast = steps[at] ? taking(steps[at]) : []
    if (!cine || !cast.length) return
    const names = stage.querySelectorAll('.pill.name')
    stage.querySelectorAll<SVGElement>('[data-actor]').forEach((token, i) => {
      for (const part of [token, names[i]]) part?.classList.toggle('rest', !cast.includes(token.dataset.actor!))
    })
  }
  /**
   * The room of the stage a shot is told, where a label of the drawing's own size is still read at 11 pixels. A stage
   * the page has not laid out yet has no room to tell: every round is then held whole.
   */
  const room = () => view?.size.map((pixels) => (pixels * 12) / 11 || Number.POSITIVE_INFINITY)
  // what ran at the frame before: of which drawing, in which round, at which second, and how far from the edges of
  // the stage it was left, across and down, before it and after it, as parts of the stage
  let ran: { play: Play; round: number; t: number; near: number[][] } | undefined
  /**
   * What runs along a route stays on the stage while the camera of Motion has the view. That camera follows its shots
   * from behind, and comes to rest ahead of them: on a way longer than the stage shows, and around the end of a row
   * of a chart, what ran was past an edge of the stage for a few frames, and stayed there in a step paused then. And
   * it turns to the next round before this one has landed, and never opens as far as a shot that holds two rounds
   * apart does for a moment. So what the stage shows is held, as each frame is written, to what runs at that second
   * of the clock, and to where the next round sets off from as this one lands (`underway`): none of it comes nearer an
   * edge than `EDGE` of the stage, or than it was a frame before, so the camera goes along with it and is never sent
   * to it at once. Where that is further apart than the stage shows, two messages that play together or one that
   * lands far from where the next leaves, the stage shows as much more as holds it, the same part more across and
   * down, and then the camera closes again by itself. Nothing is asked for what was not on its way a frame before:
   * a round further on, another drawing, a clock set back, the first message of a step.
   */
  const onStage = (shown: number[]) => {
    const t = clock()
    const round = Math.floor((t - play.wait) / play.hop)
    const holds = underway(play, t)
    const was = ran?.play === play && ran.t <= t && round - ran.round < 2 ? ran.near : undefined
    ran = undefined
    if (!holds) return shown
    // how near each edge it may come, each way: nothing is asked of a frame with none before it
    const edges = holds.map((_, axis) => (was?.[axis] ?? [-Infinity, -Infinity]).map((room) => Math.min(EDGE, room)))
    const more = Math.max(
      1,
      ...holds.map(([low, high], axis) => (high - low) / (1 - edges[axis][0] - edges[axis][1]) / shown[axis + 2]),
    )
    const sizes = [shown[2] * more, shown[3] * more]
    // grown about its middle, then moved by what has all of it that far inside
    const starts = holds.map(([low, high], axis) => {
      const [before, after] = edges[axis].map((edge) => edge * sizes[axis])
      const start = shown[axis] - (sizes[axis] - shown[axis + 2]) / 2
      return Math.min(Math.max(start, high + after - sizes[axis]), low - before)
    })
    const near = holds.map(([low, high], axis) =>
      [low - starts[axis], starts[axis] + sizes[axis] - high].map((room) => room / sizes[axis]),
    )
    ran = { play, round, t, near }
    return [...starts, ...sizes]
  }
  /**
   * Motion: the view of the canvas is a camera, and it follows the step on screen. `shot` says what to look at
   * at each moment of the step: who plays in the round of that moment, held whole where the stage shows that much
   * with a label of the drawing's own size still read at 11 pixels, which is the room it is told here. At every
   * frame the place the camera is sent to goes a part of the way to the shot, starting from what is on screen, and
   * the view goes a part of the way to that place: so it never jumps, and it starts and ends a move slowly. That
   * leaves it `AHEAD` seconds behind, so the shot it is sent to is the one of that much later. It reads
   * the clock of the drawing, the one the messages run on, so a step that is paused holds its shot. Once the last
   * shot is reached, which is `TAIL` seconds after the last message has landed, it rests there. It lets go as soon
   * as the reader takes the view, with a pointer, the wheel, a key or a control, and takes it again at the next
   * step. A film rests `REST` seconds, on the same clock, and goes on to the next step. From the same second it
   * lights who plays (`shine`), to the end of the step, whoever has the view.
   */
  const direct = (time?: number) => {
    cancelAnimationFrame(directing)
    const drawing = stage.querySelector('svg')
    if (!cine || paused || !drawing) return
    const t = drawing.getCurrentTime()
    shine(lit(play, t))
    const end = play.hops.length ? play.wait + play.hops.length * play.hop + TAIL : 0
    // the reader has the view: who plays is still lit, and a film still goes on once its step and its rest are over
    if (taken) {
      if (rolling && t >= end + REST) show((at + 1) % steps.length)
      else if (t < end || rolling) directing = requestAnimationFrame(direct)
      return
    }
    const to = shot(play, t + AHEAD, room())
    const { x, y, width, height } = drawing.viewBox.baseVal
    // a frame that comes late counts as three at most: the camera does not leap after a rest
    const left = CAMERA ** Math.min(3, ((time ?? then) - then) / (1000 / 60))
    aim = time === undefined ? [x, y, width, height] : aim.map((value, i) => to[i] + (value - to[i]) * left)
    // on the clock frames are handed. `performance.now()` is not on it in a frame a page loaded lazily: it counts
    // from when the page put the frame in, and the next frame would seem to come that long before this one
    then = time ?? Number(document.timeline.currentTime)
    const there = t >= end && aim.every((value, i) => Math.abs(value - to[i]) < 0.5)
    view?.go(there ? to : aim, CAMERA, onStage)
    if (there && rolling && t >= end + REST) show((at + 1) % steps.length)
    else if (!there || rolling) directing = requestAnimationFrame(direct)
  }
  if (handed) {
    // On a map that is handed in, a press that moves nothing picks the actor it is on, or lets the one picked go: a
    // second press on it, or one on the floor. It moved nothing when the pointer went no more than 4 pixels before it
    // was let go, and no second finger came: anything more moved the view or an actor. Heard before the canvas, which
    // keeps a second finger to itself. The actor that has the keyboard is lit as one under a pointer that hovers is.
    let press: { x: number; y: number; id?: string } | undefined
    stage.addEventListener(
      'pointerdown',
      (event) => {
        const id = (event.target as Element).closest<SVGElement>('[data-actor]')?.dataset.actor
        press = event.isPrimary && !event.button ? { x: event.clientX, y: event.clientY, id } : undefined
      },
      on,
    )
    stage.addEventListener(
      'pointermove',
      (event) => {
        if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 4) press = undefined
      },
      on,
    )
    stage.addEventListener(
      'pointercancel',
      () => {
        press = undefined
      },
      on,
    )
    stage.addEventListener(
      'pointerup',
      (event) => {
        const id = press && press.id !== picked ? press.id : undefined
        if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) <= 4 && id !== picked) pick(id)
        press = undefined
      },
      on,
    )
    stage.addEventListener(
      'click',
      (event) => {
        const id = (event.target as Element).closest<SVGElement>('[data-actor]')?.dataset.actor
        if (event.detail === 0 && id !== undefined) pick(id === picked ? undefined : id)
      },
      on,
    )
    for (const type of ['focusin', 'focusout']) {
      stage.addEventListener(
        type,
        (event) => {
          focused =
            type === 'focusin'
              ? (event.target as Element).closest<SVGElement>('[data-actor]')?.dataset.actor
              : undefined
          light()
        },
        on,
      )
    }
  }
  const scrolls = options.scroll === 'page' // the page keeps its scroll over the stage, whatever the view: see `canvas`
  // a press on an actor is the start of its move; anywhere else it moves the view
  const view = options.canvas
    ? canvas(
        stage,
        (event) => Boolean(story.road) || !(event.target as Element).closest('[data-actor]'),
        on.signal,
        Array.isArray(options.view) ? options.view : undefined,
        sized,
        reduced,
        scrolls,
      )
    : undefined

  /** The second the clock of the drawing on screen is at: past `play.end` the step has played all it has. */
  const clock = () => stage.querySelector('svg')?.getCurrentTime() ?? 0
  /**
   * Whether the step on screen has played all it has, which is at once where nothing moves, and never for the step of a
   * map that is handed in, which plays for ever.
   */
  const over = () => still || (!handed && clock() >= play.end)
  /**
   * The one button that runs the step says what a press on it does now: pause the step, play it on from where it
   * stopped, or, once it has played all it has, play it again. While the step plays it looks at the clock again
   * when the step should be over, and at least once a second, as long as the clock goes on: in a page nobody draws
   * it stands still, and the step is never over. A timer, not a frame: a page may stand in for the frames.
   */
  const running = (before?: number) => {
    clearTimeout(watching)
    // what comes and what goes between two steps runs on the stylesheet's own clock: a pause holds it with the drawing's,
    // and a label that glides, which runs on a clock of its own
    stage.classList.toggle('paused', paused)
    for (const glide of glides)
      if (paused && glide.playState === 'running') glide.pause()
      else if (!paused && glide.playState === 'paused') glide.play()
    const time = clock()
    playback = paused ? 'paused' : over() ? 'ended' : 'playing'
    const does = playback === 'paused' ? 'Play' : playback === 'ended' ? 'Replay this step' : 'Pause'
    if (run.title !== does) {
      run.title = does
      run.setAttribute('aria-label', does)
      run.innerHTML = paused ? PLAY : does === 'Pause' ? PAUSE : REPLAY
    }
    if (does === 'Pause' && !handed && time !== before)
      watching = window.setTimeout(running, Math.min(play.end - time, 1) * 1000 + 20, time)
    publish()
  }
  /** And so do the one that puts the words away and the one of every link, and the one of Motion says whether it is on. */
  const chosen = () => {
    const bare = host.classList.contains('tritone-bare')
    const does = bare ? 'Show the words again' : 'Show the scene alone'
    alone?.setAttribute('aria-pressed', String(bare))
    alone?.setAttribute('aria-label', does)
    alone?.setAttribute('title', does)
    if (alone) alone.innerHTML = sign(bare ? `${EYE}M4 4l16 16` : EYE)
    const all = wired ? 'Show the links as the story reaches them' : 'Show every link at once'
    wiring?.setAttribute('aria-pressed', String(wired))
    wiring?.setAttribute('aria-label', all)
    wiring?.setAttribute('title', all)
    film?.setAttribute('aria-pressed', String(cine))
    film?.setAttribute('title', cine ? 'Stop Motion: show the whole drawing' : 'Motion: a camera follows each step')
    publish()
  }

  // The row of steps has a mark for each where they all fit. Where they do not it has two levels: the steps of the
  // group the reader is in, and one mark for each other group, twice as long as the mark of a step. A group is a run of
  // `BEST.steps` steps from the first, or of as many more as it takes for the row to hold it, or where none does, of
  // as many as leave the marks the most room, and the marks and the room between them shrink alike. In a story with
  // flows the groups are its flows, whatever room the row has: the steps of the flow on screen, each numbered in it,
  // and a mark for each other flow, named for it. The mark of a group is the button of its first step, so a press goes
  // there and the keyboard stays on it as the group opens. Nothing scrolls: from step to step the mark of the step on
  // screen moves, or a group opens.
  const marks = Array.from(host.querySelectorAll<HTMLElement>('[data-step]'))
  const row = () => {
    const room = rail?.clientWidth ?? 0
    // the least room a row of groups of `size` steps takes: 12 pixels a step, 24 a group, and 4 between two marks
    const need = (size: number) => (Math.ceil(steps.length / size) - 1) * 28 + size * 16 - 4
    const sizes = [steps.length, ...Array.from({ length: steps.length - BEST.steps }, (_, i) => BEST.steps + i)]
    const size = room
      ? (sizes.find((size) => need(size) <= room) ?? sizes.reduce((a, b) => (need(b) < need(a) ? b : a)))
      : steps.length
    const group = (i: number) =>
      flows.length ? span(flowOf[i]) : [i - (i % size), Math.min(i - (i % size) + size, steps.length)]
    const [open, end] = group(at)
    const needed = flows.length ? (flows.length - 1) * 28 + (end - open) * 16 - 4 : need(size)
    if (rail) rail.style.gap = room && needed > room ? `${(4 * room) / needed}px` : ''
    const held = document.activeElement
    for (const [i, mark] of marks.entries()) {
      const [first, last] = group(i)
      // a group of one step is that step, but for a flow
      const shut = first !== open && (flows.length > 0 || last - first > 1)
      const title = steps[i].title
      const flow = flows[flowOf[i]]
      const name = shut
        ? flow
          ? `Flow ${letter(flowOf[i])}: ${flow.title}`
          : `Steps ${first + 1} to ${last}`
        : `Step ${(flow ? i - first : i) + 1}${title ? `: ${title}` : ''}`
      mark.parentElement!.hidden = shut && i > first
      mark.parentElement!.classList.toggle('group', shut)
      mark.setAttribute('aria-label', name)
      mark.title = shut ? name : title
      if (i === at) mark.setAttribute('aria-current', 'step')
      else mark.removeAttribute('aria-current')
    }
    // a mark put away cannot keep the keyboard: the mark of the step on screen takes it
    if (held?.parentElement?.hidden && rail?.contains(held)) marks[at].focus()
  }

  const show = (index: number) => {
    const from = at
    at = Math.min(Math.max(index, 0), Math.max(steps.length - 1, 0))
    // a step shown plays, but in a film out of sight, which holds it until it is back
    paused = rolling && away
    holding = false
    taken = false
    // who stands on the stage before this step is drawn, and the plates of the zones they stand in: none, when the
    // story has just been mounted
    const before = new Map(
      Array.from(stage.querySelectorAll<SVGElement>('[data-actor]'), (token) => [token.dataset.actor, token]),
    )
    const under = new Map(
      Array.from(stage.querySelectorAll<SVGElement>('.plate[data-zone]'), (plate) => [plate.dataset.zone, plate]),
    )
    // and the heavy lines of messages that had landed, whole, with their tips: not one still growing, not one that
    // already goes into its tip, which goes with the drawing it is in, and not the way a condition does not take,
    // which is broken in dashes of its own
    const landed =
      motion && (!story.road || at < from)
        ? Array.from(stage.querySelectorAll<SVGPathElement>('.route.now:not(.no,.way,.out)')).filter(
            (line) => !line.childElementCount && line.checkVisibility({ opacityProperty: true }),
          )
        : []
    // and what ran along a line and stands on its end, or is still on its way, with where it is on the drawing: on
    // a road what walks is drawn again where it stands
    const drawn = stage.querySelector('svg')?.getScreenCTM()?.inverse()
    const stopped =
      motion && drawn && !story.road
        ? Array.from(stage.querySelectorAll<SVGGraphicsElement>('.pkt:not(.stream,.out)'))
            .filter((dot) => dot.checkVisibility({ opacityProperty: true }))
            .map((dot) => ({ dot, at: drawn.multiply(dot.getScreenCTM() ?? undefined) }))
        : []
    // and what is said on it, with where everyone stood, when another step is drawn: see `relabel`. A step played
    // again, or drawn again for a control or a drag, has its labels at once, as its actors are
    const [was, stood] = [motion && at !== from ? labelled() : [], feet]
    draw(motion)
    if (paused) stage.querySelector('svg')!.pauseAnimations()
    running()
    // From one step to another, an actor that comes grows out of its place on the floor, a little past its size
    // and back, and its name comes with it; one that leaves, when the reader goes back, shrinks into its place.
    // A zone that comes grows the same way from the middle of its plate, with its title, before what stands on it:
    // what comes waits a turn for each plate under it that comes too, so an outer zone grows first, and the turns
    // are its `--tts-wait`. One that leaves shrinks into the middle of its plate once what stood on it has shrunk, a
    // zone in it first. The line of a message that had landed goes into its tip, as the line of a message of the step
    // grows out of its tail on the clock of the drawing. Nothing of it at the first drawing, or for less motion; and of
    // the actors and the zones nothing when the same ones are drawn again.
    if (motion && before.size) {
      const drawing = stage.querySelector('svg')!
      const foot = (id: string) =>
        feet
          .get(id)!
          .map((value) => `${value.toFixed(1)}px`)
          .join(' ')
      const zones = new Map(story.zones.map((zone) => [zone.id, zone]))
      // how many of `zone` and the zones it is in come with this step
      const coming = (zone?: string): number => (zone ? Number(!under.has(zone)) + coming(zones.get(zone)!.in) : 0)
      const names = drawing.querySelectorAll<SVGElement>('.pill.name') // written in the order of the shapes
      drawing.querySelectorAll<SVGElement>('[data-actor]').forEach((token, i) => {
        const id = token.dataset.actor!
        if (before.delete(id)) return
        token.style.transformOrigin = foot(id)
        const wait = String(coming(story.actors.find((actor) => actor.id === id)!.zone))
        for (const part of [token, names[i]]) {
          part?.classList.add('in')
          part?.style.setProperty('--tts-wait', wait)
        }
      })
      // the plate and the title of a zone that comes
      for (const part of drawing.querySelectorAll<SVGElement>('[data-zone]')) {
        if (under.has(part.dataset.zone)) continue
        part.classList.add('in')
        part.style.setProperty('--tts-wait', String(coming(zones.get(part.dataset.zone!)!.in)))
      }
      // A plate that stays is as large as who stands on it now: it grows, or shrinks, from the plate it was. Both are
      // a rectangle of the floor, four corners each, so the one it was is this one through a matrix, about its middle
      for (const plate of drawing.querySelectorAll<SVGElement>('.plate[data-zone]')) {
        const [was, now] = [under.get(plate.dataset.zone)?.getAttribute('d'), plate.getAttribute('d')]
        if (!was || !now || was === now) continue
        const [o, p] = [was, now].map((d) => d.match(/-?[\d.]+/g)!.map(Number))
        const [e, f] = [p, o].map((c) => [c[2] - c[0], c[3] - c[1], c[6] - c[0], c[7] - c[1]])
        const det = e[0] * e[3] - e[2] * e[1]
        if (o.length !== 8 || p.length !== 8 || !det) continue
        const matrix = [
          f[0] * e[3] - f[2] * e[1],
          f[1] * e[3] - f[3] * e[1],
          f[2] * e[0] - f[0] * e[2],
          f[3] * e[0] - f[1] * e[2],
        ].map((value) => value / det)
        const far = [(o[0] + o[4] - p[0] - p[4]) / 2, (o[1] + o[5] - p[1] - p[5]) / 2]
        // on a clock of its own, which a pause holds with the labels that glide
        glides.push(
          plate.animate(
            { transform: [`translate(${far[0]}px,${far[1]}px) matrix(${matrix},0,0)`, 'none'] },
            { duration: 400, easing: 'ease-in-out' },
          ),
        )
      }
      for (const [id, token] of before) {
        // no longer an actor of the scene: nothing takes it, and it goes when it has shrunk
        token.removeAttribute('data-actor')
        token.setAttribute('class', token.getAttribute('class')!.replace(/ (in|rest|lit)\b/g, ''))
        token.style.transformOrigin = foot(id!)
        token.classList.add('out')
        token.addEventListener('animationend', () => token.remove(), { once: true })
        drawing.append(token)
      }
      // A zone that leaves waits a turn for what stood on it, and one more than any zone in it that leaves. Its plate
      // lies on the floor where it was, over the plates that stay, none of which is in it, and under all the rest
      const laid = new Set(Array.from(drawing.querySelectorAll<SVGElement>('.plate'), (plate) => plate.dataset.zone))
      const gone = (id: string): number => {
        const inside = story.zones.filter((zone) => zone.in === id && under.has(zone.id))
        return 1 + Math.max(0, ...inside.map((zone) => gone(zone.id)))
      }
      let floor = [...drawing.querySelectorAll('.floor,.plate')].at(-1)!
      for (const [id, plate] of under) {
        if (laid.has(id)) continue
        // no longer a zone of the scene, as a token that leaves is no longer an actor
        plate.removeAttribute('data-zone')
        plate.classList.remove('in')
        plate.classList.add('out')
        plate.style.setProperty('--tts-wait', String(gone(id!)))
        // and its title goes as it shrinks: see `relabel`
        was.find(({ key }) => key === `zone ${id}`)?.label.style.setProperty('--tts-wait', String(gone(id!)))
        plate.addEventListener('animationend', () => plate.remove(), { once: true })
        floor.after(plate)
        floor = plate
      }
      // A line that had landed goes into its tip, from its tail, as it grew, and is gone: under the shapes, as every
      // line is. A message that goes runs from who sends it to who gets it, so its line does too
      let shapes = drawing.querySelector('.token')
      while (shapes && shapes.parentNode !== drawing) shapes = shapes.parentElement
      const journey = story.road && drawing.querySelector('.journey')
      for (const line of landed) {
        line.setAttribute('pathLength', '1')
        line.classList.add('out')
        line.addEventListener('animationend', () => line.remove(), { once: true })
        if (journey) journey.append(line)
        else if (shapes) shapes.before(line)
        else drawing.append(line)
      }
      // and what stood on the end of a line goes after it, where it stood: over the shapes and under every label
      let labels = drawing.querySelector('.lead,.pill')
      while (labels && labels.parentNode !== drawing) labels = labels.parentElement
      const thin = Array.from(drawing.querySelectorAll<SVGPathElement>('path.route:not(.now,.out)'), (line) => {
        const d = line
          .getAttribute('d')!
          .match(/-?[\d.]+/g)!
          .map(Number)
        return { line, ends: { 'marker-start': d.slice(0, 2), 'marker-end': d.slice(-2) } }
      })
      for (const { dot, at } of stopped) {
        for (const smil of dot.querySelectorAll('animateMotion')) smil.remove()
        dot.setAttribute('transform', `matrix(${[at.a, at.b, at.c, at.d, at.e, at.f]})`)
        dot.classList.add('out')
        dot.addEventListener('animationend', () => dot.remove(), { once: true })
        if (labels) labels.before(dot)
        else drawing.append(dot)
        // No dot is drawn over a tip: the drawing it left had the tip off the thin line of every route that ends
        // where it stands, and this one has it there from its start. So it is off those lines until the dot has gone:
        // those that end under the dot, which may still be on its way in, a little short of the end
        const { width, height } = dot.getBBox()
        for (const { line, ends } of thin) {
          for (const [end, [x, y]] of Object.entries(ends)) {
            if (Math.hypot(x - at.e, y - at.f) > Math.max(width, height) / 2) continue
            line.style.setProperty(end, 'none', 'important')
            dot.addEventListener('animationend', () => line.style.removeProperty(end), { once: true })
          }
        }
      }
    }
    // a canvas is as tall as its drawing asks at the width it has: the stylesheet reads the shape of the drawing
    const whole = stage.querySelector('svg')!.viewBox.baseVal
    stage.style.setProperty('--tts-shape', String(whole.height / whole.width))
    // There once an actor stands where it did not, in a canvas, where a reader drags: a press puts every one back, and
    // the button goes. The keyboard that was on it stays in the player. A page follows it as `canResetPositions`
    astray = Boolean(view) && story.actors.some((actor) => String(actor.at) !== String(start[actor.id]))
    if (!astray && reset && document.activeElement === reset) host.focus({ preventScroll: true })
    reset?.toggleAttribute('hidden', !astray)

    // A metric keeps the last value any step up to this one gave it, in its flow where the story has flows: a flow is a
    // walk of its own. The control says the flow on screen, and so does the list it opens. A value that changes comes
    // in, `came`, but at the first drawing and for less motion: the stylesheet says how, and how one the step gives
    // eases into the ink
    const [first] = span(flowOf[at])
    metrics.forEach(([metric], i) => {
      const value =
        steps
          .slice(first, at + 1)
          .flatMap((s) => s.set.filter((set) => set.metric === metric))
          .pop()?.value ?? '—'
      const chip = chips.children[i]
      chip.classList.toggle('is-new', Boolean(steps[at]?.set.some((set) => set.metric === metric)))
      const shown = chip.lastElementChild!
      if (shown.textContent === value) return
      const now = document.createElement('b')
      now.textContent = value
      if (motion && shown.textContent) now.className = 'came'
      shown.replaceWith(now)
    })
    chips.hidden = !metrics.length
    if (chooser && list) {
      const f = flowOf[at]
      chooser.firstElementChild!.textContent = letter(f)
      for (const [i, title] of Array.from(chooser.querySelectorAll<HTMLElement>('span>span')).entries())
        title.ariaHidden = i === f ? null : 'true'
      chooser.setAttribute('aria-label', `Flow ${letter(f)} of ${flows.length}: ${flows[f].title}`)
      for (const item of list.querySelectorAll<HTMLElement>('[data-flow]'))
        item.setAttribute('aria-current', String(Number(item.dataset.flow) === f))
    }
    // In a story with entries of its own the legend says what travels in the step on screen: an entry or an arrow no
    // message of the step runs is at rest. A step that plays no message has none at rest, as a step nobody takes part
    // in has nobody dimmed; and a story with no entry keeps its legend whole at every step
    const travel = follows ? (steps[at]?.messages ?? []) : []
    legend.forEach((item, i) => {
      item.classList.toggle('rest', travel.length > 0 && !travel.some(signs[i].runs))
    })

    row()

    say(handed ? handed.side(picked) : words(steps[at], at))
    // with nothing to say there is no column for it: the scene takes its room
    side.hidden = !said.firstChild
    // the view last, once the stage has the room this step leaves it: a canvas is told the size of its labels from it
    fresh = true
    view?.apply()
    // A tall column fitted into a phone canvas would shrink its text to a few pixels. Frame the
    // current leg when entering a step; the fit control still opens the entire chart.
    if (narrow && !cine && (from !== at || (!before.size && !options.view))) view?.go(play.group, 0)
    fresh = false
    // once the labels have the places of the new drawing, at the size it is shown at, and where everyone stands where
    // they stood: a drawing in which an actor stands elsewhere, as a map that closes once a key moves on during a drag,
    // has its labels at once, as its actors are
    if (was.length && [...feet].every(([id, foot]) => String(foot) === String(stood.get(id)))) relabel(was)
    // a step drawn while the story is paused, as in a film out of sight, starts held: `running`, above, held what
    // glided then, before this step made its own
    if (paused) for (const glide of glides) glide.pause()
    direct()

    if (!next) return
    const after = steps[at + 1]
    // read before a button is turned off: some browsers, the Chromium 150 of VS Code among them, take the
    // keyboard from a button the moment it is, and it would be found on the page
    const held = document.activeElement
    back.disabled = !at
    next.disabled = !after
    // the name of the step it leads to, or of the flow it leads to from the last step of one: for whoever does not see
    // the arrow, and under a pointer that waits on it
    const leads = !after
      ? 'The end'
      : flowOf[at + 1] !== flowOf[at]
        ? `Next flow: ${flows[flowOf[at + 1]].title}`
        : `Next step${after.title ? `: ${after.title}` : ''}`
    next.setAttribute('aria-label', leads)
    next.title = leads
    // a button that no longer applies cannot keep the keyboard: the other one takes it
    if (held instanceof HTMLButtonElement && held.disabled && host.contains(held)) (at ? back : next).focus()
  }
  /**
   * Back and Next, their keys and the commands of a page: one step, and none past either end, where the drawing, its
   * clock and a pause stay as they are. Showing the step on screen again is Replay's, and its key's.
   */
  const go = (by: number) => {
    if (steps[at + by]) show(at + by)
  }

  /**
   * Whoever holds the text is told where every actor now stands, `[]` for one with no place of its own, and which
   * one was dragged: see `arrange`. The story is remembered as it was told, to know it when it comes back as text,
   * with the actor that is `landing` in its cell as it is told, if one is.
   */
  const tell = (id?: string, landing?: { id: string; far: number[]; at: number }) => {
    starts.set(host, { start, told: JSON.stringify(story), landing })
    const cells = Object.fromEntries(story.actors.map((actor) => [actor.id, actor.at ?? []]))
    host.dispatchEvent(
      new CustomEvent('tritone:move', { bubbles: true, detail: { id, at: cells, model: options.model } }),
    )
  }
  /**
   * Every actor back where it stood before the first drag, for Put the actors back and for the page alike: the step
   * stays, and so does the keyboard, and whoever holds the text is told, with no actor dragged. With every actor in
   * its place, or one a pointer holds, it changes nothing and tells nobody.
   */
  const resetPositions = () => {
    if (!astray || moving) return
    for (const actor of story.actors) actor.at = start[actor.id]
    show(at)
    tell()
  }

  const togglePause = () => {
    const svg = stage.querySelector('svg')
    if (!svg) return
    paused = !paused
    if (paused) svg.pauseAnimations()
    else svg.unpauseAnimations()
    running()
    direct()
  }
  // A choice of the reader, the scene alone, every link at once or Motion, is turned on or off by its control, a key
  // and a command of the page alike, where the player offers it: see `canSetBare`, `canSetLinks` and `canSetMotion`.
  // The value it has already changes nothing, nor does one that is not `true` or `false`.
  const choosing = (offered: unknown, now: boolean, on: unknown) =>
    Boolean(offered) && typeof on === 'boolean' && on !== now
  const setBare = (on: boolean) => {
    if (!choosing(alone, host.classList.contains('tritone-bare'), on)) return
    host.classList.toggle('tritone-bare', on)
    // the words put away take the keyboard they had with them, to the player, and close the list of the flows
    if (on && host.contains(document.activeElement?.closest('.tts-head,.tts-side') ?? null)) {
      list?.hidePopover()
      host.focus({ preventScroll: true })
    }
    chosen()
  }
  const setLinks = (on: boolean) => {
    if (!choosing(wiring, wired, on)) return
    // the step plays again over the whole wiring, or as the story had reached it: whoever comes grows, as at a step
    wired = host.classList.toggle('tritone-links', on)
    chosen()
    show(at)
  }
  const setMotion = (on: boolean) => {
    if (!choosing(film && motion, cine, on)) return
    cine = host.classList.toggle('tritone-motion', on)
    // Off, a film ends for good, as when its page stops it, but on the step on screen: it was Motion going on by
    // itself. A step a film held out of sight plays on, but where its page holds it
    if (!cine && rolling) {
      rolling = host.classList.toggle('tritone-film', false)
      unattended = false
      hold(holding)
    }
    chosen()
    // on, the step plays again with its camera; off, the whole drawing is back, and nobody stands dimmed
    if (cine) show(at)
    else {
      cancelAnimationFrame(directing)
      shine([])
      // a trail under Motion leaves out the cards ahead of its walk: its step is written again, whole, and held where
      // its page holds it
      if (story.road) {
        const held = holding
        show(at)
        hold(held)
      }
      view?.fit()
    }
  }
  /**
   * Zooms in, `in`, out, `out`, or shows the whole drawing, `fit`, for a button and a command of the page alike: the
   * view is the reader's from here to the next step, which a camera of Motion takes it again at.
   */
  const framed = (how?: string) => {
    taken = true
    if (how === 'fit') view?.fit()
    else view?.zoom(how === 'in' ? ZOOM : 1 / ZOOM)
  }
  /** The page holds the story, `true`, or lets it play on: see `hold` of `StepHandle` in shared/diagram.ts. */
  const hold = (on: boolean) => {
    holding = on
    if (paused !== (on || (rolling && away))) togglePause()
  }

  host.addEventListener(
    'click',
    (event) => {
      take()
      const button = (event.target as Element).closest<HTMLButtonElement>('button')
      if (!button || button.disabled || button.ariaDisabled === 'true') return
      if (button.dataset.id !== undefined && handed) {
        // a link of the side picks the actor at its other end: the button is gone with the side it was in, so the
        // keyboard goes to that actor
        pick(button.dataset.id)
        stage
          .querySelector<SVGElement>(`[data-actor="${CSS.escape(button.dataset.id)}"]`)
          ?.focus({ preventScroll: true })
      } else if (button.dataset.step !== undefined) show(Number(button.dataset.step))
      else if (button.dataset.flow !== undefined) {
        // the list closes and gives the keyboard back to the control, and the flow opens on its first step
        list?.hidePopover()
        show(flows[Number(button.dataset.flow)].first)
      } else if (button.dataset.go) go(Number(button.dataset.go))
      else if (button.dataset.do === 'play') {
        if (!paused && over()) show(at)
        else togglePause()
      } else if (button.dataset.do === 'bare') setBare(!host.classList.contains('tritone-bare'))
      else if (button.dataset.do === 'motion') setMotion(!cine)
      else if (button.dataset.do === 'links') setLinks(!wired)
      else if (button.dataset.do === 'reset') resetPositions()
      else if (button.dataset.do !== 'flow') framed(button.dataset.do)
    },
    on,
  )
  host.addEventListener(
    'keydown',
    (event) => {
      // the keys of the list of flows are the list's: Tab walks it, and Escape closes it
      if (event.altKey || event.ctrlKey || event.metaKey || list?.contains(event.target as Node)) return
      // On a map that is handed in, Enter or Space on an actor picks it, or lets it go, and Escape lets it go
      const id = (event.target as Element).closest<SVGElement>('[data-actor]')?.dataset.actor
      if (handed && ((id && (event.key === 'Enter' || event.key === ' ')) || (picked && event.key === 'Escape'))) {
        event.preventDefault()
        if (event.key === 'Escape' && said.contains(event.target as Node))
          stage.querySelector<SVGElement>(`[data-actor="${CSS.escape(picked!)}"]`)?.focus({ preventScroll: true })
        pick(event.key === 'Escape' || id === picked ? undefined : id)
        return
      }
      if (view?.key(event)) {
        taken = true
        return
      }
      const onButton = (event.target as Element).closest('button')
      if (!handed && event.key === 'ArrowRight') go(1)
      else if (!handed && event.key === 'ArrowLeft') go(-1)
      else if (!handed && (event.key === 'r' || event.key === 'R')) show(at)
      // the key does what the button that runs the step says, and Escape brings the words back to a scene alone
      else if (event.key === ' ' && !onButton && !run.hidden) run.click()
      else if (event.key === 'Escape' && host.classList.contains('tritone-bare')) setBare(false)
      else return
      event.preventDefault()
    },
    on,
  )
  // In a canvas an actor follows the pointer: its shape and its name are under it at every frame, `carry`, and the
  // drawing is the one of the cell it would be let go on, drawn again each time that cell changes. Its place is a
  // statement of the story (`at col,row`), so whoever holds the text is told where every actor now stands: see `tell`.
  // shortcut: pointer only; from the keyboard a place is written in the text.
  // On a flat map the rows and the columns it stood on since it was pressed stay whole until it is let go,
  // `kept`: the map opens where the actor comes and never closes under the pointer.
  let moving:
    | {
        id: string
        dx: number
        dy: number
        x: number
        y: number
        from?: Actor['at'][]
        time?: number
        kept: number[][]
        far: number[]
      }
    | undefined
  /** The shape of an actor on the stage and its name, which is written in the order of the shapes. */
  const parts = (id: string) => {
    const tokens = Array.from(stage.querySelectorAll<SVGElement>('[data-actor]'))
    const i = tokens.findIndex((token) => token.dataset.actor === id)
    return [tokens[i], stage.querySelectorAll<SVGElement>('.pill.name')[i]]
  }
  // the name the pointer holds and the place its drawing gave it, which `carry` counts from
  let named: { name: SVGElement; at: number[] } | undefined
  /**
   * Puts the actor the pointer holds where the pointer has it, `far` from the cell its drawing stands it on in the
   * units of the drawing: its shape, and its name with it. Its routes stay on the cell, which is where it would be let
   * go: so the reader sees both where it is held and where it lands.
   */
  const carry = (id: string, far: number[]) => {
    const [token, name] = parts(id)
    if (!token) return
    token.style.translate = `${far[0]}px ${far[1]}px`
    if (!name) return
    if (named?.name !== name) named = { name, at: name.style.translate.split(' ').map(Number.parseFloat) }
    name.style.translate = `${named.at[0] + far[0]}px ${(named.at[1] || 0) + far[1]}px`
  }
  /**
   * What is on the stage before a drag draws it again: where every shape is drawn, which is not its cell while it glides
   * to one or the pointer holds it, every label, and the routes in sight.
   */
  const sight = () => ({
    feet: motion
      ? new Map(
          Array.from(stage.querySelectorAll<SVGElement>('[data-actor]'), (token) => {
            const off = getComputedStyle(token).translate.split(' ').map(Number.parseFloat)
            return [
              token.dataset.actor!,
              feet.get(token.dataset.actor!)!.map((value, axis) => value + (off[axis] || 0)),
            ]
          }),
        )
      : feet,
    labels: motion ? labelled() : [],
    routes: motion
      ? Array.from(stage.querySelectorAll<SVGElement>('.route:not(.out,.gone,[pathLength])')).filter((line) =>
          line.checkVisibility({ opacityProperty: true }),
        )
      : [],
  })
  /**
   * A drag draws the story again where the actor would stand, and a new place may change every route and move who
   * stood beside it. So that a reader sees what changed, nothing jumps: every actor that stands elsewhere glides
   * there from where it was drawn, the one the pointer let go from under it, each label glides or comes and goes as
   * between two steps (see `relabel`), in the time the shapes take, so a name stays with its shape, and the routes
   * that were there fade as the new ones come. The name of the actor the pointer holds glides no more than its shape
   * does: both are under the pointer. Nothing of it for less motion.
   */
  const ease = (was: ReturnType<typeof sight>) => {
    const drawing = stage.querySelector('svg')
    if (!drawing || !motion) return
    for (const token of drawing.querySelectorAll<SVGElement>('[data-actor]')) {
      const id = token.dataset.actor!
      const [old, now] = [was.feet.get(id), feet.get(id)]
      if (!old || !now || id === moving?.id) continue
      const [dx, dy] = [old[0] - now[0], old[1] - now[1]]
      if (Math.hypot(dx, dy) > 0.5)
        token.animate(
          { translate: [`${dx}px ${dy}px`, '0px 0px'] },
          { duration: LAND, easing: 'ease-out', composite: 'add' },
        )
    }
    // while the pointer holds one: let go, `moving` is nobody, and an actor may be named `undefined`
    const held = moving && `name ${moving.id}`
    relabel(
      was.labels.filter(({ key }) => key !== held),
      { duration: LAND, easing: 'ease-out' },
    )
    const first = drawing.querySelector('.route')
    for (const route of first ? was.routes : []) {
      route.classList.remove('over')
      route.classList.add('gone')
      route.addEventListener('animationend', () => route.remove(), { once: true })
      first!.before(route)
    }
    drawing.classList.add('moved')
  }
  // A pointer that hovers lights the actor it is over: see `light`. In a canvas, and on a map that is handed in in a
  // page too, where its links say whom a node talks to. A finger does not hover, and an actor that is being dragged
  // stays lit, wherever the stage says the pointer is while it holds it.
  const hover = (event?: PointerEvent) => {
    if (moving || event?.pointerType === 'touch') return
    const id = (event?.target as Element | undefined)?.closest<SVGElement>('[data-actor]')?.dataset.actor
    if (id === hovered) return
    hovered = id
    light()
  }
  if (view || handed) {
    stage.addEventListener('pointerover', hover, on)
    stage.addEventListener('pointerleave', () => hover(), on)
  }
  if (view) {
    // A pointer or the wheel on the stage takes the view from the camera of Motion. Over a page that keeps its scroll,
    // the wheel takes it only where the canvas zooms with it (`zooming`): the wheel alone is the page's there, whatever
    // a listener of that page did with it. And a finger the browser took to scroll the page gives the camera the view
    // it had when the finger landed.
    let lent = false
    stage.addEventListener(
      'pointerdown',
      () => {
        lent = !taken
        taken = true
      },
      { ...on, passive: true },
    )
    stage.addEventListener(
      'wheel',
      (event) => {
        if (!scrolls || zooming(event)) taken = true
      },
      { ...on, passive: true },
    )
    if (scrolls)
      stage.addEventListener(
        'pointercancel',
        () => {
          if (!lent) return
          taken = false
          direct()
        },
        on,
      )
    stage.addEventListener(
      'pointerdown',
      (event) => {
        const id = (event.target as Element).closest<SVGElement>('[data-actor]')?.dataset.actor
        const spot = id === undefined || story.road ? undefined : projection.place(story).get(id)
        if (id === undefined || !spot || event.button) return
        // the shape is taken by whatever point of it was pressed, not by the middle of its foot
        const kept = [spot.map((value) => Math.round(value / CELL))]
        const [x, y] = projection.of(story, kept).at(...spot)
        const pressed = view.units(event.clientX, event.clientY)
        moving = { id, dx: pressed.x - x, dy: pressed.y - y, x: event.clientX, y: event.clientY, kept, far: [0, 0] }
        stage.setPointerCapture(event.pointerId)
      },
      on,
    )
    stage.addEventListener(
      'pointermove',
      (event) => {
        if (!moving) return
        // a press that has not moved is a press: the shape leaves its cell once the pointer has gone a few pixels
        if (!moving.from && Math.hypot(event.clientX - moving.x, event.clientY - moving.y) < 4) return
        const under = view.units(event.clientX, event.clientY)
        const held = [under.x - moving.dx, under.y - moving.dy]
        const way = projection.of(story, moving.kept)
        const [u, v] = way.under(held[0], held[1])
        const cells = moveActor(story, moving.id, [Math.round(u / CELL), Math.round(v / CELL)], projection.place)
        if (cells) {
          moving.kept.push(cells.get(moving.id)!)
          // The frame of the drawing follows the actors: it stays still until this one is let go. Held from the
          // first cell the actor reaches and not from the press, so two fingers still pinch when one is on an actor.
          view.hold()
          // A move gives every actor a cell, even one whose place the text leaves to the layout.
          moving.from ??= story.actors.map((actor) => actor.at)
          // and the second the step had reached, before a drawing that stands still takes its place: see where a
          // finger the browser takes ends
          moving.time ??= clock()
          for (const actor of story.actors) actor.at = cells.get(actor.id)
          const was = sight()
          draw(false, moving.kept)
          view.apply()
          // under the pointer first, so its name is where it was and does not glide: then what changed around it
          const foot = feet.get(moving.id)!
          moving.far = [held[0] - foot[0], held[1] - foot[1]]
          carry(moving.id, moving.far)
          ease(was)
          return
        }
        const foot = feet.get(moving.id)
        if (!foot) return
        moving.far = [held[0] - foot[0], held[1] - foot[1]]
        carry(moving.id, moving.far)
      },
      on,
    )
    for (const end of ['pointerup', 'pointercancel']) {
      stage.addEventListener(
        end,
        () => {
          const moved = moving
          moving = undefined
          view.release()
          if (!moved) return
          if (!moved.from) {
            // let go on the cell it was taken from: it goes back to it, and nothing was moved
            carry(moved.id, [0, 0])
            const back = { translate: [`${moved.far[0]}px ${moved.far[1]}px`, '0px 0px'] }
            if (motion && Math.hypot(...moved.far) > 0.5)
              for (const part of parts(moved.id))
                part?.animate(back, { duration: LAND, easing: 'ease-out', composite: 'add' })
            return
          }
          const was = sight()
          if (end === 'pointercancel') {
            // The browser took the finger, to scroll its page: nothing was moved, and the step is as that finger found
            // it, at the second it had reached, still held if it was, its view with whoever had it. Shown again, it
            // would play from its start. Under a pause nothing glides back: what comes and goes is held there
            for (const [i, actor] of story.actors.entries()) actor.at = moved.from[i]
            draw(motion)
            const drawing = stage.querySelector('svg')!
            drawing.setCurrentTime(moved.time!)
            if (paused) drawing.pauseAnimations()
            view.apply()
            running()
            if (!paused) ease(was)
            direct()
            return
          }
          show(at)
          ease(was)
          tell(moved.id, motion ? { id: moved.id, far: moved.far, at: performance.now() } : undefined)
        },
        on,
      )
    }
  }

  host.tabIndex = 0
  host.setAttribute('role', 'group')
  host.setAttribute(
    'aria-label',
    `${handed ? 'Map. Tab reaches each part of it, Enter picks one and Escape lets it go.' : `${story.title}. Arrow keys change step, R replays, Space pauses.`}${view ? ' Plus and minus zoom, zero shows everything, Shift and an arrow moves the view.' : ''}`,
  )

  // A film ends on the step in sight. When motion is welcome again, a story waits for a press, but a film only to
  // watch, which has no control to press: it plays on from that step, held while its page holds it or nobody sees
  // it. A map has just the one step, which runs for ever unless its reader paused it.
  reduced.addEventListener(
    'change',
    () => {
      motion = !reduced.matches
      publish()
      if (!motion && (document.activeElement === film || (handed && document.activeElement === run)))
        host.focus({ preventScroll: true })
      if (handed) run.hidden = !motion
      else if (motion) {
        if (film) alone!.before(film)
        if (!unattended) return
        // a step shown plays, as after Pause: the hold of the page is given back to the film
        const held = holding
        cine = rolling = true
        host.classList.add('tritone-motion', 'tritone-film')
        chosen()
        show(at)
        holding = held
        if (paused !== (holding || away)) togglePause()
        return
      } else {
        film?.remove()
        cancelAnimationFrame(directing)
        if (cine && !taken) view?.fit()
        cine = false
        rolling = false
        paused = false
        host.classList.remove('tritone-motion', 'tritone-film')
        for (const glide of glides) glide.cancel()
        glides = []
        said.classList.remove('turned')
        for (const value of chips.querySelectorAll('.came')) value.classList.remove('came')
        chosen()
      }
      draw(motion, moving?.kept)
      if (paused) stage.querySelector('svg')!.pauseAnimations()
      view?.apply()
      running()
    },
    on,
  )

  // a story mounted over this one must not find its view moved by a frame this camera was waiting for
  on.signal.addEventListener('abort', () => {
    cancelAnimationFrame(directing)
    clearTimeout(watching)
  })
  if (chart) {
    // Reflow only when the stage crosses the breakpoint. Keep the current step, its clock and a held film.
    let resizing = 0
    const reflow = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.width < 520
      cancelAnimationFrame(resizing)
      if (next === narrow) return
      resizing = requestAnimationFrame(() => {
        narrow = next
        const seconds = clock()
        draw(motion && !still)
        const svg = stage.querySelector('svg')!
        svg.setCurrentTime(seconds)
        if (paused) svg.pauseAnimations()
        const frame = svg.viewBox.baseVal
        stage.style.setProperty('--tts-shape', String(frame.height / frame.width))
        if (next && !cine) view?.go(play.group, 0)
        else view?.fit()
        view?.apply()
        direct()
      })
    })
    reflow.observe(stage)
    on.signal.addEventListener('abort', () => {
      cancelAnimationFrame(resizing)
      reflow.disconnect()
    })
  }
  if (rail) {
    // the row is grouped for the room it has, and again when the player grows or shrinks
    const resized = new ResizeObserver(row)
    resized.observe(rail)
    on.signal.addEventListener('abort', () => resized.disconnect())
  }
  if (rolling) {
    host.addEventListener('focusin', take, on)
    // A film holds while nobody watches: its clock stops while less than half of its stage is in the window, and
    // goes on from there once it is back, but while its page holds it. Not once it is the reader's, who has a button
    // for that.
    const watched = new IntersectionObserver(
      (seen) => {
        // the last thing the browser says: it may say two at once, in the window and then out of it
        away = seen[seen.length - 1].intersectionRatio < 0.5
        if (rolling && paused !== (away || holding)) togglePause()
      },
      { threshold: 0.5 },
    )
    watched.observe(stage)
    on.signal.addEventListener('abort', () => watched.disconnect())
  }
  chosen()
  show(at)
  // An actor let go a moment ago was gliding from the pointer into its cell when the holder of the text mounted the
  // story again, as it does after every move: it goes on from where it was, and lands when it would have
  const landing = before?.told === JSON.stringify(story) ? before.landing : undefined
  const left = landing ? 1 - (performance.now() - landing.at) / LAND : 0
  if (landing && motion && left > 0) {
    const from = `${landing.far[0] * left}px ${landing.far[1] * left}px`
    for (const part of parts(landing.id))
      part?.animate({ translate: [from, '0px 0px'] }, { duration: LAND * left, easing: 'ease-out', composite: 'add' })
  }
  if (control) host.querySelector<HTMLElement>(`[data-do=${control}]`)?.focus({ preventScroll: true })
  // What a page does with the story: see `StepHandle` in shared/diagram.ts, which says each, and `handOver`, which adds
  // `destroy` and stills every command once a later mount or `destroy` ends the player
  const commands = {
    show(index: number) {
      // a whole number, or one past either end: `NaN` and a fraction are no step. A page may hand a string of one
      if (Math.trunc(index) === Number(index)) show(Number(index))
    },
    get step() {
      return at
    },
    get view() {
      return view?.box
    },
    hold,
  }
  // a canvas: what its buttons and keys do to the view
  const framing = view && { zoomIn: () => framed('in'), zoomOut: () => framed('out'), fit: () => framed('fit') }
  // and the choices of the reader, where the player offers one: the scene alone, in a canvas, and every link at once
  const choices = (alone || wiring) && { setBare, setLinks, setMotion }
  // and where a reader drags the actors, in a canvas but on a trail, what puts them back
  const positions = view && !story.road && { resetPositions }
  const can = [
    ...(framing ? (['canvas'] as const) : []),
    ...(choices ? (['choices'] as const) : []),
    ...(positions ? (['positions'] as const) : []),
  ]
  // the commands of the three, in one: `Object.assign` types no more sources than three
  const offered = Object.assign({}, framing, choices, positions)
  // A map that is handed in keeps these for the pages that used them, and is no player of steps: its one step plays
  // for ever, with no other to go back or on to. Its nodes are its actors, which a page selects as a press picks
  // them, by their id: a number names a bar, which a map draws none of
  if (handed) {
    const select = (id?: string | number | null) => {
      const known = id == null || (typeof id === 'string' && story.actors.some((actor) => actor.id === id))
      if (known && (id ?? undefined) !== picked) pick(id ?? undefined)
    }
    // the read above gives `selected` to a map that is handed in alone, which its type cannot tell: this one has it
    const map = handOver(
      host,
      on.signal,
      Object.assign(commands, offered, { select }),
      followed as Followed<StepSnapshot & SelectionSnapshot>,
    )
    abilities.set(map satisfies SelectionHandle & Partial<CanvasHandle & ChoiceHandle & PositionHandle>, [
      'selection',
      ...can,
    ])
    return map
  }
  const handle = handOver(
    host,
    on.signal,
    Object.assign(commands, offered, {
      previous: () => go(-1),
      next: () => go(1),
      replay: () => show(at),
      // on from where a pause held it, and the step again once it has played all it has, but in a film, which goes on
      // by itself, from out of sight once it is back
      play() {
        hold(false)
        if (!paused && !rolling && over()) show(at)
      },
      pause: () => hold(true),
      // The film ends, and the first step waits at its start for a command, the camera of Motion on its first shot. It
      // is drawn as at the first drawing: what comes and goes between two steps would be held at its start with it, and
      // an actor that comes would wait unseen
      stop() {
        rolling = host.classList.toggle('tritone-film', false)
        unattended = false
        stage.replaceChildren()
        show(0)
        hold(true)
        if (cine) view?.go(shot(play, AHEAD, room()), 0)
      },
      titles: Object.freeze(steps.map((step) => step.title)),
      flows: Object.freeze(
        flows.map(({ title, subtitle, first }) =>
          Object.freeze(subtitle ? { title, subtitle, first } : { title, first }),
        ),
      ),
    }),
    followed,
  )
  abilities.set(handle satisfies StepHandle & Partial<CanvasHandle & ChoiceHandle & PositionHandle>, ['steps', ...can])
  return handle
}

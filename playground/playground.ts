/**
 * The playground: a text, and the diagram the code of this checkout draws for it, in one scene or in two side by
 * side. It is a user of the library like any other page: it takes what it uses from the entry points (`src/index.ts`,
 * `src/highlight.ts` and the packs of icons), hands the library the Mermaid the package pins, and registers one model
 * of its own, `row`.
 *
 * What a reader set is in the address, and nowhere else. Before the `#`: `sample`, `model` and `view` for the first
 * scene, `model2` and `view2` for the second, `scenes=2`, `step`, `controls=page` and `theme=dark`, each only when it
 * is not what the page opens with. After it: the text, as `pack` writes it, once it is no longer the sample's, and an
 * empty text is a `#` with nothing after it. So the page that loads again after a file is saved shows the same case,
 * drawn by the new code, and its link opens that case for somebody else.
 *
 * A script that drives the page waits for `aria-busy` of `main`, which is true from a change to the end of the
 * drawing that answers it, with the address written first. What each scene shows is on its section: `data-type`,
 * `data-model`, for a player of steps `data-step`, and for a graph the node or the bar selected, `data-selected`.
 *
 * The page knows what a scene shows from the handle `mount` gives, and from nothing else: `hasSteps`, `hasCanvas` and
 * `hasPositions` say what it can do, its snapshot says how it is, and `subscribe` says when that changed, whatever
 * changed it. So a step taken in either scene is shown in the other, and with Page controls each scene has controls of
 * the page in place of the player's own, as a page with controls of its own draws them.
 */
import mermaid from 'mermaid'
import { highlight } from '../src/highlight'
import {
  arrange,
  detect,
  type Handle,
  hasCanvas,
  hasPositions,
  hasSteps,
  initialize,
  isHandle,
  modelNames,
  mount,
  pack,
  registerIcons,
  registerModel,
  TritoneError,
  unpack,
} from '../src/index'
import { row } from './row'

const asked = new URLSearchParams(location.search)
// before anything is fetched: the page is never drawn in the other theme first
document.documentElement.dataset.theme = asked.get('theme') === 'dark' ? 'dark' : 'light'

initialize({ mermaid })
registerModel('row', row)
// the kit of icons, each pack fetched the first time a text names one of its icons
registerIcons({ prefix: 'lucide', loader: () => import('../src/icons/general.json') })
registerIcons({ prefix: 'logos', loader: () => import('../src/icons/tech.json') })
registerIcons({ prefix: 'k8s', loader: () => import('../src/icons/k8s.json') })

const {
  graphs,
  stories,
  trails,
}: Record<'graphs' | 'stories' | 'trails', Record<string, string>> = await (await fetch('/samples')).json()
const samples = { ...graphs, ...stories, ...trails }
const MODELS = modelNames()
// how a story is drawn: on its floor, or as the flat map, which is the one name of the two the library knows
const VIEWS = ['floor', 'flat']
// what the page opens with, and so what its address leaves out: for the models, the one a text with none is drawn
// in, and beside it the one of this page
const USUAL = { sample: 'cycle', models: [MODELS[0], 'row'], views: VIEWS }

/** What the address asks for under `name`, when it is one of `all`: a name nobody has leaves the usual one. */
function among(name: string, all: string[], usual: string) {
  const value = asked.get(name)
  return value !== null && all.includes(value) ? value : usual
}

const opened = among('sample', Object.keys(samples), USUAL.sample)
const state = {
  sample: opened,
  // the text of the address, or the sample's when it has no `#`, or one that cannot be read. A `#` with nothing after
  // it is an empty text, which `location.hash` does not tell from no `#` at all
  text: location.href.includes('#')
    ? await unpack(location.hash.slice(1)).catch(() => samples[opened])
    : samples[opened],
  models: [among('model', MODELS, USUAL.models[0]), among('model2', MODELS, USUAL.models[1])],
  views: [among('view', VIEWS, USUAL.views[0]), among('view2', VIEWS, USUAL.views[1])],
  step: asked.has('step') ? Math.max(0, Math.trunc(Number(asked.get('step'))) || 0) : undefined,
  dark: asked.get('theme') === 'dark',
  two: asked.get('scenes') === '2',
  page: asked.get('controls') === 'page',
}

/**
 * The controls of the page, which a reader asks for with Page controls: under each scene, in place of the player's
 * own, each a command of the handle of the scene, drawn where the handle has it.
 */
const OWN: [name: string, command: (handle: Handle) => unknown][] = [
  ['Back', (handle) => hasSteps(handle) && handle.previous()],
  ['Next', (handle) => hasSteps(handle) && handle.next()],
  ['Replay', (handle) => hasSteps(handle) && handle.replay()],
  ['Play', (handle) => hasSteps(handle) && handle.play()],
  ['Pause', (handle) => hasSteps(handle) && handle.pause()],
  ['Stop', (handle) => hasSteps(handle) && handle.stop()],
  ['Zoom out', (handle) => hasCanvas(handle) && handle.zoomOut()],
  ['Zoom in', (handle) => hasCanvas(handle) && handle.zoomIn()],
  ['Fit', (handle) => hasCanvas(handle) && handle.fit()],
  ['Put the actors back', (handle) => hasPositions(handle) && handle.resetPositions()],
]

const main = document.querySelector('main')!
const source = document.querySelector<HTMLTextAreaElement>('#text')!
const paint = document.querySelector<HTMLElement>('.editor code')!
const mistake = document.querySelector<HTMLElement>('#mistake')!
const sample = document.querySelector<HTMLSelectElement>('#sample')!
const dark = document.querySelector<HTMLInputElement>('#dark')!
const two = document.querySelector<HTMLInputElement>('#two')!
const page = document.querySelector<HTMLInputElement>('#page')!
const previews = Array.from(document.querySelectorAll<HTMLElement>('.preview'), (element) => ({
  element,
  model: element.querySelector<HTMLSelectElement>('.model')!,
  view: element.querySelector<HTMLSelectElement>('.view')!,
  took: element.querySelector<HTMLElement>('.took')!,
  error: element.querySelector<HTMLElement>('.error')!,
  scene: element.querySelector<HTMLElement>('.scene')!,
  // the controls of the page under the scene, each by its name, and the step on screen after them
  own: element.querySelector<HTMLElement>('.own')!,
  buttons: [] as [name: string, button: HTMLButtonElement][],
  count: document.createElement('span'),
  // What is in the scene: its player, the text it was drawn from, whether it was drawn with the controls of the page,
  // and the end of what the page hears from it. The same text drawn again, after an edit or a drag, opens on its
  // framing, and only a scene drawn from the text as it is now writes a move into it
  shown: undefined as { story: boolean; handle: Handle; text: string; page: boolean; end?: () => void } | undefined,
}))
type Preview = (typeof previews)[number]

let drawing = Promise.resolve()
let latest = 0
// The step belongs to the kind of diagram that opened on it. Keep it through a mistake in the text.
let stepType = detect(state.text)
// the line of the mistake in the text, when it names one
let bad: number | undefined

/**
 * Writes the address the state is opened again with. The text after the `#` is packed, which takes a moment: given
 * none, the address keeps the `#` it has, a bare one too.
 */
function address(hash = /#.*/.exec(location.href)?.[0] ?? '') {
  const type = detect(state.text)
  const step = type === stepType ? state.step : undefined
  const query = new URLSearchParams(
    [
      ['sample', state.sample, USUAL.sample],
      ['model', state.models[0], USUAL.models[0]],
      ['view', state.views[0], USUAL.views[0]],
      ['scenes', state.two ? '2' : '', ''],
      ['model2', state.models[1], USUAL.models[1]],
      ['view2', state.views[1], USUAL.views[1]],
      ['step', String(step ?? ''), type === 'trail' || step === undefined ? '' : '0'],
      ['controls', state.page ? 'page' : '', ''],
      ['theme', state.dark ? 'dark' : '', ''],
    ]
      .filter(([, value, usual]) => value !== usual)
      .map(([name, value]) => [name, value]),
  )
  history.replaceState(null, '', `${location.pathname}${query.size ? `?${query}` : ''}${hash}`)
}

/**
 * Draws the text in every scene in sight, one drawing at a time, and only the newest text. The page says it is busy
 * from the change to the end of the drawing that answers it, which is also what a test of it waits for.
 */
function draw() {
  main.ariaBusy = 'true'
  const turn = ++latest
  const { text } = state
  // a trail is drawn as a story is, on its floor or flat
  const type = detect(text)
  const story = type !== 'graph'
  // the letters of the textarea are transparent: what is typed is read in the painted copy, at once
  paint.innerHTML = highlight(text, bad)
  for (const { model, view } of previews) {
    // a story has a view and a Mermaid text a model: the menu of the other is put away
    model.closest<HTMLElement>('.pick')!.hidden = story
    view.parentElement!.hidden = !story
  }
  drawing = drawing.then(async () => {
    if (turn !== latest) return
    // the address before the drawing: a drawing that never ends is still a case to open again
    const hash = text === samples[state.sample] ? '' : `#${await pack(text)}`
    if (turn !== latest) return
    address(hash)
    let said: TritoneError | undefined
    const step = type === stepType ? state.step : undefined
    for (const [i, preview] of previews.entries()) {
      if (preview.element.hidden) continue
      const model = story ? state.views[i] : state.models[i]
      const start = performance.now()
      preview.error.textContent = ''
      try {
        const mounted = await mount(preview.scene, text, {
          canvas: true,
          model,
          step,
          view: preview.shown?.story === story ? preview.shown.handle.view : undefined,
          controls: !state.page,
        })
        // the drawings are one at a time, and no later call takes the element: what comes back is its player's handle
        if (!isHandle(mounted)) throw new Error('playground.ts: mount gave no handle')
        // heard from now on, until a later mount ends it or its scene is put away
        const end = mounted.subscribe(() => heard(preview, mounted))
        preview.shown = { story, handle: mounted, text, page: state.page, end }
        heard(preview, mounted)
        if (turn !== latest) return
        stepType = type
        // the step of a player of steps: a story, a trail, a Mermaid sequence. A graph has none, a map neither
        state.step = hasSteps(mounted) ? mounted.step : undefined
      } catch (reason) {
        // The last diagram that worked stays in sight while the text, or the model, is put right. A mistake that
        // names its line is said where the text is written; what Mermaid or a model says, over the scene it left
        if (reason instanceof TritoneError) said = reason
        else preview.error.textContent = reason instanceof Error ? reason.message : String(reason)
      }
      preview.error.hidden = !preview.error.textContent
      preview.took.textContent = `${Math.round(performance.now() - start)} ms`
      Object.assign(preview.element.dataset, { type: story ? 'story' : 'graph', model })
    }
    for (const { element, shown } of previews) {
      if (shown && hasSteps(shown.handle) && state.step !== undefined) element.dataset.step = String(state.step)
      else delete element.dataset.step
    }
    mistake.textContent = said?.message ?? ''
    mistake.hidden = !said
    source.ariaInvalid = String(!!said)
    if (bad !== said?.line) {
      bad = said?.line
      // the text as it is now: more may have been typed while this one was drawn
      paint.innerHTML = highlight(state.text, bad)
    }
    if (turn !== latest) return
    address()
    main.ariaBusy = 'false'
  })
}

/**
 * Hears the player of a scene after each change it says: what the section and the controls of the page say of it, and
 * a step taken in it, by whatever took it, a button, a key or a command, which is shown once in the other scene and
 * kept in the address. The scene it was taken in goes on as it was.
 */
function heard(preview: Preview, handle: Handle) {
  // a player a later mount replaced is no longer what the scene shows
  const shown = preview.shown
  if (shown?.handle !== handle) return
  const { selected } = handle.getSnapshot()
  if (selected === undefined || selected === null) delete preview.element.dataset.selected
  else preview.element.dataset.selected = String(selected)
  offer(preview)
  if (!hasSteps(handle) || handle.step === (state.step ?? 0)) return
  const { step } = handle
  state.step = step
  for (const other of previews) {
    if (other.element.hidden || other.shown?.text !== shown.text) continue
    other.element.dataset.step = String(step)
    const { handle: theirs } = other.shown
    if (theirs !== handle && hasSteps(theirs) && theirs.step !== step) theirs.show(step)
  }
  address()
}

/** The controls of the page under a scene, as its player says it is: those its handle has, and what each can do. */
function offer(preview: Preview) {
  const shown = preview.shown
  preview.own.hidden = !shown?.page
  if (!shown?.page) return
  const { handle } = shown
  const can: Record<string, boolean> = {}
  preview.count.hidden = !hasSteps(handle)
  if (hasSteps(handle)) {
    const { step, steps, hasPrevious, hasNext, playback, film, reducedMotion } = handle.getSnapshot()
    preview.count.textContent = `Step ${step + 1} of ${steps}`
    // nothing moves for a reader who asked for less motion: a step is drawn still, and there is nothing to play
    Object.assign(can, {
      Back: hasPrevious,
      Next: hasNext,
      Replay: !reducedMotion,
      Play: !reducedMotion && playback !== 'playing',
      Pause: playback === 'playing',
      Stop: film || step > 0 || playback === 'playing',
    })
  }
  if (hasCanvas(handle)) Object.assign(can, { 'Zoom out': true, 'Zoom in': true, Fit: true })
  if (hasPositions(handle)) can['Put the actors back'] = handle.getSnapshot().canResetPositions
  for (const [name, button] of preview.buttons) {
    button.hidden = !(name in can)
    // one with nothing to do says so and keeps the keyboard, which a disabled button would let fall to the page
    button.ariaDisabled = String(!can[name])
  }
}

for (const [label, names] of [
  ['Mermaid', Object.keys(graphs)],
  ['Stories', Object.keys(stories)],
  ['Trails', Object.keys(trails)],
] as const) {
  const group = document.createElement('optgroup')
  group.label = label
  group.append(...names.map((name) => new Option(name)))
  sample.append(group)
}
sample.value = state.sample
sample.addEventListener('change', () => {
  state.sample = sample.value
  state.text = source.value = samples[sample.value]
  state.step = undefined
  // another diagram: it opens from its first line, on a framing of its own
  source.scrollTop = 0
  for (const preview of previews) {
    preview.shown = undefined
    preview.scene.scrollTop = 0
  }
  draw()
})

source.value = state.text
source.addEventListener('input', () => {
  state.text = source.value
  draw()
})
// the painted copy follows the text under it
source.addEventListener('scroll', () => {
  paint.style.translate = `0 ${-source.scrollTop}px`
})

dark.checked = state.dark
dark.addEventListener('change', () => {
  state.dark = dark.checked
  document.documentElement.dataset.theme = state.dark ? 'dark' : 'light'
  address()
})

two.checked = state.two
previews[1].element.hidden = !state.two
two.addEventListener('change', () => {
  state.two = two.checked
  previews[1].element.hidden = !state.two
  // A scene put away is heard no more, and one shown again is heard from now on: the last player that worked in it
  // stays there if the text it is drawn again from has a mistake
  const { shown } = previews[1]
  shown?.end?.()
  if (shown) shown.end = state.two ? shown.handle.subscribe(() => heard(previews[1], shown.handle)) : undefined
  draw()
})

page.checked = state.page
page.addEventListener('change', () => {
  state.page = page.checked
  // each scene drawn again, with the controls asked for, on its step and its framing
  draw()
})

for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-by]')) {
  // the menu the button stands beside: a press is a choice in it, the one before or the one after, around its ends
  const menu = button.parentElement!.querySelector('select')!
  button.addEventListener('click', () => {
    menu.selectedIndex = (menu.selectedIndex + Number(button.dataset.by) + menu.length) % menu.length
    menu.dispatchEvent(new Event('change'))
  })
}

for (const [i, preview] of previews.entries()) {
  // every model a Mermaid text may be drawn in, this page's own after the built-in ones, and the two views of a
  // story: the text stays as it is
  for (const [menu, names, chosen] of [
    [preview.model, MODELS, state.models],
    [preview.view, VIEWS, state.views],
  ] as const) {
    menu.append(...names.map((name) => new Option(name)))
    menu.value = chosen[i]
    menu.addEventListener('change', () => {
      chosen[i] = menu.value
      // another drawing of the text: the framing of the one before is not its own
      preview.shown = undefined
      draw()
    })
  }
  // the controls of the page, each a command of the handle of the scene, named for it in the second scene
  for (const [name, command] of OWN) {
    const button = preview.own.appendChild(document.createElement('button'))
    button.type = 'button'
    button.textContent = name
    if (i) button.ariaLabel = `${name}, second scene`
    button.addEventListener('click', () => {
      if (preview.shown && button.ariaDisabled !== 'true') command(preview.shown.handle)
    })
    preview.buttons.push([name, button])
  }
  preview.own.append(preview.count)
  // A node or an actor dragged: its place is a line of the text, so it is written there, and both scenes read it.
  // A graph view is built again from the text, and what had the keyboard in it is gone: its new scene takes it.
  // Only the drawing that answers the text as it is now writes a move. The last diagram that worked, in sight under a
  // mistake, and one whose next drawing is on its way would write the places of what they show over the text's own,
  // or as those of another kind of diagram
  preview.scene.addEventListener('tritone:move', (event) => {
    if (preview.shown?.text !== state.text) return
    const focused = document.activeElement
    state.text = source.value = arrange(state.text, (event as CustomEvent).detail)
    // the scene shows the text with the move in it, and may be moved again before that text is drawn
    preview.shown.text = state.text
    draw()
    drawing.then(() => {
      if (!focused?.isConnected) preview.scene.querySelector<HTMLElement>('[tabindex]')?.focus({ preventScroll: true })
    })
  })
}

// an address somebody wrote the text of by hand, after the `#`, is opened as any other
addEventListener('hashchange', () => location.reload())

draw()

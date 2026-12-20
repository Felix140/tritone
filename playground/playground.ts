/**
 * The playground: a text, and the diagram the code of this checkout draws for it, in one scene or in two side by
 * side. It is a user of the library like any other page: it takes what it uses from the entry points (`src/index.ts`,
 * `src/highlight.ts` and the packs of icons), hands the library the Mermaid the package pins, and registers one model
 * of its own, `row`.
 *
 * What a reader set is in the address, and nowhere else. Before the `#`: `sample`, `model` and `view` for the first
 * scene, `model2` and `view2` for the second, `scenes=2`, `step` and `theme=dark`, each only when it is not what the
 * page opens with. After it: the text, as `pack` writes it, once it is no longer the sample's, and an empty text is a
 * `#` with nothing after it. So the page that loads again after a file is saved shows the same case, drawn by the new
 * code, and its link opens that case for somebody else.
 *
 * A script that drives the page waits for `aria-busy` of `main`, which is true from a change to the end of the
 * drawing that answers it, with the address written first. What each scene shows is on its section: `data-type`,
 * `data-model`, for a story `data-step`, and for a graph the node or the bar selected, `data-selected`.
 */
import mermaid from 'mermaid'
import { highlight } from '../src/highlight'
import {
  arrange,
  detect,
  hasSelection,
  initialize,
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
}

/** What `mount` gives: where the reader looks, and for a story the step on screen and the way to another. */
type Handle = { view?: unknown; step?: number; show?: (step: number) => void }

const main = document.querySelector('main')!
const source = document.querySelector<HTMLTextAreaElement>('#text')!
const paint = document.querySelector<HTMLElement>('.editor code')!
const mistake = document.querySelector<HTMLElement>('#mistake')!
const sample = document.querySelector<HTMLSelectElement>('#sample')!
const dark = document.querySelector<HTMLInputElement>('#dark')!
const two = document.querySelector<HTMLInputElement>('#two')!
const previews = Array.from(document.querySelectorAll<HTMLElement>('.preview'), (element) => ({
  element,
  model: element.querySelector<HTMLSelectElement>('.model')!,
  view: element.querySelector<HTMLSelectElement>('.view')!,
  took: element.querySelector<HTMLElement>('.took')!,
  error: element.querySelector<HTMLElement>('.error')!,
  scene: element.querySelector<HTMLElement>('.scene')!,
  // what is in the scene, and the text it was drawn from: the same text drawn again, after an edit or a drag, opens on
  // its framing, and only a scene drawn from the text as it is now writes a move into it
  shown: undefined as { story: boolean; handle: Handle; text: string } | undefined,
}))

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
        })
        const handle = mounted as Handle
        preview.shown = { story, handle, text }
        // a graph says on its section what is selected, as its handle tells it, until a later mount ends the listener
        const selected = () => {
          const { selected } = hasSelection(mounted) ? mounted.getSnapshot() : { selected: null }
          if (selected === null) delete preview.element.dataset.selected
          else preview.element.dataset.selected = String(selected)
        }
        selected()
        if (hasSelection(mounted)) mounted.subscribe(selected)
        // A flat map has one internal step. Leave it out like a 3D graph's missing step, but keep
        // a step a Mermaid sequence opened on and a reader's choice of zero in a story or trail.
        if (turn !== latest) return
        stepType = type
        state.step = !story && handle.step === 0 ? undefined : handle.step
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
    for (const { element } of previews) {
      if (story && state.step !== undefined) element.dataset.step = String(state.step)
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
  // A press or a key reaches the section after the player. A Mermaid sequence can change step too.
  // The zero a flat map always gives is already the default, so a press on a node changes nothing.
  for (const type of ['click', 'keydown']) {
    preview.element.addEventListener(type, () => {
      const shown = preview.shown
      if (!shown) return
      const step = shown.handle.step
      if (step === undefined || step === (state.step ?? 0)) return
      state.step = step
      for (const other of previews) {
        if (other.shown?.text !== shown.text) continue
        if (shown.story) other.element.dataset.step = String(step)
        if (other !== preview && !other.element.hidden) other.shown.handle.show?.(step)
      }
      address()
    })
  }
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

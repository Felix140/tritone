/**
 * The playground: a text, and the diagram the code of this checkout draws for it, in one model or in two side by
 * side. It is a user of the library like any other page: it takes `initialize`, `mount`, `arrange`, `modelNames` and
 * `registerModel` from the entry point, hands the library the Mermaid the package pins, and registers one model of its
 * own, `row`. What a reader does to it (the text, the sample, the models, the second scene) is kept for the tab, so
 * the page that loads again after a file is saved shows the same diagram, drawn by the new code.
 */
import mermaid from 'mermaid'
import { arrange, detect, initialize, modelNames, mount, registerModel } from '../src/index'
import { row } from './row'

initialize({ mermaid })
registerModel('row', row)

const { graphs, stories }: Record<'graphs' | 'stories', Record<string, string>> = await (await fetch('/samples')).json()
const samples = { ...graphs, ...stories }

const KEY = 'tritone-playground'
const state: { sample: string; text: string; models: string[]; compare: boolean } = {
  sample: 'cycle',
  text: samples.cycle,
  // the model a text with none is drawn in, and beside it the one of this page
  models: [modelNames()[0], 'row'],
  compare: false,
  ...JSON.parse(sessionStorage.getItem(KEY) ?? '{}'),
}

const main = document.querySelector('main')!
const source = document.querySelector<HTMLTextAreaElement>('#text')!
const sample = document.querySelector<HTMLSelectElement>('#sample')!
const compare = document.querySelector<HTMLInputElement>('#compare')!
const previews = Array.from(document.querySelectorAll<HTMLElement>('.preview'), (element) => ({
  element,
  model: element.querySelector<HTMLSelectElement>('.model')!,
  error: element.querySelector<HTMLElement>('.error')!,
  scene: element.querySelector<HTMLElement>('.scene')!,
  // what is in the scene: the next drawing of the same type of diagram opens on its framing
  shown: undefined as { story: boolean; handle: { view?: unknown } } | undefined,
}))

let drawing = Promise.resolve()
let latest = 0

/**
 * Draws the text in every scene in sight, one drawing at a time, and only the newest text. The page says it is busy
 * from the change to the end of the drawing that answers it, which is also what a test of it waits for.
 */
function draw() {
  sessionStorage.setItem(KEY, JSON.stringify(state))
  main.ariaBusy = 'true'
  const turn = ++latest
  const { text } = state
  drawing = drawing.then(async () => {
    if (turn !== latest) return
    const story = detect(text) === 'story'
    for (const [i, preview] of previews.entries()) {
      if (preview.element.hidden) continue
      try {
        const handle = (await mount(preview.scene, text, {
          canvas: true,
          model: state.models[i],
          view: preview.shown?.story === story ? preview.shown.handle.view : undefined,
        })) as { view?: unknown }
        preview.shown = { story, handle }
        preview.error.hidden = true
        preview.error.textContent = ''
      } catch (reason) {
        // the last diagram that worked stays in sight while the text, or the model, is put right
        preview.error.textContent = reason instanceof Error ? reason.message : String(reason)
        preview.error.hidden = false
      }
    }
    if (turn === latest) main.ariaBusy = 'false'
  })
}

for (const [label, names] of [
  ['Mermaid', Object.keys(graphs)],
  ['Stories', Object.keys(stories)],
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
  draw()
})

source.value = state.text
source.addEventListener('input', () => {
  state.text = source.value
  draw()
})

compare.checked = state.compare
previews[1].element.hidden = !state.compare
compare.addEventListener('change', () => {
  state.compare = compare.checked
  previews[1].element.hidden = !state.compare
  draw()
})

for (const [i, { model, scene }] of previews.entries()) {
  // every model a text may be drawn in, this page's own after the built-in ones: the text stays as it is
  model.append(...modelNames().map((name) => new Option(name)))
  model.value = state.models[i]
  model.addEventListener('change', () => {
    state.models[i] = model.value
    draw()
  })
  // A node or an actor dragged: its place is a line of the text, so it is written there, and both scenes read it.
  // A graph view is built again from the text, and what had the keyboard in it is gone: its new scene takes it
  scene.addEventListener('tritone:move', (event) => {
    const focused = document.activeElement
    state.text = source.value = arrange(state.text, (event as CustomEvent).detail)
    draw()
    drawing.then(() => {
      if (!focused?.isConnected) scene.querySelector<HTMLElement>('[tabindex]')?.focus({ preventScroll: true })
    })
  })
}

draw()

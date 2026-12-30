import type { Diagram } from '../../shared/diagram'
import { findIcons } from '../../shared/icons'
import { filmStory, iconNames, mountStory, renderStory, seen, TritoneError } from '../story'
import type { MermaidLike } from './sources'
import { checkModelName, parsePlaces, writePlaces } from './sources/notes'
import { unread } from './sources/unread'
import type { Model } from './types'

// A name and the way to its model. A built-in one is fetched the first time a text is drawn in it, so a page pays
// for the models it shows and for no other; a registered one is already there.
const models: Record<string, () => Promise<Model>> = {
  planes: async () => (await import('./models/planes')).planes,
  nodes: async () => (await import('./models/nodes')).nodes,
  city: async () => (await import('./models/city')).city,
  tree: async () => (await import('./models/tree')).tree,
  ring: async () => (await import('./models/ring')).ring,
  stages: async () => (await import('./models/stages')).stages,
  lanes: async () => (await import('./models/lanes')).lanes,
  dominators: async () => (await import('./models/dominators')).dominators,
  sankey: async () => (await import('./models/sankey')).sankey,
  matrix: async () => (await import('./models/matrix')).matrix,
}
// The names a text may be drawn in, in the order a page offers them: the models in space as the documentation lists
// them, `flat`, the map, then the ones the page registered. A name is said without its model: nothing is fetched.
const names = [...Object.keys(models), 'flat']
let settings: { mermaid?: MermaidLike; model: string } = { model: 'planes' }

/** `mermaid` defaults to the global one a `<script>` tag creates; `model` to `planes`. */
export function configureGraph(options: { mermaid?: MermaidLike; model?: string }) {
  settings = { ...settings, ...options }
}

/**
 * Adds a representation model, or replaces one of the same name, which keeps its place among the names. A name the
 * line of a moved node could not end with, `my model`, is refused here, before a node is moved in it.
 */
export function registerModel(name: string, model: Model) {
  checkModelName(name)
  models[name] = async () => model
  if (!names.includes(name)) names.push(name)
}

/**
 * The names of the models a Mermaid text may be drawn in, for a page that offers the choice: the built-in ones in the
 * order of the documentation, the first of them the one a text with no model gets, then the ones registered, in the
 * order they were. The list is a copy, and saying it fetches no model.
 */
export function modelNames(): string[] {
  return [...names]
}

async function build(text: string, name = settings.model) {
  const mermaid = settings.mermaid ?? (globalThis as { mermaid?: MermaidLike }).mermaid
  if (!text.trim() || !mermaid) throw new Error(unread(text))
  // a model of this page's own: `toString`, which every object has, names none
  const load = Object.hasOwn(models, name) ? models[name] : undefined
  // `flat` is no model of a scene: the graph is drawn as the flat map of stories, with their flat view and their player
  if (!load && name !== 'flat') {
    throw new Error(`Tritone: unknown model "${name}" (registered: ${names.join(', ')})`)
  }
  // Nothing of a graph is here but its names: the model and the pipeline are fetched now, side by side, and only
  // once, and for `flat` the flat view of stories. Whatever is wrong with the text that can be said without them has
  // been said above.
  const [model, pipeline, map] = await Promise.all([load?.(), import('./pipeline'), load ? undefined : seen('flat')])
  const read = await pipeline.parseMermaid(mermaid, text)
  // A sequence diagram is a story, and no model draws it: it plays on the floor of stories, or flat when `flat` is
  // asked for, as a story does. The model that was named has been fetched all the same: Mermaid says what a text is
  // only once it has read it
  if ('steps' in read) return { told: read, projection: await seen(name), icons: await findIcons(iconNames(read)) }
  const graph = read
  // the icons its nodes and groups name, found once, before the first drawing: every turn and zoom is drawn with them
  const named = [...graph.nodes, ...graph.groups, ...(graph.inner ?? [])].flatMap(({ icon }) => icon ?? [])
  // the scene as the model made it, or the map, and apart from it the nodes the text says were moved in this model
  const [scene, places] = [model?.(graph), parsePlaces(text, name, new Set(graph.nodes.map(({ id }) => id)))]
  return { graph, scene, places, name, pipeline, map, icons: await findIcons(named) }
}

/**
 * `graph`: Mermaid text (flowchart, architecture-beta, sankey) drawn in space by a model, or as a map by `flat`: the
 * flat map of stories, with a stream along every link, the way it goes (see `mapOf`). A sequence diagram is played as
 * a story, a message a step (see `fromSequence`). Takes whatever is not claimed.
 */
export const graph: Diagram = {
  id: 'graph',
  detect: () => true,
  render: async (text, options) => {
    const built = await build(text, options.model)
    if (built.told) {
      const { told, icons, projection } = built
      const { step, paper = true, links } = options
      // as the picture of a story: every step in a loop, or with a `step` that one, settled
      const view =
        step === undefined ? { loop: true, paper, icons, links } : { step, motion: false, paper, icons, links }
      return renderStory(told, view, projection.draw(told, view))
    }
    const { graph, scene, places, pipeline, map, icons } = built
    if (scene) return pipeline.renderSvg(graph, pipeline.shift(graph, scene, places), { camera: scene.camera, icons })
    // as a picture of a story with no step plays: its one step in a loop, with every link and a stream along each, on
    // its paper but where the page asks for none
    const told = pipeline.mapOf(graph, places)
    const view = { loop: true, links: true, stream: true, paper: options.paper !== false, icons }
    return renderStory(told, view, map!.draw(told, view))
  },
  mount: async (element, text, options, current) => {
    const built = await build(text, options.model)
    if (current && !current()) return
    // The player of stories, with its steps. An actor it moves is written as a cell of the map, `in flat`, whichever
    // view it was moved in: a cell is the same in both, and `fromSequence` reads that one line
    if (built.told) return mountStory(element, built.told, { ...options, model: 'flat' }, built.icons, built.projection)
    const { graph, scene, places, name, pipeline, map, icons } = built
    const asked = { ...options, model: name }
    if (scene) return pipeline.mountScene(element, graph, scene, asked, places, icons)
    // the player of stories, handed the panel of a node as the side of the one that is picked
    const told = pipeline.mapOf(graph, places)
    return mountStory(
      element,
      told,
      asked,
      icons,
      map,
      pipeline.sideOf(graph, icons, options.canvas, options.scroll === 'page'),
    )
  },
  // a place is written with no graph code at hand: `arrange` answers at once
  arrange: (text, moved) => writePlaces(text, moved.at, moved.model ?? settings.model),
  // A sequence diagram has the film of the story it is played as. A graph a model draws, or the map, has no step
  film: async (text, options) => {
    const { told, projection } = await build(text, options.model)
    if (told) return filmStory(told, projection, options)
    throw new TritoneError(1, 'a film plays the steps of a diagram, and this one has none')
  },
}

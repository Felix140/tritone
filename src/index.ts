import { configureGraph, graph, modelNames, registerModel } from './diagrams/graph'
import type { MermaidLike } from './diagrams/graph/sources'
import { story } from './diagrams/story'
import { registerKind } from './diagrams/story/kinds'
import { trail } from './diagrams/trail'
import {
  type Diagram,
  hasCanvas,
  hasChoices,
  hasPositions,
  hasSelection,
  hasSteps,
  isHandle,
  type Moved,
  type Options,
} from './shared/diagram'
import { registerIcons } from './shared/icons'

export type { Camera, Graph, GraphEdge, GraphGroup, GraphNode, Item, Model, Scene, Vec3 } from './diagrams/graph/types'
export { ball, box, tube } from './diagrams/story/kinds/shapes'
export { TritoneError } from './diagrams/story/language/parser'
export { iso } from './diagrams/story/render/project'
export type { Actor, Entry, Kind, Message, Step, Story, Zone } from './diagrams/story/types'
export { CARRIED, decode, encode, kept, pack, seal, unpack, unseal } from './shared/address'
export type {
  CanvasHandle,
  ChoiceHandle,
  Diagram,
  Handle,
  Moved,
  Options,
  PositionHandle,
  SelectionHandle,
  SelectionSnapshot,
  Snapshot,
  StepHandle,
  StepSnapshot,
} from './shared/diagram'
export type { Icon, IconLoader, IconPack } from './shared/icons'
export {
  hasCanvas,
  hasChoices,
  hasPositions,
  hasSelection,
  hasSteps,
  isHandle,
  modelNames,
  registerIcons,
  registerKind,
  registerModel,
}

// asked in order: `graph` claims everything, so it stays last
const diagrams: Diagram[] = [story, trail, graph]

/** Adds a diagram type. It is asked before the built-in ones, so it can also take over one of their texts. */
export function registerDiagram(diagram: Diagram) {
  diagrams.unshift(diagram)
}

/** Settings for the whole page. Only Mermaid-based diagrams have any today. */
export function initialize(options: { mermaid?: MermaidLike; model?: string }) {
  configureGraph(options)
}

/** The id of the diagram type that will draw `text`. */
export function detect(text: string): string {
  return diagrams.find((diagram) => diagram.detect(text))!.id
}

/** Text → a complete SVG that needs no script. A story plays all its steps in a loop, or with a `step` is that one, still. */
export async function render(text: string, options: Options = {}) {
  const diagram = diagrams.find((candidate) => candidate.detect(text))!
  return { svg: await diagram.render(text, options), type: diagram.id }
}

// A request takes precedence at once, but only a player ready to draw takes the element from the last one.
const requests = new WeakMap<HTMLElement, () => boolean>()

/**
 * Text → the interactive diagram inside `element`, or nothing if a later call took its place while it waited. It
 * resolves to the handle of the player it drew: `isHandle`, `hasSteps`, `hasSelection`, `hasCanvas`, `hasChoices` and
 * `hasPositions` say what that handle can do, with no cast and no guess of which player a text gets. A type registered
 * with `registerDiagram` gives what its own `mount` gives, which none of the six takes for a built-in handle.
 */
export async function mount(element: HTMLElement, text: string, options: Options = {}) {
  const current = () => requests.get(element) === current
  requests.set(element, current)
  try {
    return await diagrams.find((candidate) => candidate.detect(text))!.mount(element, text, options, current)
  } catch (error) {
    // An old mistake must not replace the new drawing in run() or in a custom element either.
    if (current()) throw error
  }
}

/**
 * The text with what a reader moved written into it: an actor's floor cell, a node's new place. `moved` is the
 * `detail` of the `tritone:move` event a mounted diagram fires. A position chosen with the pointer becomes a
 * line of the text this way, so a link, an image and an embed all show it.
 */
export function arrange(text: string, moved: Moved): string {
  return diagrams.find((candidate) => candidate.detect(text))!.arrange?.(text, moved) ?? text
}

/** Turns every element matching `querySelector` into a diagram, reading its text and its `data-model`. */
export async function run({ querySelector = '.tritone' } = {}) {
  for (const element of document.querySelectorAll<HTMLElement>(querySelector)) {
    if (element.dataset.processed) continue
    element.dataset.processed = 'true'
    await mount(element, element.textContent ?? '', { model: element.dataset.model }).catch((error) => {
      element.textContent = error instanceof Error ? error.message : String(error)
    })
  }
}

/** Defines `<tritone-diagram>`: the diagram as an element, for any framework or none. */
export function defineElement(name = 'tritone-diagram') {
  if (customElements.get(name)) return
  customElements.define(
    name,
    class extends HTMLElement {
      connectedCallback() {
        // A move reconnects the same element. Its first mount may still be loading or have replaced the text.
        if (requests.has(this)) return
        mount(this, this.textContent ?? '', { model: this.getAttribute('model') ?? undefined }).catch((error) => {
          this.textContent = error instanceof Error ? error.message : String(error)
        })
      }
    },
  )
}

export default {
  initialize,
  detect,
  render,
  mount,
  isHandle,
  hasSteps,
  hasSelection,
  hasCanvas,
  hasChoices,
  hasPositions,
  arrange,
  run,
  defineElement,
  registerDiagram,
  registerIcons,
  registerKind,
  registerModel,
  modelNames,
}

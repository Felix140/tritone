import { configureGraph, graph, modelNames, registerModel } from './diagrams/graph'
import type { MermaidLike } from './diagrams/graph/sources'
import { story } from './diagrams/story'
import { registerKind } from './diagrams/story/kinds'
import { TritoneError } from './diagrams/story/language/parser'
import { trail } from './diagrams/trail'
import {
  type Diagram,
  type Film,
  type FilmOptions,
  type Handle,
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
export { iso } from './diagrams/story/render/project'
export type { Actor, Entry, Kind, Message, Step, Story, Zone } from './diagrams/story/types'
export { CARRIED, decode, encode, kept, pack, seal, unpack, unseal } from './shared/address'
export type {
  CanvasHandle,
  ChoiceHandle,
  Diagram,
  Film,
  FilmOptions,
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
  TritoneError,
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

/**
 * Text → the pictures of a film of it, for whoever makes a video: how long the film lasts, its steps with what each
 * says, and `at(second)`, a complete SVG of the size of `frame`, still. A story, a trail and a sequence diagram have
 * one. It is pure, as `render` is: no page and no clock, and the same second is the same text. It rejects as `render`
 * does for a text that does not draw, with a `TritoneError` for a story and a trail and an `Error` for what Mermaid
 * refuses; with a `TritoneError` for a diagram that has no steps to play; and with an `Error` for a frame, a zoom, a
 * `clear` or a `lasts` no film is made with.
 */
export async function film(text: string, options: FilmOptions): Promise<Film> {
  const diagram = diagrams.find((candidate) => candidate.detect(text))!
  if (!diagram.film) throw new TritoneError(1, `a film plays the steps of a diagram, and a ${diagram.id} has none`)
  return diagram.film(text, options)
}

// A request takes precedence at once, but only a player ready to draw takes the element from the last one.
const requests = new WeakMap<HTMLElement, () => boolean>()
// The handle of the player each element holds, as `mount` gave it: what `run()` and the element let go, and the step
// and the view the element opens its next text on
const players = new WeakMap<HTMLElement, unknown>()
// The elements `run()` and `<tritone-diagram>` drew in: one a page called `mount` on since is the page's to let go
const ours = new WeakSet<HTMLElement>()

/**
 * Text → the interactive diagram inside `element`, or nothing if a later call took its place while it waited. It
 * resolves to the handle of the player it drew: `isHandle`, `hasSteps`, `hasSelection`, `hasCanvas`, `hasChoices` and
 * `hasPositions` say what that handle can do, with no cast and no guess of which player a text gets. A type registered
 * with `registerDiagram` gives what its own `mount` gives, which none of the six takes for a built-in handle.
 */
export async function mount(element: HTMLElement, text: string, options: Options = {}) {
  // a ref a framework has not filled yet, a ref handed whole, or a selector in place of the element
  if (element?.nodeType !== 1)
    throw new TypeError(
      `Tritone: mount draws in an element of the page, and was given ${element && typeof element === 'object' ? 'an object' : element}`,
    )
  const current = () => requests.get(element) === current
  requests.set(element, current)
  ours.delete(element)
  try {
    const player = await diagrams.find((candidate) => candidate.detect(text))!.mount(element, text, options, current)
    if (current() && player !== undefined) players.set(element, player)
    return player
  } catch (error) {
    // An old mistake must not replace the new drawing in run() or in a custom element either.
    if (current()) throw error
  }
}

/** Lets the player in `element` go, a mount still on its way too: `run()` and the element then give it back its text. */
function letGo(element: HTMLElement) {
  requests.delete(element)
  ours.delete(element)
  ;(players.get(element) as Partial<Handle> | undefined)?.destroy?.()
  players.delete(element)
}

/**
 * The text with what a reader moved written into it: an actor's floor cell, a node's new place. `moved` is the
 * `detail` of the `tritone:move` event a mounted diagram fires. A position chosen with the pointer becomes a
 * line of the text this way, so a link, an image and an embed all show it.
 */
export function arrange(text: string, moved: Moved): string {
  return diagrams.find((candidate) => candidate.detect(text))!.arrange?.(text, moved) ?? text
}

// What each element `run()` drew in held before, given back once the element leaves the page
const ran = new Map<HTMLElement, Node[]>()

/**
 * Turns every element matching `querySelector` into a diagram, reading its text and its `data-model`. First it lets go
 * the diagrams it drew whose element left the page, as the page a router showed before, and gives each element back
 * what it held, for a later `run()` to draw it again.
 */
export async function run({ querySelector = '.tritone' } = {}) {
  for (const [element, held] of ran) {
    if (element.isConnected) continue
    ran.delete(element)
    if (!ours.has(element)) continue
    letGo(element)
    element.replaceChildren(...held)
    delete element.dataset.processed
  }
  for (const element of document.querySelectorAll<HTMLElement>(querySelector)) {
    if (element.dataset.processed) continue
    element.dataset.processed = 'true'
    ran.set(element, [...element.childNodes])
    const drawing = mount(element, element.textContent ?? '', { model: element.dataset.model })
    ours.add(element)
    await drawing.catch((error) => {
      element.textContent = error instanceof Error ? error.message : String(error)
    })
  }
}

/** Whether the page goes on after `node`: the parser has closed it then. */
const followed = (node: Node | null): boolean => !!node && (!!node.nextSibling || followed(node.parentNode))

/**
 * Defines `<tritone-diagram>`: the diagram as an element, for any framework or none. It draws its text once it has
 * one, whole, and the text a framework writes into it later, on the step and the view of the player before. Out of the
 * page past a move, it lets its player go, and draws again where the reader was if it is put back.
 */
export function defineElement(name = 'tritone-diagram') {
  if (customElements.get(name)) return
  customElements.define(
    name,
    class extends HTMLElement {
      /**
       * What its text is read from: what the page put in it, then the text nodes a framework writes in it over the
       * player. A framework writes again in these while the player is in their place.
       */
      #taken: Node[] = []
      /** The text drawn, or on its way: none before the first, nor once it let its player go. */
      #text = ''
      /** The step and the view of the player before, which the next text opens on. */
      #kept: Options = {}
      /** A mistake written in place of the diagram. */
      #said?: Text
      // a text written in it, or in what it was read from; what a player writes in it is markup, never a text
      #watch = new MutationObserver((records) => {
        const texts = (record: MutationRecord) =>
          [...record.addedNodes].some((node) => node.nodeType === Node.TEXT_NODE)
        if (records.some((record) => record.type === 'characterData' || texts(record))) this.#read()
      })

      connectedCallback() {
        this.#watch.observe(this, { childList: true })
        for (const node of this.#taken)
          this.#watch.observe(node, { characterData: true, childList: true, subtree: true })
        // a move: the player, or the draw on its way, stays
        if (!requests.has(this)) this.#read()
      }

      disconnectedCallback() {
        // a move takes it out and puts it back in one go: only an element still out of the page lets its player go
        queueMicrotask(() => {
          if (this.isConnected) return
          this.#watch.disconnect()
          if (!ours.has(this)) return
          this.#keep()
          this.#text = ''
          letGo(this)
          this.replaceChildren(...this.#taken)
        })
      }

      #keep() {
        const before = players.get(this)
        if (isHandle(before)) this.#kept = { step: hasSteps(before) ? before.step : undefined, view: before.view }
      }

      /** Draws the text the page wrote in it, or in what it was read from, once it is not blank. */
      #read() {
        const own = [...this.childNodes].filter(
          (node): node is Text => node.nodeType === Node.TEXT_NODE && node !== this.#said,
        )
        const joined = (nodes: Node[]) =>
          nodes.map((node) => (node.nodeType === Node.COMMENT_NODE ? '' : node.textContent)).join('')
        // A type the page registered may draw words in the element, which read again would draw for ever
        const builtIn = [story, trail, graph].includes(diagrams.find((diagram) => diagram.detect(this.#text))!)
        // Before its first text, its text is all the page put in it. Then it is a text the page writes in the element: a
        // blank one, as a node a framework fills later, is only watched
        const written = !this.#text || (builtIn && Boolean(joined(own).trim()))
        if (written) this.#taken = this.#text ? own : [...this.childNodes]
        for (const node of written ? this.#taken : own)
          this.#watch.observe(node, { characterData: true, childList: true, subtree: true })
        // The first text of a page that streams in may be half here: it is whole once the page goes on after the
        // element, or ends
        if (!this.#text && document.readyState === 'loading' && !followed(this)) {
          const ended = () => {
            if (!this.#text && this.isConnected) this.#read()
          }
          document.addEventListener('DOMContentLoaded', ended, { once: true })
          return
        }
        const text = joined(this.#taken)
        // a text written over the player is drawn even when it is the same, as hydration writes it back
        if (text.trim() && (written || text !== this.#text)) this.#draw(text)
      }

      #draw(text: string) {
        this.#text = text
        this.#keep()
        const drawing = mount(this, text, { ...this.#kept, model: this.getAttribute('model') ?? undefined })
        const asked = requests.get(this)
        ours.add(this)
        drawing.then(
          (player) => {
            // drawn as the element left the page and let go: the player goes too, and the element has its text again
            if (player === undefined || this.isConnected || requests.get(this) === asked) return
            ;(player as Partial<Handle> | null)?.destroy?.()
            this.replaceChildren(...this.#taken)
          },
          (error) => {
            if (requests.get(this) !== asked) return
            // the mistake in place of the diagram, as on a first draw: the player before it goes
            this.#said = new Text(error instanceof Error ? error.message : String(error))
            letGo(this)
            this.replaceChildren(this.#said)
            this.#watch.takeRecords()
          },
        )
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

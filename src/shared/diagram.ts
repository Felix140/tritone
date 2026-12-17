/** Options every diagram type receives. A diagram reads the ones it understands. */
export interface Options {
  /**
   * Graph diagrams: name of a registered model (`planes`, `nodes`, `city`, `tree`, `ring`, `stages`, `lanes`,
   * `dominators`, `sankey`, `matrix`), or `flat`, the graph drawn as the flat map of stories. Story diagrams: `flat`
   * draws the story as a flat map, the same floor seen from straight above; any other is the floor, with no error.
   * A sequence diagram of Mermaid is played as a story: flat with `flat`, on its floor with any model there is.
   */
  model?: string
  /**
   * Story diagrams and trails: the step to open on, counted from 0. Given to `render`, the picture is that step, still.
   * The player of a trail given none opens on the milestone marked `now`.
   */
  step?: number
  /**
   * Story diagrams, given to `render`: false leaves the paper out, for a drawing that goes on a surface of the page's
   * own, with something drawn behind it. A picture that stands on its own keeps it.
   */
  paper?: boolean
  /**
   * The scene as a canvas: it takes the room its element has, and the reader zooms and moves around in it. In a
   * story the reader also drags actors to other floor cells. Give the element a height.
   */
  canvas?: boolean
  /** The `view` of the diagram that was in the element before, to open on the same framing. */
  view?: unknown
  /**
   * Story diagrams: false leaves out the line under the player that says its keys, for a page that says them
   * somewhere of its own.
   */
  keys?: boolean
  /**
   * Story diagrams, as a canvas: true plays the story as a film. Motion is on, and each step goes on to the next
   * by itself, the last one to the first, until the reader takes the story with a press or the keyboard. A film
   * holds while less than half of its scene is in the window. Nothing of it for a reader who asked for less motion.
   */
  play?: boolean
  /**
   * Story diagrams: false draws the player with no control of its own: no button, no row of steps and no line of
   * keys. For a film only to watch, which nothing a reader does takes and which the page holds with a button of its
   * own (`hold` of what `mount` gives); under less motion it is the step it opens on, still.
   */
  controls?: boolean
  /**
   * Story diagrams: true shows every link at once. Everyone is on the stage from the first step and every route is
   * drawn in the ink, with the step playing over them: the whole wiring of a system, in sight while a flow goes
   * through it. A player has a control for it after Next, and opens with it pressed; given to `render`, the picture
   * has it.
   */
  links?: boolean
}

/** What a reader moved with the pointer: the `detail` of a `tritone:move` event. */
export interface Moved {
  /** The one that was dragged. None when a control put every one back where it was. */
  id?: string
  /**
   * Where each thing that has a place now is: the floor cell of an actor, how far a node went from its place. An
   * empty one, `[]`, is of a thing that is back where its diagram puts it: the text keeps no place for it.
   */
  at: Record<string, number[] | undefined>
  /**
   * The model the diagram is drawn in. A graph keeps the places of each model apart, and writes these for this one:
   * on the map of `flat` they are cells, as an actor's are. A story's cells are the same in every model.
   */
  model?: string
}

/**
 * A diagram type, as in Mermaid: it knows its own text, and how to turn it into a picture.
 * Register one with `tritone.registerDiagram()` to add a language or a renderer from outside.
 */
export interface Diagram {
  id: string
  /** True when `text` is written for this diagram. Diagrams are asked latest registered first. */
  detect(text: string): boolean
  /** A complete SVG that needs no script: static, or playing on its own. */
  render(text: string, options: Options): Promise<string>
  /** After a wait, write to the element only if this is still the latest call to `mount` on it. */
  mount(element: HTMLElement, text: string, options: Options, current?: () => boolean): Promise<unknown>
  /** The text with what the reader moved written into it. A type nothing can be moved in leaves this out. */
  arrange?(text: string, moved: Moved): string
}

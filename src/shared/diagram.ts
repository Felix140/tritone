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
  /**
   * A canvas: `'page'` leaves the page its scroll over the scene, whatever the view. One finger that goes up or down
   * and the wheel alone scroll the page even once the view is zoomed or moved, by the reader or by the camera of
   * Motion; a finger that goes sideways, a pinch, Ctrl or ⌘ and the wheel, a drag of the mouse, the buttons and the
   * keys still move and zoom it. For a diagram a reader scrolls on from, as at the top of a page. Without it a view
   * that is zoomed or moved keeps every finger and the wheel.
   */
  scroll?: 'page'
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
   * False draws a player with no control of its own. A story, a trail and a sequence diagram have no button, no row of
   * steps and no line of keys: for a film only to watch, which nothing a reader does takes and which the page holds
   * with a button of its own (`pause` of what `mount` gives), or for a page that draws controls of its own; under less
   * motion it is the step it opens on, still. A graph in space has no button that zooms or shows the whole drawing, for
   * a page with its own (`zoomIn`, `zoomOut` and `fit`): its legend, its panel and its keys stay. The map of a graph has
   * none of its buttons, and keeps its side and its keys.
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
  /**
   * The one that was dragged. None when every one was put back where it stood before the first drag, by Put the actors
   * back or by `resetPositions` of a page.
   */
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
 * What every handle a built-in player gives has. `mount` resolves to the handle of the player it put in the element,
 * and `isHandle` tells one from whatever a type registered with `registerDiagram` gives. What else a handle can do has
 * a type and a check of its own, each true or false apart from the others: `StepHandle` and `hasSteps`,
 * `SelectionHandle` and `hasSelection`, `CanvasHandle` and `hasCanvas`, `ChoiceHandle` and `hasChoices`,
 * `PositionHandle` and `hasPositions`. A command
 * every built-in player has goes here, one only some have in the type of what it is for, and an ability no handle had
 * yet in a type and a check of their own; each ships with its code in every player that has it, which writes it in
 * `abilities`, so a type never says what no player does.
 */
export interface Handle {
  /**
   * Where the reader is looking, and in a graph in space from which angle: hand it to the next `mount` of the element
   * as `view`, to open there again. Its numbers are the player's own.
   */
  readonly view: unknown
  /**
   * Lets the element go, for a page that takes the diagram away: a route that changes, a dialog that closes, a
   * component that goes. Every listener, frame, timer and observer of the player ends, as when a later `mount` takes
   * the element, its markup goes, and the element is as the page had it, with its own attributes and classes. Only the
   * handle that holds the element lets it go: a second call, or one on a handle a later `mount` replaced, does
   * nothing. Every command of such a handle does nothing either, and its `view`, with the `step` of a player of steps,
   * still says where the reader was.
   */
  destroy(): void
  /**
   * What the player says of itself now, for a page that shows it in controls of its own: a frozen object, the same one
   * as long as nothing in it changed, so two reads compare by identity. Each field is there where the player has it:
   * see `Snapshot`. Once a later `mount` or `destroy` ended the player, it gives what the player said last.
   */
  getSnapshot(): Snapshot
  /**
   * Calls `listener` after each change of what `getSnapshot` gives, once the turn that changed it is over: what one
   * press, key, command, advance of a film, hold or end of a step changes is one call, and nothing calls it while
   * nothing changes. Gives back the function that ends it, which does nothing called again. A later `mount` in the
   * element and `destroy` end every listener, and a handle that ended keeps none. Both functions work passed on alone,
   * as `useSyncExternalStore` of React takes them.
   */
  subscribe(listener: () => void): () => void
}

/**
 * The handle of a player of steps: a story, on its floor or flat, a trail, and a sequence diagram of Mermaid, which
 * plays as a story. A graph drawn as a map plays its one step for ever, and is none: `hasSteps` is false for it.
 */
export interface StepHandle extends Handle {
  /** The step on screen, counted from 0. */
  readonly step: number
  /**
   * Shows a step, counted from 0, from its start: one before the first is the first, one past the last the last.
   * `NaN` and a number that is not whole, as `1.5`, change nothing.
   */
  show(index: number): void
  /** Goes back one step, as Back and ← do. At the first step it changes nothing. */
  previous(): void
  /**
   * Goes on one step, as Next and → do. At the last step it changes nothing: the drawing, its clock and a pause stay
   * as they are.
   */
  next(): void
  /** Plays the step on screen again from its start, as R does. */
  replay(): void
  /** The title of each step, in their order, as plain text: `''` for a step with none. */
  readonly titles: readonly string[]
  /**
   * Each flow of a story that has them, in their order: its title and its subtitle, as plain text, and its first step,
   * counted from 0 among all the steps. None for a story with no flow, a trail and a sequence diagram.
   */
  readonly flows: readonly { readonly title: string; readonly subtitle?: string; readonly first: number }[]
  /**
   * Plays the step on screen, as the button that runs it does: on from where a pause held it, and from its start again
   * once it has played all it has, but in a film, which goes on to the next step by itself. A film out of sight plays
   * on once it is back. While the step plays it changes nothing.
   */
  play(): void
  /**
   * Pauses the step on screen, its camera and, in a film, the step after it, as `hold(true)` does: until `play()`,
   * `hold(false)` or a step shown, and a film stays paused when it comes back into sight. Paused, it changes nothing.
   */
  pause(): void
  /**
   * Ends a film, and shows the first step paused at its start, with the camera of Motion on its first shot, until a
   * command: `play()` plays it from there. Nothing the reader or the window does starts the film again, and a page that
   * wants one mounts the text again with `play: true`. Where the actors stand, the text and Motion stay as they are.
   */
  stop(): void
  /**
   * Holds the story where it is, `true`, or lets it play on, `false`: the step on screen, its camera and, in a film,
   * the step after it. `true` is `pause()`, and `false` is `play()` but for a step that has played all it has, which it
   * leaves as it is. A film it holds stays held when it comes back into sight, and a step shown after it plays.
   */
  hold(on: boolean): void
  /** What the player of steps says of itself: every field of `StepSnapshot`. */
  getSnapshot(): StepSnapshot
}

/**
 * The handle of a graph of Mermaid text, drawn in space by a model or flat as a map: a page selects one of its nodes,
 * as a press on it does, and follows which one is selected, `selected` of its snapshot. A sequence diagram plays as a
 * story, and has none.
 */
export interface SelectionHandle extends Handle {
  /**
   * Selects the node whose id is this string, `'0'` among them, or the bar at this place among the items of a model
   * that draws bars, a number: it is lit with its links, it says it is pressed, and the side says what it says of it,
   * as after a press on it. With none, `null` or `undefined`, nothing is selected. An id no node has, a number that is
   * no bar (a map draws none) and the one already selected change nothing. The keyboard stays where it is, and nothing
   * moves: the text, where the nodes stand and the view stay as they are, and no `tritone:move` is sent.
   */
  select(id?: string | number | null): void
  /** What the graph says of itself: which node or bar is selected, and on a map what its one step does. */
  getSnapshot(): Snapshot & SelectionSnapshot
}

/**
 * The handle of a player drawn as a canvas (`canvas: true`), which the reader zooms and moves around in: a story, on
 * its floor or flat, a trail, a sequence diagram, the map of a graph and a graph in space. Each command does what its
 * button and its key do, by the same factor and within the same limits, over the same few frames, and leaves the
 * keyboard where it is. Under Motion the view is then the reader's, as after their own zoom: the camera lets it go
 * until the next step. None moves a node or an actor, and none plays a step again. A player in a page has none:
 * `hasCanvas` is false.
 */
export interface CanvasHandle extends Handle {
  /** Zooms in about the middle of what is on screen, as Zoom in and `+` do. */
  zoomIn(): void
  /** Zooms out about the middle of what is on screen, as Zoom out and `-` do. */
  zoomOut(): void
  /** Shows the whole drawing again, as Show the whole diagram and `0` do. */
  fit(): void
}

/**
 * The handle of a player of stories that offers its reader a choice: a story, on its floor or flat, a trail, a sequence
 * diagram and the map of a graph as a canvas, and a story in a page that has every link at once to offer. Each setter
 * does what the control of its choice does, and leaves the keyboard where it is. Where the player does not offer that
 * choice now, and for the value it has already, it changes nothing, and so does a value that is not `true` or `false`:
 * `canSetBare`, `canSetLinks` and `canSetMotion` of the snapshot say which it offers, and `bare`, `links` and `motion`
 * what each is. A choice stays with the element, as a class of it, for the story mounted there next.
 */
export interface ChoiceHandle extends Handle {
  /**
   * Puts the words beside the scene away, `true`, as the button with the eye does, or brings them back, `false`, as it
   * and Escape do: the title, the metrics, the legend, the narration and the keys. The player keeps its name for a
   * screen reader, and the keyboard, where it was in the words, goes to the player. Apart from `controls: false`,
   * which draws no control and leaves the words.
   */
  setBare(on: boolean): void
  /**
   * Draws every link at once, `true`, or each as the story reaches it, `false`, as the button of every link does: the
   * step on screen plays again from its start over them.
   */
  setLinks(on: boolean): void
  /**
   * Turns Motion on, `true`, as its button does: the step on screen plays again from its start with a camera that
   * follows it. Or off, `false`: the camera lets go, nobody stands lit, the whole drawing is back, a trail writes its
   * step again whole, and a film ends for good on the step on screen. That step plays on, but where its page holds
   * it. Unlike `stop`, the step stays.
   */
  setMotion(on: boolean): void
  /** What the player says of itself, with every field of the choices it may offer. */
  getSnapshot(): Snapshot &
    Pick<StepSnapshot, 'motion' | 'canSetMotion' | 'bare' | 'canSetBare' | 'links' | 'canSetLinks'>
}

/**
 * The handle of a player whose reader drags its actors to other cells: a story, on its floor or flat, a sequence
 * diagram and the map of a graph, as a canvas. A page puts them back where they stood before the first drag, as Put
 * the actors back does, and follows whether one stands elsewhere, `canResetPositions` of the snapshot: for a page
 * with controls of its own, `controls: false`, which hides that button. A trail, whose stations stand where its road
 * puts them, and a graph in space, which has no such button, have none.
 */
export interface PositionHandle extends Handle {
  /**
   * Puts every actor back where it stood before the reader dragged the first, as Put the actors back does: in its cell
   * of the text, and one the text gives no cell to where the layout puts it. The player remembers where that was
   * across every mount of the text `arrange` gave in the element, and a text changed in any other way starts from the
   * places it says. The step on screen stays, and plays again from its start as after a drag, which lifts a pause;
   * the keyboard stays where it is, and so does the part of the drawing the reader zoomed to, which under Motion the
   * camera takes again. The element is sent the one `tritone:move` the button sends, with no `id`: whoever holds the
   * text writes it back with `arrange`. While no actor stands elsewhere, or the reader holds one, it changes nothing
   * and sends nothing. Unlike `fit`, it leaves the view to the reader, and unlike `stop`, the step and a film stay.
   */
  resetPositions(): void
  /** What the player says of itself, with whether an actor stands elsewhere. */
  getSnapshot(): Snapshot & Pick<StepSnapshot, 'canResetPositions'>
}

/** What a player of steps says of itself, for a page that draws Back, Next and Play of its own: see `getSnapshot`. */
export interface StepSnapshot {
  /** The step on screen, counted from 0. */
  readonly step: number
  /** How many steps there are. */
  readonly steps: number
  /** Whether a step comes before the one on screen, which Back goes to. */
  readonly hasPrevious: boolean
  /** Whether a step comes after it, which Next goes to. */
  readonly hasNext: boolean
  /**
   * What the step on screen does: it plays, it holds where it was paused, by the reader, by the page or as a film out
   * of sight, or it has played all it has, where Play shows it again. A film says `'ended'` too while it rests on a
   * step before it goes on by itself, which `film` tells apart: `pause()` holds it there, and `play()` changes
   * nothing. A step drawn still, for a reader who asked for less motion, has played all it has, until the page
   * pauses, holds or stops it: `'paused'` there too.
   */
  readonly playback: 'playing' | 'paused' | 'ended'
  /**
   * Whether the story goes on to the next step by itself: a film, until the reader takes it, the page stops it or
   * turns Motion off, and not while the reader asks for less motion.
   */
  readonly film: boolean
  /** Whether Motion is on: a camera follows each step. */
  readonly motion: boolean
  /**
   * Whether the player offers Motion now, which `setMotion` of a `ChoiceHandle` turns on and off: in a canvas, but on
   * the map of a graph, and while the reader has not asked for less motion.
   */
  readonly canSetMotion: boolean
  /** Whether the reader asked their system for less motion: nothing moves, and Motion is not offered. */
  readonly reducedMotion: boolean
  /** Whether the scene is alone, with the words beside it put away. */
  readonly bare: boolean
  /** Whether the player offers the scene alone, which `setBare` turns on and off: in a canvas. */
  readonly canSetBare: boolean
  /** Whether every link is drawn at once, and not only as the story reaches it. */
  readonly links: boolean
  /**
   * Whether the player offers every link at once, which `setLinks` turns on and off: in a story of more than one step
   * where a message travels, which a trail is not.
   */
  readonly canSetLinks: boolean
  /**
   * Whether an actor stands somewhere else than before the reader dragged the first, which `resetPositions` of a
   * `PositionHandle` puts back as Put the actors back does: once a drag is let go, and until every actor is back. Only
   * where a reader drags the actors: in a canvas, but on a trail.
   */
  readonly canResetPositions: boolean
}

/** What a graph of Mermaid text says of its selection: see `SelectionHandle`. */
export interface SelectionSnapshot {
  /**
   * The id of the node selected, the place of the bar selected, a number, or `null` while nothing is: a press, a key,
   * a link of the side and `select` change it alike, and a pointer that hovers and a drag do not.
   */
  readonly selected: string | number | null
}

/**
 * What a handle says of its player, each field where the player has it. A player of steps has every one of
 * `StepSnapshot`. The map of a graph drawn `flat` has them too, for its one step, which plays for ever with no
 * Motion: `steps` is 1, `film` and `motion` are false, `links` is true, and of the choices it offers the scene alone,
 * in a canvas. It says `selected` too, as a graph drawn in space by a model does, which says nothing else.
 */
export type Snapshot = Partial<StepSnapshot & SelectionSnapshot>

/**
 * What each handle a built-in player gave can do, by the handle: what the checks below read. A player writes its own
 * as it gives it, and nothing else does, so the result of a type a page registered is none of them, whatever it holds.
 */
export const abilities = new WeakMap<object, ('steps' | 'selection' | 'canvas' | 'choices' | 'positions')[]>()

// The checks are functions, as everything the default export of index.ts holds: its declaration names each by its own
// type, which a constant would give as a type of the module, `import(".")`, that no project of Node can read

/** True for a handle a built-in player gave: it has a `view`. */
export function isHandle(value: unknown): value is Handle {
  return typeof value === 'object' && value !== null && abilities.has(value)
}

/** True for the handle of a player of steps: a story, a trail, a sequence diagram of Mermaid. See `StepHandle`. */
export function hasSteps(value: unknown): value is StepHandle {
  return isHandle(value) && abilities.get(value)!.includes('steps')
}

/** True for the handle of a graph of Mermaid text, in space or flat, whose nodes a page selects. See `SelectionHandle`. */
export function hasSelection(value: unknown): value is SelectionHandle {
  return isHandle(value) && abilities.get(value)!.includes('selection')
}

/** True for the handle of a player drawn as a canvas, which a page zooms and fits. See `CanvasHandle`. */
export function hasCanvas(value: unknown): value is CanvasHandle {
  return isHandle(value) && abilities.get(value)!.includes('canvas')
}

/** True for the handle of a player of stories that offers its reader a choice, which a page sets. See `ChoiceHandle`. */
export function hasChoices(value: unknown): value is ChoiceHandle {
  return isHandle(value) && abilities.get(value)!.includes('choices')
}

/** True for the handle of a player whose actors a reader drags, which a page puts back. See `PositionHandle`. */
export function hasPositions(value: unknown): value is PositionHandle {
  return isHandle(value) && abilities.get(value)!.includes('positions')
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
  /**
   * After a wait, write to the element only if this is still the latest call to `mount` on it. Resolve to the handle of
   * what was drawn, an object of the type's own, or to nothing once a later call took the element: `mount` hands it
   * to the page as it is, and the checks of a built-in handle, `isHandle` among them, are false for it. A built-in
   * player that held the element is not told of it, and goes on until its own `destroy`; a type that starts work of
   * its own, a listener on the element or a timer, ends it with a `destroy` of its own handle.
   */
  mount(element: HTMLElement, text: string, options: Options, current?: () => boolean): Promise<unknown>
  /** The text with what the reader moved written into it. A type nothing can be moved in leaves this out. */
  arrange?(text: string, moved: Moved): string
  /** The text as the pictures of a film, in a frame: see `Film`. A type that has no steps to play leaves this out. */
  film?(text: string, options: FilmOptions): Promise<Film>
}

/**
 * What the pictures of a film are asked for with. `frame` is the width and the height of a picture, in pixels. `zoom`
 * is how many of those pixels stand for one of a screen, which is what sizes a label: 2 for a frame of 1080 lines read
 * as a stage of 540, and without it the screen is 540 pixels on its shorter side. `clear` is how much of the frame, at
 * its top and at its foot, whoever makes the film writes its words over, in pixels of the frame: the camera holds who
 * plays between the two. The picture still fills the frame, and the rest of the diagram may show there: the words go
 * on a paper of their own. `lasts` is how long each step is held at the least, in seconds, which is the time those
 * words take to read: without it, what its messages take, and a rest. `model` and `links` are those of `render`: the
 * floor or `flat`, and every link from the first step. `flow` is which flow of a story that has them, counted from 0:
 * without it, or past the last, the first.
 *
 * A film is refused, with an `Error` that says what it was given, for a `frame` or a `zoom` that is not over 0, a
 * `clear` that leaves the frame none of its height, and a step that lasts no number of seconds.
 */
export interface FilmOptions extends Pick<Options, 'model' | 'links'> {
  frame: readonly [width: number, height: number]
  zoom?: number
  clear?: readonly [top: number, foot: number]
  lasts?: number[]
  flow?: number
}

/**
 * A diagram that plays, as the pictures of a film: how long it lasts and the picture of any second of it, with what
 * whoever makes the film writes over the pictures. Every word of it is plain text.
 */
export interface Film {
  /** `''` for a diagram with no title. */
  title: string
  subtitle?: string
  /** The flow the film is of, for a story that has them. */
  flow?: { title: string; subtitle?: string }
  /** How long the film lasts, in seconds. */
  seconds: number
  /** The second its camera leaves the last step for the whole diagram, which it ends on. */
  leaves: number
  /**
   * Each step with the seconds it starts and ends at, from where the one before ends, the last one to `leaves`: the
   * first starts once the film has opened. What a step says ends with its idea.
   */
  steps: { from: number; to: number; title: string; say: string[] }[]
  /** The paper, the ink and the soft ink of a drawing in each theme: what words over a picture are written with. */
  colours: Record<'light' | 'dark', { paper: string; ink: string; soft: string }>
  /**
   * The picture of a second: a complete SVG of the size of the frame, still, in both themes as that of `render` is.
   * The same second is the same text, in any order. A second before the film is its first, and one past it its last;
   * `NaN` is no second, and throws. The rules that light a picture are for its own drawing, nested in a class that
   * is named after its step and after them: two pictures in one tree each keep their light.
   */
  at(second: number): string
}

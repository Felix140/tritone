/**
 * The page `canvas.test.ts` opens in a browser: a story and a graph view, each as a canvas the width of a phone,
 * and what fingers do to them. The fingers are made up: the pointer events a touch screen sends, given to what a
 * finger landed on and then to the stage. What the browser itself does with a finger, scrolling the page by
 * `touch-action`, is not played here: only the rule that asks for it is read.
 *
 * A canvas writes nothing while events come: what they come to waits for the next frame. So the page is read a frame
 * after the fingers moved, and how many times the view was written, before that frame and by it, is counted.
 *
 * A view does not always jump: a floor let go while it moves glides on, and a button takes the view to the next
 * zoom over a few frames. So a case that pressed a button waits for the view to be still, and the glide, what stops
 * it and the eased zoom are measured, on a story and for a reader who asked for less motion.
 *
 * Then a stage made by hand, with nothing of a player on it: the pixels of a unit as `canvas` tells them, beside what
 * the page says they are.
 *
 * Then a graph view as a canvas, narrow and wide, zoomed in until its floor is larger than its widget: what cuts
 * the drawing, and what lies over it. There the browser is asked what is under a point, as a press would find it.
 *
 * Last, what the test uses with real input once it has read the cases: the row of a story of 35 steps, a story of two
 * flows, the map of a graph as the model `flat` hands it to the player, and the canvases whose page keeps its scroll,
 * one of them this page again in a frame, which it is when its address ends in `?frame`.
 */

import { mapOf } from '../../diagrams/graph/map'
import { sideOf } from '../../diagrams/graph/mount/panel'
import { mountScene } from '../../diagrams/graph/mount/widget'
import type { Graph, Scene } from '../../diagrams/graph/types'
import { story as stories } from '../../diagrams/story'
import { flat } from '../../diagrams/story/flat/render'
import { parseStory } from '../../diagrams/story/language/parser'
import { mountStory } from '../../diagrams/story/mount/player'
import { TAIL } from '../../diagrams/story/render/camera'
import { drawStory } from '../../diagrams/story/render/renderer'
import { tools } from '../../diagrams/story/render/tools'
import {
  arrange,
  defineElement,
  hasCanvas,
  hasChoices,
  hasPositions,
  hasSelection,
  hasSteps,
  initialize,
  iso,
  mount,
  render,
  run as runAll,
} from '../../index'
import { handleSvg } from '../../server'
import { encode } from '../address'
import type { Moved, Snapshot } from '../diagram'
import type { FoundIcon } from '../icons'
import { canvas, EXPAND } from './canvas'

/** What two fingers that part did to a canvas. */
export type Pinch = {
  /** What the stylesheet leaves to the browser of a finger on the stage, before and after. */
  touch: [before: string, after: string]
  /** How many times further apart the fingers ended, and how many times larger the drawing. */
  parted: number
  grew: number
  /** How far the point of the drawing that was between the fingers ended from the point between them, in pixels. */
  off: number
  /** How many times the view was written while the fingers moved, and by the frame that followed. */
  writes: number[]
}
export type Cases = {
  order: {
    rejected: boolean
    mounted: boolean[]
    steps: (string | null | undefined)[]
    step?: number
    nodes: (string | undefined)[]
  }
  rests: { errors: string[]; films: [string, number, boolean, boolean][] }
  mixed: string[][]
  graphKeys: [string, boolean, boolean][]
  /** What the stylesheet leaves to the browser of a finger on a story: once the finger has moved the view, then
   * once the browser took it to scroll the page. */
  scrolled: string[]
  /**
   * Motion over a page that keeps its scroll (`scroll: 'page'`), on a step of two messages between two pairs of actors,
   * its clock held in the first and then set in the second: how far the camera took the drawing, in pixels, after a
   * wheel alone, after one a listener of the page prevented, as a page that scrolls by its own hand does, after Ctrl and
   * the wheel, after a finger the browser took to scroll the page, and after a press. And whether the canvas prevented
   * the wheel alone.
   */
  lent: { went: number[]; prevented: boolean }
  /**
   * A finger that landed on an actor, went past the edge of its cell and was then taken by the browser to scroll the
   * page: on a story whose step its reader paused, over a page that keeps its scroll with a view that reader zoomed
   * (`floor`, `flat`) and with no such option on a drawing that is whole (`whole`), and under Motion with the clock of
   * the drawing held (`motion`). Whether the story was drawn again under the finger, what the button that runs the step
   * does before and after, the second of the step before and after, whether the view is the one it was, how far the
   * actor is from where it stood, in pixels, how many moves were told, and how far the camera then took the drawing
   * once the clock was set in a later message.
   */
  unmoved: Record<
    'floor' | 'flat' | 'whole' | 'motion',
    { drawn: boolean; playback: string[]; time: number[]; same: boolean; back: number; told: number; went: number }
  >
  /** After a drag is interrupted, only a fresh press on the shape can move it. */
  cancelled: { preview: number; restored: number; reentered: number; touch: string; moves: number[] }[]
  restoredCells: string[]
  edits: { from: string[]; texts: string[] }
  /** A drag of the view in more moves than a frame holds: how many times the view was written while they came and
   * by the frame that followed, and how far the point that was under the pointer ended from it, in pixels. */
  burst: { writes: number[]; off: number }
  /** A floor let go, in pixels: how far the view went on by itself the way it was dragged when it was let go
   * while it moved, and how far when the pointer had rested first. How far a view that glides went after a pointer
   * landed on it, and after that pointer left. The size of the drawing a frame after a press on zoom, and at rest,
   * over its size before. Last, how far it went on when let go while it moved in a frame its page loaded lazily. */
  glide: { on: number; rested: number; stopped: number[]; eased: number[]; late: number }
  /** The same for a reader who asked for less motion: how far a floor let go while it moved went on, and the size
   * of the drawing a frame after it was sent to twice its size, over its size before. Then, on a story, whether it
   * has the control of Motion, and how many actors are on their way in or out as its next step comes. */
  calm: { on: number; eased: number; motion: boolean; grew: number }
  /**
   * Motion on a story of four actors whose first step is a message between two. With the clock of the drawing held
   * at a moment, the size of the drawing over its size fitted, and where the two actors are in the stage, each way
   * from 0 to 1: before the message leaves, halfway, and once the step is over. How far the drawing went, in pixels,
   * when the reader pressed the stage and the clock went on. How an actor with no part in the step is
   * drawn under Motion, and after it. Whether the control says it is on, on again in the story mounted next in the
   * same element, and off. And once it is off: whether the whole drawing is back.
   */
  film: {
    close: Shot
    halfway: Shot
    group: Shot
    taken: number
    rest: string[]
    pressed: (string | null)[]
    whole: boolean
    /** How well each of the two signs of the control is seen, the camera then the square: while on, and once off. */
    sign: string[][]
    /**
     * How Back and Next are painted, as picture, what moves it and how solid: Next at the first step while Motion
     * is on, Back at the last one while it is on, and Back again once it is off.
     */
    lit: string[]
    /**
     * The control itself, in a player wide enough for its name: whether its name is seen, how wide it is when it is
     * not, whether its band fills it or is a line around it, and the colour of what is on it. Before a press, while
     * on, and once off.
     */
    band: (string | number | boolean)[][]
    /**
     * The second step of a funnel, where three actors each send a message to a fourth, together. With the clock of
     * the drawing held at the start of the step, where each of the three and the one they send to is in the stage,
     * each way from 0 to 1.
     */
    together: number[][]
    /**
     * In a frame its page loaded lazily, the first step of that funnel, chosen while the camera held the second: the
     * width of the part of the drawing on screen three frames later, over its width before.
     */
    late: number
    /**
     * A step of two messages one after the other, between two pairs of actors far apart. With the clock held while
     * the first is on its way, as it lands and the second leaves, and while the second is on its way: the size of
     * the drawing over its size fitted, and where the four are in the stage, each way from 0 to 1.
     */
    apart: { size: number; at: number[][] }[]
    /**
     * Who is lit, with the clock of the drawing held at the moment itself: the ids of the shapes and the names marked,
     * sorted. In the second step of the story, of three rounds: in the first, as the camera turns from the second to
     * the third, in the third, while it draws back to everyone in the step, and after. Then in the step of two flows
     * apart: in the first, as the camera turns, in the second.
     */
    shone: string[][]
    /**
     * How the first round of that step of three is drawn: the width of the contour of the API, lit, and of the log,
     * which plays in another round; whether their names are on the ink; whether the shadow of the API is in the colour
     * of its shape; and how solid the browser is, which has no part, and its name. With the clock alone, while a mouse
     * is over the log, and once it has left.
     */
    looks: { rim: string[]; inked: boolean[]; glow: boolean; rest: string[] }[]
    /** How large the shadow of the API is, lit: close, and on a stage from far, where the names are left out. */
    glows: string[]
    /**
     * One message whose ends are further apart than a narrow stage shows, with the clock held at a half, at two thirds
     * and at nine tenths of its seconds: whether who gets it is whole in the stage, its shape and its name, and
     * whether who sends it is.
     */
    ahead: boolean[][]
    /**
     * What runs along a route, with the clock of the drawing held at moments of its way, one after the other, and the
     * camera at rest: how far inside the stage it is, in pixels, the nearest it is to an edge. That long message on the
     * floor and one across a flat map of eight in a row, each at a quarter, a half and three quarters of its seconds;
     * and the walk of a trail as a chart around the end of a row, at two, four and six tenths of its own.
     */
    kept: number[][]
    /**
     * What runs along a route with the clock running, read at every frame its player writes: how far inside the stage
     * it is, as a part of the stage, the nearest it is to an edge. Two messages one after the other on a flat map, the
     * second leaving far from where the first lands: for each, where it is as it sets off and the nearest it comes to
     * an edge while it is on its way (`rounds`). Two messages that play together, further apart than the stage
     * shows, then an answer: the same of each of the three (`together`); where the two are once the camera rests,
     * the handle having paused the step as they land (`paused`); and the most the middle of the view moves between
     * two of the ten frames after the handle plays it again, as a part of what the stage shows and for a sixtieth of
     * a second (`resumed`). And a message on a long way, with one frame that comes a fifth of a second late in the
     * middle of it: where the message is in that frame, how far the middle of the view went in it for each sixtieth
     * of a second it took, and the most it goes in any other frame of that way (`late`).
     */
    live: { rounds: number[][]; together: number[][]; paused: number[]; resumed: number; late: number[] }
  }
  /**
   * Zoom in twice, Zoom out and Show the whole diagram, on three twins side by side of each player drawn as a canvas: a
   * story, on its floor and flat, the map of a graph and a graph in space, one twin moved by the buttons of the player,
   * one by the keys on its stage and one by the commands of its handle, called from a button of the page that has the
   * keyboard. After each, whether the three show the same view once all are at rest, and whether the keyboard is still
   * on the button of the page; then, of the twin of the commands, whether its drawing and its step, or the angle and
   * the node selected of the graph, were kept. What `hasCanvas` says of each player as a canvas, then in a page. A
   * graph in space with no controls: how many buttons that zoom or fit it has, whether its stage takes the keyboard,
   * whether a command and then a key moved its view, and whether its panel and its legend are there. A story under
   * Motion: whether a command leaves its view where it put it, frames later, with the drawing and the step as before.
   * And how many moves every one of them told.
   */
  framed: {
    moves: string[]
    kept: string[]
    canvas: boolean[]
    bare: (number | boolean)[]
    motion: boolean[]
    told: number
  }
  /**
   * A film: the same story, mounted by a page that asks for one, in a frame under the window. Whether Motion is on.
   * Whether its clock is stopped: out of the window, in it, out again, in again; then held by its page, out of the
   * window and in it again, and let go. And the step on screen each time the clock is set past the end of a step and
   * its rest: three times, then once more after a press on the scene. Whether the scene takes the pointer: while the
   * film plays, and once it was pressed. Then a film only to watch, with no controls, once pressed and given the
   * keyboard: whether it is still a film, and whether its scene still takes no pointer. Then the same film run by its
   * page as a transport bar would, with Pause, Play and Stop: after each, the step, how it plays, whether it is a film,
   * whether the clock of its drawing went on over a few frames, what its button would do, and whether the drawing is
   * the one from before.
   */
  plays: {
    motion: string | null
    held: (string | null)[]
    steps: number[]
    scene: string[]
    watch: string[]
    commands: string[]
  }
  /**
   * A film only to watch as the reader asks for less motion and lets things move again: whether it is a film, whether
   * its drawing moves and whether it is held. Once mounted, for less motion, for motion again; held by its page, the
   * same two changes, and let go; out of the window, the same two changes, and back in it. Then one its page stopped,
   * and the same two changes, and one mounted for less motion, and once motion is allowed. And the step on screen when
   * motion is allowed again, after the end of that step and its rest, and of the one that was stopped.
   */
  resumes: { states: boolean[][]; steps: number[] }
  /**
   * The reader's choices, set by a page. Motion turned off in a film only to watch and in one with its controls: what
   * the snapshot says before and after, whether the scene takes the pointer again and anybody is still lit, whether the
   * view is the whole drawing, what it says once the end of the step and its rest are past, and how many changes the
   * same value again tells. A film only to watch out of the window, turned off there, then less motion and motion
   * again: once as its page lets it play, once as its page holds it. A story mounted for less motion: what it offers and
   * whether Motion turns on, then once motion is allowed, and for less motion again. A trail on its floor and as a
   * chart: whether Motion leaves cards out, whether they are all back once it is off, and, turned off again while its
   * page holds it, its cards and whether it is still held. The scene alone set while the keyboard is on a flow of the
   * open list of flows, then while it is on a button of the page, a value that is not a boolean, and Escape: where the
   * keyboard is, whether the list is open, whether the words are away, and whether the player kept its name.
   */
  chose: { films: string[]; away: string[]; reduced: string[]; trail: number[][]; focus: string[] }
  /**
   * A graph with a node named `0` and a bar first among its items, in space and as its map, which a page selects with
   * its handle from a button of its own: at first, then `select('0')`, the same again, `select(0)`, an id no node
   * has, `select()` and `select(null)`. Each time what the snapshot says is selected, as JSON, what says it is
   * pressed, the title of the side, whether the button still has the keyboard, how many times a listener was called
   * and how many moves were told of. Then whether the side and the view were left as they were by the call that
   * changed nothing.
   */
  selection: { space: string[]; map: string[]; kept: boolean[] }
  /**
   * A story whose two actors a reader drags, written into its text with `arrange` and mounted again after each drag,
   * then put back: by a button of the page through its handle, with no controls of its own, and by Put the actors
   * back in its twin. At each moment whether its snapshot says an actor stands elsewhere, how many moves were told,
   * the step on screen and where the keyboard is; each move told, as JSON; whether the text came back to the byte; and
   * the frame of the drawing once it did.
   */
  putBack: Record<'page' | 'button', { said: string[]; told: string[]; same: boolean; view: string }>
  /**
   * A story paused as its next step is drawn, where the plate of a zone grows: whether the plate is then held where
   * the pause found it, short of its place, at once and a moment later, and in its place once the story plays on.
   * And the message of the step before, which stands on the end of its line and goes: how many dots leave, whether
   * the thin line that ends under it has its tip then, and once the story plays on and the dot has gone.
   * `unseen` is a film out of sight, which holds by itself, as its page asks for its next step: whether the plate
   * is held short of its place at once, and a moment later. `lands` is a step that changes as its message comes to
   * the end of its line, on the floor then flat: whether the dot that leaves is short of that end and over it, and
   * whether the thin line that ends there has no tip.
   */
  between: { plate: boolean[]; tip: (number | boolean)[]; unseen: boolean[]; lands: boolean[] }
  /**
   * An actor a pointer takes, on the floor and flat. How far its shape is from the pointer, in pixels, after a move of
   * a few pixels that leaves it in its cell, and after one to another cell; whether the first move left the drawing as
   * it was, and the second drew it again; how far its name went with it at the first, and how far from its place by
   * the shape it is right after the second, which a glide of its own would take it; the routes of the drawing before
   * that are still on the stage right after the second, going, and once they have gone; whether the new drawing is
   * marked for its routes to come; how many moves were told of while the pointer was down and once it let go; and
   * whether the shape is then on its way to its cell from the pointer, and in it, with nothing of its own left, a
   * moment later.
   */
  carried: Record<
    'floor' | 'flat',
    {
      under: number[]
      drawn: boolean[]
      name: number
      beside: number
      gone: number[]
      moved: boolean
      told: number[]
      lands: boolean[]
      /**
       * How far a name went from its place by its shape, at most, in the frames after the pointer let an actor go: the
       * name of that actor, whose id is the word `undefined`, let go at rest, and the name of the actor beside it,
       * let go two frames after its cell changed, while the others still glide.
       */
      kept: number[]
    }
  >
  /**
   * The flat view of the story of Motion, as `mount` draws a story asked for flat. The words of a label through the
   * zooms of a canvas the width of a phone, each beside the pixels of 12 units of the drawing there; the shots of
   * Motion before the first message leaves, halfway, and once the step is over; and the step on screen each time the
   * clock of a film of it is set past the end of a step and its rest. Whether the tile of an actor, which takes the
   * pointer for the whole of its card, takes it: in that film while it plays, and on a map that is no film.
   */
  flat: { tall: number[][]; film: Shot[]; plays: number[]; tile: string[] }
  /**
   * Motion on the release of the issue that asked for a message to a zone, at its second step, on the floor and then
   * flat. With the clock of the drawing held as the release lands, where the end of its route, a point of the edge of
   * production, is in the stage, each way from 0 to 1; and once the step is over, whether the whole plate of
   * production and its title are in the stage. And how solid the mark of a zone that answers is at each of the two,
   * then its edge and title on the floor once the rollback lands without a reply.
   */
  edge: { lands: number[]; whole: boolean[]; answered: string[] }[]
  /**
   * A pointer that hovers over an actor of a story of four, with every link in sight, on the floor and then flat.
   * What the stage marks, each time: after a finger landed on the actor, with a mouse over it, once the step was
   * drawn again under it, while the mouse drags it to another cell, once the mouse has left, and with the mouse over
   * the log. And with the mouse over it, how the browser draws what is marked: the patch and the words of its name
   * beside the ink and the paper, the width of its contour, a route that ends on it, one that does not, and the actor
   * that stands aside. Flat, whether a press in the middle of its card, beside its icon, lands on the actor.
   */
  hover: {
    marks: Lit[]
    drawn: { name: boolean[]; rim: string; routes: string[]; aside: string }
    hollow: boolean | null
  }[]
  /**
   * A story where a message and its answer run under the note of an actor that stands in front of their route, as a
   * canvas: whether everything that runs along a route is written after the shapes and before every label. Then, with
   * the clock of the drawing set at every twentieth of a second of the step, with the whole drawing in sight and
   * again once the reader has zoomed in and the labels have other places: how many times a dot had its middle under a
   * label, how many of those the patch of that label was not sheer, the labels whose patch was sheer though no dot
   * ever came near them, and the most times one patch went from solid to sheer.
   */
  under: { order: boolean; scans: { under: number; missed: number; stray: string[]; turns: number }[] }
  /**
   * A flat map of nine actors in three zones, the request through a cluster of the samples, in a scene as
   * wide as the editor gives it beside the source: with the whole of it in sight, zoomed out, and zoomed in. How
   * many times as large as the drawing has them its labels are written, the pixels of their words, how many pairs
   * of names lie over each other, how many names lie over a picture, whether the stage is `far`, and how many names
   * the browser leaves out.
   */
  tidy: number[][]
  /**
   * A browser, a phone, a laptop and a server, pinned apart, as a canvas zoomed out as far as it goes, on the floor
   * and then flat: whether the stage is `far`, how many faces of the shapes are not drawn, and how many of their
   * details (a mark, and a face in `bezel`, `display` or `led`) are not, of how many.
   */
  shapes: [far: boolean, faces: number, details: number, of: number][]
  /**
   * Actors that come and go from one step to another, in the same story. Those that grow at the first drawing, at
   * the next step, and when that step is played again; how many names come with them, and how far the point they
   * grow from is from the foot of the shape, in units. Going back: how many shrink, how many actors the scene
   * then counts, and how many are left once they have shrunk.
   */
  pop: { came: string[][]; names: number; off: number; left: number[] }
  /**
   * The line of the message of the first step once it has landed, when the reader moves on: how many lines are whole
   * before, then each line that leaves, as whether it is under every shape, how long it is told it is and how it
   * leaves; whether one the reader paused as it left is still there, where it stopped, past the time it takes to go;
   * how many are left once they have gone. Then the reader who moves on and straight back, with a button then a key,
   * and with a key then a button: how many lines left, how many of those are still in the page, and how many leave.
   * And what stood on the end of that line, `dots`: how many stood there before, how many are still there as the
   * reader moves on, marked to go, how many pixels the farthest is from where it stood, and how many are left once
   * they have gone.
   */
  undrawn: { whole: number; left: string[]; held: boolean[]; gone: number; again: number[][]; dots: number[] }
  /**
   * The three messages of the second step of a story, on the floor and flat, in a page, with the clock of the drawing
   * held at a twentieth, a quarter, a half, three quarters and nineteen twentieths of the seconds of each: how many
   * times it was held, the most pixels the middle of a dot was from the head of the line that grows under it, and the
   * most the part of its way that head had gone was from `eased` of the part of its seconds.
   */
  eased: { held: number; gap: number; off: number }
  /**
   * A zone that comes at the second step, with its one actor, inside a zone there from the first: the private subnet
   * of the sign-in, and its Lambda. Every animation of the stage is held at moments of the change of step.
   */
  plates: {
    /** At the first drawing: how many plates and titles of zones, and how many parts are new. */
    first: number[]
    /**
     * At the next step, for the plate, its title, the Lambda and its name: whether each is new, and how many turns it
     * waits. Then how many parts of zones are new.
     */
    marked: string[]
    /** At each moment: its second, how large the plate is, how solid its title, how large the Lambda, how solid its name. */
    came: number[][]
    /** How far the middle of the plate is, as it grows, from where it ends: in pixels. */
    off: number
    /**
     * The plate of the zone the subnet is in, which was there and is larger at the next step: how many animations it
     * has as the step starts, whether it is then where the plate it was stood and as large, to a pixel, and whether
     * it ends taller.
     */
    grew: (number | boolean)[]
    /**
     * How many parts are new once the step is played again, then how many moves were told and how many parts are new
     * once an actor was dragged.
     */
    again: number[]
    /** Stepping back: how many plates shrink, how many actors, and how many turns the plate waits. */
    leaving: number[]
    /** At each moment: its second, how large the plate is, and how large the Lambda. */
    left: number[][]
    /** Once both have shrunk: how many parts still leave, how many plates there are, and whether the subnet is one. */
    gone: number[]
    /**
     * Under Motion, the step again: whether the camera gave the labels their places again, and how many turns the name
     * of the Lambda then waits.
     */
    waits: number[]
    /**
     * For a reader who asked for less motion, at the second step, then back at the first: how many parts come or leave,
     * how many animations the stage has, and how many plates.
     */
    calm: number[][]
  }
  /**
   * From one step to the next of a story of its own, where the request is made again at the second step, piled on the
   * answer. In pixels, how far the label of the request is from where it was: as the second step is drawn, once it has
   * glided, and how far 26 units of the label are; then stepping back, from where it was at the second step, and once
   * it has glided, from where it was at the first. The labels that come, a line as `lead`, how solid the answer is at
   * moments of the change, and the animations of the words beside the scene and of the metric. Stepping back, the
   * labels that leave, how solid the answer is at those moments, and how many are left once they have gone. How many
   * labels come, leave or move when the step is played again. Paused as the step changes, on then back, with every
   * clock running: how far the request is from where it was and how solid the answer is, 0.6 seconds later, then
   * again 0.6 seconds after the step plays on, -1 once the answer is gone. And for a reader who asked for less motion,
   * at the next step, the same count and the animations of the words and of the metric.
   */
  said: {
    glided: number[]
    came: string[]
    comes: number[]
    turned: string[]
    left: string[]
    leaves: number[]
    gone: number
    again: number
    held: number[][]
    calm: string[]
  }
  /**
   * The words of a label of the story, in pixels: fitted, as close as a canvas goes, and as far, each beside the
   * pixels of 12 units of the drawing there. Whether the drawing on the stage is still the one that was there
   * before the zooms, and whether its labels and their lines are where a drawing made at that zoom has them. And
   * at each of the three, for every line drawn from a label to its route: the pixels from where it ends to the
   * middle of the nearest route that is playing, and from where it starts to the middle of its label. Then the
   * words of the title of a zone, in a story of its own, through the same zooms, beside 12 units of its drawing, and
   * the icon before those words, which is as tall as they are. At each of the three too, whether the stage is `far`,
   * and how many of the names, of the details of the shapes and of their faces the browser leaves out; and as far,
   * the names it draws with a mouse over an actor, then with none. And through those zooms, of the labels and the
   * lines of the story: the transitions of `transform` on one, the times one was given another place with an
   * animation of its `translate` to glide there, and the times with none.
   */
  labels: {
    tall: number[][]
    kept: boolean
    same: boolean
    tied: number[][][]
    titles: number[][]
    far: [boolean, number, number, number][]
    lit: string[][]
    glides: number[]
  }
  /** A stage with no player. The pixels of a unit as `canvas` told them, each beside what the page says: fitted,
   * zoomed, in a stage half as wide, then with a drawing twice as wide. */
  scales: number[][]
  /** The scale as a fraction of fit on a tall and a wide map, before and after a resize. */
  limits: number[][]
  /** Zoom out with the wheel after a narrower stage has taken the drawing past the limit. */
  resized: number
  /**
   * The one button that runs a step, by what it says a press does: as the step plays, once pressed, once Space is
   * pressed, once the clock of the drawing is past the end of the step, and once pressed then. Whether that last
   * press drew the step again, from its start.
   */
  runs: { says: string[]; again: boolean }
  /** The viewBox of a drawing whose canvas was waiting to write when another diagram took the element. */
  left: string | null
  /**
   * What a page that follows a player is told, each update written as what a page shows of a player of steps (see
   * `noted`). A story: the first read, whether a second is the same object and whether it is frozen, then each update
   * as the reader presses a key and the buttons of the player, the page commands it, the step ends with no input, and
   * once the page ended its listener. A film: each update as it goes out of sight and back, the page holds it twice
   * and lets it go, the film goes on by itself and the reader takes it. Two stories side by side, each heard by its own listener. A story mounted over
   * and let go: who is heard, the step each handle still says, and what `subscribe` of a handle that ended gives. A
   * graph in space: its first snapshot and the one after a node is selected, whether they are one object, whether the
   * first is frozen, how many calls that selection and the same one again made, and what `subscribe` gives. The map of a graph: its first snapshot and each update as its scene is put alone and paused.
   */
  followed: {
    same: (string | boolean)[]
    story: string[]
    film: string[]
    apart: string[]
    ended: (string[] | number | string)[]
    scene: (string | number | boolean)[]
    map: string[]
  }
  /**
   * What a page lets go of with `destroy`, in elements of its own, each with a class and a label of the page's: the
   * element as `owned` reads it. A film that plays, past the end of its step and its rest, and a graph in space with
   * the draw a drag of a node queued and a zoom that waits for its frame, each let go: the element, how many times
   * anything was written after, in it or in the markup the player had, through frames, a pointer, a press, keys, every
   * command of the old handle and a second `destroy`, and how many moves it told of; then what the old handle still
   * says, the step of the film and whether it has a view, the angle of the graph. Two stories side by side, the first
   * let go: the element of the first, the step of the second after `show(1)`, and how many actors it shows. A story
   * with a graph mounted over it: how many times anything was written while the story's handle let go, showed and held,
   * whether the keyboard stayed on the graph, what the side of the graph says once a node is selected, and the element
   * once the graph is let go; the same for a graph with a story over it, the step it shows after `show(1)`, and the
   * element. A story mounted and let go three times in one element, then mounted again: whether one press of the eye
   * puts the words away, the step after one key, and the element once it is let go. A story whose next text is wrong:
   * whether that mount was refused, the step its handle then shows, whether it is still drawn, and the element once
   * that handle lets it go.
   */
  destroyed: {
    gone: (string | number | boolean)[][]
    apart: (string | number)[]
    across: (string | number | boolean)[][]
    again: (string | number | boolean)[]
    kept: (string | number | boolean)[]
  }
  /** `<tritone-diagram>` as each framework writes it, and `run()` under a router: see the case. */
  element: Record<
    | 'waits'
    | 'late'
    | 'over'
    | 'taken'
    | 'hydrated'
    | 'filled'
    | 'wrong'
    | 'mended'
    | 'moved'
    | 'removed'
    | 'back'
    | 'ran',
    (string | number)[]
  >
  /**
   * The control that shows the whole drawing again, in a story and in a graph view: whether the line drawn on it
   * is the four arrows that point out, and how many pixels of it the browser draws, each way.
   */
  expand: [same: boolean, wide: number, tall: number][]
  /** A pinch on the floor of a story, then one whose first finger is on an actor, and what moved meanwhile. */
  story: Pinch
  onActor: Pinch & { moves: number; cells: string[] }
  /** An actor dragged by one finger while a second one lands, moves and leaves: its cell and the size of the
   * drawing after each, and how many moves the player told of before and after the first finger left. */
  drag: { cells: string[]; sizes: number[]; moves: number[] }
  /** A pinch on a graph view with the first finger on a node, and the angle of the scene before and after. */
  graph: Pinch & { moves: number; yaw: number[] }
  /** One finger alone on a graph view still turns it: the angle before and after. */
  turn: number[]
  /** Moves reported after a press ended, then on a drag interrupted by a different pointer. */
  nodeMoves: number[]
  /** What the graph told of the node it moved, passed on as JSON, as a page may: every node, `[]` for one at its place. */
  relayed: Moved['at']
  /** A graph view whose side is under its stage, in the light theme, and one whose side is beside it, in the dark. */
  fill: { narrow: Fill; wide: Fill }
  /** A graph view in a page, not a canvas: what cuts its drawing, and the patch and the place of its side. */
  page: string[]
  /**
   * The labels of a graph view as a canvas, four blocks whose names are wider than the room between them: fitted,
   * as close as a canvas goes, and as far, the pixels of the smallest and of the largest, how many are written and
   * how many pairs of them lie over each other. Whether the blocks on the stage are still the ones that were there
   * before the zooms, and whether the labels are those of a drawing made at that zoom. And in a page, which is no
   * canvas: the size of a label, in the units of the drawing, and how many are written.
   * Two of the blocks wear an icon. At each of the three zooms, and close up once more after the farthest, the words
   * of the labels written with their icon, and at the three the pixels of each icon beside those of its words. Then
   * the pixels of the icon before the name of one of them, in the panel once it is selected, beside those of that
   * name. And the line of the polygon inside that icon, as the browser has it in the drawing: its width, its joins.
   * Last, four blocks as a model writes them, each with a name of 30 letters: fitted, at each of four presses of
   * Zoom in, and fitted again at each of four of Zoom out, how many names are written, how many of them are wider on
   * the screen than the roof they lie on, through its middle, and the fewest letters of one, 0 with none written.
   */
  names: {
    tall: number[][]
    kept: boolean
    same: boolean
    page: [string, number]
    worn: string[][]
    icons: number[][]
    panel: number[]
    lines: string[]
    roofs: number[][]
  }
  /**
   * A story with every link on the page of the maps of a graph, whose drawings carry rules of their own for their
   * routes: how many routes of other steps it draws, and how many of those are in sight.
   */
  traced: number[]
}
/** What a stage marks for a pointer that hovers: who is under it, who stands aside, the names and routes it lights. */
export type Lit = { over: string[]; aside: string[]; names: string[]; routes: number; any: boolean }
/** A shot of Motion: how many times its fitted size the drawing is, and where two actors are in the stage. */
export type Shot = { size: number; from: number[]; to: number[] }
/** What was read of a graph view as a canvas, first whole, then zoomed in until its floor is larger than the widget. */
export type Fill = {
  /** With the whole drawing in sight: whether the patch of the side keeps clear of the stage. */
  apart: boolean
  /** Whether a drag turned the scene, from the side and from the padding of the widget. */
  turns: { side: boolean; paper: boolean }
  /** Zoomed in: whether the drawing is under a point just inside each edge of the widget, and just outside it. */
  inside: boolean[]
  outside: boolean[]
  /** Whether a press on each part of the side lands on that part, and whether the drawing is under each. */
  pressed: boolean[]
  under: boolean[]
  /** The patch of the side: how much of it is paper, from 0 to 1, and what it does to what shows through. */
  paper: number
  filter: string
  /** Whether this browser has a pointer that hovers: the two buttons that zoom are shown only to one. */
  hovers: boolean
  /**
   * The patch of the two buttons that zoom, where it is shown: how far its corner is from the bottom right corner of
   * the widget, each way, in pixels, beside the padding of the widget, where its words end, and whether a press on the
   * middle of the one that zooms in lands on it.
   */
  zoom: { corner: number[]; pad: number; pressed: boolean } | null
}

// a pointer made up here is not one the browser holds: there is nothing to capture
Element.prototype.setPointerCapture = () => {}

type Point = [x: number, y: number]
const send = (to: Element, type: string, id: number, [x, y]: Point) =>
  to.dispatchEvent(
    new PointerEvent(type, {
      pointerId: id,
      pointerType: 'touch',
      isPrimary: id === 1,
      clientX: x,
      clientY: y,
      buttons: 1,
      bubbles: true,
    }),
  )
const middle = (of: Element): Point => {
  const { x, y, width, height } = of.getBoundingClientRect()
  return [x + width / 2, y + height / 2]
}
const far = ([ax, ay]: Point, [bx, by]: Point) => Math.hypot(ax - bx, ay - by)
/** How many pixels a unit of the drawing takes on screen. */
const size = (stage: Element) => stage.querySelector('svg')!.getScreenCTM()!.a
/**
 * Two frames. The first writes what the events before it came to; the page then lays the drawing out and says the
 * size of a stage that changed, and the second finds all of it done.
 */
const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
/** One frame: it has written what the events before it came to, and nothing is laid out yet. */
const tick = () => new Promise(requestAnimationFrame)
const pause = (ms: number) => new Promise((done) => setTimeout(done, ms))
/** Counts the times the view of a stage is written: what it gives back is how many since it was last asked. */
function written(stage: Element) {
  let count = 0
  const writes = new MutationObserver((records) => {
    count += records.length
  })
  writes.observe(stage, { attributes: true, subtree: true, attributeFilter: ['viewBox'] })
  return () => {
    // those the browser has handed over, and those it still holds
    const all = count + writes.takeRecords().length
    count = 0
    return all
  }
}

/** A canvas in a frame, the size of a phone unless told, and how many moves of a shape it told of. */
function frame(name: string, mount: (host: HTMLElement) => void, style = 'width:360px;height:640px') {
  const host = document.createElement('div')
  host.style.cssText = style
  document.body.insertAdjacentHTML('beforeend', `<h2>${name}</h2>`)
  document.body.append(host)
  const told = { moves: 0 }
  host.addEventListener('tritone:move', () => told.moves++)
  mount(host)
  return { host, told }
}

/** Two fingers land, the first on `first` and the second lower on the stage, both move apart, both leave. */
async function pinch(stage: HTMLElement, first: Element): Promise<Pinch> {
  const svg = stage.querySelector('svg')!
  const count = written(stage)
  const { x, y, width, height } = stage.getBoundingClientRect()
  const a = middle(first)
  const b: Point = [x + width * 0.8, y + height * 0.8]
  const touch = getComputedStyle(stage).touchAction
  const before = size(stage)
  send(first, 'pointerdown', 1, a)
  send(stage, 'pointerdown', 2, b)
  const pin = new DOMPoint((a[0] + b[0]) / 2, (a[1] + b[1]) / 2).matrixTransform(svg.getScreenCTM()!.inverse())
  // far enough for the first finger to take an actor to another cell, or to turn a scene, were it heard
  const [c, d]: Point[] = [
    [a[0] - 90, a[1] - 50],
    [b[0] + 70, b[1] + 110],
  ]
  send(stage, 'pointermove', 2, d)
  send(stage, 'pointermove', 1, c)
  const writes = [count()]
  await frames()
  writes.push(count())
  const now = pin.matrixTransform(svg.getScreenCTM()!)
  send(stage, 'pointerup', 2, d)
  send(stage, 'pointerup', 1, c)
  return {
    touch: [touch, getComputedStyle(stage).touchAction],
    parted: far(c, d) / far(a, b),
    grew: size(stage) / before,
    off: far([now.x, now.y], [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2]),
    writes,
  }
}

/**
 * The story of the canvases whose page keeps its scroll. Its first step is a message between two of its four actors,
 * which is all the camera of Motion shows of it; its second is two messages, one after the other, between two pairs.
 */
const HERO = `story A hero
you(laptop)[Browser]
api(server)[API]
db(database)[DB]
log(storage)[Log]
step Ask
  you -> api: GET /
step Read
  you -> api: POST /
  db -> log: line`
// The frames this page has drawn since it opened. A view is at rest when it is the same with frames drawn between two
// reads of it: a set time is no frame on a slow machine, where a view on its way reads the same twice
let ticks = 0
requestAnimationFrame(function drew() {
  ticks++
  requestAnimationFrame(drew)
})
/**
 * What the test reads of a canvas before and after a real finger or a real wheel: what is on screen with where its
 * reader looks, the frames its page has drawn, the moves it told of, what the stylesheet leaves to the browser of a
 * finger on its stage, and two points of that stage in the window, one on a shape a finger drags, where there is one,
 * and one on the floor.
 */
const readOf = (host: HTMLElement, handle: { view: unknown }, told: { moves: number }) => {
  const stage = host.querySelector<HTMLElement>('.tts-stage,.tritone-stage')!
  const shape = (at: Point) => document.elementFromPoint(...at)?.closest('[data-actor],[data-id]')
  const { x, y, width, height } = stage.getBoundingClientRect()
  const parts = [0.5, 0.7, 0.3, 0.9]
  return {
    view: JSON.stringify([stage.querySelector('svg')!.getAttribute('viewBox'), handle.view]),
    ticks,
    moves: told.moves,
    touch: getComputedStyle(stage).touchAction,
    on: Array.from(stage.querySelectorAll('[data-actor],[data-id]'), middle).find(shape),
    off: parts
      .flatMap((down) => parts.map((across): Point => [x + width * across, y + height * down]))
      .find((at) => stage.contains(document.elementFromPoint(...at)) && !shape(at)),
  }
}
// This page as the frame of a page of another origin: one story under Motion, mounted for a page that keeps its scroll,
// in a page that does not scroll itself, and none of the cases. The page around it cannot read it, so it is told what
// the test reads, many times a second.
if (location.search === '?frame') {
  document.documentElement.style.cssText = 'height:100%;overflow:hidden'
  document.body.style.cssText = 'height:100%;margin:0'
  const host = document.body.appendChild(document.createElement('div'))
  host.style.height = '100%'
  const told = { moves: 0 }
  host.addEventListener('tritone:move', () => told.moves++)
  const inner = mountStory(host, parseStory(HERO), { canvas: true, scroll: 'page' })
  if (hasChoices(inner)) inner.setMotion(true)
  setInterval(() => parent.postMessage(readOf(host, inner, told), '*'), 50)
  await new Promise(() => {}) // nothing else of this page runs in a frame
}

const story = parseStory(`story Why checkout was slow

you(laptop)[Browser]
api(server)[API]
db(database)[DB]

step Before
  you -> api: POST /checkout
  api -> db: SELECT prices
  db --> api: 4,000 rows
  say Each checkout read the whole price list.

step After
  you -> api: POST /checkout
  say Prices now come from a cache.
`)
const cells = () => story.actors.map((actor) => `${actor.id} ${actor.at ?? ''}`)

const played = frame('story', (host) => mountStory(host, story, { canvas: true }))
const floor = played.host.querySelector<HTMLElement>('.tts-stage')!
const fit = played.host.querySelector<HTMLElement>('[data-do=fit]')!
/** Waits for every view of the page to be at rest: until two frames have written none. */
const moving = written(document.body)
const still = async () => {
  do await frames()
  while (moving())
}
/**
 * Runs `what` as in a frame its page loaded lazily, long after it put the frame in, as a lazy `<iframe>` in a closed
 * `<details>`: there `performance.now()` counts from when the page put the frame in, here a minute before the time
 * frames are handed counts from.
 */
const lazily = async <T>(what: () => Promise<T>) => {
  const now = performance.now
  performance.now = () => now.call(performance) + 60_000
  try {
    return await what()
  } finally {
    performance.now = now
  }
}
/** Where the drawing of a stage is in the window, in pixels: what a view that moves changes. */
const place = (stage: Element): Point => {
  const matrix = stage.querySelector('svg')!.getScreenCTM()!
  return [matrix.e, matrix.f]
}
/** A pointer drags a floor at a hand's pace, a move a frame, and lets go while it moves: where the drawing then is. */
async function fling(stage: Element) {
  const [x, y] = middle(stage)
  send(stage, 'pointerdown', 1, [x, y])
  for (let i = 1; i <= 4; i++) {
    send(stage, 'pointermove', 1, [x + i * 12, y + i * 6])
    await tick()
  }
  const from = place(stage)
  send(stage, 'pointerup', 1, [x + 48, y + 24])
  return from
}
/** How far the drawing of a stage has gone from `from`, along the way `fling` dragged it. */
const gone = (stage: Element, from: Point) => {
  const [x, y] = place(stage)
  return ((x - from[0]) * 12 + (y - from[1]) * 6) / Math.hypot(12, 6)
}
const actor = () => floor.querySelector('[data-actor=db]')!

// A position is only final on release. Measure the shape itself, which each redraw replaces.
async function cancelDrag(stage: HTMLElement, selector: string, told: { moves: number }, end: string) {
  const shape = () => stage.querySelector(selector)!
  const from = middle(shape())
  const to: Point = [from[0], from[1] + 90]
  send(shape(), 'pointerdown', 1, from)
  send(stage, 'pointermove', 1, to)
  await frames()
  const preview = far(from, middle(shape()))
  send(stage, end, 1, to)
  await frames()
  // an actor of a story glides back to the cell it was taken from: it is read once it is there
  for (const glide of shape().getAnimations()) glide.finish()
  const restored = far(from, middle(shape()))
  const touch = getComputedStyle(stage).touchAction
  const moves = [told.moves]
  // The press was outside the stage. Neither the move nor the release belongs to the cancelled drag.
  send(stage, 'pointermove', 1, to)
  send(stage, 'pointerup', 1, to)
  await frames()
  const reentered = far(from, middle(shape()))
  moves.push(told.moves)
  send(shape(), 'pointerdown', 1, from)
  send(stage, 'pointermove', 1, to)
  send(stage, 'pointerup', 1, to)
  await frames()
  moves.push(told.moves)
  return { preview, restored, reentered, touch, moves }
}

// one finger goes up the floor and the browser takes it to scroll the page, which it says once the finger has moved
const [fx, fy] = middle(floor)
send(floor, 'pointerdown', 1, [fx, fy])
send(floor, 'pointermove', 1, [fx, fy - 18])
await frames()
const scrolled = [getComputedStyle(floor).touchAction]
send(floor, 'pointercancel', 1, [fx, fy - 18])
await frames()
scrolled.push(getComputedStyle(floor).touchAction)

const onFloor = await pinch(floor, floor)
fit.click()
await still()
const onActor = { ...(await pinch(floor, actor())), moves: played.told.moves, cells: cells() }
fit.click()
await still()

// one pointer drags the view in eight moves before a frame comes, as a fast mouse sends them
const count = written(floor)
const grip = new DOMPoint(fx, fy).matrixTransform(floor.querySelector('svg')!.getScreenCTM()!.inverse())
send(floor, 'pointerdown', 1, [fx, fy])
for (let i = 1; i <= 8; i++) send(floor, 'pointermove', 1, [fx + i * 9, fy + i * 5])
const burst = { writes: [count()], off: 0 }
await frames()
burst.writes.push(count())
const led = grip.matrixTransform(floor.querySelector('svg')!.getScreenCTM()!)
burst.off = far([led.x, led.y], [fx + 72, fy + 40])
// the pointer rests before it leaves: a floor let go at rest stays where it was put
await pause(150)
const put = place(floor)
send(floor, 'pointerup', 1, [fx + 72, fy + 40])
await still()
const glide: Cases['glide'] = { on: 0, rested: far(place(floor), put), stopped: [], eased: [], late: 0 }
fit.click()
await still()

// let go while it moves, the floor goes on the same way
const let1 = await fling(floor)
await still()
glide.on = gone(floor, let1)
fit.click()
await still()
// and so in a frame its page loaded lazily
glide.late = await lazily(async () => {
  const let2 = await fling(floor)
  await still()
  return gone(floor, let2)
})
fit.click()
await still()
// a pointer lands two frames into a glide, then leaves without a move
await fling(floor)
await frames()
const caught = place(floor)
send(floor, 'pointerdown', 1, middle(floor))
await still()
glide.stopped.push(far(place(floor), caught))
send(floor, 'pointerup', 1, middle(floor))
await still()
glide.stopped.push(far(place(floor), caught))
fit.click()
await still()
// a press on zoom: the drawing a frame later, and at rest
const small = size(floor)
played.host.querySelector<HTMLElement>('[data-do=in]')!.click()
await tick()
glide.eased.push(size(floor) / small)
await still()
glide.eased.push(size(floor) / small)
fit.click()
await still()

// A label holds its size on the screen while the drawing under it grows and shrinks: written 12 units tall, in a
// box of 22. Twelve presses reach the closest zoom, eight the farthest.
const sheetOfStory = floor.querySelector('svg')!
const labels: Cases['labels'] = {
  tall: [],
  kept: false,
  same: false,
  tied: [],
  titles: [],
  far: [],
  lit: [],
  glides: [0, 0, 0],
}
/** How many of what a selector names on a stage the browser leaves out. */
const unseen = (stage: Element, selector: string) =>
  Array.from(stage.querySelectorAll(selector)).filter((part) => getComputedStyle(part).visibility === 'hidden').length
/** The names the browser draws on a stage. */
const legible = (stage: Element) =>
  Array.from(stage.querySelectorAll('.pill.name'))
    .filter((name) => getComputedStyle(name).visibility === 'visible')
    .map((name) => name.textContent ?? '')
const tall = async () => {
  // a label that goes around another glides there, and so does its line: both are read where they stop
  await Promise.all(floor.getAnimations({ subtree: true }).map((gliding) => gliding.finished))
  labels.far.push([
    floor.classList.contains('far'),
    unseen(floor, '.pill.name'),
    unseen(floor, '.token :is(.mark,.bezel,.display,.led)'),
    unseen(floor, '.token :is(.t,.l,.r)'),
  ])
  labels.tall.push([
    (floor.querySelector('.pill rect:not(.drop)')!.getBoundingClientRect().height * 12) / 22,
    floor.querySelector('svg')!.getScreenCTM()!.a * 12,
  ])
  const middles = Array.from(floor.querySelectorAll<SVGPathElement>('.route.now'), (way): Point => {
    const { x, y } = way.getPointAtLength(way.getTotalLength() / 2).matrixTransform(way.getScreenCTM()!)
    return [x, y]
  })
  const said = floor.querySelectorAll('.pill.message')
  labels.tied.push(
    Array.from(floor.querySelectorAll('.lead'), (lead, i) => {
      // a line is the diagonal of its box: the corner nearest its label, and the one opposite
      const { left, right, top, bottom, width, height } = lead.getBoundingClientRect()
      const label = middle(said[i])
      const ends = [left, right].flatMap((x) => [top, bottom].map((y): Point => [x, y]))
      const from = ends.reduce((a, b) => (far(a, label) < far(b, label) ? a : b))
      const to: Point = [left + right - from[0], top + bottom - from[1]]
      return width + height ? [Math.min(...middles.map((at) => far(at, to))), far(from, label)] : []
    }).filter((line) => line.length),
  )
}
const styles = () => Array.from(floor.querySelectorAll('.lead,.pill'), (put) => put.getAttribute('style')).join()
// What moves a label a zoom gives another place: each time the third part of its style changes, whether an animation
// of its `translate` is there for it, and the transitions of `transform` there are on a label, which Chrome draws
// without the `translate` and the `scale` of their element
const third = (style: string | null) => style?.split('transform:')[1]
const placing = new MutationObserver((records) => {
  for (const { target, oldValue } of records) {
    const put = target as SVGElement
    if (!put.matches('.lead,.pill')) continue
    const moves = put.getAnimations()
    labels.glides[0] += moves.filter(
      (move) => move instanceof CSSTransition && move.transitionProperty === 'transform',
    ).length
    if (third(oldValue) === third(put.getAttribute('style'))) continue
    const glides = moves.some((move) => (move.effect as KeyframeEffect).getKeyframes().some((at) => 'translate' in at))
    labels.glides[glides ? 1 : 2]++
  }
})
placing.observe(floor, { attributeFilter: ['style'], attributeOldValue: true, subtree: true })
await tall()
for (const [button, presses] of [
  ['in', 12],
  ['out', 20],
] as const) {
  for (let i = 0; i < presses; i++) played.host.querySelector<HTMLElement>(`[data-do=${button}]`)!.click()
  await still()
  await tall()
}
placing.disconnect()
// as far, a mouse over the API writes its name, and the name goes again with the mouse
for (const [type, on] of [
  ['pointerover', floor.querySelector('[data-actor=api]')!],
  ['pointerleave', floor],
] as const) {
  on.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse', isPrimary: true, bubbles: type === 'pointerover' }))
  labels.lit.push(legible(floor))
}
labels.kept = floor.querySelector('svg') === sheetOfStory
// the step played again is a drawing made at this zoom
const moved = styles()
played.host.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))
labels.same = moved === styles() && floor.querySelector('svg') !== sheetOfStory
fit.click()
await still()
// The title of a zone is a label as a name is, and holds its size on the screen as a name does, with the icon before
// its words: one drawn in lines, as `findIcons` would find it in a pack. It fills its box, which is what the browser
// measures of it, and its triangle is a polygon in a group that gives it its line, as a set drawn in lines writes one
const square: FoundIcon = {
  id: 'cases:square',
  body: '<g fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect width="24" height="24" rx="4"/><polygon points="6 18 12 6 18 18"/></g>',
  width: 24,
  height: 24,
  left: 0,
  top: 0,
}
const zoned = frame('story, zones', (host) =>
  mountStory(
    host,
    parseStory(
      'story Zones\nyou(laptop)[Browser]\nzone app[Web platform] icon square in sky\n  web(server)[Next.js]\nend\nstep s\n  you -> web: GET /',
    ),
    { canvas: true },
    new Map([['square', square]]),
  ),
).host
const titled = zoned.querySelector<HTMLElement>('.tts-stage')!
const title = () =>
  labels.titles.push([
    (titled.querySelector('.pill.zone rect:not(.drop)')!.getBoundingClientRect().height * 12) / 22,
    size(titled) * 12,
    titled.querySelector('.pill.zone .icon')!.getBoundingClientRect().height,
  ])
title()
for (const [button, presses] of [
  ['in', 12],
  ['out', 20],
] as const) {
  for (let i = 0; i < presses; i++) zoned.querySelector<HTMLElement>(`[data-do=${button}]`)!.click()
  await still()
  title()
}

// One button runs the step: it pauses it, plays it on, and once the step has played all it has, plays it again
const run = played.host.querySelector<HTMLElement>('[data-do=play]')!
const runs: Cases['runs'] = { says: [run.getAttribute('aria-label')!], again: false }
run.click()
runs.says.push(run.getAttribute('aria-label')!)
played.host.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))
runs.says.push(run.getAttribute('aria-label')!)
const old = floor.querySelector('svg')!
old.setCurrentTime(60)
// it looks at the clock when the step should be over, not at every frame
for (let tries = 0; tries < 60 && run.getAttribute('aria-label') === 'Pause'; tries++) await pause(50)
runs.says.push(run.getAttribute('aria-label')!)
run.click()
runs.says.push(run.getAttribute('aria-label')!)
runs.again = floor.querySelector('svg') !== old && floor.querySelector('svg')!.getCurrentTime() < 1

// one finger takes an actor away; a second one lands, moves and leaves; the first goes on, then leaves
const drag: Cases['drag'] = { cells: [], sizes: [], moves: [] }
const note = async () => {
  await frames()
  drag.cells.push(cells().join())
  drag.sizes.push(size(floor))
}
const [px, py] = middle(actor())
await note()
send(actor(), 'pointerdown', 1, [px, py])
send(floor, 'pointermove', 1, [px + 60, py + 90])
await note()
send(floor, 'pointerdown', 2, [px - 100, py - 100])
send(floor, 'pointermove', 2, [px - 160, py - 220])
send(floor, 'pointerup', 2, [px - 160, py - 220])
await note()
drag.moves.push(played.told.moves)
send(floor, 'pointermove', 1, [px + 120, py + 180])
await note()
send(floor, 'pointerup', 1, [px + 120, py + 180])
drag.moves.push(played.told.moves)

// Motion, in a frame wide enough for the scene and the narration side by side. The first step of the story is one
// message between two of its four actors, and the clock of the drawing is held where a shot is to be read.
const tale = parseStory(`story A film

you(laptop)[Browser]
api(server)[API]
db(database)[DB]
log(storage)[Log]

step Ask
  you -> api: GET /
  say The browser asks.

step Read
  api -> db: SELECT
  db --> api: rows
  api -> log: line

step Answer
  api --> you: 200 OK
`)
// the times of that step as Motion plays it: how long it waits, and how long its message takes to cross
const { wait, hop } = drawStory(tale, { step: 0, filmed: true }).play
const cinema = frame(
  'story, Motion',
  (host) => mountStory(host, tale, { canvas: true }),
  'width:900px;height:600px',
).host
const screen = () => cinema.querySelector<HTMLElement>('.tts-stage')!
const reel = () => screen().querySelector('svg')!
const control = () => cinema.querySelector<HTMLElement>('[data-do=motion]')!
/** Waits for a camera whose clock stands still: until four frames have left the view of `drawing` as it was. */
const held = async (drawing = reel) => {
  for (let same = 0, last = ''; same < 4; ) {
    await tick()
    const now = drawing().getAttribute('viewBox')!
    same = now === last ? same + 1 : 0
    last = now
  }
}
/** Where an actor is in the stage: the middle of its shape, each way, as a part of the stage. */
const inStage = (id: string) => {
  const [x, y] = middle(screen().querySelector(`[data-actor=${id}]`)!)
  const box = screen().getBoundingClientRect()
  return [(x - box.x) / box.width, (y - box.y) / box.height]
}
const fitted = size(screen())
const shot = async (t: number): Promise<Shot> => {
  reel().setCurrentTime(t)
  await held()
  return { size: size(screen()) / fitted, from: inStage('you'), to: inStage('api') }
}
const dim = () => getComputedStyle(screen().querySelector('[data-actor=log]')!).opacity
/** Waits for every actor that grows or shrinks on the stage to have done so. */
const over = () =>
  Promise.all(
    screen()
      .getAnimations({ subtree: true })
      .map((popping) => popping.finished),
  )
const first = Array.from(screen().querySelectorAll<SVGElement>('.token.in'), (token) => token.dataset.actor!)
/**
 * The control as it is drawn: its name, or its width with none, whether the band is all of it, and the colour of
 * what is written on it, `ink` where it is the ink of the theme, which is the colour of the player.
 */
const banded = () => {
  const { width } = control().getBoundingClientRect()
  const style = getComputedStyle(control())
  // the inside of a line is a shadow in the colour of the paper, and a band that fills has none to see
  return [
    width > 60 ? 'named' : width,
    style.borderTopWidth,
    style.boxShadow.startsWith('rgba(0, 0, 0, 0)'),
    style.color === getComputedStyle(cinema).color ? 'ink' : style.color,
  ]
}
const band = [banded()]
control().click()
// the step is drawn again for its camera: its clock is stopped here, and set where each shot is
reel().pauseAnimations()
/** Waits for what a press changed slowly in the control: the sign that goes, the one that comes. */
const settled = () =>
  Promise.all(
    control()
      .getAnimations({ subtree: true })
      .filter((change) => change instanceof CSSTransition)
      .map((change) => change.finished),
  )
const signs = () => Array.from(control().querySelectorAll('svg'), (sign) => getComputedStyle(sign).opacity)
const painted = (go: string) => {
  const style = getComputedStyle(cinema.querySelector(`.tts-nav>[data-go="${go}"]`)!)
  return `${style.backgroundImage.split('(')[0]} ${style.animationName} ${style.opacity}`
}
await settled()
band.push(banded())
const film: Cases['film'] = {
  band,
  sign: [signs()],
  lit: [painted('1')],
  close: await shot(0),
  halfway: await shot(wait + hop / 2),
  group: await shot(60),
  taken: 0,
  rest: [],
  pressed: [control().getAttribute('aria-pressed')],
  whole: false,
  together: [],
  late: 0,
  apart: [],
  shone: [],
  looks: [],
  glows: [],
  ahead: [],
  kept: [],
  live: { rounds: [], together: [], paused: [], resumed: 0, late: [] },
}
// the step again, and the reader presses the stage: the clock goes on, and the camera stays
cinema.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))
reel().pauseAnimations()
await held()
send(screen(), 'pointerdown', 1, middle(screen()))
send(screen(), 'pointerup', 1, middle(screen()))
const stayed = place(screen())
reel().setCurrentTime(wait + hop * 0.99)
await frames()
await frames()
film.taken = far(place(screen()), stayed)
// the story mounted again in the element, as when its text changes: Motion is still on. At its last step, where
// two of the four have no part, it is turned off
mountStory(cinema, tale, { canvas: true })
film.pressed.push(control().getAttribute('aria-pressed'))
cinema.querySelector<HTMLElement>('[data-step="2"]')!.click()
await over()
film.rest.push(dim())
film.lit.push(painted('-1'))
control().click()
await still()
await settled()
film.band.push(banded())
film.sign.push(signs())
film.lit.push(painted('-1'))
film.pressed.push(control().getAttribute('aria-pressed'))
film.rest.push(dim())
film.whole = reel().getAttribute('viewBox') === reel().dataset.whole && !screen().hasAttribute('data-moved')

// Motion over a page that keeps its scroll: the step of two messages between two pairs, on a stage the width of a
// phone, which does not show the four. Its clock is held in the first message, the reader does one thing, and the clock
// is set in the second: a camera that still has the view goes there.
const lent: Cases['lent'] = { went: [], prevented: true }
{
  const { host } = frame('story, Motion, over a page that keeps its scroll', () => {})
  const player = mountStory(host, parseStory(HERO), { canvas: true, scroll: 'page', step: 1 })
  if (hasChoices(player)) player.setMotion(true)
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const drawing = () => stage.querySelector('svg')!
  const pairs = drawStory(parseStory(HERO), { step: 1, filmed: true }).play
  // a page that scrolls by its own hand prevents every wheel, before the stage hears of it
  const own = (event: Event) => event.preventDefault()
  for (const does of ['wheel', 'wheel of the page', 'zoom', 'pointercancel', 'pointerup']) {
    if (hasSteps(player)) player.replay()
    drawing().pauseAnimations()
    drawing().setCurrentTime(pairs.wait + pairs.hop / 2)
    await held(drawing)
    const [x, y] = middle(stage)
    if (does === 'pointercancel' || does === 'pointerup') {
      send(stage, 'pointerdown', 1, [x, y])
      // the browser says it took a finger once that finger has moved
      if (does === 'pointercancel') send(stage, 'pointermove', 1, [x, y - 18])
      send(stage, does, 1, [x, y])
    } else {
      if (does === 'wheel of the page') addEventListener('wheel', own, { capture: true, passive: false })
      const wheel = new WheelEvent('wheel', {
        deltaY: 40,
        ctrlKey: does === 'zoom',
        clientX: x,
        clientY: y,
        bubbles: true,
        cancelable: true,
      })
      stage.dispatchEvent(wheel)
      removeEventListener('wheel', own, { capture: true })
      if (does === 'wheel') lent.prevented = wheel.defaultPrevented
    }
    // where the drawing is once what the reader did has come to rest: a zoom moves it
    await held(drawing)
    const from = place(stage)
    drawing().setCurrentTime(pairs.wait + pairs.hop * 1.5)
    await held(drawing)
    lent.went.push(far(place(stage), from))
  }
}

// two actors come at the second step, and go when the reader steps back
const pop: Cases['pop'] = { came: [first], names: 0, off: 0, left: [] }
const grown = () => Array.from(screen().querySelectorAll<SVGElement>('.token.in'), (token) => token.dataset.actor!)
cinema.querySelector<HTMLElement>('[data-step="0"]')!.click()
await over()
await frames()
cinema.querySelector<HTMLElement>('[data-go="1"]')!.click()
pop.came.push(grown().sort())
pop.names = screen().querySelectorAll('.pill.name.in').length
// the point a shape grows from, beside the middle of the shadow it stands on
const comer = screen().querySelector<SVGGraphicsElement>('.token.in')!
const [ox, oy] = comer.style.transformOrigin.split(' ').map(Number.parseFloat)
const ground = comer.querySelector<SVGGraphicsElement>('.shadow')!.getBBox()
pop.off = Math.hypot(ox - ground.x - ground.width / 2, oy - ground.y - ground.height / 2)
await over()
cinema.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))
pop.came.push(grown())
cinema.querySelector<HTMLElement>('[data-go="-1"]')!.click()
pop.left.push(screen().querySelectorAll('.token.out').length, screen().querySelectorAll('[data-actor]').length)
await over()
await frames()
pop.left.push(screen().querySelectorAll('.token').length)

// the step drawn again has its line whole once its clock is past its end, and the line goes when the reader moves on
const undrawn: Cases['undrawn'] = { whole: 0, left: [], held: [], gone: 0, again: [], dots: [] }
const outs = () => Array.from(screen().querySelectorAll<SVGPathElement>('.route.out'))
reel().setCurrentTime(60)
await frames()
undrawn.whole = Array.from(screen().querySelectorAll<SVGElement>('.route.now')).filter(
  (line) => !line.childElementCount && line.checkVisibility({ opacityProperty: true }),
).length
// what ran along that line stands on its end, in the place of the tip
const docked = Array.from(screen().querySelectorAll('.pkt'))
  .filter((dot) => dot.checkVisibility({ opacityProperty: true }))
  .map(middle)
cinema.querySelector<HTMLElement>('[data-go="1"]')!.click()
const fading = Array.from(screen().querySelectorAll('.pkt.out'), middle)
undrawn.dots = [
  docked.length,
  fading.length,
  Math.round(Math.max(0, ...fading.map((at, i) => far(at, docked[i] ?? at)))),
]
const shape = screen().querySelector('.token')!
undrawn.left = outs().map(
  (line) =>
    `${Boolean(line.compareDocumentPosition(shape) & Node.DOCUMENT_POSITION_FOLLOWING)} ${line.getAttribute('pathLength')} ${getComputedStyle(line).animationName}`,
)
// paused as it goes, it stays where it is well past the time it takes, and goes once the step plays on
{
  const going = outs()[0]
  const button = cinema.querySelector<HTMLElement>('[data-do=play]')!
  await pause(200)
  button.click()
  // an animation that is paused holds where it is at the next frame
  await frames()
  const stopped = getComputedStyle(going).strokeDashoffset
  await pause(700)
  undrawn.held = [going.isConnected, getComputedStyle(going).strokeDashoffset === stopped]
  button.click()
}
await over()
await frames()
undrawn.gone = outs().length
undrawn.dots.push(screen().querySelectorAll('.pkt.out').length)
// on and straight back, before what leaves has gone: it goes with the drawing it is in, and never leaves again
const go = (by: number, key: boolean) =>
  key
    ? cinema.dispatchEvent(new KeyboardEvent('keydown', { key: by > 0 ? 'ArrowRight' : 'ArrowLeft', bubbles: true }))
    : cinema.querySelector<HTMLElement>(`[data-go="${by}"]`)!.click()
for (const key of [false, true]) {
  reel().setCurrentTime(60)
  await frames()
  go(1, key)
  const leaving = outs()
  go(-1, !key)
  undrawn.again.push([leaving.length, leaving.filter((line) => line.isConnected).length, outs().length])
}
await over()

// The second step of the story, on the floor and flat, with the clock of its drawing held at moments of the seconds of
// each of its messages: the dot beside the head of its line, and how far along its way that head is
const eased: Cases['eased'] = { held: 0, gap: 0, off: 0 }
for (const projection of [undefined, flat(tools)]) {
  const { host } = frame(`story, its dots held, ${projection ? 'flat' : 'floor'}`, () => {}, 'width:600px')
  mountStory(host, tale, { step: 1 }, new Map(), projection)
  const drawing = host.querySelector<SVGSVGElement>('.tts-stage svg')!
  drawing.pauseAnimations()
  for (const motion of drawing.querySelectorAll('animateMotion')) {
    const line = drawing.querySelector<SVGPathElement>(`.route[pathLength="1"][d="${motion.getAttribute('path')}"]`)!
    const seconds = Number.parseFloat(motion.getAttribute('dur')!)
    const [, a, b] = motion.getAttribute('keyTimes')!.split(';').map(Number)
    for (const part of [0.05, 0.25, 0.5, 0.75, 0.95]) {
      drawing.setCurrentTime((a + (b - a) * part) * seconds)
      await frames()
      // the line is a dash as long as itself, which starts that far behind it and slides up to where its dot stops,
      // on the end of the line: a dot runs its whole way
      const gone = 1 - Number.parseFloat(getComputedStyle(line).strokeDashoffset)
      const head = line.getPointAtLength(gone * line.getTotalLength()).matrixTransform(line.getScreenCTM()!)
      const [x, y] = middle(motion.parentElement!)
      const run = Number(motion.getAttribute('keyPoints')!.split(';')[2])
      eased.gap = Math.max(eased.gap, Math.hypot(head.x - x, head.y - y))
      eased.off = Math.max(eased.off, Math.abs(gone - run * part * part * (3 - 2 * part)))
      eased.held++
    }
  }
}

// The first two steps of the lead magnet funnel among the samples: three ways in, then the three send
// to one page, together. Under Motion, at the start of the second, the camera holds all three, not the first of them
mountStory(
  cinema,
  parseStory(`story A funnel

traffic(team)[Blog and newsletter] at 0,0
magnet(document)[Lead magnet page] at 0,-3
popup(laptop)[Pop-up] at 2,-2
upgrade(document)[Content upgrade] at 3,0
confirm(check)[Confirmation page] at 3,-3

step Three ways in
  traffic -> magnet: landing page
  and traffic -> popup: pop-up
  and traffic -> upgrade: in the article

step One page for all three
  magnet -> confirm: e-mail
  and popup -> confirm: e-mail
  and upgrade -> confirm: e-mail
  note confirm: a 60 s video
  say Whoever leaves an address lands on the same page: a short personal video, and one button for the next step.
`),
  { canvas: true },
)
cinema.querySelector<HTMLElement>('[data-step="1"]')!.click()
control().click()
reel().pauseAnimations()
reel().setCurrentTime(0)
await held()
film.together = ['magnet', 'popup', 'upgrade', 'confirm'].map((id) => inStage(id))
// a step chosen in a frame its page loaded lazily: the camera sets off from where it was, slowly
const was = reel().viewBox.baseVal.width
film.late = await lazily(async () => {
  cinema.querySelector<HTMLElement>('[data-step="0"]')!.click()
  for (let frame = 0; frame < 3; frame++) await tick()
  return reel().viewBox.baseVal.width / was
})
// off again: a camera on a clock held still never rests, and the cases after this one wait for a page at rest
control().click()
await still()

// The second step of the story under Motion, three rounds: how the first is drawn with the clock alone, under a mouse
// over the log, which plays in the third, and once the mouse has left; then who is lit, with the clock held at the
// moment itself, in the first round, as the camera turns from the second to the third, in the third, while it draws
// back, and after, where the camera rests and follows the clock no more
mountStory(cinema, tale, { canvas: true, step: 1 })
control().click()
reel().pauseAnimations()
const three = drawStory(tale, { step: 1, filmed: true }).play
/** Who is lit: the ids of the shapes and the zones, and the words of the names. */
const shining = () =>
  Array.from(
    screen().querySelectorAll<SVGElement>('.lit'),
    (part) => part.dataset.actor ?? part.dataset.zone ?? part.textContent ?? '',
  ).sort()
/** The name of an actor on a stage: the names are written in the order of the shapes. */
const nameTag = (id: string, stage = screen()) => {
  const tokens = Array.from(stage.querySelectorAll<SVGElement>('[data-actor]'))
  return stage.querySelectorAll('.pill.name')[tokens.findIndex((token) => token.dataset.actor === id)]
}
const [ink] = ['--t-ink'].map((token) => {
  const probe = screen().appendChild(document.createElement('i'))
  probe.style.color = `var(${token})`
  const colour = getComputedStyle(probe).color
  probe.remove()
  return colour
})
/** How the API, the log and the browser are drawn, once the camera rests and nothing on the stage changes any more. */
const looked = async () => {
  await held()
  // a change cut short by the next one, as the labels of a camera that moves are, rejects what it promised
  const busy = () =>
    screen()
      .getAnimations({ subtree: true })
      .filter((change) => change.playState === 'running')
  for (let now = busy(); now.length; now = busy()) await Promise.allSettled(now.map((change) => change.finished))
  const of = (selector: string) => getComputedStyle(screen().querySelector(selector)!)
  return {
    rim: ['api', 'log'].map((id) => of(`[data-actor=${id}] .rim *`).strokeWidth),
    inked: ['api', 'log'].map((id) => getComputedStyle(nameTag(id).querySelector('rect:not(.drop)')!).fill === ink),
    glow: of('[data-actor=api] .shadow').fill === of('[data-actor=api] .t').fill,
    rest: [of('[data-actor=you]').opacity, getComputedStyle(nameTag('you')).opacity],
  }
}
reel().setCurrentTime(three.wait + three.hop / 2)
film.looks.push(await looked())
const log = screen().querySelector('[data-actor=log]')!
log.dispatchEvent(new PointerEvent('pointerover', { pointerType: 'mouse', bubbles: true }))
film.looks.push(await looked())
screen().dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }))
film.looks.push(await looked())
const glowing = () => getComputedStyle(screen().querySelector('[data-actor=api] .shadow')!).scale
film.glows.push(glowing())
// the stage as a zoom far out marks it, which nothing changes while the camera rests
screen().classList.add('far')
await looked()
film.glows.push(glowing())
screen().classList.remove('far')
const landed = three.wait + three.hop * 3
for (const t of [three.wait + three.hop / 2, three.wait + three.hop * 2, three.wait + three.hop * 2.5]) {
  reel().setCurrentTime(t)
  await frames()
  film.shone.push(shining())
}
for (const t of [landed + TAIL / 2, landed + TAIL + 1]) {
  reel().setCurrentTime(t)
  await frames()
  film.shone.push(shining())
}
control().click()
await still()

// Two messages one after the other between two pairs far apart, as two zones of a system are: under Motion the
// camera holds the first pair, then both pairs as one lands and the other leaves, then the second pair
const flows = parseStory(`story Two flows

a(server)[Broker] at 0,0
b(database)[Directory] at 1,0
c(server)[Monitor] at 7,0
d(storage)[Vault] at 8,0

step Both
  a -> b: who is she?
  c -> d: a copy
`)
mountStory(cinema, flows, { canvas: true })
const wholeOfBoth = size(screen())
control().click()
reel().pauseAnimations()
for (const t of [wait + hop / 2, wait + hop, wait + hop * 1.5]) {
  // the camera is sent to the shot of a moment later, which it is behind by: the clock is held that much before
  reel().setCurrentTime(t - 0.45)
  await held()
  film.apart.push({ size: size(screen()) / wholeOfBoth, at: ['a', 'b', 'c', 'd'].map((id) => inStage(id)) })
}
// and who is lit, with the clock held at the moment itself: the first pair, all four as the camera turns, the second
const pairs = drawStory(flows, { step: 0, filmed: true }).play
for (const t of [pairs.wait + pairs.hop / 2, pairs.wait + pairs.hop, pairs.wait + pairs.hop * 1.5]) {
  reel().setCurrentTime(t)
  await frames()
  film.shone.push(shining())
}
control().click()
await still()

// One message whose ends are further apart than a narrow stage shows: with the clock held where the camera is at a
// half, two thirds and nine tenths of its seconds, whether who gets it is whole in the stage, and who sends it
const longWay = parseStory(`story A long way

a(laptop)[Sender] at 0,0
b(database)[Receiver] at 9,0

step Far
  a -> b: a long way
`)
const slim = frame(
  'story, Motion on a long way',
  (host) => mountStory(host, longWay, { canvas: true }),
  'width:420px;height:600px',
).host
const narrowStage = () => slim.querySelector<HTMLElement>('.tts-stage')!
slim.querySelector<HTMLElement>('[data-do=motion]')!.click()
const narrowReel = () => narrowStage().querySelector('svg')!
narrowReel().pauseAnimations()
const way = drawStory(longWay, { step: 0, filmed: true }).play
/** Whether all of a part of the drawing is in the stage. */
const inside = (part: Element) => {
  const [box, stage] = [part.getBoundingClientRect(), narrowStage().getBoundingClientRect()]
  return box.left >= stage.left && box.right <= stage.right && box.top >= stage.top && box.bottom <= stage.bottom
}
for (const part of [0.5, 2 / 3, 0.9]) {
  // The clock is held at that moment, and the camera rests where it is sent: on the shot of a moment later, which it
  // is behind by, and no further than has the message on the stage
  narrowReel().setCurrentTime(way.wait + way.hop * part)
  await held(narrowReel)
  const [sender, receiver] = ['a', 'b'].map((id) => narrowStage().querySelector(`[data-actor=${id}] .rim`)!)
  const name = nameTag('b', narrowStage()).querySelector('rect:not(.drop)')!
  film.ahead.push([inside(receiver) && inside(name), inside(sender)])
}
// What runs along a route under Motion, with the clock held along its way, each moment after the one before: once the
// camera rests, how far inside its stage it is. That long message on the floor, from where it leaves; one across a flat
// map of eight in a row, as far apart for a narrow stage; and the walk of a trail as a chart around the end of a row
const inRow = Array.from('abcdefgh', (id, i) => `${id}(server)[Node ${i + 1}] at ${i},0`).join('\n')
const abreast = frame('story, Motion on a long way, flat', () => {}, 'width:420px;height:600px').host
await stories.mount(abreast, `story A long way\n\n${inRow}\n\nstep Far\n  a -> h: a long way\n`, {
  canvas: true,
  model: 'flat',
})
const chart = frame('trail, as a chart, Motion around the end of a row', () => {}, 'width:640px;height:420px').host
await mount(
  chart,
  `trail A launch\nstart A free beta\n${Array.from('abc', (id) => `milestone ${id}[Stage ${id}]`).join('\n')}\ngoal 1,000 teams\n`,
  { canvas: true, model: 'flat', step: 3 },
)
for (const host of [abreast, chart]) host.querySelector<HTMLElement>('[data-do=motion]')!.click()
/** How far inside its stage what runs is, in pixels, at the least each way: at each of `parts` of its seconds. */
const insight = async (host: HTMLElement, parts: number[]) => {
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const drawing = () => stage.querySelector('svg')!
  drawing().pauseAnimations()
  const motion = drawing().querySelector('.pkt animateMotion')!
  const seconds = Number.parseFloat(motion.getAttribute('dur')!)
  const [, leaves, lands] = motion.getAttribute('keyTimes')!.split(';').map(Number)
  const read: number[] = []
  for (const part of [0, ...parts]) {
    drawing().setCurrentTime((leaves + (lands - leaves) * part) * seconds)
    await held(drawing)
    const [[x, y], box] = [middle(motion.parentElement!), stage.getBoundingClientRect()]
    if (part) read.push(Math.round(Math.min(x - box.left, box.right - x, y - box.top, box.bottom - y)))
  }
  return read
}
// And with the clock running, as a reader sees it: each of these is read at every frame its player writes, from the
// press of Motion to the end of its messages
const inCells = (at: number[]) => at.map((cell, i) => `${'abcd'[i]}(server)[${'ABCD'[i]}] at ${cell},0`).join('\n')
// two messages one after the other on a flat map, the second leaving eight cells from where the first lands
const apartRounds = frame('story, Motion on two rounds far apart, flat', () => {}, 'width:420px;height:600px').host
await stories.mount(
  apartRounds,
  `story Two rounds\n\n${inCells([0, 1, 8])}\n\nstep One\n  a -> c: far\n  a -> b: near\n`,
  {
    canvas: true,
    model: 'flat',
  },
)
// two that play together fourteen cells apart, then an answer, on a stage that shows a third of that
const teams = frame('story, Motion on two messages together, far apart', () => {}, 'width:420px;height:600px').host
const bothTeams = mountStory(
  teams,
  parseStory(
    `story Two teams\n\n${inCells([0, 1, 14, 15])}\n\nstep Both\n  a -> b: plan\n  and c -> d: order\n  b --> a: OK\n`,
  ),
  { canvas: true },
)
// and one on a way of twenty cells
const lateFrame = frame('story, Motion on a long way, a frame late', () => {}, 'width:420px;height:600px').host
mountStory(lateFrame, parseStory(`story A long way\n\n${inCells([0, 20])}\n\nstep Far\n  a -> b: a long way\n`), {
  canvas: true,
})
/**
 * Reads a player under Motion at every frame, until `each` says it has seen enough: the second of its clock, how far
 * inside its stage each message is, as a part of the stage and the nearest it is to an edge, for those on their way
 * and no number for the others, and how far the middle of the view went since the frame before, as a part of what
 * the stage shows and for each sixtieth of a second that took. What it gives back is, for each message, where it was
 * as it set off and the nearest it came. A frame is read after the player has written it: this is in line behind the
 * player from the press of Motion, and what `each` starts in the player is in line before the next read.
 */
const live = async (host: HTMLElement, each: (frame: { t: number; near: number[]; pace: number }) => boolean) => {
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const ways: number[][] = []
  let last: number[] | undefined
  host.querySelector<HTMLElement>('[data-do=motion]')!.click()
  for (;;) {
    const time = await tick()
    const drawing = stage.querySelector('svg')!
    const [t, box] = [drawing.getCurrentTime(), stage.getBoundingClientRect()]
    const near = Array.from(drawing.querySelectorAll('.pkt animateMotion[keyTimes]'), (motion, i) => {
      const seconds = Number.parseFloat(motion.getAttribute('dur')!)
      const [, leaves, lands] = motion.getAttribute('keyTimes')!.split(';').map(Number)
      if (t < leaves * seconds || t > lands * seconds) return Number.NaN
      const [x, y] = middle(motion.parentElement!)
      const inside = Math.min(
        (x - box.left) / box.width,
        (box.right - x) / box.width,
        (y - box.top) / box.height,
        (box.bottom - y) / box.height,
      )
      ways[i] = [ways[i]?.[0] ?? inside, Math.min(ways[i]?.[1] ?? 1, inside)]
      return inside
    })
    const { x, y, width, height } = drawing.viewBox.baseVal
    const now = [x + width / 2, y + height / 2, width, height, time]
    const pace = last
      ? Math.max(Math.abs(now[0] - last[0]) / last[2], Math.abs(now[1] - last[1]) / last[3]) /
        Math.max(1, (time - last[4]) / (1000 / 60))
      : 0
    last = now
    if (each({ t, near, pace })) return ways
  }
}
/** The two together: the handle pauses the step as they land, and plays it again once the camera has rested. */
const pausedAsTheyLand = () => {
  if (!hasSteps(bothTeams)) throw new Error('canvas.cases.ts: a story has no handle of steps')
  let [rested, again] = [-1, -1] // the frames the view has stood for since the pause, and those since the step plays again
  return live(teams, ({ t, near, pace }) => {
    if (rested < 0 && again < 0 && t >= way.wait + way.hop * 0.9) {
      bothTeams.pause()
      rested = 0
    } else if (rested >= 0) {
      rested = pace ? 0 : rested + 1
      if (rested === 4) {
        film.live.paused = near.slice(0, 2)
        bothTeams.play()
        ;[rested, again] = [-1, 0]
      }
    } else if (again >= 0 && again++ < 10) film.live.resumed = Math.max(film.live.resumed, pace)
    return t >= way.wait + way.hop * 2
  })
}
/** The long way: the frame after the message is two fifths of its seconds on it comes a fifth of a second late. */
const oneFrameLate = async () => {
  let [late, most] = [0, 0] // 1 in the frame that comes late, 2 after it; and the most the view goes in another
  await live(lateFrame, ({ t, near, pace }) => {
    if (late === 1) film.live.late = [near[0], pace]
    else if (!Number.isNaN(near[0])) most = Math.max(most, pace)
    if (late === 1) late = 2
    else if (!late && t >= way.wait + way.hop * 0.4) {
      // the page does nothing else for that long, as one that runs a long task of its own
      for (const until = performance.now() + 200; performance.now() < until; );
      late = 1
    }
    return t >= way.wait + way.hop
  })
  film.live.late.push(most)
}
// all of them at once, with the three held above: each camera takes a second or two to rest
;[film.kept, film.live.rounds, film.live.together] = await Promise.all([
  Promise.all([insight(slim, [0.25, 0.5, 0.75]), insight(abreast, [0.25, 0.5, 0.75]), insight(chart, [0.2, 0.4, 0.6])]),
  live(apartRounds, ({ t }) => t >= way.wait + way.hop * 2),
  pausedAsTheyLand(),
  oneFrameLate(),
])
for (const host of [slim, abreast, chart, apartRounds, teams, lateFrame])
  host.querySelector<HTMLElement>('[data-do=motion]')!.click()
await still()

// The same story flat, as `mount` draws a story asked for flat, which fetches the flat view: the camera of Motion on
// the map, with the clock of the drawing held where a shot is to be read. Give the shot enough width to fit by
// height even on a taller stage, where the legend is beside it and a device without hover leaves out the keys.
const told = `story A film

you(laptop)[Browser]
api(server)[API]
db(database)[DB]
log(storage)[Log]

step Ask
  you -> api: GET /
  say The browser asks.

step Read
  api -> db: SELECT
  db --> api: rows
  api -> log: line

step Answer
  api --> you: 200 OK
`
const map = frame('story, Motion, flat', () => {}, 'width:1024px;height:600px').host
await stories.mount(map, told, { canvas: true, model: 'flat' })
const mapStage = () => map.querySelector<HTMLElement>('.tts-stage')!
const mapReel = () => mapStage().querySelector('svg')!
const onMap = (id: string) => {
  const [x, y] = middle(mapStage().querySelector(`[data-actor=${id}]`)!)
  const box = mapStage().getBoundingClientRect()
  return [(x - box.x) / box.width, (y - box.y) / box.height]
}
const mapFitted = size(mapStage())
map.querySelector<HTMLElement>('[data-do=motion]')!.click()
mapReel().pauseAnimations()
const mapShot = async (t: number): Promise<Shot> => {
  mapReel().setCurrentTime(t)
  await held(mapReel)
  return { size: size(mapStage()) / mapFitted, from: onMap('you'), to: onMap('api') }
}
const flatly: Cases['flat'] = { tall: [], film: [], plays: [], tile: [] }
for (const t of [0, wait + hop / 2, 60]) flatly.film.push(await mapShot(t))
map.querySelector<HTMLElement>('[data-do=motion]')!.click()
await still()
// and its labels through the zooms of the floor's, in a frame the width of a phone
const flatPlayed = frame('story, flat', () => {}).host
await stories.mount(flatPlayed, told, { canvas: true, model: 'flat' })
const flatFloor = flatPlayed.querySelector<HTMLElement>('.tts-stage')!
const flatTall = async () => {
  await Promise.all(flatFloor.getAnimations({ subtree: true }).map((gliding) => gliding.finished))
  flatly.tall.push([
    (flatFloor.querySelector('.pill rect:not(.drop)')!.getBoundingClientRect().height * 12) / 22,
    size(flatFloor) * 12,
  ])
}
await flatTall()
for (const [button, presses] of [
  ['in', 12],
  ['out', 20],
] as const) {
  for (let i = 0; i < presses; i++) flatPlayed.querySelector<HTMLElement>(`[data-do=${button}]`)!.click()
  await still()
  await flatTall()
}
flatPlayed.querySelector<HTMLElement>('[data-do=fit]')!.click()
await still()

// Motion on a step whose message goes to a zone, the release of the issue that asked for it, on the floor and flat:
// the clock of the drawing held as the release lands on the edge of production, then once the step is over
const released = `story Shipping a release

dev(laptop)[Developer]
ci(service)[CI]

zone prod[Production] in amber
  web(server)[Web app]
  db(database)[Orders DB]
end

step Push
  dev -> ci: git push

step Deploy
  ci -> prod: deploy v2
  prod --> ci: live

step Check
  ci -> web: GET /health
  web --> ci: 200

step Roll back
  ci -> prod: deploy v1
`
const edge: Cases['edge'] = []
for (const model of ['floor', 'flat']) {
  const host = frame(`story, Motion, a message to a zone, ${model}`, () => {}, 'width:900px;height:600px').host
  await stories.mount(host, released, { canvas: true, step: 1, model })
  const stage = () => host.querySelector<HTMLElement>('.tts-stage')!
  const drawing = () => stage().querySelector('svg')!
  host.querySelector<HTMLElement>('[data-do=motion]')!.click()
  drawing().pauseAnimations()
  // where a part is in the stage, each way from 0 to 1, and whether it is all inside it
  const inside = (part: Element) => {
    const [box, { left, right, top, bottom }] = [stage().getBoundingClientRect(), part.getBoundingClientRect()]
    return left >= box.left - 1 && right <= box.right + 1 && top >= box.top - 1 && bottom <= box.bottom + 1
  }
  // the mark of a zone that answers: on the floor its edge drawn again, flat its ring, each in a group that times it
  const mark = () => stage().querySelector(model === 'flat' ? '.ring[rx="12"]' : '.edge')!.parentElement!
  const seen: Cases['edge'][number] = { lands: [], whole: [], answered: [] }
  drawing().setCurrentTime(wait + hop * 0.99)
  await held(drawing)
  // the end of the route of the release, which is a point of the edge of production
  const line = stage().querySelector<SVGPathElement>('.route.now')!
  const end = line.getPointAtLength(line.getTotalLength()).matrixTransform(drawing().getScreenCTM()!)
  const box = stage().getBoundingClientRect()
  seen.lands = [(end.x - box.x) / box.width, (end.y - box.y) / box.height]
  seen.answered.push(getComputedStyle(mark()).opacity)
  drawing().setCurrentTime(60)
  await held(drawing)
  seen.whole = [inside(stage().querySelector('.plate[data-zone=prod]')!), inside(stage().querySelector('.pill.zone')!)]
  seen.answered.push(getComputedStyle(mark()).opacity)
  // The rollback has no reply. On the floor the edge and title must both stay visible after the last landing.
  if (model === 'floor') {
    host.querySelector<HTMLElement>('[data-step="3"]')!.click()
    drawing().pauseAnimations()
    drawing().setCurrentTime(60)
    await held(drawing)
    for (const part of stage().querySelectorAll('.edge, .pill.zone .on')) {
      seen.answered.push(getComputedStyle(part.parentElement!).opacity)
    }
  }
  edge.push(seen)
  host.querySelector<HTMLElement>('[data-do=motion]')!.click()
  await still()
}

// a scene written by hand, not by a model: two blocks on a floor, and the link between them
const graph: Graph = {
  type: 'flowchart',
  nodes: [
    { id: 'web', label: 'Web' },
    { id: 'api', label: 'API' },
  ],
  groups: [],
  edges: [{ from: 'web', to: 'api' }],
}
const blocks: Scene = {
  items: [
    { kind: 'slab', layer: 0, at: [0, 0, 0], size: [6, 4, 0.2], group: '' },
    { kind: 'box', layer: 0, at: [-1.5, 0, 0.6], size: [1, 1, 1], node: 'web' },
    { kind: 'box', layer: 0, at: [1.5, 0, 0.6], size: [1, 1, 1], node: 'api' },
    {
      kind: 'link',
      layer: 0,
      path: [
        [-1.5, 0, 0.6],
        [1.5, 0, 0.6],
      ],
      edge: 0,
    },
  ],
  camera: { yaw: 30, pitch: 30 },
  yawRange: [-180, 180],
  pitchRange: [10, 80],
  fog: false,
}
let scene: ReturnType<typeof mountScene> | undefined
const shown = frame('graph', (host) => {
  scene = mountScene(host, graph, blocks, { canvas: true })
})
const stage = shown.host.querySelector<HTMLElement>('.tritone-stage')!
const yaw = () => scene!.view.camera.yaw

// A story with a new actor after a drag. A second drag gives it a written cell, and reset frees it again.
const mixed: string[][] = []
for (const model of ['floor', 'flat']) {
  const host = frame(`a free cell after a drag, ${model}`, () => {}).host
  const story = 'story Shop\nweb(browser) at 0,0\napi(service) at 2,0\ndb(database)\nweb -> db: INSERT'
  await stories.mount(host, story, { canvas: true, model })
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const db = stage.querySelector('[data-actor=db]')!
  const before = middle(db)
  const to: Point = [before[0], before[1] + 150]
  const seen = [model]
  host.addEventListener('tritone:move', (event) => {
    const { at } = (event as CustomEvent<Moved>).detail
    seen.push(String(at.web), String(at.api), at.db?.length ? 'placed' : 'free')
  })
  send(db, 'pointerdown', 1, before)
  send(stage, 'pointermove', 1, to)
  send(stage, 'pointerup', 1, to)
  host.querySelector<HTMLButtonElement>('[data-do=reset]')!.click()
  seen.push(far(before, middle(stage.querySelector('[data-actor=db]')!)) < 1 ? 'back' : 'away')
  mixed.push(seen)
}

const rows = parseStory('story Rows\na[A] at 0,0\nb[B] at 18,1\nc[C]')
const actors = frame('cancel a drag on a story', (host) =>
  mountStory(host, rows, { canvas: true }, new Map(), flat(tools)),
)
const restoredCells: string[] = []
actors.host.addEventListener('pointercancel', () => {
  restoredCells.push(...rows.actors.map((actor) => String(actor.at)))
})
const cancelled = [
  await cancelDrag(actors.host.querySelector('.tts-stage')!, '[data-actor=a]', actors.told, 'pointercancel'),
]
for (const end of ['pointercancel', 'pointerleave', 'lostpointercapture']) {
  const nodes = frame(`interrupt a drag on a graph with ${end}`, (host) =>
    mountScene(host, graph, blocks, { canvas: true }, new Map([['api', [1, 0, 0]]])),
  )
  cancelled.push(await cancelDrag(nodes.host.querySelector('.tritone-stage')!, '[data-id=api]', nodes.told, end))
}

// The page in "To keep a move". A mistake leaves the previous story alive, with places of its own.
const editor = frame('a move after a mistake in the text', () => {}).host
const original = 'story Demo\na(user)[A]\nb(server)[B]\nstep One\na -> b: hello'
let text = original
let drawn: string | undefined
const edits: Cases['edits'] = { from: [], texts: [] }
const draw = async (next: string) => {
  const diagram = await mount(editor, next, { canvas: true })
  if (diagram) drawn = next
}
editor.addEventListener('tritone:move', (event) => {
  const moved = (event as CustomEvent<Moved>).detail
  edits.from.push(String(moved.at.b))
  if (text !== drawn) return
  text = drawn = arrange(text, moved)
})
const moveRight = () => {
  const stage = editor.querySelector<HTMLElement>('.tts-stage')!
  const a = stage.querySelector('[data-actor=a]')!
  const [x, y] = middle(a)
  const [dx, dy] = iso(tools.CELL, 0)
  const to: Point = [x + dx * size(stage), y + dy * size(stage)]
  send(a, 'pointerdown', 1, [x, y])
  send(stage, 'pointermove', 1, to)
  send(stage, 'pointerup', 1, to)
  edits.texts.push(text)
}
await draw(text)
const corrected = original.replace('[B]', '[B] at 4,0')
text = corrected.replace('-> b', '-> c')
await draw(text).catch(() => {})
moveRight()
text = corrected
const pending = draw(text)
moveRight()
await pending
moveRight()
moveRight()
editor.querySelector<HTMLButtonElement>('[data-do=reset]')!.click()
edits.texts.push(text)

const turned = [yaw()]
const onNode = { ...(await pinch(stage, stage.querySelector('[data-id=api]')!)), moves: shown.told.moves }
turned.push(yaw())

const turn = [yaw()]
const at = middle(stage)
send(stage, 'pointerdown', 1, at)
send(stage, 'pointermove', 1, [at[0] + 60, at[1]])
send(stage, 'pointerup', 1, [at[0] + 60, at[1]])
turn.push(yaw())

// A pressed pointer entering the stage never inherits a node from a previous press.
await frames()
const nodeMoves: number[] = []
let lastMove: Moved | undefined
shown.host.addEventListener('tritone:move', (event) => {
  lastMove = (event as CustomEvent<Moved>).detail
})
const api = stage.querySelector('[data-id=api]')!
const across: Point = [at[0] + 60, at[1]]
for (const end of ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture']) {
  send(api, 'pointerdown', 1, at)
  send(stage, end, 1, at)
  send(stage, 'pointermove', 1, across)
  send(stage, 'pointerup', 1, across)
  nodeMoves.push(shown.told.moves)
}
// A different pointer can neither move the node nor end the drag. Transferring capture to the stage is safe.
send(api, 'pointerdown', 1, at)
send(stage, 'pointermove', 2, across)
send(stage, 'pointerup', 2, across)
send(stage, 'pointermove', 1, across)
send(api, 'lostpointercapture', 1, at)
// A mouse pressing the floor while a finger moves the node is also a primary pointer.
for (const type of ['pointerdown', 'pointerup']) {
  stage.dispatchEvent(new PointerEvent(type, { pointerId: 3, pointerType: 'mouse', isPrimary: true }))
}
nodeMoves.push(shown.told.moves)
send(stage, 'pointerup', 1, across)
nodeMoves.push(shown.told.moves)
const relayed: Moved['at'] = JSON.parse(JSON.stringify(lastMove?.at ?? {}))

// A stage with no player, 300 by 200, and a drawing 600 by 200 in it. What `canvas` tells of the pixels of a unit,
// each time beside what the page says: fitted, zoomed, in a stage half as wide, then with a drawing twice as wide.
let pixels = 0
const life = new AbortController()
/** A stage 300 by 200 with a drawing 600 by 200 in it, and no player. */
function sheetOf(name: string) {
  const { host } = frame(name, () => {}, 'position:relative;width:300px;height:200px')
  host.innerHTML =
    '<svg viewBox="0 0 600 200" style="position:absolute;inset:0;width:100%;height:100%"><rect width="600" height="200" fill="#333"/></svg>'
  return host
}
const bare = sheetOf('a bare stage')
const sheet = bare.querySelector('svg')!
const lens = canvas(
  bare,
  () => true,
  life.signal,
  undefined,
  (scale) => {
    pixels = scale
  },
)
const scales: number[][] = []
const both = async () => {
  await still()
  scales.push([pixels, sheet.getScreenCTM()!.a])
}
await both()
lens.zoom(2)
await both()
bare.style.width = '150px'
await both()
sheet.dataset.whole = '0 0 1200 200'
lens.fit()
await both()
// Another diagram takes the element while this canvas waits for a frame to write its view.
lens.zoom(2)
life.abort()
await frames()
const left = sheet.getAttribute('viewBox')

// The same two actors far apart, down the map and across it. Measure the drawing itself, since the
// viewBox can include the space on either side of it. Ask for less motion to reach each zoom in one frame.
const media = window.matchMedia
const less = matchMedia('all')
const limits: number[][] = []
let resized = 0
for (const cell of ['0,10', '10,0']) {
  const host = frame(`flat story, second actor at ${cell}`, () => {}, 'width:1080px;height:560px').host
  window.matchMedia = () => less
  await stories.mount(host, `story Apart\na[A] at 0,0\nb[B] at ${cell}\na -> b`, { canvas: true, model: 'flat' })
  window.matchMedia = media
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  for (const width of [1080, 360]) {
    host.style.width = `${width}px`
    await frames()
    const fitted = size(stage)
    host.querySelector<HTMLElement>('[data-do=out]')!.click()
    await tick()
    const button = size(stage) / fitted
    host.dispatchEvent(new KeyboardEvent('keydown', { key: '-' }))
    await tick()
    const key = size(stage) / fitted
    // Pinch almost shut and then spread the fingers past the other limit.
    const [x, y] = middle(stage)
    send(stage, 'pointerdown', 1, [x, y])
    send(stage, 'pointerdown', 2, [x + 100, y])
    send(stage, 'pointermove', 2, [x + 1, y])
    await tick()
    const out = size(stage) / fitted
    if (cell === '0,10' && width === 1080) {
      host.style.width = '360px'
      await frames()
      const before = size(stage)
      stage.dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: 10, clientX: x, clientY: y }))
      await tick()
      resized = size(stage) / before
      host.style.width = `${width}px`
      await frames()
    }
    send(stage, 'pointermove', 2, [x + 100, y])
    send(stage, 'pointerup', 2, [x + 100, y])
    send(stage, 'pointerup', 1, [x, y])
    await tick()
    const into = size(stage) / fitted
    host.dispatchEvent(new KeyboardEvent('keydown', { key: '0' }))
    await tick()
    limits.push([button, key, out, into, size(stage) / fitted])
  }
}

// A reader who asked for less motion: `canvas` asks the page for that when it is made. The same floor let go while
// it moves, and the same view sent to twice its size.
window.matchMedia = () => less
const quiet = sheetOf('a bare stage, for a reader who asked for less motion')
const steady = canvas(quiet, () => true, life.signal)
window.matchMedia = media
await frames()
const let2 = await fling(quiet)
await still()
const calm = { on: gone(quiet, let2), eased: size(quiet), motion: true, grew: 0 }
steady.zoom(2)
await tick()
calm.eased = size(quiet) / calm.eased
// and the same story for that reader: no control of Motion, and an actor that comes is there at once
window.matchMedia = () => less
const sober = frame('story, for a reader who asked for less motion', (host) =>
  mountStory(host, tale, { canvas: true }),
).host
window.matchMedia = media
calm.motion = Boolean(sober.querySelector('[data-do=motion]'))
sober.querySelector<HTMLElement>('[data-go="1"]')!.click()
calm.grew = sober.querySelectorAll('.token.in,.token.out').length

// The sign-in among the samples, where a zone comes after the others: the private subnet comes with its
// Lambda at the second step, inside the zone of AWS, which is there from the first
const signIn = parseStory(`story Signing in to a protected page

you(laptop)[Browser]

zone app[Web platform] in sky
  web(server)[Next.js]
  api(gateway)[Platform API]
end

zone aws[AWS · eu-west-1] in amber
  cognito(lock)[Amazon Cognito]
  zone private[Private subnet]
    hook(chip)[Post-auth Lambda]
  end
end

step Ask for the page
  you -> web: GET /dashboard
  web -> cognito: is this session valid?

step Cognito runs its hook
  cognito -> hook: post-authentication
  hook --> cognito: claims
  cognito --> web: a token
`)
const gate = frame('story, a zone that comes', (host) => mountStory(host, signIn, { canvas: true }))
const lot = () => gate.host.querySelector<HTMLElement>('.tts-stage')!
const subnet = () => lot().querySelector('.plate[data-zone=private]')
const lambda = () => lot().querySelector('[data-actor=hook]')
const words = (text: string) => () =>
  Array.from(lot().querySelectorAll('.pill')).find((pill) => pill.textContent === text)
const [titleOf, nameOf] = [words('Private subnet'), words('Post-auth Lambda')]
/** Whether a part of the stage is marked as new, and how many turns it waits. */
const marked = (part?: Element | null) =>
  `${part?.classList.contains('in')} ${(part as SVGElement)?.style.getPropertyValue('--tts-wait')}`
/**
 * Every animation of a stage held at second `t` of the change of step, all from the same start, and how large each
 * part is then, or how solid for a label: 0 when it is not on the stage.
 */
const holding =
  (stage: () => Element) =>
  (t: number, ...parts: (() => Element | null | undefined)[]) => {
    for (const animation of stage().getAnimations({ subtree: true })) {
      animation.pause()
      animation.currentTime = t * 1000
    }
    return parts.map((part) => {
      const on = part()
      if (!on) return 0
      const style = getComputedStyle(on)
      return Number(
        (on.classList.contains('pill') ? Number(style.opacity) : new DOMMatrix(style.transform).a).toFixed(2),
      )
    })
  }
const when = holding(lot)
const middleOf = (part: Element | null) => {
  const { x, y, width, height } = part!.getBoundingClientRect()
  return [x + width / 2, y + height / 2]
}
const cloud = () => lot().querySelector('.plate[data-zone=aws]')!
const high = () => {
  const { x, y, width, height } = cloud().getBoundingClientRect()
  return [x, y, width, height]
}
const low = high()
const plates: Cases['plates'] = {
  first: [lot().querySelectorAll('[data-zone]').length, lot().querySelectorAll('.in').length],
  marked: [],
  came: [],
  off: 0,
  grew: [],
  again: [],
  leaving: [],
  left: [],
  gone: [],
  waits: [],
  calm: [],
}
gate.host.querySelector<HTMLElement>('[data-go="1"]')!.click()
// before any animation is held past its end, which lets it go
plates.grew = [cloud().getAnimations().length, high().every((side, i) => Math.abs(side - low[i]) < 1)]
plates.marked = [subnet(), titleOf(), lambda(), nameOf()].map(marked)
plates.marked.push(String(lot().querySelectorAll('[data-zone].in').length))
for (const t of [0.15, 0.3, 0.45, 0.9, 1.4]) plates.came.push([t, ...when(t, subnet, titleOf, lambda, nameOf)])
when(0.15)
const growingAt = middleOf(subnet())
when(1.4)
const grownAt = middleOf(subnet())
plates.off = Math.hypot(growingAt[0] - grownAt[0], growingAt[1] - grownAt[1])
for (const animation of lot().getAnimations({ subtree: true })) animation.finish()
plates.grew.push(high()[3] > low[3] + 10)
await frames()
// the same step again, then an actor dragged to another cell: the stage is drawn again, with the same zones
gate.host.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))
plates.again.push(lot().querySelectorAll('.in').length)
const browser = () => lot().querySelector('[data-actor=you]')!
const [bx, by] = middle(browser())
send(browser(), 'pointerdown', 1, [bx, by])
send(lot(), 'pointermove', 1, [bx - 70, by + 40])
send(lot(), 'pointerup', 1, [bx - 70, by + 40])
// what the move changed eases in, as between two steps: the line of a label that has another place comes, here one
// stretched to nothing, and no zone, no actor and no words do
plates.again.push(gate.told.moves, lot().querySelectorAll('.in:not(.lead)').length)
// and back: the Lambda shrinks, then the plate it stood on
gate.host.querySelector<HTMLElement>('[data-go="-1"]')!.click()
const leaving = [() => lot().querySelector('.plate.out'), () => lot().querySelector('.token.out')]
plates.leaving = [
  lot().querySelectorAll('.plate.out').length,
  lot().querySelectorAll('.token.out').length,
  Number(marked(leaving[0]()).split(' ')[1]),
]
for (const t of [0.45, 0.7, 1, 1.3]) plates.left.push([t, ...when(t, ...leaving)])
await frames()
await frames()
plates.gone = [lot().querySelectorAll('.out').length, lot().querySelectorAll('.plate').length, subnet() ? 1 : 0]
// Under Motion the camera zooms at every frame of a step that starts, and the labels of the canvas are given their
// places again each time: the name of the Lambda still waits for the plate it comes on
gate.host.querySelector<HTMLElement>('[data-do=motion]')!.click()
gate.host.querySelector<HTMLElement>('[data-go="1"]')!.click()
const placedFirst = nameOf()!.getAttribute('style')
for (let i = 0; i < 12; i++) await tick()
plates.waits = [Number(nameOf()!.getAttribute('style') !== placedFirst), Number(marked(nameOf()).split(' ')[1])]
gate.host.querySelector<HTMLElement>('[data-do=motion]')!.click()
await still()
// and for a reader who asked for less motion, the plate is there at once, and gone at once
window.matchMedia = () => less
const quietGate = frame('story, a zone that comes, for a reader who asked for less motion', (host) =>
  mountStory(host, signIn, { canvas: true }),
).host
window.matchMedia = media
const calmly = () => {
  const stage = quietGate.querySelector('.tts-stage')!
  return [
    stage.querySelectorAll('.in,.out').length,
    stage.getAnimations({ subtree: true }).length,
    stage.querySelectorAll('.plate').length,
  ]
}
quietGate.querySelector<HTMLElement>('[data-go="1"]')!.click()
plates.calm.push(calmly())
quietGate.querySelector<HTMLElement>('[data-go="-1"]')!.click()
plates.calm.push(calmly())

// From one step to the next what is said stays said: the request, made again at the second step, is piled there on
// the answer, and its label glides to its new place; the answer comes in, and stepping back it goes and the request
// glides back. The words beside the scene and the metric come in too. Every animation of the stage is held at moments
// of the change of step
const retry = parseStory(`story A retry

you(laptop)[Browser]
api(server)[API]

step Ask
  you -> api: POST /checkout
  say The browser asks.
  set Time = 10 ms

step Again
  api --> you: 503
  and you -> api: POST /checkout
  say The API is busy, and the browser asks again.
  set Time = 900 ms
`)
const talk = frame(
  'story, labels from step to step',
  (host) => mountStory(host, retry, { canvas: true }),
  'width:900px;height:600px',
).host
const desk = () => talk.querySelector<HTMLElement>('.tts-stage')!
const hear = holding(desk)
const pillOf = (text: string) => () =>
  Array.from(desk().querySelectorAll<SVGGElement>('.pill')).find((pill) => pill.textContent === text)
const [request, answer] = [pillOf('POST /checkout'), pillOf('503')]
/** The words of the labels of a stage marked so, a line as `lead`. */
const marking = (stage: Element, mark: string) =>
  Array.from(stage.querySelectorAll(`:is(.pill,.lead).${mark}`), (label) => label.textContent || 'lead')
/** How many labels of a stage come, leave or move. */
const stirred = (stage: Element) =>
  Array.from(stage.querySelectorAll('.pill,.lead')).filter(
    (label) => label.matches('.in,.out') || label.getAnimations().length,
  ).length
/** Whether the words beside the scene and the value of the metric come in, as the names of their animations. */
const turning = (host: Element) =>
  [host.querySelector('.tts-side>*>*')!, host.querySelector('.tts-chips b')!].map((part) =>
    part
      .getAnimations()
      .map((animation) => (animation as CSSAnimation).animationName)
      .join(),
  )
const said: Cases['said'] = {
  glided: [],
  came: [],
  comes: [],
  turned: [],
  left: [],
  leaves: [],
  gone: 0,
  again: 0,
  held: [],
  calm: [],
}
const asked = middle(request()!)
talk.querySelector<HTMLElement>('[data-go="1"]')!.click()
said.came = marking(desk(), 'in')
said.turned = turning(talk)
hear(0)
said.glided.push(far(middle(request()!), asked))
said.comes = [0, 0.15, 0.3].map((t) => hear(t, answer)[0])
hear(0.5)
// A row is 26 units of the label. Once its text reaches 14 pixels the drawing can still grow, but the row cannot.
said.glided.push(far(middle(request()!), asked), 26 * request()!.getScreenCTM()!.a)
await frames()
const piled = middle(request()!)
talk.querySelector<HTMLElement>('[data-go="-1"]')!.click()
said.left = marking(desk(), 'out')
hear(0)
said.glided.push(far(middle(request()!), piled))
said.leaves = [0, 0.15, 0.3].map((t) => hear(t, answer)[0])
hear(0.5)
said.glided.push(far(middle(request()!), asked))
await frames()
said.gone = desk().querySelectorAll(':is(.pill,.lead).out').length
// the same step again: the same labels, in the same places
talk.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))
said.again = stirred(desk())
// paused as the step changes, what glides, comes and goes stays where it was, well past the time it takes, and goes
// on once the step plays: on, then back. Paused in the same task as the press, so no clock has moved yet
const playing = talk.querySelector<HTMLElement>('[data-do=play]')!
for (const by of [1, -1]) {
  const start = middle(request()!)
  talk.querySelector<HTMLElement>(`[data-go="${by}"]`)!.click()
  const word = answer()!
  const now = () => [far(middle(request()!), start), word.isConnected ? Number(getComputedStyle(word).opacity) : -1]
  playing.click()
  await pause(600)
  const still = now()
  playing.click()
  await pause(600)
  said.held.push([...still, ...now()].map((value) => Number(value.toFixed(1))))
}
// and for a reader who asked for less motion, the next step is there at once, with its words
window.matchMedia = () => less
const quietTalk = frame(
  'story, labels from step to step, for a reader who asked for less motion',
  (host) => mountStory(host, retry, { canvas: true }),
  'width:900px;height:600px',
).host
window.matchMedia = media
quietTalk.querySelector<HTMLElement>('[data-go="1"]')!.click()
said.calm = [String(stirred(quietTalk.querySelector('.tts-stage')!)), ...turning(quietTalk)]

// the same two blocks in the middle of a floor far larger than any widget, once it is looked at from close
const field: Scene = {
  ...blocks,
  items: blocks.items.map((item) =>
    item.kind === 'slab' ? { ...item, at: [-30, -30, 0], size: [60, 60, 0.2] } : item,
  ),
}

async function fill(name: string, style: string): Promise<Fill> {
  let view: ReturnType<typeof mountScene> | undefined
  const { host } = frame(
    name,
    (host) => {
      view = mountScene(host, graph, field, { canvas: true })
    },
    style,
  )
  // the browser only says what is under a point of the window
  host.scrollIntoView({ block: 'center' })
  const stage = host.querySelector<HTMLElement>('.tritone-stage')!
  const side = host.querySelector<HTMLElement>('.tritone-side')!
  const edge = host.getBoundingClientRect()
  const [left, top] = middle(host)
  /** A point on the middle of each edge of the widget, `by` pixels inside it. */
  const edges = (by: number): Point[] => [
    [edge.left + by, top],
    [left, edge.top + by],
    [edge.right - by, top],
    [left, edge.bottom - by],
  ]
  const drawn = ([x, y]: Point) => document.elementsFromPoint(x, y).some((found) => found.closest('svg'))
  /** A press that goes 60 pixels to the right, on whatever is under it: whether the scene turned. */
  const turns = ([x, y]: Point) => {
    const on = document.elementFromPoint(x, y)!
    const from = view!.view.camera.yaw
    send(on, 'pointerdown', 1, [x, y])
    send(on, 'pointermove', 1, [x + 60, y])
    send(on, 'pointerup', 1, [x + 60, y])
    return view!.view.camera.yaw !== from
  }

  const [a, b] = [stage.getBoundingClientRect(), side.getBoundingClientRect()]
  const apart = b.left >= a.right || b.top >= a.bottom
  const turned = { side: turns(middle(side.querySelector('.tritone-hint')!)), paper: turns(edges(4)[0]) }

  const closer = host.querySelector<HTMLElement>('[data-do=in]')!
  const corner = host.querySelector('.tritone-zoom')!.getBoundingClientRect()
  const zoom = corner.width
    ? {
        corner: [Math.round(edge.right - corner.right), Math.round(edge.bottom - corner.bottom)],
        pad: Math.round(Number.parseFloat(getComputedStyle(host.querySelector('.tritone-body')!).paddingRight)),
        pressed: document.elementFromPoint(...middle(closer)) === closer,
      }
    : null
  // more presses than the closest zoom takes
  for (let i = 0; i < 12; i++) closer.click()
  await still()
  const parts = [...side.querySelectorAll('.tritone-hint,button')]
  const patch = getComputedStyle(side)
  const paper = patch.backgroundColor.match(/[\d.]+/g) ?? []
  return {
    apart,
    turns: turned,
    inside: edges(4).map(drawn),
    outside: edges(-4).map(([x, y]) => document.elementsFromPoint(x, y).some((found) => host.contains(found))),
    pressed: parts.map((part) => document.elementFromPoint(...middle(part)) === part),
    under: parts.map((part) => drawn(middle(part))),
    paper: Number(paper[3] ?? 1),
    filter: patch.backdropFilter,
    hovers: matchMedia('(hover: hover)').matches,
    zoom,
  }
}
const narrow = await fill('graph, filled', 'width:360px;height:640px;--tritone-scheme:light')
const wide = await fill('graph, filled and wide', 'width:1000px;height:600px;--tritone-scheme:dark')

const plain = frame('graph, in a page', (host) => mountScene(host, graph, blocks), 'width:360px').host
const beside = getComputedStyle(plain.querySelector('.tritone-side')!)
const page = [getComputedStyle(plain.querySelector('svg')!).overflow, beside.backdropFilter, beside.position]

// four blocks in a row, each with a name far wider than the room it has, in a canvas the width of a phone: the two at
// the ends wear an icon, the one the zone above has
const crowd: Graph = {
  type: 'flowchart',
  groups: [],
  edges: [],
  nodes: ['Orders', 'Billing', 'Search', 'Ledger'].map((name) => ({
    id: name,
    label: `${name} service`,
    ...(name === 'Orders' || name === 'Ledger' ? { icon: 'square' } : {}),
  })),
}
const row: Scene = {
  ...blocks,
  items: crowd.nodes.map((node, i) => ({
    kind: 'box',
    layer: 0,
    at: [i - 2, 0, 0],
    size: [0.8, 0.8, 0.8],
    node: node.id,
  })),
}
let named: ReturnType<typeof mountScene> | undefined
const crowded = frame('graph, named', (host) => {
  named = mountScene(host, crowd, row, { canvas: true }, undefined, new Map([['square', square]]))
}).host
const sheetOfNames = crowded.querySelector('svg')!
const block = sheetOfNames.querySelector('.node')
const names: Cases['names'] = {
  tall: [],
  kept: false,
  same: false,
  page: ['', 0],
  worn: [],
  icons: [],
  panel: [],
  lines: [],
  roofs: [],
}
const read = () => {
  const texts = [...sheetOfNames.querySelectorAll('.lbl')]
  const px = texts.map((text) => Number.parseFloat(getComputedStyle(text).fontSize) * sheetOfNames.getScreenCTM()!.a)
  // a label is its words and the icon before them, when it has one
  const boxes = texts.map((text) => {
    const words = text.getBoundingClientRect()
    const icon = text.previousElementSibling?.classList.contains('badge')
      ? text.previousElementSibling.getBoundingClientRect()
      : words
    return {
      left: icon.left,
      right: words.right,
      top: Math.min(icon.top, words.top),
      bottom: Math.max(icon.bottom, words.bottom),
    }
  })
  const crossed = boxes.flatMap((a, i) =>
    boxes.slice(i + 1).filter((b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom),
  )
  names.tall.push([Math.min(...px), Math.max(...px), texts.length, crossed.length])
  names.worn.push(wearing())
  for (const badge of sheetOfNames.querySelectorAll('.badge')) {
    names.icons.push([
      badge.querySelector('use')!.getBoundingClientRect().height,
      Number.parseFloat(getComputedStyle(badge.nextElementSibling!).fontSize) * sheetOfNames.getScreenCTM()!.a,
    ])
  }
}
// the words each icon is written before: an icon is written nowhere else
const wearing = () =>
  [...sheetOfNames.querySelectorAll('.badge')].map((badge) => badge.nextElementSibling!.textContent!)
await still()
read()
for (const [button, presses] of [
  ['in', 12],
  ['out', 20],
] as const) {
  for (let i = 0; i < presses; i++) crowded.querySelector<HTMLElement>(`[data-do=${button}]`)!.click()
  await still()
  read()
}
names.kept = sheetOfNames.querySelector('.node') === block
// drawn again with nothing selected, once a node was, the labels are the ones the zoom left
const zoomed = sheetOfNames.lastElementChild!.outerHTML
named!.select('Ledger')
named!.select()
names.same = zoomed === sheetOfNames.lastElementChild!.outerHTML && sheetOfNames.querySelector('.node') !== block
// close up again, the name that was left out is back, with its icon
for (let i = 0; i < 20; i++) crowded.querySelector<HTMLElement>('[data-do=in]')!.click()
await still()
names.worn.push(wearing())
// the panel of a node that wears an icon has it before its name, used from the drawing beside it
named!.select('Ledger')
const selected = crowded.querySelector('.tritone-title')!
names.panel = [
  selected.querySelector('.tritone-icon use')?.getBoundingClientRect().height ?? 0,
  Number.parseFloat(getComputedStyle(selected).fontSize),
]
// what the drawing and the panel use: the polygon as the <symbol> has it
const { strokeWidth, strokeLinejoin } = getComputedStyle(sheetOfNames.querySelector('symbol polygon')!)
names.lines = [strokeWidth, strokeLinejoin]
const inPage = frame('graph, named, in a page', (host) => mountScene(host, crowd, row), 'width:360px').host
names.page = [getComputedStyle(inPage.querySelector('.lbl')!).fontSize, inPage.querySelectorAll('.lbl').length]

// four blocks the size a model gives them, two by two, each with a name of 30 letters or 31
const long: Graph = { ...crowd, nodes: crowd.nodes.map(({ id, label }) => ({ id, label: `${label} for every store` })) }
const roofed = frame('graph, named on roofs', (host) => {
  const items = long.nodes.map((node, i) => ({
    kind: 'box' as const,
    layer: 0,
    at: [(i % 2) * 2.8 - 2.45, (i >> 1) * 2.3 - 1.9, 0] as [number, number, number],
    size: [2.1, 1.5, 0.42] as [number, number, number],
    node: node.id,
  }))
  mountScene(host, long, { ...blocks, items }, { canvas: true })
}).host
const onRoofs = () => {
  const sheet = roofed.querySelector('svg')!
  const texts = [...sheet.querySelectorAll<SVGTextElement>('.lbl')]
  const wider = texts.filter((text) => {
    // the block a name is cut from says it whole
    const start = text.textContent!.replace('…', '')
    const block = [...sheet.querySelectorAll('.node')].find((node) =>
      node.getAttribute('aria-label')!.startsWith(start),
    )!
    // where each side of its roof crosses the row of the name
    const corners = [...block.querySelector<SVGPolygonElement>('polygon.t')!.points]
    const y = corners.reduce((sum, corner) => sum + corner.y, 0) / corners.length
    const across = corners.flatMap((a, i) => {
      const b = corners[(i + 1) % corners.length]
      return a.y !== b.y && (a.y - y) * (b.y - y) <= 0 ? [a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y)] : []
    })
    // both in the units of the drawing, which the screen shows at one scale
    return text.getComputedTextLength() > Math.max(...across) - Math.min(...across)
  })
  names.roofs.push([
    texts.length,
    wider.length,
    texts.length && Math.min(...texts.map((text) => text.textContent!.length)),
  ])
}
await still()
onRoofs()
for (const button of ['in', 'out']) {
  for (let press = 0; press < 4; press++) {
    roofed.querySelector<HTMLElement>(`[data-do=${button}]`)!.click()
    await still()
    onRoofs()
  }
  roofed.querySelector<HTMLElement>('[data-do=fit]')!.click()
  await still()
}

const expand = [played.host, crowded].map((host): [boolean, number, number] => {
  const sign = host.querySelector<SVGPathElement>('[data-do=fit] path')!
  const { width, height } = sign.getBoundingClientRect()
  return [sign.getAttribute('d') === EXPAND, width, height]
})

// What runs along a route passes under the labels, and a label lets it through. The label of a message keeps off the
// lines of its step, and a note stays over its actor whatever runs behind it: A reads the order from B and gets it back
// along a route that runs under the note of N, a building that stands in front of where it ends
const passing = frame(
  'story, a dot under a label',
  (host) =>
    mountStory(
      host,
      parseStory(`story Meanwhile
a(server)[A]
b(server)[B] at 4,0
n(building)[N] at 4,1
c(server)[C] at 5,0
step Meanwhile
  b -> c: first
  a -> b: read order
  b --> a: order
  note n: kept until it is read
`),
      { canvas: true },
    ),
  'width:900px;height:600px',
).host
const under: Cases['under'] = { order: false, scans: [] }
{
  const stage = passing.querySelector<HTMLElement>('.tts-stage')!
  const drawing = stage.querySelector('svg')!
  const [dots, labels] = ['.pkt', '.lead,.pill'].map((selector) => Array.from(drawing.querySelectorAll(selector)))
  const follows = (one: Element, other: Element) =>
    Boolean(one.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)
  under.order =
    follows(Array.from(drawing.querySelectorAll('[data-actor]')).at(-1)!, dots[0]) && follows(dots.at(-1)!, labels[0])
  drawing.pauseAnimations()
  const patches = Array.from(drawing.querySelectorAll<SVGElement>('.pill:not(.pop)'), (pill) => ({
    text: pill.textContent ?? '',
    patch: pill.querySelector(':scope>rect:not(.drop)')!,
  }))
  /** The step from its first second to its last: what each patch does while the dots run. */
  const scan = async () => {
    const seen = { under: 0, missed: 0, stray: [] as string[], turns: 0 }
    // for each label: the least a dot came from its patch, in pixels, whether it was ever sheer, how often it turned
    const each = patches.map(() => ({ least: Number.POSITIVE_INFINITY, sheer: false, was: false, turns: 0 }))
    for (let t = 0; t <= 3.9; t += 0.05) {
      drawing.setCurrentTime(t)
      await frames()
      // a dot is in a group that the clock shows and hides
      const middles = dots
        .filter((dot) => Number(getComputedStyle(dot.parentElement!).opacity) > 0.5)
        .map((dot) => middle(dot))
      patches.forEach(({ patch }, i) => {
        const { left, right, top, bottom } = patch.getBoundingClientRect()
        const far = Math.min(
          Number.POSITIVE_INFINITY,
          ...middles.map(([x, y]) => Math.max(left - x, x - right, top - y, y - bottom)),
        )
        const solid = Number(getComputedStyle(patch).opacity)
        if (far < 0) {
          seen.under++
          if (solid > 0.36) seen.missed++
        }
        const sheer = solid < 0.99
        if (sheer && !each[i].was) each[i].turns++
        Object.assign(each[i], { least: Math.min(each[i].least, far), sheer: each[i].sheer || sheer, was: sheer })
      })
    }
    seen.stray = patches.filter((_, i) => each[i].sheer && each[i].least > 24).map(({ text }) => text)
    seen.turns = Math.max(...each.map(({ turns }) => turns))
    under.scans.push(seen)
  }
  await scan()
  // the reader zooms in: the labels are smaller beside the drawing, each at another place, and are told again
  for (let i = 0; i < 2; i++) passing.querySelector<HTMLElement>('[data-do=in]')!.click()
  await still()
  await scan()
  drawing.unpauseAnimations()
}

// A pointer that hovers over an actor: a mouse, which the fingers of the cases above are not. Four actors with
// every link in sight, at the step whose message is none of the hovered one's, on the floor and then flat, where the
// hovered one wears an icon drawn in lines
const linked = `story Who talks to whom
you(laptop)[Browser]
api(server)[API] icon square
db(database)[DB]
log(storage)[Log]
step Ask
  you -> api: GET /
  api -> db: SELECT
step Later
  db -> log: line
  log --> db: ok
`
const hover: Cases['hover'] = []
for (const projection of [undefined, flat(tools)]) {
  const host = frame(
    `story, a pointer over an actor, ${projection ? 'flat' : 'floor'}`,
    () => {},
    'width:900px;height:600px',
  ).host
  mountStory(
    host,
    parseStory(linked),
    { canvas: true, links: true, step: 1 },
    new Map([['square', square]]),
    projection,
  )
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const token = (id: string) => stage.querySelector<SVGElement>(`[data-actor=${id}]`)!
  const roam = (to: Element, type: string, pointerType: string, [x, y]: Point = middle(to)) =>
    to.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 5,
        pointerType,
        isPrimary: true,
        clientX: x,
        clientY: y,
        buttons: type === 'pointerover' || type === 'pointerleave' ? 0 : 1,
        bubbles: type !== 'pointerleave',
      }),
    )
  const marked = (): Lit => {
    const drawing = stage.querySelector('svg')!
    const ids = (selector: string) =>
      Array.from(drawing.querySelectorAll<SVGElement>(selector), (part) => part.dataset.actor!).sort()
    return {
      over: ids('.token.over'),
      aside: ids('.token.aside'),
      names: Array.from(drawing.querySelectorAll('.pill.name.over text'), (name) => name.textContent ?? ''),
      routes: drawing.querySelectorAll('.route.over').length,
      any: drawing.classList.contains('hover'),
    }
  }
  const seen: Cases['hover'][number] = { marks: [], drawn: { name: [], rim: '', routes: [], aside: '' }, hollow: null }
  // a finger lands on the actor: it does not hover
  roam(token('api'), 'pointerover', 'touch')
  seen.marks.push(marked())
  // a mouse comes over it. Whoever stands aside fades a moment later: read once nothing on the stage changes any more
  roam(token('api'), 'pointerover', 'mouse')
  seen.marks.push(marked())
  await Promise.all(stage.getAnimations({ subtree: true }).map((fading) => fading.finished))
  const look = (selector: string) => getComputedStyle(stage.querySelector(selector)!)
  const [ink, paper] = ['--t-ink', '--t-paper'].map((token) => {
    const probe = stage.appendChild(document.createElement('i'))
    probe.style.color = `var(${token})`
    const colour = getComputedStyle(probe).color
    probe.remove()
    return colour
  })
  seen.drawn = {
    name: [look('.pill.name.over rect:not(.drop)').fill === ink, look('.pill.name.over text').fill === paper],
    rim: stage.querySelector('.token.over .rim *') ? look('.token.over .rim *').strokeWidth : '',
    routes: [look('.route.over'), look('.route:not(.over,.now)')].map((line) => `${line.opacity} ${line.strokeWidth}`),
    aside: look('.token.aside').opacity,
  }
  // Flat, the middle of its card is beside its icon and holds its name: what is there is still a part of the actor.
  // The browser only says what is under a point of its window: the frame is brought into it for that
  if (projection) {
    host.scrollIntoView({ block: 'center' })
    const [x, y] = middle(token('api'))
    seen.hollow = document.elementFromPoint(x, y)?.closest('[data-actor]') === token('api')
    scrollTo(0, 0)
  }
  // the step is played again: the drawing under the pointer is a new one, and is marked as the one before
  host.dispatchEvent(new KeyboardEvent('keydown', { key: 'r', bubbles: true }))
  seen.marks.push(marked())
  // The mouse takes the actor to the cell at its right, which draws the stage again, and the stage, which holds the
  // pointer meanwhile, is what the browser then says the pointer is over: the actor stays lit until it is let go
  const from = middle(token('api'))
  const to: Point = [
    from[0] + middle(token('log'))[0] - middle(token('db'))[0],
    from[1] + middle(token('log'))[1] - middle(token('db'))[1],
  ]
  roam(token('api'), 'pointerdown', 'mouse', from)
  roam(stage, 'pointermove', 'mouse', to)
  roam(stage, 'pointerover', 'mouse', to)
  seen.marks.push(marked())
  roam(stage, 'pointerup', 'mouse', to)
  await still()
  // and it leaves the stage
  roam(stage, 'pointerleave', 'mouse')
  seen.marks.push(marked())
  // the log, whose answer goes back along the route the line came by: its line is written from the log
  roam(token('log'), 'pointerover', 'mouse')
  seen.marks.push(marked())
  roam(stage, 'pointerleave', 'mouse')
  hover.push(seen)
}

// The labels of a flat map as its drawing has room for them, and through a zoom out: nine actors in three zones, as
// the request through a cluster of the samples, in a scene 600 pixels wide
const atlas = frame('story, flat, a map from far', () => {}, 'width:600px;height:640px').host
mountStory(
  atlas,
  parseStory(`story A request through a cluster
you(user)[Visitor]
zone cluster[Cluster] in sky
  ing(gateway)[Ingress]
  zone shop[Namespace: shop]
    svc(service)[Service]
    web1(server)[Pod 1]
    web2(server)[Pod 2]
    cm(document)[ConfigMap]
  end
  zone data[Namespace: data] in lilac
    dbsvc(service)[DB service]
    sts(database)[StatefulSet]
    pvc(storage)[Volume claim]
  end
end
step In
  you -> ing: GET shop.example.com
  ing -> svc: route /
`),
  { canvas: true },
  undefined,
  flat(tools),
)
atlas.querySelector<HTMLElement>('[data-do=bare]')!.click()
await still()
const tidy: Cases['tidy'] = []
const tidied = () => {
  const stage = atlas.querySelector<HTMLElement>('.tts-stage')!
  const boxes = (selector: string) =>
    Array.from(stage.querySelectorAll(selector), (part) => part.getBoundingClientRect())
  const over = (a: DOMRect, b: DOMRect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
  // the words of each name, which its box keeps room around, and the picture of each card
  const [names, pictures] = [boxes('.pill.name text'), boxes('[data-actor] > g, [data-actor] > use')]
  tidy.push([
    Number(stage.querySelector<SVGElement>('.pill.name')!.style.scale),
    (boxes('.pill.name rect:not(.drop)')[0].height * 12) / 22,
    names.flatMap((name, i) => names.slice(i + 1).filter((other) => over(name, other))).length,
    names.flatMap((name) => pictures.filter((picture) => over(name, picture))).length,
    Number(stage.classList.contains('far')),
    unseen(stage, '.pill.name'),
  ])
}
tidied()
for (const [button, presses] of [
  ['out', 6],
  ['in', 14],
] as const) {
  for (let i = 0; i < presses; i++) atlas.querySelector<HTMLElement>(`[data-do=${button}]`)!.click()
  await still()
  await Promise.all(
    atlas
      .querySelector('.tts-stage')!
      .getAnimations({ subtree: true })
      .map((gliding) => gliding.finished),
  )
  tidied()
}

// The shapes from far, on the floor and then flat: the body of a browser and of a phone and the lid of a laptop are a
// group in `bezel`, a part of the shape, which the stage keeps, though it leaves out every face in that class
const shapes: Cases['shapes'] = []
for (const projection of [undefined, flat(tools)]) {
  const { host } = frame(`story, shapes from far, ${projection ? 'flat' : 'floor'}`, () => {})
  mountStory(
    host,
    parseStory(`story Shapes from far
web(browser)[Browser] at 0,0
app(phone)[Phone] at 3,0
pc(laptop)[Laptop] at 6,0
api(server)[API] at 3,3
step Sign in
  web -> api: login
  app -> api: login
  pc -> api: login`),
    { canvas: true },
    undefined,
    projection,
  )
  for (let i = 0; i < 8; i++) host.querySelector<HTMLElement>('[data-do=out]')!.click()
  await still()
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const details = '.token :is(.mark,.display,.led,.bezel:not(g))'
  shapes.push([
    stage.classList.contains('far'),
    unseen(stage, '.token :is(.t,.l,.r)'),
    unseen(stage, details),
    stage.querySelectorAll(details).length,
  ])
}

// A page lets go of what it mounted, with `destroy` of the handle: a film as it plays, and a graph in space with a
// draw a drag queued, each in an element of the page's own, with a class and a label of its own. Once let go, the
// element is the page's again, and nothing of the player is written in it, or in the markup it had, whatever comes:
// a frame, a pointer, a press, keys, every command of the old handle, a second `destroy`, and the time the timer of
// the button that runs a step waits for. Before the films below, which never let a page be at rest again
const destroyed: Cases['destroyed'] = { gone: [], apart: [], across: [], again: [], kept: [] }
/** The element as its page sees it: its classes, its attributes but its size, and how many children it has. */
const owned = (host: HTMLElement) =>
  [
    host.className,
    ...Array.from(host.attributes, ({ name, value }) =>
      ['class', 'style'].includes(name) ? [] : [`${name}=${value}`],
    ),
    host.childElementCount,
  ]
    .flat()
    .join(' | ')
/** Counts what is written in `nodes` and under them: how many times since it was last asked. */
const touched = (...nodes: Node[]) => {
  let since = 0
  const watcher = new MutationObserver((records) => {
    since += records.length
  })
  for (const node of nodes)
    watcher.observe(node, { subtree: true, childList: true, attributes: true, characterData: true })
  return () => {
    const all = since + watcher.takeRecords().length
    since = 0
    return all
  }
}
/** An element of the page's own, with a class and a label it gave it. */
const ours = (name: string, style?: string) => {
  const made = frame(name, () => {}, style)
  made.host.classList.add('ours')
  made.host.setAttribute('aria-label', 'Ours')
  return made
}
/** What comes at an element once its diagram was let go: frames, a pointer, a press and keys. */
const afterwards = async (host: HTMLElement) => {
  await frames()
  for (const type of ['pointerdown', 'pointermove', 'pointerup']) send(host, type, 1, middle(host))
  host.click()
  for (const key of ['ArrowRight', ' ', '+']) host.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  await frames()
}
{
  // a film, in an element that also asks for Motion with the class of the library's, which is the page's to keep
  const { host, told: heard } = ours('story, a film its page lets go as it plays', 'width:480px;height:300px')
  host.classList.add('tritone-motion')
  host.scrollIntoView({ block: 'center' })
  const reeled = await mount(host, told, { canvas: true, play: true })
  await frames()
  const markup = host.firstElementChild!
  // past the end of the step and its rest: at its next frame the film would go on to the next step
  host.querySelector<SVGSVGElement>('.tts-stage svg')!.setCurrentTime(60)
  if (hasSteps(reeled)) {
    reeled.destroy()
    const tally = touched(host, markup)
    await afterwards(host)
    reeled.show(2)
    reeled.hold(true)
    reeled.hold(false)
    reeled.destroy()
    // the button that runs the step looks at the clock again a second later at most
    await pause(1100)
    await frames()
    destroyed.gone.push([owned(host), tally(), heard.moves, reeled.step, Array.isArray(reeled.view)])
  }
  host.remove()
}
{
  // a node of a graph taken a little way, whose drawing waits for the next frame and whose move is told at its end,
  // and a zoom that waits for its frame too
  const { host, told: heard } = ours('graph, let go with a draw queued')
  const scened = mountScene(host, graph, blocks, { canvas: true })
  const markup = host.firstElementChild!
  const sceneStage = host.querySelector<HTMLElement>('.tritone-stage')!
  const [x, y] = middle(sceneStage.querySelector('[data-id=api]')!)
  send(sceneStage.querySelector('[data-id=api]')!, 'pointerdown', 1, [x, y])
  send(sceneStage, 'pointermove', 1, [x + 40, y])
  host.querySelector<HTMLElement>('[data-do=in]')!.click()
  scened.destroy()
  const tally = touched(host, markup)
  await afterwards(host)
  send(sceneStage, 'pointerup', 1, [x + 40, y])
  scened.select('api')
  scened.destroy()
  await frames()
  destroyed.gone.push([owned(host), tally(), heard.moves, scened.view.camera.yaw])
  host.remove()
}
{
  // two stories side by side: the second answers once the first is let go
  const [one, two] = ['first', 'second'].map((which) => ours(`story, the ${which} of two side by side`).host)
  const firstOfTwo = mountStory(one, story, { canvas: true })
  const secondOfTwo = mountStory(two, story, { canvas: true })
  firstOfTwo.destroy()
  secondOfTwo.show(1)
  destroyed.apart = [owned(one), secondOfTwo.step, two.querySelectorAll('.tts-stage [data-actor]').length]
  one.remove()
  two.remove()
}
{
  // a graph mounted over a story, then a story over a graph: the handle replaced lets nothing go, moves nothing and
  // takes no keyboard, and the one on top answers
  const { host } = ours('a story with a graph mounted over it, then a graph with a story over it')
  const storyBelow = mountStory(host, story, { canvas: true })
  const graphAbove = mountScene(host, graph, blocks, { canvas: true })
  const top = host.querySelector<HTMLElement>('.tritone-stage')!
  top.focus()
  const tally = touched(host)
  storyBelow.destroy()
  storyBelow.show(1)
  storyBelow.hold(true)
  await frames()
  destroyed.across.push([tally(), document.activeElement === top])
  graphAbove.select('api')
  destroyed.across.push([host.querySelector('.tritone-title')?.textContent ?? ''])
  graphAbove.destroy()
  destroyed.across.push([owned(host)])
  const graphUnder = mountScene(host, graph, blocks, { canvas: true })
  const storyOver = mountStory(host, story, { canvas: true })
  const forward = host.querySelector<HTMLElement>('[data-go="1"]')!
  forward.focus()
  // what the story writes at its first frame, its view and the size of its labels, is not counted
  await frames()
  tally()
  graphUnder.destroy()
  graphUnder.select('web')
  await frames()
  destroyed.across.push([tally(), document.activeElement === forward])
  storyOver.show(1)
  destroyed.across.push([storyOver.step])
  storyOver.destroy()
  destroyed.across.push([owned(host)])
  host.remove()
}
{
  // set up and let go three times in one element, then mounted again: a listener of a story let go would answer the
  // press of the eye and the key as well, and put the words back or take the story a step further
  const { host } = ours('a story mounted and let go three times in one element, then mounted again')
  for (let time = 0; time < 3; time++) mountStory(host, story, { canvas: true }).destroy()
  const last = mountStory(host, story, { canvas: true })
  host.querySelector<HTMLElement>('[data-do=bare]')!.click()
  host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  destroyed.again = [host.classList.contains('tritone-bare'), last.step]
  last.destroy()
  destroyed.again.push(owned(host))
  host.remove()
}
{
  // a text that is wrong leaves the story before it with its handle, which still shows a step and lets it go
  const { host } = ours('a story whose next text is wrong, let go by its own handle')
  const owner = await mount(host, told, { canvas: true })
  const refused = await mount(host, 'story Mistake\na -> missing').then(
    () => false,
    () => true,
  )
  if (hasSteps(owner)) {
    owner.show(1)
    destroyed.kept = [refused, owner.step, Boolean(host.querySelector('.tts-stage svg'))]
    owner.destroy()
    destroyed.kept.push(owned(host))
  }
  host.remove()
}

// `<tritone-diagram>` as each framework writes it. An element in the page before its text, as Angular makes one under
// an `@if`, then its text in a later task; a text written over its player, as React and Vue write one; a text written
// in the text node the player took away, as Svelte and Angular do; the same text written back before the player, as
// SvelteKit hydrates a page the element drew first; a blank text written over its player, then filled; a mistake, then
// the text put right. A move in one task, as React
// reorders, and a page swapped with the element kept in it, as Astro's `transition:persist`; the element taken away,
// where it lets its player go and holds its text again, and put back, where it draws on the step it was. Then `run()`,
// which lets go the blocks of a page a router took away the next time it runs. Last, five pages a router showed and
// took away, with the element and a block each: what is left of them once the test collects the garbage
const element: Cases['element'] = {
  waits: [],
  late: [],
  over: [],
  taken: [],
  hydrated: [],
  filled: [],
  wrong: [],
  mended: [],
  moved: [],
  removed: [],
  back: [],
  ran: [],
}
{
  defineElement()
  const signIn = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
step Keep
  app --> you: a session cookie`
  const signUp = signIn.replace('Sign in', 'Sign up')
  const { host } = ours('<tritone-diagram>, as frameworks write it', 'width:480px')
  const at = (of: Element) => [
    of.querySelector<HTMLElement>('[aria-current=step]')?.dataset.step ?? 'none',
    of.querySelector('.tts-title')?.textContent ?? 'none',
    // a text the page wrote that is still in sight beside the player
    [...of.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).length,
  ]
  const next = (of: Element) => of.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  const late = document.createElement('tritone-diagram')
  host.append(late)
  const node = late.appendChild(new Text(''))
  await frames()
  element.waits = [late.childElementCount, late.textContent ?? '']
  node.data = signIn
  await frames()
  element.late = at(late)
  next(late)
  late.textContent = signUp
  await frames()
  element.over = at(late)
  // one key is one step: the player before was let go
  next(late)
  element.over.push(at(late)[0])
  const svelte = document.createElement('tritone-diagram')
  const own = svelte.appendChild(new Text(signIn))
  host.append(svelte)
  await frames()
  next(svelte)
  own.data = signUp
  await frames()
  element.taken = [String(own.isConnected), ...at(svelte)]
  svelte.prepend(new Text(signUp))
  await frames()
  element.hydrated = at(svelte)
  const blank = svelte.appendChild(new Text(''))
  await frames()
  blank.data = signIn
  await frames()
  element.filled = at(svelte)
  svelte.textContent = 'story Broken\na[A]\na -> missing'
  await frames()
  element.wrong = [owned(svelte), svelte.textContent ?? '']
  svelte.textContent = signUp
  await frames()
  element.mended = at(svelte)
  const player = svelte.firstElementChild
  const aside = host.appendChild(document.createElement('div'))
  aside.append(svelte)
  host.append(svelte)
  const swapped = host.appendChild(document.createElement('section'))
  swapped.append(svelte)
  const page = document.createElement('section')
  const spot = page.appendChild(document.createElement('i'))
  swapped.replaceWith(page)
  spot.replaceWith(svelte)
  await frames()
  element.moved = [String(player === svelte.firstElementChild), ...at(svelte)]
  svelte.remove()
  await frames()
  const tally = touched(svelte)
  next(svelte)
  await frames()
  element.removed = [owned(svelte), svelte.textContent === signUp ? 'its text' : 'other', tally()]
  host.append(svelte)
  await frames()
  element.back = at(svelte)
  const block = host.appendChild(Object.assign(document.createElement('pre'), { className: 'tritone' }))
  block.textContent = signIn
  await runAll()
  element.ran.push(block.dataset.processed ?? 'none', block.querySelectorAll('[data-actor]').length)
  block.remove()
  await runAll()
  element.ran.push(
    block.dataset.processed ?? 'none',
    block.className,
    block.textContent === signIn ? 'its text' : 'other',
  )
  host.append(block)
  await runAll()
  element.ran.push(block.querySelectorAll('[data-actor]').length)
  block.remove()
  late.remove()
  svelte.remove()
  await runAll()
  host.remove()
  // what the test asks of, once it collected the garbage: the pages a router took away that are still in memory
  const visited: WeakRef<Element>[] = []
  for (let visit = 0; visit < 5; visit++) {
    const shown = document.body.appendChild(document.createElement('main'))
    shown.appendChild(document.createElement('tritone-diagram')).textContent = signIn
    shown.appendChild(Object.assign(document.createElement('pre'), { className: 'tritone' })).textContent = signIn
    await runAll()
    await frames()
    visited.push(new WeakRef(shown))
    shown.remove()
  }
  await runAll()
  Object.assign(window, { visited: () => visited.filter((ref) => ref.deref()).length })
}

// A page follows its players with `subscribe` and `getSnapshot` of their handles, as a toolbar of its own does: a story
// under keys, its own buttons and commands, and the end of a step that comes with no input; a film held, let go, gone
// on by itself and taken by the reader; two stories side by side; a story mounted over and let go; a graph in space;
// and the map of a graph. Each update is read once the turn of its change is over. Before the films below
const followed: Cases['followed'] = { same: [], story: [], film: [], apart: [], ended: [], scene: [], map: [] }
/** What a page shows of a player of steps, as a line: the step of how many, Back and Next, what it does, what is on. */
const noted = (seen: Snapshot) =>
  [
    `${seen.step}/${seen.steps}`,
    `${seen.hasPrevious ? '<' : '-'}${seen.hasNext ? '>' : '-'}`,
    seen.playback,
    ...(['film', 'motion', 'reducedMotion', 'bare', 'links'] as const).filter((field) => seen[field]),
  ].join(' ')
const press = (host: HTMLElement, key: string) =>
  host.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
{
  const { host } = ours('story, followed by a page as a reader steps through it')
  // the two functions passed on alone, as `useSyncExternalStore` of React takes them
  const { subscribe, getSnapshot, show, destroy } = mountStory(host, story, { canvas: true })
  await frames()
  const first = getSnapshot()
  followed.same = [noted(first), first === getSnapshot(), Object.isFrozen(first)]
  const stop = subscribe(() => followed.story.push(noted(getSnapshot())))
  press(host, 'ArrowRight')
  await frames()
  host.querySelector<HTMLElement>('[data-go="-1"]')!.click()
  await frames()
  // the button that runs the step pauses it, and Space plays it on
  host.querySelector<HTMLElement>('[data-do=play]')!.click()
  await frames()
  press(host, ' ')
  await frames()
  show(1)
  await frames()
  host.querySelector<HTMLElement>('[data-do=bare]')!.click()
  await frames()
  host.querySelector<HTMLElement>('[data-do=links]')!.click()
  await frames()
  // past the end of the step: the button that runs it looks at the clock again a second later at most
  host.querySelector<SVGSVGElement>('.tts-stage svg')!.setCurrentTime(60)
  await pause(1100)
  await frames()
  stop()
  stop()
  press(host, 'ArrowLeft')
  await frames()
  destroy()
  host.remove()
}
{
  const { host } = ours(
    'a film followed by a page: out of sight and back, held, let go, gone on by itself, then taken',
    'width:480px;height:300px',
  )
  host.scrollIntoView({ block: 'center' })
  const reel = await mount(host, told, { canvas: true, play: true })
  await frames()
  if (hasSteps(reel)) {
    reel.subscribe(() => followed.film.push(noted(reel.getSnapshot())))
    // out of the window, where it holds by itself, and back
    for (const into of [false, true]) {
      if (into) host.scrollIntoView({ block: 'center' })
      else scrollTo(0, 0)
      await frames()
      await pause(100)
    }
    reel.hold(true)
    await frames()
    reel.hold(true)
    await frames()
    // held past the end of the step and its rest, then let go: the step has played all it has, at once, and once the
    // camera gets there the film goes on to the next step
    host.querySelector<SVGSVGElement>('.tts-stage svg')!.setCurrentTime(60)
    reel.hold(false)
    for (let i = 0; i < 180 && reel.step === 0; i++) await frames()
    await frames()
    // a press anywhere on the player: the reader takes the film
    host.click()
    await frames()
    reel.destroy()
  }
  host.remove()
}
{
  const [one, two] = ['first', 'second'].map((which) => ours(`story, the ${which} of two side by side, followed`).host)
  const left = mountStory(one, story, { canvas: true })
  const right = mountStory(two, story, { canvas: true })
  left.subscribe(() => followed.apart.push(`left ${left.getSnapshot().step}`))
  right.subscribe(() => followed.apart.push(`right ${right.getSnapshot().step}`))
  right.show(1)
  await frames()
  press(two, 'ArrowLeft')
  await frames()
  left.show(1)
  await frames()
  left.destroy()
  right.destroy()
  one.remove()
  two.remove()
}
{
  // the listener of a handle a later mount replaced is not called again, and neither is one of a handle let go
  const { host } = ours('story, followed, then mounted over and let go')
  const heard: string[] = []
  const before = mountStory(host, story, { canvas: true })
  before.subscribe(() => heard.push('before'))
  before.show(1)
  await frames()
  const after = mountStory(host, story, { canvas: true })
  after.subscribe(() => heard.push('after'))
  after.show(1)
  await frames()
  before.show(0)
  const late = before.subscribe(() => heard.push('late'))
  late()
  after.destroy()
  after.show(0)
  await frames()
  followed.ended = [heard, before.getSnapshot().step, after.getSnapshot().step, typeof late]
  host.remove()
}
{
  // a graph in space says which node or bar is selected: a selection tells its listeners once, and the same again none
  const { host } = ours('a graph in space, followed')
  const scene = mountScene(host, graph, blocks, { canvas: true })
  const first = scene.getSnapshot()
  let calls = 0
  const end = scene.subscribe(() => calls++)
  scene.select('api')
  await frames()
  scene.select('api')
  await frames()
  const now = scene.getSnapshot()
  followed.scene = [
    JSON.stringify(first),
    JSON.stringify(now),
    first === now,
    Object.isFrozen(first),
    calls,
    typeof end,
  ]
  scene.destroy()
  host.remove()
}
{
  const { host } = ours('the map of a graph, followed', 'width:560px;height:640px')
  const map = mountStory(
    host,
    mapOf(graph, new Map()),
    { canvas: true, model: 'flat' },
    new Map(),
    flat(tools),
    sideOf(graph, new Map()),
  )
  await frames()
  followed.map.push(noted(map.getSnapshot()))
  map.subscribe(() => followed.map.push(noted(map.getSnapshot())))
  host.querySelector<HTMLElement>('[data-do=bare]')!.click()
  await frames()
  host.querySelector<HTMLElement>('[data-do=play]')!.click()
  await frames()
  map.destroy()
  host.remove()
}

// Put the clock past the first rest on a visible stage. Even a single explicit step loops, replacing the
// drawing. A story of actors alone keeps the same drawing, and never starts the camera.
const rests: Cases['rests'] = { errors: [], films: [] }
const report = (event: ErrorEvent) => rests.errors.push(event.message)
window.addEventListener('error', report)
for (const model of ['floor', 'flat']) {
  for (const step of ['', '\nstep One']) {
    const host = frame(
      `a film with ${step ? 'one step' : 'no steps'}, ${model}`,
      () => {},
      'width:480px;height:300px',
    ).host
    host.scrollIntoView({ block: 'center' })
    const film = await mount(host, `story Test\na(server)[API]${step}`, { canvas: true, play: true, model })
    await frames()
    const drawing = host.querySelector<SVGSVGElement>('.tts-stage svg')!
    drawing.setCurrentTime(60)
    for (let i = 0; i < 180 && drawing.isConnected; i++) {
      await frames()
      if (!host.classList.contains('tritone-film')) break
    }
    // a story with no step is a player of steps all the same, on its one still drawing
    if (!hasSteps(film)) continue
    rests.films.push([model, film.step, drawing.isConnected, host.classList.contains('tritone-film')])
    film.hold(true)
    host.remove()
  }
}
window.removeEventListener('error', report)

// Zoom in, Zoom out and Show the whole diagram of a page, beside the buttons and the keys of each player drawn as a
// canvas: three twins of each, side by side, which end in the same view, and none of which moves an actor or a node
const framed: Cases['framed'] = { moves: [], kept: [], canvas: [], bare: [], motion: [], told: 0 }
{
  const page = document.body.appendChild(document.createElement('button'))
  page.textContent = 'A button of the page'
  const viewOf = (host: HTMLElement) =>
    host.querySelector('.tts-stage svg, .tritone-stage svg')!.getAttribute('viewBox')
  const stageOf = (host: HTMLElement) => host.querySelector<HTMLElement>('.tts-stage, .tritone-stage')!
  const counted = () => framed.told++
  const players: [string, (host: HTMLElement) => unknown][] = [
    ['story', (host) => mountStory(host, story, { canvas: true })],
    ['story, flat', (host) => mountStory(host, story, { canvas: true, model: 'flat' }, new Map(), flat(tools))],
    [
      'map of a graph',
      (host) =>
        mountStory(
          host,
          mapOf(graph, new Map()),
          { canvas: true, model: 'flat' },
          new Map(),
          flat(tools),
          sideOf(graph, new Map()),
        ),
    ],
    ['graph', (host) => mountScene(host, graph, blocks, { canvas: true })],
  ]
  for (const [name, put] of players) {
    const twins = ['buttons', 'keys', 'commands'].map((by) => {
      const { host } = ours(`${name}, framed by ${by}`, 'width:560px;height:480px')
      host.addEventListener('tritone:move', counted)
      return { host, handle: put(host) }
    })
    const [pressed, keyed, told] = twins
    if (!hasCanvas(told.handle)) throw new Error('canvas.cases.ts: a canvas has no handle of its view')
    const handle = told.handle
    if (hasSelection(handle)) for (const { handle: twin } of twins) (twin as typeof handle).select('api')
    await still()
    // what framing leaves as it was: the drawing and the step of a player of steps or of a map, the angle and the
    // node selected of a graph in space, which a map selects as well
    const kept = () =>
      name === 'graph'
        ? [
            JSON.stringify((handle.view as { camera: unknown }).camera),
            told.host.querySelector('.tritone-title')?.textContent,
          ]
        : [told.host.querySelector('.tts-stage svg'), handle.getSnapshot().step]
    const before = kept()
    page.focus()
    for (const [what, button, key, command] of [
      ['zoom in', 'in', '+', handle.zoomIn],
      ['zoom in', 'in', '+', handle.zoomIn],
      ['zoom out', 'out', '-', handle.zoomOut],
      ['show the whole diagram', 'fit', '0', handle.fit],
    ] as const) {
      pressed.host.querySelector<HTMLElement>(`[data-do=${button}]`)!.click()
      stageOf(keyed.host).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      command()
      await still()
      const views = twins.map(({ host }) => viewOf(host))
      framed.moves.push(
        `${name}, ${what}: ${views.every((view) => view === views[0]) ? 'same' : views.join(' | ')}, ${document.activeElement === page ? 'page' : 'moved'}`,
      )
    }
    framed.kept.push(
      `${name}: ${kept()
        .map((value, i) => (value === before[i] ? 'kept' : 'changed'))
        .join(', ')}`,
    )
    for (const { host, handle: twin } of twins) {
      ;(twin as typeof handle).destroy()
      host.remove()
    }
  }
  // as a canvas, then in a page
  for (const canvas of [true, false]) {
    const [one, two] = ['story', 'graph'].map((name) => ours(`${name}${canvas ? '' : ', in a page'}, asked`).host)
    framed.canvas.push(
      hasCanvas(mountStory(one, story, { canvas })),
      hasCanvas(mountScene(two, graph, blocks, { canvas })),
    )
    one.remove()
    two.remove()
  }
  // a graph in space whose page asked for no controls: no button that frames it, and its stage still takes the keys
  {
    const { host } = ours('graph, framed by its page alone', 'width:560px;height:480px')
    const scene = mountScene(host, graph, blocks, { canvas: true, controls: false })
    host.addEventListener('tritone:move', counted)
    await still()
    const before = viewOf(host)
    if (hasCanvas(scene)) scene.zoomIn()
    await still()
    const commanded = viewOf(host)
    stageOf(host).dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }))
    await still()
    framed.bare = [
      host.querySelectorAll('[data-do=in], [data-do=out], [data-do=fit]').length,
      stageOf(host).tabIndex === 0,
      commanded !== before,
      viewOf(host) !== commanded,
      Boolean(
        host.querySelector('.tritone-side .tritone-panel') && host.querySelector('.tritone-side .tritone-legend'),
      ),
    ]
    scene.destroy()
    host.remove()
  }
  // a story under Motion: the camera lets the view go to the reader's command, and the step plays on
  {
    const { host } = ours('story, Motion, framed by its page', 'width:560px;height:480px')
    const moving = mountStory(host, story, { canvas: true })
    host.addEventListener('tritone:move', counted)
    host.querySelector<HTMLElement>('[data-do=motion]')!.click()
    await frames()
    const [drawing, step] = [host.querySelector('.tts-stage svg'), moving.step]
    if (hasCanvas(moving)) moving.zoomIn()
    await still()
    const zoomed = viewOf(host)
    for (let i = 0; i < 20; i++) await tick()
    framed.motion = [viewOf(host) === zoomed, host.querySelector('.tts-stage svg') === drawing, moving.step === step]
    moving.destroy()
    host.remove()
  }
  page.remove()
}

// A film: the same story, mounted as one by a page that asks for it, after every case that waits for a page at rest,
// which it is not while a film plays. A film plays in the window, and its frame is under it.
let screening: ReturnType<typeof mountStory> | undefined
const movie = frame(
  'story, a film',
  (host) => {
    screening = mountStory(host, tale, { canvas: true, play: true })
  },
  'width:900px;height:600px',
).host
const showing = () => Number(movie.querySelector<HTMLElement>('[aria-current=step]')!.dataset.step)
const stopped = () => String(movie.querySelector('[data-do=play]')!.getAttribute('aria-label') === 'Play')
/** Brings the film into the window, or takes it out, and waits for the window to have told it. */
const bring = async (into: boolean) => {
  if (into) movie.scrollIntoView({ block: 'center' })
  else scrollTo(0, 0)
  await frames()
  await pause(100)
}
const set = () => movie.querySelector<SVGSVGElement>('.tts-stage svg')!
const taking = () => getComputedStyle(movie.querySelector('.tts-stage')!).pointerEvents
/**
 * Sets the clock of the step past its end and its rest, and waits for another step to be on screen, or for a camera
 * that has been at rest on this one for half a second: the step then.
 */
const ended = async () => {
  const from = showing()
  set().setCurrentTime(60)
  for (let same = 0, last = ''; same < 30 && showing() === from; ) {
    await tick()
    const now = set().getAttribute('viewBox')!
    same = now === last ? same + 1 : 0
    last = now
  }
  return showing()
}
await bring(false)
const plays: Cases['plays'] = {
  motion: movie.querySelector('[data-do=motion]')!.getAttribute('aria-pressed'),
  held: [stopped()],
  steps: [],
  scene: [taking()],
  watch: [],
  commands: [],
}
await bring(true)
plays.held.push(stopped())
for (let step = 0; step < 3; step++) plays.steps.push(await ended())
await bring(false)
plays.held.push(stopped())
await bring(true)
plays.held.push(stopped())
// its page holds it, as with a button of its own: it stays held out of the window and in it again, and plays on once
// the page lets it go
screening!.hold(true)
plays.held.push(stopped())
await bring(false)
await bring(true)
plays.held.push(stopped())
screening!.hold(false)
plays.held.push(stopped())
// a press where the scene is, which lands on what is under it, and the story is the reader's: the step stays
;(document.elementFromPoint(...middle(movie.querySelector('.tts-stage')!)) as HTMLElement).click()
plays.steps.push(await ended())
plays.scene.push(taking())

// A film only to watch, with no controls: a press where its scene is and the keyboard take nothing from it
let watcher: ReturnType<typeof mountStory> | undefined
const watched = frame(
  'story, a film only to watch',
  (host) => {
    watcher = mountStory(host, tale, { canvas: true, play: true, controls: false })
  },
  'width:900px;height:600px',
).host
watched.scrollIntoView({ block: 'center' })
await frames()
;(document.elementFromPoint(...middle(watched.querySelector('.tts-stage')!)) as HTMLElement).click()
watched.focus()
await frames()
plays.watch = [
  String(watched.classList.contains('tritone-film')),
  getComputedStyle(watched.querySelector('.tts-stage')!).pointerEvents,
]

// Its page runs it as a transport bar would, from the start of its second step: Pause and Play, twice each, in the
// window, out of it and back; Pause once the step and its rest are over, which holds the film, and Play, which lets it
// go on; Stop out of the window, which stays stopped back in it, twice, then Play, which plays the first step and no
// more; and Play once that step has played all it has, which plays it again
if (!hasSteps(watcher!)) throw new Error('canvas.cases.ts: a film has no handle of steps')
const remote = watcher
const reeled = () => watched.querySelector<SVGSVGElement>('.tts-stage svg')!
/** Waits a few frames for the window and the clock, out of the window or in it. */
const settles = async (into?: boolean) => {
  if (into) watched.scrollIntoView({ block: 'center' })
  else if (into === false) scrollTo(0, 0)
  await frames()
  await pause(100)
}
const commanded = async (what: string, command: () => unknown) => {
  const drawing = reeled()
  await command()
  const from = reeled().getCurrentTime()
  await settles()
  const { step, playback, film: rolling } = remote.getSnapshot()
  plays.commands.push(
    [
      `${what}:`,
      step,
      playback,
      rolling ? 'film' : 'no film',
      // the start of a step, and the time the page set, by their number
      reeled().getCurrentTime() > from ? 'runs' : `held${from === 0 || from === 60 ? ` at ${from}` : ''}`,
      watched.querySelector('[data-do=play]')!.getAttribute('aria-label'),
      reeled() === drawing ? 'kept' : 'drawn',
    ].join(' '),
  )
}
remote.show(1)
await commanded('pause', () => remote.pause())
await commanded('pause', () => remote.pause())
await commanded('out of the window and back', async () => {
  await settles(false)
  await settles(true)
})
await commanded('play', () => remote.play())
await commanded('play', () => remote.play())
await commanded('pause past its rest', () => {
  reeled().setCurrentTime(60)
  remote.pause()
})
await commanded('play, and the film goes on', async () => {
  remote.play()
  for (let i = 0; i < 180 && remote.step === 1; i++) await tick()
})
await commanded('out of the window', () => settles(false))
await commanded('stop', () => remote.stop())
await commanded('back in the window', () => settles(true))
await commanded('stop', () => remote.stop())
await commanded('play', () => remote.play())
await commanded('past its end and its rest', async () => {
  reeled().setCurrentTime(60)
  for (let i = 0; i < 90 && remote.getSnapshot().playback !== 'ended'; i++) await tick()
})
await commanded('play', () => remote.play())
remote.destroy()

// The reader asks for less motion and lets things move again, as in the settings of their system, while a film only
// to watch is in the window. With no control to start it again, it plays on by itself from the step it stopped on,
// held while its page holds it or nobody sees it. One mounted while the reader asked for less motion stays still.
const resumes: Cases['resumes'] = { states: [], steps: [] }
/** A film only to watch, in the window, for a reader whose system asks for less motion or not, and that setting. */
const onlyWatched = (name: string, reduce: boolean) => {
  const preference = Object.assign(new EventTarget(), { matches: reduce })
  window.matchMedia = () => preference as unknown as MediaQueryList
  let handle!: ReturnType<typeof mountStory>
  const host = frame(
    name,
    (element) => {
      handle = mountStory(element, tale, { canvas: true, play: true, controls: false, step: 1 })
    },
    'width:640px;height:420px',
  ).host
  window.matchMedia = media
  host.scrollIntoView({ block: 'center' })
  const setting = (fewer: boolean) => {
    preference.matches = fewer
    preference.dispatchEvent(new Event('change'))
  }
  return { host, handle, setting }
}
/** Whether it is a film, whether its drawing moves, and whether it is held. */
const filming = (host: HTMLElement) =>
  resumes.states.push([
    host.classList.contains('tritone-film'),
    Boolean(host.querySelector('animateMotion')),
    host.querySelector('.tts-stage')!.classList.contains('paused'),
  ])
const resumed = onlyWatched('story, a film only to watch, as the reader asks for less motion and back', false)
await frames()
filming(resumed.host)
resumed.setting(true)
filming(resumed.host)
resumed.setting(false)
filming(resumed.host)
resumes.steps.push(resumed.handle.step)
// it goes on: past the end of the step and its rest, the next one is on screen
const going = resumed.host.querySelector<SVGSVGElement>('.tts-stage svg')!
going.setCurrentTime(60)
for (let i = 0; i < 180 && going.isConnected; i++) await frames()
resumes.steps.push(resumed.handle.step)
// held by its page, it stays held when motion is allowed again, until the page lets it go
resumed.handle.hold(true)
filming(resumed.host)
resumed.setting(true)
filming(resumed.host)
resumed.setting(false)
filming(resumed.host)
resumed.handle.hold(false)
filming(resumed.host)
// out of the window it is held, and it stays held when motion is allowed there, until it is back in the window
scrollTo(0, 0)
await frames()
await pause(100)
filming(resumed.host)
resumed.setting(true)
filming(resumed.host)
resumed.setting(false)
filming(resumed.host)
resumed.host.scrollIntoView({ block: 'center' })
await frames()
await pause(100)
filming(resumed.host)
resumed.handle.hold(true)
resumed.host.remove()
// stopped by its page, it is no film: less motion draws its first step still, and motion allowed again leaves it so,
// for a command of its page
const halted = onlyWatched(
  'story, a film only to watch, stopped by its page, as the reader asks for less motion',
  false,
)
if (!hasSteps(halted.handle)) throw new Error('canvas.cases.ts: a film has no handle of steps')
await frames()
halted.handle.stop()
filming(halted.host)
halted.setting(true)
filming(halted.host)
halted.setting(false)
filming(halted.host)
resumes.steps.push(halted.handle.step)
halted.host.remove()
// mounted for less motion, it was never a film: it stays still, as its page showed it, with nothing to pause it
const stilled = onlyWatched('story, a film only to watch, mounted for a reader who asked for less motion', true)
filming(stilled.host)
stilled.setting(false)
filming(stilled.host)
stilled.host.remove()

// The reader's choices set by a page: Motion turned off in a film ends it on the step on screen, less motion leaves a
// page nothing to turn on, a trail gets its cards back, and the words put away give the player the keyboard they had
const chose: Cases['chose'] = { films: [], away: [], reduced: [], trail: [], focus: [] }
{
  // a trail of five stations, the team at the third, and a story of two flows
  const ROAD = `trail A launch
start A free beta
milestone billing[Billing]
  - Checkout and invoices
milestone beta[Private beta]
  - 50 teams on the paid plan
  now
milestone launch[Launch]
  - Open to everyone
goal 1,000 paying teams
`
  const kept = parseStory(`story Two flows to choose from
customer(user)[Customer]
web(laptop)[Web shop]
bank(bank)[Bank]

flow An order is placed
step She pays
  customer -> web: pay
step The bank answers
  web -> bank: charge

flow An order is refunded
step She asks
  customer -> web: refund
`)
  const said = (handle: unknown) => {
    if (!hasChoices(handle) || !hasSteps(handle)) throw new Error('canvas.cases.ts: a story has no handle of choices')
    const { film, motion, canSetMotion, playback, step } = handle.getSnapshot()
    return `${film ? 'film' : 'no film'}, ${motion ? 'Motion' : 'no Motion'} ${canSetMotion ? 'offered' : 'not offered'}, ${playback} at ${step}`
  }
  for (const controls of [false, true]) {
    let handle!: ReturnType<typeof mountStory>
    const { host } = frame(
      `story, a film${controls ? '' : ' only to watch'}, Motion turned off by its page`,
      (element) => {
        handle = mountStory(element, tale, { canvas: true, play: true, controls, step: 1 })
      },
      'width:640px;height:420px',
    )
    if (!hasChoices(handle)) throw new Error('canvas.cases.ts: a film has no handle of choices')
    host.scrollIntoView({ block: 'center' })
    await frames()
    await pause(400)
    const before = said(handle)
    handle.setMotion(false)
    await frames()
    const stage = host.querySelector<HTMLElement>('.tts-stage')!
    const after = said(handle)
    const taking = getComputedStyle(stage).pointerEvents
    const lit = host.querySelectorAll('.tts-stage .lit').length
    // the view glides to the whole drawing: shown whole again, it is where it went
    await pause(800)
    const view = stage.querySelector('svg')!.getAttribute('viewBox')
    handle.fit()
    await pause(800)
    const whole = stage.querySelector('svg')!.getAttribute('viewBox') === view
    // past the end of the step and its rest, no next step comes
    stage.querySelector<SVGSVGElement>('svg')!.setCurrentTime(60)
    for (let i = 0; i < 30; i++) await tick()
    const { step, film } = handle.getSnapshot()
    // and the same value again changes nothing the page follows
    const snapshot = handle.getSnapshot()
    handle.setMotion(false)
    chose.films.push(
      `${controls ? 'controls' : 'only to watch'}: ${before} · ${after} · ${taking} · ${lit} lit · ${whole ? 'whole' : 'zoomed'} · ${film ? 'film' : 'no film'} at ${step} · ${handle.getSnapshot() === snapshot ? 'same' : 'changed'}`,
    )
    handle.destroy()
    host.remove()
  }
  // out of the window a film only to watch holds; turned off there it plays on, but where its page holds it, and less
  // motion then motion again bring no film back
  for (const held of [false, true]) {
    const away = onlyWatched(`story, a film only to watch${held ? ', held by its page' : ''}, out of the window`, false)
    if (!hasChoices(away.handle) || !hasSteps(away.handle)) throw new Error('canvas.cases.ts: no handle of choices')
    await frames()
    if (held) away.handle.hold(true)
    scrollTo(0, 0)
    await frames()
    await pause(100)
    const before = said(away.handle)
    away.handle.setMotion(false)
    await frames()
    const after = said(away.handle)
    away.setting(true)
    away.setting(false)
    await frames()
    chose.away.push(`${held ? 'held' : 'let play'}: ${before} · ${after} · ${said(away.handle)}`)
    away.handle.destroy()
    away.host.remove()
  }
  // mounted for less motion: a page has no Motion to turn on, until motion is allowed again
  const reduced = onlyWatched('story, a film only to watch, mounted for less motion, Motion set by its page', true)
  if (!hasChoices(reduced.handle)) throw new Error('canvas.cases.ts: a story has no handle of choices')
  reduced.handle.setMotion(true)
  chose.reduced.push(said(reduced.handle))
  reduced.setting(false)
  chose.reduced.push(said(reduced.handle))
  reduced.handle.setMotion(true)
  chose.reduced.push(said(reduced.handle))
  reduced.setting(true)
  chose.reduced.push(said(reduced.handle))
  reduced.handle.destroy()
  reduced.host.remove()
  // a trail on its floor and as a chart: Motion leaves out the cards ahead of its walk, and gives them all back once
  // off, to a trail its page holds too, which stays held
  for (const model of [undefined, 'flat']) {
    const { host } = frame(
      `trail${model ? ', as a chart' : ''}, Motion set by its page`,
      () => {},
      'width:640px;height:420px',
    )
    const trail = await mount(host, ROAD, { canvas: true, model })
    if (!hasChoices(trail) || !hasSteps(trail)) throw new Error('canvas.cases.ts: a trail has no handle of choices')
    const cards = () => host.querySelectorAll('.tts-stage .callout').length
    const all = cards()
    trail.setMotion(true)
    await frames()
    const slide = cards()
    trail.setMotion(false)
    await frames()
    const whole = cards()
    trail.setMotion(true)
    trail.pause()
    trail.setMotion(false)
    await frames()
    const held =
      trail.getSnapshot().playback === 'paused' &&
      host.querySelector<SVGSVGElement>('.tts-stage svg')!.animationsPaused()
    chose.trail.push([all, slide, whole, cards(), Number(held)])
    trail.destroy()
    host.remove()
  }
  // the words put away take the keyboard they had to the player, and close the list of the flows; the keyboard on a
  // button of the page stays there, a value that is no boolean changes nothing, and Escape brings the words back
  {
    let handle!: ReturnType<typeof mountStory>
    const { host } = frame(
      'story with flows, the scene alone set by its page',
      (element) => {
        handle = mountStory(element, kept, { canvas: true })
      },
      'width:640px;height:480px',
    )
    if (!hasChoices(handle)) throw new Error('canvas.cases.ts: a story has no handle of choices')
    const page = document.body.appendChild(document.createElement('button'))
    page.textContent = 'Words'
    const name = host.getAttribute('aria-label')
    const list = host.querySelector<HTMLElement>('.tts-flows')!
    const where = () => {
      const active = document.activeElement
      const at = active === host ? 'player' : active === page ? 'page' : (active?.textContent ?? 'none')
      return `${at}, ${list.matches(':popover-open') ? 'open' : 'closed'}, ${handle.getSnapshot().bare ? 'bare' : 'words'}, ${host.getAttribute('aria-label') === name ? 'named' : 'renamed'}`
    }
    host.querySelector<HTMLElement>('.tts-flow')!.click()
    list.querySelector<HTMLElement>('button')!.focus()
    chose.focus.push(where())
    handle.setBare(true)
    chose.focus.push(where())
    handle.setBare(false)
    page.focus()
    handle.setBare(true)
    chose.focus.push(where())
    handle.setBare('no' as unknown as boolean)
    chose.focus.push(where())
    host.focus()
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    chose.focus.push(where())
    handle.destroy()
    host.remove()
    page.remove()
  }
}

// A page selects the nodes of a graph with buttons of its own: a node by its id, a string, and a bar by its place, a
// number, first among the items of the scene, as `0` is
const zero: Graph = {
  type: 'flowchart',
  nodes: [
    { id: '0', label: 'Zero' },
    { id: 'api', label: 'API' },
  ],
  groups: [],
  edges: [{ from: '0', to: 'api', label: 'calls' }],
}
const counted: Scene = {
  ...blocks,
  items: [
    { kind: 'bar', layer: 0, at: [0, 1.5, 0.3], size: [0.5, 0.5, 0.6], group: '', edges: [0], label: 'Calls' },
    { kind: 'slab', layer: 0, at: [0, 0, 0], size: [6, 4, 0.2], group: '' },
    { kind: 'box', layer: 0, at: [-1.5, 0, 0.6], size: [1, 1, 1], node: '0' },
    { kind: 'box', layer: 0, at: [1.5, 0, 0.6], size: [1, 1, 1], node: 'api' },
    { kind: 'link', layer: 0, path: blocks.items.find((item) => item.kind === 'link')!.path, edge: 0 },
  ] as Scene['items'],
}
const selection: Cases['selection'] = { space: [], map: [], kept: [] }
for (const view of ['space', 'map'] as const) {
  const host = frame(`a graph whose page selects its nodes, ${view}`, () => {}).host
  const page = document.body.appendChild(document.createElement('button'))
  page.textContent = 'Select'
  const handle =
    view === 'space'
      ? mountScene(host, zero, counted, { canvas: true })
      : mountStory(
          host,
          mapOf(zero, new Map()),
          { canvas: true, model: 'flat' },
          new Map(),
          flat(tools),
          sideOf(zero, new Map(), true),
        )
  let moves = 0
  host.addEventListener('tritone:move', () => moves++)
  let heard = 0
  if (!hasSelection(handle)) throw new Error(`no selection in ${view}`)
  handle.subscribe(() => heard++)
  page.focus()
  const said = () =>
    [
      JSON.stringify(handle.getSnapshot().selected),
      Array.from(
        host.querySelectorAll<SVGElement>('[aria-pressed=true]'),
        ({ dataset }) => dataset.id ?? dataset.actor ?? `bar ${dataset.bar}`,
      ).join() || 'none',
      host
        .querySelector(':is(.tritone-panel, .tts-side) :is(.tritone-title, .tritone-hint)')!
        .textContent!.split('.')[0],
      document.activeElement === page ? 'page' : 'moved',
      heard,
      moves,
    ].join(' · ')
  const side = () => host.querySelector(':is(.tritone-panel, .tts-side) p')
  const box = () => JSON.stringify(handle.view)
  const done = () => new Promise((resolve) => setTimeout(resolve))
  selection[view].push(said())
  for (const [i, id] of ['0', '0', 0, 'nope', undefined, null].entries()) {
    const [before, seen] = [side(), box()]
    handle.select(id)
    await done()
    selection[view].push(said())
    // the node already selected, selected again
    if (i === 1) selection.kept.push(side() === before, box() === seen)
  }
  handle.destroy()
  host.remove()
  page.remove()
}

// An actor a reader drags is under the pointer at every move, and the drawing is the one of the cell it would be let go
// on: each time that cell changes the routes that were there go as the new ones come, and let go it glides into its cell
const carried = {} as Cases['carried']
for (const model of ['floor', 'flat'] as const) {
  const { host, told } = ours(`story, an actor carried, ${model}`, 'width:560px;height:480px')
  await mount(
    host,
    'story Carried\nweb(laptop)[Browser] at 1,0\napi(server)[Orders] at 3,0\ndb(database)[Orders DB] at 3,2\nstep Send\n  web -> api: POST /orders\n  api -> db: INSERT',
    { canvas: true, model },
  )
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const tokens = () => Array.from(stage.querySelectorAll<SVGElement>('[data-actor]'))
  const actor = () => tokens().find((token) => token.dataset.actor === 'api')!
  // a name is written in the order of the shapes
  const name = () => stage.querySelectorAll('.pill.name')[tokens().indexOf(actor())]
  await frames()
  const [from, named] = [middle(actor()), middle(name())]
  const first = stage.querySelector('svg')
  const routes = Array.from(stage.querySelectorAll('.route'))
  const still = () => routes.filter((route) => route.isConnected).length
  send(actor(), 'pointerdown', 1, from)
  const near: Point = [from[0] + 14, from[1] + 9]
  send(stage, 'pointermove', 1, near)
  const under = [far(middle(actor()), near)]
  const drawn = [stage.querySelector('svg') !== first]
  const went = middle(name())
  // to a cell nobody stands on: on a map the one between the two, in the row its drawing keeps thin
  const below = middle(tokens().find((token) => token.dataset.actor === 'db')!)
  const to: Point = model === 'flat' ? [from[0] + 6, (from[1] + below[1]) / 2] : [from[0] + 6, from[1] + 150]
  send(stage, 'pointermove', 1, to)
  await frames()
  under.push(far(middle(actor()), to))
  drawn.push(stage.querySelector('svg') !== first)
  const [shape, label] = [middle(actor()), middle(name())]
  const beside = far([label[0] - shape[0], label[1] - shape[1]], [named[0] - from[0], named[1] - from[1]])
  const gone = [still()]
  const moved = stage.querySelector('svg')!.classList.contains('moved')
  await pause(400)
  gone.push(still())
  const count = [told.moves]
  send(stage, 'pointerup', 1, to)
  count.push(told.moves)
  const lands = [actor().getAnimations().length > 0]
  await pause(400)
  lands.push(!actor().getAnimations().length && !actor().style.translate && far(middle(actor()), to) < 150)
  const kept: number[] = []
  for (const quick of [false, true]) {
    const { host } = ours(`story, an actor let go${quick ? ' at once' : ''}, ${model}`, 'width:880px;height:520px')
    await mount(
      host,
      'story Move\na[A] at 0,0\nundefined[Browser] at 2,0\nc[Cart] at 4,0\na -> undefined\nundefined -> c',
      { canvas: true, model },
    )
    const stage = host.querySelector<HTMLElement>('.tts-stage')!
    const shape = (id: string) => stage.querySelector<SVGElement>(`[data-actor="${id}"]`)!
    // a name is written in the order of the shapes
    const beside = (id: string): Point => {
      const index = Array.from(stage.querySelectorAll('[data-actor]')).indexOf(shape(id))
      const [at, name] = [middle(shape(id)), middle(stage.querySelectorAll('.pill.name:not(.out)')[index])]
      return [name[0] - at[0], name[1] - at[1]]
    }
    await frames()
    const watched = quick ? 'c' : 'undefined'
    const [first, from] = [beside(watched), middle(shape('undefined'))]
    const to: Point = [(middle(shape('a'))[0] + from[0]) / 2 + 18, from[1]]
    send(shape('undefined'), 'pointerdown', 1, from)
    send(stage, 'pointermove', 1, to)
    await (quick ? frames() : pause(550))
    send(stage, 'pointerup', 1, to)
    let most = far(beside(watched), first)
    for (let frame = 0; frame < 4; frame++) {
      await frames()
      most = Math.max(most, far(beside(watched), first))
    }
    kept.push(most)
  }
  carried[model] = {
    kept,
    under,
    drawn,
    name: far([went[0] - named[0], went[1] - named[1]], [14, 9]),
    beside,
    gone,
    moved,
    told: count,
    lands,
  }
}

// A finger that lands on an actor and that the browser takes to scroll its page, once it has gone past the edge of the
// actor's cell: the story was drawn with the actor where it would be let go, and is drawn as it was. A step its reader
// paused is still paused, at the second it had reached, and no move is told: over a page that keeps its scroll, on a view
// that reader zoomed, floor and flat, and with no such option on a drawing that is whole. Under Motion, as in `lent`,
// the step is at its second too, and the camera still has the view.
const unmoved = {} as Cases['unmoved']
for (const name of ['floor', 'flat', 'whole', 'motion'] as const) {
  const { host, told } = ours(
    `story, a finger on an actor that the browser takes, ${name}`,
    name === 'motion' ? undefined : 'width:560px;height:480px',
  )
  const player = await mount(
    host,
    name === 'motion'
      ? HERO
      : 'story Taken\nweb(laptop)[Browser] at 1,0\napi(server)[Orders] at 3,0\ndb(database)[Orders DB] at 3,2\nstep Send\n  web -> api: POST /orders\n  api -> db: INSERT',
    name === 'whole'
      ? { canvas: true }
      : name === 'motion'
        ? { canvas: true, scroll: 'page', step: 1 }
        : { canvas: true, scroll: 'page', model: name },
  )
  if (!hasSteps(player) || !hasCanvas(player) || !hasChoices(player))
    throw new Error('canvas.cases.ts: a story in a canvas gave no handle of one')
  const stage = host.querySelector<HTMLElement>('.tts-stage')!
  const drawing = () => stage.querySelector('svg')!
  const actor = () => stage.querySelector<SVGElement>('[data-actor="api"]')!
  let later = 0
  if (name === 'motion') {
    player.setMotion(true)
    const pairs = drawStory(parseStory(HERO), { step: 1, filmed: true }).play
    drawing().pauseAnimations()
    drawing().setCurrentTime(pairs.wait + pairs.hop / 2)
    later = pairs.wait + pairs.hop * 1.5
  } else {
    if (name !== 'whole') player.zoomIn()
    drawing().setCurrentTime(0.6)
    player.pause()
  }
  await held(drawing)
  const before = [player.getSnapshot().playback, drawing().getCurrentTime(), JSON.stringify(player.view)] as const
  const from = middle(actor())
  const first = drawing()
  send(actor(), 'pointerdown', 1, from)
  // farther at each move, until the story is drawn with the actor in another cell
  let to = from
  for (let out = 30; out <= 300 && drawing() === first; out += 30) {
    to = [from[0] + 6, from[1] + out]
    send(stage, 'pointermove', 1, to)
  }
  const drawn = drawing() !== first
  send(stage, 'pointercancel', 1, to)
  // under Motion the clock of the drawing is held again, as it was: the player itself was not paused
  if (name === 'motion') drawing().pauseAnimations()
  // an actor that glides back to its cell has the time to
  await pause(400)
  await held(drawing)
  const seen = {
    drawn,
    playback: [before[0], player.getSnapshot().playback],
    time: [before[1], drawing().getCurrentTime()],
    same: JSON.stringify(player.view) === before[2],
    back: far(middle(actor()), from),
    told: told.moves,
    went: 0,
  }
  if (name === 'motion') {
    const stood = place(stage)
    drawing().setCurrentTime(later)
    await held(drawing)
    seen.went = far(place(stage), stood)
  }
  unmoved[name] = seen
}

// Between two steps a pause holds everything, the plate that grows on a clock of its own too, and the message that
// stood on the end of its line goes with no tip under it
const between: Cases['between'] = { plate: [], tip: [], unseen: [], lands: [] }
{
  const { host } = ours('story, paused between two steps', 'width:560px;height:420px')
  const shop = await mount(
    host,
    'story Shop\na[A] at 0,0\nzone db[Stock] in coral\nb[B] at 2,0\nc[C] at 2,2\nend\nstep First\na -> b: Buy\nstep Next\nb -> c: Save',
    { canvas: true },
  )
  if (!hasSteps(shop)) throw new Error('canvas.cases.ts: a story has no handle of steps')
  await frames()
  // the first step at its end: its message has landed, and stands on the end of its line
  host.querySelector<SVGSVGElement>('.tts-stage svg')!.setCurrentTime(60)
  await frames()
  shop.next()
  shop.pause()
  const grows = () => getComputedStyle(host.querySelector('.plate[data-zone=db]')!).transform
  const found = grows()
  between.plate.push(found !== 'none')
  // the thin lines that end where the dot that leaves stands, as the drawing has them
  const drawing = host.querySelector<SVGSVGElement>('.tts-stage svg')!
  const leaves = drawing.querySelectorAll<SVGGraphicsElement>('.pkt.out')
  const stands = drawing
    .getScreenCTM()!
    .inverse()
    .multiply(leaves[0]?.getScreenCTM() ?? undefined)
  const under = Array.from(drawing.querySelectorAll<SVGPathElement>('path.route:not(.now,.out)')).filter((line) => {
    const end = line.getPointAtLength(line.getTotalLength())
    return Math.hypot(end.x - stands.e, end.y - stands.f) < 2
  })
  const tipped = () => under.length > 0 && under.every((line) => getComputedStyle(line).markerEnd !== 'none')
  between.tip.push(leaves.length, tipped())
  await pause(450)
  between.plate.push(grows() === found)
  shop.play()
  // the dot waits 0.35 seconds and goes in 0.25
  await pause(750)
  between.plate.push(grows() === 'none')
  between.tip.push(drawing.querySelectorAll('.pkt.out').length, tipped())
  shop.destroy()
  // a film only to watch, out of the window, where it holds by itself: its page asks for the next step
  host.scrollIntoView({ block: 'center' })
  const film = await mount(
    host,
    'story Shop\na[A] at 0,0\nzone db[Stock] in coral\nb[B] at 2,0\nc[C] at 2,2\nend\nstep First\na -> b: Buy\nstep Next\nb -> c: Save',
    { canvas: true, play: true, controls: false },
  )
  if (!hasSteps(film)) throw new Error('canvas.cases.ts: a film has no handle of steps')
  await frames()
  scrollTo(0, 0)
  // the browser says so at a frame of its own choosing: the film holds once it is told
  for (let frame = 0; frame < 60 && film.getSnapshot().playback !== 'paused'; frame++) await frames()
  film.next()
  const held = grows()
  await pause(450)
  between.unseen.push(film.getSnapshot().playback === 'paused' && held !== 'none', grows() === held)
  film.destroy()
  for (const model of ['floor', 'flat'] as const) {
    const row = await mount(
      host,
      'story Shop\na[A] at 0,0\nb[B] at 1,0\nc[C] at 2,0\nstep One\na -> b: Upload\nstep Two\nb -> c: Save',
      { canvas: true, model },
    )
    if (!hasSteps(row)) throw new Error('canvas.cases.ts: a story has no handle of steps')
    await frames()
    // 1.12 of the 1.3 seconds its message takes to land: the dot is nearly there, and slows down
    row.pause()
    host.querySelector<SVGSVGElement>('.tts-stage svg')!.setCurrentTime(1.12)
    await frames()
    row.next()
    row.pause()
    await frames()
    const next = host.querySelector<SVGSVGElement>('.tts-stage svg')!
    const dot = next.querySelector<SVGGraphicsElement>('.pkt.out')
    const line = next.querySelector<SVGPathElement>('path.route:not(.now,.out)')!
    const at = next
      .getScreenCTM()!
      .inverse()
      .multiply(dot?.getScreenCTM() ?? undefined)
    const end = line.getPointAtLength(line.getTotalLength())
    const short = Math.hypot(at.e - end.x, at.f - end.y)
    between.lands.push(Boolean(dot) && short > 1 && short < 5.5, getComputedStyle(line).markerEnd === 'none')
    row.destroy()
  }
}

// A page that draws controls of its own puts back the actors a reader dragged, as the button it hid does, beside a twin
// put back by that button. Its holder writes each move into the text and mounts it again, on the step the reader had
const putBack = {} as Cases['putBack']
{
  const original = [
    'story Restore an order',
    'web(laptop)[Browser] at 1,0',
    'api(server)[Orders]',
    'step Send',
    '  web -> api: POST /orders',
    'step Answer',
    '  api --> web: 201',
  ].join('\n')
  const page = document.body.appendChild(document.createElement('button'))
  page.textContent = 'Reset'
  for (const by of ['page', 'button'] as const) {
    const options = { canvas: true, model: 'floor', ...(by === 'page' && { controls: false }) }
    const { host } = ours(`story, put back by its ${by}`, 'width:560px;height:480px')
    const told: string[] = []
    host.addEventListener('tritone:move', (event) => told.push(JSON.stringify((event as CustomEvent<Moved>).detail)))
    let text = original
    let handle: unknown = await mount(host, text, options)
    if (!hasPositions(handle) || !hasSteps(handle)) throw new Error('canvas.cases.ts: a canvas puts no actor back')
    handle.show(1)
    page.focus()
    const said: string[] = []
    const say = (what: string) => {
      const focus = document.activeElement === page ? 'page' : document.activeElement === host ? 'player' : 'elsewhere'
      const can = hasPositions(handle) && handle.getSnapshot().canResetPositions
      said.push(`${what}: ${can}, ${told.length} told, step ${hasSteps(handle) ? handle.step : 'none'}, ${focus}`)
    }
    // one actor taken a number of cells along each way, and let go, or the gesture taken from it
    const drag = (id: string, cols: number, rows: number, end = 'pointerup') => {
      const stage = host.querySelector('.tts-stage')!
      const actor = stage.querySelector(`[data-actor=${id}]`)!
      const from = middle(actor)
      const [dx, dy] = iso(tools.CELL * cols, tools.CELL * rows)
      const to: Point = [from[0] + dx * size(stage), from[1] + dy * size(stage)]
      send(actor, 'pointerdown', 1, from)
      send(stage, 'pointermove', 1, to)
      send(stage, end, 1, to)
    }
    const held = async (changed = (text: string) => text) => {
      text = changed(arrange(text, JSON.parse(told.at(-1)!)))
      const step = hasSteps(handle) ? handle.step : 0
      handle = (await mount(host, text, { ...options, step })) ?? handle
    }
    const button = () => host.querySelector<HTMLElement>('[data-do=reset]')!
    const putThemBack = () => {
      if (by === 'button') {
        // a reader's press: the keyboard on the button, which goes
        if (!button().hidden) button().focus()
        button().click()
      } else if (hasPositions(handle)) handle.resetPositions()
    }
    say('mounted')
    drag('web', 1, 0, 'pointercancel')
    say('a drag taken from the reader')
    putThemBack()
    say('put back with none moved')
    drag('web', 1, 0)
    await held()
    say('dragged, written and mounted again')
    const replaced = handle
    drag('api', 0, 1)
    await held()
    say('dragged again, written and mounted again')
    if (hasPositions(replaced)) replaced.resetPositions()
    say('put back by the handle a mount replaced')
    putThemBack()
    say('put back')
    await held()
    say('written and mounted again')
    const same = text === original
    const view = host.querySelector('.tts-stage svg')!.getAttribute('viewBox')!
    putThemBack()
    say('put back with every actor home')
    drag('web', 1, 0)
    await held((text) => text.replace('Restore an order', 'Restore a refund'))
    say('dragged, then written another way')
    if (hasPositions(handle)) {
      handle.resetPositions()
      say('put back in the other text')
      handle.destroy()
      handle.resetPositions()
    }
    say('put back once let go')
    putBack[by] = { said, told, same, view }
    host.remove()
  }
  page.remove()
}

// A film of the flat view: the map plays on from step to step as the floor does, on the same clock
const flatMovie = frame('story, a film, flat', () => {}, 'width:900px;height:600px').host
await stories.mount(flatMovie, told, { canvas: true, play: true, model: 'flat' })
flatMovie.scrollIntoView({ block: 'center' })
await frames()
await pause(100)
const flatShowing = () => Number(flatMovie.querySelector<HTMLElement>('[aria-current=step]')!.dataset.step)
// the tile that takes the pointer for a card: of the film, which leaves the page its scroll, and of the map above
flatly.tile = [flatMovie, map].map((host) => getComputedStyle(host.querySelector('[data-actor] > rect')!).pointerEvents)
for (let step = 0; step < 3; step++) {
  const from = flatShowing()
  const reel = flatMovie.querySelector<SVGSVGElement>('.tts-stage svg')!
  reel.setCurrentTime(60)
  for (let same = 0, last = ''; same < 30 && flatShowing() === from; ) {
    await tick()
    const now = reel.getAttribute('viewBox')!
    same = now === last ? same + 1 : 0
    last = now
  }
  flatly.plays.push(flatShowing())
}

// The row of a story of 35 steps, more than it has room for: left on the page for the test, which presses real keys
// and a real mouse on it once it has read these cases. Made-up keys move no keyboard and press no button
const many = Array.from({ length: 35 }, (_, i) => `\nstep Call ${i + 1}\n  you -> api: call ${i + 1}\n`)
const thirtyFive = parseStory(`story 35 steps\nyou(laptop)[Browser]\napi(server)[API]\n${many.join('')}`)
const keyed = frame(
  'story, a row of 35 steps, under real keys',
  (host) => mountStory(host, thirtyFive, { canvas: true }),
  'width:560px;height:640px',
)
keyed.host.id = 'row'

// A story of two flows, left on the page for the test too: it opens and closes the list of its flows with real keys, a
// real mouse and a finger. The list is the browser's popover, which made-up keys neither walk nor close
const shop = parseStory(`story A shop
customer(user)[Customer]
web(laptop)[Web shop]
orders(server)[Orders]
bank(bank)[Bank]

flow An order is placed
subtitle From the basket to the receipt.
step She pays
  customer -> web: pay
step The bank answers
  orders -> bank: charge the card

flow An order is refunded
step He asks for his money
  customer -> web: refund
step The money goes back
  orders -> bank: give it back`)
const flowing = frame('story, two flows, under real keys, a mouse and a finger', (host) =>
  mountStory(host, shop, { canvas: true }),
)
flowing.host.id = 'flows'

// The same story with no controls under a toolbar of its page, left on the page for the test too: Back, Next, Replay,
// a button a flow, Play, Pause and Stop of the page's own, and a line the page writes each time the player says it
// changed, with how its step plays. The test presses them with real keys: they keep the keyboard, and at either end
// Back and Next change nothing
frame('story, no controls, under a toolbar of its page, under real keys', (host) => {
  host.id = 'toolbar'
  const player = mountStory(host, shop, { canvas: true, controls: false })
  if (!hasSteps(player)) return
  const bar = host.insertAdjacentElement('beforebegin', document.createElement('div'))!
  bar.id = 'tools'
  const line = bar.appendChild(document.createElement('p'))
  const button = (command: string, run: () => void) => {
    const made = bar.appendChild(document.createElement('button'))
    made.type = 'button'
    made.dataset.command = made.textContent = command
    made.addEventListener('click', run)
  }
  button('back', () => player.previous())
  button('next', () => player.next())
  button('replay', () => player.replay())
  for (const { title, first } of player.flows) button(title, () => player.show(first))
  button('play', () => player.play())
  button('pause', () => player.pause())
  button('stop', () => player.stop())
  const write = () => {
    const { step, steps, playback } = player.getSnapshot()
    line.textContent = `${step + 1} of ${steps}: ${player.titles[step]}`
    line.dataset.playback = playback
  }
  write()
  player.subscribe(write)
})

// The map of a graph, handed to the player as the model `flat` hands it, left on the page for the test too: it picks a
// node and lets it go with a real mouse, a finger and real keys, and drags one. Made-up keys move no keyboard. The page
// keeps how many moves it was told of where the test reads it
const platform: Graph = {
  type: 'flowchart-v2',
  nodes: [
    { id: 'customer', label: 'Customer' },
    { id: 'web', label: 'Web shop', group: 'cloud', in: 'shop' },
    { id: 'cart', label: 'Cart', group: 'cloud', in: 'shop', note: 'Keeps a basket for a day.' },
    { id: 'cache', label: 'Cache', group: 'cloud' },
    { id: 'bank', label: 'Bank' },
  ],
  groups: [{ id: 'cloud', label: 'Cloud' }],
  inner: [{ id: 'shop', label: 'Shop', in: 'cloud' }],
  edges: [
    { from: 'customer', to: 'web', label: 'opens' },
    { from: 'web', to: 'cart', label: 'basket' },
    { from: 'cart', to: 'cache', label: 'reads' },
    { from: 'web', to: 'bank', label: 'pays' },
  ],
}
const picking = frame(
  'a map of a graph, under a real mouse, a finger and real keys',
  (host) => {
    const map = mountStory(
      host,
      mapOf(platform, new Map()),
      { canvas: true, model: 'flat' },
      new Map(),
      flat(tools),
      sideOf(platform, new Map(), true),
    )
    // what it says is selected, which a page follows, where the test reads it
    if (hasSelection(map))
      map.subscribe(() => {
        host.dataset.selected = String(map.getSnapshot().selected)
      })
  },
  'width:560px;height:640px',
)
picking.host.id = 'pick'
picking.host.addEventListener('tritone:move', () => {
  picking.host.dataset.moves = String(picking.told.moves)
})
// The same map in a page, not a canvas, which a pointer that hovers lights too, left for the test; and a story with
// every link beside the two, whose routes are its own
frame(
  'the map of a graph in a page, under a real mouse',
  (host) =>
    mountStory(
      host,
      mapOf(platform, new Map()),
      { model: 'flat' },
      new Map(),
      flat(tools),
      sideOf(platform, new Map()),
    ),
  'width:560px',
).host.id = 'paged'
const traced = frame('a story with every link, beside the maps', (host) => mountStory(host, tale, { links: true }), '')
const routes = Array.from(traced.host.querySelectorAll('.tts-stage .route:not(.now)'))

// Canvases whose page keeps its scroll (`scroll: 'page'`), left on the page for the test too, which slides a real finger
// and turns a real wheel over each: a story whose view the camera of Motion moved, then a story, a trail and a graph in
// space whose view their reader zoomed, and a story that keeps a zoomed view as every canvas did, beside them. Last, this
// page in a frame, which is a page of another origin to the browser: an address of `file:` is an origin of its own.
// What the test reads of each is `scrolling`, with how far the page has scrolled
const paging: Record<string, () => Partial<ReturnType<typeof readOf>>> = {}
for (const name of ['motion', 'zoomed', 'trail', 'graph', 'off']) {
  const { host, told } = frame(
    `${name}: a canvas ${name === 'off' ? 'that keeps a moved view' : 'whose page keeps its scroll'}, under a real finger and a real wheel`,
    () => {},
  )
  host.id = `scroll-${name}`
  const options = name === 'off' ? { canvas: true } : ({ canvas: true, scroll: 'page' } as const)
  const player: unknown =
    name === 'graph'
      ? mountScene(host, graph, blocks, options)
      : name === 'trail'
        ? await mount(host, 'trail A launch\nstart A free beta\nmilestone billing[Billing]\ngoal 1,000 teams', options)
        : mountStory(host, parseStory(HERO), options)
  if (!hasCanvas(player)) throw new Error('canvas.cases.ts: a canvas gave no handle of one')
  if (name === 'motion' && hasChoices(player)) player.setMotion(true)
  else player.zoomIn()
  paging[name] = () => readOf(host, player, told)
}
document.body.insertAdjacentHTML('beforeend', '<h2>this page in a frame, under a real finger and a real wheel</h2>')
const inner = document.body.appendChild(document.createElement('iframe'))
inner.id = 'scroll-frame'
inner.style.cssText = 'display:block;width:360px;height:640px;border:0'
inner.src = `${location.href}?frame`
addEventListener('message', ({ source, data }: MessageEvent<ReturnType<typeof readOf>>) => {
  if (source !== inner.contentWindow) return
  // its points, in this window
  const { x, y } = inner.getBoundingClientRect()
  const here = (at?: Point): Point | undefined => at && [at[0] + x, at[1] + y]
  paging.frame = () => ({ ...data, on: here(data.on), off: here(data.off) })
})
Object.assign(globalThis, {
  scrolling: (name: string) =>
    JSON.stringify({
      ...paging[name]?.(),
      page: scrollY,
      apart: name === 'frame' && !inner.contentDocument,
      // what a graph says a reader can do, before a node is picked
      hint: document.querySelector(`#scroll-${name} .tritone-hint`)?.textContent,
    }),
})

// Measure what the graph handles, not which shortcuts the browser itself intercepts before keydown.
const keysHost = document.createElement('div')
keysHost.style.cssText = 'width:720px;height:480px'
document.body.append(keysHost)
const keyedGraph = mountScene(keysHost, graph, blocks, { canvas: true })
const keysStage = keysHost.querySelector('.tritone-stage')!
const keyView = () => JSON.stringify([keyedGraph.view.camera, keysStage.querySelector('svg')?.getAttribute('viewBox')])
const graphKeys: Cases['graphKeys'] = []
for (const [label, key, modifiers] of [
  ['Meta+-', '-', { metaKey: true }],
  ['Meta+0', '0', { metaKey: true }],
  ['Ctrl+Left', 'ArrowLeft', { ctrlKey: true }],
  ['Alt+Right', 'ArrowRight', { altKey: true }],
  ['Left', 'ArrowLeft', {}],
  ['Shift+Right', 'ArrowRight', { shiftKey: true }],
  ['Shift+plus', '+', { shiftKey: true }],
] as const) {
  const before = keyView()
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers })
  keysStage.dispatchEvent(event)
  await frames()
  graphKeys.push([label, event.defaultPrevented, before !== keyView()])
}
// Leave this graph with a node picked and a film on its second step. The test changes the system
// preference while the step is running, then plays it again, all on the same two players.
keysHost.id = 'selected'
keyedGraph.select('api')
frame(
  'a film when the reader asks for less motion',
  (host) => {
    const live = mountStory(host, tale, { canvas: true, play: true, step: 1 })
    const follow = () => {
      host.dataset.followed = JSON.stringify(live.getSnapshot())
    }
    follow()
    live.subscribe(follow)
  },
  'width:640px;height:420px',
).host.id = 'live'

// Ask for four replacements while Mermaid is still reading the first texts. A fifth element keeps its turn.
let release!: () => void
const waiting = new Promise<void>((done) => {
  release = done
})
initialize({
  mermaid: {
    async parse(text) {
      if (text !== 'New') await waiting
      if (text === 'Bad') throw new Error('an old mistake')
      return { diagramType: 'flowchart' }
    },
    mermaidAPI: {
      async getDiagramFromText(id) {
        return { db: { getData: () => ({ nodes: [{ id }, { id: 'B' }], edges: [{ start: id, end: 'B' }] }) } }
      },
    },
  },
})
const hosts = Array.from({ length: 5 }, () => document.createElement('div'))
document.body.append(...hosts)
const [newer, models, failed, other, kept] = hosts
const next = 'story New\na[A]\nstep First\nstep Second'
await mount(kept, next)
const earlier = hosts.map((host) => mount(host, host === failed ? 'Bad' : 'Old', { model: 'ring' }))
const handle = await mount(newer, next)
await mount(models, 'New', { model: 'planes' })
await mount(failed, next)
const rejected = await mount(kept, 'story Mistake\na -> missing').then(
  () => false,
  () => true,
)
release()
const answers = await Promise.all(earlier)
const stepsShown = []
for (const host of [newer, failed, kept]) {
  host.querySelector<HTMLButtonElement>('[data-go="1"]')?.click()
  stepsShown.push(host.querySelector('.tts-step')?.textContent)
}
const order = {
  rejected,
  mounted: answers.map(Boolean),
  steps: stepsShown,
  // what `mount` gave is a player of steps, which a page knows with no cast
  step: hasSteps(handle) ? handle.step : undefined,
  nodes: [models, other].map((host) => host.querySelector<SVGElement>('[data-id]:not([data-id=B])')?.dataset.id),
}
for (const host of hosts) host.remove()

// Standalone pictures alongside the players. The test seeks the same SVGs before and after the reader asks
// for less motion. The graph uses the two nodes and the link Mermaid gave the mounts above.
const source = `story A delivery
a[A]
b[B]
c[C]
step Send
  a -> b: first
step Deliver
  b -> c: last
  pop c: OK`
const pictures = document.body.appendChild(document.createElement('div'))
pictures.id = 'pictures'
pictures.style.width = '540px'
const response = await handleSvg(new Request(`https://d.example/svg/${encode(source)}.svg`))
pictures.innerHTML = [
  (await render(source)).svg,
  (await render(source, { model: 'flat' })).svg,
  await response.text(),
  (await render('New', { model: 'planes' })).svg,
].join('')

const cases: Cases = {
  order,
  mixed,
  graphKeys,
  hover,
  under,
  tidy,
  shapes,
  rests,
  plays,
  resumes,
  flat: flatly,
  edge,
  runs,
  expand,
  scrolled,
  lent,
  unmoved,
  cancelled,
  restoredCells,
  edits,
  burst,
  glide,
  calm,
  labels,
  film,
  pop,
  undrawn,
  eased,
  plates,
  said,
  scales,
  limits,
  resized,
  left,
  destroyed,
  element,
  followed,
  framed,
  chose,
  selection,
  carried,
  between,
  putBack,
  story: onFloor,
  onActor,
  drag,
  graph: { ...onNode, yaw: turned },
  names,
  turn,
  nodeMoves,
  relayed,
  fill: { narrow, wide },
  page,
  traced: [routes.length, routes.filter((route) => getComputedStyle(route).visibility === 'visible').length],
}

// the test reads the measures from here, over the port of the debugger
const out = document.createElement('script')
out.type = 'application/json'
out.id = 'cases'
out.textContent = JSON.stringify(cases)
document.body.append(out)

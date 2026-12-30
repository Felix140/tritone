import { esc } from '../../../shared/escape'
import { type FoundIcon, own, symbols, use } from '../../../shared/icons'
import { isKind, kindOf, PLINTH } from '../kinds'
import { bounds, contour, n } from '../kinds/shapes'
import { CELL, placeActors, plates, route } from '../layout'
import { type Entry, type Floor, type Message, type Step, type Story, WHOLE } from '../types'
import { type Clock, clock } from './clock'
import { type Box, boxOf, clip, type Label, pill, places, settle, width, write } from './labels'
import { floorAt, iso, UNIT } from './project'
import {
  answerCss,
  entryCss,
  iconCss,
  linksCss,
  markCss,
  ringCss,
  stillCss,
  storyCss,
  streamCss,
  zoneCss,
} from './styles'

export interface StoryView {
  /** A flat trail in a narrow player reads in one column. */
  narrow?: boolean
  /** Step on screen, counted from 0. Ignored when `loop` is set. */
  step?: number
  /** Play every step in turn, for ever: for an image with no player around it. */
  loop?: boolean
  /** False draws the settled end of the step: for reduced motion. */
  motion?: boolean
  /**
   * The second the picture is of, counted from the start of what is drawn, a step or the whole loop: the drawing as it
   * is then, and still. A picture for each frame of a film is a film: see `filmStory`.
   */
  at?: number
  /** Paints the paper behind the drawing: for a picture that stands on its own, with no player or page of ours around it. */
  paper?: boolean
  /** Lays the floor far past the frame: for a stage that shows more than the drawing, as a canvas does. */
  endless?: boolean
  /**
   * How many times as large as the drawing has them its labels are written: a player whose reader zooms gives it,
   * to keep a label a size on the screen. The frame is that of labels of 1, and each label is then put by a
   * `style` and not by an attribute: see `put`. `large` is the size its screen asks for, where the drawing has no
   * room for labels that large: a map writes the titles of its outer zones in it. See `sized` of the player.
   */
  labels?: number
  large?: number
  /**
   * Gives a step the time a camera needs to follow it, for a player under Motion: a moment before its first message,
   * in which whoever is new on the stage has come, and each message `SLOW` times as long on its way. It is the same
   * clock, with more seconds in it: everything a step shows starts and ends on it as before.
   */
  filmed?: boolean
  /**
   * The icons the story names, by the name as it is written, found in the packs of the page before the story is
   * drawn: the renderer asks nobody for them. A name that is not here is drawn as if it had not been written.
   */
  icons?: Map<string, FoundIcon>
  /**
   * The cells an actor stood on since a pointer took it, while it is dragged. A flat map draws their rows and
   * their columns whole until it is let go, as if somebody still stood there: a row that went thin when the actor left
   * it would take the rest of the map with it, and the cell under a pointer that has not moved would be another one.
   */
  kept?: number[][]
  /**
   * Every link of the story at once, for a reader who wants the whole wiring in sight: everyone is on the stage from
   * the first step, and every route is there and drawn in the ink, whatever step is on screen. The step still plays on
   * its own routes, heavier. On the floor and flat alike.
   */
  links?: boolean
  /**
   * The step is a map, whose links all run at once: the line of each is broken in dashes that go down it the way its
   * message goes, for as long as the step is on screen, and what runs along it is a stream, small dots one after the
   * other, where it is otherwise one dot that crosses once. A drawing hides the streams, and a player shows those of
   * the actor it lights. For a map with no steps to follow: the model `flat` of a graph asks for it. A message that
   * goes both ways streams both ways.
   */
  stream?: boolean
}

/**
 * The names a story draws as icons when the page has them: the icon of each actor and of each zone, and the kind of
 * an actor that names no kind. They are found in the packs of the page before the story is drawn: see `findIcons`.
 */
export const iconNames = (story: Story) =>
  [
    ...story.actors.flatMap((actor) => [actor.icon, isKind(actor.kind) ? undefined : actor.kind]),
    ...story.zones.map((zone) => zone.icon),
  ].filter((name): name is string => name !== undefined)

/**
 * How many times as large as its kind draws it a shape stands on the floor: a little smaller, so there is air
 * between two neighbours, for the eye and for the labels. The floor, the routes and the labels keep their size.
 */
const SMALL = 0.9
/**
 * The sizes a canvas may write the labels of the floor at, as many times as large as the drawing has them, largest
 * first: `most` of a drawing on the floor is the first of them at which no more names stand away from their shapes
 * than at the drawing's own size, or the drawing's own size.
 */
const LARGER = [2, 1.75, 1.5, 1.25]
/**
 * How far the box of a name may be from the box of its shape, in units of a label, for the name to stand by it: the
 * room `settle` keeps between two boxes, which is as near as a name that goes over its shape comes to it.
 */
const TOUCH = 4

/**
 * Everyone who takes part in a step: who sends or gets a message, a zone among them, who has a note, who something
 * springs up over. A zone a message goes to takes part, and nobody in it does.
 */
export const taking = (step: Step) => [
  ...step.messages.flatMap((m) => [m.from, m.to]),
  ...step.notes.map((note) => note.actor),
  ...step.pops.map((pop) => pop.actor),
]

/**
 * The card that stands on the plinth of an actor whose kind is the name of an icon, 0.3 up, and faces the reader. It
 * is a part of the shape, which a label keeps clear of and which has a contour; the icon is drawn on it apart.
 */
const card = (u: number, v: number, icon: FoundIcon) => {
  const [x, y] = iso(u, v, 0.3)
  const corners = [
    [x - 20, y],
    [x + 20, y],
    [x + 20, y - 40],
    [x - 20, y - 40],
  ]
  return `<polygon class="back${own(icon)}" points="${corners.map((corner) => corner.map(n).join(',')).join(' ')}"/>`
}

/**
 * A step as a camera follows it: see `shot` in `camera.ts`. `hops` is its rounds, one after the other, and a
 * round is the messages that play together in it, most often one: each as the points it passes on the drawing, from the
 * foot of the actor that sends it, along its route, to the foot of the one that gets it, or from and to the point of
 * the edge of a zone where the route ends. `runs` is the same rounds, each message as its route alone, with no foot:
 * the line what runs along it is on, which starts and ends short of an actor. `holds` is, for each round, the part of the drawing, as a viewBox, that
 * holds who plays in it: every actor that sends or gets one of its messages, with what the step says over it, the
 * whole of their routes and the labels of those messages. `group` is the part that holds everyone who takes part in
 * the step with all the step says, a zone as its whole plate and its title. `who` is, for each round, the ids of who
 * sends and who gets each of its messages, a zone among them, and `cast` everyone who takes part in the step (see
 * `taking`): who a player lights as the step plays (see `lit` in `camera.ts`). The times are those of the drawing it
 * comes with, counted from the start of the step.
 */
export interface Play {
  hops: number[][][][]
  runs: number[][][][]
  holds: number[][]
  group: number[]
  who: string[][]
  cast: string[]
  /** The seconds the step waits before its first message, and those each message takes to cross. */
  wait: number
  hop: number
  /** The seconds the whole step takes: past them it has played all it has, and stays as it ends. */
  end: number
  /**
   * For a step that is one walk from a place to another, as a step of a trail is: the shot a camera leaves and the
   * shot it comes to. It then rides with the walk in place of holding both its ends: see `shot`.
   */
  ride?: number[][]
}

/** How far from a turn a route on the floor leaves its leg for the curve, in units of the floor: see `turned`. */
const BEND = 0.6
/**
 * A route on a drawing, from its first point to its last, with its turns rounded: it leaves
 * each leg `bend` before the turn, in the units of the drawing, or halfway along a shorter leg, and joins the next one
 * as far after it, along a curve between the two. Every turn of a drawing is then the same curve, wherever the drawing
 * puts the floor. Each turn is where the curve starts, the turn itself, which the curve bends towards, and where it
 * ends; a point that is no turn is given alone, as every point of a route with no `bend` is, a road that is drawn as
 * it was laid.
 */
const turned = (r: Route, at: At) => {
  const points = r.path.map((p) => at(p[0], p[1]))
  return points.map((p, i) => {
    if (!r.bend || !i || !points[i + 1]) return [p]
    const [s, e] = [points[i - 1], points[i + 1]].map((q) => {
      const gap = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      const t = Math.min(r.bend!, gap / 2) / gap
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
    })
    return [s, p, e]
  })
}
/**
 * The line of a route as a path writes it, or `back` from its last point: straight to each turn, and round it along a
 * curve, a curve of the path.
 */
const trace = (r: Route, at: At, back = false) => {
  const turns = turned(r, at).map((turn) => turn.map((p) => p.map(n).join(',')))
  return `M${(back ? turns.reverse().map((turn) => turn.reverse()) : turns).map(([s, p, e]) => (p ? `${s}Q${p} ${e}` : s)).join('L')}`
}
/**
 * The same line as points of it, nine to a turn, for what is worked out along it: where what runs on it is at a
 * second, and what a camera holds of it. `back` is the same points from the last, to the last digit: an answer runs
 * where its request ran.
 */
export const sampled = (r: Route, at: At, back = false) => {
  const points = turned(r, at).flatMap(([s, p, e]) =>
    p
      ? Array.from({ length: 9 }, (_, j) => {
          const t = j / 8
          return [0, 1].map((axis) => (1 - t) ** 2 * s[axis] + 2 * t * (1 - t) * p[axis] + t ** 2 * e[axis])
        })
      : [s],
  )
  return back ? points.reverse() : points
}

/**
 * The part of the seconds of its way after which the tip a message runs to gives its place to what runs: the tip
 * goes into the end of its line over the rest of them, as the dot, which slows down to land, comes to stand there.
 */
const SWAP = 0.7
/**
 * The second the line of message `j` of step `i` steps back to the thin line of its route, and what ran along it
 * leaves the end it stands on: when a later message of the step sets off on the same route, or the step ends.
 */
const stays = ({ steps, starts, ends, wait, hop, rounds }: Clock, i: number, j: number) => {
  const next = steps[i].messages.findIndex(
    (other, k) => rounds[i][k] > rounds[i][j] && pair(other) === pair(steps[i].messages[j]),
  )
  return next < 0 ? ends[i] : starts[i] + wait + rounds[i][next] * hop
}

/** The point `part` of the way along a line through points, by its length: 0 is its start, 1 its end. */
export function along<P extends number[]>(path: P[], part: number): P {
  const lengths = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1]))
  let left = lengths.reduce((sum, l) => sum + l, 0) * part
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const t = left / (lengths[i] || 1)
      return [path[i][0] + (path[i + 1][0] - path[i][0]) * t, path[i][1] + (path[i + 1][1] - path[i][1]) * t] as P
    }
    left -= lengths[i]
  }
  return path[path.length - 1]
}

/**
 * How far along its way what runs along a route is, from 0 to 1, once it is `part` of its seconds on it: it sets off
 * slowly, is fastest halfway, half again as fast as at one speed, and slows down to land. The line that grows under it
 * goes on the same curve, and SMIL draws both from one spline (see `playing`): a cubic Bézier whose handles are at a
 * third and two thirds of the time, so that time is its own parameter and the curve is this polynomial.
 */
export const eased = (part: number) => part * part * (3 - 2 * part)

/** Puts a point of the floor on a drawing: `iso` for the floor seen at an angle, another for one seen from above. */
type At = (u: number, v: number) => number[]
/** Points of the floor where a drawing puts them with `at`, as a path writes a line through them. */
const through = (points: Floor[], at: At) => points.map((p) => at(p[0], p[1]).map(n).join(',')).join('L')

/**
 * The route between two actors, or an actor and a zone, its ends and its turns on the floor, and which way a message
 * goes on it: from `from`, back to it, or both. `bend` is how round a drawing draws its turns, in its own units: see
 * `turned`. A drawing has it from the step that first uses it on: see `walks` of `paths`.
 */
export type Route = { path: Floor[]; from: string; forth: boolean; back: boolean; bend?: number }
/**
 * Which route a message plays on: the one of its two ends, whichever sends. A link of a map, which has a `tone`, plays
 * on a route of its own, from its sender to its receiver.
 */
export const pair = (m: Message) => (m.tone ? [m.from, m.to] : [m.from, m.to].sort()).join('\u0000')

/**
 * How far apart two routes that run along the same line of the floor are drawn, in units of the floor: 12 on the
 * drawing across the way they run, where the two ways of the floor are 60 degrees apart. Each line can then be told
 * from the next from one end to the other, as on a map (`GAP` in flat/render.ts).
 */
const APART = 0.33
/**
 * How many routes come to one side of an actor each on a line of its own, that far apart: two share the side of a tile
 * of a map with as much room between them as on either side of them. More than that are one line there: see `abreast`.
 */
const FAN = 2
/**
 * A line of the floor moved to one side, across (0) or down (1): where a drawing shows it `tracks` routes side by side
 * from `lane`. On the floor a track is `APART`; a drawing with a scale of its own says how far that is on it.
 */
type Move = (axis: number, lane: number, tracks: number) => number
/**
 * What a drawing with a scale of its own says of the room of its lines: `room`, how many routes stand a track apart on
 * one `side` of a line, below it (-1) or past it (1), and `laid`, which is told how many do stand on each side of each
 * line, by the axis and the place of the line as `axis:lane`, and gives the `move` of the floor it then draws.
 */
type Sides = Map<string, number[]>
type Room = (axis: number, lane: number, side: number) => number

/**
 * Routes side by side. Each route is searched alone, so two of them often run along the same line of the floor for a
 * while, and a line drawn over another says nothing of where either goes; neither does one drawn along the edge of a
 * plate. Every stretch of a route that shares its line with a stretch of another, or with an edge of a plate of
 * `rects`, is moved off it here, `APART` from the next one. An edge stays where it is, with the routes beside it;
 * routes among themselves share the room around their line. A route that turns to one side at the ends of a stretch
 * is put on that side, so two that part there do not cross. A route that shares no line with anything is left where it
 * was found: a story drawn before routes stood side by side, and in which none shares a line, is the same picture.
 * `move` says where a drawing shows a line that far to one side: a drawing that draws some of the floor thinner still
 * keeps its routes apart there.
 *
 * A line of its own is the rule: up to `fan` routes come to one side of an actor side by side, each with its tip, and
 * each can be followed from one end to the other (`FAN`; none on a map for a wide screen, which holds more than a side
 * has room for wherever it is dense). Past that no side has the room, and the routes that say the same
 * thing of that end are one line for as long as they share it, a trunk: what many send to one actor comes to that side
 * of it as one line with one tip, and each leaves the trunk where its own way turns off, along its curve, which is what
 * says whose it is. Two routes are one line where they have one end in common, and one only, both go to it, or both
 * leave it, or both do both (`links`: the two ends of each route and which way a message goes on it), each is one of
 * more than `fan` that do so on its side of that end, and both run the same way from it along the stretch. So no trunk
 * joins two actors nothing was sent between: at a place two routes part, both come from the end they share. Without
 * it, what twenty actors send to one stood twenty lines wide at its side, and crossed everything on the way.
 *
 * A drawing may say the room a line has (`room`): more routes on one side of it than that stand closer, the last still
 * in that room. And it may size its floor by what its lines carry (`laid`), which is told before any route is moved.
 */
function abreast(
  found: Floor[][],
  rects: number[][],
  move: Move,
  links: { from: string; to: string; forth: boolean; back: boolean }[],
  fan: number,
  room: Room,
  laid?: (sides: Sides) => Move,
): Floor[][] {
  type Stretch = { route: number; at: number; lo: number; hi: number; turns: number; track: number; way: number }
  // the end two routes say the same of, where they have one in common, and one only
  const common = (i: number, j: number) => {
    const [a, b] = [links[i], links[j]]
    const both = [a.from, a.to].filter((id) => id === b.from || id === b.to)
    const says = (link: typeof a) => (both[0] === link.from ? [link.back, link.forth] : [link.forth, link.back]).join()
    return both.length === 1 && says(a) === says(b) ? both[0] : undefined
  }
  // the side of an end a route leaves it on, which is the way of its first stretch from there
  const side = (i: number, end: string) => {
    const [p, q] = end === links[i].from ? found[i] : [found[i].at(-1)!, found[i].at(-2)!]
    return q ? `${Math.sign(q[0] - p[0])} ${Math.sign(q[1] - p[1])}` : ''
  }
  // whether a route is one of more than `fan` that say the same of an end on one side of it
  const crowds = new Map<string, boolean>()
  const crowded = (i: number, end: string) => {
    const key = `${i} ${end}`
    if (!crowds.has(key))
      crowds.set(
        key,
        links.filter((_, j) => (j === i || common(i, j) === end) && side(j, end) === side(i, end)).length > fan,
      )
    return crowds.get(key)!
  }
  // and whether two stretches of a line are one line there: both run the same way from that end, where it is crowded
  const trunk = (a: Stretch, b: Stretch) => {
    const end = common(a.route, b.route)
    const from = (one: Stretch) => (end === links[one.route].from ? one.way : -one.way)
    return end !== undefined && from(a) === from(b) && crowded(a.route, end) && crowded(b.route, end)
  }
  const lanes = new Map<string, Stretch[]>()
  const lay = (axis: number, lane: number, one: Omit<Stretch, 'track'>) => {
    const key = `${axis}:${lane.toFixed(3)}`
    lanes.set(key, [...(lanes.get(key) ?? []), { ...one, track: 0 }])
  }
  // the axis a stretch keeps its place on: the one its two ends agree on
  const still = (p: Floor, q: Floor) => (Math.abs(p[0] - q[0]) < 1e-6 ? 0 : 1)
  found.forEach((path, route) => {
    path.slice(1).forEach((q, at) => {
      const [p, axis] = [path[at], still(path[at], q)]
      const along = 1 - axis
      // which side its neighbours are on, where it has them: the side it comes from and the side it leaves to
      const side = (from?: Floor, to?: Floor) => (from && to ? Math.sign(to[axis] - from[axis]) : 0)
      const turns = side(p, path[at - 1]) + side(q, path[at + 2])
      const way = Math.sign(q[along] - p[along])
      lay(axis, p[axis], { route, at, lo: Math.min(p[along], q[along]), hi: Math.max(p[along], q[along]), turns, way })
    })
  })
  for (const [c0, r0, c1, r1] of rects) {
    for (const lane of [c0, c1]) lay(0, lane, { route: -1, at: 0, lo: r0, hi: r1, turns: 0, way: 0 })
    for (const lane of [r0, r1]) lay(1, lane, { route: -1, at: 0, lo: c0, hi: c1, turns: 0, way: 0 })
  }
  // where each stretch of each route goes: how far off its line, in the units of the floor
  const off = found.map((path) => path.slice(1).map(() => 0))
  const meet = (a: Stretch, b: Stretch) => a.lo < b.hi - 1e-6 && b.lo < a.hi - 1e-6
  const settled: { axis: number; lane: number; wires: Stretch[]; middle: number; tight: number[] }[] = []
  const sides: Sides = new Map()
  for (const [key, all] of lanes) {
    if (all.length < 2) continue
    const [axis, lane] = key.split(':').map(Number)
    // the stretches of this line that meet, one after the other along it, are settled together
    all.sort((a, b) => a.lo - b.lo)
    for (let start = 0; start < all.length; ) {
      let [end, reach] = [start + 1, all[start].hi]
      while (end < all.length && all[end].lo < reach - 1e-6) reach = Math.max(reach, all[end++].hi)
      const group = all.slice(start, end)
      start = end
      const wires = group.filter(({ route }) => route >= 0)
      if (group.length < 2 || !wires.length) continue
      const edges = group.filter(({ route }) => route < 0)
      const set: Stretch[] = [...edges]
      // nearest the line first, on each side: those that turn to the low side, then the others
      const low = wires.filter(({ turns }) => turns < 0).sort((a, b) => b.turns - a.turns || a.route - b.route)
      const high = wires.filter(({ turns }) => turns >= 0).sort((a, b) => a.turns - b.turns || a.route - b.route)
      for (const [side, list] of [
        [-1, low],
        [1, high],
      ] as const) {
        for (const wire of list) {
          // on the first track where every stretch it meets is one line with it
          const taken = (other: Stretch) =>
            other.track === wire.track &&
            other.route !== wire.route &&
            meet(wire, other) &&
            !(other.route >= 0 && trunk(wire, other))
          while (set.some(taken)) wire.track += side
          set.push(wire)
        }
      }
      // with no edge among them they share the room around the line
      const tracks = wires.map(({ track }) => track)
      const middle = edges.length ? 0 : (Math.min(...tracks) + Math.max(...tracks)) / 2
      // where a side of the line has room for fewer than stand on it, they stand closer, the last still in that room
      const far = [-1, 1].map((side) => Math.max(0, ...tracks.map((track) => (track - middle) * side)))
      const tight = far.map((most, i) => Math.min(1, room(axis, lane, i * 2 - 1) / Math.max(1, most)))
      sides.set(
        key,
        far.map((most, i) => Math.max(most * tight[i], sides.get(key)?.[i] ?? 0)),
      )
      settled.push({ axis, lane, wires, middle, tight })
    }
  }
  const put = laid?.(sides) ?? move
  for (const { axis, lane, wires, middle, tight } of settled) {
    for (const wire of wires) {
      const far = wire.track - middle
      off[wire.route][wire.at] = put(axis, lane, far * tight[far < 0 ? 0 : 1]) - lane
    }
  }
  // each point is where its two stretches meet once moved; an end has one
  return found.map((path, route) =>
    path.map((p, at): Floor => {
      const moved: Floor = [p[0], p[1]]
      for (const stretch of [at - 1, at]) {
        if (stretch < 0 || stretch >= path.length - 1) continue
        moved[still(path[stretch], path[stretch + 1])] += off[route][stretch]
      }
      return moved
    }),
  )
}

/**
 * The routes of a story where the actors of `placed` stand and its zones have the plates of `rects`, one per pair of
 * ends, kept from the step that first uses it, with a tip at each end a message goes to, and the second each actor
 * and each zone a message goes to or leaves first takes part at. Routes that would run along the same line stand side
 * by side: see `abreast`, which `move` is for. `whole` is a drawing that shows every link at once (`links` of a view):
 * every route is kept from the first second, and everyone takes part from it. `open` is a map, whose routes take the
 * lines between two rows freely, and `clear` where a drawing ends a route at an actor: see `route`. `bend` is how
 * round the drawing draws a turn, in its own units: on the floor, `BEND` of it. `room` and `laid` are a drawing's own
 * say on the room of its lines: see `abreast`.
 *
 * `walks` is the same for each flow of the story, the one of each step in `flow` (see `clock`): who takes part in it,
 * from the second it first does in that flow, and each route, by its pair of ends, from the second a message of that
 * flow first uses it. A story with no flows is one walk, the whole story.
 */
export function paths(
  steps: Step[],
  starts: number[],
  placed: Map<string, Floor>,
  rects: Map<string, number[]>,
  {
    whole = false,
    open = false,
    move = (_, lane, tracks) => lane + tracks * APART,
    clear,
    flow = [],
    bend = BEND * UNIT,
    fan = FAN,
    room = () => Number.POSITIVE_INFINITY,
    laid,
  }: {
    whole?: boolean
    open?: boolean
    move?: Move
    clear?: (end: Floor, towards: Floor) => Floor
    flow?: number[]
    bend?: number
    fan?: number
    room?: Room
    laid?: (sides: Sides) => Move
  } = {},
) {
  const routes = new Map<string, Route>()
  const seen = new Map<string, number>() // actor or zone → second of the story it first takes part in
  const walks: { seen: Map<string, number>; used: Map<string, number> }[] = []
  const found: Floor[][] = []
  steps.forEach((step, i) => {
    const second = whole ? 0 : starts[i]
    walks[flow[i] ?? 0] ??= { seen: new Map(), used: new Map() }
    const walk = walks[flow[i] ?? 0]
    for (const id of taking(step)) {
      if (!seen.has(id)) seen.set(id, second)
      if (!walk.seen.has(id)) walk.seen.set(id, second)
    }
    for (const m of step.messages) {
      const key = pair(m)
      if (!routes.has(key)) {
        // the way back of a link of a map is the way there, turned round: `abreast` then puts the two side by side
        const there = m.tone ? [...routes.keys()].indexOf(`${m.to}\u0000${m.from}`) : -1
        found.push(there < 0 ? route(placed, m.from, m.to, rects, open, clear) : [...found[there]].reverse())
        routes.set(key, { path: [], from: m.from, forth: false, back: false, bend })
      }
      if (!walk.used.has(key)) walk.used.set(key, second)
      const r = routes.get(key)!
      if (m.kind === 'both' || m.from === r.from) r.forth = true
      if (m.kind === 'both' || m.from !== r.from) r.back = true
    }
  })
  const edges = [...rects.values()].map((rect) => rect.map((side) => side * CELL))
  const links = Array.from(routes, ([key, r]) => {
    const [a, b] = key.split('\u0000')
    return { from: r.from, to: r.from === a ? b : a, forth: r.forth, back: r.back }
  })
  const apart = abreast(found, edges, move, links, fan, room, laid)
  let at = 0
  for (const r of routes.values()) r.path = apart[at++]
  return { routes, seen, walks }
}

/** The line of a route on the drawing, with its tips: `at` puts its points there, and `inner` is an animation of it. */
export const line = (r: Route, cls: string, at: At, inner = '') =>
  `<path class="route${cls}" d="${trace(r, at)}"${r.forth ? ' marker-end="url(#tritone-tip)"' : ''}${r.back ? ' marker-start="url(#tritone-tip)"' : ''}${inner ? `>${inner}</path>` : '/>'}`

/**
 * The routes of a drawing as a player knows them on its stage: the two ends of each, an actor or a zone, and its line
 * as `line` writes it, `d`, which the line of a message on it is too, or the same line from its other end, `back`. A
 * route says nothing of its ends in its markup, where an id would be one more thing of the writer's to escape: a
 * player that lights the links of an actor finds them by their lines.
 */
export const wiring = (routes: Map<string, Route>, at: At) =>
  Array.from(routes, ([ends, r]) => ({ ends: ends.split('\u0000'), d: trace(r, at), back: trace(r, at, true) }))

/**
 * The messages of a step whose label is written, each with its place among the messages: what is said once is
 * written once. Where several messages of a step say the same words to one actor, or one actor says the same words
 * to several, the first of them carries the label for all, and `side` is the end they share, where the label then
 * stands: by the last stretch of the route into that end, or the first out of it, which is the line they all run on.
 * A map of twenty services that each send `metrics` to one says `metrics` once, where they arrive.
 */
export const voiced = (step: Step) => {
  const same = (side: 'from' | 'to', m: Message) =>
    step.messages.filter((other) => other.label === m.label && other[side] === m[side]).length > 1
  const written = new Set<string>()
  return step.messages.flatMap((m, j) => {
    if (!m.label) return []
    const side = same('to', m) ? ('to' as const) : same('from', m) ? ('from' as const) : undefined
    const key = `${side}\u0000${side && m[side]}\u0000${m.label}`
    if (side && written.has(key)) return []
    written.add(key)
    return [{ m, j, side, text: m.label }]
  })
}
/** How far from the end several messages share their one label wants to be, in the units of the drawing. */
const SAID = 64
/**
 * Where the label of a message wants to be on its route, a point of the drawing `at` puts the floor on: the middle of
 * the route as it is drawn, which is on the curve of a turn and not at its corner, or, for one that speaks for several
 * (see `voiced`), a point of the stretch at the end they share, `SAID` from that end or halfway along a shorter one:
 * by the actor they all reach, on the line they all take.
 */
export const wanted = (r: Route, m: Message, at: At, side?: 'from' | 'to') => {
  if (!side) return along(sampled(r, at), 0.5)
  const [end, before] = (m[side] === r.from ? r.path.slice(0, 2) : r.path.slice(-2).reverse()).map((p) =>
    at(p[0], p[1]),
  )
  const part = Math.min(0.5, SAID / (Math.hypot(before[0] - end[0], before[1] - end[1]) || 1))
  return [end[0] + (before[0] - end[0]) * part, end[1] + (before[1] - end[1]) * part]
}
/** The lines a step plays on, each stretch of each route as the drawing has it, for a label to keep off: see `settle`. */
export const played = (step: Step, routes: Map<string, Route>, at: At, size: number) =>
  [...new Set(step.messages.map(pair))].flatMap((key) => {
    const points = routes.get(key)!.path.map((p) => at(p[0], p[1]))
    return points.slice(1).map((p, k) => [...points[k], ...p].map((value) => value / size))
  })

/** How far around the end of a route its tip reaches: see `TIP`. */
const HEAD = 10

/**
 * Where the messages of a step meet the edge of a plate, each the end of a route to a zone or from one, with its tip
 * and its dot around it: boxes on the drawing `at` puts the floor on, in the units of a label `size` of the drawing's.
 * Every label of the step keeps off them, and so does every name and title, which are on the stage at every step, so
 * the arrow that ends on the edge is in sight at any size.
 */
export const edges = (step: Step, routes: Map<string, Route>, rects: Map<string, number[]>, at: At, size: number) =>
  step.messages.flatMap((m) => {
    const { path, from } = routes.get(pair(m))!
    return [m.from, m.to]
      .filter((id) => rects.has(id))
      .map((id) => {
        const [x, y] = at(...(id === from ? path[0] : path[path.length - 1]))
        return [x - HEAD, x + HEAD, y - HEAD, y + HEAD].map((value) => value / size) as Box
      })
  })

/**
 * What runs along a route for each entry of the legend of the story's own, in the order the entries are declared:
 * the name of its shape, which is its class, and the shape, centred on the point it runs through, about as large as
 * a dot. The legend of the player draws the same.
 */
export const SHAPES = [
  ['square', 'M-5.5-5.5h11v11h-11z'],
  ['triangle', 'M0-8 7 4.5-7 4.5z'],
  ['hexagon', 'M-7 0-3.5-6.1h7L7 0 3.5 6.1h-7z'],
  ['cross', 'M-2.5-7h5v4.5h4.5v5h-4.5v4.5h-5v-4.5h-4.5v-5h4.5z'],
]

/**
 * The colour of each sender, shared by its shape and the messages it sends. An icon keeps the tone of the
 * actor it stands for. A zone without a tint sends from a grey plate, so its lines take the neutral sand.
 */
export function tonesOf(story: Story, icons: Map<string, FoundIcon>) {
  const tones = new Map(story.zones.map(({ id, tone }) => [id, tone ?? 'sand']))
  for (const actor of story.actors) tones.set(actor.id, actor.tone ?? kindOf(actor.kind, icons).tone)
  return tones
}

/**
 * The line, packet and label share a colour. The shape says which arrow it is, so even two actors of the same
 * colour can trade a dot for a ring. A two-way message has no single sender. An entry supplies its own colour
 * and takes its shape from its place in the legend.
 * Only its colour and shape reach the drawing, never the id the writer gave it.
 */
export function signOf(m: Message, entries: Entry[] | undefined, tones?: Map<string, string>) {
  if (m.carries && entries) {
    const i = entries.findIndex(({ id }) => id === m.carries)
    if (i >= 0) return { way: `k-${entries[i].tone}`, shape: SHAPES[i] }
  }
  const tone = m.kind === 'both' ? 'sand' : tones?.get(m.from)
  return { way: tone ? `${m.kind} k-${tone}` : m.kind }
}

/** How far apart the dots of a stream are along their route, and how far they go in a second: see `stream` of a view. */
const BEAT = 18
const PACE = 34
/**
 * How long a dash of the line of a map is with the gap after it, as `streamCss` breaks the line, and how far the
 * dashes go down their line in a second: slower than a stream, a line that moves and not a thing that runs.
 */
const DASH = 12
const DRIFT = 12

/**
 * What plays on the routes, on the clock: the heavy line of each message while its step is on screen, over the
 * routes and under the shapes, and what runs along it, which the eye follows. A dot, or a diamond on a way out of a
 * condition, as a decision is drawn; the way a condition does not take is a broken line. A message that carries an
 * entry of the legend, one of `entries`, runs its shape in its colour instead, at the same seconds. It runs to the
 * end of its route and stands there, in the place of the tip, for as long as its line is heavy: what was sent is
 * where it was sent to. The tip is on the thin line of the route from the start, as large as it ever is, and gives
 * its place as the message lands: over the last seconds of the way, from `SWAP` of them on, it goes into the end of
 * the line, as what runs slows down and comes to stand on that end. Nothing grows where a message lands, and no dot
 * is drawn over a tip.
 *
 * The heavy line goes from who sends the message to who gets it, and ends under what ran along it; what goes both
 * ways keeps a tip at the end it left. It grows from its tail at the same seconds and on the same curve, `eased`, so
 * its head is under what runs at every moment, and is whole once that lands: a line told it is one long,
 * `pathLength`, drawn as a dash as long as itself whose start the clock slides to the start of the line. A broken
 * line has dashes of its own, so the way a condition does not take comes into sight over those seconds instead. A
 * heavy line is the message that was said last on its route: it steps back, to the thin line of the route, at the
 * second a later message of the step sets off on the same route (`stays`), so an answer never grows over the line of
 * its question, and what stood at its end leaves with it, the tip of the route back in its place.
 * With no motion every line is there whole, from the start of its round to the end of the step, a question and its
 * answer too, each with its tip: a picture nothing moves in says all the step said.
 *
 * Third, what that does to the thin lines, which whoever draws them writes: `tips`, each tip as it goes into the end
 * of its line, and `hides`, for the key of a route the animations that take the tip off an end of its line while a
 * message stands on it, from the second the tip starts to go, and off the end a message left, from the second it
 * sets off, for as long as its line is heavy: a route two messages go opposite ways on has a tip at both ends, and
 * the one at the end a message left, alone on a heavy line, would say the message goes the other way. Every route
 * that ends on that point is told, since routes that share their line into an actor have their tips one on the
 * other.
 *
 * As a `stream`, the step is a map, and each line is that of its route, in the colour of its message, its `tone`: the
 * class of a colour of the theme, as an actor has one, `way`. It is broken in dashes that go down it the way it goes,
 * `DRIFT` a second, a whole number of dashes in what the drawing shows, so a loop has no seam. What runs along it is
 * small dots, `BEAT` apart, one after the other for as long as the step is on screen, which a drawing hides and a
 * player shows on the links of the actor it lights (see `streamCss`): the line of the route once more, in dashes of no
 * length with round ends, which are dots, and the place the dashes start at going down the line on the clock of the
 * story as those of the line do. Each way of a route has one stream, however many messages go that way, in the colour
 * of its message. With none, the way its first message goes is coral and the other mint, and a message that goes both
 * ways streams both.
 */
export function playing(
  time: Clock,
  routes: Map<string, Route>,
  at: At,
  entries: Entry[] = [],
  stream = false,
  tones?: Map<string, string>,
): [lines: string, packets: string, swaps: { tips: string; hides: Map<string, string> }] {
  const { steps, starts, ends, wait, hop, rounds, motion, loop, from, to, timing, share, within, span } = time
  let lines = ''
  let packets = ''
  let tips = ''
  // the two ends of each route on the drawing, and the seconds a message stands on a point of the drawing
  const spot = (p: Floor) =>
    at(...p)
      .map((value) => value.toFixed(1))
      .join()
  const stood = new Map<string, number[][]>()
  steps.forEach((step, i) => {
    const streams = new Set<string>()
    step.messages.forEach((m, j) => {
      const r = routes.get(pair(m))!
      const a = starts[i] + wait + rounds[i][j] * hop
      const b = a + hop
      if (stream) {
        // the line of a stream is in its colour, as its dots are: an arrow of a map says where it comes from
        const drift = Math.max(1, Math.round((span * DRIFT) / DASH)) * DASH * (m.from === r.from ? -1 : 1)
        const dashes = motion ? `<animate attributeName="stroke-dashoffset" ${timing} values="0;${drift}"/>` : ''
        lines += within(a, ends[i], line(r, m.tone ? ` now way k-${m.tone}` : ' now', at, dashes))
        if (!motion) return
        for (const forth of m.kind === 'both' ? [true, false] : [m.from === r.from]) {
          if (streams.has(pair(m) + forth)) continue
          streams.add(pair(m) + forth)
          const far = Math.max(1, Math.round((span * PACE) / BEAT)) * BEAT * (forth ? -1 : 1)
          packets += within(
            starts[i],
            ends[i],
            `<path class="pkt stream k-${m.tone ?? (forth ? 'coral' : 'mint')}" d="${trace(r, at)}"><animate attributeName="stroke-dashoffset" ${timing} values="0;${far}"/></path>`,
          )
        }
        return
      }
      // the way of the message, from who sends it to who gets it, which its line grows along and its dot runs along
      const d = trace(r, at, m.from !== r.from)
      const { way, shape } = signOf(m, entries, tones)
      const tip = !shape && (m.kind === 'returns' || m.kind === 'no') ? 'open' : 'tip'
      const tail = m.kind === 'both' ? ' marker-start="url(#tritone-tip)"' : ''
      const until = stays(time, i, j)
      if (!motion || b <= from || a >= to) {
        const whole = `<path class="route now ${way}" d="${d}"${tail} marker-end="url(#tritone-${tip})"/>`
        lines += within(a, motion ? until : ends[i], whole)
        return
      }
      // With what runs along it the line has no tip where it lands: that stands on its end. The line a picture that
      // loops ends on is written with its tip, which an animation takes off: a viewer that plays none, and a reader
      // who asked for less motion (`stillCss`), see no dot, and a line with its tip
      const heavy =
        loop && until >= to
          ? `<path class="route now ${way}" d="${d}"${tail} marker-end="url(#tritone-${tip})"><set attributeName="marker-end" to="none"/></path>`
          : `<path class="route now ${way}" d="${d}"${tail}/>`
      const times = `keyTimes="0;${share(a).toFixed(4)};${share(b).toFixed(4)};1"`
      // the dot and the line that grows under it, on one curve, `eased`, from the second it leaves to the one it lands
      const eases = `${timing} calcMode="spline" keySplines="0 0 1 1;.3333 0 .6667 1;0 0 1 1"`
      // the whole line comes as the dot lands, or a moment before where its step ends with it: a drawing writes
      // nothing that would come at its very end
      lines +=
        m.kind === 'no'
          ? within(a, until, `<g><animate attributeName="opacity" ${timing} ${times} values="0;0;1;1"/>${heavy}</g>`)
          : within(
              a,
              b,
              `<path class="route now ${way}" d="${d}" pathLength="1" stroke-dasharray="1 2"><animate attributeName="stroke-dashoffset" ${eases} ${times} values="1;1;0;0"/></path>`,
            ) + (until > b || until === ends[i] ? within(Math.min(b, ends[i] - hop / 100), until, heavy) : '')
      // The tip the message runs to goes into the end of its line as the message lands, and is off the thin line
      // from then until the message leaves that end: the tip as the thin line has it, turned the way the line
      // arrives, made smaller around the point the line ends on
      const [before, end] = sampled(r, at, m.from !== r.from).slice(-2)
      const gives = a + hop * SWAP
      const turn = (Math.atan2(end[1] - before[1], end[0] - before[0]) * 180) / Math.PI
      tips += within(
        gives,
        b,
        `<g transform="translate(${n(end[0])},${n(end[1])}) rotate(${n(turn)})"><path class="tip" d="M-6-5 4 0-6 5z"><animateTransform attributeName="transform" type="scale" ${timing} keyTimes="0;${share(gives).toFixed(4)};${share(b).toFixed(4)};1" values="1;1;0;0"/></path></g>`,
      )
      // and a tip of the route at the end the message left is off for as long as its line is heavy, from the second
      // it sets off: the one tip on a heavy line would say it goes the other way. What goes both ways has its own
      const [left, lands] =
        m.from === r.from ? [r.path[0], r.path[r.path.length - 1]] : [r.path[r.path.length - 1], r.path[0]]
      for (const [p, since] of [[lands, gives], ...(m.kind === 'both' ? [] : [[left, a]])] as [Floor, number][]) {
        const on = spot(p)
        stood.set(on, [...(stood.get(on) ?? []), [since, until]])
      }
      const move = `<animateMotion ${eases} keyPoints="0;0;1;1" ${times} path="${d}"/>`
      const packet = shape
        ? `<path class="pkt ${way} ${shape[0]}" d="${shape[1]}">${move}</path>`
        : m.kind === 'yes' || m.kind === 'no'
          ? `<path class="pkt ${way}" d="M0-7 7 0 0 7-7 0z">${move}</path>`
          : m.kind === 'both'
            ? `<path class="pkt ${way}" d="M-8 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0M0 0a4 4 0 1 0 8 0 4 4 0 1 0-8 0">${move}</path>`
            : `<circle class="pkt ${way}" r="5.5">${move}</circle>`
      // on its end for as long as its line is heavy, but not to the very end of a loop: what stays that long is there
      // before any animation (`within`), and with none a dot is not on its way
      packets += within(a, Math.min(Math.max(b, until), loop ? to - hop / 100 : to), packet)
    })
  })
  // each route with a tip on a point a message stands on: the tip off its line for those seconds, one after the other
  const hides = new Map<string, string>()
  for (const [key, r] of stood.size ? routes : []) {
    const off = [
      [r.forth, 'marker-end', r.path[r.path.length - 1]] as const,
      [r.back, 'marker-start', r.path[0]] as const,
    ].flatMap(([tipped, name, p]) => {
      const spans = tipped ? (stood.get(spot(p)) ?? []) : []
      if (!spans.length) return []
      // one stretch of seconds where two messages stand on it one after the other
      const merged: number[][] = []
      for (const [since, until] of [...spans].sort((one, other) => one[0] - other[0])) {
        const [x, y, last] = [share(since), share(until), merged[merged.length - 1]]
        if (last && x <= last[1]) last[1] = Math.max(last[1], y)
        else merged.push([x, y])
      }
      const turns = merged.flatMap(([x, y]) => [['none', x], ...(y < 1 ? [['url(#tritone-tip)', y]] : [])])
      if (merged[0][0] > 0) turns.unshift(['url(#tritone-tip)', 0])
      return [
        `<animate attributeName="${name}" ${timing} calcMode="discrete" values="${turns.map(([value]) => value).join(';')}" keyTimes="${turns.map(([, key]) => Number(key).toFixed(4)).join(';')}"/>`,
      ]
    })
    if (off.length) hides.set(key, off.join(''))
  }
  return [lines, packets, { tips, hides }]
}

/** How far from its middle what runs along a route reaches: a dot is 5.5 units, and its line 1.5. */
const DOT = 6
/**
 * How far from the box of a label the middle of a dot is when the dot counts as over the label: about half of the
 * dot is then on it. One that only touches the edge of a label, as a dot that lands just under the name of an actor
 * does on a map, is in plain sight and is none.
 */
const OVER = 3
/**
 * How near a label a dot that was over it still keeps its patch sheer, past its own reach, in the units of a label:
 * a few pixels of a screen. One that runs along an edge of a label, or turns beside it, would otherwise make the
 * patch come and go.
 */
const NEARBY = 6
/** How solid the patch of a label is while something runs under it, and the seconds it takes to get there and back. */
const SHEER = 0.35
const SOFTEN = 0.25
/**
 * How many points of its way, evenly apart, a dot is looked at, to say when it is under a label: on the longest route
 * of a large map two of them are less than the box of a label is tall apart.
 */
const FINE = 96
/**
 * The part of its seconds a dot has run once it is at each of `FINE` points of its way and at its end: `eased`, the
 * other way round. It is the same for every dot, and `crossed` is asked again at every size a label is written at.
 */
const PASSED = Array.from({ length: FINE + 1 }, (_, k) => 0.5 - Math.sin(Math.asin(1 - (2 * k) / FINE) / 3))

/**
 * What runs along a route passes under every label, so no dot ever covers a word. A label it passes under lets it
 * through: the patch of the label is `SHEER` for as long as the dot is under it, and solid before and after, on the
 * clock of the story as everything that moves is, so a picture shows it as a player does. The words stay as they
 * are, over the dot. This is, for each of `labels`, which are `size` times as large as the drawing has them, what
 * the animation of its patch says: how solid it is at each turn, and the part of the drawing each turn comes at. Or
 * nothing, where nothing runs under the label: a picture no dot crosses a label of is written as it was.
 *
 * A dot is under a label once about half of it is over the label, its middle within `OVER` of the box. From then
 * the patch is not told every time the dot crosses an edge: it is sheer for as long as the dot stays within `NEARBY`
 * of the label, from a little before it touched it to a little after it has left, so one that runs along an edge or
 * takes a turn beside the label does not make the patch come and go. One that only passes that near, and never over
 * the label, changes nothing: a dot that lands beside the name of an actor leaves the name as it is. And the patch
 * does not come back for a moment: where a dot leaves a label and one is under it again within two thirds of the time
 * a message takes to cross, the patch stays sheer between the two. That is the answer to a message on its way back,
 * from a label the message left in about the last quarter of its way: the message slows down to land and the answer
 * sets off slowly, so the two are that far apart in seconds, and never far on the drawing. The last dot to land stays
 * under the label it landed under until its step ends.
 */
export function crossed(labels: Label[], size: number, time: Clock, routes: Map<string, Route>, at: At) {
  const { steps, starts, wait, hop, rounds, motion, from, to, share } = time
  if (!motion) return []
  // each message that plays in the drawing: where its dot is at each of those points, the second it leaves, and the
  // one it goes at
  const runs = steps.flatMap((step, i) =>
    step.messages.flatMap((m, j) => {
      const a = starts[i] + wait + rounds[i][j] * hop
      if (a + hop <= from || a >= to) return []
      const r = routes.get(pair(m))!
      const way = sampled(r, at, m.from !== r.from)
      const dots = Array.from({ length: FINE + 1 }, (_, k) => along(way, k / FINE))
      return [{ dots, a, gone: Math.max(a + hop, stays(time, i, j)) }]
    }),
  )
  return labels.map((label) => {
    if (label.cls === 'pop') return undefined
    const [left, right, top, bottom] = boxOf(label).map((side) => side * size)
    const near = DOT + NEARBY * size
    // The seconds a dot stays near the label, each time one comes that near, from one point of its way to the next,
    // or to the second it goes at where its way ends: kept where the dot was over the label at one of those points
    const under = runs.flatMap(({ dots, a, gone }) => {
      const times: number[][] = []
      dots.forEach(([x, y], k) => {
        const far = Math.max(left - x, x - right, top - y, y - bottom)
        if (far > near) return
        // what has landed stands on the end of its line: under a label it keeps the patch sheer until it goes, and
        // beside one it is in plain sight, so the patch is solid again once it has landed
        const until = k < FINE ? a + PASSED[k + 1] * hop : far <= OVER ? gone : a + hop
        const [over, last] = [Number(far <= OVER), times.at(-1)]
        if (last?.[2] === k - 1) times[times.length - 1] = [last[0], until, k, last[3] || over]
        else times.push([a + PASSED[k] * hop, until, k, over])
      })
      return times.filter((time) => time[3])
    })
    // on screen with the label, and one stretch of seconds where two are less than two thirds of a crossing apart
    const spans: number[][] = []
    for (const [since, until] of under.sort((one, other) => one[0] - other[0])) {
      const [s, e] = [Math.max(since, label.a, from), Math.min(until, label.b, to)]
      const last = spans[spans.length - 1]
      if (s >= e) continue
      if (last && s - last[1] < (hop * 2) / 3) last[1] = Math.max(last[1], e)
      else spans.push([s, e])
    }
    if (!spans.length) return undefined
    // solid, then sheer from the second the dot comes to the one it goes, and solid again: to the end of the drawing
    // where the dot rests under the label
    const frames = [
      [from, 1],
      ...spans.flatMap(([s, e]) => [[s - SOFTEN, 1], [s, SHEER], [e, SHEER], ...(e < to ? [[e + SOFTEN, 1]] : [])]),
      [to, spans[spans.length - 1][1] < to ? 1 : SHEER],
    ]
    return [frames.map(([, solid]) => solid).join(';'), frames.map(([second]) => share(second).toFixed(4)).join(';')]
  })
}

/**
 * The caption of each step as a picture that loops names it under its scene, its number and its title: none for a
 * drawing of one step, or of a story of one. The frame of the picture is as wide as the longest of them.
 */
export const captions = ({ loop, steps }: Clock) =>
  loop && steps.length > 1
    ? steps.map((step, i) => clip(`${i + 1}/${steps.length}${step.title ? ` · ${step.title}` : ''}`, 48))
    : []

/** Each caption on screen while its step plays, in the middle of the picture at `x` and over its foot at `y`. */
export const named = (texts: string[], { starts, ends, within }: Clock, x: number, y: number) =>
  texts
    .map((text, i) =>
      within(starts[i], ends[i], pill({ text, cls: 'caption' }, `transform="translate(${n(x)},${n(y)})"`)),
    )
    .join('')

/**
 * What a camera is told of the step on screen (see `Play`). Its messages, each as the points the message passes, in
 * order: the foot of whoever sends it, its route, the foot of whoever gets it; a zone has no foot, and its route ends
 * on its edge. What each round holds: the two ends of each of its messages, an actor by its box in `boxes`, from the
 * top of its shape to under its name, with the notes and what springs up over it in this step, and a zone by the
 * point of its edge the route ends on, then the whole of every route of the round and the label of each message,
 * and some floor around them. And the part of the drawing its last shot shows: everyone who takes part in the step,
 * a zone from its plate to its title, with every label the step says and the whole of every route it plays on,
 * however far around that goes, and the same floor around them. A step nobody takes part in is the whole drawing,
 * `frame`.
 */
export function framing(
  { steps, k, rounds, starts, ends, wait, hop, span }: Clock,
  routes: Map<string, Route>,
  placed: Map<string, Floor>,
  at: At,
  boxes: Map<string, Box>,
  labels: Label[],
  frame: number[],
): Play {
  const cast = taking(steps[k])
  // what the step says, where its labels are when they are as large as the drawing has them
  const said = labels.filter(
    (label) => ['message', 'note', 'pop'].includes(label.cls) && label.a >= starts[k] && label.a < ends[k],
  )
  /** The part of the drawing that holds `held`, with floor around it: more over it, where a label may come. */
  const around = (held: Box[]) => {
    const [left, right, top, bottom] = [
      Math.min(...held.map((box) => box[0])) - 36,
      Math.max(...held.map((box) => box[1])) + 36,
      Math.min(...held.map((box) => box[2])) - 28,
      Math.max(...held.map((box) => box[3])) + 16,
    ]
    return [left, top, right - left, bottom - top]
  }
  const hops: number[][][][] = []
  const runs: number[][][][] = []
  const who: string[][] = []
  const playing: Box[][] = [] // what each round holds
  steps[k].messages.forEach((m, j) => {
    const r = routes.get(pair(m))!
    const foot = (id: string) => (placed.has(id) ? [at(...placed.get(id)!)] : [])
    const run = sampled(r, at, m.from !== r.from)
    const way = [...foot(m.from), ...run, ...foot(m.to)]
    const round = rounds[k][j]
    hops[round] = [...(hops[round] ?? []), way]
    runs[round] = [...(runs[round] ?? []), run]
    who[round] = [...(who[round] ?? []), m.from, m.to]
    playing[round] = [
      ...(playing[round] ?? []),
      ...way.map(([x, y]): Box => [x, x, y, y]),
      ...[m.from, m.to].flatMap((id) =>
        placed.has(id) ? [boxes.get(id)!, ...said.filter(({ over }) => over === id).map(boxOf)] : [],
      ),
    ]
  })
  // the label of a message is on screen from the second its round starts
  for (const label of said) {
    if (label.cls === 'message') playing[Math.round((label.a - starts[k] - wait) / hop)].push(boxOf(label))
  }
  const group: Box[] = [
    ...[...boxes].flatMap(([id, box]) => (cast.includes(id) ? [box] : [])),
    ...said.map(boxOf),
    ...hops.flat(2).map(([x, y]): Box => [x, x, y, y]),
  ]
  return {
    hops,
    runs,
    holds: playing.map(around),
    group: group.length ? around(group) : frame,
    who,
    cast,
    wait,
    hop,
    end: span,
  }
}

// The floor is one tile of its grid, repeated: a quarter of a cell from line to line, laid from a crossing, so the
// lines pass under the middle of every cell. Every story on a page draws the same tile. The <defs> are left open for
// the icons of a drawing, which closes them.
const [W, H] = [iso(CELL / 4, -CELL / 4)[0], iso(CELL / 4, CELL / 4)[1]]
/**
 * The tip of a route, which says which end a message goes to. An open tip tells a return from what goes even on a
 * still line with no label. Both use the line's stroke, and both are one size on a drawing, whatever the width of
 * their line: the thin line of a route has the tip the heavy line of a message will have, so nothing grows where a
 * message lands. The line ends inside its tip, 6 of 10 along it, which is what hides the square end of a line.
 */
export const TIP = [
  ['tip', 'M0,0L10,5L0,10z'],
  ['open', 'M0,0L10,5L0,10V7.5L5,5L0,2.5z'],
]
  .map(
    ([name, d]) =>
      `<marker id="tritone-${name}" viewBox="0 0 10 10" refX="6" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10" orient="auto-start-reverse"><path d="${d}"/></marker>`,
  )
  .join('')
/** The fade of a floor towards the edges of a picture, in bounding-box units: the same for every drawing of a page. */
export const FADE =
  '<radialGradient id="tritone-fade"><stop offset=".45" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>' +
  '<mask id="tritone-fade-mask" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#tritone-fade)"/></mask>'
/** The shadow of a shape: the ink, thickest under the middle of it and gone at its edge. */
const SHADE =
  '<radialGradient id="tritone-shade"><stop class="shade" offset=".35" stop-opacity=".3"/><stop class="shade" offset="1" stop-opacity="0"/></radialGradient>'
/** The open `<defs>` of a drawing on the floor: its tile, the tip of a route, the fade and the shadow of a shape. */
export const DEFS = `<defs><pattern id="tritone-grid" x="${(-W / 2).toFixed(3)}" width="${W.toFixed(3)}" height="${H.toFixed(3)}" patternUnits="userSpaceOnUse"><path class="grid" d="M0,${n(H / 2)}L${n(W / 2)},0L${n(W)},${n(H / 2)}L${n(W / 2)},${n(H)}Z"/></pattern>${TIP}${FADE}${SHADE}`

/**
 * A step of a story drawn, or all of them in a loop: the markup of the drawing and its frame, with what a player needs
 * besides to play it on a stage. Its SMIL animations are on the clock of the story: see `drawStory`.
 *
 * `place` says where each label that was written goes when a label is `size` times as large as the drawing has
 * it: the `style` of each, in the order they were written, which is the line of every label of a message, then
 * every label, and after the style of a label what the animation of its patch says there, which lets through what
 * runs under the label (see `crossed`). A player asks at every size its reader zooms through, and puts them on its
 * stage there, with nothing drawn again. `most` is how many times as large as the drawing has them a canvas may write
 * its labels: on the floor as large as no more names stand away from their shapes than at the drawing's own size, up
 * to twice as large, which the floor works out the first time it is asked, as only a canvas asks; on a flat map as
 * large as its names still stand on their cards. `ways` is its routes, for a player to
 * know each on its stage: see `wiring`. `feet` is where every actor of the story stands on the drawing, the point a
 * shape that comes or leaves grows from or shrinks into, whether it is on the stage at this step or not.
 */
export interface Drawing {
  viewBox: string
  body: string
  place: (size: number, large?: number) => string[][]
  play: Play
  ways: ReturnType<typeof wiring>
  most: number
  feet: Map<string, number[]>
  /** Whether it is a flat map, which the root of its drawing says with a class, `flat`, for the rules only a map has. */
  flat?: boolean
}

/**
 * What a story is on the floor whatever step is on screen, worked out once: where everyone stands and the shape each
 * is drawn with, the plates, every route, the names and the titles, the labels of every step as large as the drawing
 * has them, which give the frame, and what a camera holds of each actor and each zone. None of it changes from one
 * step of the story to another. It depends on the story and on where its actors stand, and of the view on all that is
 * not about a step: every link (`links`), the seconds of the story (`filmed`, `loop`, `motion`), the icons. What it
 * gives back draws a step over it, from a view that says the same of those: a player that draws step after step of
 * one story asks for it once, and again when one of them changes, as when an actor is dragged. The names and the
 * titles at another size than the drawing's are placed once for it, and kept until another is asked: a canvas writes
 * its labels at one size while its reader does not zoom.
 */
export function groundStory(story: Story, asked: StoryView = {}): (view?: StoryView) => Drawing {
  const time = clock(story, asked)
  const { steps, wait, hop, rounds, starts, ends, landed, flow } = time
  const placed = placeActors(story)
  const icons = asked.icons ?? new Map<string, FoundIcon>()
  const tones = tonesOf(story, icons)
  // each zone that has a plate, an outer one before the ones in it, with the four corners of its plate on the floor:
  // the far one, the right one, the one nearest the eye, the left one
  const rects = plates(story, placed)
  const cornered = (rect: number[]): Floor[] => {
    const [c0, r0, c1, r1] = rect.map((value) => value * CELL)
    return [
      [c0, r0],
      [c1, r0],
      [c1, r1],
      [c0, r1],
    ]
  }
  const zones = story.zones.flatMap((zone) =>
    rects.has(zone.id) ? [{ zone, corners: cornered(rects.get(zone.id)!) }] : [],
  )

  const { routes, seen, walks } = paths(steps, starts, placed, rects, { whole: asked.links, flow })
  // A story with flows plays each as a story of its own, a walk (see `walks`): an actor comes on the stage with the
  // first step of the flow that it takes part in, and is not there in a flow it has no part in. One that takes part in
  // no step is there from the first second, as in any story. Past `WHOLE` actors the story is a map, whose floor would
  // be nearly empty for a flow of a few of them: everyone is there in every flow, and whoever has not taken part in it
  // yet is dimmed, with the routes it has not used, as on a flat map. A story with no flows is one walk
  const mapped = Boolean(story.flows) && story.actors.length > WHOLE
  /** The second `id`, an actor or a zone, comes on the stage at in walk `f`. */
  const comes = (id: string, f: number) => (mapped ? 0 : (walks[f].seen.get(id) ?? (seen.has(id) ? Infinity : 0)))
  const outer = new Map(story.zones.map((zone) => [zone.id, zone.in]))
  // how many zones `zone` is in, itself among them
  const depth = (zone?: string): number => (zone ? 1 + depth(outer.get(zone)) : 0)
  // zone → second of the story it comes on the stage at, in each walk: that of the first of its actors, its own or
  // those of a zone in it, to come. Before it nothing would stand on its plate
  const came = walks.map(({ seen: met }, f) => {
    const came = new Map<string, number>()
    for (const actor of story.actors) {
      for (let zone = actor.zone; zone; zone = outer.get(zone)) {
        came.set(zone, Math.min(came.get(zone) ?? Number.POSITIVE_INFINITY, comes(actor.id, f)))
      }
    }
    // Or that of the first message to it or from it, when that is sooner: a message lands on something. It then
    // comes with its title and nobody on it, and the zones around it come with it, as they do with an actor in it
    for (const [id, second] of met) {
      for (let zone = outer.has(id) ? id : undefined; zone; zone = outer.get(zone)) {
        came.set(zone, Math.min(came.get(zone)!, second))
      }
    }
    return came
  })
  // zone → the second it answers at in each step that has a message to it or from it, where it has: as the first of
  // them lands on its edge or leaves it. When that landing ends the step, the answer comes with the whole line,
  // a hundredth of a hop before the end (see `playing`), so both stay in the frame the player holds
  const answers = new Map<string, number[]>()
  steps.forEach((step, i) => {
    step.messages.forEach((m, j) => {
      const leaves = starts[i] + wait + rounds[i][j] * hop
      for (const [id, at] of [
        [m.from, leaves],
        [m.to, Math.min(leaves + hop, ends[i] - hop / 100)],
      ] as const) {
        if (!rects.has(id)) continue
        const seconds = answers.get(id) ?? []
        seconds[i] = Math.min(seconds[i] ?? Number.POSITIVE_INFINITY, at)
        answers.set(id, seconds)
      }
    })
  })

  // The plate of a zone is as large as who stands on it asks, at each step of each walk: the rectangle around those of
  // its actors that have come, and around the plates of the zones in it. A zone that opens with one of its five actors
  // is then no empty floor, and its plate grows as the others come. A zone a message went to or left is whole from
  // that step on, with every zone in it: the route of that message ends on the edge of the whole plate. The routes
  // themselves go around the whole plates at every step, so no line moves when a plate grows
  const zoned = new Map(story.actors.map((actor) => [actor.id, actor.zone]))
  const whole = (zone: string | undefined, f: number, i: number): boolean =>
    zone !== undefined && ((walks[f].seen.get(zone) ?? Infinity) <= starts[i] || whole(outer.get(zone), f, i))
  const fitted = walks.map((_, f) =>
    steps.map((_, i) =>
      plates(story, new Map([...placed].filter(([id]) => comes(id, f) <= starts[i] || whole(zoned.get(id), f, i)))),
    ),
  )

  // back to front: the actor nearest the eye is drawn last
  const actors = [...story.actors].sort((a, b) => {
    const [pa, pb] = [placed.get(a.id)!, placed.get(b.id)!]
    return pa[0] + pa[1] - (pb[0] + pb[1])
  })
  // a shape is drawn further from the corner of the floor, its place over `SMALL`, then all of it made `SMALL` times as
  // large: it stands where its actor does. The plinth of an icon has its card. `boxes` are the shapes as the screen
  // has them
  const drawn = story.actors.map((actor) => {
    const [u, v] = placed.get(actor.id)!
    const kind = kindOf(actor.kind, icons)
    return kind.draw(u / SMALL, v / SMALL) + (kind === PLINTH ? card(u / SMALL, v / SMALL, icons.get(actor.kind)!) : '')
  })
  const boxes = drawn.map((markup) => bounds(markup).map((value) => value * SMALL))
  const feet = story.actors.map((actor) => iso(...placed.get(actor.id)!))

  // The names and the titles at a size: the names are on the stage at every step and are placed once for it, and the
  // titles once for each size the plates take (see `fitted`). Those of the last size asked are kept
  type Fit = Map<string, number[]>
  let lasting: { size: number; shapes: Box[]; names: Label[]; titles: (fit: Fit) => Label[] } | undefined
  const stand = (size: number) => {
    if (lasting?.size !== size) lasting = { size, ...standing(size) }
    return lasting
  }
  const standing = (size: number) => {
    // A shape as a label sees it: the box it is drawn in, down to where its name goes under it, so that no label
    // slips between the two. One drawn in a way `bounds` cannot read has no box, and a label may lie over it.
    const shapes = boxes.map(([left, right, top], i): Box => {
      return [left / size, right / size, top / size, (feet[i][1] + UNIT * 0.98 * SMALL - 3) / size]
    })
    // A name stands under its own shape, right against it, and makes room for the other shapes and for the names
    // before it: the actors stand as far apart as short names of the drawing's own size need, and a long one, or
    // one a canvas shows larger, would lie over the shape beside it. A name and a title are on the stage at every
    // step, and make room for where any message meets the edge of a plate: see `edges`
    const under: Box[] = steps.flatMap((step) => edges(step, routes, rects, iso, size))
    const names = story.actors.map((actor, i) => {
      const [left, right, top, bottom] = shapes[i]
      return settle(
        under,
        {
          x: feet[i][0] / size,
          y: bottom + 11,
          text: clip(actor.label, 24),
          cls: 'name',
          actor: actor.id,
          // it comes with its actor, which `lay` says
          a: 0,
          b: Infinity,
        },
        shapes.map((box, j): Box => (j === i ? [left, right, top, bottom - 4] : box)),
      )
    })
    // The title of a zone stands under the corner of its plate nearest the eye, where the plate is as large as `fit`
    // has it, and makes room as a name does. It comes with its zone, and stays. A zone with no name, as a box of
    // Mermaid may be, has its plate and no title. The titles of the plates of a step are placed once
    const headed = new Map<Fit, Label[]>()
    const titles = (fit: Fit) => {
      if (!headed.has(fit)) {
        const titles = story.zones
          .filter((zone) => zone.label && fit.has(zone.id))
          .map((zone): Label => {
            const [x, y] = iso(...cornered(fit.get(zone.id)!)[2])
            return {
              x: x / size,
              y: y / size + 15,
              text: clip(zone.label, 24),
              cls: 'zone',
              // it comes with its zone, which `lay` says
              a: 0,
              b: Infinity,
              tone: zone.tone,
              icon: icons.get(zone.icon ?? ''),
              zone: zone.id,
              answers: answers.get(zone.id),
            }
          })
        // They are placed from the deepest zone out, and written in the order of the zones: where the title of a zone
        // meets the title of the zone it is in, at a corner the two plates share, the inner one keeps its place by its
        // own plate, and the outer one, whose plate goes on past that corner, makes room
        // and each time around what the names took, which `settle` adds a label to as it places it
        const taken = [...under]
        for (const title of [...titles].sort((a, b) => depth(b.zone) - depth(a.zone))) settle(taken, title, shapes)
        headed.set(fit, titles)
      }
      return headed.get(fit)!
    }
    return { shapes, names, titles }
  }
  /**
   * How many names stand away from their shapes when the labels are `size` times as large as the drawing has them: a
   * name stands by its shape while its box touches the box of the shape, no further from it than `TOUCH`, and one
   * that had to go further has nothing to say whose it is.
   */
  const away = (size: number) => {
    const { shapes, names } = lasting?.size === size ? lasting : standing(size)
    return names.filter((name, i) => {
      const [[left, right, top, bottom], shape] = [boxOf(name), shapes[i]]
      const [x, y] = [Math.max(0, shape[0] - right, left - shape[1]), Math.max(0, shape[2] - bottom, top - shape[3])]
      return Math.hypot(x, y) > TOUCH
    }).length
  }
  // see `most` of a drawing: worked out once, the first time a canvas asks
  let roomy: number | undefined
  const most = () => {
    if (roomy === undefined) {
      const own = away(1)
      roomy = LARGER.find((size) => away(size) <= own) ?? 1
    }
    return roomy
  }

  /**
   * Every label and where it goes, in the order they are written: the names under the shapes, the titles of the
   * zones, then for each step the labels of its messages, each near the middle of its route and over no shape, and
   * its notes, each over its actor. Only one step is on screen at a time, so a step's labels make room for the names
   * and the titles on the stage at that step and for each other, and for nothing else; `only` names the one step that
   * is asked for. All of it is counted in the units of a label, `size` of the drawing's: to a label twice as large
   * the drawing is half as large, and its own box, its rows and how far it looks for a place are what they are at any
   * size.
   */
  const lay = (size: number, only?: number) => {
    const { shapes, names, titles } = stand(size)
    const said = steps.flatMap((step, i) => {
      if ((only ?? i) !== i) return []
      // An actor that comes at a later step takes no room yet: neither its shape nor its name. Nor does the title of
      // a zone that comes later. A label of this step is gone before that title comes, and when the reader steps back
      // here the title goes at once, as a name does: the two are never on the stage together, and the label may
      // stand nearer its route. Where a message of the step meets the edge of a plate is taken too: see `edges`
      const here = story.actors.map((actor) => comes(actor.id, flow[i]) <= starts[i])
      const taken = [
        ...[
          ...names.filter((_, actor) => here[actor]),
          ...titles(fitted[flow[i]][i]).filter(({ zone }) => came[flow[i]].get(zone!)! <= starts[i]),
        ].map(boxOf),
        ...edges(step, routes, rects, iso, size),
      ]
      const around = shapes.filter((_, actor) => here[actor])
      const ways = played(step, routes, iso, size)
      return [
        ...voiced(step).map(({ m, j, side, text }) => {
          const [x, y] = wanted(routes.get(pair(m))!, m, iso, side)
          const [a, b] = [starts[i] + wait + rounds[i][j] * hop, ends[i]]
          const label = {
            x: x / size,
            y: y / size - 22,
            text: clip(text),
            cls: 'message',
            a,
            b,
            way: signOf(m, story.entries, tones).way,
            marks: m.marks,
          }
          return settle(taken, label, around, ways)
        }),
        ...step.notes.map((note) => {
          const [u, v] = placed.get(note.actor)!
          const actor = story.actors.find((candidate) => candidate.id === note.actor)!
          const [x, y] = iso(u, v, kindOf(actor.kind, icons).top * SMALL)
          const [a, b] = [starts[i], ends[i]]
          const over = note.actor
          const { marks } = note
          return settle(taken, { x: x / size, y: y / size - 24, text: clip(note.text), cls: 'note', a, b, over, marks })
        }),
        // what springs up stands over its actor as a note does, and over the note when there is one
        ...step.pops.map((pop) => {
          const actor = story.actors.find((candidate) => candidate.id === pop.actor)!
          const [x, y] = iso(...placed.get(pop.actor)!, kindOf(actor.kind, icons).top * SMALL)
          const [a, b] = [landed(i, pop.after), ends[i]]
          const over = pop.actor
          return settle(taken, { x: x / size, y: y / size - 28, text: clip(pop.text, 8), cls: 'pop', a, b, over })
        }),
      ]
    })
    // A name comes with its actor and the title of a zone with its plate, in the walk of the step asked for, by the
    // plate as that step has it. A picture that loops has each place a title stands at in turn, from the step its
    // plate takes that size to the step it takes another
    const f = flow[only ?? 0]
    const heads: Label[] = []
    const last = new Map<string, Label>()
    steps.forEach((_, i) => {
      if (only === undefined ? flow[i] !== f : i !== only) return
      for (const title of titles(fitted[f][i])) {
        const run = last.get(title.zone!)
        if (run?.x === title.x && run.y === title.y) continue
        const next = { ...title, a: run ? starts[i] : came[f].get(title.zone!)! }
        if (run) run.b = starts[i]
        last.set(title.zone!, next)
        heads.push(next)
      }
    })
    return [
      ...actors.map((actor) => ({ ...names[story.actors.indexOf(actor)], a: comes(actor.id, f) })),
      ...heads,
      ...said,
    ]
  }
  // The frame is that of labels as large as the drawing has them, whatever their size: it is what fits the drawing
  // in its place, so the size of a label on the screen cannot be what decides it. The labels of every step are in it,
  // so it is the same at every step. `lay` gives the titles of the zones as one walk has them, the first: the frame
  // holds those of every walk, since a zone may come in a later flow alone, and its title stands at the foot
  const labels = lay(1)
  // each once a place: a plate that stands still through 800 steps has one title, and every step handed its own to
  // the `Math.max` below, more arguments than Node takes in one call
  const heads = new Map<string, Label>()
  steps.forEach((_, i) => {
    for (const title of stand(1).titles(fitted[flow[i]][i])) heads.set(`${title.zone} ${title.x} ${title.y}`, title)
  })
  const framed = [...labels, ...heads.values()]

  // the frame, from where the actors stand
  const spots = [...placed.values()]
  const corners = spots.flatMap(([u, v]) => [
    iso(u - 0.8, v + 0.8),
    iso(u + 0.8, v - 0.8),
    iso(u, v, 2.1),
    iso(u + 0.8, v + 0.8),
  ])
  // every turn of a route and every corner of a plate is in the frame too: they lie on the floor, so they need less
  // room under them than a shape
  const lying = [...[...routes.values()].flatMap((r) => r.path), ...zones.flatMap(({ corners }) => corners)].map((p) =>
    iso(...p),
  )
  const ys = corners.map((c) => c[1])
  // The frame is as wide as what is drawn in it and no wider, so the drawing is as large as its place allows: the
  // shapes, the routes, the plates, and every label a step shows, each from its middle to both of its ends
  const xs = [
    ...corners.map((c) => c[0]),
    ...lying.map(([x]) => x),
    ...framed.flatMap(({ x, text, icon }) => [x - width(text, icon) / 2, x + width(text, icon) / 2]),
  ]
  // as an image a step is named under the scene: the frame is at least as wide as the longest of those names
  const titled = captions(time)
  const spare =
    Math.max(0, Math.max(0, ...titled.map((caption) => width(caption))) - Math.max(0, ...xs) + Math.min(0, ...xs)) / 2
  const [x0, x1] = [Math.min(0, ...xs) - 20 - spare, Math.max(0, ...xs) + 20 + spare]
  const [y0, y1] = [
    // and as tall as its highest label asks: one that moved up for another keeps 12 units over its box
    Math.min(0, ...ys, ...lying.map(([, y]) => y), ...framed.map(({ y }) => y + 17)) - 40,
    // and a label that found its place under a route keeps as much under its box. The title of a zone stands at the
    // foot of the drawing: it keeps the room to be twice as large there, as a canvas on a phone writes it
    Math.max(0, ...ys, ...lying.map(([, y]) => y - 60), ...framed.map(({ y, cls }) => y - (cls === 'zone' ? 21 : 47))) +
      70 +
      (time.loop ? 44 : 0),
  ]
  const frame = [x0, y0, x1 - x0, y1 - y0]

  // What every step draws as it is, each from its second on: the outline of each plate, the line of each route, and
  // each actor, its shadow and its shape with its contour, its icons
  const outlines = zones.map(({ zone, corners }) => ({ zone, d: `M${through(corners, iso)}Z` }))
  const traced = [...routes].map(([key, r]) => ({ key, markup: line(r, '', iso) }))
  const tokens = actors.map((actor) => {
    const [u, v] = placed.get(actor.id)!
    const i = story.actors.indexOf(actor)
    const [x, y] = iso(u, v)
    const kind = kindOf(actor.kind, icons)
    // the shadow is the ground a shape stands on: under the middle of it, and a little wider than its foot
    const shadow = `<ellipse class="shadow" cx="${n(x)}" cy="${n(y + 2)}" rx="${n(UNIT * 1.08)}" ry="${n(UNIT * 0.62)}"/>`
    // the contour: the shape once more under itself, with a heavy line, less the marks, which are no edge of it
    const rim = contour(drawn[i])
    // An icon is written apart from the shape, after it: neither its contour nor its box, which a label keeps clear
    // of, has anything of it. The icon a kind is the name of stands on the card of its plinth, whose top is the top of
    // the shape: 36 units wide as the screen has it, and the icon 4.5 inside its edges. The one written with `icon` is
    // a badge, upright on a round plate in the upper right corner of the box of the shape, as a sticker
    const [, right, top] = boxes[i]
    const standing = kind === PLINTH ? use(icons.get(actor.kind)!, x - 13.5, top + 4.5, 27) : ''
    const worn = icons.get(actor.icon ?? '')
    const badge = worn
      ? `<g class="badge"><circle class="back${own(worn)}" cx="${n(right - 12)}" cy="${n(top + 12)}" r="12"/>${use(worn, right - 20, top + 4, 16)}</g>`
      : ''
    return {
      id: actor.id,
      markup: `<g class="token k-${tones.get(actor.id)}" data-actor="${esc(actor.id)}">${shadow}<g transform="scale(${SMALL})">${rim}${drawn[i]}</g>${standing}${badge}</g>`,
    }
  })

  // the camera holds each actor from the top of its shape to under its name, as wide as the wider of the two, and a
  // zone as its plate and its title, where it has one. The names are the first labels, in the order the shapes are
  // drawn in
  const held = new Map([
    ...story.actors.map((actor, i): [string, Box] => {
      const [left, right, top] = boxes[i]
      const name = boxOf(labels[actors.indexOf(actor)])
      const foot = iso(...placed.get(actor.id)!)[1] + UNIT * 0.98 * SMALL + 22
      return [
        actor.id,
        [Math.min(left, name[0]), Math.max(right, name[1]), Math.min(top, name[2]), Math.max(foot, name[3])],
      ]
    }),
    ...zones.map(({ zone, corners }): [string, Box] => {
      const [xs, ys] = [0, 1].map((axis) => corners.map((corner) => iso(...corner)[axis]))
      // the box of its title, where the plate is whole, or one that holds nothing: the plate alone
      const title = labels.filter((label) => label.zone === zone.id).at(-1)
      const [left, right, top, bottom] = title ? boxOf(title) : [Infinity, -Infinity, Infinity, -Infinity]
      return [zone.id, [Math.min(left, ...xs), Math.max(right, ...xs), Math.min(top, ...ys), Math.max(bottom, ...ys)]]
    }),
  ])
  const ways = wiring(routes, iso)
  const footing = new Map(story.actors.map((actor, i) => [actor.id, feet[i]]))
  // On a map, the ring on the floor around each actor that takes part in the step on screen, a little wider than its
  // shadow, where a flat map draws the card of the actor once more
  const rings = mapped
    ? new Map(
        story.actors.map((actor, i) => [
          actor.id,
          `<ellipse class="ring" cx="${n(feet[i][0])}" cy="${n(feet[i][1] + 2)}" rx="${n(UNIT * 1.3)}" ry="${n(UNIT * 0.75)}"/>`,
        ]),
      )
    : new Map<string, string>()

  return (view = asked) => {
    const time = clock(story, view)
    const { loop, k, within, dim } = time
    const size = view.labels ?? 1
    const only = loop ? undefined : k
    // a step is drawn with the names and the titles of its own walk: see `lay`
    const shown = size === 1 && loop ? labels : lay(size, only)
    // and with who has taken part in it, and the routes it has used, from then on
    const walk = walks[flow[k]]
    // On a map, the second each actor stands out from, once it has taken part in the walk. With every link, or in a
    // story nobody takes part in, from the first
    const lights = (id: string) => (asked.links || !seen.size ? 0 : (walk.seen.get(id) ?? Number.POSITIVE_INFINITY))

    // The floor, in the frame and fading towards its edges; a canvas shows more than the frame, so there it is laid
    // far past it, and the stage is what ends it.
    const far = view.endless ? 20000 : 0
    const floor = `<rect class="floor" x="${n(x0 - far)}" y="${n(y0 - far)}" width="${n(x1 - x0 + far * 2)}" height="${n(y1 - y0 + far * 2)}" fill="url(#tritone-grid)"${far ? '' : ' mask="url(#tritone-fade-mask)"'}/>`

    // From the floor up: the plates of the zones, an outer one under those in it, the routes, over them those of the
    // step that is playing, then the shapes. A shape hides the end of a line that reaches it from behind, the heavy
    // line of a message and its tip as the thin one of its route: no line is ever drawn over an actor. Then what
    // moves, which the eye follows, over the shapes and under every label: no dot covers a word, and the patch of a
    // label lets through the one that runs under it (see `crossed`). Then the line of each label that is far from its
    // route, and over those every label, so no line crosses a word. A zone is a place: its plate comes with the first
    // of its actors, or with the first message to it or from it, as its title does, and stays. A plate answers a
    // message that goes to it or leaves it: its edge is drawn again over it, stronger, from the second the message
    // lands on it or leaves it to the end of the step, and so is the patch of its title. Each icon the drawing shows
    // is written before all of it, once, in its <defs>. A map has everyone on the stage from the first frame, every
    // plate and every route, and dims who has not taken part yet with its name, and a route no message has used; who
    // takes part in the step stands in a ring on the floor, under the shapes
    let body = `${mapped ? `<style>${ringCss}</style>` : ''}${DEFS}${symbols(icons)}</defs>${floor}`
    for (const { zone, d } of outlines) {
      // the plate as large as the step has it (see `fitted`), and in a picture that loops each size it takes in turn
      let [last, since] = ['', came[flow[k]].get(zone.id)!]
      const plate = (d: string, until: number) =>
        d &&
        within(
          since,
          until,
          `<path class="plate${zone.tone ? ` k-${zone.tone}` : ''}" data-zone="${esc(zone.id)}" d="${d}"/>`,
        )
      steps.forEach((_, i) => {
        const rect = (loop || i === k) && fitted[flow[k]][i].get(zone.id)
        const now = rect ? `M${through(cornered(rect), iso)}Z` : last
        if (now === last) return
        body += plate(last, starts[i])
        if (last) since = starts[i]
        last = now
      })
      body += plate(last, Infinity)
      body += (answers.get(zone.id) ?? []).map((at, i) => within(at, ends[i], `<path class="edge" d="${d}"/>`)).join('')
    }
    // the thin line of a route has no tip at an end a message stands on, and that tip goes into the end as it lands
    const [lines, packets, { tips, hides }] = playing(time, routes, iso, story.entries, view.stream, tones)
    for (const { key, markup } of traced) {
      const used = walk.used.get(key) ?? Number.POSITIVE_INFINITY
      const thin = hides.has(key) ? markup.replace('/>', `>${hides.get(key)}</path>`) : markup
      body += mapped ? dim(used, thin) : within(used, Infinity, thin)
    }
    body += tips + lines
    steps.forEach((step, i) => {
      for (const id of new Set(taking(step))) if (rings.has(id)) body += within(starts[i], ends[i], rings.get(id)!)
    })
    for (const { id, markup } of tokens)
      body += mapped ? dim(lights(id), markup) : within(comes(id, flow[k]), Infinity, markup)

    // a stream is under a label at every second, and comes out from under it as a thing that passes under does
    const dips = (laid: Label[], size: number) => (view.stream ? [] : crossed(laid, size, time, routes, iso))
    // on a map a name is dimmed with its actor: the names are the first labels, in the order of the shapes
    const dimmed = mapped ? (i: number) => (i < actors.length ? lights(actors[i].id) : 0) : undefined
    body +=
      packets + write(shown, time, view.labels, dips(shown, size), dimmed) + named(titled, time, (x0 + x1) / 2, y1 - 26)

    return {
      viewBox: frame.map((value) => value.toFixed(0)).join(' '),
      body,
      play: framing(time, routes, placed, iso, held, labels, frame),
      place: (size) => {
        const laid = lay(size, only)
        return places(laid, size, time, dips(laid, size))
      },
      ways,
      feet: footing,
      get most() {
        return most()
      },
    }
  }
}

/**
 * The story as SVG markup, for one step or as an endless loop of all of them. Pure: same input, same string.
 * Everything that appears, moves or leaves does so with SMIL animations on one shared clock, so the SVG plays
 * on its own, with no script, wherever an image can go. It is a step drawn over the story worked out for it alone:
 * see `groundStory`, which a player keeps from one step to the next.
 */
export const drawStory = (story: Story, view: StoryView = {}) => groundStory(story, view)(view)

/** A complete, self-styled `<svg>` of the story: of `drawing`, for whoever drew it to keep something of it. */
export function renderStory(
  story: Story,
  view: StoryView = {},
  drawing = drawStory(story, view),
  frame?: readonly number[],
): string {
  const { viewBox, body } = drawing
  // an intrinsic size, for when the file is used as an image; in a page the stylesheet makes it fluid. A frame of a
  // film has the size of the film, whatever part of the drawing it shows
  const [x, y, ...size] = viewBox.split(' ')
  const [width, height] = frame ?? size
  // an image cannot see the page it lands on: without its own paper its ink may be drawn on a page of the same colour.
  // The paper of a frame of a film reaches its corners
  const paper = view.paper
    ? `<rect class="paper" x="${x}" y="${y}" width="${size[0]}" height="${size[1]}"${frame ? '' : ' rx="16"'}/>`
    : ''
  // the rules of the plates come with the zones, those of a plate that answers with a message to a zone, those of
  // icons with icons, that of the entries of the legend with a message that carries one, and those of every link at
  // once and of a stream with a view that asks for it: a story with none of them is drawn as it was before there were
  // any. Those two name the drawing that carries them, by a class of its own, since a drawing in a page is one of
  // several, and a rule of one would be a rule of all
  const aims = story.steps.some((step) => taking(step).some((id) => story.zones.some((zone) => zone.id === id)))
  const carries = story.steps.some((step) => step.messages.some((m) => m.carries))
  // and the stroke of a marker with a label that has marked words, or a road, whose cards may have some
  const marks = story.road || story.steps.some((step) => [...step.messages, ...step.notes].some((said) => said.marks))
  const css =
    storyCss +
    (view.loop && !story.road && !view.stream ? stillCss : '') +
    (story.zones.length ? zoneCss : '') +
    (aims ? answerCss : '') +
    (view.icons?.size ? iconCss : '') +
    (carries ? entryCss : '') +
    (marks ? markCss : '') +
    (view.links ? linksCss : '') +
    (view.stream ? streamCss : '')
  return `<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene${drawing.flat ? ' flat' : ''}${view.links ? ' links' : ''}${view.stream ? ' streams' : ''}${story.road ? ' road' : ''}" viewBox="${viewBox}" width="${width}" height="${height}" role="img" aria-label="${esc(story.title)}"><style>${css}</style>${paper}${body}</svg>`
}

/**
 * How a story is seen: where each of its actors stands, its drawing, and the way from a point of the floor to the
 * drawing and back. A player is handed one: `isometric`, the floor seen at an angle, unless the story was asked for
 * flat, which `flat/` sees from straight above. The cells are the same in both: only where an actor with no `at`
 * stands, and how the floor is drawn, are each one's own. The way to the drawing, `of`, is that of the drawing of
 * `story`, where it has one of its own: a flat map draws the rows and the columns nobody stands on thinner, or as wide
 * as the routes along them ask, so its way changes with where its actors stand. It is asked for once for all the
 * points of a drawing, with the cells that drawing was told to keep whole: see `kept` of a view.
 *
 * A drawing is a step drawn over what the story is on it whatever step is on screen, `ground`: where everyone stands,
 * the plates, every route, the names, the frame. `draw` works that out for the one step it draws; `ground` works it out
 * once, and gives back what draws any step over it, which a player keeps from one step to the next: see `groundStory`.
 */
export interface Projection {
  place: (story: Story) => Map<string, Floor>
  ground: typeof groundStory
  draw: typeof drawStory
  of: (
    story?: Story,
    kept?: number[][],
  ) => {
    at: (u: number, v: number) => [x: number, y: number]
    under: (x: number, y: number) => [u: number, v: number]
  }
}
// the floor is the same for every story, and `iso` takes a height where a way is handed two numbers
const angled = { at: (u: number, v: number) => iso(u, v), under: floorAt }
export const isometric: Projection = { place: placeActors, ground: groundStory, draw: drawStory, of: () => angled }

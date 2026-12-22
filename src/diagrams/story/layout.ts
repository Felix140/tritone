import type { Actor, Floor, Story } from './types'

/** Distance between two neighbouring floor cells, in grid units. */
export const CELL = 3.1
/** How far from an actor's centre a route starts and ends: just outside its footprint. */
const CLEAR = 0.95

/** How many steps one staircase reaches before another starts below it: as many actors, where no zone takes room. */
const FLIGHT = 6
/** How far a plate reaches past what is on it, in cells: halfway to the next cell. */
const MARGIN = 0.5

/**
 * Where each actor stands. Without `at`, actors climb a staircase in the order they are declared: one step to the
 * upper right, one to the lower right. On screen that reads left to right, and neighbours share a floor axis, so
 * the route between them is one straight line along the grid. More than `FLIGHT` of them make as many staircases
 * as keep each one that short, all about as long, one below the other: a long story reads as lines of a page do,
 * and its drawing has the shape of a screen and not of a ribbon. Two cells of floor are left between two
 * staircases, for the routes that join them.
 *
 * The actors of a zone are declared together, so they are neighbours on a staircase, and the rectangle of the floor
 * around them holds no other step of it: that is the plate of the zone. What a zone needs is room. Where a zone
 * opens or closes a step is left empty, and an actor takes the first step from there where every zone still holds,
 * as `misplaced` says. A staircase is as long as it reaches, plates and empty steps counted, and never ends inside
 * a zone: a zone longer than the others makes every staircase longer. The next one starts as much lower again as
 * keeps its plates and its actors off the plates above it.
 */
export function placeActors(story: Story): Map<string, Floor> {
  const zones = new Map(story.zones.map((zone) => [zone.id, zone]))
  // what an actor stands among on a staircase: the zone around all those it is in, or itself
  const unit = (actor: Actor) => {
    let zone = actor.zone
    while (zone && zones.get(zone)!.in) zone = zones.get(zone)!.in
    return zone ?? actor.id
  }
  // Measure the staircases first. Only once we know how far down one starts can we skip its taken cells.
  // Keep the gaps between actors, including those a plate needs, after every step we skip.
  const reserved = new Set(story.actors.flatMap((actor) => (actor.at ? [String(actor.at)] : [])))
  const stand = (steps: Map<string, number>, below = 0, skip = false) => {
    const placed = new Map<string, Floor>()
    let extra = 0
    for (const [id, step] of steps) {
      for (; ; extra++) {
        const col = Math.floor((step + extra) / 2) + below
        const row = below - Math.ceil((step + extra) / 2)
        if (skip && reserved.has(`${col},${row}`)) continue
        placed.set(id, [col * CELL, row * CELL])
        break
      }
    }
    return placed
  }
  // the actors with no `at`, a run of them for each zone on the floor and one for each actor in none
  const runs: Actor[][] = []
  story.actors.forEach((actor) => {
    if (actor.at) return
    const last = runs.at(-1)
    if (last && unit(last[0]) === unit(actor)) last.push(actor)
    else runs.push([actor])
  })
  // How far a staircase reaches to the right, in steps: past its last actor, or past the right corner of a plate
  const reach = (steps: Map<string, number>) =>
    Math.max(...steps.values(), ...Array.from(plates(story, stand(steps)).values(), ([, r0, c1]) => c1 - r0)) + 1
  // The step of each of them on staircases that reach `length` steps, or further for a zone that does not fit on
  // one, and how far the last one reaches. A run that would take a staircase further starts the next one, unless it
  // is the first on it
  const climb = (length: number) => {
    const flights = [new Map<string, number>()]
    let [next, before] = [0, undefined as Actor | undefined]
    const take = (run: Actor[]) => {
      for (const actor of run) {
        // where a zone opens or closes, a step is left empty: a plate does not end at the foot of an actor
        if (before && actor.zone !== before.zone) next++
        while (misplaced(story, stand(flights.at(-1)!.set(actor.id, next)))) next++
        next++
        before = actor
      }
    }
    for (const run of runs) {
      const alone = !flights.at(-1)!.size
      take(run)
      if (alone || reach(flights.at(-1)!) <= length) continue
      for (const actor of run) flights.at(-1)!.delete(actor.id)
      flights.push(new Map())
      ;[next, before] = [0, undefined]
      take(run)
    }
    return { flights, length: runs.length ? reach(flights.at(-1)!) : 0 }
  }
  // as many staircases as the whole length asks for, each as short as that many can be: a zone that does not fit
  // makes them all longer, not one more
  const { length } = climb(Number.POSITIVE_INFINITY)
  const most = Math.max(1, Math.ceil(length / FLIGHT))
  let fit = Math.ceil(length / most)
  let { flights } = climb(fit)
  while (flights.length > most) ({ flights } = climb(++fit))
  const placed = new Map<string, Floor>()
  let below = -2
  for (const steps of flights) {
    below += 2
    let flight = stand(steps, below, true)
    while (misplaced(story, new Map([...placed, ...flight]))) flight = stand(steps, ++below, true)
    for (const [id, spot] of flight) placed.set(id, spot)
  }
  return new Map(
    story.actors.map((actor): [string, Floor] => [
      actor.id,
      actor.at ? [actor.at[0] * CELL, actor.at[1] * CELL] : placed.get(actor.id)!,
    ]),
  )
}

/**
 * The plate of each zone: the rectangle of the floor it lies on, in cells, as its first column and row, then its
 * last ones. It reaches `MARGIN` past each actor of the zone that stands in `placed`, and past each plate of a zone
 * in it. A zone with nobody on it has no plate.
 */
export function plates(story: Story, placed: Map<string, Floor>) {
  const rects = new Map<string, number[]>()
  // a zone is opened after the one it is in: taken from the last, the plates in a zone are there before its own
  for (const zone of [...story.zones].reverse()) {
    const inside = [
      ...story.actors
        .filter((actor) => actor.zone === zone.id && placed.has(actor.id))
        .map((actor) => {
          const [col, row] = placed.get(actor.id)!.map((value) => Math.round(value / CELL))
          return [col, row, col, row]
        }),
      ...story.zones
        .filter((child) => child.in === zone.id && rects.has(child.id))
        .map((child) => rects.get(child.id)!),
    ]
    if (!inside.length) continue
    rects.set(
      zone.id,
      [0, 1, 2, 3].map((side) =>
        side < 2
          ? Math.min(...inside.map((rect) => rect[side])) - MARGIN
          : Math.max(...inside.map((rect) => rect[side])) + MARGIN,
      ),
    )
  }
  return rects
}

/**
 * What breaks the zones of a story where the actors of `placed` stand, as two ids: an actor that stands on the
 * plate of a zone it is not in, with that zone, or else a zone whose plate lies on another or touches it, neither
 * being in the other, with that other. Nothing when every actor of a zone stands on its plate and no other actor
 * does, and two plates are one inside the other, or apart with floor between them.
 */
export function misplaced(story: Story, placed: Map<string, Floor>): [string, string] | undefined {
  const rects = plates(story, placed)
  const zones = new Map(story.zones.map((zone) => [zone.id, zone]))
  // whether what is in `zone`, the innermost zone it is in, is in `outer` too
  const within = (outer: string, zone?: string) => {
    for (; zone; zone = zones.get(zone)!.in) if (zone === outer) return true
    return false
  }
  const laid = story.zones.filter((zone) => rects.has(zone.id))
  for (const actor of story.actors) {
    const spot = placed.get(actor.id)
    if (!spot) continue
    const [col, row] = spot.map((value) => Math.round(value / CELL))
    for (const { id } of laid) {
      const [c0, r0, c1, r1] = rects.get(id)!
      if (!within(id, actor.zone) && col >= c0 && col <= c1 && row >= r0 && row <= r1) return [actor.id, id]
    }
  }
  for (const [i, zone] of laid.entries()) {
    for (const other of laid.slice(0, i)) {
      const [a, b] = [rects.get(zone.id)!, rects.get(other.id)!]
      if (!within(other.id, zone.id) && a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3])
        return [zone.id, other.id]
    }
  }
}

/**
 * The floor cell of every actor once `id` stands on `cell`; nothing when it already does, another actor is there,
 * or it would break a zone there: see `misplaced`. All the cells are given, not only the one that changed: the
 * staircase counts the actors with no cell of their own, so writing one down moves every actor declared after it.
 * `place` says where they stand before: the staircase, or the lines of the flat view, where the actor is dragged.
 */
export function moveActor(story: Story, id: string, cell: [col: number, row: number], place = placeActors) {
  const cells = new Map<string, [col: number, row: number]>()
  for (const [actor, [u, v]] of place(story)) cells.set(actor, [Math.round(u / CELL), Math.round(v / CELL)])
  if ([...cells.values()].some(([col, row]) => col === cell[0] && row === cell[1])) return
  cells.set(id, cell)
  const placed = new Map(Array.from(cells, ([actor, [col, row]]): [string, Floor] => [actor, [col * CELL, row * CELL]]))
  return misplaced(story, placed) ? undefined : cells
}

const STEP = 16 // what half a cell of a line of the grid costs a route: more than all the turns of one, 1 each
const LANE = STEP * 64 // and half a cell between two lines: more than any way along the lines
const CHANNEL = STEP * 2 // or, on a map, twice a line: a route there goes between two rows sooner than around them all
const FOREIGN = STEP * 24 // and half a cell on the plate of a zone neither end is in: a route goes around a zone it has nothing to say of
const WAYS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]

/**
 * The floor route from one actor to another, along the grid axes: a straight line when they share an axis and
 * nobody stands between them, otherwise an L, or as many turns as it takes to go around whoever is in the way.
 *
 * A ROUTE NEVER PASSES OVER A THIRD ACTOR. A line that runs under a shape reads as a line to it, so the cell of
 * every other actor is closed to a route, and no cost opens it: the route is the shortest way through what is
 * left, then the one with the fewest turns. It runs along the lines the actors stand on, and one beyond them on
 * each side: a route that has to go around a row of actors goes around it on open floor, and the drawing grows by
 * that much. Only an actor with a neighbour on every side has no such way out: its route leaves along the line
 * halfway between two of them, the one stretch of floor no actor can close, so there is always a way.
 *
 * One end may be a zone, with its plate in `rects`: see `plates`. The route then ends on the edge of the plate, at
 * the point of it nearest the actor at the other end by the same costs, and never runs under the plate: it meets the
 * edge straight across it, at no corner. Only a plate with an actor right outside every point of its edges, one around
 * a single actor with a neighbour on each side, is met at a corner, the one point of its edge no actor can stand
 * beside. A route to an actor in a zone crosses the edge, as any other line does.
 *
 * A ROUTE GOES AROUND A ZONE NEITHER OF ITS ENDS IS IN. A line across a plate reads as a line to what stands on it, so
 * a step on such a plate, its edges too, costs `FOREIGN`: the floor between two plates is where a route to somewhere
 * else runs, and it crosses a plate only where the way around is many times as long.
 *
 * `open` is the floor of a map, seen from above (the flat view), where the lines halfway between two rows are the
 * channels its routes are read in: there such a line costs twice a line of the grid and no more, so a route goes
 * between two neighbours sooner than out to open floor and around a whole zone. `clear` is a drawing's own way of
 * ending a route at an actor: where it stops between the place of the actor and the next point of the route.
 */
export function route(
  placed: Map<string, Floor>,
  from: string,
  to: string,
  rects = new Map<string, number[]>(),
  open = false,
  clear?: (end: Floor, towards: Floor) => Floor,
): Floor[] {
  // the place of each end that is an actor
  const a = placed.get(from)
  const b = placed.get(to)
  // The floor in half cells: an actor stands where both are even, and a line halfway between two has an odd one. The
  // edge of a plate is on one or the other, since a plate reaches half a cell past what it holds, and the floor
  // searched reaches past a plate at an end as it reaches past the actors
  const half = (spot: Floor) => [Math.round((spot[0] * 2) / CELL), Math.round((spot[1] * 2) / CELL)]
  const spots = [...placed.values()].map(half)
  const plate = (id: string) => rects.get(id)?.map((side) => side * 2)
  const reach = [
    ...spots,
    ...[plate(from), plate(to)].flatMap((rect) => (rect ? [rect.slice(0, 2), rect.slice(2)] : [])),
  ]
  const [u0, v0] = [0, 1].map((axis) => Math.min(...reach.map((spot) => spot[axis])) - 2)
  const [wide, deep] = [0, 1].map((axis) => Math.max(...reach.map((spot) => spot[axis])) + 3 - [u0, v0][axis])
  const node = ([u, v]: number[]) => (v - v0) * wide + u - u0
  const closed = new Set(spots.map(node))
  // Where an end may be: the cell of its actor, which no route closes, or every point of the edge of the plate of its
  // zone, and then all within that edge is closed. A point on one side and not on two is a point of an edge: a route
  // that reaches it reaches it straight across the edge, and goes no further. The four corners are closed too, and
  // kept apart, for a plate no route reaches otherwise
  const ends = (id: string, spot?: Floor) => {
    const rect = plate(id)
    if (!rect) {
      closed.delete(node(half(spot!)))
      return [[node(half(spot!))], []]
    }
    const [edge, corners]: number[][] = [[], []]
    for (let u = rect[0]; u <= rect[2]; u++) {
      for (let v = rect[1]; v <= rect[3]; v++) {
        const [across, along] = [u === rect[0] || u === rect[2], v === rect[1] || v === rect[3]]
        if (across !== along) edge.push(node([u, v]))
        else closed.add(node([u, v]))
        if (across && along) corners.push(node([u, v]))
      }
    }
    return [edge, corners]
  }
  const [[start, startCorners], [end, endCorners]] = [ends(to, b), ends(from, a)]
  // the plates neither end is in, which a route goes around: an end is in a plate its place is on, a zone by its corner
  const places = [a ? half(a) : plate(from)!, b ? half(b) : plate(to)!]
  const foreign = [...rects.values()]
    .map((rect) => rect.map((side) => side * 2))
    .filter((r) => !places.some(([u, v]) => u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3]))
  const away = new Set<number>()
  for (const [c0, r0, c1, r1] of foreign) {
    for (let u = Math.max(c0, u0); u <= Math.min(c1, u0 + wide - 1); u++)
      for (let v = Math.max(r0, v0); v <= Math.min(r1, v0 + deep - 1); v++) away.add(node([u, v]))
  }

  // The cheapest way to every point, and to each of the four ways of getting there, since a turn costs: searched
  // from `to`, so of two ways as good as each other the one kept is the one that leaves `from` along the first axis.
  let came: number[] = []
  const search = (start: number[], end: Set<number>) => {
    const cost = new Array<number>(wide * deep * 4).fill(Number.POSITIVE_INFINITY)
    came = new Array<number>(wide * deep * 4).fill(-1)
    const queue: number[][] = [[]] // the states to look at, by what they cost: the costs are small whole numbers
    for (const at of start) {
      for (let way = 0; way < 4; way++) {
        cost[at * 4 + way] = 0
        queue[0].push(at * 4 + way)
      }
    }
    let last = -1
    for (let now = 0; last < 0 && now < queue.length; now++) {
      for (const state of queue[now] ?? []) {
        if (cost[state] !== now) continue // reached more cheaply since it was written down
        const [at, way] = [state >> 2, state & 3]
        // there: every way in at this cost is as good, and the first axis is the one kept
        if (end.has(at)) last = last < 0 ? state : Math.min(last, state)
        const [u, v] = [at % wide, Math.floor(at / wide)]
        WAYS.forEach(([du, dv], next) => {
          const [nu, nv] = [u + du, v + dv]
          if (nu < 0 || nv < 0 || nu >= wide || nv >= deep || closed.has(nv * wide + nu)) return
          // along a line of the grid, or along one halfway between two: the one that stays the same says which
          const lane = (du ? v + v0 : u + u0) % 2 !== 0
          const total =
            now +
            (lane ? (open ? CHANNEL : LANE) : STEP) +
            (next === way ? 0 : 1) +
            (away.has(nv * wide + nu) ? FOREIGN : 0)
          const to = (nv * wide + nu) * 4 + next
          if (total >= cost[to]) return
          cost[to] = total
          came[to] = state
          queue[total] ??= []
          queue[total].push(to)
        })
      }
    }
    return last
  }
  let last = search(start, new Set(end))
  // a plate no route reaches straight across an edge is met at a corner: the corners are opened and are ends too
  if (last < 0) {
    for (const corner of [...startCorners, ...endCorners]) closed.delete(corner)
    last = search([...start, ...startCorners], new Set([...end, ...endCorners]))
  }
  // from `from` back to `to`, which is the route: only its ends and its turns are kept
  const path: Floor[] = []
  for (let state = last, way = -1; state >= 0; way = state & 3, state = came[state]) {
    const at = state >> 2
    if (came[state] < 0 || (state & 3) !== way)
      path.push([(((at % wide) + u0) * CELL) / 2, ((Math.floor(at / wide) + v0) * CELL) / 2])
  }
  // pull an end on an actor back along its segment, clear of its shape: an end on a zone is on the line of its plate
  const pull =
    clear ??
    ((end: Floor, towards: Floor): Floor => {
      const gap = Math.hypot(towards[0] - end[0], towards[1] - end[1]) || 1
      return [end[0] + ((towards[0] - end[0]) * CLEAR) / gap, end[1] + ((towards[1] - end[1]) * CLEAR) / gap]
    })
  return [
    a ? pull(a, path[1]) : path[0],
    ...path.slice(1, -1),
    b ? pull(b, path[path.length - 2]) : path[path.length - 1],
  ]
}

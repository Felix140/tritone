import type { Tools } from '../render/tools'
import type { Floor, Story } from '../types'

/** How far apart two neighbouring cells are on the drawing of the flat view, across and down: see `render.ts`. */
export const ACROSS = 148
export const DOWN = 120
/** The shape of a screen, 16 by 10: a flat drawing breaks into as many lines as bring it nearest to it. */
const SCREEN = 1.6
/**
 * Past this many actors a flat story is a map for a wide screen, with cells as wide as its names and thin rows where
 * nobody stands: see `roomOf` and `ruler`. `HOLDS` in mount/player.test.ts is the same number.
 */
const PHONE = 15

/**
 * The room a name has on the map of `story`: how wide a cell is, how many times as large as the drawing has them a
 * canvas may write its labels, and whether the story is a map for a wide screen. A name keeps to its cell on every
 * map: one that left it would lie over the next one, and a row of them would hide the pictures they name. So a canvas
 * writes the labels no larger than the longest name still stands in its cell, and never more than twice as large as
 * the drawing has them. Where a name has a plate to stay on, on a map with zones, that is a fifth larger at most,
 * which is where the lower edge of a plate is. A story of up to `PHONE` actors is drawn for a phone, its cells
 * `ACROSS` wide, which a name of 16 characters fills. One of more actors is a map for a wide screen, `wide`, read
 * from far and zoomed into: a cell is as wide as the longest name with room beside it for the next, `ACROSS` at
 * least, and its labels are held to that fifth, zones or none.
 */
export const roomOf = (story: Story, { clip, width }: Tools): { across: number; most: number; wide: boolean } => {
  const widest = Math.max(0, ...story.actors.map((actor) => width(clip(actor.label, 24))))
  const wide = story.actors.length > PHONE
  const across = wide ? Math.max(ACROSS, Math.ceil(widest + 9)) : ACROSS
  const most = Math.min(wide || story.zones.length ? 1.2 : 2, across / (widest + 3.5))
  return { across, most: Math.max(1, most), wide }
}

/**
 * How wide a column of cells nobody stands on is drawn on a map for a wide screen, beside one somebody stands on, and
 * how tall such a row. A column holds the edges of plates and a route between them, which need little. A row holds
 * the titles of zones in zones too, each on the top edge of its plate, half a cell over the next: at less than this
 * two of them lie on each other.
 */
const THIN = [0.25, 0.45]

/**
 * One axis of a map for a wide screen, from its cells to its drawing and back: across, `side` 0, or down. A column or
 * a row somebody stands on, one of `held`, is drawn whole, half a cell to each side of its middle, and any other
 * `THIN` of that: zones in zones leave whole rows and columns of floor between their plates, which a drawing has no
 * use for. `to` says how far along the drawing a place `t` cells along the floor is, in whole cells from the middle of
 * cell 0, and `from` is the way back. `ends` is where the first and the last of `held` end: past them every cell is
 * thin, `thin` of a whole one.
 */
export const ruler = (held: number[], side: number) => {
  const thin = THIN[side]
  // the floor and the drawing at each place the scale changes: the two edges of every cell somebody stands on
  const stops = [...new Set(held)].sort((a, b) => a - b).flatMap((cell) => [cell - 0.5, cell + 0.5])
  const marks = [0]
  for (let i = 1; i < stops.length; i++) marks.push(marks[i - 1] + (stops[i] - stops[i - 1]) * (i % 2 ? 1 : thin))
  /** `value` of one scale read on the other: between two stops on the line through them, past the ends at `rate`. */
  const read = (one: number[], other: number[], rate: number, value: number) => {
    const i = one.findIndex((stop) => stop >= value)
    if (i === 0) return other[0] - (one[0] - value) * rate
    if (i < 0) return other[other.length - 1] + (value - one[one.length - 1]) * rate
    return other[i - 1] + ((value - one[i - 1]) * (other[i] - other[i - 1])) / (one[i] - one[i - 1])
  }
  const zero = read(stops, marks, thin, 0)
  return {
    to: (t: number) => read(stops, marks, thin, t) - zero,
    from: (x: number) => read(marks, stops, 1 / thin, x + zero),
    ends: [stops[0], stops[stops.length - 1]],
    thin,
  }
}

type Cells = Map<string, [col: number, row: number]>

/**
 * Where each actor stands in the flat view: on a cell of the same floor as the staircase, seen from straight above,
 * `col` to the right and `row` down, so that `route` finds its routes as it does on the floor, and an actor placed
 * with `at` stands on the same cell in both views. An actor with no `at` stands where a page would write it: in the
 * order it is declared, left to right, then on a new line. A zone is a block: its actors stand together, in the same
 * order, and a zone in it is a block inside it. Each block, and the story, breaks into as many lines as bring it
 * nearest to the shape of a screen, each as short as that many can be. A block is placed as far left as it stands
 * with nothing misplaced, and a line as high: every actor of a zone on its plate and no other, two plates one inside
 * the other or apart (see `misplaced`). An actor placed with `at` is left out, as the staircase leaves it out: the
 * others take no notice of it. A graph map reserves saved cells for their nodes so that new nodes can join it.
 * What it reads of the floor's layout is handed to it: see `Tools`.
 */
export function placeFlat(story: Story, { CELL, misplaced, plates }: Tools, reserve = false): Map<string, Floor> {
  const free = story.actors.filter((actor) => !actor.at)
  const outer = new Map(story.zones.map((zone) => [zone.id, zone.in]))
  // the zones an actor stands in, from its own outwards
  const around = (zone?: string): string[] => (zone ? [zone, ...around(outer.get(zone))] : [])
  const onFloor = (cells: Cells) =>
    new Map(Array.from(cells, ([id, [col, row]]): [string, Floor] => [id, [col * CELL, row * CELL]]))
  const broken = (cells: Cells) => misplaced(story, onFloor(cells)) !== undefined
  const moved = (cells: Cells, cols: number, rows: number): Cells =>
    new Map(Array.from(cells, ([id, [col, row]]) => [id, [col + cols, row + rows]]))
  const last = (cells: Cells, axis: 0 | 1) => Math.max(-1, ...Array.from(cells.values(), (cell) => cell[axis]))

  /**
   * Blocks in lines no wider than `width` cells, but a block wider than that, which has a line of its own: each
   * block after the one before it, as far left as it stands, and each line under the one before it, as high as it
   * stands. With how many lines it took.
   */
  const flow = (blocks: Cells[], width: number) => {
    const laid: Cells = new Map()
    let line: Cells = new Map()
    let lines = 0
    const close = () => {
      let row = last(laid, 1) + 1
      while (broken(new Map([...laid, ...moved(line, 0, row)]))) row++
      for (const [id, cell] of moved(line, 0, row)) laid.set(id, cell)
      line = new Map()
      lines++
    }
    for (const block of blocks) {
      let col = last(line, 0) + 1
      while (broken(new Map([...line, ...moved(block, col, 0)]))) col++
      if (line.size && col + last(block, 0) >= width) {
        close()
        col = 0
      }
      for (const [id, cell] of moved(block, col, 0)) line.set(id, cell)
    }
    close()
    return { laid, lines }
  }
  /** How many times as wide as it is tall a drawing of `cells` is, plates and all, with room for its labels. */
  const shape = (cells: Cells) => {
    const rects = [
      ...plates(story, onFloor(cells)).values(),
      ...Array.from(cells.values(), ([col, row]) => [col - 0.5, row - 0.5, col + 0.5, row + 0.5]),
    ]
    const [c0, r0] = [0, 1].map((side) => Math.min(...rects.map((rect) => rect[side])))
    const [c1, r1] = [2, 3].map((side) => Math.max(...rects.map((rect) => rect[side])))
    return ((c1 - c0) * ACROSS) / ((r1 - r0 + 0.5) * DOWN)
  }
  /**
   * The blocks of a zone, or of the story outside every zone, in lines: its own actors and the zones in it that hold
   * one, each where the first of its actors is declared. Of every count of lines, the narrowest lines that make that
   * many, and of those the count nearest the shape of a screen. Its cells start at 0 each way.
   */
  const block = (zone?: string): Cells => {
    const blocks: Cells[] = []
    const met = new Set<string>()
    for (const actor of free) {
      const path = around(actor.zone)
      const at = zone === undefined ? path.length : path.indexOf(zone)
      if (at < 0) continue
      // the zone it stands in inside this one, or none: then it stands in this one itself
      const unit = path[at - 1]
      if (unit === undefined) blocks.push(new Map([[actor.id, [0, 0]]]))
      else if (!met.has(unit)) {
        met.add(unit)
        blocks.push(block(unit))
      }
    }
    let best = { laid: new Map() as Cells, off: Number.POSITIVE_INFINITY }
    for (let width = Math.max(...blocks.map((cells) => last(cells, 0) + 1)), fewest = Infinity; fewest > 1; width++) {
      const { laid, lines } = flow(blocks, width)
      if (lines >= fewest) continue
      fewest = lines
      const off = Math.abs(Math.log(shape(laid) / SCREEN))
      if (off < best.off) best = { laid, off }
    }
    return best.laid
  }
  const cells: Cells = free.length ? block() : new Map()
  const placed = new Map(
    story.actors.map((actor): [string, Floor] => {
      const [col, row] = actor.at ?? cells.get(actor.id)!
      return [actor.id, [col * CELL, row * CELL]]
    }),
  )
  if (!reserve || free.length === story.actors.length) return placed

  // A new actor after a drag has no saved cell. Keep a valid mixed layout as drawn, and reserve the saved
  // cells before placing free actors when their automatic layout would occupy one or cross a plate.
  const occupied = new Set(Array.from(placed.values(), String))
  if (occupied.size === placed.size && !misplaced(story, placed)) return placed
  for (const actor of free) placed.delete(actor.id)
  occupied.clear()
  for (const point of placed.values()) occupied.add(String(point))
  const conflict = misplaced(story, placed)
  if (conflict)
    throw new Error(
      `Tritone: the saved flat positions of "${conflict[0]}" and "${conflict[1]}" overlap. Move one of them.`,
    )
  const gap = Math.max(1, ...story.zones.map(({ id }) => around(id).length + 1))
  for (const actor of free) {
    const preferred = cells.get(actor.id)!
    const fits = (col: number, row: number) => {
      const point: Floor = [col * CELL, row * CELL]
      if (occupied.has(String(point))) return false
      placed.set(actor.id, point)
      if (misplaced(story, placed)) {
        placed.delete(actor.id)
        return false
      }
      occupied.add(String(point))
      return true
    }
    if (fits(...preferred)) continue
    // Test cells beside existing actors and plates. This stays finite even for widely spaced saved cells.
    // Each level of nesting adds half a cell to a plate's edge.
    const axes = preferred.map((wanted, axis) => {
      const values = new Set([wanted])
      for (const point of placed.values()) for (let d = -gap; d <= gap; d++) values.add(point[axis] / CELL + d)
      return [...values].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted) || b - a)
    })
    if (!axes[1].some((row) => axes[0].some((col) => fits(col, row))))
      throw new Error(`Tritone: no free flat cell for "${actor.id}" fits its group. Move the surrounding parts.`)
  }
  return placed
}

import type { Tools } from '../render/tools'
import type { Floor, Story } from '../types'

/**
 * The card of an actor on the drawing of the flat view, a box with its picture at the left and its name beside it:
 * how wide and how tall every card of every map is, how wide the part its picture stands in, and how far its right
 * edge is from the room of its name. That room holds a line of `LINE` characters at the size the drawing has them.
 * See `render.ts`.
 */
export const CARD = 172
export const TALL = 56
export const PICTURE = 56
export const EDGE = 12
const LINE = 14
/**
 * The room between two cards that are neighbours, across and down, which is where the routes run and the labels of
 * the messages stand, and half of which is what a plate keeps around the cards of its zone on every side.
 */
const ROOM = 72
/** How far apart two neighbouring cells are on the drawing, across and down: a card and that room. */
export const ACROSS = CARD + ROOM
export const DOWN = TALL + ROOM
/**
 * How many cards stand in a line, where a line holds actors alone and the story is none for a wide screen: a card is
 * three times as wide as tall, and three of them with the room between are what a phone still shows with names to
 * read. See `placeFlat`.
 */
const LINED = 3
/**
 * The shape a flat drawing breaks its other lines for, those of zones and those of a map for a wide screen, twice as
 * wide as tall: of all the ways to break them, the one that brings it nearest.
 */
const SCREEN = 2
/**
 * Past this many actors a flat story is a map for a wide screen, read from far and zoomed into: see `roomOf`. `HOLDS`
 * in mount/player.test.ts is the same number.
 */
const PHONE = 15

/**
 * A name as its card writes it, on one line or on two: a name longer than a line goes on where a word ends, at a
 * space or after a hyphen, or where the line ends when no word ends on it, and what is left is the second line, cut
 * where that one ends. A name two lines hold whole is never cut: where a break at a word would leave more than the
 * second line holds, it goes on where the line ends, so two names that differ at their end stay two names. Counted
 * in characters, as `clip` counts them.
 */
export const wrap = (name: string, clip: Tools['clip']): [first: string, second?: string] => {
  const chars = [...name]
  if (chars.length <= LINE) return [name]
  const rest = (at: number) => chars.slice(at).join('').trimStart()
  let cut = LINE
  while (cut > 0 && chars[cut] !== ' ' && chars[cut - 1] !== '-') cut--
  if (!cut || (chars.length <= LINE * 2 && [...rest(cut)].length > LINE)) cut = LINE
  return [chars.slice(0, cut).join(''), clip(rest(cut), LINE)]
}

/**
 * The room the labels have on the map of `story`: how many times as large as the drawing has them a canvas may write
 * its labels, and whether the story is a map for a wide screen. A name stands in the card of its actor, beside its
 * picture, and every card is one size: a canvas writes the labels no larger than the longest line of a name still
 * stands in its card, and never more than twice as large as the drawing has them, or 1.4 times where a name is on two
 * lines, which is as tall as its card then. Where a zone is in a zone their two titles are one above the other, half
 * a row apart, and that is a fifth larger at most; so it is on a map for a wide screen, `wide`, a story of more than
 * `PHONE` actors, whose labels would otherwise be most of what it shows from far.
 */
export const roomOf = (story: Story, { clip, width }: Tools): { most: number; wide: boolean } => {
  const names = story.actors.map((actor) => wrap(actor.label, clip))
  // the words of the longest line, without the 11 a label keeps to each side of its words
  const widest = Math.max(0, ...names.flat().map((line) => width(line!) - 22))
  const wide = story.actors.length > PHONE
  const held = wide || story.zones.some((zone) => zone.in) ? 1.2 : names.some((name) => name.length > 1) ? 1.4 : 2
  return { most: Math.max(1, Math.min(held, (CARD - PICTURE - EDGE) / widest)), wide }
}

/**
 * How wide a column of cells nobody stands on is drawn, and how tall such a row, at least: the room between two plates
 * that are neighbours, where the routes that go around them run, and half of it is what the plate of a zone keeps
 * around the plate of a zone in it, about what it keeps around a card. One that more routes run along than fit it side
 * by side is as wide as they ask: see `groundFlat`.
 */
export const THIN = 64

/**
 * One axis of a map, from its cells to its drawing and back. A column or a row somebody stands on, one of `held`, is
 * drawn whole, half a cell to each side of its middle, and any other `thin` of that: zones leave whole rows and
 * columns of floor between their plates, which a drawing has no use for. `to` says how far along the drawing a place
 * `t` cells along the floor is, in whole cells from the middle of cell 0, and `from` is the way back. Past the first
 * and the last of `held` every cell is thin. A cell nobody stands on that is in `wide` is drawn that much of a whole
 * one, in place of `thin`.
 */
export const ruler = (held: number[], thin: number, wide = new Map<number, number>()) => {
  // the floor and the drawing at each place the scale changes: the two edges of every cell somebody stands on, and
  // of every cell that is given a size of its own
  const cells = [...new Set([...held, ...wide.keys()])].sort((a, b) => a - b)
  const stops = cells.flatMap((cell) => [cell - 0.5, cell + 0.5])
  const marks = [0]
  for (let i = 1; i < stops.length; i++) {
    const own = held.includes(cells[i >> 1]) ? 1 : wide.get(cells[i >> 1])!
    marks.push(marks[i - 1] + (stops[i] - stops[i - 1]) * (i % 2 ? own : thin))
  }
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
  }
}

type Cells = Map<string, [col: number, row: number]>

/**
 * Where each actor stands in the flat view: on a cell of the same floor as the staircase, seen from straight above,
 * `col` to the right and `row` down, so that `route` finds its routes as it does on the floor, and an actor placed
 * with `at` stands on the same cell in both views. An actor with no `at` stands where a page would write it: in the
 * order it is declared, left to right, then on a new line. A zone is a block: its actors stand together, in the same
 * order, and a zone in it is a block inside it. Actors alone stand `LINED` to a line, in as few lines as that makes,
 * each as short as that many can be. A block that holds a zone, and every block of a map for a wide screen, breaks
 * into as many lines as bring it nearest to the shape of a screen. A block is placed as far left as it stands
 * with nothing misplaced, and a line as high: every actor of a zone on its plate and no other, two plates one inside
 * the other or apart (see `misplaced`). The lines are measured without actors placed with `at`. Their cells are
 * reserved before the others stand on the map, as on the floor.
 * What it reads of the floor's layout is handed to it: see `Tools`.
 */
export function placeFlat(story: Story, { CELL, misplaced, plates }: Tools): Map<string, Floor> {
  const wide = story.actors.length > PHONE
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
  /** How many times as wide as it is tall a drawing of `cells` is, plates and all, its empty rows and columns thin. */
  const shape = (cells: Cells) => {
    const rects = [
      ...plates(story, onFloor(cells)).values(),
      ...Array.from(cells.values(), ([col, row]) => [col - 0.5, row - 0.5, col + 0.5, row + 0.5]),
    ]
    const [wide, tall] = [ACROSS, DOWN].map((whole, side) => {
      const { to } = ruler(
        Array.from(cells.values(), (cell) => cell[side]),
        THIN / whole,
      )
      const ends = rects.flatMap((rect) => [to(rect[side]), to(rect[side + 2])])
      return (Math.max(...ends) - Math.min(...ends)) * whole
    })
    return wide / tall
  }
  /**
   * The blocks of a zone, or of the story outside every zone, in lines: its own actors and the zones in it that hold
   * one, each where the first of its actors is declared. Of every count of lines, the narrowest lines that make that
   * many, and of those the count nearest the shape of a screen, or where it holds actors alone the fewest lines of
   * `LINED`. Its cells start at 0 each way.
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
    const lined = !wide && blocks.every((cells) => cells.size === 1) && Math.ceil(blocks.length / LINED)
    let best = { laid: new Map() as Cells, off: Number.POSITIVE_INFINITY }
    for (let width = Math.max(...blocks.map((cells) => last(cells, 0) + 1)), fewest = Infinity; fewest > 1; width++) {
      const { laid, lines } = flow(blocks, width)
      if (lines >= fewest) continue
      fewest = lines
      if (lines === lined) return laid
      const off = lined ? Infinity : Math.abs(Math.log(shape(laid) / SCREEN))
      if (off <= best.off) best = { laid, off }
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
  if (free.length === story.actors.length) return placed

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
      for (const point of placed.values())
        for (let d = -gap; d <= gap; d++) values.add(Math.round(point[axis] / CELL) + d)
      return [...values].sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted) || b - a)
    })
    if (!axes[1].some((row) => axes[0].some((col) => fits(col, row))))
      throw new Error(`Tritone: no free flat cell for "${actor.id}" fits its group. Move the surrounding parts.`)
  }
  return placed
}

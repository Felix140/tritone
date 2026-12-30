import { esc } from '../../../shared/escape'
import { type FoundIcon, own, use } from '../../../shared/icons'
import { n } from '../kinds/shapes'
import type { Clock } from './clock'

/**
 * The labels of a drawing of a story, which both of its drawings place and write the same way, the floor and the flat
 * view: a label is a box on the screen, and none of this knows how the floor was projected to put it there.
 */

// counted in characters, not in the two halves some are written as: an emoji is never cut in two
export const clip = (text: string, max = 36) =>
  [...text].length > max
    ? `${[...text]
        .slice(0, max - 1)
        .join('')
        .trimEnd()}…`
    : text

/** How tall an icon is before the words of a label: as tall as they are. A gap of 5 is between the two. */
const ICON = 12
/** How wide the room of an icon before the words of a label is: the icon, as tall as the words, and the gap. */
const room = (icon?: FoundIcon) => (icon ? (ICON * icon.width) / icon.height + 5 : 0)

/**
 * How wide the box of a label is. The font is monospace, so the width is known without measuring. The icon of the
 * title of a zone stands before its words, in the same box.
 */
export const width = (text: string, icon?: FoundIcon) => text.length * 7.3 + 22 + room(icon)

/**
 * A label and the point its box is centred on, the seconds of the story it is on screen from and to, and how far
 * from its own place `settle` took it.
 */
export type Label = {
  x: number
  y: number
  text: string
  cls: string
  a: number
  b: number
  /** Whose name it is: the id of the actor a name stands under, which a picture of a film says, to light it by. */
  actor?: string
  dx?: number
  dy?: number
  /** The kind of a message or the colour of the entry it carries, as on its line. */
  way?: string
  /** The colour of a zone, on its title: its patch is painted in it, as the edge of the plate is. */
  tone?: string
  /** The icon of a zone, on its title: it stands before the words. */
  icon?: FoundIcon
  /** The id of a zone, on its title, as on its plate: a player knows by it a zone that is new on the stage. */
  zone?: string
  /** On the title of a zone a message goes to or leaves: the second it answers from, in each step it does, to its end. */
  answers?: number[]
  /** The id of the actor a note or what springs up stands over: a camera that holds the actor holds it too. */
  over?: string
  /** The runs of the text that are marked, on the label of a message and on a note: see `marked`. */
  marks?: number[][]
  /** A second line, on a name the card of a map writes on two: the two are centred on the place of the label. */
  more?: string
  /** On the title of a zone in another zone, on a map: a canvas leaves it out from far, where only the outer ones read. */
  inner?: boolean
  /** A size of its own, in place of that of the labels of its drawing, and its place in units of it: see `put`. */
  size?: number
}
/** How wide a letter of a label is under the stroke of a marker: what the monospace fonts of the drawing write it. */
const MARK = 7.2
/** From one row of labels to the next: a box is 22 tall. */
const ROW = 26
/** How many half rows over its own place a label looks for a free one, at most: 611 units, 23 and a half rows. */
const RISE = 47

/** The box of a label `w` wide, as the attributes of a rect, but how far up it is: rounded, and 22 tall, or `tall`. */
const boxed = (w: number, tall = 22) => `x="${n(-w / 2)}" width="${n(w)}" height="${tall}" rx="11"`

/**
 * A label in a rounded box, which `place` puts somewhere: an attribute of its group. What springs up over an actor
 * is a label with no box, written large, in a group of its own that `spring` makes grow. The title of a zone says
 * which zone it is, as the plate of the zone does, and what plays in it, `spring` too, lies over its patch. `dip` is
 * what plays in the patch itself: the animation that lets through what runs under the label, where something does.
 * Words that are marked have the stroke of a marker under them, a box for each run. The font is monospace, so a box
 * is where its letters are by counting them, `MARK` wide each: the words of such a label are written that long, in
 * whichever monospace font a browser has, so the boxes are under them to the pixel. A name with a second line,
 * `more`, is the two lines one under the other, 14 apart, in a box as wide as the longer and that much taller.
 */
export function pill(
  {
    text,
    cls,
    way,
    tone,
    icon,
    zone,
    marks,
    more,
    inner,
    actor,
  }: Pick<Label, 'text' | 'cls' | 'way' | 'tone' | 'icon' | 'zone' | 'marks' | 'more' | 'inner' | 'actor'>,
  place: string,
  spring = '',
  dip = '',
): string {
  if (cls === 'pop') return `<g class="pill pop" ${place}><g>${spring}<text y="9">${esc(text)}</text></g></g>`
  if (more !== undefined) {
    const two = boxed(Math.max(width(text), width(more)), 36)
    return `<g class="pill ${cls}"${actor ? ` data-name="${esc(actor)}"` : ''} ${place}><rect class="drop" ${two} y="-15.5"/><rect ${two} y="-18"${dip ? `>${dip}</rect>` : '/>'}<text><tspan x="0" y="-3">${esc(text)}</tspan><tspan x="0" y="11">${esc(more)}</tspan></text></g>`
  }
  const w = width(text, icon)
  const box = boxed(w)
  const patch = tone ? ` class="k-${tone}"` : ''
  // An icon stands before the words, upright and as tall as they are, and the words move over by the room it takes.
  // A mark is on its plate, which reaches 2 past it
  const plate =
    icon &&
    own(icon) &&
    `<rect class="back own" x="${n(9 - w / 2)}" y="-8.5" width="${n(room(icon) - 1)}" height="16" rx="3"/>`
  const before = icon ? `${plate}${use(icon, 11 - w / 2, -6.5, room(icon) - 5, ICON)}` : ''
  const over = icon ? ` x="${n(room(icon) / 2)}"` : ''
  const which = zone ? ` data-zone="${esc(zone)}"` : actor ? ` data-name="${esc(actor)}"` : ''
  const from = room(icon) / 2 - (text.length * MARK) / 2
  const marker = marks
    ? marks
        .filter(([a]) => a < text.length)
        .map(
          ([a, b]) =>
            `<rect class="hl" x="${n(from + a * MARK - 2)}" y="-8" width="${n((Math.min(b, text.length) - a) * MARK + 4)}" height="16" rx="3"/>`,
        )
        .join('')
    : ''
  const long = marks ? ` textLength="${n(text.length * MARK)}"` : ''
  return `<g class="pill ${cls}${way ? ` ${way}` : ''}${inner ? ' inner' : ''}"${which} ${place}><rect class="drop" ${box} y="-8.5"/><rect${patch} ${box} y="-11"${dip ? `>${dip}</rect>` : '/>'}${spring}${before}${marker}<text y="4"${over}${long}>${esc(text)}</text></g>`
}

/**
 * Where a label with a size of its own goes, as the `style` of its group. In three parts, for a player to change
 * as its reader zooms: its own place, its size from there, and how far `settle` took it from that place, which is
 * the one part a player lets glide.
 */
const put = ({ x, y, dx = 0, dy = 0, size: own }: Label, size: number) =>
  `translate:${n((x - dx) * (own ?? size))}px ${n((y - dy) * (own ?? size))}px;scale:${(own ?? size).toFixed(3)};transform:translate(${n(dx)}px,${n(dy)}px)`

/**
 * The line that ties the label of a message to the middle of its route, when `settle` took the label far from it:
 * its box more than a row and a half from that middle. One row over the middle is where most labels stand, two
 * shapes being in the way any lower, and a label there has no line. The line is written as what follows the place
 * of its label: it turns a segment 1 long that starts there towards the middle, and stretches it that far. So it
 * is put as its label is, and a player that lets one glide lets the other glide with it. With no line, a picture
 * gets nothing. A player, which says who it is by its `deg` since it writes a `style`, gets the segment stretched
 * to nothing, which no browser draws: it is there to grow when a zoom takes the label away.
 */
const lead = ({ text, dx = 0, dy = 0 }: Label, deg: string) => {
  const far = Math.hypot(Math.max(0, Math.abs(dx) - width(text) / 2), Math.max(0, Math.abs(22 - dy) - 11)) > ROW * 1.5
  return far || deg
    ? ` rotate(${n(Math.atan2(22 - dy, -dx) * 57.3)}${deg}) scale(${far ? n(Math.hypot(dx, 22 - dy)) : 0},1)`
    : ''
}

/** The patch of a label nothing runs under, as its animation says it: solid from the first second to the last. */
const SOLID = ['1;1', '0;1']
/**
 * The seconds the label of a message and a note take to come, from nothing to solid, from the second they are on
 * screen: the label of a message as its message sets off, a note as its step starts. A name comes with its shape, and
 * a title with its plate.
 */
const FADE = 0.3

/** A place on the screen that is taken: its left, its right, its top and its bottom. */
export type Box = [left: number, right: number, top: number, bottom: number]
export const boxOf = ({ x, y, text, icon }: Label): Box => [
  x - width(text, icon) / 2,
  x + width(text, icon) / 2,
  y - 11,
  y + 11,
]

/** How far the box of the label of a message keeps from a line of its step: paper between the two, and no more. */
const AIR = 6
/** Whether the line from one point to another, `x0, y0, x1, y1`, passes through a box. */
const cuts = ([x0, y0, x1, y1]: number[], [left, right, top, bottom]: Box) => {
  let [from, to] = [0, 1]
  // the part of the line inside each of the four sides in turn: what is left of it is inside the box
  for (const [step, room] of [
    [x0 - x1, x0 - left],
    [x1 - x0, right - x0],
    [y0 - y1, y0 - top],
    [y1 - y0, bottom - y0],
  ]) {
    if (!step && room < 0) return false
    if (step < 0) from = Math.max(from, room / step)
    if (step > 0) to = Math.min(to, room / step)
  }
  return from < to
}

/**
 * The label where it can be read: at the place nearest its own where it lies over none of `taken`, which it then
 * joins. A note stays over its actor and moves up, half a row at a time. The label of a message is given the
 * `shapes` too, and lies over none of them: two neighbours are closer than it is wide, so it looks around the
 * middle of its route, and most often ends beside the higher of the two actors, over the lower one. Its box is
 * wide, so a place to the side is as near as its own while the box still stands over that middle, and a place
 * above is nearer than one below, where a name is. Two messages on one route, a note over the label of a route
 * that ends under it: each keeps a row. A name is given the shapes as well, its own among them, and never leaves
 * that one: when a shape beside it or a name before it is in the way under its shape, it goes to one side there,
 * as far as it still stands under the middle of the shape, or else over the shape.
 *
 * The label of a message stands beside its line and never on it: `ways` are the lines its step plays on, each from
 * a point to the next, and the label keeps `AIR` from every one of them. So no line is drawn through its words, and
 * what runs along a line of its step passes beside it.
 *
 * `map` is a drawing with no name under a shape, the flat view, whose names are in their cards: there a place under
 * the line of a message is nearly as near as the one as far over it, the line being a row under the place of the
 * label. So of two labels on one line between two cards, a request and its answer, one stands over the line and one
 * under it: between the cards where they have the room, or else over the row of cards and under it, and both inside
 * the plate around the two cards.
 */
export function settle(taken: Box[], label: Label, shapes?: Box[], ways: number[][] = [], map = false): Label {
  const half = width(label.text, label.icon) / 2
  const tied = label.cls === 'name'
  // Where it looks, around its own place: `side` steps of 4 to each side, and from `sink` half rows under it to `RISE`
  // over it. The label of a message may also go a little under its route
  const side = tied ? Math.max(0, Math.floor((half - 16) / 4)) : shapes ? 48 : 0
  const sink = shapes && !tied ? 7 : 0
  // Only a box that reaches into that window can ever be in its way, at any of the places it looks at: the others,
  // most of them on a large map, are left out once, before it looks. The bounds are those of the loops below, written
  // as `clear` adds them up, so that a box is left out only where no place could have found it in the way
  const busy = (shapes ? [...shapes, ...taken] : taken).filter(
    ([left, right, top, bottom]) =>
      left < label.x + side * 4 + half + 3.5 &&
      right > label.x - side * 4 - half - 3.5 &&
      top < label.y + (sink * ROW) / 2 + 14.5 &&
      bottom > label.y - (RISE * ROW) / 2 - 14.5,
  )
  // 4 units between two boxes, as between two rows, less half of one: two places a row apart are not, to the last
  // digit, when they are counted from the middles of two routes
  const clear = (px: number, py: number) =>
    busy.every(
      ([left, right, top, bottom]) =>
        px + half + 3.5 <= left || px - half - 3.5 >= right || py + 14.5 <= top || py - 14.5 >= bottom,
    ) && !ways.some((way) => cuts(way, [px - half - AIR, px + half + AIR, py - 11 - AIR, py + 11 + AIR]))
  let [x, y, least] = [label.x, label.y, Number.POSITIVE_INFINITY]
  // Its own place is the nearest, and most labels have it. Another looks 192 units to each side, 91 under and 611
  // over, in steps of 4 and of half a row. With no clear place that near, it stays where it is. How far a place is
  // is counted from its steps and not from where the label stands: two places as far to each side then cost the same
  // to the last digit, and the left one, looked at first, is taken wherever the label is. Counted from the place, the
  // last digit told them apart, another way at each size a camera zooms through, and the label went from one side of
  // its route to the other and back.
  if (!clear(x, y)) {
    for (let row = sink; row >= -RISE; row--) {
      for (let col = -side; col <= side; col++) {
        const [px, py] = [label.x + col * 4, label.y + (row * ROW) / 2]
        const far = Math.max(0, Math.abs(col) * 4 - half + 16)
        const cost =
          Math.hypot(far, (row * ROW) / 2 - (map ? 22 : 0)) + Math.abs(col) / 4 + (row > 0 ? (map ? 8 : 24) : 0)
        if (cost < least && clear(px, py)) [x, y, least] = [px, py, cost]
      }
    }
  }
  taken.push(boxOf(Object.assign(label, { x, y, dx: x - label.x, dy: y - label.y })))
  return label
}

/**
 * The labels of a drawing, each on screen for its seconds of the story: first the line of each label of a message that
 * is far from its route, then every label, so that no line crosses a word. A label of the drawing's own size is put
 * where it goes by one attribute, which a picture needs; one of another size, `size`, which a player gives to keep a
 * label a size on the screen, by a `style`. The label of a message and a note come in `FADE` seconds, from nothing, and
 * the line of the first with it: the words come as the dot sets off, where `settle` put them, so a reader finds them
 * there and reads them while it runs. Words that moved in would be one more thing in motion beside the dot, and would
 * pass over the row under them. A label on screen from the first frame of the drawing to its last is there at once, as
 * a picture that is never played shows it: a player brings in what is new at a step (see `show` in mount/player.ts).
 * What springs up grows past its size and back in half a second, from the moment it comes. The title of a zone that
 * answers a message has a patch of ink over its own, from the second it answers to the end of that step. A picture with
 * no motion shows each as it ends. `dips` is, for each label something runs under, how solid its patch is through the
 * drawing and at which parts of it: see `crossed`. A picture gives the patch of such a label its animation, and no
 * other label one. A label of a player, which has a size of its own, always has it, solid all through where nothing
 * runs under it: its player changes what the animation says as the label moves, and changing one that plays leaves no
 * frame without it, where putting one in does. `dimmed` gives the second a label is dimmed until, by its place among
 * `shown`: a name on a map, which is dimmed with its actor (see `dim` of the clock).
 */
export function write(
  shown: Label[],
  { motion, timing, share, within, dim, ends, still }: Clock,
  size?: number,
  dips: (string[] | undefined)[] = [],
  dimmed?: (i: number) => number,
) {
  const at = (label: Label) =>
    size ? `style="${put(label, size)}` : `transform="translate(${n(label.x)},${n(label.y)})`
  return (
    shown
      .map((label) => {
        const turn = label.cls === 'message' && lead(label, size ? 'deg' : '')
        return turn ? within(label.a, label.b, `<path class="lead" d="M0 0H1" ${at(label)}${turn}"/>`, FADE) : ''
      })
      .join('') +
    shown
      .map((label, i) => {
        const times = [0, 0.2, 0.35, 0.5].map((later) => share(label.a + later).toFixed(4)).join(';')
        const spring =
          label.cls === 'pop' && motion
            ? `<animateTransform attributeName="transform" type="scale" ${timing} values="0;0;1.4;.9;1;1" keyTimes="0;${times};1"/>`
            : (label.answers ?? [])
                .map((at, i) =>
                  within(at, ends[i], `<rect class="on" ${boxed(width(label.text, label.icon))} y="-11"/>`),
                )
                .join('')
        const dip = dips[i] ?? (size ? SOLID : undefined)
        const sheer = dip && `<animate attributeName="opacity" ${timing} values="${dip[0]}" keyTimes="${dip[1]}"/>`
        const fade = label.cls === 'message' || label.cls === 'note' ? FADE : 0
        // only a picture of a film says whose name a label is: any other picture weighs what it did
        const named = still ? label : { ...label, actor: undefined }
        const drawn = within(label.a, label.b, pill(named, `${at(label)}"`, spring, sheer), fade)
        return dimmed && drawn ? dim(dimmed(i), drawn) : drawn
      })
      .join('')
  )
}

/**
 * Where each label that is on screen goes when a label is `size` times as large as the drawing has it, as `write`
 * writes them: for the line of every label of a message, then for every label, its `style`, and after the style of
 * a label what the animation of its patch says there, how solid and when: one of `dips`, or solid all through.
 * `labels` are those of the drawing, placed again at that size.
 */
export const places = (labels: Label[], size: number, { within }: Clock, dips: (string[] | undefined)[]) => {
  const on = labels.flatMap((label, i) => (within(label.a, label.b, ' ') ? [{ label, dip: dips[i] ?? SOLID }] : []))
  return [
    ...on.flatMap(({ label }) => (label.cls === 'message' ? [[put(label, size) + lead(label, 'deg')]] : [])),
    ...on.map(({ label, dip }) => [put(label, size), ...dip]),
  ]
}

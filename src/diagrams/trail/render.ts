import type { Projection, Route, StoryView, Tools } from '../story'
import type { Floor, Story } from '../story/types'
import { quietCss, ribbonCss } from './styles'
import type { Milestone, Trail } from './types'

type Box = [left: number, right: number, top: number, bottom: number]
/**
 * A row of a callout: its words, its baseline from the top left corner of the callout, and the part it comes with.
 * A badge is a row on a `pill` so wide and so tall, its words in the middle of it; `marks` are the runs of the row a
 * writer marked.
 */
type Line = {
  cls: string
  text: string
  x: number
  y: number
  part: number
  size: number
  bullet?: boolean
  pill?: number[]
  marks?: number[][]
}
/**
 * How the parts of a station come under Motion, each `after` seconds from the second the walk lands there: `rise` out
 * of nothing, `from` off its place; `pop` grown about a point through `sizes`, a little past its size and back; `drop`
 * fallen from over its place onto its foot, which gives under it; `draw` a line of class `cls` drawn from its start.
 * With no Motion each writes the part as it is.
 */
type Moves = {
  rise: (after: number, inner: string, from?: number[]) => string
  pop: (after: number, inner: string, about: number[], sizes?: (string | number)[], seconds?: number) => string
  drop: (after: number, inner: string) => string
  draw: (after: number, cls: string, d: string) => string
}

/** How wide the words of a card run: in a chart, and on the floor (`BROAD`), where its panel has `PAD` around them. */
const WIDTH = 248
const BROAD = 288
const SPACE = 40
const PALETTE = ['sky', 'lilac', 'coral', 'mint', 'amber']
const at = (x: number, y: number): Floor => [x, y]

// The floor of a trail. Its stations are `STEP` apart across the picture, on two lanes `RISE` apart, so the road
// between two of them runs down a line of the floor, 30 degrees off level (see `sway`). A card with its panel is
// narrower than `STEP`: each has a stretch of the road to itself, and two cards on one side of the road have a whole
// card between them. The road is a slab `DEEP` thick, a line drawn on the floor (see
// `FLOOR`). The shape of a station stands `BACK` behind it, as large as a story stands one, and its card has `PAD`
// around its words and stands `OFF` clear of the shape or the plaza its tip points at.
const STEP = 346
const RISE = 150
const DEEP = 7
const BACK = 60
const PAD = 24
const OFF = 30
/**
 * From far a station is its sign: its number on a disc and its title, `SIGN` wide at most and written `TALL`, which
 * is read with a whole way of twelve in sight. A stage says when it is far: see the player.
 */
const SIGN = 2 * STEP - 76
const TALL = 74
const SMALL = 0.9
const COS = Math.cos(Math.PI / 6)
/**
 * The floor on the drawing: what is written in it lies on the floor, seen from above at an angle. A line of one width
 * there is widest on the drawing where it runs down a line of the floor and thinnest where it runs across the
 * picture, which is what makes a road lie down. `lain` is a point of the drawing as the floor has it.
 */
const FLOOR = `matrix(${COS.toFixed(4)},.5,${(-COS).toFixed(4)},.5,0,0)`
const lain = ([x, y]: number[]) => [y + x / (2 * COS), y - x / (2 * COS)]
/**
 * Under Motion the road ahead of the walk is light, and no line says where: the colour of the road thins out over
 * `MIST` of the drawing past what walks, to `FAINT` of itself.
 */
const MIST = STEP * 0.85
const FAINT = 0.3
/** How light a card is under Motion once its station has been left: the stylesheet says the same of a card at rest. */
const LEFT = 0.4

/**
 * How wide a letter is, in ems: what Arial writes it, which Helvetica and the fonts made to stand in for them write
 * too. `WIDE` are the widths there are, and `ARIAL` says which each letter from the space to `~` has. Another letter
 * is counted wide. Bold words are a tenth wider. Work in code points so that wrapping an unbroken name never leaves
 * half a surrogate. The original text remains in the station's title.
 */
const WIDE = [191, 222, 260, 278, 333, 355, 389, 469, 500, 556, 584, 611, 667, 722, 778, 833, 889, 944, 1015]
const ARIAL = 'ddfjjqmaeegkdeddjjjjjjjjjjddkkkjsmmnnmlondimjpnomonmlnmrmmldddhjejjijjdjjbbibpjjjjeidjiniiiecek'
function advance(ch: string) {
  const code = ch.codePointAt(0)!
  return code > 0x2ff ? 1 : code < 32 || code > 126 ? 0.6 : WIDE[ARIAL.charCodeAt(code - 32) - 97] / 1000
}
const measure = (text: string, size: number, bold = false) =>
  [...text].reduce((sum, ch) => sum + advance(ch), 0) * size * (bold ? 1.1 : 1)

function wrap(text: string, room: number, limit: number): string[] {
  const rows: string[] = []
  let line = ''
  let width = 0
  for (const word of text.trim().split(/\s+/)) {
    const letters = [...word]
    const length = measure(word, 1)
    if (line && width + 0.278 + length > room) {
      rows.push(line)
      line = ''
      width = 0
    }
    if (line) {
      line += ' '
      width += 0.278
    }
    for (const ch of letters) {
      if (width + advance(ch) > room && line) {
        rows.push(line)
        line = ''
        width = 0
      }
      if (rows.length === limit) {
        rows[limit - 1] = `${[...rows[limit - 1]].slice(0, -2).join('').trimEnd()}…`
        return rows
      }
      line += ch
      width += advance(ch)
    }
  }
  if (line) rows.push(line)
  return rows
}

/**
 * Typeset a callout before placing the road. Rows are baselines relative to its top left corner, and each belongs to
 * a part, which comes as one under Motion: each badge over the title (its phase, when it is due, that the team is
 * here), its title, each tag, each sentence said of it, each thing it takes, each risk, each metric, who carries it.
 * The words of a sentence, of a thing it takes and of a risk that a writer marked, `==like this==`, are found again in
 * the rows they were broken in. A chart
 * has a small picture of the station before the title; on the floor its shape stands by the road.
 */
function callout(
  title: string,
  badges: string[][],
  small: boolean,
  width: number,
  marked: Tools['marked'],
  milestone?: Milestone,
) {
  const lines: Line[] = []
  let y = 0
  let part = 0
  /**
   * Words in rows, broken where the card ends: a twentieth of a row is kept for a font that writes wider than Arial,
   * and bold words are wider. Each marked run is told where it is in its row, `marks`: a sentence of a card has
   * them, what is said of it, what it takes and a risk, and a title or a name is written as it is.
   */
  function block(said: string, cls: string, size: number, leading: number, indent = 0, bullet = false, limit = 2) {
    const sentence = cls === 'detail' || cls === 'said'
    const [text, runs] = sentence ? marked(said) : [said, []]
    // each letter of the text that is not a space, marked or not: a row is those letters again, in their order
    const lit: boolean[] = []
    let [u, run] = [0, 0]
    for (const ch of runs.length ? text : '') {
      while (runs[run] && u >= runs[run][1]) run++
      if (/\S/.test(ch)) lit.push(Boolean(runs[run]) && u >= runs[run][0])
      u += ch.length
    }
    let letter = 0
    const bold = !sentence && cls !== 'credit'
    for (const [i, row] of wrap(text, (width - indent) / size / (bold ? 1.16 : 1.05), limit).entries()) {
      const marks: number[][] = []
      let [from, to, v] = [-1, 0, 0]
      for (const ch of lit.length ? row : '') {
        if (/\S/.test(ch)) {
          if (lit[letter++]) {
            if (from < 0) from = v
            to = v + ch.length
          } else if (from >= 0) {
            marks.push([from, to])
            from = -1
          }
        }
        v += ch.length
      }
      if (from >= 0) marks.push([from, to])
      lines.push({
        cls,
        text: row,
        x: indent,
        y: y + size,
        part,
        size,
        bullet: bullet && !i,
        ...(marks[0] && { marks }),
      })
      y += leading
    }
    part++
  }
  /** Badges in a row, each a part of its own, on the next row where the card ends: `tall` each, their words `size`. */
  function pills(badges: string[][], size: number, tall: number) {
    let x = 0
    for (const [cls, text] of badges) {
      // the words of a tag and of a date are set close, the others apart
      const apart = cls === 'tag' || cls === 'due' ? 0 : [...text].length * size * 0.05
      const wide = Math.min(width, measure(text, size, true) + apart + 20)
      if (x && x + wide > width) {
        x = 0
        y += tall + 6
      }
      lines.push({ cls, text, x, y: y + tall / 2 + size * 0.36, part: part++, size, pill: [wide, tall] })
      x += wide + 6
    }
    if (badges.length) y += tall
  }
  pills(badges, 12.5, 24)
  if (badges.length) y += 12
  const picture = small && (!milestone || milestone.kind || milestone.icon)
  const size = milestone ? 25 : 21
  block(title, milestone ? 'subject' : 'endpoint', size, size + 5, picture ? 38 : 0, false, 3)
  y += 8
  pills(milestone?.tags.map((tag) => ['tag', tag]) ?? [], 13, 24)
  if (milestone?.tags.length) y += 12
  // what is said of it, a paragraph each: the lead of the card, before what it takes
  for (const said of milestone?.say ?? []) {
    block(said, 'said', 17, 24, 0, false, 6)
    y += 10
  }
  for (const item of milestone?.items ?? []) {
    block(item, 'detail', 17, 23, 15, true)
    y += 6
  }
  for (const risk of milestone?.risks ?? []) {
    lines.push({ cls: 'risk', text: 'RISK', x: 0, y: y + 16, part, size: 11.5, pill: [44, 21] })
    block(risk, 'detail', 17, 23, 52, false, 3)
    y += 6
  }
  for (const { metric, value } of milestone?.set ?? []) {
    y += 4
    const text = `${metric} · ${value}`
    lines.push({
      cls: 'stat',
      text,
      x: 0,
      y: y + 20,
      part: part++,
      size: 16.5,
      pill: [Math.min(width, measure(text, 16.5, true) + 24), 30],
    })
    y += 34
  }
  if (milestone?.owner) {
    y += 6
    const initials = milestone.owner
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => [...word][0]?.toUpperCase())
      .join('')
    lines.push({ cls: 'who', text: initials, x: 0, y: y + 17.5, part, size: 12, pill: [26, 26] })
    // the name is level with the middle of the disc, which is taller than its letters
    y += 3
    block(milestone.owner, 'credit', 15.5, 23, 34, false, 1)
  }
  const subject = lines.filter((line) => line.cls === 'subject' || line.cls === 'endpoint')
  return { lines, height: y, picture, titleTop: (subject[0]?.y ?? size) - size, subject }
}

/** Sample the floor ribbon with horizontal tangents at each station. X increases even at a crest. */
function sway([x, y]: Floor, [next, down]: Floor): Floor[] {
  return Array.from({ length: 33 }, (_, i) => {
    const t = i / 32
    // Round the first and last quarter of an otherwise straight diagonal.
    const rise = t < 0.25 ? (8 * t * t) / 3 : t > 0.75 ? 1 - (8 * (1 - t) ** 2) / 3 : (4 * t - 0.5) / 3
    return [x + (next - x) * t, y + (down - y) * rise]
  })
}

/** A turn at the outside of a flat row. The two quarter circles stay beyond the callouts. */
function turn(a: Floor, b: Floor, side: number): Floor[] {
  const r = 34
  const edge = a[0] + (side > 0 ? WIDTH + 64 : -34)
  const points: Floor[] = [a]
  for (const lower of [false, true]) {
    for (let i = 0; i <= 12; i++) {
      const angle = ((i / 12 + Number(lower)) * Math.PI) / 2
      points.push([edge + side * r * Math.sin(angle), (lower ? b[1] - r : a[1] + r) - r * Math.cos(angle)])
    }
  }
  return [...points, b]
}

/**
 * The two drawings of a trail, with the type, the camera and the clock of a story. On the floor its road lies on the
 * grid of a story and winds across it: a slab in the colour of each phase, a plaza at each station, the shape of the
 * station behind it and its card over it or before it. Flat it is a chart: a dotted line through numbered stops, in
 * rows that turn at their ends, or one column where the stage is narrow. A pool of light in the colour of the
 * station lies under what walks, and rests where it lands.
 *
 * Under Motion (`filmed` of a view) a step is a slide. The cards of the stations ahead are not written and their road
 * is light; the colour of the road goes with what walks, and thins out ahead of it; and as the walk lands the station
 * comes part by part on the clock of the story: its plaza, its shape, which falls onto the floor, its card, which
 * opens from its tip, then each row of the card, in the time a step keeps for what springs up (see `storyOf`). The
 * camera rides with the walk, from the station it leaves to the one it lands at (`ride` of the play), and rests on
 * that one alone. The first step is the start, where nothing walks: the camera rests on it. The last step ends the
 * talk: sparks fly from where the way ends, and the camera stays on it. In the picture of one second, which is a
 * picture of a film, the card that stepped back at that step is back as it ends: a film ends on the whole drawing.
 */
export function ribbon(trail: Trail, flat: boolean, tools: Tools): Projection {
  const { esc, n, kindOf, bounds, use, own, symbols, pair, wiring, playing, framing, clock, eased, UNIT, DEFS } = tools
  const { marked, contour } = tools
  const width = flat ? WIDTH : BROAD
  const phases = new Map(
    trail.phases.map((phase, i) => [phase.id, { ...phase, tone: phase.tone ?? PALETTE[i % PALETTE.length] }]),
  )
  // the badges over the title of a milestone: its phase, when it is due, and that the team is here
  const cards = [
    callout(trail.start ?? 'Start', trail.start ? [['phase', 'START']] : [], flat, width, marked),
    ...trail.milestones.map((m, i) => {
      const phase = phases.get(m.phase ?? '')?.label.toUpperCase()
      const badges = [phase && ['phase', phase], m.by && ['due', `By ${m.by}`], trail.now === i && ['here', '● NOW']]
      return callout(
        m.title,
        badges.filter((badge) => !!badge),
        flat,
        width,
        marked,
        m,
      )
    }),
    ...(trail.goal !== undefined ? [callout(trail.goal, [['phase', 'GOAL']], flat, width, marked)] : []),
  ]
  const compose = (story: Story, asked: StoryView = {}, image = false) => {
    const column = flat && asked.narrow
    const cols = column ? 1 : Math.min(4, Math.ceil(cards.length / Math.ceil(cards.length / 4)))
    const icons = asked.icons ?? new Map()
    const feet = new Map<string, Floor>()
    const held = new Map<string, Box>()
    const routes = new Map<string, Route>()
    // each station in three parts, from the floor up: its shape, or in a chart the stem of its card, its stop, its card
    const stations: { open: string; parts: ((moves: Moves) => string)[]; sign: string }[] = []
    const signs: Box[] = []
    const tones: string[] = []
    let level = 0
    let rowHeight = 0
    story.actors.forEach((actor, i) => {
      const card = cards[i]
      const row = Math.floor(i / cols)
      if (flat && i && i % cols === 0) {
        level += rowHeight + (column ? 56 : 136)
        rowHeight = 0
      }
      rowHeight = Math.max(rowHeight, card.height)
      const col = row % 2 ? cols - 1 - (i % cols) : i % cols
      const [x, y] = flat ? [col * (width + 120), level] : [i * STEP, i % 2 ? 0 : RISE]
      const foot = at(x, y)
      feet.set(actor.id, foot)
      if (i) {
        const m = story.steps[i].messages[0]
        const before = feet.get(m.from)!
        const path = !flat
          ? sway(before, foot)
          : !column && i % cols === 0
            ? turn(before, foot, row % 2 ? 1 : -1)
            : [before, foot]
        routes.set(pair(m), { from: m.from, path, forth: true, back: false })
      }
      const milestone = trail.milestones[i - 1]
      const tone =
        actor.tone ??
        phases.get(actor.zone ?? '')?.tone ??
        (i === 0 ? 'sand' : milestone ? PALETTE[(i - 1) % PALETTE.length] : tones[i - 1])
      tones.push(tone)
      // The shape of its kind. A kind that is the name of an icon is a plinth, with the card of the icon on it, as in
      // a story; an icon written with `icon` is a badge in the corner of the shape.
      const kind = kindOf(actor.kind, icons)
      const glyph = kind === kindOf(actor.kind) ? undefined : icons.get(actor.kind)
      const badge = icons.get(actor.icon ?? '')
      const low = -0.3 * UNIT
      const shape =
        kind.draw(0, 0) +
        (glyph && !flat
          ? `<polygon class="back${own(glyph)}" points="-20,${n(low)} 20,${n(low)} 20,${n(low - 40)} -20,${n(low - 40)}"/>`
          : '')
      const [l, r, t] = bounds(shape)
      // On the floor the card of a station on the far lane stands over its shape, and one on the near lane before its
      // plaza. In a chart it hangs under its stop, and in a column it is beside it.
      const over = !flat && i % 2 === 1
      const top = column
        ? y - 12
        : flat
          ? y + SPACE
          : over
            ? y - BACK + t * SMALL - 11 - OFF - PAD - card.height
            : y + 21 + 11 + OFF + PAD
      const left = column ? x + 40 : flat ? x + 18 : x - width / 2
      const room = flat ? 0 : PAD
      const box: Box = [left - room, left + width + room, top - room, top + card.height + room]
      const reach = flat ? 22 : 50
      held.set(actor.id, [
        Math.min(x - reach, box[0]),
        Math.max(x + reach, box[1]),
        Math.min(flat ? y - 22 : y - BACK + t * SMALL - 4, box[2]),
        Math.max(y + 22, box[3]),
      ])
      // Its sign, for a stage that shows the way from far: where its card is, over its shape or before its plaza, the
      // number of a milestone over its title. An image is never far, and has none.
      const name = milestone ? wrap(milestone.title, SIGN / TALL / 1.16, 3) : [i ? 'GOAL' : 'START']
      const head = milestone ? 128 : 0
      const high = head + name.length * (TALL + 6)
      const hung = over ? y - BACK + t * SMALL - OFF - high : y + 21 + OFF
      if (!flat && !image) signs.push([x - SIGN / 2, x + SIGN / 2, hung, hung + high])
      const sign =
        flat || image
          ? ''
          : `<g class="sign" transform="translate(${x},${n(hung)})">${milestone ? `<circle class="disc" cy="54" r="54"/><text class="number" y="75">${i}</text>` : ''}${name.map((row, j) => `<text class="title${milestone ? '' : ' end'}" y="${head + TALL * 0.82 + j * (TALL + 6)}">${esc(row)}</text>`).join('')}</g>`
      let art = ''
      if (card.picture) {
        const icon = glyph ?? badge
        const sy = card.titleTop
        const bottom = UNIT * 0.98
        const scale = 30 / Math.max(r - l, bottom - t)
        if (!glyph && Number.isFinite(scale) && Number.isFinite(l)) {
          art = `<g class="token illustration" transform="translate(${n(15 - ((l + r) * scale) / 2)},${n(sy + 14 - ((t + bottom) * scale) / 2)}) scale(${scale.toFixed(3)})">${shape}</g>`
        }
        if (icon) {
          const [ix, iy, size] = glyph ? [0, sy, 29] : [17, sy - 2, 16]
          art +=
            (own(icon) ? `<rect class="back own" x="${ix}" y="${iy}" width="${size}" height="${size}" rx="3"/>` : '') +
            use(icon, ix, iy, size)
        }
      }
      // the tab behind a title, where there is one: a title of spaces has no row
      const tab =
        !flat && milestone && card.subject.length
          ? `<rect class="tab" x="-8" y="${card.titleTop - 2}" width="${n(Math.min(width + 8, Math.max(0, ...card.subject.map((line) => line.x + 16 + measure(line.text, line.size, true)))))}" height="${card.subject.length * 30 + 3}" rx="8"/>`
          : ''
      // The rows of the card, part by part. The title has its picture. A badge is on its pill, and one that is a
      // part by itself grows about its middle, `pivots`. Words that are marked have the stroke of a marker under
      // them, a box as wide as Arial writes them: the row is written that long, so the box is under its words in a
      // font that writes them wider or closer too. Under Motion it is drawn across from where it starts, `strokes`.
      const rows: string[] = []
      const pivots: (number[] | undefined)[] = []
      const strokes: [stroke: string, from: number[]][][] = []
      for (const line of card.lines) {
        const [wide, tall] = line.pill ?? [0, 0]
        const middle = line.y - line.size * 0.36
        pivots[line.part] = wide && !rows[line.part] ? [line.x + wide / 2, middle] : undefined
        for (const [a, b] of line.marks ?? []) {
          const from = line.x + measure(line.text.slice(0, a), line.size)
          strokes[line.part] ??= []
          strokes[line.part].push([
            `<rect class="hl" x="${n(from - 3)}" y="${n(line.y - line.size * 0.86)}" width="${n(measure(line.text.slice(a, b), line.size) + 6)}" height="${n(line.size * 1.16)}" rx="4"/>`,
            [from - 3, middle],
          ])
        }
        // A run marked in what is said is in the full ink: the lighter ink of the rest reads at 3.25:1 on the stroke
        // of the dark theme. The row is cut by its runs before `esc`, which makes a letter longer.
        const runs = line.cls === 'said' ? (line.marks ?? []) : []
        const words =
          runs
            .map(
              ([a, b], k) =>
                `${esc(line.text.slice(runs[k - 1]?.[1] ?? 0, a))}<tspan class="kept">${esc(line.text.slice(a, b))}</tspan>`,
            )
            .join('') + esc(line.text.slice(runs.at(-1)?.[1] ?? 0))
        rows[line.part] =
          (rows[line.part] ?? (line.part === card.subject[0]?.part ? art : '')) +
          (line.bullet ? `<circle class="item-dot" cx="4" cy="${n(middle)}" r="2.5"/>` : '') +
          (wide
            ? `<rect class="chip ${line.cls}" x="${n(line.x)}" y="${n(middle - tall / 2)}" width="${n(wide)}" height="${tall}" rx="${line.cls === 'stat' ? 8 : tall / 2}"/>`
            : '') +
          `<text class="${wide ? 'badge ' : ''}${line.cls}" x="${n(line.x + wide / 2)}" y="${n(line.y)}"${line.marks ? ` textLength="${n(measure(line.text, line.size))}"` : ''}>${words}</text>`
      }
      const written = rows.flatMap((row, part) => (row ? [part] : []))
      // A card of the floor is a sign: a panel with a tip towards its station and its shadow under it, and for a
      // milestone its number on a disc at the corner. The tip is in the edge that faces the station.
      const [pl, pr, pt, pb, mid, c] = [-PAD, width + PAD, -PAD, card.height + PAD, width / 2, 16]
      const edge = `M${pl + c},${pt}${over ? '' : `H${mid - 11}l11,-11l11,11`}H${pr - c}a${c},${c} 0 0 1 ${c},${c}V${pb - c}a${c},${c} 0 0 1 ${-c},${c}${over ? `H${mid + 11}l-11,11l-11,-11` : ''}H${pl + c}a${c},${c} 0 0 1 ${-c},${-c}V${pt + c}a${c},${c} 0 0 1 ${c},${-c}Z`
      const panel = `<path class="cast" d="${edge}" transform="translate(0,7)"/><path class="panel" d="${edge}"/>`
      // its number, in a ring that is closed as far as the way has got by this milestone
      const pin = `cx="${pl + 4}" cy="${pt + 4}"`
      const disc = `<circle class="gauge" ${pin} r="21"/><circle class="gauge so" ${pin} r="21" pathLength="1" stroke-dasharray="${(i / trail.milestones.length).toFixed(3)} 1" transform="rotate(-90 ${pl + 4} ${pt + 4})"/><circle class="disc" ${pin} r="15"/><text class="number" x="${pl + 4}" y="${pt + 9.5}">${i}</text>`
      const stem = column ? `M${x},${y}h30` : `M${x},${y}V${top + card.height}`
      const numbered = i > 0 && i <= trail.milestones.length
      const stop = flat
        ? `<circle class="stop" cx="${x}" cy="${y}" r="${numbered ? 15 : 10}"/>` +
          (numbered
            ? `<text class="number" x="${x}" y="${y + 5}">${i}</text>`
            : `<circle class="terminal" cx="${x}" cy="${y}" r="4"/>`)
        : `<ellipse class="curb" cx="${x}" cy="${y + 5}" rx="27" ry="15.6"/><ellipse class="stop" cx="${x}" cy="${y}" rx="27" ry="15.6"/>` +
          (numbered ? '' : `<ellipse class="terminal" cx="${x}" cy="${y}" rx="8" ry="4.6"/>`)
      const shade = `<ellipse class="shadow" cy="2" rx="${n(UNIT * 1.08)}" ry="${n(UNIT * 0.62)}"/>`
      const stand = `<g transform="scale(${SMALL})">${contour(shape)}${shape}</g>${glyph ? use(glyph, -13.5, t * SMALL + 4.5, 27) : ''}${badge ? `<circle class="back${own(badge)}" cx="${n(r * SMALL - 12)}" cy="${n(t * SMALL + 12)}" r="12"/>${use(badge, r * SMALL - 20, t * SMALL + 4, 16)}` : ''}`
      // The rows come one after the other from `first`, each in a third of a second, in the time the card has left,
      // however many they are. The tab of a title is drawn across under it, a badge and a metric grow from their
      // pill, and the stroke of a marker is drawn across its words a moment after they come.
      const first = flat ? 0.14 : 0.22
      const gap = Math.min(0.085, (0.56 - first) / Math.max(1, written.length - 1))
      stations.push({
        open: `<g class="station k-${tone}" data-actor="${esc(actor.id)}"><title>${esc(actor.label)}</title>`,
        parts: [
          // its shadow grows on the floor as the shape falls to it
          ({ pop, drop, draw }) =>
            flat
              ? draw(0.02, 'stem', stem)
              : `<g class="token" transform="translate(${x},${y - BACK})">${pop(-0.14, shade, [0, 2], [0, 1], 0.28)}${drop(-0.14, stand)}</g>`,
          // its stop is there before the walk, as the stops ahead are, and the road has no end under it: it swells
          // as the walk lands
          ({ pop }) => pop(-0.12, stop, foot, [1, 1.22, 1]),
          ({ rise, pop }) =>
            `<g class="callout" transform="translate(${left},${top})">${
              flat
                ? ''
                : rise(0.08, pop(0.08, panel, [mid, over ? pb + 11 : pt - 11], [0.6, 1.03, 1], 0.42)) +
                  (numbered ? pop(0.3, disc, [pl + 4, pt + 4]) : '') +
                  (tab && pop(first + written.indexOf(card.subject[0].part) * gap, tab, [-8, 0], ['0 1', '1 1'], 0.3))
            }${written
              .map((part, p) => {
                const after = first + p * gap
                const row =
                  (strokes[part] ?? [])
                    .map(([stroke, from]) => pop(Math.min(after + 0.18, 0.58), stroke, from, ['0 1', '1 1'], 0.3))
                    .join('') + rows[part]
                const about = pivots[part]
                return about ? pop(after, row, about, [0, 1.1, 1], 0.34) : rise(after, row, [0, 10])
              })
              .join('')}</g>`,
        ],
        sign,
      })
    })
    const ways = wiring(routes, at)
    // the middle of each stretch as the floor has it, which its slab is drawn along: every other point is enough
    const lanes = [...routes.values()].map(
      ({ path }) =>
        `M${path
          .filter((_, i) => i % 2 === 0)
          .map((point) => lain(point).map(n).join(','))
          .join('L')}`,
    )
    // Two arrows in the middle of each stretch say which way it goes, painted on the road: there it runs down a line
    // of the floor, one way where it comes nearer and the other where it goes further.
    const arrows = (flat ? [] : [...routes.values()]).map(({ path }) => {
      const [u, v] = lain(path[16]).map(Math.round)
      return path[32][1] > path[0][1]
        ? `M${u - 13},${v - 8}l8,8l-8,8M${u + 3},${v - 8}l8,8l-8,8`
        : `M${u - 8},${v + 13}l8,-8l8,8M${u - 8},${v - 3}l8,-8l8,8`
    })
    const points = [...routes.values()].flatMap((r) => r.path)
    // Include the outside turns and the longest callout in the camera's overview. A heading belongs to an export;
    // a player already gives the same title and subtitle above its stage.
    const all = [...held.values(), ...signs]
    const x0 = Math.min(...all.map((b) => b[0]), ...points.map((p) => p[0])) - 18
    const x1 = Math.max(...all.map((b) => b[1]), ...points.map((p) => p[0])) + 18
    const top = Math.min(...all.map((b) => b[2])) - 18
    // a player lays its controls over the lower edge of its stage: the floor of one goes on a little under the cards
    const bottom = Math.max(...all.map((b) => b[3])) + (flat || image ? 18 : 64)
    const header = image ? wrap(trail.title, (x1 - x0 - 32) / 34, 3) : []
    const sub = image && trail.subtitle ? wrap(trail.subtitle, (x1 - x0 - 32) / 16, 3) : []
    const y0 = top - header.length * 38 - sub.length * 21 - (image ? 18 : 0)
    const frame = [x0, y0, x1 - x0, bottom - y0].map((value) => Math.round(value * 100) / 100)
    const title = [
      ...header.map((s, i) => `<text class="heading" x="${x0 + 16}" y="${y0 + 35 + i * 38}">${esc(s)}</text>`),
      ...sub.map(
        (s, i) => `<text class="subtitle" x="${x0 + 16}" y="${y0 + header.length * 38 + 18 + i * 21}">${esc(s)}</text>`,
      ),
    ].join('')
    const ring = (i: number) => {
      const foot = feet.get(story.actors[i]?.id)
      return !foot
        ? ''
        : flat
          ? `<circle class="arrival" cx="${foot[0]}" cy="${foot[1]}" r="21"/>`
          : `<ellipse class="arrival" cx="${foot[0]}" cy="${foot[1]}" rx="36" ry="20.8"/>`
    }
    // the light of each colour a station has: the same in every drawing, so one name serves them all
    const lights = [...new Set(tones)]
      .map(
        (tone) =>
          `<radialGradient id="tritone-pool-${tone}" class="tint k-${tone}"><stop class="glow" offset="0" stop-opacity=".34"/><stop class="glow" offset="1" stop-opacity="0"/></radialGradient>`,
      )
      .join('')
    const glow = flat ? 'rx="72" ry="72"' : 'rx="190" ry="110"'
    /** What a camera shows of station `i`: its plaza, its shape and its card, with floor around them. */
    const slide = (i: number) => {
      const box = held.get(story.actors[i]?.id)
      return box && [box[0] - 48, box[2] - 40, box[1] - box[0] + 96, box[3] - box[2] + 80]
    }
    return (view = asked) => {
      // A trail is walked at one pace, with a camera or with none: nothing is read along its road, and a talk does
      // not wait for a walk.
      const time = clock(story, { ...view, filmed: false })
      const { k, loop, motion, starts, ends, hop, share, within, timing } = time
      const film = Boolean(view.filmed) && !loop
      // A step is a station, and all but the first walk to theirs from the one before, along stretch `k - 1` of the
      // road. A step that walks and plays under Motion is a slide, and the last one ends the talk
      const slides = film && motion && k > 0
      const last = k === story.steps.length - 1
      // the second the walk of the step lands, which what comes at its station is counted from
      const land = starts[k] + hop
      /**
       * On the clock: what it is written in goes through `values`, evenly, from second `a` to `b`, each on the curve
       * `ease`: slowing to it, unless it is told another.
       */
      const tween = (name: string, a: number, b: number, values: (string | number)[], type = '', ease = '.2 .8 .2 1') =>
        `<animate${type && `Transform type="${type}" additive="sum"`} attributeName="${name}" ${timing} calcMode="spline" keySplines="0 0 1 1;${`${ease};`.repeat(values.length - 1)}0 0 1 1" keyTimes="0;${values.map((_, i) => share(a + ((b - a) * i) / (values.length - 1)).toFixed(4)).join(';')};1" values="${values[0]};${values.join(';')};${values.at(-1)}"/>`
      /** `inner` with a motion about a point of the drawing: grown from it. */
      const about = ([x, y]: number[], moves: string, inner: string) =>
        `<g transform="translate(${x},${y})">${moves}<g transform="translate(${-x},${-y})">${inner}</g></g>`
      const still: Moves = {
        rise: (_, inner) => inner,
        pop: (_, inner) => inner,
        drop: (_, inner) => inner,
        draw: (_, cls, d) => `<path class="${cls}" d="${d}"/>`,
      }
      const come: Moves = {
        rise: (after, inner, from) =>
          `<g opacity="0">${tween('opacity', land + after, land + after + 0.3, [0, 1])}${from ? tween('transform', land + after, land + after + 0.34, [from.join(' '), '0 0'], 'translate', '.16 1 .3 1') : ''}${inner}</g>`,
        pop: (after, inner, point, sizes = [0, 1.12, 1], seconds = 0.45) =>
          about(point, tween('transform', land + after, land + after + seconds, sizes, 'scale'), inner),
        // it falls ever faster, and gives as it lands: wider and lower, then taller, then itself
        drop: (after, inner) =>
          `<g opacity="0">${tween('opacity', land + after, land + after + 0.1, [0, 1])}${tween('transform', land + after, land + after + 0.28, ['0 -60', '0 0'], 'translate', '.5 0 1 .5')}<g>${tween('transform', land + after + 0.28, land + after + 0.64, ['1 1', '1.1 .86', '.97 1.05', '1 1'], 'scale')}${inner}</g></g>`,
        draw: (after, cls, d) =>
          `<path class="${cls}" d="${d}" pathLength="1" stroke-dasharray="1 2" stroke-dashoffset="1">${tween('stroke-dashoffset', land + after, land + after + 0.3, [1, 0])}</path>`,
      }

      const [lines, dots] = playing(time, routes, at)
      // on the floor what walks is a ball over its shadow, which rolls down the middle of the road
      const walker = flat
        ? dots
        : dots
            .replaceAll('<circle class="pkt goes" r="5.5">', '<g class="walker">')
            .replaceAll(
              '</circle>',
              '<ellipse class="cast" cy="1" rx="9" ry="5"/><circle class="pkt goes" cy="-9" r="8"/><circle class="glint" cx="-2.5" cy="-11.5" r="2.5"/></g>',
            )
      // and under it, on the floor, a pool of light in the colour of the station it walks to, which goes where it
      // goes: a drawing that does not move has it where the way has got to
      let lit = loop ? 0 : k - 1
      const pools = dots
        .replace(
          /<circle class="pkt goes" r="5.5">/g,
          () => `<ellipse class="pool" ${glow} fill="url(#tritone-pool-${tones[++lit]})">`,
        )
        .replaceAll('</circle>', '</ellipse>')
      /** The slab of stretch `i`: its side under its top, each a line of the floor. */
      const slab = (i: number) =>
        `<path class="side" d="${lanes[i]}" transform="translate(0,${DEEP}) ${FLOOR}"/><path class="top" d="${lanes[i]}" transform="${FLOOR}"/><path class="way" d="${arrows[i]}" transform="${FLOOR}"/>`
      // The road, a stretch for each walk. Under Motion what is ahead of the walk is light. On the floor no line says
      // where: the whole road is seen through a mist (`veil`), which goes where the walk goes. A chart, whose road is
      // a dotted line, has each stretch ahead light, and the one that is walked comes into its ink.
      const veil = `tritone-veil-${k}${motion ? '' : 's'}`
      const bands = ways
        .map(({ d }, i) => {
          const tone = `band k-${tones[i + 1]}`
          if (!flat) return `<g class="${tone}">${slab(i)}<path class="lane" d="${d}"/></g>`
          const band = `<path class="${tone}" d="${d}"/>`
          return !film || i < k - 1 || (i === k - 1 && !motion)
            ? band
            : i >= k
              ? `<g class="ahead">${band}</g>`
              : `<g opacity="${FAINT}">${tween('opacity', starts[k], land, [FAINT, 1])}${band}</g>`
        })
        .join('')
      const road = film && !flat ? `<g mask="url(#${veil})">${bands}</g>` : bands
      const walked = ways.map(({ d }, i) => within(ends[i + 1], Infinity, `<path class="walked" d="${d}"/>`)).join('')
      // the ring of a station comes as the walk gets there, and the one of the start is there at once
      const focus = story.steps
        .map((_, i) => within(starts[i] + (i && hop * 0.76), ends[i], ring(i), hop * 0.24))
        .join('')
      // the beat of an arrival: two rings that spread from the station, one after the other, and are gone
      const there = feet.get(story.actors[k]?.id)
      /**
       * The mist over the road of a slide: its colour is whole as far as what walks has got, and thins out past it
       * over `MIST`, to `FAINT`. What walks is `eased` along its way as it is drawn, and the stations of a floor go
       * across the drawing in their order: the mist is told where the walk is across the drawing at nine moments of
       * it. With no Motion it rests where the walk landed. Every drawing of a step writes the same mist, so its name
       * says the step alone.
       */
      const fronts = () => {
        const { path } = [...routes.values()][k - 1]
        let sum = 0
        const far = path.map((p, i) => {
          sum += i ? Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0
          return sum
        })
        return Array.from({ length: 9 }, (_, q) => {
          const gone = eased(q / 8) * sum
          const j = Math.max(1, (far.findIndex((part) => part >= gone) + far.length) % far.length)
          const [[x], [next]] = [path[j - 1], path[j]]
          return n(x + ((next - x) * (gone - far[j - 1])) / (far[j] - far[j - 1] || 1) + 14)
        })
      }
      const mist =
        film && !flat && there
          ? `<linearGradient id="${veil}-g" gradientUnits="userSpaceOnUse" x2="${n(MIST)}"${slides ? `>${tween('gradientTransform', starts[k], land, fronts(), 'translate', '0 0 1 1')}` : ` gradientTransform="translate(${there[0] + 14})">`}<stop stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="${FAINT}"/></linearGradient><mask id="${veil}" maskUnits="userSpaceOnUse" x="-99999" y="-99999" width="199998" height="199998"><rect x="-99999" y="-99999" width="199998" height="199998" fill="url(#${veil}-g)"/></mask>`
          : ''
      const beat =
        motion && !loop && k && there
          ? [
              [0, 2.4, 0.9],
              [0.18, 3.2, 0.5],
            ]
              .map(([after, size, solid]) =>
                within(
                  land + after,
                  ends[k],
                  about(
                    there,
                    tween('transform', land + after, land + after + 0.7, [1, size], 'scale'),
                    `<g>${tween('opacity', land + after, land + after + 0.7, [solid, 0])}${ring(k)}</g>`,
                  ),
                ),
              )
              .join('')
          : ''
      // the end of the way: sparks in every colour fly from over the last station, slow down, and fall as they go out
      const sparks =
        slides && last && there
          ? Array.from({ length: 14 }, (_, i) => {
              const angle = (i / 14) * 2 * Math.PI + 0.3
              const far = 46 + (i % 3) * 16
              const [dx, dy] = [Math.cos(angle) * far, Math.sin(angle) * far * 0.6 - 30]
              const from = land + 0.06 + (i % 4) * 0.03
              return `<g opacity="0">${tween('opacity', from, from + 0.75, [0, 1, 1, 0])}${tween('transform', from, from + 0.75, ['0 0', `${n(dx)} ${n(dy)}`, `${n(dx * 1.15)} ${n(dy + 22)}`], 'translate')}<circle class="spark k-${PALETTE[i % PALETTE.length]}" cx="${there[0]}" cy="${there[1] - (flat ? 0 : BACK + 34)}" r="${3.5 + (i % 3)}"/></g>`
            }).join('')
          : ''
      const now = loop ? (trail.now ?? -1) + 1 : k
      const settled = ways
        .slice(0, now)
        .map(({ d }) => `<path class="walked" d="${d}"/>`)
        .join('')
      const rests = feet.get(story.actors[now]?.id)
      const spot = rests
        ? `<ellipse class="pool" cx="${rests[0]}" cy="${rests[1]}" ${glow} fill="url(#tritone-pool-${tones[now]})"/>`
        : ''
      // Under Motion a station ahead is its stop alone, the one the walk leaves has its card step back as the walk
      // sets off, and the one it lands at comes part by part. The picture of one second is a picture of a film, which
      // ends on the whole drawing: there the card that stepped back at the last step would be the one that is faint,
      // so in such a picture it is back as that step ends, a fifth of the step each way.
      const away =
        time.still && last
          ? tween('opacity', starts[k], ends[k], [1, LEFT, LEFT, LEFT, LEFT, 1])
          : tween('opacity', starts[k], starts[k] + 0.4, [1, LEFT])
      const drawn = stations
        .map(({ open, parts, sign }, i) => {
          const [shape, stop, card] = parts.map((part) => part(slides && i === k ? come : still))
          const said = slides && i === k - 1 ? `<g>${away}${card}</g>` : card
          return `${open}${film && i > k ? stop : shape + stop + said + sign}</g>`
        })
        .join('')
      // The floor of a story under it all, on the floor: in the frame and fading towards its edges, or laid far past it
      // in a canvas, whose stage is what ends it
      const far = view.endless ? 20000 : 0
      const floor = flat
        ? ''
        : `<rect class="floor" x="${n(frame[0] - far)}" y="${n(frame[1] - far)}" width="${n(frame[2] + far * 2)}" height="${n(frame[3] + far * 2)}" fill="url(#tritone-grid)"${far ? '' : ' mask="url(#tritone-fade-mask)"'}/>`
      // From the floor up: the light, the road, what was walked and what is being walked down its middle, the
      // stations, and on the floor what lands on a plaza over it. In a chart a stop covers what lands on it, and
      // keeps its number.
      const body = `<style>${ribbonCss}${time.still ? '' : quietCss}</style>${flat ? '<defs>' : DEFS}${lights}${mist}${symbols(icons)}</defs>${floor}<g class="${flat ? 'chart' : 'ribbon'}">${title}<g class="journey">${motion ? pools : spot}</g><g class="quiet">${spot}</g>${road}<g class="journey">${walked}${lines}${flat ? walker + focus + beat + sparks : ''}</g><g class="quiet">${settled}${ring(now)}</g>${drawn}${flat ? '' : `<g class="journey">${focus}${beat}${walker}${sparks}</g>`}</g>`
      const play = framing(time, routes, feet, at, held, [], frame)
      const [leaves, comes] = [slide(k - 1), slide(k)]
      return {
        viewBox: frame.join(' '),
        body,
        feet,
        ways,
        most: 1,
        place: () => [],
        // The camera of a slide rides with the walk, from the station it leaves to the one it lands at, and rests
        // there, at the end of the way as anywhere. On the first step, where nothing walks, it rests on the start;
        // and so does the shot of that step with no camera, which is nobody's otherwise, and so the whole drawing:
        // a narrow chart, which shows the shot of its step, would show its whole column, too small to read.
        play: comes && (film || !k) ? { ...play, ride: leaves && [leaves, comes], group: comes } : play,
      }
    }
  }
  return {
    ground: compose,
    draw: (story, view) => compose(story, view, true)(view),
    // Stations are fixed; the player pans the entire ribbon.
    place: () => new Map(),
    of: () => ({ at, under: at }),
  }
}

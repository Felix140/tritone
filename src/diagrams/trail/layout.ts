import type { Actor, Step, Story } from '../story/types'
import type { Milestone, Trail } from './types'

/** How many characters a line of a card holds: a card is about as wide as two shapes. */
const WIDE = 28
/** How many stations a row of the road holds on the floor, before it turns back. */
const ROW = 4
/**
 * How many cells apart two stations of a row stand on the floor, and how many further back the next row is: far enough
 * for the card of a station to stand to its right, over the road that goes on from it and under the row behind.
 */
const APART = 2
const BACK = 3
/** How many points the road is written as from one station to the next: enough for its curve to read as one. */
const FINE = 24
/** The ids of the two stations a writer does not name. No id of the text has a colon, so none is theirs. */
const [START, GOAL] = [':start', ':goal']

// counted in characters, not in the two halves some are written as, as a label of a story is cut
const cut = (line: string) =>
  [...line].length > WIDE
    ? `${[...line]
        .slice(0, WIDE - 1)
        .join('')
        .trimEnd()}…`
    : line

/**
 * A text in lines of a card, `most` of them: broken between two words where the next would go past `WIDE`, and cut
 * with an ellipsis where it has more to say. The first line starts with `lead`, and the others two characters in where
 * it has one, with spaces that do not break, which a drawing keeps.
 */
function lines(text: string, most: number, lead = ''): string[] {
  const hang = lead && '\u00a0\u00a0'
  const all: string[] = []
  let [line, empty] = [lead, true]
  for (const word of text.trim().split(/\s+/)) {
    if (!empty && [...line, ...word].length + 1 > WIDE) {
      all.push(line)
      ;[line, empty] = [hang, true]
    }
    line += (empty ? '' : ' ') + word
    empty = false
  }
  all.push(line)
  return all.slice(0, most).map((kept, i) => cut(i === most - 1 && all.length > most ? `${kept}…` : kept))
}

/** The card of a milestone, the `n`th of its trail: its number and its title, when it is due, what it takes, what
 * could stop it and who carries it. */
function cardOf(milestone: Milestone, n: number): string[] {
  const [head, due] = [`${n} · ${milestone.title}`, milestone.by ? `by ${milestone.by}` : '']
  // when it is due is said after the title, where the two fit on the line, or under it
  const fits = due && [...head, ...due].length + 3 <= WIDE
  return [
    cut(fits ? `${head} · ${due}` : head),
    ...(due && !fits ? [cut(due)] : []),
    ...milestone.items.flatMap((item) => lines(item, 2, '• ')),
    ...milestone.risks.flatMap((risk) => lines(risk, 2, 'risk: ')),
    ...(milestone.owner ? [cut(`owner: ${milestone.owner}`)] : []),
  ]
}

type Cell = [number, number]

/**
 * The road from the station at `a` to the one at `b`, as points of it in cells: a curve that leaves the first the way
 * its row is walked, `out`, and reaches the second the way its own is, `into`. Along a row it sways from one lane to
 * the other, flat at each station. Where a row ends it turns round to the next, a bend as wide as the two rows are
 * apart.
 */
function bend(a: Cell, b: Cell, out: Cell, into: Cell): Cell[] {
  const gap = [b[0] - a[0], b[1] - a[1]]
  const turns = out[0] !== into[0] || out[1] !== into[1]
  // how far each end pulls the curve its own way: two thirds of the way across makes a turn round, half of the way
  // along a sway that is flat at both ends
  const pull = turns ? (Math.hypot(gap[0], gap[1]) * 2) / 3 : Math.abs(gap[0] * out[0] + gap[1] * out[1]) / 2
  return Array.from({ length: FINE + 1 }, (_, i): Cell => {
    const [t, u] = [i / FINE, 1 - i / FINE]
    const point = (k: number) =>
      u ** 3 * a[k] + 3 * u * u * t * (a[k] + out[k] * pull) + 3 * u * t * t * (b[k] - into[k] * pull) + t ** 3 * b[k]
    return [point(0), point(1)]
  })
}

/**
 * A trail as a story, which the drawings and the player of stories draw: see `road` of a story.
 *
 * - A station is an actor on its cell: the start, a house, each milestone, the shape of its kind or the plinth of its
 *   icon, a ticked box with neither, and the goal, a flag. Each has its card, and a milestone the colour of its phase
 *   unless it has its own. A trail that says no start starts all the same, at a station that says so.
 * - A phase is a zone, and its milestones stand in it.
 * - A milestone is a step: the walk from the station before it, with its narration and its metrics. Reaching the goal
 *   is the last step, which says the goal. A station takes part from its step on: before it, it is at rest.
 *
 * On the floor the road is a serpentine: rows of up to `ROW` stations, `APART` cells from one to the next and on two
 * lanes in turn, a cell apart, so the road sways along its row; each row is `BACK` cells further back than the one
 * before and walked the other way, from the cell the last one ended over, where the road turns round. A phase stands
 * on one plate, so its milestones stay together: one that does not fit in what is left of a row starts the next, and
 * so does whatever follows a phase that took more than one row, whose plate is as wide as its rows. `flat` is the
 * road seen from straight above, where it sways down the drawing between two columns with the cards beside it, as a
 * list reads: a station under the one before it, as many cells down as its card is tall, and one more between two
 * phases, so their plates do not touch. The road itself is the way of each step's message, `via`: see `bend`.
 *
 * `opens` is the step the trail opens on: that of the milestone marked `now`, or the first.
 */
export function storyOf(trail: Trail, flat: boolean): { story: Story; opens: number } {
  const tones = new Map(trail.phases.map((phase) => [phase.id, phase.tone]))
  const stations: (Actor & { said: Pick<Step, 'title' | 'say' | 'set'>; heads?: Cell })[] = [
    {
      id: START,
      kind: 'home',
      label: trail.start ?? 'Start',
      card: lines(trail.start ?? 'Start', 3),
      said: { title: '', say: [], set: [] },
    },
    ...trail.milestones.map((milestone, i) => {
      const tone = milestone.tone ?? tones.get(milestone.phase ?? '')
      return {
        id: milestone.id,
        // an icon alone is what stands at the station, on its plinth: with a kind, it is the badge of the shape
        kind: milestone.kind ?? milestone.icon ?? 'check',
        label: milestone.title,
        ...(milestone.kind && milestone.icon && { icon: milestone.icon }),
        ...(tone && { tone }),
        ...(milestone.phase && { zone: milestone.phase }),
        card: cardOf(milestone, i + 1),
        said: { title: milestone.title, say: milestone.say, set: milestone.set },
      }
    }),
    ...(trail.goal === undefined
      ? []
      : [
          {
            id: GOAL,
            kind: 'flag',
            label: trail.goal,
            card: lines(trail.goal, 3),
            said: { title: 'Goal', say: [trail.goal], set: [] },
          },
        ]),
  ]

  // the cell of each station, in the order of the way
  let [col, row, way, held, spanned, lane] = [-2 * APART, 0, 1, 0, false, 1]
  stations.forEach((station, i) => {
    const before = stations[i - 1]
    if (flat) {
      // a row of the flat view is 120 tall, and a card 22 and 16 for each line under its head
      const down = before ? Math.max(1, Math.ceil((before.card!.length * 16 + 18) / 120)) : 0
      row += down + (before?.zone && station.zone && before.zone !== station.zone ? 1 : 0)
      station.at = [i % 2, row]
      station.heads = [0, 1]
      return
    }
    // how many stations its phase still has to place, itself among them: what has to fit in the row
    const run = station.zone ? stations.slice(i).findIndex((next) => next.zone !== station.zone) : 1
    const opening = before?.zone !== station.zone || !station.zone
    if (i > 1 && ((opening && (held + (run < 0 ? stations.length - i : run) > ROW || spanned)) || held === ROW)) {
      // the next row, further back, walked the other way from the cell over the last
      spanned = !opening
      ;[row, way, held, lane] = [row - BACK, -way, 0, 0]
    } else [col, lane] = [col + way * APART, 1 - lane]
    held = i ? held + 1 : 0
    station.at = [col, row - lane]
    station.heads = [way, 0]
  })

  return {
    story: {
      title: trail.title,
      ...(trail.subtitle && { subtitle: trail.subtitle }),
      actors: stations.map(({ said, heads, ...actor }) => actor),
      zones: trail.phases.map(({ id, label, tone }) => ({ id, label, ...(tone && { tone }) })),
      steps: stations.slice(1).map(({ id, at, heads, said }, i) => ({
        ...said,
        messages: [
          { from: stations[i].id, to: id, kind: 'goes', via: bend(stations[i].at!, at!, stations[i].heads!, heads!) },
        ],
        notes: [],
        pops: [],
      })),
      road: true,
    },
    opens: trail.now ?? 0,
  }
}

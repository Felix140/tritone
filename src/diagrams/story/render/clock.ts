import type { Step, Story } from '../types'
import type { StoryView } from './renderer'

const HOP = 1.3 // seconds a message takes to cross
const REST = 2.4 // seconds a step stays after its last message, when looping
const SLOW = 1.5 // how many times as long a message takes while a camera follows it
const LEAD = 0.8 // and the seconds a filmed step waits before its first message
const POP = 0.9 // seconds a step with something that springs up goes on for: the time it takes to be seen
const DIM = 0.2 // how light what has not taken part yet is, where everybody is on the stage from the first frame

/**
 * The clock of a story: when each step starts and ends, in seconds from the start of the story, and the part of it a
 * drawing shows, one step or all of them in a loop. Both drawings of a story read it, the floor and the flat view, so
 * there is one way to time a story: what one shows at a second, the other shows at the same second.
 *
 * A step plays its messages in rounds, one after the other, but a message written with `and` or `else` plays in the
 * round of the one before it. Filmed, for a camera that follows it, a step waits `LEAD` before its first message and
 * each message is `SLOW` times as long on its way: the same clock, with more seconds in it. `within` puts markup on
 * screen from one second of the story to another, as SMIL animations, so a drawing plays with no script, and `dim`
 * dims it until a second. `flow` is the flow each step is in, which a drawing of a step reads who has taken part in
 * from: see `walks` of `paths`.
 */
export function clock(story: Story, view: StoryView) {
  const motion = view.motion !== false
  const loop = Boolean(view.loop) && motion
  const steps: Step[] = story.steps.length
    ? story.steps
    : [{ title: '', messages: [], say: [], notes: [], pops: [], set: [] }]
  const k = loop ? 0 : Math.min(Math.max(view.step ?? 0, 0), steps.length - 1)
  const [wait, hop] = view.filmed ? [LEAD, HOP * SLOW] : [0, HOP]
  // The flow each step is drawn in, counted from 0: the last that starts at it or before. A story with no flows is
  // one, and so is a picture that loops, which plays every flow as one walk, having no control to choose one with,
  // and a view of every link, which has the whole story on the stage
  const flow = steps.map((_, i) =>
    loop || view.links ? 0 : Math.max(0, (story.flows ?? []).filter((one) => one.first <= i).length - 1),
  )

  // The round each message of a step plays in: one after the other, but a message written with `and` or `else`,
  // which plays in the round of the one before it.
  const rounds = steps.map((step) => {
    let round = -1
    return step.messages.map((m) => (m.with ? round : ++round))
  })
  /** The second of the story the first `count` messages of step `i` have all landed at: for none, its start. */
  const landed = (i: number, count: number) => starts[i] + (count ? wait + (rounds[i][count - 1] + 1) * hop : 0)

  // when each step starts and ends, in seconds from the start of the story
  const starts: number[] = []
  let total = 0
  steps.forEach((step, i) => {
    starts.push(total)
    total += wait + Math.max(1, (rounds[i].at(-1) ?? -1) + 1) * hop + (step.pops.length ? POP : 0) + (loop ? REST : 0)
  })
  const ends = starts.map((_, i) => starts[i + 1] ?? total)
  const [from, to] = loop ? [0, total] : [starts[k], ends[k]]
  const span = to - from
  // A picture of one second, `at` of a view: every animation is told that it began that long before the picture, and
  // that it ends as the picture is shown, so each rests on what it showed at that second, and no clock moves it. One
  // that began a whole span before would have ended before the picture, and a viewer leaves that one out: the last
  // second of the drawing is a hundredth before its end
  const held = view.at === undefined ? undefined : Math.min(Math.max(view.at, 0), span - 0.01)
  const timing = `dur="${span.toFixed(2)}s" ${held === undefined ? (loop ? 'repeatCount="indefinite"' : 'fill="freeze"') : `begin="-${held.toFixed(3)}s" end="0.001s" fill="freeze"`}`
  const share = (t: number) => Math.min(1, Math.max(0, (t - from) / span))

  /**
   * `inner`, on screen from second `a` to second `b` of the story. Empty when that misses what is being drawn. It is
   * there at once, or comes over the `fade` seconds after `a`, as a label does: never past the second it goes at.
   */
  const within = (a: number, b: number, inner: string, fade = 0) => {
    if (b <= from || a >= to) return ''
    const [x, y] = [share(a), share(b)]
    if (!motion || (x === 0 && y === 1)) return inner
    const after = y === 1 ? 1 : 0
    // What a loop keeps to its end (an actor, a zone, a route, the last step) is there before any animation: a viewer
    // that plays none, such as a rasteriser or a mail client, draws the last frame of the story, not an empty floor.
    return `<g${loop && after ? '' : ' opacity="0"'}><animate attributeName="opacity" ${timing} values="0;0;1;1;${after};${after}" keyTimes="0;${x.toFixed(4)};${Math.min(share(a + fade), y).toFixed(4)};${y.toFixed(4)};${y.toFixed(4)};1"/>${inner}</g>`
  }

  /**
   * `inner` dimmed until second `a` of the story, and as it is from then on: dimmed all through when `a` never comes.
   * For a map, where everybody is on the stage from the first frame and stands out once it has taken part.
   */
  const dim = (a: number, inner: string) => {
    if (a <= from || (!motion && a < to)) return inner
    if (a >= to) return `<g opacity="${DIM}">${inner}</g>`
    const x = share(a).toFixed(4)
    return `<g><animate attributeName="opacity" ${timing} values="${DIM};${DIM};1;1" keyTimes="0;${x};${x};1"/>${inner}</g>`
  }

  return {
    motion,
    loop,
    steps,
    k,
    wait,
    hop,
    rounds,
    starts,
    ends,
    flow,
    from,
    to,
    span,
    timing,
    // a picture of one second, which a film lights by the name of each actor: see `write`
    still: held !== undefined,
    share,
    within,
    dim,
    landed,
  }
}

/** The clock of a story as a drawing reads it: see `clock`. */
export type Clock = ReturnType<typeof clock>

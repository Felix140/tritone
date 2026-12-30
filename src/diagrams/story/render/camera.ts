import { along, eased, type Play } from './renderer'

/**
 * How much of the drawing a shot holds at least, in its units: one shape, with its name under it and what is said
 * over it. A stage shows the whole of it, and more on the side it has room on: one held upright, a phone, shows that
 * width, and one that lies, a window, that height. No shot is closer than this.
 */
const NEAR = [200, 180]
/** The seconds the camera takes, once the last message has landed, to draw back to everyone in the step. */
export const TAIL = 3.2
/**
 * How long the camera takes to turn from one round to the next, each side of the moment one lands and the next
 * leaves, as a part of the time a message is on its way: a quarter of it before, and a quarter after.
 */
const TURN = 0.25
/**
 * The part of its seconds a message still has to go when the camera that goes with it rests on who gets it: the
 * camera keeps the message in the middle of the shot up to the middle of its way, then goes ahead of it, and is there
 * when a third of the seconds are left, a quarter of the way, since a message slows down to land. `ahead` is where the
 * camera is on the way when the message is `part` of its seconds on it: where the message is (`eased`) up to the
 * middle, then a curve that leaves as fast as the message goes there and slows down to stop at the end. On a way
 * much longer than the shot that is further ahead than the shot shows: there the camera is ahead by what `KEEP` lets
 * it, and rests on who gets the message later.
 */
const LEFT = 1 / 3
/**
 * How far from the edges of a shot that moves what runs along a route stays, as a part of the shot, when it is
 * fastest, in the middle of its seconds: a quarter of it. Less while it is slower, as much less, and nothing as it
 * leaves and as it lands, where the shot rests and is not moved for it. `kept` is where a shot `size` long starts,
 * the nearest to `corner`, to have `point` that far inside it when what runs is `part` of its seconds on its way.
 * `most` is the most room it is asked before the point and after it, where a shot has less to give than that part.
 */
const KEEP = 0.25
const kept = (corner: number, size: number, point: number, part: number, most = [Infinity, Infinity]) => {
  const [before, after] = most.map((room) => Math.min(room, KEEP * 4 * part * (1 - part) * size))
  return Math.min(Math.max(corner, point + after - size), point - before)
}
/**
 * How much sooner than what walks a camera that rides with a step is where it goes (`ride` of a play): it runs the
 * same curve in five sixths of the seconds, so it is never far ahead of what it rides with, which stays in the shot,
 * and it rests as that lands.
 */
const EARLY = 1.2
const ahead = (part: number) => {
  const d = 0.5 - LEFT
  // how far the message would go in those seconds at the speed it has halfway, half again its speed on average
  const v = 1.5 * d
  const s = Math.min(1, (part - 0.5) / d)
  return part <= 0.5 ? eased(part) : 0.5 + v * s + (1.5 - 2 * v) * s ** 2 + (v - 1) * s ** 3
}

/**
 * What a camera shows of a step, `t` seconds after it starts, as a viewBox: the part of the drawing to look at
 * while the step plays. Pure, and on the clock of the story, as everything that moves in a story is: the same
 * second gives the same shot, and a step that is paused holds its shot.
 *
 * A shot holds who is playing. The messages of a step play in rounds, and the shot of a round is everyone who sends
 * a message in it and everyone who gets one, each from the top of its shape to under its name, with the whole of the
 * routes between them and what is said along them, in the middle of the stage (`holds` of a play): it is there
 * before the first message leaves, and it stays while the round plays, so the eye follows what runs along the route
 * and never loses either end of it. Messages that play together, in one zone or in several, are one round and one
 * shot, which holds them all.
 *
 * `room` is how much of the drawing the stage shows, across and down, with its labels still a size to read. One
 * message whose two ends are further apart than that is the one the camera goes with: the shot is as much as the
 * room, it starts on who sends the message and keeps it in the middle up to the middle of its way, then goes ahead
 * of it, and rests on who gets it while the message still has `LEFT` of its seconds to go: the reader sees where it
 * goes before it lands. It is never so far ahead that the message is out of the shot: the message stays `KEEP` of
 * the shot from its edges, so on a way much longer than the shot the camera rests later, once who gets the message
 * is that near. With no `room` every round is held whole.
 *
 * From one round to the next the shot turns, from `TURN` before the first lands to `TURN` after the next has left,
 * slow at both ends. Where the two rounds share who plays, a message and its answer, a chain, it moves straight from
 * one to the other: where the first lands is in the second shot and where the next leaves from in the first, so both
 * stay in sight all the way. Where they do not, two flows in two parts of the drawing, it first opens to hold both
 * rounds whole, which it does as the one lands and the other leaves, then closes on the second: it never leaves a
 * place before what runs there has landed, and is never elsewhere when the next sets off. Once the last message has
 * landed the shot draws back, over `TAIL` seconds and ever more slowly, to everyone who took part in the step,
 * together, with all the step says. A player does not jump from one shot to the next either: it follows them.
 *
 * A step that is one walk from a place to another says the two shots, `ride` of its play, and the camera rides with
 * the walk: it goes from the first to the second on the curve of what walks, a little ahead of it (`EARLY`), and is
 * there before it lands. Where the walk leaves the way between the two shots, around the end of a row of a chart, the
 * shot goes aside with it, by what keeps what walks `KEEP` of the shot from its edges, and comes back. What walks is
 * asked no more room on a side than it has there in the two shots, where it stands as the camera rests: a station of
 * a chart stands nearer the top of its shot than `KEEP` of it, and a walk along its row moves the shot along the row
 * and no other way. Then it goes on to `group`, slowly at both ends, where that is another place.
 */
export function shot({ hops, holds, group, wait, hop, ride }: Play, t: number, room = [Infinity, Infinity]): number[] {
  if (!hops.length) return group
  const played = Math.max(0, t - wait) / hop // the rounds played so far, and the part of the one that plays
  /** A shot from what it holds each way, across and down: where it starts and how far it reaches. */
  const framed = ([[x, width], [y, height]]: number[][]) => [x, y, width, height]
  /** The shot `part` of the way from one shot to another. */
  const mix = (from: number[], to: number[], part: number) => from.map((value, i) => to[i] * part + value * (1 - part))
  if (ride) {
    if (played >= 1) return mix(ride[1], group, eased(Math.min(1, ((played - 1) * hop) / TAIL)))
    const [way] = hops[0]
    const [riding, walks] = [mix(ride[0], ride[1], eased(Math.min(1, played * EARLY))), along(way, eased(played))]
    return framed(
      [0, 1].map((axis) => {
        // the room what walks has before it and after it in each of the two shots, where it stands as the shot rests
        const rooms = [way[0], way[way.length - 1]].map((end, i) => {
          const before = end[axis] - ride[i][axis]
          return [before, ride[i][axis + 2] - before]
        })
        const most = [0, 1].map((side) => Math.min(rooms[0][side], rooms[1][side]))
        return [kept(riding[axis], riding[axis + 2], walks[axis], played, most), riding[axis + 2]]
      }),
    )
  }
  /** The shot of round `i` when its messages are `part` of their way. */
  const held = (i: number, part: number) => {
    const [dot, runs] = [ahead(part), eased(part)].map((far) => along(hops[i][0], far))
    return framed(
      [0, 1].map((axis) => {
        const [from, length] = [holds[i][axis], holds[i][axis + 2]]
        // several messages are held whole, however far apart; one, as much of it as the room shows
        const size = Math.max(NEAR[axis], hops[i].length > 1 ? length : Math.min(length, room[axis]))
        // all of the round in the middle of the shot, or where the camera is on the way in the middle of it, no
        // further ahead than has the message in the shot, and nothing past the round
        const corner =
          size >= length
            ? from - (size - length) / 2
            : Math.min(Math.max(kept(dot[axis] - size / 2, size, runs[axis], part), from), from + length - size)
        return [corner, size]
      }),
    )
  }
  const over = (played - hops.length) * hop // the seconds since the last message landed
  if (over >= 0) return mix(held(hops.length - 1, 1), group, 1 - (1 - Math.min(1, over / TAIL)) ** 3)
  // the round the nearest change of round leads to, and how far the turn to it has got: from -1 to 1 around it
  const next = Math.round(played)
  const turn = (played - next) / TURN
  if (!next || next === hops.length || Math.abs(turn) >= 1) return held(Math.floor(played), played % 1)
  const [a, b] = [held(next - 1, Math.min(1, played - next + 1)), held(next, Math.max(0, played - next))]
  const turned = ((turn + 1) / 2) ** 2 * (2 - turn)
  // where the round before lands is in the shot of the next, and where the next leaves from in the shot before
  const sees = ([x, y, width, height]: number[], points: number[][]) =>
    points.every(([px, py]) => px >= x && px <= x + width && py >= y && py <= y + height)
  const shared =
    sees(
      b,
      hops[next - 1].map((way) => way[way.length - 1]),
    ) &&
    sees(
      a,
      hops[next].map((way) => way[0]),
    )
  if (shared) return mix(a, b, turned)
  const both = framed(
    [0, 1].map((axis) => {
      const from = Math.min(a[axis], b[axis])
      return [from, Math.max(a[axis] + a[axis + 2], b[axis] + b[axis + 2]) - from]
    }),
  )
  return turned < 0.5 ? mix(a, both, turned * 2) : mix(both, b, turned * 2 - 1)
}

/**
 * The part of the drawing what runs along a route is in, `t` seconds after its step starts: across and down, from
 * where to where, and nothing while nothing runs. It is what a camera keeps on its stage whatever it is sent to, pure
 * and on the clock of the story as `shot` is. Messages that play together are in it together, however far apart. And
 * from `TURN` before a round lands it reaches ever more of the way to where the next round sets off from, slowly at
 * both ends, and all of it as the one lands and the other leaves: what sets off next is on the stage before it does,
 * however far from where the last one landed, as a shot opens to hold two rounds that share nobody. The frame of a
 * film is held to it too.
 */
export function underway({ runs, wait, hop }: Play, t: number): number[][] | undefined {
  const played = (t - wait) / hop
  const round = Math.floor(played)
  if (!runs[round]) return
  const now = runs[round].map((way) => along(way, eased(played - round)))
  const next = (runs[round + 1] ?? []).map(([from]) => from)
  const reach = eased(Math.max(0, 1 - (round + 1 - played) / TURN))
  return [0, 1].map((axis) =>
    [Math.min, Math.max].map((most) => {
      const edge = most(...now.map((point) => point[axis]))
      return edge + (most(edge, ...next.map((point) => point[axis])) - edge) * reach
    }),
  )
}

/**
 * Who is lit `t` seconds after a step starts: whoever sends or gets a message of the round that plays then, on the
 * clock of the story as `shot` is. The first round is lit from the start of the step, while the camera already holds
 * it, and each one until the next is lit. While the camera turns from one round to the next, `TURN` each side of
 * the moment one lands and the next leaves, both are. Once the last message has landed, everyone who takes part in
 * the step is, while the camera draws back to them over `TAIL` seconds, and then nobody is. A step with no message
 * lights nobody.
 */
export function lit({ hops, who, cast, wait, hop }: Play, t: number): string[] {
  const played = Math.max(0, t - wait) / hop
  const over = (played - hops.length) * hop // the seconds since the last message landed
  if (!hops.length || over >= TAIL) return []
  if (over >= 0) return [...new Set(cast)]
  const next = Math.round(played)
  const turning = next > 0 && next < hops.length && Math.abs(played - next) < TURN
  return [...new Set(turning ? [...who[next - 1], ...who[next]] : who[Math.floor(played)])]
}

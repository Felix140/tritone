import type { Film, FilmOptions } from '../../shared/diagram'
import type { FoundIcon } from '../../shared/icons'
import type { lit, shot, underway } from './render/camera'
import type { Projection, renderStory, StoryView } from './render/renderer'
import type { Tools } from './render/tools'
import type { Story } from './types'

/**
 * What a film is made with, handed in by whoever fetches this file, which imports nothing of the library: the camera
 * of a step, who it lights and the part of the drawing what runs along a route is in, the picture of a drawing, the
 * one way to escape a text and to read its marked words, the colours of a drawing in each theme, and from how many
 * actors a story with flows is a map (`WHOLE`). Imported, they would leave `tritone` for a file of their own, which
 * every page of stories would fetch: see `tools`.
 */
export type Crew = Pick<Tools, 'esc' | 'eased' | 'marked'> & {
  lit: typeof lit
  shot: typeof shot
  underway: typeof underway
  renderStory: typeof renderStory
  colours: Film['colours']
  whole: number
}

/**
 * How many seconds of a step's own clock a second of a film plays. A film for a post is watched once, by somebody who
 * did not ask for it: a step plays faster than in a player, which is stepped through.
 */
const SPEED = 1.6
/**
 * The seconds a film rests on a step once its last message has landed, before it goes on to the next. Whoever makes
 * the film asks for more with `lasts`: the time the words it writes of the step take to read.
 */
const REST = 1
/** The seconds a film rests on its first frame before its camera closes on the first step, and on its last frame. */
const HOLD = [0.5, 1.8]
/**
 * How much further away than the first shot a film opens: that many times as much of the drawing, with who plays first
 * in its middle, and large: the first frame is the one a post is shown with, and it says what the film is about.
 */
const WIDE = 1.2
/**
 * The camera of a film goes from the last shot of a step to the first of the next in one glide, and so from its first
 * frame to the first step and from the last step back to the whole drawing. A glide draws back as it leaves, travels,
 * and closes as it arrives, on the way that is the least to look at (see `glide`), slowly at both ends. It lasts
 * `GLIDE[0]` seconds and `GLIDE[1]` more for each length of its way, `GLIDE[2]` at the most, and it ends `LAND`
 * seconds into the step it goes to: before the first message of that step leaves.
 */
const [GLIDE, LAND] = [[0.55, 0.25, 1.1], 0.3]
/** How much a glide draws back to travel: more of it, and a camera pulls further away before it goes anywhere. */
const RHO = 1
/**
 * Over its glides and the shots of its steps, the camera follows as the camera of a player does: sixty times a second
 * the place it is sent to goes a part of the way to where it should be, and the camera a part of the way to that
 * place, `FOLLOW` of the way being left each time. So it never changes its speed at once, and is behind by what it is
 * sent ahead by, 0.45 seconds in a player. Those are seconds of the clock a step plays on, which a film plays `SPEED`
 * times as fast: counted in seconds of the film, the camera was that much slower than what it follows, and a message
 * on a long route left the frame before the camera came. So it follows `HZ` times a second of the film, and is
 * `AHEAD` of them behind. shortcut: the player's own numbers (`CAMERA` and `AHEAD` in `mount/player.ts`), written
 * twice.
 */
const [HZ, FOLLOW, AHEAD] = [60 * SPEED, 0.93, 0.45 / SPEED]
/**
 * A camera that follows is behind what it is sent to by as much as that changes its speed, and what runs along a route
 * is fast in the middle of its way: followed only, it was out of the frame for a few pictures of a long route. So the
 * camera is held to what runs, and so is the place it is sent to: neither is ever where a message on its way would be
 * nearer the edges of the part of the frame a shot is held in than `EDGE` of that part. And it is there in time: it
 * sets off for where it has to be early enough to go no faster than `FAST` times what it shows in a second, which is
 * 5% of it between two pictures of thirty a second, wherever what runs goes no faster than that for long. What it is
 * held to is what a player keeps on its stage (`underway`): what runs and, as a round lands, ever more of the way to
 * where the next one sets off from. Where that is further apart than the part shows, two messages that play together
 * or a round that sets off far from where the one before landed, the frame shows as much more as holds it: how much it
 * shows at the least opens in time, by no more than `FAST` of itself in a second, and closes again no faster. That is
 * the most the frame opens for what it holds, not the most it opens: it follows its shot besides, which opens as it
 * turns from a round to the next, and the two together are faster.
 */
const [EDGE, FAST] = [0.06, 1.5]
/** A step dissolves into the next from this long before the next starts to this long after: while neither plays. */
const DISSOLVE = [0.25, LAND]
/** How much of itself whoever takes no part in a step keeps while the film is on it: less than under Motion. */
const BACK = 0.28
/** The seconds the light takes to come on who plays and to leave them, and those the film takes to close on a step. */
const [GLOW, CLOSE] = [0.3, 0.4]
/**
 * Whoever comes into the light of a step is pointed at: `POINT` larger, for the `PULSE` seconds it takes to grow and
 * be its size again. And whoever is new at a step comes to its size over the first `ARRIVE` seconds of it, a little
 * past it and back.
 */
const [POINT, PULSE, ARRIVE] = [0.12, 0.45, 0.35]

const part = (value: number) => Math.min(1, Math.max(0, value))

/**
 * The way of a camera from what it shows to something else it is to show, two parts of a drawing of one shape: how
 * long the way is, and what the camera shows `t` of the way along it. It is the way van Wijk and Nuij worked out
 * ("Smooth and efficient zooming and panning", 2003), which a map uses to fly from a place to another: the camera
 * draws back, travels and closes, so that what is seen moves as little as it can, and a way that only closes, or only
 * draws back, does so by the same part of what it shows at every moment.
 */
function glide(from: number[], to: number[]) {
  const [x0, y0, w0] = [from[0] + from[2] / 2, from[1] + from[3] / 2, from[2]]
  const [x1, y1, w1] = [to[0] + to[2] / 2, to[1] + to[3] / 2, to[2]]
  const [dx, dy, tall] = [x1 - x0, y1 - y0, from[3] / from[2]]
  const far = Math.hypot(dx, dy)
  const box = (x: number, y: number, w: number) => [x - w / 2, y - (w * tall) / 2, w, w * tall]
  if (far < 1e-6) {
    const length = Math.log(w1 / w0) / RHO
    return { length: Math.abs(length), at: (t: number) => box(x0, y0, w0 * Math.exp(RHO * t * length)) }
  }
  const lean = (w: number, sign: number) => (w1 * w1 - w0 * w0 + sign * RHO ** 4 * far * far) / (2 * w * RHO ** 2 * far)
  const [r0, r1] = [lean(w0, 1), lean(w1, -1)].map((b) => Math.log(Math.sqrt(b * b + 1) - b))
  const length = (r1 - r0) / RHO
  return {
    length,
    at(t: number) {
      const s = t * length
      const u = (w0 / (RHO ** 2 * far)) * (Math.cosh(r0) * Math.tanh(RHO * s + r0) - Math.sinh(r0))
      return box(x0 + u * dx, y0 + u * dy, (w0 * Math.cosh(r0)) / Math.cosh(RHO * s + r0))
    },
  }
}

/**
 * A story as a film made of pictures: how long it is, and the picture of any second of it, in a frame. Pure, as a
 * drawing is: the same second gives the same picture, so whoever makes the film asks for a picture for each of its
 * frames, in any order and as fast as it draws them, and no clock has to be held for it. A picture answers no
 * preference of whoever looks at it: it is the film, for everyone.
 *
 * It is directed, for somebody who watches it once in a feed, and it is one move from its first frame to its last:
 *
 * - **The steps.** Each plays on the clock of a filmed step (see `clock`), `SPEED` times as fast as in a player, its
 *   picture still at the second asked for (`at` of a view). Once its last message has landed the film rests `REST`
 *   seconds, or until the step has lasted what `lasts` asks for it, and the next step starts. A story with flows is
 *   filmed a flow at a time, `flow` or the first: its steps alone, on the stage the player gives that flow.
 * - **The camera.** It opens on who plays first, from a little further away (`WIDE`), rests there, follows the shots
 *   of each step (`shot`), and ends on the whole drawing, once the last step has played: of one flow that has a stage
 *   of its own, on everyone it brought. It follows as the camera of a player does, and it is worked out once for the
 *   whole film: so it never jumps, between two steps as within one, and it is where a second says whatever was asked
 *   before. What runs along a route is in the part of the frame a shot is held in at every second, and so is where
 *   the next round sets off from as this one lands: the camera is held to them, sets off in time to be, and shows
 *   more where they are further apart than it shows (`EDGE`, `FAST`).
 * - **From a step to the next.** The picture of the one dissolves into the picture of the other while the camera
 *   travels (`DISSOLVE`), which is short. Nothing of either step moves then, the one having ended and the other
 *   waiting for its first message.
 * - **The light.** Who takes no part in a step stands back, and who plays in the round of the second is lit (`lit`):
 *   its contour a little at a time, its name at once when the light is half on, and it is larger for a moment as the
 *   light comes on it (`POINT`). The light leaves who played while the step rests, as it does in a player. Whoever is
 *   new at a step comes to its size as the step starts. On the first frame and on the last, everyone is as drawn.
 * - **The labels.** A player lays its labels out again as its camera comes closer, and glides each to its new place.
 *   A picture cannot, so a film has one size of labels, and a step one place for each: the size the widest shot of
 *   any step asks for. They are larger while the camera is closer, and smaller on the whole drawing, at the end.
 *
 * `frame` is the size of the film in its own pixels, and `zoom` how many of them stand for a pixel of a screen: a
 * label is read at 11 to 14 pixels of that screen on the widest shot of a step, as on a canvas (see `sized` of the
 * player), so a film of 1920 by 1080 with a `zoom` of 2 reads as a stage of 960 by 540 does. Without one, the screen
 * is 540 pixels on its shorter side. `clear` is how many of its pixels the frame keeps for words at its top and at
 * its foot: the picture has the whole frame, and the camera holds each shot in what is left between the two. `lasts`
 * is the seconds each step lasts at the least. A frame with no room in it, a `zoom` that is not over 0, a `clear`
 * that leaves the frame no height and a step that lasts no number of seconds are refused, each with what was given.
 *
 * What a film answers in words is plain text: the title, the subtitle, the flow, and for each step its title and
 * what it says, which ends with its idea, the signs of marked words left out.
 *
 * shortcut: the light is written here, as rules for the picture of one second, where a player marks who is lit for
 * its stylesheet: the contour of who plays, a little at a time, and its name, and the plate and the title of a zone
 * that plays, at once. A lit actor has no glow under it. The rules are nested in a class of the group they are for,
 * named after its step and them, so the pictures of two seconds in one tree each keep their light. It is the
 * renderer's to draw once a player and a film are lit by one rule.
 */
export function filmStory(
  { esc, eased, marked, lit, shot, underway, renderStory, colours, whole: mapped }: Crew,
  story: Story,
  projection: Projection,
  {
    frame: given,
    zoom = Math.min(...given) / 540,
    clear: kept = [0, 0],
    lasts = [],
    links,
    flow,
    icons,
  }: FilmOptions & { icons?: Map<string, FoundIcon> },
): Film {
  // The frame and what it keeps clear are the film's own from here on: a page that changes the list it gave changes
  // no film. And what a film is asked for with is read before anything is worked out with it: a frame with no room
  // in it, or a number that is none, would be a mistake deep in the camera, which says nothing of the option
  const [frame, clear] = [[...given], [...kept]]
  const positive = (value: number) => value > 0 && value < Infinity
  const wrong =
    (!(positive(frame[0]) && positive(frame[1])) &&
      `the frame of a film is a width and a height over 0, not ${frame}`) ||
    (!positive(zoom) && `the zoom of a film is a number over 0, not ${zoom}`) ||
    (!(clear[0] >= 0 && clear[1] >= 0 && clear[0] + clear[1] < frame[1]) &&
      `the top and the foot a film keeps clear are 0 or more, and less than the height of its frame together, not ${clear}`) ||
    (!lasts.every((seconds) => Math.abs(seconds ?? 0) < Infinity) &&
      `a step of a film lasts a number of seconds, not ${lasts}`)
  if (wrong) throw new Error(`Tritone: ${wrong}`)
  const asked: StoryView = { filmed: true, endless: true, paper: true, icons, links }
  const ground = projection.ground(story, asked)
  // the steps the film is of: those of one flow where the story has flows, from `begin` to before `end`
  const walk = story.flows?.[flow ?? 0] ?? story.flows?.[0]
  const begin = walk?.first ?? 0
  const end = story.flows?.find((one) => one.first > begin)?.first ?? story.steps.length
  const first = ground({ ...asked, step: begin })
  const all = first.viewBox.split(' ').map(Number)
  // the part of the frame a shot is held in, and the stage it is on a screen
  const held = [frame[0], frame[1] - clear[0] - clear[1]]
  const stage = held.map((pixels) => pixels / zoom)
  // what `room` of the player says: how much of the drawing the stage shows with a label still read at 11 pixels
  const room = stage.map((pixels) => (pixels * 12) / 11)
  const whole = Math.min(stage[0] / all[2], stage[1] / all[3])

  /** What the frame shows of the drawing when it holds a shot whole, in the middle of the part kept for it. */
  const framed = ([x, y, width, height]: number[]) => {
    const scale = Math.max(width / held[0], height / held[1])
    return [
      x + width / 2 - (frame[0] * scale) / 2,
      y + height / 2 - (clear[0] + held[1] / 2) * scale,
      frame[0] * scale,
      frame[1] * scale,
    ]
  }
  /**
   * How large the labels of a drawing are written for a frame that holds `shown` of it: so that one is read at 11 to
   * 14 pixels of the screen, as `sized` of the player has it.
   */
  const sized = (shown: number[]) => {
    const pixels = 12 * Math.max(frame[0] / zoom / framed(shown)[2], whole)
    return Math.min(14, Math.max(11, pixels)) / pixels
  }
  /** A glide from what the frame shows to something else, and the seconds it takes. */
  const flown = (from: number[], to: number[]) => {
    const way = glide(framed(from), framed(to))
    return { way, takes: Math.min(GLIDE[2], GLIDE[0] + GLIDE[1] * way.length) }
  }

  // the film opens on its first shot from further away, and its first step starts `LAND` seconds before the camera
  // is on it
  const [x, y, width, height] = shot(first.play, 0, room)
  const wide = [x - (width * (WIDE - 1)) / 2, y - (height * (WIDE - 1)) / 2, width * WIDE, height * WIDE]
  const opening = flown(wide, [x, y, width, height])
  let from = HOLD[0] + opening.takes - LAND
  const parts = story.steps.slice(begin, end).map((step, k) => {
    const { play } = k ? ground({ ...asked, step: begin + k }) : first
    // the seconds of the film its messages take to land
    const moves = play.hops.length ? (play.wait + play.hops.length * play.hop) / SPEED : 0
    const part = {
      play,
      from,
      to: from + Math.max(lasts[k] ?? 0, moves + REST),
      title: step.title,
      // what it says ends with its idea, and a marked word is said as any other
      say: [...step.say, ...(step.idea ? [step.idea] : [])].map((words) => marked(words)[0]),
    }
    from = part.to
    return part
  })
  // one size for the labels of the film, the one the widest shot of any step asks for: a label never changes its
  // place while a step plays, and a name is the same from a step to the next
  const large = Math.max(...parts.map(({ play }) => sized(play.group)))
  const last = parts.at(-1)!
  // who is new at each step: who takes part in it and in none before. Nobody at the first, which the film opens on
  const fresh = parts.map(({ play }, k) =>
    k ? play.cast.filter((id) => !parts.slice(0, k).some((earlier) => earlier.play.cast.includes(id))) : [],
  )
  /** The second of the own clock of step `k` a second of the film is. */
  const clock = (t: number, k: number) => (t - parts[k].from) * SPEED
  // What the film ends on: the whole drawing, where everyone is. Of one flow that has a stage of its own, everyone
  // it brought, held as a shot holds who plays: the rest of that stage is empty. A map, a flat view and a view of
  // every link have everyone on the stage in every flow, and end on the whole drawing
  const own = walk && story.actors.length <= mapped && !first.flat && !links
  const groups = parts.map(({ play }) => play.group)
  const [west, north] = [0, 1].map((axis) => Math.min(...groups.map((box) => box[axis])))
  const [east, south] = [0, 1].map((axis) => Math.max(...groups.map((box) => box[axis] + box[axis + 2])))
  const rest = own ? [west, north, east - west, south - north] : all
  // the second the camera leaves the last step for it. The film lasts until it has rested there
  const leaving = last.to
  const ending = flown(shot(last.play, clock(leaving, parts.length - 1), room), rest)
  const seconds = leaving + ending.takes + HOLD[1]
  /** The step the film is on at a second: the first one while it opens. */
  const on = (t: number) => Math.max(0, parts.filter((part) => t >= part.from).length - 1)
  // The glides of the film, each with the seconds it starts and ends at: from its first frame to the first step, from
  // each step as it ended to the next as it starts, and from the last step to the whole drawing
  const stops = [
    ...parts.map((part, k) => {
      const { way, takes } = k
        ? flown(shot(parts[k - 1].play, clock(part.from, k - 1), room), shot(part.play, 0, room))
        : opening
      return { way, start: part.from + LAND - takes, end: part.from + LAND }
    }),
    { way: ending.way, start: leaving, end: leaving + ending.takes },
  ]
  const aim = (t: number) => {
    const stop = stops.find(({ start, end }) => t >= start && t < end)
    if (stop) {
      const p = (t - stop.start) / (stop.end - stop.start)
      // slowly at both ends, and with no jolt at either: its speed starts and ends at nothing, and so does how it changes
      return stop.way.at(p * p * p * (p * (p * 6 - 15) + 10))
    }
    if (t >= leaving) return framed(rest)
    const k = on(t)
    return framed(t < stops[0].start ? wide : shot(parts[k].play, clock(t, k), room))
  }
  // What the frame holds at each of the times the camera is worked out at, `HZ` a second from the first frame to the
  // last: the part of the drawing what runs along a route is in, with where the next round sets off from as this one
  // lands (`underway`), across and down, and nothing while nothing runs. The last time before the first message of a
  // step leaves holds where it leaves from: a picture is drawn between two of these times, and one between that time
  // and the next has the message in it already
  const going = Array.from({ length: Math.ceil(seconds * HZ) + 2 }, (_, i) => {
    const k = on(i / HZ)
    const { play } = parts[k]
    const t = clock(i / HZ, k)
    return underway(play, t < play.wait ? Math.min(t + SPEED / HZ, play.wait) : t)
  })
  // How much of the drawing the frame shows at the least, across, to have that in the part of it a shot is held in,
  // `EDGE` of that part from its edges. It opens in time and closes no faster: by `FAST` of what it shows in a second
  const least = going.map((part) =>
    part ? Math.max(part[0][1] - part[0][0], ((part[1][1] - part[1][0]) * frame[0]) / held[1]) / (1 - 2 * EDGE) : 0,
  )
  for (let i = least.length - 2; i >= 0; i--) least[i] = Math.max(least[i], least[i + 1] * (1 - FAST / HZ))
  for (let i = 1; i < least.length; i++) least[i] = Math.max(least[i], least[i - 1] * (1 - FAST / HZ))
  /**
   * The camera at each of those times, each place from the one before: following, showing no less than `least`, grown
   * about its middle, and held to where `free` says the frame may start, across and down, from where to where.
   */
  const follow = (free?: number[][][]) => {
    let sent = framed(wide)
    let camera = sent
    return least.map((across, i) => {
      const to = aim(i / HZ + AHEAD)
      const hold = ([x, y, width, height]: number[]) => {
        const more = Math.max(1, across / width)
        return [x - (width * (more - 1)) / 2, y - (height * (more - 1)) / 2, width * more, height * more].map(
          (value, j) => (free && j < 2 ? Math.min(Math.max(value, free[i][j][0]), free[i][j][1]) : value),
        )
      }
      sent = hold(sent.map((value, j) => to[j] + (value - to[j]) * FOLLOW))
      camera = hold(camera.map((value, j) => sent[j] + (value - sent[j]) * FOLLOW))
      return camera
    })
  }
  // How much the camera shows at each of those times is the same wherever it is held, so it is read from one held
  // nowhere
  const loose = follow()
  // Where the frame may start for what it holds to be in the part of it a shot is held in, `EDGE` of that part from
  // its edges: anywhere while nothing runs
  const free = loose.map((shown, i) =>
    [0, 1].map((axis) => {
      const [low, high] = going[i]?.[axis] ?? [Infinity, -Infinity]
      // the part a shot is held in, this way: how far into what the frame shows it starts, and how long it is
      const [before, length] = axis
        ? [(shown[3] * clear[0]) / frame[1], (shown[3] * held[1]) / frame[1]]
        : [0, shown[2]]
      return [high + EDGE * length - before - length, low - EDGE * length - before]
    }),
  )
  // And where it may start to be there in time, from the last of those times back: no further from where it may start
  // next than it goes at `FAST`, or as near that as has what runs in the frame, which comes first: a message that
  // crosses the frame faster than that takes the camera with it, as fast as it goes
  for (let i = free.length - 2; i >= 0; i--)
    free[i] = free[i].map(([from, to], axis) => {
      const reach = (FAST * loose[i][axis + 2]) / HZ
      return [free[i + 1][axis][0] - reach, free[i + 1][axis][1] + reach].map((next) =>
        Math.min(Math.max(next, from), to),
      )
    })
  const track = follow(free)

  const zones = new Set(story.zones.map((zone) => zone.id))
  return {
    title: story.title,
    subtitle: story.subtitle,
    flow: walk && { title: walk.title, subtitle: walk.subtitle },
    seconds,
    leaves: leaving,
    steps: parts.map(({ from, to, title, say }) => ({ from, to, title, say })),
    // a copy: the colours of one film are no other film's to change
    colours: { light: { ...colours.light }, dark: { ...colours.dark } },
    at(when) {
      // a second before the film is its first and one past it its last, but what is no number is no second
      if (Number.isNaN(when)) throw new Error('Tritone: a picture of a film is of a second, not NaN')
      const t = Math.min(Math.max(when, 0), seconds)
      const k = on(t)
      const tick = part(t / seconds) * seconds * HZ
      const box = track[Math.floor(tick)].map(
        (value, j) => value + (track[Math.floor(tick) + 1][j] - value) * (tick % 1),
      )
      const [left, top, ...size] = box.map((value) => value.toFixed(2))
      // how far the film has closed on who plays: not at all on the whole drawing, at both of its ends
      const close = eased(part((t - parts[0].from) / CLOSE + 0.5)) * (1 - eased(part((t - leaving) / CLOSE)))
      /**
       * The picture of step `i` at `wanted` of its own clock, with its light, as a part of the picture of the frame.
       * `come` is how far whoever is new at the step has come. The second is held to no end: the drawing holds itself
       * to the end of its step (see `clock`), and the light goes on being read, since it leaves who played a while
       * after the last message has landed, while the step rests.
       */
      const take = (i: number, wanted: number, come = 1) => {
        const { play } = parts[i]
        const second = Math.max(wanted, 0)
        const view = { ...asked, step: begin + i, at: second, labels: Math.min(first.most, large), large }
        const drawing = ground(view)
        const said = (id: string) => esc(id.replace(/["\\]/g, '\\$&'))
        // The rules of a take are for the group they are written in and no other: a frame has two takes while a step
        // dissolves into the next, and a page may put two pictures in one tree. So they are nested in a class of
        // the group that is named after its step and after them (see `group`), and `&` is that group, escaped as any
        // text of a picture is, which is read as XML. With its two classes the group weighs as two classes do, so a
        // rule here wins over the rule of the drawing. Not an `@scope`, which says the same in fewer words: under
        // one, Firefox gives an actor the style of the one before it that has the same classes, whatever a rule says
        // of their names, and draws who plays as who stands back
        const scene = esc('&')
        // how much larger or smaller than its size each actor is: whoever is new comes to it, a little past it and
        // back, and whoever comes into the light grows for a moment, as a thing pointed at
        const grown = new Map(
          come < 1 ? fresh[i].map((id) => [id, 0.82 + 0.18 * (1 + 2.7 * (come - 1) ** 3 + 1.7 * (come - 1) ** 2)]) : [],
        )
        // everyone who takes part in the step, once
        const cast = [...new Set(play.cast)]
        const rules = cast.length
          ? [
              // who stands back is a shape that says whose it is: the one by a station of a trail says nothing, and
              // is the trail's to draw
              `${scene} :is(.token[data-actor],.pill.name)${cast.map((id) => `:not([data-actor="${said(id)}"],[data-name="${said(id)}"])`).join('')}{opacity:${(1 - (1 - BACK) * close).toFixed(3)}}`,
              ...cast.flatMap((id) => {
                // how much of the last `GLOW` seconds the actor was lit for
                const glow =
                  (close *
                    [0, 1, 2, 3, 4, 5, 6].filter((n) => lit(play, second - (n * GLOW * SPEED) / 6).includes(id))
                      .length) /
                  7
                if (!glow) return []
                const who = `="${said(id)}"]`
                // a zone that plays is lit as a player lights it, its plate and its title, once the light is half on
                if (zones.has(id)) {
                  const title = `.tritone-story-scene ${scene} .pill.zone[data-zone${who}`
                  return glow < 0.5
                    ? []
                    : [
                        `.tritone-story-scene ${scene} .plate[data-zone${who}{stroke:var(--t-ink);stroke-width:2}`,
                        `${title} rect{fill:var(--t-ink)}${title} text{fill:var(--t-paper)}${title} .icon{color:var(--t-paper)}`,
                      ]
                }
                // how long it has been in the light, of the `PULSE` seconds it grows and is its size again for
                const span = PULSE * SPEED
                let since = 0
                while (since < span && second - since > 0 && lit(play, second - since - 0.02).includes(id))
                  since += span / 12
                if (since < span)
                  grown.set(id, (grown.get(id) ?? 1) * (1 + POINT * close * Math.sin((Math.PI * since) / span)))
                // The contour grows heavy a little at a time. The name changes its two colours at once, as a player's
                // does, once the light is half on: mixed a little at a time, its words and their patch are one colour
                // at the middle
                const name = `${scene} .pill.name[data-name${who}`
                return [
                  `${scene} .token[data-actor${who} .rim *{stroke-width:${(5 + 4 * glow).toFixed(2)}}`,
                  ...(glow < 0.5
                    ? []
                    : [`${name} rect{fill:var(--t-ink);fill-opacity:1}${name} text{fill:var(--t-paper)}`]),
                ]
              }),
              ...[...grown].map(
                ([id, by]) =>
                  `${scene} .token[data-actor="${said(id)}"]{transform-box:fill-box;transform-origin:50% 100%;scale:${by.toFixed(4)}}`,
              ),
            ]
          : []
        const sheet = rules.join('')
        // The name of the rules. First the step: the two takes of a frame are of two steps, so they never share a
        // name, whatever their rules. Then the rules, for two pictures a page puts in one tree: 64 bits of them,
        // FNV-1a twice, with two primes.
        // shortcut: 64 bits are not the rules, so two pictures of one step and of other rules may share a name, by
        // chance once in 2^63 pairs, or where a writer looks for two that do; no name is needed once the renderer
        // draws the light
        const hash = [16777619, 2654435761].map((prime) => {
          let sum = 2166136261
          for (let n = 0; n < sheet.length; n++) sum = Math.imul(sum ^ sheet.charCodeAt(n), prime)
          return (sum >>> 0).toString(36)
        })
        const group = `t${i}-${hash.join('-')}`
        return {
          view,
          drawing,
          body: `<g class="take ${group}"><style>.take.${group}{${sheet}}</style>${drawing.body}</g>`,
        }
      }
      const [before, after] = DISSOLVE
      /** How far whoever is new at step `i` has come: from as the step starts to show to `ARRIVE` seconds into it. */
      const arriving = (i: number) => part((t - parts[i].from + before) / (before + ARRIVE))
      const now = take(k, clock(t, k), arriving(k))
      // the step before as it is at this second, ended, under this one, or the next as it starts over this one: on a
      // paper of its own, which hides what is under it as it comes
      const [since, until] = [t - parts[k].from, parts[k].to - t]
      const over = (under: string, upper: string, come: number) =>
        `${under}<g opacity="${eased(part(come / (before + after))).toFixed(3)}"><rect class="paper" x="${left}" y="${top}" width="${size[0]}" height="${size[1]}"/>${upper}</g>`
      const body =
        k && since < after
          ? over(take(k - 1, clock(t, k - 1)).body, now.body, since + before)
          : k < parts.length - 1 && until < before
            ? over(now.body, take(k + 1, 0, arriving(k + 1)).body, before - until)
            : now.body
      return renderStory(story, now.view, { ...now.drawing, body, viewBox: [left, top, ...size].join(' ') }, frame)
    },
  }
}

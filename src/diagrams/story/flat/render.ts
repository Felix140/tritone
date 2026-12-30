import type { FoundIcon } from '../../../shared/icons'
import type { Box, Label } from '../render/labels'
import type { Drawing, Projection, StoryView } from '../render/renderer'
import type { Tools } from '../render/tools'
import type { Floor, Story } from '../types'
import { ACROSS, CARD, DOWN, EDGE, PICTURE, placeFlat, roomOf, ruler, TALL, THIN, wrap } from './layout'

/**
 * The floor seen from straight above, both ways: a column of cells somebody stands on, one of `placed`, or one of the
 * cells `kept` for an actor that is being dragged, is `ACROSS` wide on the drawing, and such a row `DOWN` tall. Any
 * other column and row is `THIN`, or what `wide` says of it, across and down: see `ruler`. And `move`: where on the
 * floor a line is that the drawing shows `tracks` routes to one side of `lane`, each `GAP` from the next on the
 * drawing, across and down alike, on a thin row as on any other. `stood` is the columns and the rows somebody stands
 * on. With nobody placed, a cell is as wide and as tall as one somebody stands on.
 */
const above = (cell: number, kept: number[][] = [], placed?: Map<string, Floor>, wide: Map<number, number>[] = []) => {
  if (!placed?.size) {
    return {
      at: (u: number, v: number): [x: number, y: number] => [(u * ACROSS) / cell, (v * DOWN) / cell],
      under: (x: number, y: number): [u: number, v: number] => [(x * cell) / ACROSS, (y * cell) / DOWN],
      move: (axis: number, lane: number, tracks: number) => lane + (tracks * GAP * cell) / (axis ? DOWN : ACROSS),
      stood: [[], []] as number[][],
    }
  }
  const stood = [0, 1].map((side) => [
    ...Array.from(placed.values(), (spot) => Math.round(spot[side] / cell)),
    ...kept.map((held) => held[side]),
  ])
  const [cols, rows] = [ACROSS, DOWN].map((whole, side) => ruler(stood[side], THIN / whole, wide[side]))
  return {
    at: (u: number, v: number): [x: number, y: number] => [cols.to(u / cell) * ACROSS, rows.to(v / cell) * DOWN],
    under: (x: number, y: number): [u: number, v: number] => [cols.from(x / ACROSS) * cell, rows.from(y / DOWN) * cell],
    move: (axis: number, lane: number, tracks: number) => {
      const { to, from } = axis ? rows : cols
      return from(to(lane / cell) + (tracks * GAP) / (axis ? DOWN : ACROSS)) * cell
    },
    stood,
  }
}

/** How far apart two routes side by side are on a map, on the drawing: room for the eye to tell one from the next. */
const GAP = 12
/**
 * How many routes stand that far apart on each side of a line beside a card: with the line itself, what the room
 * between two cards holds, clear of both. More routes on such a line stand closer, a ribbon as wide as that room, so
 * none runs under a card. A line of a row or a column nobody stands on has all the room its routes ask: see `sized`.
 */
const SIDE = 2

/**
 * How wide the columns and how tall the rows nobody stands on are drawn, of a whole one, where the routes of a map ask
 * for more than `THIN`: `sides` is how many routes stand on each side of each line (see `abreast`). Such a row has
 * three lines, its own in its middle and one on each edge, which is often the edge of a plate. Each half of it holds
 * the routes on that side of its own line and those the line of its edge sends into it, `GAP` apart, and as much
 * again clear between the two and before the plate. A ribbon of twelve routes between two zones then runs on open
 * paper, and one along the inside of a plate has that plate's edge and the plates in it clear on either side.
 */
const sized = (sides: Map<string, number[]>, cell: number) => {
  const wide = [new Map<number, number>(), new Map<number, number>()]
  const halves = new Map<string, number>()
  for (const [key, both] of sides) {
    const [axis, lane] = key.split(':').map(Number)
    both.forEach((tracks, i) => {
      // the row on that side of the line, and the half of it the routes are in
      const [side, spot] = [i * 2 - 1, lane / cell]
      const row = Math.round(spot + side / 4)
      const half = `${axis} ${row} ${Math.sign(Math.round((spot - row) * 2)) || side}`
      halves.set(half, (halves.get(half) ?? 0) + tracks)
      const needs = (GAP * 2 * (1 + halves.get(half)!)) / (axis ? DOWN : ACROSS)
      if (needs > Math.max(THIN / (axis ? DOWN : ACROSS), wide[axis].get(row) ?? 0)) wide[axis].set(row, needs)
    })
  }
  return wide
}

/**
 * The side of the square the picture of an actor is drawn in, at the left of its card: the shape of a kind is made as
 * large as fits it, whatever its own size on the floor, and stands with its middle on the middle of it. Every picture
 * then takes the same room, and a tall shape moves nothing around it.
 */
const TILE = 40
/** The largest a shape is drawn there, beside the size its kind draws it: a small one keeps lines of its weight. */
const MOST = 0.75
/** How wide and tall an icon is on the map: a little inside that square, as a sign is drawn with air around it. */
const ICON = 32
/** How far from the edge of the card of its actor a route ends, on every side: its tip points at the card. */
const CLEAR = 8
/**
 * How round a route turns on a map: every turn the same quarter of a circle, however wide or thin the cells around it
 * are drawn, and smaller than the room between two lines side by side, so two that turn together stay apart.
 */
const BEND = 8
/** How far apart the dots of the paper are, across and down: a texture under the map, which says nothing of its cells. */
const DOTS = 24
/**
 * The most the title of a zone in no other grows from far, beside a label as the drawing has it: as tall as stands on
 * its edge clear of the cards of a zone one thin row above.
 */
const TOP = 5

/**
 * The rules only the flat view has, after that of the ring around a zone that takes part in the step on screen
 * (`ringCss`). The paper is dotted, where the floor is a grid: a line of the floor among the routes of a map would
 * read as one of them. The card of an actor is a fill and no line, a little of the ink on the paper, and over it the
 * card of who takes part in the step, the two together still faint: an actor is a box without one more line among the
 * lines of the routes. Its name is written on the card, with no patch of its own. The title of a zone is the ink on a
 * patch the colour of its plate, which breaks the edge it stands on and weighs no more than the plate does. And the
 * line of a message that plays, which a map draws finer than the floor does, and still heavier than a route nothing
 * is on. Each rule names the drawing of a map, by the class `flat` of its root: a drawing in a page is one of several,
 * and a rule of one would be a rule of all. That class weighs: the rules every story carries (`storyCss`, `zoneCss`,
 * `iconCss`) are as specific as these were without it, and those of a story drawn later in the page come after these,
 * so they painted the titles and the names of a map that stood before it. One class more wins wherever the other
 * drawing stands, and is still less than a rule of the player, which wins as it did. Two rules leave out, in `:where`,
 * which weighs nothing, what a rule that specific would take from another: the patch of ink of a title that answers
 * and the plate under a mark, and the line of a stream, which has a width of its own. A name lets the pointer through
 * to its card, which it is written on.
 */
const flatCss = `
.tritone-story-scene.flat .dot{fill:var(--t-ink);fill-opacity:.16}
.tritone-story-scene.flat .tile{fill:var(--t-ink);fill-opacity:.05}
.tritone-story-scene.flat .ring.on{fill:var(--t-ink);fill-opacity:.09;stroke:none}
.tritone-story-scene.flat .pill.name{pointer-events:none}
.tritone-story-scene.flat .pill.name rect{fill-opacity:0}
.tritone-story-scene.flat .pill.zone rect:where(:not(.on,.back)){fill:var(--t-card)}
.tritone-story-scene.flat .pill.zone rect[class*=k-]{fill:color-mix(in srgb,var(--k) 22%,var(--t-paper))}
.tritone-story-scene.flat .pill.zone text{fill:var(--t-ink)}
.tritone-story-scene.flat .pill.zone .icon{color:var(--t-ink)}
.tritone-story-scene.flat .route.now:where(:not(.way)){stroke-width:2.2}`

/**
 * The story as a flat map, for one step or as an endless loop of all of them: the same clock, the same routes and
 * the same labels as the floor (`drawStory`), on the floor seen from straight above. Pure: same input, same string.
 * As on the floor, what the map is whatever step is on screen is worked out once, and what this gives back draws a
 * step over it: see `groundStory`. On a map that is nearly all of it, since every actor, every plate and every route
 * is there at every step.
 *
 * The whole map is there from the first frame: every actor, every zone and every route a message will use. An actor
 * is a card, its picture and its name beside it: its icon, or the shape of its kind as the floor draws it, smaller.
 * Every card of a map is one size, and they stand in rows and columns with the same room between them. A zone is a
 * rectangle of the cells around its actors, half that room from their cards on every side, with its title on its top
 * edge, at its left. What plays is the flow: who takes part in the step on screen has a card that stands out, a zone
 * a message goes to a ring on the border of its rectangle, where the arrow ends, and whoever has not taken part yet
 * is dimmed, with the routes no message has used yet: in a story with flows, taken part in the flow of the step, and
 * used by it (see `walks` of `paths`). An actor carries nothing else: no count of its steps, which read as noise over
 * a map. A view that asks for every link (`links`) dims nobody and no route. All of it is on the clock of the story,
 * so a picture that loops shows it too, every flow as one walk.
 *
 * No route runs under a card. A line beside cards has the room of `SIDE` routes on each side of it, and more than
 * that stand closer there (`room` of `paths`). A row or a column nobody stands on is as wide as the routes along it
 * ask, side by side with paper between them (`sized`, which `paths` asks through `laid`): so the way of this drawing
 * is known only once its routes are, and `keep` is handed it, for who asks where a pointer is on this drawing.
 * What it shares with the floor is handed to it, `tools`: see `Tools`.
 */
export function groundFlat(
  story: Story,
  asked: StoryView,
  tools: Tools,
  placed = placeFlat(story, tools),
  keep?: (way: ReturnType<typeof above>) => void,
): (view?: StoryView) => Drawing {
  const { clock, paths, pair, taking, line, wiring, edges, playing, crossed, framing, captions, named } = tools
  const { voiced, wanted, played } = tools
  const { TIP, FADE, ringCss, contour, signOf } = tools
  const { settle, boxOf, clip, width, write, places, CELL, plates, kindOf, bounds, n, esc, own, symbols, use } = tools
  const { most, wide } = roomOf(story, tools)
  // the way to the drawing, which the routes are found on, and then the one of a floor with room for them: see `laid`
  let way = above(CELL, asked.kept, placed)
  const at: (typeof way)['at'] = (u, v) => way.at(u, v)
  const under: (typeof way)['under'] = (x, y) => way.under(x, y)
  // how far the card of an actor reaches from its middle, across and down
  const [half, high] = [CARD / 2, TALL / 2]
  // Where a route ends at an actor: `CLEAR` from the edge of its card on the way to the next point of the route, on
  // every side. Never all the way to that next point: the turn there is half a cell away at least
  const clear = (centre: [number, number], towards: [number, number]): [number, number] => {
    const [[x, y], [tx, ty]] = [at(...centre), at(...towards)]
    const far = Math.hypot(tx - x, ty - y) || 1
    const reach = Math.min(
      ((half + CLEAR) * far) / Math.abs(tx - x),
      ((high + CLEAR) * far) / Math.abs(ty - y),
      far * 0.92,
    )
    return under(x + ((tx - x) * reach) / far, y + ((ty - y) * reach) / far)
  }
  const time = clock(story, asked)
  const { steps, wait, hop, rounds, starts, ends, landed } = time
  const icons = asked.icons ?? new Map<string, FoundIcon>()
  const tones = tools.tonesOf(story, icons)
  const rects = plates(story, placed)
  // The routes of a map go between two rows as readily as along one, and stand side by side where they share a line.
  // On a map for a wide screen, whose thin rows have no room for lines side by side at every actor, what comes to one
  // side of an actor is one line. And who takes part, and the routes used, in the flow of each step
  const { routes, seen, walks } = paths(steps, starts, placed, rects, {
    whole: asked.links,
    open: true,
    clear,
    flow: time.flow,
    bend: BEND,
    // a line has the room of the row or the column on each side of it: all its routes ask where nobody stands
    room: (axis, lane, side) =>
      way.stood[axis].includes(Math.round(lane / CELL + side / 4)) ? SIDE : Number.POSITIVE_INFINITY,
    laid: (sides) => {
      way = above(CELL, asked.kept, placed, sized(sides, CELL))
      return way.move
    },
    ...(wide && { fan: 0 }),
  })
  keep?.(way)

  // Each actor as a card, which is its box as the screen has it: the same box for everyone, in the middle of its
  // cell, so the cards of a map are one size and those of a row stand on one line. Its picture is in a square at the
  // left of the card, and its name in the room beside it. An icon, written with `icon` or as the kind, is in the
  // middle of the square; a mark on a plate light in both themes. The shape of a kind is drawn at the corner of the
  // floor, as large as fits the square from its top to its lowest point, and put with its middle on the middle of
  // it, with its contour under it
  const pictures = story.actors.map((actor) => {
    const [mid, y] = at(...placed.get(actor.id)!)
    const box: Box = [mid - half, mid + half, y - high, y + high]
    const x = mid - half + PICTURE / 2
    // The whole card takes the pointer: an icon drawn in lines is hollow, and a pointer between two of its lines, or
    // on the name, would be on the floor, where a press moves the view and not the actor
    const hit = `<rect class="tile" pointer-events="all" x="${n(mid - half)}" y="${n(y - high)}" width="${CARD}" height="${TALL}" rx="8"/>`
    const icon = icons.get(actor.icon ?? '') ?? icons.get(actor.kind)
    if (icon) {
      const [left, top] = [x - ICON / 2, y - ICON / 2]
      const plate = own(icon)
        ? `<rect class="back own" x="${n(left - 3)}" y="${n(top - 3)}" width="${ICON + 6}" height="${ICON + 6}" rx="6"/>`
        : ''
      return {
        markup: `<g class="token" data-actor="${esc(actor.id)}">${hit}${plate}${use(icon, left, top, ICON)}</g>`,
        box,
      }
    }
    const kind = kindOf(actor.kind, icons)
    const shape = kind.draw(0, 0)
    const [left, right, top, bottom] = bounds(shape)
    // to a hundredth, as it is written: the middle of the shape is then the middle of the square
    const fit = Math.round(Math.min(MOST, TILE / Math.max(right - left, bottom - top)) * 100) / 100
    const rim = contour(shape)
    const put = `translate(${n(x - (fit * (left + right)) / 2)},${n(y - (fit * (top + bottom)) / 2)}) scale(${fit})`
    return {
      markup: `<g class="token k-${tones.get(actor.id)}" data-actor="${esc(actor.id)}">${hit}<g transform="${put}">${rim}${shape}</g></g>`,
      box,
    }
  })
  const boxes = pictures.map(({ box }) => box)

  // each zone that has a plate, an outer one before the ones in it: the rectangle of the cells around its actors
  const zones = story.zones.flatMap((zone) => {
    const rect = rects.get(zone.id)
    if (!rect) return []
    const [[left, top], [right, bottom]] = [at(rect[0] * CELL, rect[1] * CELL), at(rect[2] * CELL, rect[3] * CELL)]
    return [{ zone, box: [left, right, top, bottom] as Box }]
  })

  // The names and the titles at a size, which are on the stage at every step and are placed once for it: those of the
  // last size asked are kept, as on the floor
  let lasting: { size: number; large: number; shapes: Box[]; names: Label[]; titles: Label[] } | undefined
  const stand = (size: number, large: number) => {
    if (lasting?.size === size && lasting.large === large) return lasting
    const shapes = boxes.map((box) => box.map((value) => value / size) as Box)
    // a name and a title make room for where any message meets the border of a plate, as on the floor
    const under: Box[] = steps.flatMap((step) => edges(step, routes, rects, at, size))
    // a name is in the room of its card beside the picture, in the middle of it, at any size, on one line or on two:
    // nothing else is there
    const names = story.actors.map((actor, i): Label => {
      const [left, right, top, bottom] = shapes[i]
      const [text, more] = wrap(actor.label, clip)
      return {
        x: (left + right + (PICTURE - EDGE) / size) / 2,
        y: (top + bottom) / 2,
        text,
        more,
        cls: 'name',
        actor: actor.id,
        a: 0,
        b: Infinity,
      }
    })
    // the title of a zone stands on the top edge of its plate, from its left end: over the floor its plate leaves
    // above its cards, and under the cards of the line above. A zone with no name has none, as on the floor.
    // A route that crosses that edge would run under the words: the tab goes along the edge to the first place none
    // does, and stays at the left end where the edge has no such place.
    // From far, where a canvas writes its labels smaller than its screen asks (`large` is the size it asks for), the
    // title of a zone in no other is still that size, up to `TOP` and to what its edge holds: it grows from its left
    // end and upwards, over the floor between two plates, so the plates and their titles are what is read from far
    const lines = [...routes.values()].flatMap(({ path }) =>
      path.slice(1).map((p, k) => {
        const [[x0, y0], [x1, y1]] = [at(...path[k]), at(...p)]
        return [Math.min(x0, x1), Math.max(x0, x1), Math.min(y0, y1), Math.max(y0, y1)].map((value) => value / size)
      }),
    )
    const titled = zones.filter(({ zone }) => zone.label)
    const titles = titled.map(({ zone, box: [left, right, top] }) => {
      const [text, icon] = [clip(zone.label, 24), icons.get(zone.icon ?? '')]
      const [wide, y] = [width(text, icon), top / size]
      const crossed = lines.filter((line) => line[2] < y + 11 && line[3] > y - 11)
      const free = Array.from(
        { length: Math.max(1, Math.floor(((right - left) / size - 20 - wide) / 4)) },
        (_, k) => k * 4,
      )
      const along = free.find((far) =>
        crossed.every((line) => line[0] > left / size + 10 + far + wide + 3 || line[1] < left / size + 10 + far - 3),
      )
      const title: Label = {
        x: left / size + 10 + (along ?? 0) + wide / 2,
        y: top / size,
        text,
        cls: 'zone',
        a: 0,
        b: Infinity,
        tone: zone.tone,
        icon,
        zone: zone.id,
        ...(zone.in && { inner: true }),
      }
      const room = zone.in ? size : Math.min(large, TOP, (right - left) / (wide + 20))
      // and no further than the first end of a route in its way, which no label lies over (see `edges`): those its
      // box would reach at that size, past its left end, each with the 4 of its units a label keeps from a box
      const foot = top / size + 11
      const ends = under.filter(
        (end) => end[1] > left / size + 10 && end[3] > foot - (22 * room) / size - 4 && end[2] < foot + 4,
      )
      const own = Math.min(room, ...ends.map((end) => (end[0] * size - left) / (wide + 14)))
      if (own <= size) return settle(under, title, shapes)
      const grown = { ...title, x: left / own + 10 + wide / 2, y: (top + 11 * size) / own - 11, size: own }
      // one that grew takes its place as one `settle` placed does, in the units of a label of the names' size: the
      // title after it grows no further than it, or makes room for it
      under.push(boxOf(grown).map((side) => (side * own) / size) as Box)
      return grown
    })
    lasting = { size, large, shapes, names, titles }
    return lasting
  }
  /**
   * Every label and where it goes, as `lay` does on the floor, in the units of a label `size` of the drawing's: the
   * names in their cards, the titles of the zones on the top edges of their plates, then for each step the labels
   * of its messages, each near the middle of its route and over no picture and no route the step plays on, its notes
   * and what springs up, each over its actor.
   * Everyone is on the stage at every step, and everything makes room for the names first. The names are written last,
   * each dimmed with its actor, so they are given last.
   */
  const lay = (size: number, only?: number, large = size) => {
    const { shapes, names, titles } = stand(size, large)
    // the box of each, in the units of a label of that size: a title with a size of its own is that much larger
    const stood = [...names, ...titles].map(
      (label) => boxOf(label).map((side) => (side * (label.size ?? size)) / size) as Box,
    )
    const said = steps.flatMap((step, i) => {
      if ((only ?? i) !== i) return []
      // where a message of the step meets the border of a plate is taken, with its tip, wider than a track: see `edges`
      const taken = [...stood, ...edges(step, routes, rects, at, size)]
      const over = (id: string) => shapes[story.actors.findIndex((actor) => actor.id === id)]
      // the routes the step plays on: what runs along them would cross the words of a label that lay over one, and on
      // a map a route often goes straight down under the place of a label
      const ways = played(step, routes, at, size)
      return [
        ...voiced(step).map(({ m, j, side, text }) => {
          const [x, y] = wanted(routes.get(pair(m))!, m, at, side)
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
          return settle(taken, label, shapes, ways, true)
        }),
        // a note and what springs up stand over their actor, and make room for every picture: on a map the line
        // above is close, and a note over another actor would read as that one's
        ...step.notes.map((note) => {
          const [left, right, top] = over(note.actor)
          const [x, a, b] = [(left + right) / 2, starts[i], ends[i]]
          const label = {
            x,
            y: top - 14,
            text: clip(note.text),
            cls: 'note',
            a,
            b,
            over: note.actor,
            marks: note.marks,
          }
          return settle(taken, label, shapes)
        }),
        ...step.pops.map((pop) => {
          const [left, right, top] = over(pop.actor)
          const [x, a, b] = [(left + right) / 2, landed(i, pop.after), ends[i]]
          return settle(taken, { x, y: top - 18, text: clip(pop.text, 8), cls: 'pop', a, b, over: pop.actor }, shapes)
        }),
      ]
    })
    return [...titles, ...said, ...names]
  }
  // the frame is that of labels as large as the drawing has them, as on the floor, those of every step among them
  const labels = lay(1)

  // the frame: every card, every plate, every turn of a route and every label, and room around
  const lying = [...routes.values()].flatMap((r) => r.path.map((p) => at(...p)))
  const xs = [
    ...[...boxes, ...zones.map(({ box }) => box)].flatMap((box) => box.slice(0, 2)),
    ...lying.map(([x]) => x),
    ...labels.flatMap(({ x, text, icon }) => [x - width(text, icon) / 2, x + width(text, icon) / 2]),
  ]
  const ys = [
    ...[...boxes, ...zones.map(({ box }) => box)].flatMap((box) => box.slice(2)),
    ...lying.map(([, y]) => y),
    ...labels.flatMap(({ y }) => [y - 11, y + 11]),
  ]
  // a story nobody stands in yet, its first line in an editor, has a frame all the same: the corner of the floor
  if (!xs.length) {
    xs.push(0)
    ys.push(0)
  }
  const titled = captions(time)
  const spare =
    Math.max(0, Math.max(0, ...titled.map((caption) => width(caption))) - Math.max(...xs) + Math.min(...xs)) / 2
  const [x0, x1] = [Math.min(...xs) - 20 - spare, Math.max(...xs) + 20 + spare]
  const [y0, y1] = [Math.min(...ys) - 20, Math.max(...ys) + 20 + (time.loop ? 44 : 0)]

  // the camera holds each actor as its card, and a zone as its plate and its title, where it has one
  const held = new Map([
    ...story.actors.map((actor, i): [string, Box] => [actor.id, boxes[i]]),
    ...zones.map(({ zone, box }): [string, Box] => {
      const title = labels.find((label) => label.zone === zone.id)
      const [left, right, top, bottom] = title ? boxOf(title) : box
      return [
        zone.id,
        [Math.min(left, box[0]), Math.max(right, box[1]), Math.min(top, box[2]), Math.max(bottom, box[3])],
      ]
    }),
  ])
  const frame = [x0, y0, x1 - x0, y1 - y0]
  const ways = wiring(routes, at)
  const feet = new Map(story.actors.map((actor) => [actor.id, at(...placed.get(actor.id)!)]))
  // What every step draws as it is: the line of each route, dimmed until a message uses it, and for each step the
  // card of each actor that takes part in it once more, so it stands out, and a ring on the edge of the plate of a
  // zone that does
  const traced = [...routes].map(([key, r]) => ({ key, markup: line(r, '', at) }))
  const rings = steps.map((step) =>
    [...new Set(taking(step))].map((id) => {
      const plate = zones.find(({ zone }) => zone.id === id)
      const [left, right, top, bottom] = plate?.box ?? boxes[story.actors.findIndex((actor) => actor.id === id)]
      return `<rect class="ring${plate ? '' : ' on'}" x="${n(left)}" y="${n(top)}" width="${n(right - left)}" height="${n(bottom - top)}" rx="${plate ? 12 : 8}"/>`
    }),
  )

  return (view = asked) => {
    const time = clock(story, view)
    const { loop, k, within, dim } = time
    const walk = walks[time.flow[k]]
    // the second each actor is lit from: that of the first step it takes part in, in the flow of the step. In a story
    // nobody takes part in, a still picture, nobody is dimmed, and nobody is where every link is asked for
    const first = (id: string) => (seen.size && !asked.links ? (walk.seen.get(id) ?? Number.POSITIVE_INFINITY) : 0)
    const size = view.labels ?? 1
    const only = loop ? undefined : k
    const shown = size === 1 && (view.large ?? 1) === 1 ? labels : lay(size, only, view.large)

    // The paper under the map, in the frame and fading towards its edges, or far past it for a canvas, as on the floor:
    // dots, one tile, repeated, which every flat story of a page shares
    const far = view.endless ? 20000 : 0
    const fade = far ? '' : ' mask="url(#tritone-fade-mask)"'
    const tile = `<pattern id="tritone-flat-dots" width="${DOTS}" height="${DOTS}" patternUnits="userSpaceOnUse"><circle class="dot" cx="${DOTS / 2}" cy="${DOTS / 2}" r="1"/></pattern>`
    const floor = `<rect class="floor" x="${n(x0 - far)}" y="${n(y0 - far)}" width="${n(x1 - x0 + far * 2)}" height="${n(y1 - y0 + far * 2)}" fill="url(#tritone-flat-dots)"${fade}/>`

    // From the floor up, as on the floor: the plates, an outer one under those in it, the routes, those of the step that
    // is playing, the rings, the pictures, what moves, the labels, and then the names. Every plate and every picture
    // is there from the first frame, and a picture and a route are dimmed until they take part
    let body = `<style>${ringCss}${flatCss}</style><defs>${tile}${TIP}${FADE}${symbols(icons)}</defs>${floor}`
    for (const { zone, box } of zones) {
      const [left, right, top, bottom] = box
      body += `<rect class="plate${zone.tone ? ` k-${zone.tone}` : ''}" data-zone="${esc(zone.id)}" x="${n(left)}" y="${n(top)}" width="${n(right - left)}" height="${n(bottom - top)}" rx="12"/>`
    }
    // the thin line of a route has no tip at an end a message stands on, and that tip goes into the end as it lands
    const [lines, packets, { tips, hides }] = playing(time, routes, at, story.entries, view.stream, tones)
    for (const { key, markup } of traced) {
      const thin = hides.has(key) ? markup.replace('/>', `>${hides.get(key)}</path>`) : markup
      body += dim(walk.used.get(key) ?? Number.POSITIVE_INFINITY, thin)
    }
    body += tips + lines
    rings.forEach((all, i) => {
      for (const ring of all) body += within(starts[i], ends[i], ring)
    })
    story.actors.forEach((actor, i) => {
      body += dim(first(actor.id), pictures[i].markup)
    })
    // What runs along the routes is over the cards and under every label, as on the floor: where a dot passes under
    // the label of another message, its patch lets it through (see `crossed`). A stream is under a label at every
    // second, and its patch is left solid. The names are the last `.pill`s, as `places` gives them, each dimmed with
    // its actor
    const dips = (laid: Label[], size: number) => (view.stream ? [] : crossed(laid, size, time, routes, at))
    const dipped = dips(shown, size)
    const rest = shown.length - story.actors.length
    body +=
      packets +
      write(shown.slice(0, rest), time, view.labels, dipped) +
      named(titled, time, (x0 + x1) / 2, y1 - 26) +
      shown
        .slice(rest)
        .map((name, i) => dim(first(story.actors[i].id), write([name], time, view.labels, [dipped[rest + i]])))
        .join('')

    return {
      viewBox: frame.map((value) => value.toFixed(0)).join(' '),
      body,
      play: framing(time, routes, placed, at, held, labels, frame),
      place: (size, large) => {
        const laid = lay(size, only, large)
        return places(laid, size, time, dips(laid, size))
      },
      ways,
      most,
      feet,
      flat: true,
    }
  }
}

/**
 * The flat view: the floor seen from straight above, its lines of actors, and the map drawn on them, made with the
 * `tools` of the page that fetched it.
 */
export function flat(tools: Tools): Projection {
  const place = (story: Story) => placeFlat(story, tools)
  // The way of the drawing of a story is that of its floor as its routes sized it, which only a drawing knows: the
  // last one of each story is kept, by where its actors stood and the cells it kept whole beside theirs. A cell kept
  // where somebody stands opens nothing, as the one under an actor that is pressed: such a press finds no route again
  const ways = new WeakMap<Story, { drawn: string; way: ReturnType<typeof above> }>()
  const mark = (placed: Map<string, Floor>, kept: number[][] = []) => {
    const spots = [...placed.values()]
    const stood = new Set(spots.map((spot) => `${spot.map((value) => Math.round(value / tools.CELL))}`))
    return `${spots} ${kept.filter((cell) => !stood.has(`${cell}`))}`
  }
  const ground = (story: Story, view: StoryView = {}) => {
    const placed = place(story)
    return groundFlat(story, view, tools, placed, (way) => ways.set(story, { drawn: mark(placed, view.kept), way }))
  }
  return {
    place,
    ground,
    draw: (story, view = {}) => ground(story, view)(view),
    of: (story, kept) => {
      if (!story) return above(tools.CELL, kept)
      if (ways.get(story)?.drawn !== mark(place(story), kept)) ground(story, { ...(kept && { kept }) })
      return ways.get(story)!.way
    },
  }
}

import type { FoundIcon } from '../../../shared/icons'
import type { Box, Label } from '../render/labels'
import type { Drawing, Projection, StoryView } from '../render/renderer'
import type { Tools } from '../render/tools'
import type { Floor, Story } from '../types'
import { ACROSS, DOWN, placeFlat, roomOf, ruler } from './layout'

/**
 * The floor seen from straight above, both ways: a cell to the right is `across` to the right on the drawing, and a
 * cell down is `DOWN` down. `across` is the story's: see `roomOf`. On a map for a wide screen that is so of a column
 * and a row somebody stands on, one of `placed`, or one of the cells `kept` for an actor that is being dragged, and
 * any other is thinner: see `ruler`. Such a map has `grid` too, since no tile of its floor repeats: where the lines
 * of the floor are on the drawing, through the middle of each cell and halfway between two, from the first cell
 * somebody stands on to the last, those that go down the drawing and then those that go across it, and how far apart
 * the lines of each are past those. And `move`: where on the floor a line is that the drawing shows `far` to one side
 * of `lane`, as far as a whole cell would show it, so two routes side by side are as far apart on a thin row as on any
 * other.
 */
const above = (tools: Tools, story?: Story, kept: number[][] = [], placed?: Map<string, Floor>) => {
  const cell = tools.CELL
  const { across, wide } = story ? roomOf(story, tools) : { across: ACROSS, wide: false }
  if (!placed || !wide) {
    return {
      at: (u: number, v: number): [x: number, y: number] => [(u * across) / cell, (v * DOWN) / cell],
      under: (x: number, y: number): [u: number, v: number] => [(x * cell) / across, (y * cell) / DOWN],
    }
  }
  const [cols, rows] = [0, 1].map((side) =>
    ruler(
      [...Array.from(placed.values(), (spot) => Math.round(spot[side] / cell)), ...kept.map((held) => held[side])],
      side,
    ),
  )
  const lines = ({ to, ends: [first, last] }: typeof cols, whole: number) =>
    Array.from({ length: (last - first) * 2 + 1 }, (_, i) => to(first + i / 2) * whole)
  return {
    at: (u: number, v: number): [x: number, y: number] => [cols.to(u / cell) * across, rows.to(v / cell) * DOWN],
    under: (x: number, y: number): [u: number, v: number] => [cols.from(x / across) * cell, rows.from(y / DOWN) * cell],
    grid: [lines(cols, across), lines(rows, DOWN), [(across * cols.thin) / 2, (DOWN * rows.thin) / 2]],
    move: (axis: number, lane: number, far: number) => {
      const { to, from } = axis ? rows : cols
      return from(to(lane / cell) + far / cell) * cell
    },
  }
}

/**
 * The side of the tile every picture of the map stands in, in the middle of its cell: the shape of a kind is made as
 * large as fits it, whatever its own size on the floor, and stands in the middle of it. Every actor then takes the
 * same room, and a tall shape moves nothing around it.
 */
const TILE = 44
/** The most a shape is enlarged to fill its tile, beside its size on the floor: a small one keeps lines of its weight. */
const MOST = 0.62
/** How wide and tall an icon is on the map: a little inside its tile, as a sign is drawn with air around it. */
const ICON = 36
/** How far a ring stands around the tile of an actor that takes part in the step. */
const RING = 5
/** How far from the middle of its actor a route ends: clear of its ring, on every side. */
const CLEAR = TILE / 2 + RING + 8
/** And how far when it reaches it from below, where its name is: under the name, which no tip then lies on. */
const UNDER = TILE / 2 + RING + 22 + 6

/**
 * The rule only the flat view has, after that of the ring around who takes part in the step on screen (`ringCss`):
 * the line of a message that plays, which a map draws finer than the floor does, and still heavier than a route
 * nothing is on.
 */
const flatCss = `
.tritone-story-scene .route.now{stroke-width:2.2}`

/**
 * The story as a flat map, for one step or as an endless loop of all of them: the same clock, the same routes and
 * the same labels as the floor (`drawStory`), on the floor seen from straight above. Pure: same input, same string.
 * As on the floor, what the map is whatever step is on screen is worked out once, and what this gives back draws a
 * step over it: see `groundStory`. On a map that is nearly all of it, since every actor, every plate and every route
 * is there at every step.
 *
 * The whole map is there from the first frame: every actor, every zone and every route a message will use. An actor
 * is a picture over its name: its icon, or the shape of its kind as the floor draws it, smaller. A zone is a
 * rectangle of the cells around its actors, with its title as a tab on its top edge, at its left. What plays is the
 * flow: who takes part in the step on screen has a ring, a zone a message goes to on the border of its rectangle,
 * where the arrow ends, and whoever has not taken part yet is dimmed, with the routes no message has used yet: in a
 * story with flows, taken part in the flow of the step, and used by it (see `walks` of `paths`). An actor carries
 * nothing else: no count of its steps, which read as noise over a map. A view that asks for every link (`links`)
 * dims nobody and no route. All of it is on the clock of the story, so a picture that loops shows it too, every flow
 * as one walk.
 * What it shares with the floor is handed to it, `tools`: see `Tools`.
 */
export function groundFlat(
  story: Story,
  asked: StoryView,
  tools: Tools,
  placed = placeFlat(story, tools),
): (view?: StoryView) => Drawing {
  const { clock, paths, pair, taking, along, line, wiring, edges, playing, crossed, framing, captions, named } = tools
  const { TIP, FADE, ringCss, roads, banded } = tools
  const { settle, boxOf, clip, width, write, places, CELL, UNIT, plates, kindOf, bounds, n, esc, own, symbols, use } =
    tools
  // shortcut: the cards of a trail are written as large as the drawing has them, since the stations stand as far apart
  // as cards of that size need; give them `most` of their own once a trail is read on a canvas of a phone
  const most = story.road ? 1 : roomOf(story, tools).most
  const { at, under, grid, move } = above(tools, story, asked.kept, placed)
  // Where a route ends at an actor: `CLEAR` from the middle of its tile on the way to the next point of the route,
  // the same on every side and for every picture, and `UNDER` where it comes from straight below, so its tip is
  // under the name and not on it. Never all the way to that next point: the turn there is half a cell away at least
  const clear = (centre: [number, number], towards: [number, number]): [number, number] => {
    const [[x, y], [tx, ty]] = [at(...centre), at(...towards)]
    const far = Math.hypot(tx - x, ty - y) || 1
    const reach = Math.min(ty > y + 1 && Math.abs(tx - x) < 1 ? UNDER : CLEAR, far * 0.92)
    return under(x + ((tx - x) * reach) / far, y + ((ty - y) * reach) / far)
  }
  const time = clock(story, asked)
  const { steps, wait, hop, rounds, starts, ends, landed } = time
  const icons = asked.icons ?? new Map<string, FoundIcon>()
  const rects = plates(story, placed)
  // the routes of a map go between two rows as readily as along one, and stand side by side where they share a line;
  // and who takes part, and the routes used, in the flow of each step
  const { routes, seen, walks } = paths(steps, starts, placed, rects, {
    whole: asked.links,
    open: true,
    move,
    clear,
    flow: time.flow,
  })

  // Each actor as a picture in its tile, and its box as the screen has it, a ring's width around the tile: the same
  // square for everyone, in the middle of its cell, so the rings of a map are one size, each around the middle of its
  // picture, and the names of a row stand on one line under them. An icon, written with `icon` or as the kind, is in
  // the middle of the tile; a mark on a plate light in both themes. The shape of a kind is drawn at the corner of the
  // floor, as large as fits the tile from its top to the front corner of its foot, and put with its middle on the
  // middle of the tile, with its contour under it
  const pictures = story.actors.map((actor) => {
    const [x, y] = at(...placed.get(actor.id)!)
    const half = TILE / 2 + RING
    const box: Box = [x - half, x + half, y - half, y + half]
    // The whole tile takes the pointer, as far as its ring: an icon drawn in lines is hollow, and a pointer between
    // two of its lines would be on the floor, where a press moves the view and not the actor
    const hit = `<rect fill="none" pointer-events="all" x="${n(x - half)}" y="${n(y - half)}" width="${half * 2}" height="${half * 2}"/>`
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
    const [left, right, top] = bounds(shape)
    const bottom = UNIT * 0.98
    const fit = Math.min(MOST, TILE / Math.max(right - left, bottom - top))
    const rim = `<g class="rim">${shape.replace(/<[^>]+"(?:mark|ridge|gloss)"[^>]*>/g, '')}</g>`
    const put = `translate(${n(x - (fit * (left + right)) / 2)},${n(y - (fit * (top + bottom)) / 2)}) scale(${n(fit)})`
    return {
      markup: `<g class="token k-${actor.tone ?? kind.tone}" data-actor="${esc(actor.id)}">${hit}<g transform="${put}">${rim}${shape}</g></g>`,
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
  let lasting: { size: number; shapes: Box[]; names: Label[]; titles: Label[] } | undefined
  const stand = (size: number) => {
    if (lasting?.size === size) return lasting
    const shapes = boxes.map((box) => box.map((value) => value / size) as Box)
    // a name and a title make room for where any message meets the border of a plate, as on the floor
    const under: Box[] = steps.flatMap((step) => edges(step, routes, rects, at, size))
    const names = story.actors.map((actor, i) => {
      const [left, right, top, bottom] = shapes[i]
      // the card of a station of a trail stands to the right of every picture, from the top of its own down: the
      // road sways down the drawing under the pictures, and the cards are a column beside it
      if (actor.card) {
        const [text, ...rows] = actor.card
        const tone = actor.tone ?? kindOf(actor.kind, icons).tone
        const card: Label = { x: 0, y: top + 11, text, rows, cls: 'name', a: 0, b: Infinity, tone }
        const beside = Math.max(...shapes.map((box) => box[1]))
        return settle(under, { ...card, x: beside + 3.75 + boxOf(card)[1] }, shapes)
      }
      return settle(
        under,
        { x: (left + right) / 2, y: bottom + 11, text: clip(actor.label, 24), cls: 'name', a: 0, b: Infinity },
        shapes.map((box, j): Box => (j === i ? [left, right, top, bottom - 4] : box)),
      )
    })
    // the title of a zone stands on the top edge of its plate, from its left end, as a tab: over the floor its plate
    // leaves above its actors, and under the names of the line above
    const titles = zones.map(({ zone, box: [left, , top] }) => {
      const [text, icon] = [clip(zone.label, 24), icons.get(zone.icon ?? '')]
      const title: Label = {
        x: left / size + 10 + width(text, icon) / 2,
        y: top / size,
        text,
        cls: 'zone',
        a: 0,
        b: Infinity,
        tone: zone.tone,
        icon,
        zone: zone.id,
      }
      return settle(under, title, shapes)
    })
    lasting = { size, shapes, names, titles }
    return lasting
  }
  /**
   * Every label and where it goes, as `lay` does on the floor, in the units of a label `size` of the drawing's: the
   * names under the pictures, the titles of the zones on the top edges of their plates, then for each step the labels
   * of its messages, each near the middle of its route and over no picture and no route the step plays on, its notes
   * and what springs up, each over its actor.
   * Everyone is on the stage at every step, and everything makes room for the names first. The names are written last,
   * each dimmed with its actor, so they are given last.
   */
  const lay = (size: number, only?: number) => {
    const { shapes, names, titles } = stand(size)
    const said = steps.flatMap((step, i) => {
      if ((only ?? i) !== i) return []
      // where a message of the step meets the border of a plate is taken, with its tip, wider than a track: see `edges`
      const taken = [...[...names, ...titles].map(boxOf), ...edges(step, routes, rects, at, size)]
      const over = (id: string) => shapes[story.actors.findIndex((actor) => actor.id === id)]
      // the routes the step plays on, each stretch of them as a box: what runs along them would cross the words of a
      // label that lay over one, and on a map a route often goes straight down under the place of a label
      const tracks = [...new Set(step.messages.map(pair))].flatMap((key) => {
        const { path } = routes.get(key)!
        return path.slice(1).map((p, k): Box => {
          const [[x0, y0], [x1, y1]] = [at(...path[k]), at(...p)]
          return [Math.min(x0, x1) - 2, Math.max(x0, x1) + 2, Math.min(y0, y1) - 2, Math.max(y0, y1) + 2].map(
            (value) => value / size,
          ) as Box
        })
      })
      return [
        ...step.messages.flatMap((m, j) => {
          if (!m.label) return []
          const [x, y] = at(...along(routes.get(pair(m))!.path, 0.5))
          const [a, b] = [starts[i] + wait + rounds[i][j] * hop, ends[i]]
          const way = m.kind === 'yes' || m.kind === 'no' ? m.kind : undefined
          const label = {
            x: x / size,
            y: y / size - 22,
            text: clip(m.label),
            cls: 'message',
            a,
            b,
            way,
            marks: m.marks,
          }
          return [settle(taken, label, [...shapes, ...tracks])]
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

  // the frame: every picture with its name, every plate, every turn of a route and every label, and room around
  const lying = [...routes.values()].flatMap((r) => r.path.map((p) => at(...p)))
  const xs = [
    ...[...boxes, ...zones.map(({ box }) => box)].flatMap((box) => box.slice(0, 2)),
    ...lying.map(([x]) => x),
    ...labels.flatMap((label) => boxOf(label).slice(0, 2)),
  ]
  const ys = [
    ...[...boxes, ...zones.map(({ box }) => box)].flatMap((box) => box.slice(2)),
    ...lying.map(([, y]) => y),
    ...labels.flatMap((label) => boxOf(label).slice(2)),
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

  // the camera holds each actor from the top of its ring to under its name, as wide as the wider of the two, and a
  // zone as its plate and its title
  const called = labels.filter(({ cls }) => cls === 'name').map(boxOf)
  const held = new Map([
    ...story.actors.map((actor, i): [string, Box] => {
      const [[left, right, top, bottom], name] = [boxes[i], called[i]]
      return [
        actor.id,
        [Math.min(left, name[0]), Math.max(right, name[1]), Math.min(top, name[2]), Math.max(bottom, name[3])],
      ]
    }),
    ...zones.map(({ zone, box }): [string, Box] => {
      const [left, right, top, bottom] = boxOf(labels.find((label) => label.zone === zone.id)!)
      return [
        zone.id,
        [Math.min(left, box[0]), Math.max(right, box[1]), Math.min(top, box[2]), Math.max(bottom, box[3])],
      ]
    }),
  ])
  const frame = [x0, y0, x1 - x0, y1 - y0]
  const ways = wiring(routes, at)
  const feet = new Map(story.actors.map((actor) => [actor.id, at(...placed.get(actor.id)!)]))
  // What every step draws as it is: the line of each route, dimmed until a message uses it, and for each step a ring
  // around each actor that takes part in it, and on the edge of the plate of a zone that does
  const traced = [...routes].map(([key, r]) => ({ key, markup: line(r, '', at) }))
  // the band of each road of a trail, under its routes and whole from the first frame: see `roads`
  const bands = story.road ? banded(roads(routes, placed, at)) : ''
  const rings = steps.map((step) =>
    [...new Set(taking(step))].map((id) => {
      const plate = zones.find(({ zone }) => zone.id === id)
      const [left, right, top, bottom] = plate?.box ?? boxes[story.actors.findIndex((actor) => actor.id === id)]
      return `<rect class="ring" x="${n(left)}" y="${n(top)}" width="${n(right - left)}" height="${n(bottom - top)}" rx="${plate ? 12 : 10}"/>`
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
    const shown = size === 1 ? labels : lay(size, only)

    // The floor seen from above, in the frame and fading towards its edges, or far past it for a canvas, as on the floor.
    // It is a grid of the cells, through the middle of each and halfway between two, where a route goes around: one
    // tile, repeated, which every flat story of a page shares
    const far = view.endless ? 20000 : 0
    const [fx0, fy0, fx1, fy1] = [x0 - far, y0 - far, x1 + far, y1 + far]
    const fade = far ? '' : ' mask="url(#tritone-fade-mask)"'
    let tile = `<pattern id="tritone-flat-grid" width="${ACROSS / 2}" height="${DOWN / 2}" patternUnits="userSpaceOnUse"><path class="grid" d="M0,0H${ACROSS / 2}M0,0V${DOWN / 2}"/></pattern>`
    let floor = `<rect class="floor" x="${n(fx0)}" y="${n(fy0)}" width="${n(x1 - x0 + far * 2)}" height="${n(y1 - y0 + far * 2)}" fill="url(#tritone-flat-grid)"${fade}/>`
    if (grid) {
      // On a map for a wide screen no tile repeats where somebody stands, so there the lines are drawn one by one, each
      // from one edge of the floor to the other, half as wide as a rule says: a tile shows the half of a line that is in
      // it. Past the first and the last cell somebody stands on every cell is thin, and the lines there are the dashes
      // of one line as wide as the floor is, which starts where the drawn ones end and goes to the edge of the floor:
      // a dash half a unit long at each line, the first of them one line further
      tile = ''
      floor = `<g class="floor"${fade}>${[0, 1]
        .map((side) => {
          const [lines, pace] = [grid[side], grid[2][side]]
          const [low, high, from, to] = side ? [fy0, fy1, fx0, fx1] : [fx0, fx1, fy0, fy1]
          // a point `along` this side and `across` it, and the way a line of this side goes from there
          const point = (along: number, across: number) =>
            `M${(side ? [across, along] : [along, across]).map(n).join(',')}`
          const [on, off] = side ? ['H', 'V'] : ['V', 'H']
          const drawn = lines.flatMap((at) => (at >= low && at <= high ? [point(at, from) + on + n(to)] : [])).join('')
          const [first, last] = [lines[0], lines[lines.length - 1]]
          const past =
            (first > low ? point(first, (from + to) / 2) + off + n(low) : '') +
            (last < high ? point(last, (from + to) / 2) + off + n(high) : '')
          return `<path class="grid" style="stroke-width:.5" d="${drawn}"/><path class="grid" style="stroke-width:${n(to - from)};stroke-dasharray:0 ${pace - 0.5} .5 0" d="${past}"/>`
        })
        .join('')}</g>`
    }

    // From the floor up, as on the floor: the plates, an outer one under those in it, the routes, those of the step that
    // is playing, the rings, the pictures, the labels and what moves, and then the names. Every plate and every picture
    // is there from the first frame, and a picture and a route are dimmed until they take part
    let body = `<style>${ringCss}${flatCss}</style><defs>${tile}${TIP}${FADE}${symbols(icons)}</defs>${floor}`
    for (const { zone, box } of zones) {
      const [left, right, top, bottom] = box
      body += `<rect class="plate${zone.tone ? ` k-${zone.tone}` : ''}" data-zone="${esc(zone.id)}" x="${n(left)}" y="${n(top)}" width="${n(right - left)}" height="${n(bottom - top)}" rx="12"/>`
    }
    body += bands
    for (const { key, markup } of traced) body += dim(walk.used.get(key) ?? Number.POSITIVE_INFINITY, markup)
    const [lines, packets] = playing(time, routes, at, story.entries, view.stream)
    body += lines
    rings.forEach((all, i) => {
      for (const ring of all) body += within(starts[i], ends[i], ring)
    })
    story.actors.forEach((actor, i) => {
      body += dim(first(actor.id), pictures[i].markup)
    })
    // What runs along the routes is over the pictures and under every label, as on the floor: on a map a route often
    // comes to an actor from below, through its name, and its dot passes under the patch of the name, which lets it
    // through (see `crossed`). A stream is under a label at every second, and its patch is left solid. The names are
    // the last `.pill`s, as `places` gives them, each dimmed with its actor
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
      place: (size) => {
        const laid = lay(size, only)
        return places(laid, size, time, dips(laid, size))
      },
      ways,
      most,
      feet,
    }
  }
}

/**
 * The flat view: the floor seen from straight above, its lines of actors, and the map drawn on them, made with the
 * `tools` of the page that fetched it.
 */
export function flat(tools: Tools, reserve = false): Projection {
  const place = (story: Story) => placeFlat(story, tools, reserve)
  const ground = (story: Story, view: StoryView = {}) => groundFlat(story, view, tools, place(story))
  return {
    place,
    ground,
    draw: (story, view = {}) => ground(story, view)(view),
    of: (story, kept) => above(tools, story, kept, story && place(story)),
  }
}

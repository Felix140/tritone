/**
 * The flat view: where its actors stand, the routes between them, its labels and what a step marks, held as
 * `story.test.ts` holds the floor. And the clock the two views share: the same story plays at the same seconds.
 */
import { expect, spyOn, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { stories as samples } from '../../../../samples'
import { kindOf } from '../kinds'
import { bounds } from '../kinds/shapes'
import { isStory } from '../language/detect'
import { arrange, parseStory } from '../language/parser'
import * as layout from '../layout'
import { CELL, misplaced, moveActor, plates, route } from '../layout'
import { playerCss } from '../mount/styles'
import { shot } from '../render/camera'
import { along, drawStory, eased, renderStory } from '../render/renderer'
import { tools } from '../render/tools'
import { type Story, WHOLE } from '../types'
import { placeFlat, wrap } from './layout'
import { flat } from './render'

const { draw, of } = flat(tools)
// the way of a map with nobody on it, where every cell is as wide and as tall as one somebody stands on
const { at, under } = of()
const cells = (story: Story) =>
  Object.fromEntries(
    Array.from(placeFlat(story, tools), ([id, [u, v]]) => [id, [Math.round(u / CELL), Math.round(v / CELL)]]),
  )
const story = (n: number) => parseStory(`story x\n${Array.from({ length: n }, (_, i) => `a${i}(server)`).join('\n')}`)

// the story of the issue that asked for the flat view: four zones, two of them in a third
const NURSE = `story A nurse changes wards

zone hospital[Main hospital]
  w4(laptop)[Ward 4 West]
  w6(laptop)[Ward 6 East]
end

lb(gateway)[Global balancer]

zone pod[Main campus · Pod A]
  zone servers[Horizon servers]
    conn(server)[Connection servers]
  end
  zone desks[Desktop cluster]
    vm(service)[Nursing desktops]
  end
end

ad(lock)[Active Directory]

step She taps her badge
  w4 -> lb: sign in

step Sent to pod A
  lb -> conn: a session, please
  conn <-> ad: who is she?

step Her session opens
  conn -> vm: a desktop
  vm --> w4: her screen

step She taps in on Ward 6 East
  w6 -> lb: sign in
  lb -> conn: the same session
  vm --> w6: her screen`
const nurse = parseStory(NURSE)

// the story of the issue that asked for a message to a zone: the release goes to production, and production answers
const RELEASE = `story Shipping a release

dev(laptop)[Developer]
ci(service)[CI]

zone prod[Production] in amber
  web(server)[Web app]
  db(database)[Orders DB]
end

step Push
  dev -> ci: git push

step Deploy
  ci -> prod: deploy v2
  prod --> ci: live

step Check
  ci -> web: GET /health
  web --> ci: 200`
const release = parseStory(RELEASE)

// Two maps for a wide screen. A platform: 28 actors in 7 zones of four, each name 16 characters, two lines of a card
const PLATFORM = `story A platform, as a map

${[
  ['Clients', 'laptop', 'Storefront (web)', 'Mobile app (iOS)', 'Partner back end', 'Command line kit'],
  ['Edge', 'gateway', 'Content delivery', 'Web app firewall', 'Rate limit proxy', 'TLS terminations'],
  ['Gateway', 'gateway', 'Public API gates', 'Session services', 'Token validators', 'Feature flag hub'],
  ['Services', 'service', 'Account services', 'Billing services', 'Catalog services', 'Search front end'],
  ['Workers', 'service', 'Invoice builders', 'Mail dispatchers', 'Picture resizers', 'Webhook delivery'],
  ['Storage', 'database', 'Primary database', 'Read replica set', 'Object store hot', 'Event log stream'],
  ['Insight', 'server', 'Metrics pipeline', 'Trace collectors', 'Log aggregations', 'Alert dispatcher'],
]
  .map(
    ([zone, kind, ...names], z) =>
      `zone z${z}[${zone}]\n${names.map((name, i) => `  a${z}${i}(${kind})[${name}]`).join('\n')}\nend`,
  )
  .join('\n\n')}

step A request comes in
  a00 -> a10: GET /account
  a10 -> a11: inspect
  a11 -> a20: clean

step It is answered
  a20 -> a21: who is it?
  a20 -> a30: GET /account
  a30 -> a50: select

step The bill is made
  a31 -> a40: build invoice
  a40 -> a52: store the PDF
  a41 -> a53: mail queued

step It is all watched
  a30 -> a60: metrics
  a30 -> a61: spans
  a62 -> a63: error rate up`
const platform = parseStory(PLATFORM)

// And a larger map: a hospital's virtual desktops in two data centres, 40 actors in zones three deep, their
// names 8 to 20 characters
const DESKTOPS = `story Virtual desktops, as a map

zone people[Clinicians]
  wards(laptop)[Ward thin clients]
  carts(phone)[Tablets on carts]
  homes(laptop)[Doctors at home]
  callers(user)[Call centre]
end

balancer(gateway)[Global balancer]
vpn(lock)[VPN concentrator]

zone main[Main campus · Pod A]
  zone dmza[DMZ A]
    gwa(gateway)[Gateway A]
    fwa(lock)[Outer firewall A]
  end
  zone serversa[Horizon servers A]
    zone brokersa[Brokers]
      conna(server)[Connection servers]
      enrola(server)[Enrolment server]
    end
    zone buildsa[Images]
      imagea(package)[Golden image]
      patcha(service)[Patch pipeline]
    end
  end
  zone desksa[Desktop cluster A]
    zone poolsa[Pools]
      nursing(service)[Nursing pool]
      doctors(service)[Physician pool]
      calls(service)[Call-centre pool]
    end
    zone statea[State]
      profilesa(database)[Profiles and apps]
      printa(server)[Print servers]
    end
  end
end

zone river[Riverside · Pod B]
  zone dmzb[DMZ B]
    gwb(gateway)[Gateway B]
    fwb(lock)[Outer firewall B]
  end
  zone serversb[Horizon servers B]
    zone brokersb[Brokers B]
      connb(server)[Connection servers B]
      enrolb(server)[Enrolment server B]
    end
    zone buildsb[Images B]
      imageb(package)[Golden image copy]
      patchb(service)[Patch pipeline B]
    end
  end
  zone desksb[Desktop cluster B]
    zone poolsb[Pools B]
      standby(service)[Standby pool]
      surge(service)[Surge pool]
      recovery(service)[Recovery pool]
    end
    zone stateb[State B]
      replica(database)[Profile replica]
      printb(server)[Print servers B]
    end
  end
end

zone clinical[Clinical systems]
  directory(lock)[Staff directory]
  record(document)[Patient record]
  imaging(database)[Imaging archive]
  lab(service)[Lab results]
  pharmacy(service)[Pharmacy orders]
  theatre(service)[Theatre schedule]
end

zone ops[Operations]
  monitor(server)[Monitoring]
  backup(database)[Backup vault]
  tickets(service)[Service desk]
  siem(lock)[Security events]
  licences(document)[Licence server]
  audit(document)[Auditing]
end

step A nurse taps her badge
  wards -> balancer: sign in
  balancer -> fwa: to pod A
  fwa -> gwa: clean

step Pod A knows her
  gwa -> conna: a session, please
  conna <-> directory: who is she?

step Her desktop opens
  conna -> nursing: a desktop
  nursing -> profilesa: her profile
  nursing --> wards: her screen

step She opens a chart
  nursing -> record: open chart
  nursing -> lab: latest results

step Pod B keeps a copy
  profilesa -> replica: every few minutes
  monitor -> siem: all quiet`
const desktops = parseStory(DESKTOPS)

test('layout: actors read as a page does, three cards to a line, each line as short as that many lines can be', () => {
  // a card is three times as wide as tall: three to a line, in as few lines as that makes, each as short as it can be
  const lines = (n: number) => {
    const rows = Object.values(cells(story(n))).map(([, row]) => row)
    return Array.from({ length: Math.max(...rows) + 1 }, (_, row) => rows.filter((each) => each === row).length)
  }
  expect([1, 2, 3, 4, 5, 6, 8, 9, 12, 15].map(lines)).toEqual([
    [1],
    [2],
    [3],
    [2, 2],
    [3, 2],
    [3, 3],
    [3, 3, 2],
    [3, 3, 3],
    [3, 3, 3, 3],
    [3, 3, 3, 3, 3],
  ])
  // one more is a map for a wide screen, whose lines are as long as bring it nearest to a shape twice as wide as tall
  expect([16, 20, 40].map(lines)).toEqual([
    [4, 4, 4, 4],
    [5, 5, 5, 5],
    [7, 7, 7, 7, 7, 5],
  ])
  // left to right, then on a new line, in the order the actors are declared
  expect(cells(story(5))).toEqual({ a0: [0, 0], a1: [1, 0], a2: [2, 0], a3: [0, 1], a4: [1, 1] })
  // and forty are a map wider than it is tall
  const forty = Object.values(cells(story(40)))
  expect(Math.max(...forty.map(([col]) => col))).toBeGreaterThan(Math.max(...forty.map(([, row]) => row)))
})

test('layout: a zone is a block, a zone in it a block inside it, and every plate holds its own actors only', () => {
  // the hospital, then the balancer beside it; the pod under them, its two zones side by side, and the directory
  // under the pod: beside it the map would be five cards wide and two tall
  expect(cells(nurse)).toEqual({
    w4: [0, 0],
    w6: [1, 0],
    lb: [2, 0],
    conn: [0, 2],
    vm: [2, 2],
    ad: [0, 4],
  })
  const placed = placeFlat(nurse, tools)
  expect(misplaced(nurse, placed)).toBeUndefined()
  // the plate of the pod is around the plates in it, half a cell past each, and apart from the hospital's
  const rects = plates(nurse, placed)
  expect([rects.get('pod'), rects.get('servers'), rects.get('desks')]).toEqual([
    [-1, 1, 3, 3],
    [-0.5, 1.5, 0.5, 2.5],
    [1.5, 1.5, 2.5, 2.5],
  ])
  // and the samples with zones keep them whole
  for (const text of [samples.zones])
    expect(misplaced(parseStory(text), placeFlat(parseStory(text), tools))).toBe(undefined)
})

test('layout: `at` places an actor on its cell, the same in both views, without moving the others off free cells', () => {
  // col to the right, row down: the floor seen from above
  const told = parseStory('story x\na(server)\nb(server) at 5,-2\nc(server)')
  expect(cells(told)).toEqual({ a: [0, 0], b: [5, -2], c: [1, 0] })
  expect(at(5 * CELL, -2 * CELL)[0]).toBeGreaterThan(at(CELL, 0)[0])
  expect(at(0, -2 * CELL)[1]).toBeLessThan(at(0, 0)[1])
  // and a projection comes back to the point it was given
  const [x, y] = at(2.5, -4)
  expect(under(x, y).map((value) => Number(value.toFixed(9)))).toEqual([2.5, -4])
})

test('layout: a new actor avoids a written cell even when only the flat view would use it', () => {
  const shop = parseStory('story Shop\nweb(browser) at 0,0\napi(service) at 2,0\ndb(database)\nweb -> db: INSERT')
  expect(cells(shop)).toEqual({ web: [0, 0], api: [2, 0], db: [1, 0] })
  expect(draw(shop).ways).toHaveLength(1)
  const mixed = parseStory('story x\na[A]\nb[B] at 1,0\nc[C]\nb -> c')
  expect(layout.placeActors(mixed).get('c')).toEqual([0, -CELL])
  expect(cells(mixed)).toEqual({ a: [0, 0], b: [1, 0], c: [2, 0] })
  expect(draw(mixed).ways).toHaveLength(1)
})

test('a dragged actor: it takes the cell it was let go on, every other keeps its own, and the text takes them all', () => {
  // the directory two lines up, on a cell of no zone: every actor is given the cell it stands on in the flat view
  const moved = moveActor(nurse, 'ad', [4, 0], flat(tools).place)!
  expect(Object.fromEntries(moved)).toEqual({ ...cells(nurse), ad: [4, 0] })
  // written into the text, `col` to the right and `row` down, and drawn again where it was let go, in both views
  const text = arrange(NURSE, Object.fromEntries(moved))
  expect(text).toContain('ad(lock)[Active Directory] at 4,0')
  expect(cells(parseStory(text))).toEqual(Object.fromEntries(moved))
  // a cell another actor stands on, and a cell of a zone it is not in, are refused
  expect(moveActor(nurse, 'ad', [2, 0], flat(tools).place)).toBeUndefined()
  expect(moveActor(nurse, 'ad', [1, 2], flat(tools).place)).toBeUndefined()
})

// Floors of every shape: up to 12 actors, zones opened up to three deep and closed once they hold one, each floor made
// from the one before it, with no chance in the test
let seed = 17
const next = (below: number) => {
  seed = (seed * 16807) % 2147483647
  return seed % below
}
const floors = Array.from({ length: 40 }, (_, floor) => {
  const lines = ['story x']
  const open: number[] = [] // how many actors each zone that is open holds
  let zones = 0
  for (let i = 0; i < 4 + (floor % 9); i++) {
    if (open.length < 3 && next(3) === 0) {
      lines.push(`zone z${zones++}`)
      open.push(0)
    }
    lines.push(`a${i}(server)`)
    for (const depth of open.keys()) open[depth]++
    while (open.length && open.at(-1)! > 0 && next(2) === 0) {
      lines.push('end')
      open.pop()
    }
  }
  for (const _ of open) lines.push('end')
  return parseStory(`${lines.join('\n')}\nstep s\n  a0 -> a1: go`)
})

test('layout: on forty floors of every shape, no two actors share a cell and nothing is misplaced', () => {
  expect(floors.filter((each) => each.zones.length).length).toBeGreaterThan(30)
  for (const [i, floor] of floors.entries()) {
    const placed = placeFlat(floor, tools)
    const taken = new Set(Array.from(placed.values(), ([u, v]) => `${Math.round(u / CELL)},${Math.round(v / CELL)}`))
    expect([i, taken.size, misplaced(floor, placed)]).toEqual([i, floor.actors.length, undefined])
    // and the same text gives the same places
    expect([...placeFlat(floor, tools)]).toEqual([...placed])
  }
})

test('routes: on the same forty floors a route passes over no third actor', () => {
  for (const [i, floor] of floors.entries()) {
    const placed = placeFlat(floor, tools)
    let nearest = Number.POSITIVE_INFINITY
    for (const from of placed.keys()) {
      for (const to of placed.keys()) {
        if (from >= to) continue
        const way = route(placed, from, to)
        for (const [id, [u, v]] of placed) {
          if (id === from || id === to) continue
          for (const [j, q] of way.slice(1).entries()) {
            const [p, du, dv] = [way[j], q[0] - way[j][0], q[1] - way[j][1]]
            const t = Math.max(0, Math.min(1, ((u - p[0]) * du + (v - p[1]) * dv) / (du * du + dv * dv || 1)))
            nearest = Math.min(nearest, Math.hypot(u - p[0] - t * du, v - p[1] - t * dv))
          }
        }
      }
    }
    expect([i, nearest >= CELL / 2 - 1e-9]).toEqual([i, true])
  }
})

/**
 * Every label of a flat drawing that has a box, as `story.test.ts` reads them: its class, its text and its box, which is
 * 22 tall, or 36 for a name on two lines, read as the two with a space between; or its own place, its size and how
 * far it moved from there when the drawing was asked for another size. What springs up has no box, and is not read.
 */
const pills = (body: string) =>
  body
    .split('<g class="pill ')
    .slice(1)
    .flatMap((pill) => {
      const [, cls, x, y, ownX, ownY, size, dx, dy, w, h, text, first, second] =
        /^(\w+)[^>]*?(?:transform="translate\(([-\d.]+),([-\d.]+)\)"|style="translate:([-\d.]+)px ([-\d.]+)px;scale:([\d.]+);transform:translate\(([-\d.]+)px,([-\d.]+)px\)")>.*?width="([\d.]+)" height="(\d+)".*?<text(?: y="4"(?: x="[\d.]+")?>(.*?)|><tspan x="0" y="-3">(.*?)<\/tspan><tspan x="0" y="11">(.*?)<\/tspan>)<\/text>/.exec(
          pill,
        ) ?? []
      if (!cls) return []
      const k = Number(size || 1)
      const [cx, cy] = size ? [Number(ownX) + Number(dx) * k, Number(ownY) + Number(dy) * k] : [Number(x), Number(y)]
      const [half, tall] = [(Number(w) * k) / 2, (Number(h) * k) / 2]
      return [
        {
          cls,
          text: text ?? `${first} ${second}`,
          left: cx - half,
          right: cx + half,
          top: cy - tall,
          bottom: cy + tall,
        },
      ]
    })
/** The card of every actor of a flat drawing, in the order of the actors: the box that takes the pointer. */
const cards = (body: string, told: Story) =>
  told.actors.map(({ id }) => {
    const [x, y, w, h] = new RegExp(
      `data-actor="${id}"><rect class="tile" pointer-events="all" x="([-\\d.]+)" y="([-\\d.]+)" width="(\\d+)" height="(\\d+)" rx="8"/>`,
    )
      .exec(body)!
      .slice(1)
      .map(Number)
    return { id, left: x, right: x + w, top: y, bottom: y + h }
  })
/**
 * Every picture of a flat drawing, by its actor: the shape of its kind where the drawing put it and as large, from
 * its top to its lowest point, or its icon. Before either, in the same group, is the card, which takes the pointer.
 */
const pictures = (body: string, told: Story) =>
  told.actors.map((actor) => {
    const token = body.slice(body.indexOf(`data-actor="${actor.id}"`))
    const shape = /^[^>]*><rect [^>]*><g transform="translate\(([-\d.]+),([-\d.]+)\) scale\(([\d.]+)\)">/.exec(token)
    if (!shape) {
      const [, x, y, w, h] = /<use [^>]*x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/.exec(token)!
      return { id: actor.id, left: +x, right: +x + +w, top: +y, bottom: +y + +h }
    }
    const [x, y, k] = shape.slice(1).map(Number)
    const [left, right, top, bottom] = bounds(kindOf(actor.kind).draw(0, 0)).map((value) => value * k)
    return { id: actor.id, left: x + left, right: x + right, top: y + top, bottom: y + bottom }
  })
type Box = { left: number; right: number; top: number; bottom: number }
const over = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
/**
 * The lines of a drawing, each as the points it goes through: its routes, or with `playing` the heavy lines of the
 * messages its step plays. Read from the drawing itself: the routes of a map are its own, searched with the channels
 * between two rows open, put side by side where they share a line, and ended clear of every tile. A turn is a curve
 * of the path, from a point of one leg to a point of the next, bent towards the corner between them: it is read as
 * those three points, so each line is its straight stretches, and the curve is inside the corner they make.
 */
const wires = (body: string, playing = false) =>
  Array.from(body.matchAll(new RegExp(`<path class="route${playing ? ' now[^"]*' : ''}" d="M([^"]+)"`, 'g')), ([, d]) =>
    d.split(/[LQ ]/).map((point) => point.split(',').map(Number)),
  )

test('the line and label share the colour of the packet, with or without motion', () => {
  const told = parseStory(`story Back and forth
legend no[Receipt] in lilac
a(server) in amber
b(server)
step Send
  a -> b: ask
  b --> a: answer
  a <-> b: both
  if a -> b: yes
  else a -> b: no
  b --> a as no: receipt
  a <-> b as no: copy`)
  const signs = ['goes k-amber', 'returns k-sky', 'both k-sand', 'yes k-amber', 'no k-amber', 'k-lilac', 'k-lilac']
  for (const motion of [true, false]) {
    const { body } = draw(told, { step: 0, motion })
    expect(body.match(/class="route"/g)).toHaveLength(1)
    expect(Array.from(body.matchAll(/class="pill message ([^"]+)"/g), ([, sign]) => sign)).toEqual(signs)
    const paths = Array.from(body.matchAll(/class="route now ([^"]+)" d="[^"]+" (\S+)=/g), ([, tail, attr]) => [
      tail,
      attr,
    ])
    // A picture with no motion has every line whole, with its tip, and one at each end of the two that go both ways.
    // One that plays has no tip where a message lands, which what ran along it stands on: the one line that is whole
    // at the end, the last said on its route, goes both ways and keeps the tip at the end it left
    const tipped = paths.filter(([, attr]) => attr.startsWith('marker-'))
    expect(tipped.map(([tail]) => tail)).toEqual(motion ? ['k-lilac'] : signs)
    expect(tipped.map(([, attr]) => attr === 'marker-start')).toEqual(
      motion ? [true] : signs.map((_, i) => i === 2 || i === 6),
    )
    expect(paths.filter(([, attr]) => attr === 'pathLength').map(([tail]) => tail)).toEqual(
      motion ? signs.filter((sign) => !sign.startsWith('no ')) : [],
    )
  }
})

test('labels: the label of a message keeps off the routes its step plays on, so nothing that runs crosses its words', () => {
  const stories = [
    nurse,
    release,
    platform,
    desktops,
    ...Object.values(samples)
      .filter((text) => text.startsWith('story '))
      .map(parseStory),
  ]
  let checked = 0
  for (const told of stories) {
    told.steps.forEach((step, k) => {
      const { body } = draw(told, { step: k, motion: false })
      const said = pills(body).filter(({ cls }) => cls === 'message')
      // every stretch of every route the step plays on, as the drawing has it
      const playing = wires(body, true)
      expect(playing).toHaveLength(step.messages.length)
      const stretches = playing.flatMap((points) =>
        points.slice(1).map(([x1, y1], i): Box => {
          const [x0, y0] = points[i]
          return { left: Math.min(x0, x1), right: Math.max(x0, x1), top: Math.min(y0, y1), bottom: Math.max(y0, y1) }
        }),
      )
      // every label of the step, the words several messages bring to one actor said once
      expect(said.length).toBe(tools.voiced(step).length)
      for (const label of said) {
        const crossed = stretches.some((stretch) => over(label, stretch))
        expect([told.title, k, label.text, crossed]).toEqual([told.title, k, label.text, false])
        checked++
      }
    })
  }
  expect(checked).toBeGreaterThan(100)
})

test('labels: under Motion the label of a message stays on one side of a route that goes straight down, at every size', () => {
  // the sample it was seen in: the camera zooms through every size, and the label of `svc -> web2` went from the left
  // of its route to the right and back, over the dot that runs there
  const told = parseStory(samples.cluster)
  const { place, most } = draw(told, { step: 1, endless: true, labels: 1, filmed: true })
  const sides = new Set<number>()
  for (let size = 0.5; size <= most; size += 0.005) {
    // the labels of a map are written after the titles of its zones, three here, and each says how far it was taken
    const [, dx] = /transform:translate\((-?[\d.]+)px/.exec(place(size).filter((put) => put.length === 3)[3][0])!
    sides.add(Math.sign(+dx))
  }
  // on its left at every size, beside the line between the two cards: never on its right
  expect([...sides].sort()).toEqual([-1])
  expect(/transform:translate\((-?[\d.]+)px/.exec(place(0.51).filter((put) => put.length === 3)[3][0])![1]).toBe(
    '-72.0',
  )
})

test('labels: a name is in its card, beside its picture, no other label lies over a card, and no label over another', () => {
  const stories = [
    nurse,
    release,
    platform,
    desktops,
    ...Object.values(samples)
      .filter((text) => text.startsWith('story '))
      .map(parseStory),
  ]
  for (const told of stories) {
    told.steps.forEach((_, k) => {
      const { body } = draw(told, { step: k, motion: false })
      const [said, drawn, boxes] = [pills(body), pictures(body, told), cards(body, told)]
      const names = said.filter(({ cls }) => cls === 'name')
      expect([told.title, names.length]).toEqual([told.title, told.actors.length])
      names.forEach((name, i) => {
        // its words, which its box keeps 11 units around: in the card of its actor, past the square of its picture
        const [card, words] = [boxes[i], { ...name, left: name.left + 11, right: name.right - 11 }]
        const inside =
          words.left >= card.left + 56 - 0.5 &&
          words.right <= card.right &&
          words.top >= card.top &&
          words.bottom <= card.bottom
        expect([told.title, name.text, inside, over(words, drawn[i])]).toEqual([told.title, name.text, true, false])
      })
      // a title, the label of a message and a note keep off every card
      for (const label of said.filter(({ cls }) => cls !== 'name')) {
        const under = boxes.filter((card) => over(label, card)).map(({ id }) => id)
        expect([told.title, k, label.text, under]).toEqual([told.title, k, label.text, []])
      }
      for (const [i, a] of said.entries()) {
        for (const b of said.slice(i + 1)) {
          expect([told.title, k, a.text, b.text, over(a, b)]).toEqual([told.title, k, a.text, b.text, false])
        }
      }
    })
  }
})

/** The plate of every zone of a flat drawing, by its zone. */
const borders = (body: string) =>
  new Map(
    Array.from(
      body.matchAll(
        /<rect class="plate[^"]*" data-zone="([^"]+)" x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/g,
      ),
      ([, id, x, y, w, h]): [string, Box] => [id, { left: +x, right: +x + +w, top: +y, bottom: +y + +h }],
    ),
  )

test('a map for a wide screen: at every size a canvas writes it, each name is in its card, and each card on its plate', () => {
  // the two maps are what they are said to be: 28 in 7 zones with names of 16, and 40 in zones three deep
  const deep = (told: Story) => {
    const outer = new Map(told.zones.map((zone) => [zone.id, zone.in]))
    const depth = (zone?: string): number => (zone ? 1 + depth(outer.get(zone)) : 0)
    return Math.max(...told.zones.map((zone) => depth(zone.id)))
  }
  const long = (told: Story) => told.actors.map((actor) => actor.label.length)
  expect([platform.actors.length, platform.zones.length, deep(platform), new Set(long(platform))]).toEqual([
    28,
    7,
    1,
    new Set([16]),
  ])
  expect([desktops.actors.length, deep(desktops), Math.min(...long(desktops)), Math.max(...long(desktops))]).toEqual([
    40, 3, 8, 20,
  ])
  for (const told of [platform, desktops]) {
    const outer = new Map(told.zones.map((zone) => [zone.id, zone.in]))
    const around = (zone?: string): string[] => (zone ? [zone, ...around(outer.get(zone))] : [])
    // a canvas writes the labels of such a map no larger than its names have room for: a fifth more than the drawing
    // has them at most, and hardly more with a line of a name that fills the room of its card
    const { most } = draw(told, { step: 0 })
    expect([told.title, most! >= 1, most! <= 1.2]).toEqual([told.title, true, true])
    // as a picture, then as a canvas from far, at the size of the drawing and at the largest it writes them
    for (const size of [undefined, 0.6, 1, most!]) {
      told.steps.forEach((_, k) => {
        const { body } = draw(told, { step: k, motion: false, ...(size && { labels: size, endless: true }) })
        const [names, drawn, boxes, rects] = [
          pills(body).filter(({ cls }) => cls === 'name'),
          pictures(body, told),
          cards(body, told),
          borders(body),
        ]
        expect(names.length).toBe(told.actors.length)
        names.forEach((name, i) => {
          const said = [told.title, size, k, name.text]
          // its words in its own card, past the square of its picture, half way up the card, and over no picture
          const [card, scale] = [boxes[i], size ?? 1]
          const words = { ...name, left: name.left + 11 * scale, right: name.right - 11 * scale }
          expect([
            ...said,
            words.left >= card.left + 56 - 0.5 && words.right <= card.right + 0.5,
            words.top >= card.top && words.bottom <= card.bottom,
            Math.abs((name.top + name.bottom) / 2 - (card.top + card.bottom) / 2) < 0.5,
          ]).toEqual([...said, true, true, true])
          expect([...said, drawn.filter((picture) => over(words, picture)).map(({ id }) => id)]).toEqual([...said, []])
          // over no other name
          for (const other of names.slice(i + 1))
            expect([...said, other.text, over(name, other)]).toEqual([...said, other.text, false])
          // and its card is on the plate of every zone it is in, all of it, and off every other plate
          for (const [zone, plate] of rects) {
            const inside =
              card.left >= plate.left &&
              card.right <= plate.right &&
              card.top >= plate.top &&
              card.bottom <= plate.bottom
            const mine = around(told.actors[i].zone).includes(zone)
            expect([...said, zone, mine ? inside : !over(card, plate)]).toEqual([...said, zone, true])
          }
        })
      })
    }
  }
})

test('the room of a name: every card is one size, a long name is on two lines, and no canvas writes one larger than its card holds', () => {
  const lone = (told: Story, id: string) => of(told).at(...placeFlat(told, tools).get(id)!)
  const named = (n: number, name: string, zone = '') =>
    parseStory(
      `story x\n${zone}${Array.from({ length: n }, (_, i) => `a${i}(server)[${i ? `S${i}` : name}]`).join('\n')}\n${zone.replace(/zone \w+\[\w+\]\n/g, 'end\n')}`,
    )
  // A line of a name is 14 characters at most. A longer name goes on where a word ends, at a space or after a hyphen,
  // or where the line ends when no word does; what is left is the second line, cut where that one ends
  const { clip } = tools
  expect(
    ['Short', 'Fourteen chars', 'A name of 20 letters', 'Call-centre pool', 'Abcdefghijklmnopqrstu'].map((name) =>
      wrap(name, clip),
    ),
  ).toEqual([
    ['Short'],
    ['Fourteen chars'],
    ['A name of 20', 'letters'],
    ['Call-centre', 'pool'],
    ['Abcdefghijklmn', 'opqrstu'],
  ])
  expect(wrap('The longest name anybody ever gave a service', clip)).toEqual(['The longest', 'name anybody…'])
  // a name two lines hold whole is never cut: where a break at a word would leave more than the second line holds,
  // it goes on where the line ends, and two names that differ at their end are two names on their cards
  expect(['API AuthenticationProd', 'API AuthenticationTest'].map((name) => wrap(name, clip))).toEqual([
    ['API Authentica', 'tionProd'],
    ['API Authentica', 'tionTest'],
  ])
  // written as two lines of one label, 14 apart, in a box as wide as the longer and tall enough for the two
  const long = 'A name of 20 letters'
  const two = draw(named(3, long), { step: 0 }).body
  expect(two).toContain('<text><tspan x="0" y="-3">A name of 20</tspan><tspan x="0" y="11">letters</tspan></text>')
  expect(pills(two).find(({ text }) => text === 'A name of 20 letters')).toMatchObject({
    cls: 'name',
    top: -18,
    bottom: 18,
  })
  // Every card of every map is 172 by 56, whatever its names: the next one is 244 on, and the next line 128 down
  for (const told of [named(15, long), named(15, 'Short'), named(16, long), named(4, 'Short')]) {
    // (two to a line the four, three the fifteen, and four the sixteen, a map for a wide screen)
    const below = { 4: 'a2', 15: 'a3', 16: 'a4' }[told.actors.length]!
    expect([lone(told, 'a1'), lone(told, below)]).toEqual([
      [244, 0],
      [0, 128],
    ])
    const boxes = cards(draw(told, { step: 0 }).body, told)
    expect(new Set(boxes.map((card) => `${card.right - card.left} by ${card.bottom - card.top}`))).toEqual(
      new Set(['172 by 56']),
    )
  }
  // The room of a name is the 104 units between its picture and the edge of its card. A canvas writes the labels as
  // large as the longest line of a name still stands in it: twice as large as the drawing has them at most, where
  // the names are short, 1.4 times where a name is on two lines, which is as tall as its card then, and a fifth
  // larger where a zone is in a zone or the story is a map for a wide screen
  expect(draw(named(15, 'Short')).most).toBe(2)
  expect(draw(named(15, 'Ten chars.')).most).toBeCloseTo(104 / (10 * 7.3), 5)
  expect(draw(named(15, 'Fourteen chars')).most).toBeCloseTo(104 / (14 * 7.3), 5)
  expect(draw(named(15, 'Two lines, short')).most).toBe(1.4)
  expect(draw(named(15, long)).most).toBeCloseTo(104 / (12 * 7.3), 5)
  expect(draw(named(15, 'Short', 'zone z[Z]\n')).most).toBe(2)
  expect(draw(named(15, 'Short', 'zone z[Z]\nzone y[Y]\n')).most).toBe(1.2)
  expect(draw(named(16, 'Short')).most).toBe(1.2)
  expect(draw(named(16, 'Fourteen chars')).most).toBeCloseTo(104 / (14 * 7.3), 5)
  // at that size the words of every name are in its card, past its picture, and over no other name
  for (const told of [named(15, 'Ten chars.'), named(15, long), parseStory(samples.cluster)]) {
    const { most } = draw(told, { step: 0 })
    const { body } = draw(told, { step: 0, motion: false, labels: most, endless: true })
    const [names, boxes] = [pills(body).filter(({ cls }) => cls === 'name'), cards(body, told)]
    expect(names).toHaveLength(told.actors.length)
    names.forEach((name, i) => {
      const said = [told.title, name.text]
      const [left, right] = [name.left + 11 * most!, name.right - 11 * most!]
      expect([
        ...said,
        left >= boxes[i].left + 56 - 0.5 && right <= boxes[i].right - 12 + 0.5,
        name.top >= boxes[i].top && name.bottom <= boxes[i].bottom,
      ]).toEqual([...said, true, true])
      for (const other of names.slice(i + 1))
        expect([...said, other.text, over(name, other)]).toEqual([...said, other.text, false])
    })
  }
  // and the way back from the drawing to the floor is that map's, for an actor dragged on it
  const wide = named(16, long)
  expect(cells(wide).a3).toEqual([3, 0])
  const [u, v] = of(wide).under(...lone(wide, 'a3'))
  expect([u, v].map((value) => Math.round(value / CELL))).toEqual([3, 0])
})

test('an actor takes the pointer on the whole of its card: an icon drawn in lines is not hollow to a press', () => {
  // an icon in lines, a mark on its plate and the shape of a kind: the first thing in each is the card, which takes
  // the pointer on all of it, its name too, with the picture in a square at its left
  const told = parseStory('story x\na(server)[A] icon monitor\nb(postgres)[B]\nc(server)[C]')
  // a sign in the ink, which takes the colour of the text around it, and a mark with a colour of its own
  const icons = new Map(
    Object.entries({ monitor: 'currentColor', postgres: '#336791' }).map(([id, stroke]) => [
      id,
      { id, body: `<path stroke="${stroke}" d="M2 12h20"/>`, left: 0, top: 0, width: 24, height: 24 },
    ]),
  )
  const { body } = draw(told, { step: 0, icons })
  const [drawn, boxes] = [pictures(body, told), cards(body, told)]
  told.actors.forEach(({ id }, i) => {
    const [{ left, right, top, bottom }, card] = [drawn[i], boxes[i]]
    // every card is 172 by 56, and the picture is inside it, in the middle of the 56 at its left, across and down
    expect([id, card.right - card.left, card.bottom - card.top]).toEqual([id, 172, 56])
    expect([id, card.left <= left, card.left + 56 >= right, card.top <= top, card.bottom >= bottom]).toEqual([
      id,
      true,
      true,
      true,
      true,
    ])
    expect([
      id,
      Math.abs(card.left + 28 - (left + right) / 2) < 0.5,
      Math.abs(card.top + 28 - (top + bottom) / 2) < 0.5,
    ]).toEqual([id, true, true])
  })
  // and it is what a story with no icon is drawn with too: the same card for every actor of a map
  expect(draw(story(3), { step: 0 }).body.split('pointer-events="all"')).toHaveLength(4)
})

test('a map says which line is the route of which two ends, as the floor does, and its lines are its own', () => {
  // the routes of the nurse who changes wards, in the order the story first uses them: every one is a line of the
  // map from its first frame, where nobody and no route waits for its step to come
  const { ways, body } = draw(nurse, { step: 0 })
  const floor = drawStory(nurse, { step: 0 }).ways
  expect(ways.map(({ ends }) => ends)).toEqual(floor.map(({ ends }) => ends))
  expect(ways.length).toBeGreaterThan(3)
  ways.forEach(({ d }, i) => {
    expect([i, body.split(`<path class="route" d="${d}"`).length, d === floor[i].d]).toEqual([i, 2, false])
  })
})

test('Motion on a map: the shot of a round holds whoever sends and whoever gets its messages, and a turn loses nobody', () => {
  const inside = ([x, y, width, height]: number[], box: Box) =>
    box.left >= x && box.right <= x + width && box.top >= y && box.bottom <= y + height
  // two maps for a wide screen, of 28 and of 40 actors, and one of ten in three zones: at every step
  for (const told of [platform, desktops, parseStory(samples.cluster)]) {
    told.steps.forEach((step, k) => {
      if (!step.messages.length) return
      const { play } = draw(told, { step: k, filmed: true })
      const { body } = draw(told, { step: k, motion: false })
      const [names, drawn] = [pills(body).filter(({ cls }) => cls === 'name'), pictures(body, told)]
      // an actor as a camera holds it: its picture and its name beside it
      const held = (id: string) => {
        const i = told.actors.findIndex((actor) => actor.id === id)
        return i < 0 ? [] : [drawn[i], names[i]]
      }
      // who plays in each round: a message written with `and` or `else` plays in the round of the one before it
      const rounds: string[][] = []
      for (const m of step.messages) {
        if (m.with) rounds[rounds.length - 1].push(m.from, m.to)
        else rounds.push([m.from, m.to])
      }
      expect([told.title, k, play.hops.length, play.holds.length, play.who]).toEqual([
        told.title,
        k,
        rounds.length,
        rounds.length,
        rounds,
      ])
      const { wait, hop } = play
      rounds.forEach((ends, r) => {
        const said = [told.title, k, r]
        // From before the first message leaves, and once the camera has turned to the round until it turns to the
        // next one, the shot does not move, and both ends of every message of the round are in it, names and all
        const start = wait + r * hop
        const still = shot(play, start + hop * 0.3)
        for (const t of [...(r ? [] : [0, wait / 2, start + hop * 0.05]), start + hop * 0.5, start + hop * 0.7]) {
          expect([...said, t, shot(play, t)]).toEqual([...said, t, still])
        }
        for (const box of ends.flatMap(held)) expect([...said, box, inside(still, box)]).toEqual([...said, box, true])
        // What runs along a route is in the shot at every tenth of its seconds, the turns included, where the stage
        // shows the round whole, and where it is as wide as a window or as a phone. There the camera goes with a
        // message whose ends are further apart than it shows: it is in the shot up to the middle of its way, then the
        // camera goes ahead of it, and from two thirds of its seconds who gets it is in the shot, its picture and its
        // name, and so is the message at nine tenths
        for (const room of [undefined, [1008, 728], [390, 480]]) {
          const followed =
            room && play.hops[r].length === 1 && [0, 1].some((axis) => play.holds[r][axis + 2] > room[axis])
          for (let tenth = 0; tenth <= 10; tenth++) {
            const seen = shot(play, start + (hop * tenth) / 10 - (tenth === 10 ? 1e-6 : 0), room)
            if (followed && tenth > 5 && tenth < 9) continue
            for (const way of play.hops[r]) {
              const [x, y] = along(way, eased(tenth / 10))
              expect([...said, room, tenth, inside(seen, { left: x, right: x, top: y, bottom: y })]).toEqual([
                ...said,
                room,
                tenth,
                true,
              ])
            }
          }
          if (!followed) continue
          for (const part of [2 / 3, 0.9]) {
            const seen = shot(play, start + hop * part, room)
            for (const box of held(step.messages.filter((m) => !m.with)[r].to)) {
              expect([...said, room, part, box, inside(seen, box)]).toEqual([...said, room, part, box, true])
            }
          }
        }
        // Through the turn to the next round, a quarter of the way before the message lands and a quarter after the
        // next has left, whoever plays in both stays in the shot, names and all: the one a message lands on and the
        // next one leaves, most often
        const next = rounds[r + 1]
        if (!next) return
        for (const box of ends.filter((id) => next.includes(id)).flatMap(held)) {
          for (const part of [0.75, 0.85, 0.95, 1, 1.05, 1.15, 1.25]) {
            expect([...said, part, inside(shot(play, start + hop * part), box)]).toEqual([...said, part, true])
          }
        }
      })
      // and the step ends on everyone who took part
      const last = shot(play, 99)
      expect(last).toEqual(play.group)
      for (const box of rounds.flat().flatMap(held))
        expect([told.title, k, inside(last, box)]).toEqual([told.title, k, true])
    })
  }
})

test('a map for a wide screen: a row and a column nobody stands on are drawn thin, and the way back is the way there', () => {
  // the platform: zones of two by two, a column of floor between two of them and a row of it between two lines of them
  const { at: on, under: back } = of(platform)
  const spot = (col: number, row: number) => on(col * CELL, row * CELL).map((value) => Number(value.toFixed(6)))
  expect([cells(platform).a01, cells(platform).a10, cells(platform).a30]).toEqual([
    [1, 0],
    [3, 0],
    [0, 3],
  ])
  // a column somebody stands on is 244 wide, a card and the room to the next, and the one between two zones 64: half
  // of one, the thin one and half of the next are from the last actor of a zone to the first of the next
  expect([spot(1, 0), spot(2, 0), spot(3, 0)]).toEqual([
    [244, 0],
    [398, 0],
    [552, 0],
  ])
  // a row is 128 tall, and one nobody stands on 64
  expect([spot(0, 1), spot(0, 2), spot(0, 3)]).toEqual([
    [0, 128],
    [0, 224],
    [0, 320],
  ])
  // past the first and the last cell somebody stands on every cell is thin, so the floor around the map is too
  expect([spot(-1, -1), spot(-2, -2), spot(8, 8)]).toEqual([
    [-154, -96],
    [-218, -160],
    [1502, 864],
  ])
  // every point of the floor comes back from the drawing: on a cell, between two, and past them all
  for (let col = -3; col <= 10; col += 0.25) {
    for (let row = -3; row <= 10; row += 0.25) {
      const [u, v] = back(...on(col * CELL, row * CELL)).map((value) => Number((value / CELL).toFixed(9)))
      expect([col, row, u, v]).toEqual([col, row, col, row])
    }
  }
  // so each map is smaller than its cells drawn whole made it, where 7 of the 17 rows of the 40 from the first actor
  // to the last hold nobody
  const frame = (told: Story) => draw(told, { step: 0, motion: false }).viewBox.split(' ').slice(2).map(Number)
  expect([frame(platform), frame(desktops)]).toEqual([
    [1745, 1001],
    [3340, 1907],
  ])
  // and the plate of a zone in a zone still has room for its title over the one in it: 32 from one top edge to the next
  const rects = borders(draw(desktops, { step: 0, motion: false }).body)
  const top = (zone: string) => rects.get(zone)!.top
  expect([top('serversa') - top('main'), top('brokersa') - top('serversa')]).toEqual([32, 32])
  // a story of a few actors draws its empty rows thin too: the six of the ward are two zones a row apart
  expect(cells(nurse).conn).toEqual([0, 2])
  expect(of(nurse).at(0, 2 * CELL)[1]).toBeLessThan(2 * 128)
})

test('the floor of a map is dotted paper, with no line of its own, and every route runs along a line of its cells', () => {
  for (const told of [platform, desktops, nurse]) {
    const { at: on } = of(told)
    // as a picture, whose paper ends with its frame, and as a canvas, whose paper goes on far past it
    for (const view of [
      { step: 0, motion: false },
      { step: 0, endless: true, labels: 1 },
    ]) {
      const { body, viewBox, ways } = draw(told, view)
      // one tile of dots, repeated over one rectangle, and no line of a grid: a line among the routes would read as one
      expect(body.split('<pattern id="tritone-flat-dots"')).toHaveLength(2)
      expect(body).not.toContain('class="grid"')
      const [x, y, w, h] =
        /<rect class="floor" x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)" fill="url\(#tritone-flat-dots\)"/
          .exec(body)!
          .slice(1)
          .map(Number)
      const frame = viewBox.split(' ').map(Number)
      const past = view.endless ? 20000 : 0
      expect([Math.abs(x - frame[0] + past) < 1, Math.abs(y - frame[1] + past) < 1]).toEqual([true, true])
      expect([Math.abs(w - frame[2] - past * 2) < 2, Math.abs(h - frame[3] - past * 2) < 2]).toEqual([true, true])
      // Every route is drawn, and each straight stretch of it runs along a line of the cells, through their middles or
      // halfway between two, or beside one where it shares that line: never further than the two routes a side holds
      const drawn = wires(body)
      expect(drawn).toHaveLength(ways.length)
      const lines = [0, 1].map((side) =>
        Array.from(
          { length: 90 },
          (_, i) => on(side ? 0 : ((i - 10) / 2) * CELL, side ? ((i - 10) / 2) * CELL : 0)[side],
        ),
      )
      let [along, beside] = [0, 0]
      for (const points of drawn) {
        points.slice(1).forEach((p, i) => {
          for (const side of [0, 1]) {
            // a stretch, and no part of a rounded turn
            if (p[side] !== points[i][side] || Math.abs(p[1 - side] - points[i][1 - side]) < 24) continue
            const far = Math.min(...lines[side].map((line) => Math.abs(line - p[side])))
            if (far < 0.06) along++
            else {
              expect([told.title, side, far <= 24 + 1e-6]).toEqual([told.title, side, true])
              beside++
            }
          }
        })
      }
      expect([along > 0, beside > 0]).toEqual([true, true])
    }
  }
})

test('a row nobody stands on is as tall as the routes along it ask, and a line beside cards holds its routes in its room', () => {
  // Two zones a row of floor apart, six actors each, and every actor of one sends to the one across the other: with
  // `links` of them, the routes of the first `links` actors, which all run along the row between the two plates
  const crossed = (links: number) =>
    parseStory(
      [
        'story x',
        ...[0, 2].flatMap((row, zone) => [
          `zone z${zone}[Z${zone}]`,
          ...Array.from({ length: 6 }, (_, i) => `  ${'ab'[zone]}${i}(server) at ${i},${row}`),
          'end',
        ]),
        'step Across',
        ...Array.from({ length: links }, (_, i) => `  a${i} -> b${5 - i}`),
      ].join('\n'),
    )
  /** The long stretches of the routes of a drawing that run across it, each as where it is down the drawing. */
  const across = (body: string) => [
    ...new Set(
      wires(body).flatMap((points) =>
        points.slice(1).flatMap(([x, y], i) => (y === points[i][1] && Math.abs(x - points[i][0]) > 24 ? [y] : [])),
      ),
    ),
  ]
  // three routes fit the row as thin as any: 64, from the plate of one zone to the plate of the other
  const few = crossed(3)
  expect(of(few).at(0, 2 * CELL)).toEqual([0, 64 + 64 + 64])
  // Six ask for more: they stand 12 apart, and the first and the last 12 clear of the two plates, so the row is 84.
  // The cards of the zone under it are that much lower, and the way of the drawing says so both ways
  const told = crossed(6)
  const { body } = draw(told, { step: 0, motion: false })
  expect(of(told).at(0, 2 * CELL)).toEqual([0, 64 + 84 + 64])
  const [u, v] = of(told).under(0, 64 + 84 + 64)
  expect([u, v].map((value) => Number((value / CELL).toFixed(6)))).toEqual([0, 2])
  const [boxes, rects] = [cards(body, told), borders(body)]
  expect(boxes.find(({ id }) => id === 'b0')).toMatchObject({ top: 64 + 84 + 64 - 28 })
  const lines = across(body).sort((a, b) => a - b)
  expect(lines).toHaveLength(6)
  expect(lines.slice(1).map((y, i) => Number((y - lines[i]).toFixed(3)))).toEqual([12, 12, 12, 12, 12])
  expect(
    [lines[0] - rects.get('z0')!.bottom, rects.get('z1')!.top - lines[5]].map((gap) => Number(gap.toFixed(3))),
  ).toEqual([12, 12])
  // Two lines of eight cards with no such row between them, and sixteen links from one to the other: six routes run
  // along the one line between the cards, which has the room of two on each side. They stand closer than 12 there,
  // all within 24 of it, and none runs under a card
  const tight = parseStory(
    [
      'story x',
      ...[0, 1].flatMap((row) => Array.from({ length: 8 }, (_, i) => `${'ab'[row]}${i}(server) at ${i},${row}`)),
      'step Across',
      ...[3, 5].flatMap((shift) => Array.from({ length: 8 }, (_, i) => `  a${i} -> b${(i + shift) % 8}`)),
    ].join('\n'),
  )
  const close = draw(tight, { step: 0, motion: false }).body
  expect(of(tight).at(0, CELL)).toEqual([0, 128])
  const packed = across(close)
    .filter((y) => y > 28 && y < 100)
    .sort((a, b) => a - b)
  expect([packed.length, packed[0], packed.at(-1)]).toEqual([6, 64 - 24, 64 + 24])
  expect(packed[1] - packed[0]).toBeLessThan(12)
  const stretches = wires(close).flatMap((points) =>
    points.slice(1).map(([x1, y1], i): Box => {
      const [x0, y0] = points[i]
      return { left: Math.min(x0, x1), right: Math.max(x0, x1), top: Math.min(y0, y1), bottom: Math.max(y0, y1) }
    }),
  )
  for (const card of cards(close, tight))
    expect([card.id, stretches.some((stretch) => over(stretch, card))]).toEqual([card.id, false])
})

test('from far, the title of a zone in no other is the size the screen asks for, as far as its plate holds it', () => {
  // The 40 desktops in a canvas that shows them whole: the drawing has room for labels 1.02 times its own, and the
  // screen asks for four times, which only the title of an outer zone is written at
  const most = draw(desktops, { step: 0 }).most
  const drawn = draw(desktops, { step: 0, motion: false, endless: true, labels: most, large: 4 })
  const [titles, rects] = [pills(drawn.body).filter(({ cls }) => cls === 'zone'), borders(drawn.body)]
  const titled = desktops.zones.filter((zone) => zone.label)
  expect(titles).toHaveLength(titled.length)
  const outer = titled.filter((zone) => !zone.in)
  expect([outer.length > 3, outer.length < titled.length]).toEqual([true, true])
  titled.forEach((zone, i) => {
    const [title, plate] = [titles[i], rects.get(zone.id)!]
    const wide = zone.label.length * 7.3 + 22
    // as large as asked, up to five times, and as its plate has room for it with 10 of its units at each end
    const own = zone.in ? most : Math.min(4, 5, (plate.right - plate.left) / (wide + 20))
    expect([zone.id, Number((title.bottom - title.top).toFixed(1))]).toEqual([zone.id, Number((22 * own).toFixed(1))])
    if (zone.in) return
    // it grows from its left end and upwards: its foot is where the foot of a title of the size of the others is
    expect([zone.id, own > most, Math.abs(title.bottom - plate.top - 11 * most) < 0.2]).toEqual([zone.id, true, true])
    expect([
      zone.id,
      Math.abs(title.left - plate.left - 10 * own) < 0.2,
      title.right <= plate.right - 10 * own + 0.2,
    ]).toEqual([zone.id, true, true])
  })
  // the title of a zone in a zone says so, for a canvas to leave it out from far, and keeps the size of the names
  expect(drawn.body.split('<g class="pill zone inner"')).toHaveLength(titled.length - outer.length + 1)
  // `in` and `out` are the player's, for a label that comes and one that goes: a drawing writes neither
  expect(drawn.body).not.toMatch(/class="[^"]*\b(?:in|out)"/)
  // and the rule of a far stage names the class the drawing writes
  expect(playerCss).toContain('.zone.inner)')
  // a player that zooms is given the same places, and with no size asked for every label is the size of the drawing
  const scales = (styles: string[][]) => new Set(styles.map(([style]) => /scale:([\d.]+)/.exec(style)![1]))
  expect([...scales(drawn.place(most, 4))].sort()).toEqual([most.toFixed(3), '4.000'])
  expect([...scales(drawn.place(most))]).toEqual([most.toFixed(3)])
  // and a picture, which is asked for none, is as it was
  expect(draw(desktops, { step: 0 }).body).not.toContain('scale:')
  // It lies over the end of no route, as no label does: the title of a zone a message goes to, whose route ends on the
  // edge the title stands on, grows as far as that end and no further, whatever its screen asks for. A plate one
  // card wide has room for a title twice as large, which would lie over the middle of its edge, where the arrow ends
  const aimed = parseStory(
    'story Service\na[Auth service A] at 0,0\nzone db[Production] in coral\nb[Data] at 0,2\nend\nc[Monitoring] at 12,0\na -> db: Upload',
  )
  for (const large of [1, 2, 4]) {
    const { body } = draw(aimed, { step: 0, motion: false, endless: true, labels: 1, large })
    const title = pills(body).find(({ cls }) => cls === 'zone')!
    const [x, y] = /<path class="route" d="[^"]*[LQ ]([-\d.]+),([-\d.]+)"/.exec(body)!.slice(1).map(Number)
    const end = { left: x - 10, right: x + 10, top: y - 10, bottom: y + 10 }
    expect([large, title.right - title.left < 120, over(title, end)]).toEqual([large, true, false])
  }
  // Nor over the title of the zone beside it, whichever of the two is written first: a title that grew is in the way
  // of the next one as a title placed like a label is. One that made room for the end of its route was put on the
  // title beside it, which had grown and had taken no place
  const cache = 'zone cache[Session management] in sky\nd[Cache] at -2,2\nend'
  const east = 'zone db[Production database east] in coral\nb[Data] at 0,2\nend'
  for (const zones of [`${cache}\n${east}`, `${east}\n${cache}`]) {
    const beside = parseStory(`story Shop\na[Authorization] at 0,1\n${zones}\na -> db: Upload`)
    for (const labels of [0.75, 1, 1.5]) {
      for (const large of [labels, 2, 4]) {
        const { body } = draw(beside, { step: 0, motion: false, endless: true, labels, large })
        const [one, other] = pills(body).filter(({ cls }) => cls === 'zone')
        const [x, y] = /<path class="route" d="[^"]*[LQ ]([-\d.]+),([-\d.]+)"/.exec(body)!.slice(1).map(Number)
        const end = { left: x - 10, right: x + 10, top: y - 10, bottom: y + 10 }
        expect([labels, large, over(one, other), over(one, end), over(other, end)]).toEqual([
          labels,
          large,
          false,
          false,
          false,
        ])
      }
    }
  }
})

test('labels: of two labels too wide for the room between two cards, one stands over their line and one under it', () => {
  const told = parseStory(
    'story x\na(server)[A]\nb(server)[B]\nstep Ask\n  a -> b: ask for it\n  b --> a: answer in full',
  )
  const { body } = draw(told, { step: 0, motion: false })
  const [said, boxes] = [pills(body).filter(({ cls }) => cls === 'message'), cards(body, told)]
  expect(said.map(({ text }) => text)).toEqual(['ask for it', 'answer in full'])
  expect([said[0].bottom <= boxes[0].top, said[1].top >= boxes[0].bottom]).toEqual([true, true])
  // a short one stands between the cards, right over its line
  const short = parseStory('story x\na(server)[A]\nb(server)[B]\nstep Ask\n  a -> b: ask')
  const [word] = pills(draw(short, { step: 0, motion: false }).body).filter(({ cls }) => cls === 'message')
  const [left, right] = cards(draw(short, { step: 0, motion: false }).body, short)
  expect([word.left >= left.right, word.right <= right.left, word.bottom <= 0]).toEqual([true, true, true])
})

test('a dense map: links to one actor share the line into it, go around the zones of others, and keep off every name', () => {
  // The 40 desktops with what a real system adds on top: what watches, backs up and audits talks to nearly everything
  const from = (list: string, to: string) =>
    list
      .split(' ')
      .map((id) => `  ${id} -> ${to}`)
      .join('\n')
  const mesh = parseStory(`${DESKTOPS}
step Everything is watched
${from('gwa fwa conna enrola imagea patcha nursing doctors calls profilesa printa gwb fwb connb enrolb imageb patchb standby surge recovery replica printb', 'monitor: metrics')}
step Everything is backed up
${from('profilesa replica imagea imageb record imaging directory', 'backup: snapshot')}
step Everything is audited
${from('gwa gwb fwa fwb vpn balancer conna connb directory', 'siem: events')}
${from('conna connb nursing doctors calls standby', 'licences: seat')}
`)
  const watched = mesh.steps.length - 3
  const { body, ways } = draw(mesh, { step: watched, motion: false, links: true })
  const routes = wires(body)
  expect(routes).toHaveLength(ways.length)
  /** The straight stretches of a line, each as the box it is drawn in, which has no width or no height. */
  const boxes = (points: number[][]) =>
    points.slice(1).map(([x1, y1], i): Box => {
      const [x0, y0] = points[i]
      return { left: Math.min(x0, x1), right: Math.max(x0, x1), top: Math.min(y0, y1), bottom: Math.max(y0, y1) }
    })
  const lines = routes.map(boxes)
  // every stretch runs along a line of the floor: a turn is a quarter of a circle between two of them
  expect(lines.flat().every(({ left, right, top, bottom }) => right - left < 1e-6 || bottom - top < 1e-6)).toBe(true)
  // no line is drawn under a name
  const names = pills(body).filter(({ cls }) => cls === 'name')
  expect(names).toHaveLength(mesh.actors.length)
  expect(
    names.filter((name) => lines.some((line) => line.some((stretch) => over(stretch, name)))).map(({ text }) => text),
  ).toEqual([])
  // A route goes around the plate of a zone neither of its ends is in: a line through a zone reads as a link of that
  // zone. None of the 56 crosses one
  const plates = [...borders(body).values()]
  const holds = (plate: Box, [x, y]: number[]) =>
    x >= plate.left && x <= plate.right && y >= plate.top && y <= plate.bottom
  const through = routes.filter((points, i) =>
    plates.some(
      (plate) =>
        !holds(plate, points[0]) && !holds(plate, points.at(-1)!) && lines[i].some((stretch) => over(stretch, plate)),
    ),
  )
  expect([routes.length, through.length]).toEqual([56, 0])
  // The 22 that bring their metrics to monitoring reach it by the middle of a side, where they share the last line in:
  // a reader sees three arrows there, and not 22
  const monitor = pictures(body, mesh).find(({ id }) => id === 'monitor')!
  const middle = [(monitor.left + monitor.right) / 2, (monitor.top + monitor.bottom) / 2]
  const arrive = ways.flatMap(({ ends }, i) => {
    if (!ends.includes('monitor')) return []
    const far = (point: number[]) => Math.hypot(point[0] - middle[0], point[1] - middle[1])
    const [first, last] = [routes[i][0], routes[i].at(-1)!]
    return [far(first) < far(last) ? first : last]
  })
  expect(arrive.length).toBeGreaterThanOrEqual(22)
  expect(new Set(arrive.map(([x, y]) => `${x.toFixed(0)},${y.toFixed(0)}`)).size).toBeLessThanOrEqual(3)
  // and two lines that run side by side, for 20 or more, are 12 apart or more: paper between them at any zoom
  let gap = Number.POSITIVE_INFINITY
  const all = lines.flat()
  for (const [i, a] of all.entries()) {
    for (const b of all.slice(i + 1)) {
      for (const [lo, hi, at] of [
        ['top', 'bottom', 'left'],
        ['left', 'right', 'top'],
      ] as const) {
        const upright =
          at === 'left'
            ? a.right - a.left < 1e-6 && b.right - b.left < 1e-6
            : a.bottom - a.top < 1e-6 && b.bottom - b.top < 1e-6
        const shared = Math.min(a[hi], b[hi]) - Math.max(a[lo], b[lo])
        const apart = Math.abs(a[at] - b[at])
        if (upright && shared > 20 && apart > 0.5) gap = Math.min(gap, apart)
      }
    }
  }
  expect(gap).toBeGreaterThanOrEqual(12 - 1e-6)
  // the words of the 22 are said once, where they arrive, and no label of the step lies on a line it plays on
  const step = draw(mesh, { step: watched, motion: false })
  const said = pills(step.body).filter(({ cls }) => cls === 'message')
  expect(said.map(({ text }) => text)).toEqual(['metrics'])
  const playing = wires(step.body, true).flatMap(boxes)
  expect(playing.some((stretch) => over(stretch, said[0]))).toBe(false)
  expect(
    Math.hypot((said[0].left + said[0].right) / 2 - middle[0], (said[0].top + said[0].bottom) / 2 - middle[1]),
  ).toBeLessThan(160)
})

test('a drag on a map for a wide screen: the actor takes the cell under the pointer, thin or whole', () => {
  // the balancer of the 40 stands in no zone. Column 14 and row 7 hold nobody, and their cell is on no plate
  const [place, before] = [flat(tools).place, of(desktops)]
  expect(cells(desktops).balancer).toEqual([2, 0])
  expect(Object.values(cells(desktops)).some(([col, row]) => col === 14 || row === 7)).toBe(false)
  const cell = (way: ReturnType<typeof of>, x: number, y: number) =>
    way.under(x, y).map((value) => Math.round(value / CELL))
  // the pointer over the middle of that cell, then near its edges: the cell is 64 by 64 there, and it is the cell
  const [x, y] = before.at(14 * CELL, 7 * CELL)
  expect([x, y]).toEqual([3146, 736])
  expect([cell(before, x, y), cell(before, x - 24, y - 24), cell(before, x + 24, y + 24)]).toEqual([
    [14, 7],
    [14, 7],
    [14, 7],
  ])
  // and a little further is the next cell, where on a map of whole cells it would still be this one
  expect([cell(before, x + 40, y), cell(before, x, y + 40), cell(before, x - 40, y - 40)]).toEqual([
    [15, 7],
    [14, 8],
    [13, 6],
  ])
  // let go there, the balancer takes the cell and every other actor keeps its own, as on any map
  const moved = moveActor(desktops, 'balancer', cell(before, x, y) as [number, number], place)!
  expect(Object.fromEntries(moved)).toEqual({ ...cells(desktops), balancer: [14, 7] })
  // Its column and its row are whole now, and the map is drawn again around them. The pointer has not moved, and
  // the cell under it on the new drawing is still the one the balancer took: it does not leave for another
  const after = of(parseStory(arrange(DESKTOPS, Object.fromEntries(moved))))
  expect(cell(after, x, y)).toEqual([14, 7])
  const [nx, ny] = after.at(14 * CELL, 7 * CELL)
  expect([Math.abs(nx - x) <= 244 / 2, Math.abs(ny - y) <= 128 / 2]).toEqual([true, true])

  // An actor that stands alone in its column leaves it thin, and the map past it closes up by that much: a pointer
  // that has not moved would be over another cell. So while an actor is dragged the cells it stood on since it was
  // pressed are kept whole, and the map only opens, where the actor comes
  const text = `story x\n${Array.from({ length: 16 }, (_, i) => `a${i}(server)`).join('\n')}\nx(server) at 8,0\ny(server) at 10,0`
  const lone = parseStory(text)
  expect(Object.values(cells(lone)).filter(([col]) => col === 8)).toHaveLength(1)
  const pressed = of(lone, [[8, 0]])
  const [px, py] = pressed.at(10 * CELL, CELL)
  expect([cell(pressed, px, py), cell(of(lone), px, py)]).toEqual([
    [10, 1],
    [10, 1],
  ])
  const taken = parseStory(arrange(text, Object.fromEntries(moveActor(lone, 'x', [10, 1], place)!)))
  const kept = [
    [8, 0],
    [10, 1],
  ]
  expect(cell(of(taken, kept), px, py)).toEqual([10, 1])
  // the drawing is told the same, and puts the card of the actor where that way does: under the pointer
  const shown = cards(draw(taken, { step: 0, endless: true, labels: 1, kept }).body, taken).find(
    ({ id }) => id === 'x',
  )!
  expect([shown.left < px && px < shown.right, Math.abs((shown.top + shown.bottom) / 2 - py) < 20]).toEqual([
    true,
    true,
  ])
  // let go, its column is thin again and the map is as it is drawn from then on, with another cell at that place
  expect(cell(of(taken), px, py)).toEqual([11, 1])
})

test('labels: what runs along a route passes over the pictures and under every label, so no dot covers a letter of one', () => {
  // every sample and every story of the documentation, drawn as a page shows a step and as a canvas does
  const root = new URL('../../../../', import.meta.url).pathname
  const pages = ['README.md', ...readdirSync(`${root}docs`).map((file) => `docs/${file}`)].filter((file) =>
    file.endsWith('.md'),
  )
  const stories = [
    nurse,
    ...Object.values(samples).filter(isStory).map(parseStory),
    ...pages.flatMap((file) =>
      [...readFileSync(`${root}${file}`, 'utf8').matchAll(/^```tritone(?: flat)?\n([\s\S]*?)^```/gm)]
        .map(([, text]) => text)
        .filter(isStory)
        .map(parseStory),
    ),
  ]
  let drawn = 0
  for (const told of stories) {
    for (const view of told.steps.flatMap((_, k) => [{ step: k }, { step: k, labels: 1.8, endless: true }])) {
      const { body } = draw(told, view)
      const dots = body.lastIndexOf('class="pkt ')
      if (dots < 0) continue
      // the first label that is written, a name, a title, the label of a message or the line of one, comes after the
      // last dot, and the first dot after the last picture
      const [label, picture] = [body.search(/class="(?:lead|pill )/), body.lastIndexOf('class="token')]
      expect([told.title, view, dots < label, picture < body.indexOf('class="pkt ')]).toEqual([
        told.title,
        view,
        true,
        true,
      ])
      drawn++
    }
  }
  expect(drawn).toBeGreaterThan(200)
  // And every route ends clear of the card of its actor, 8 from its edge on whichever side it comes to, with its tip
  // and the dot that lands there: 94 across from its middle or 36 down, and no further along that side than the two
  // routes beside the line into it. An end on the edge of a plate is at no actor
  let ended = 0
  for (const told of stories) {
    const { body, ways, feet } = draw(told, { step: 0, motion: false })
    for (const [i, points] of wires(body).entries()) {
      for (const id of ways[i].ends) {
        const foot = feet.get(id)
        if (!foot) continue
        const clear = [points[0], points.at(-1)!].some(([x, y]) => {
          const [dx, dy] = [Math.abs(x - foot[0]), Math.abs(y - foot[1])]
          return (Math.abs(dx - 94) < 0.06 && dy < 24.06) || (Math.abs(dy - 36) < 0.06 && dx < 24.06)
        })
        expect([told.title, id, clear]).toEqual([told.title, id, true])
        ended++
      }
    }
  }
  expect(ended).toBeGreaterThan(200)
})

test('a step: the whole map is there, who takes part has a tile that stands out, and whoever has not taken part yet is dim', () => {
  // the third step: the connection servers, the desktops and a ward take part; the balancer and the directory took part
  const { body } = draw(nurse, { step: 2 })
  // every actor and every zone from the first frame on, and every route a message of the story uses
  expect(body.match(/data-actor=/g)).toHaveLength(6)
  expect(body.match(/<rect class="plate/g)).toHaveLength(4)
  expect(body.match(/<path class="route"/g)).toHaveLength(7)
  // Every actor is on a card, one size for everyone, 172 by 56, whatever is drawn on it, and over the card of each of
  // the three who take part is one more of the same: a fill and no line, which the rules of the map say
  const tiles = (cls: string) =>
    [
      ...body.matchAll(
        new RegExp(
          `<rect class="${cls}"[^>]* x="[-\\d.]+" y="[-\\d.]+" width="([\\d.]+)" height="([\\d.]+)" rx="8"`,
          'g',
        ),
      ),
    ].map(([, w, h]) => [+w, +h])
  expect(tiles('tile')).toEqual(Array.from({ length: 6 }, () => [172, 56]))
  expect(tiles('ring on')).toEqual(Array.from({ length: 3 }, () => [172, 56]))
  // (each names the drawing of a map, whose root says `flat`, by its class: a rule of a drawing is a rule of its
  // whole page, and one that weighed nothing would lose to the rule of a story on the floor drawn after it)
  expect(body).toContain('.tritone-story-scene.flat .tile{fill:var(--t-ink);fill-opacity:.05}')
  expect(body).toContain('.tritone-story-scene.flat .ring.on{fill:var(--t-ink);fill-opacity:.09;stroke:none}')
  expect(
    body
      .match(/\.tritone-story-scene[^{]*\{/g)!
      .filter((rule) => !rule.startsWith('.tritone-story-scene.flat ') && !rule.includes('.ring')),
  ).toEqual([])
  expect(draw(nurse, { step: 2 }).flat).toBe(true)
  // and nobody carries a count of the steps it took part in: who has taken part is who is lit
  for (const step of [0, 2, 3]) expect(draw(nurse, { step }).body).not.toContain('pill count')
  expect(body).not.toContain('.pill.count')
  // dimmed: the ward that has not taken part, its name, and the two routes no message has used yet
  expect([...body.matchAll(/<g opacity="0.2"><g class="token[^"]*" data-actor="(\w+)"/g)].map(([, id]) => id)).toEqual([
    'w6',
  ])
  expect(body.match(/<g opacity="0.2"><g class="pill name"/g)).toHaveLength(1)
  expect(body.match(/<g opacity="0.2"><path class="route"/g)).toHaveLength(2)
  // in a picture that loops each of them lights up at the second its step starts, and nothing is dim at its end
  const loop = draw(nurse, { loop: true }).body
  expect(loop).not.toContain('<g opacity="0.2">')
  // the four who take part after the first step, their four names, and the six routes they use
  expect(loop.match(/values="0.2;0.2;1;1"/g)).toHaveLength(4 + 4 + 6)
})

test('a step of a flow: who has taken part and the routes used are those of the flow, at WHOLE actors and past it', () => {
  // two flows that share an actor, every actor in one of them: the first passes a message along the first half of the
  // actors, one step each, and the second along the rest, from the last of the first
  const flowing = (count: number) => {
    const ids = Array.from({ length: count }, (_, i) => `a${i}`)
    const half = Math.ceil(count / 2)
    const steps = (from: number, to: number) =>
      ids
        .slice(from + 1, to)
        .map((id, i) => `step ${ids[from + i]} to ${id}\n  ${ids[from + i]} -> ${id}: on`)
        .join('\n')
    return `story x\n${ids.map((id) => `${id}(server)`).join('\n')}\nflow First\n${steps(0, half)}\nflow Second\n${steps(half - 1, count)}`
  }
  const dimmed = (body: string) =>
    Array.from(body.matchAll(/<g opacity="0.2"><g class="token[^"]*" data-actor="(\w+)"/g), ([, id]) => id)
  for (const count of [WHOLE, WHOLE + 1]) {
    const told = parseStory(flowing(count))
    const second = told.flows![1].first
    const shared = `a${second}`
    // A map shows everything at every step, whatever it holds: at the first step of the second flow, everyone and
    // every route. The two who take part in it are lit, the one the two flows share among them, and whoever took part
    // in the first flow only is dimmed again, with the routes it used
    const { body } = draw(told, { step: second })
    expect(body.match(/data-actor=/g)).toHaveLength(count)
    expect(dimmed(body)).toHaveLength(count - 2)
    expect(dimmed(body)).not.toContain(shared)
    expect(body.match(/<g opacity="0.2"><g class="pill name"/g)).toHaveLength(count - 2)
    expect(body.match(/<path class="route"/g)).toHaveLength(count - 1)
    expect(body.match(/<g opacity="0.2"><path class="route"/g)).toHaveLength(count - 2)
    // and at the last step of the first flow, everyone it reached is lit
    expect(dimmed(draw(told, { step: second - 1 }).body)).toHaveLength(count - second - 1)
    // a picture that loops plays every flow as one walk, as the same story with no flow does: nothing is dim at its
    // end, and with every link nothing is dim at all
    const none = parseStory(flowing(count).replace(/\nflow \w+/g, ''))
    expect(draw(told, { loop: true }).body).toBe(draw(none, { loop: true }).body)
    expect(draw(told, { step: second, links: true }).body).not.toContain('opacity="0.2"')
  }
})

test('a story nobody stands in yet is drawn flat as it is on the floor: an empty floor in a frame of its own', () => {
  // the first line a writer types, a zone with nobody in it, a step that only narrates: each has a frame to draw
  for (const text of ['story A first line', 'story A zone\nzone z[Z]\nend', 'story Words\nstep One\n  say Hello.']) {
    for (const view of [{ step: 0 }, { loop: true, paper: true }, { step: 0, labels: 2, endless: true }]) {
      const drawing = draw(parseStory(text), view)
      expect([text, drawing.viewBox]).toEqual([text, `-20 -20 40 ${view.loop ? 84 : 40}`])
      expect([text, /NaN|Infinity|undefined/.test(renderStory(parseStory(text), view, drawing))]).toEqual([text, false])
      expect([text, drawing.play.group.every(Number.isFinite)]).toEqual([text, true])
    }
  }
})

test('a still picture dims nobody, reduced motion moves nothing, and the same text gives the same drawing', () => {
  const still = parseStory('story A still picture\napp(service)[App]\ndb(database)[DB]')
  expect(draw(still).body).not.toContain('opacity="0.2"')
  // for a reader who asked for less motion a step is drawn as it ends: what it marks, and nothing that moves
  const calm = draw(nurse, { step: 2, motion: false }).body
  expect([calm.includes('<animate'), calm.match(/<rect class="ring on"/g)?.length]).toEqual([false, 3])
  const whole = (view: object) => {
    const { viewBox, body, play, place } = draw(nurse, view)
    return JSON.stringify({ viewBox, body, play, places: [place(1), place(1.7)] })
  }
  for (const view of [{ step: 1 }, { loop: true }, { step: 0, labels: 1.6, endless: true, filmed: true }]) {
    expect(whole(view)).toBe(whole(view))
  }
})

test('a map is worked out once: every step drawn over it is the one drawn alone, and no route or name is found again', () => {
  // the large map of the issue that asked for it, 80 actors in 20 zones, 35 steps of five messages, made smaller
  const [zones, per, count] = [8, 4, 12]
  const id = (zone: number, actor: number) => `a${zone % zones}x${actor % per}`
  const large = parseStory(
    [
      'story A large map',
      ...Array.from({ length: zones }, (_, z) => [
        `zone z${z}[Zone ${z + 1}]`,
        ...Array.from({ length: per }, (_, a) => `  ${id(z, a)}(service)[Service ${z + 1}.${a + 1}]`),
        'end',
      ]).flat(),
      ...Array.from({ length: count }, (_, s) => [
        `step Step ${s + 1}`,
        ...Array.from(
          { length: 5 },
          (_, m) => `  ${id(s * 3 + m, m)} -> ${id(s * 7 + m * 5 + 1, m + 1)}: hop ${m + 1}`,
        ),
      ]).flat(),
    ].join('\n'),
  )
  const searched = spyOn(layout, 'route')
  const routes = new Set(large.steps.flatMap((step) => step.messages.map((m) => [m.from, m.to].sort().join())))
  const whole = ({ viewBox, body, play, place, ways, most, feet }: ReturnType<typeof draw>) =>
    JSON.stringify({ viewBox, body, play, places: [place(1), place(1.7)], ways, most, feet: [...feet] })
  for (const links of [false, true]) {
    const asked = { motion: true, endless: true, labels: 1.3, links }
    searched.mockClear()
    const ground = flat(tools).ground(large, { ...asked, step: 0 })
    expect(searched.mock.calls.length).toBe(routes.size)
    for (const [step] of large.steps.entries()) {
      for (const labels of [1.3, 1.6]) {
        const view = { ...asked, step, labels }
        expect([links, step, labels, whole(ground(view))]).toEqual([links, step, labels, whole(draw(large, view))])
      }
    }
    // each drawing alone searched every route again, and none of those drawn over the ground did
    expect(searched.mock.calls.length).toBe(routes.size * (1 + large.steps.length * 2))
  }
  searched.mockRestore()
  // A canvas draws every step at the size it writes its labels, and places them again at another as its reader zooms:
  // the titles are placed once for the frame, once for that size, and once for the size it zooms to. A name is in
  // its card at any size, and is looked for no place
  const placed = new Map<string, number>()
  const counted = {
    ...tools,
    settle: (...args: Parameters<typeof tools.settle>) => {
      placed.set(args[1].cls, (placed.get(args[1].cls) ?? 0) + 1)
      return tools.settle(...args)
    },
  }
  const ground = flat(counted).ground(large, { step: 0, labels: 1.3 })
  for (const [step] of large.steps.entries()) ground({ step, labels: 1.3 })
  ground({ step: 3, labels: 1.3 }).place(1.45)
  for (const [step] of large.steps.entries()) ground({ step, labels: 1.45 })
  expect([placed.get('name'), placed.get('zone')]).toEqual([undefined, 3 * zones])
  // A press on an actor asks for the way of the drawing with the cell it stands on kept whole, which it is already:
  // the routes of the map are not found again, however many actors are pressed. A cell nobody stands on opens the map
  let found = 0
  const pressed = flat({
    ...tools,
    paths: (...args: Parameters<typeof tools.paths>) => {
      found++
      return tools.paths(...args)
    },
  })
  pressed.draw(large, { step: 0 })
  const cells = [...pressed.place(large).values()].map((spot) => spot.map((value) => Math.round(value / CELL)))
  const drawn = found
  for (const cell of cells.slice(0, 5)) {
    expect(pressed.of(large, [cell]).at(cell[0] * CELL, cell[1] * CELL)).toEqual(
      pressed.of(large).at(cell[0] * CELL, cell[1] * CELL),
    )
  }
  expect(found).toBe(drawn)
  const free = [Math.max(...cells.map(([col]) => col)) + 3, Math.max(...cells.map(([, row]) => row)) + 3]
  pressed.of(large, [free])
  expect(found).toBeGreaterThan(drawn)
})

test('the clock: the floor and the flat view play every message of a story at the same seconds', () => {
  for (const text of [samples.zones, samples.leads, samples.story, RELEASE]) {
    const told = parseStory(text)
    for (const view of [{ loop: true }, { step: 1 }, { step: 1, filmed: true }]) {
      const [floor, map] = [drawStory(told, view), draw(told, view)]
      // the moments each packet leaves and lands, the length of the clock, and what a camera is told of a step, with
      // who plays in each of its rounds and who takes part in it, which a player lights
      const seconds = (body: string) =>
        [...body.matchAll(/<animateMotion (dur="[\d.]+s").*?keyTimes="([\d.;]+)"/g)].map(
          ([, dur, times]) => `${dur} ${times}`,
        )
      expect(seconds(map.body)).toEqual(seconds(floor.body))
      expect(seconds(map.body).length).toBeGreaterThan(0)
      expect([map.play.wait, map.play.hop, map.play.end, map.play.hops.length, map.play.who, map.play.cast]).toEqual([
        floor.play.wait,
        floor.play.hop,
        floor.play.end,
        floor.play.hops.length,
        floor.play.who,
        floor.play.cast,
      ])
    }
  }
})

test('a message to a zone: its arrow ends on the border of the rectangle, which has the ring of who takes part', () => {
  const placed = placeFlat(release, tools)
  const rects = plates(release, placed)
  const { body } = draw(release, { step: 1 })
  // The plate of production, and its ring for the step, on its edge: the release and the answer are its step
  const rect =
    /<rect class="plate k-amber" data-zone="prod" (x="[-\d.]+" y="[-\d.]+" width="[\d.]+" height="[\d.]+") rx="12"\/>/.exec(
      body,
    )![1]
  expect(body).toContain(`<rect class="ring" ${rect} rx="12"/>`)
  expect(draw(release, { step: 0 }).body).not.toContain(`<rect class="ring" ${rect}`)
  // The route of the release ends on the border of that rectangle, as the map draws it: the top edge, under CI
  const time = tools.clock(release, { step: 1 })
  const { routes } = tools.paths(time.steps, time.starts, placed, rects)
  const { path, from } = routes.get(tools.pair(release.steps[1].messages[0]))!
  const [x, y] = at(...(from === 'ci' ? path.at(-1)! : path[0]))
  const [left, top, width] = rect.match(/[-\d.]+/g)!.map(Number)
  expect([Math.abs(y - top) < 0.05, x > left && x < left + width]).toEqual([true, true])
  // Its title is written over what runs along the routes, as every label is, and a dot that lands under it passes
  // under it
  const dots = body.lastIndexOf('class="pkt ')
  expect([dots > 0, dots < body.indexOf('<g class="pill zone'), dots < body.indexOf('<g class="pill name')]).toEqual([
    true,
    true,
    true,
  ])
  // and in a canvas the labels go where `place` says, in the order they are written
  const canvas = draw(release, { step: 1, labels: 1.6, endless: true })
  const styles = [...canvas.body.matchAll(/<(?:path class="lead"|g class="pill [^"]+")[^>]* style="([^"]+)"/g)].map(
    ([, style]) => style,
  )
  expect(styles).toEqual(canvas.place(1.6).map(([style]) => style.replace(/"/g, '&quot;')))
})

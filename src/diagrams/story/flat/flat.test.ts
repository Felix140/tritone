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
import { shot } from '../render/camera'
import { UNIT } from '../render/project'
import { along, drawStory, eased, renderStory } from '../render/renderer'
import { tools } from '../render/tools'
import { type Story, WHOLE } from '../types'
import { placeFlat } from './layout'
import { flat } from './render'

const { draw, of } = flat(tools)
// the way of a story a phone holds, which is that of every small story
const { at, under } = of()
const cells = (story: Story) =>
  Object.fromEntries(
    Array.from(placeFlat(story, tools), ([id, [u, v]]) => [id, [Math.round(u / CELL), Math.round(v / CELL)]]),
  )
const story = (n: number) => parseStory(`story x\n${Array.from({ length: n }, (_, i) => `a${i}(server)`).join('\n')}`)

// the story of the issue that asked for the flat view: three zones, one with two in it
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

// Two maps for a wide screen. A platform: 28 actors in 7 zones of four, each name 16 characters, all a cell holds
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

// And the map of issue 60: a hospital's virtual desktops in two data centres, 40 actors in zones three deep, their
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

test('layout: actors read as a page does, in lines about as long, as near the shape of a screen as they come', () => {
  // three in a line, then as many lines as bring the drawing nearest to 16 by 10, each as short as that many can be
  const lines = (n: number) => {
    const rows = Object.values(cells(story(n))).map(([, row]) => row)
    return Array.from({ length: Math.max(...rows) + 1 }, (_, row) => rows.filter((each) => each === row).length)
  }
  expect([1, 2, 3, 4, 5, 6, 8, 9, 12].map(lines)).toEqual([
    [1],
    [2],
    [3],
    [2, 2],
    [3, 2],
    [3, 3],
    [4, 4],
    [3, 3, 3],
    [4, 4, 4],
  ])
  // left to right, then on a new line, in the order the actors are declared
  expect(cells(story(5))).toEqual({ a0: [0, 0], a1: [1, 0], a2: [2, 0], a3: [0, 1], a4: [1, 1] })
  // and forty are a map wider than it is tall
  const forty = Object.values(cells(story(40)))
  expect(Math.max(...forty.map(([col]) => col))).toBeGreaterThan(Math.max(...forty.map(([, row]) => row)))
})

test('layout: a zone is a block, a zone in it a block inside it, and every plate holds its own actors only', () => {
  // the hospital, then the balancer beside it; the pod under them, its two zones side by side, and the directory
  expect(cells(nurse)).toEqual({
    w4: [0, 0],
    w6: [1, 0],
    lb: [2, 0],
    conn: [0, 2],
    vm: [2, 2],
    ad: [4, 2],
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
 * 22 tall, or its own place, its size and how far it moved from there when the drawing was asked for another size.
 * What springs up has no box, and is not read.
 */
const pills = (body: string) =>
  body
    .split('<g class="pill ')
    .slice(1)
    .flatMap((pill) => {
      const [, cls, x, y, ownX, ownY, size, dx, dy, w, text] =
        /^(\w+)[^>]*?(?:transform="translate\(([-\d.]+),([-\d.]+)\)"|style="translate:([-\d.]+)px ([-\d.]+)px;scale:([\d.]+);transform:translate\(([-\d.]+)px,([-\d.]+)px\)")>.*?width="([\d.]+)".*?<text y="4"(?: x="[\d.]+")?>(.*?)<\/text>/.exec(
          pill,
        ) ?? []
      if (!cls) return []
      const k = Number(size || 1)
      const [cx, cy] = size ? [Number(ownX) + Number(dx) * k, Number(ownY) + Number(dy) * k] : [Number(x), Number(y)]
      const half = (Number(w) * k) / 2
      return [{ cls, text, left: cx - half, right: cx + half, top: cy - 11 * k, bottom: cy + 11 * k }]
    })
/**
 * Every picture of a flat drawing, by its actor: the shape of its kind where the drawing put it and as large, down to
 * where a name goes under it, as the floor counts it, or its icon. Before either, in the same group, is the square
 * that takes the pointer for the whole tile.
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
    const [left, right, top] = bounds(kindOf(actor.kind).draw(0, 0)).map((value) => value * k)
    return { id: actor.id, left: x + left, right: x + right, top: y + top, bottom: y + UNIT * 0.98 * k - 3 }
  })
type Box = { left: number; right: number; top: number; bottom: number }
const over = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
/**
 * The lines of a drawing, each as the points it goes through: its routes, or with `playing` the heavy lines of the
 * messages its step plays. Read from the drawing itself: the routes of a map are its own, searched with the channels
 * between two rows open, put side by side where they share a line, and ended clear of every tile.
 */
const wires = (body: string, playing = false) =>
  Array.from(body.matchAll(new RegExp(`<path class="route${playing ? ' now[^"]*' : ''}" d="M([^"]+)"`, 'g')), ([, d]) =>
    d.split('L').map((point) => point.split(',').map(Number)),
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
    expect(paths.filter(([, attr]) => attr.startsWith('marker-')).map(([tail]) => tail)).toEqual(signs)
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
      expect(said.length).toBe(step.messages.filter((m) => m.label).length)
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
  expect([...sides]).toEqual([-1])
})

test('labels: no name, title, label of a message or note lies over a picture, and no label over another', () => {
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
      const [said, drawn] = [pills(body), pictures(body, told)]
      for (const label of said) {
        // the numbers of an actor hang over a corner of its own ring, and over no other picture
        const under = drawn.filter((picture) =>
          over(label, { ...picture, top: picture.top - 6, left: picture.left - 6, right: picture.right + 6 }),
        )
        if (label.cls === 'count')
          expect([told.title, k, label.text, under.length]).toEqual([told.title, k, label.text, 1])
        else expect([told.title, k, label.text, under.map(({ id }) => id)]).toEqual([told.title, k, label.text, []])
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

test('a map for a wide screen: at every size a canvas writes it, each name is under its picture, on its plate', () => {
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
    // a canvas writes the labels of such a map no larger than its names have room for: hardly more than the drawing
    // has them, with names that fill their cells, and never twice
    const { most } = draw(told, { step: 0 })
    expect([told.title, most! >= 1, most! < 1.05]).toEqual([told.title, true, true])
    // as a picture, then as a canvas from far, at the size of the drawing and at the largest it writes them
    for (const size of [undefined, 0.6, 1, most!]) {
      told.steps.forEach((_, k) => {
        const { body } = draw(told, { step: k, motion: false, ...(size && { labels: size, endless: true }) })
        const [names, drawn, rects] = [
          pills(body).filter(({ cls }) => cls === 'name'),
          pictures(body, told),
          borders(body),
        ]
        expect(names.length).toBe(told.actors.length)
        names.forEach((name, i) => {
          const said = [told.title, size, k, name.text]
          // under its own picture, in the middle of it, and over no picture
          const own = drawn[i]
          const middle = (name.left + name.right) / 2
          expect([...said, name.top >= own.bottom, Math.abs(middle - (own.left + own.right) / 2) < 12]).toEqual([
            ...said,
            true,
            true,
          ])
          expect([...said, drawn.filter((picture) => over(name, picture)).map(({ id }) => id)]).toEqual([...said, []])
          // over no other name
          for (const other of names.slice(i + 1))
            expect([...said, other.text, over(name, other)]).toEqual([...said, other.text, false])
          // on the plate of every zone it is in, all of it, and off every other plate
          for (const [zone, plate] of rects) {
            const inside =
              name.left >= plate.left &&
              name.right <= plate.right &&
              name.top >= plate.top &&
              name.bottom <= plate.bottom
            const mine = around(told.actors[i].zone).includes(zone)
            expect([...said, zone, mine ? inside : !over(name, plate)]).toEqual([...said, zone, true])
          }
        })
      })
    }
  }
})

test('the room of a name: no canvas writes a name larger than its cell holds, and a large map has cells as wide as its longest name', () => {
  const lone = (told: Story, id: string) => of(told).at(...placeFlat(told, tools).get(id)!)
  // fifteen actors are what a story drawn for a phone has: its cells are the ones of every small story, whatever its
  // names. A canvas writes its labels as large as the longest name still stands in its cell: twice as large as the
  // drawing has them at most, as the floor's, where the names are short, and no larger at all with one too long for a
  // cell of that width
  const named = (n: number, name: string, zone = false) =>
    parseStory(
      `story x\n${zone ? 'zone z[Z]\n' : ''}${Array.from({ length: n }, (_, i) => `a${i}(server)[${i ? `S${i}` : name}]`).join('\n')}${zone ? '\nend' : ''}`,
    )
  const long = 'A name of 20 letters'
  expect(long.length).toBe(20)
  expect([draw(named(15, long)).most, lone(named(15, long), 'a1')]).toEqual([1, [148, 0]])
  expect(draw(named(15, 'Short')).most).toBe(2)
  expect(draw(named(15, 'Ten chars.')).most).toBeCloseTo(148 / (10 * 7.3 + 22 + 3.5), 5)
  // on a plate a name has less room under it, down to the lower edge of the plate: a fifth larger at most
  expect(draw(named(15, 'Short', true)).most).toBe(1.2)
  expect(draw(named(15, 'A name, 16 long.', true)).most).toBeCloseTo(148 / (16 * 7.3 + 22 + 3.5), 5)
  // at that size every name of a row stands under its own picture and over no other name, in a story of long names
  // that a canvas used to write twice as large
  for (const told of [named(15, 'Ten chars.'), parseStory(samples.cluster)]) {
    const { most } = draw(told, { step: 0 })
    const { body } = draw(told, { step: 0, motion: false, labels: most, endless: true })
    const [names, drawn] = [pills(body).filter(({ cls }) => cls === 'name'), pictures(body, told)]
    expect(names).toHaveLength(told.actors.length)
    names.forEach((name, i) => {
      const said = [told.title, name.text]
      const middle = (name.left + name.right) / 2
      expect([
        ...said,
        name.top >= drawn[i].bottom,
        Math.abs(middle - (drawn[i].left + drawn[i].right) / 2) < 1,
      ]).toEqual([...said, true, true])
      for (const other of names.slice(i + 1))
        expect([...said, other.text, over(name, other)]).toEqual([...said, other.text, false])
    })
  }
  // one more is a map for a wide screen. A name of 16 characters fills a cell of the same width, with room for the
  // next: the labels are hardly larger than the drawing has them. Short names leave room for a fifth more
  expect(lone(named(16, 'A name, 16 long.'), 'a1')).toEqual([148, 0])
  expect(draw(named(16, 'A name, 16 long.')).most).toBeCloseTo(148 / (16 * 7.3 + 22 + 3.5), 5)
  expect(draw(named(16, 'Short')).most).toBe(1.2)
  // a longer name makes every cell of the map wider, by what it needs
  const wide = named(16, long)
  expect(lone(wide, 'a1')).toEqual([177, 0])
  expect(draw(wide).most).toBeCloseTo(177 / (20 * 7.3 + 22 + 3.5), 5)
  // and the way back from the drawing to the floor is that map's, for an actor dragged on it
  expect(cells(wide).a3).toEqual([3, 0])
  const [u, v] = of(wide).under(...lone(wide, 'a3'))
  expect([u, v].map((value) => Math.round(value / CELL))).toEqual([3, 0])
  expect(under(...lone(wide, 'a3')).map((value) => Math.round(value / CELL))).toEqual([4, 0])
})

test('a picture takes the pointer on the whole of its tile: an icon drawn in lines is not hollow to a press', () => {
  // an icon in lines, a mark on its plate and the shape of a kind: the first thing in each is a square that paints
  // nothing and takes the pointer, as large as the ring of the tile, around the middle of the picture
  const told = parseStory('story x\na(server)[A] icon monitor\nb(postgres)[B]\nc(server)[C]')
  // a sign in the ink, which takes the colour of the text around it, and a mark with a colour of its own
  const icons = new Map(
    Object.entries({ monitor: 'currentColor', postgres: '#336791' }).map(([id, stroke]) => [
      id,
      { id, body: `<path stroke="${stroke}" d="M2 12h20"/>`, left: 0, top: 0, width: 24, height: 24 },
    ]),
  )
  const { body } = draw(told, { step: 0, icons })
  const drawn = pictures(body, told)
  told.actors.forEach(({ id }, i) => {
    const hit = new RegExp(
      `data-actor="${id}"><rect fill="none" pointer-events="all" x="([-\\d.]+)" y="([-\\d.]+)" width="54" height="54"/>`,
    ).exec(body)!
    const [x, y] = hit.slice(1).map(Number)
    const { left, right, top, bottom } = drawn[i]
    // the picture is inside it, and in the middle of it across
    expect([id, x <= left, x + 54 >= right, y <= top, y + 54 >= bottom]).toEqual([id, true, true, true, true])
    expect([id, Math.abs(x + 27 - (left + right) / 2) < 0.5]).toEqual([id, true])
  })
  // and it is what a story with no icon is drawn with too: the same square for every actor of a map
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
      // an actor as a camera holds it: its picture and its name under it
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
  // a column somebody stands on is 148 wide and the one between two zones a quarter of that, 37: half of one, the
  // thin one and half of the next are from the last actor of a zone to the first of the next
  expect([spot(1, 0), spot(2, 0), spot(3, 0)]).toEqual([
    [148, 0],
    [240.5, 0],
    [333, 0],
  ])
  // a row is 120 tall, and one nobody stands on 0.45 of that, 54
  expect([spot(0, 1), spot(0, 2), spot(0, 3)]).toEqual([
    [0, 120],
    [0, 207],
    [0, 294],
  ])
  // past the first and the last cell somebody stands on every cell is thin, so the floor around the map is too
  expect([spot(-1, -1), spot(-2, -2), spot(8, 8)]).toEqual([
    [-92.5, -87],
    [-129.5, -141],
    [906.5, 795],
  ])
  // every point of the floor comes back from the drawing: on a cell, between two, and past them all
  for (let col = -3; col <= 10; col += 0.25) {
    for (let row = -3; row <= 10; row += 0.25) {
      const [u, v] = back(...on(col * CELL, row * CELL)).map((value) => Number((value / CELL).toFixed(9)))
      expect([col, row, u, v]).toEqual([col, row, col, row])
    }
  }
  // so each map is smaller than its cells drawn whole made it: 1379 by 1093 the 28, and 3226 by 2091 the 40, where 7
  // of the 15 rows from the first actor to the last hold nobody
  const frame = (told: Story) => draw(told, { step: 0, motion: false }).viewBox.split(' ').slice(2).map(Number)
  expect([frame(platform), frame(desktops)]).toEqual([
    [1107, 928],
    [2961, 1531],
  ])
  // and the plate of a zone in a zone still has room for its title over the one in it: 27 from one top edge to the next
  const rects = borders(draw(desktops, { step: 0, motion: false }).body)
  const top = (zone: string) => rects.get(zone)!.top
  expect([top('serversa') - top('main'), top('brokersa') - top('serversa')]).toEqual([27, 27])
})

/**
 * The lines of the floor of a map for a wide screen as its drawing has them, those that go down the drawing then those
 * that go across it: the ones drawn one by one, where somebody stands, and for each strip of floor past them, whose
 * lines are the dashes of one wide line, where that line starts and how far it is from a dash to the next. `on` says
 * whether a place is on one of them.
 */
const lined = (body: string) => {
  const from = body.indexOf('<g class="floor"')
  const floor = body.slice(from, body.indexOf('</g>', from))
  const paths = (style: string) =>
    Array.from(floor.matchAll(new RegExp(`<path class="grid" style="${style}" d="([^"]*)"`, 'g')))
  // where a line starts says where it is: how far across for one that goes down, how far down for one that goes across
  const starts = (d: string, side: number) =>
    Array.from(d.matchAll(/M([-\d.]+),([-\d.]+)/g), (start) => +start[1 + side])
  const drawn = paths('stroke-width:\\.5').map(([, d], side) => starts(d, side))
  const strips = paths('stroke-width:[\\d.]+;stroke-dasharray:0 ([\\d.]+) \\.5 0').map(([, gap, d], side) =>
    starts(d, side).map((from) => ({ from, step: Number(gap) + 0.5 })),
  )
  const on = (side: number, place: number) =>
    drawn[side].some((line) => Math.abs(line - place) < 0.06) ||
    strips[side].some(
      ({ from, step }) =>
        Math.abs(place - from) > step / 2 &&
        Math.abs((place - from) / step - Math.round((place - from) / step)) < 0.06 / step,
    )
  return { drawn, strips, on }
}

test('the floor of a map for a wide screen: its lines are drawn where its cells are, and every route runs along one', () => {
  for (const told of [platform, desktops]) {
    const { at: on } = of(told)
    const placed = placeFlat(told, tools)
    const held = [0, 1].map((side) => Array.from(placed.values(), (spot) => Math.round(spot[side] / CELL)))
    const time = tools.clock(told, { step: 0, motion: false })
    const { routes } = tools.paths(time.steps, time.starts, placed, plates(told, placed))
    // as a picture, whose floor ends with its frame, and as a canvas, whose floor goes on far past it
    for (const view of [
      { step: 0, motion: false },
      { step: 0, endless: true, labels: 1 },
    ]) {
      const { body, viewBox } = draw(told, view)
      const floor = lined(body)
      const [x, y, w, h] = viewBox.split(' ').map(Number)
      // a line through the middle of each cell and one halfway between two, from the first cell somebody stands on
      // to the last and half a cell past each: all of them, and no other, as far as the floor goes
      ;[0, 1].forEach((side) => {
        const [first, last] = [Math.min(...held[side]) - 0.5, Math.max(...held[side]) + 0.5]
        const [low, high] = view.endless ? [-Infinity, Infinity] : [[x, y][side], [x + w, y + h][side]]
        const lines = Array.from({ length: (last - first) * 2 + 1 }, (_, i) => {
          const t = (first + i / 2) * CELL
          return on(side ? 0 : t, side ? t : 0)[side]
        }).filter((line) => line >= low - 0.5 && line <= high + 0.5)
        expect([told.title, side, floor.drawn[side].length]).toEqual([told.title, side, lines.length])
        for (const [i, line] of lines.entries()) expect(Math.abs(floor.drawn[side][i] - line)).toBeLessThan(0.06)
        // past them a strip of floor on each side, as a canvas has them, which starts at the last line drawn: its
        // lines are those of thin cells, a quarter of a cell across and 0.45 of one down, two to a cell
        if (!view.endless) return
        expect(floor.strips[side].map(({ from }) => from)).toEqual([floor.drawn[side][0], floor.drawn[side].at(-1)!])
        // (the first two columns of both maps hold somebody: from one to the next is a whole cell of that map)
        expect(floor.strips[side][0].step).toBe(side ? 27 : on(CELL, 0)[0] / 8)
        for (const t of [first - 0.5, first - 3, last + 0.5, last + 3]) {
          const far = on(t * CELL, t * CELL)[side]
          expect([told.title, side, t, floor.on(side, far)]).toEqual([told.title, side, t, true])
          expect([told.title, side, t, floor.on(side, far + 5)]).toEqual([told.title, side, t, false])
        }
      })
      // Every route is drawn, and each straight stretch of it runs along a line of the floor, or beside one where it
      // shares that line with another route or with the edge of a plate: never as far from it as the next line is
      const drawn = wires(body)
      expect(drawn).toHaveLength(routes.size)
      let [along, beside] = [0, 0]
      for (const points of drawn) {
        points.slice(1).forEach((p, i) => {
          for (const side of [0, 1]) {
            // a stretch, and no part of a rounded turn; where the lines of the floor are drawn one by one
            if (p[side] !== points[i][side] || Math.abs(p[1 - side] - points[i][1 - side]) < 24) continue
            const lines = floor.drawn[side]
            if (p[side] < lines[0] || p[side] > lines.at(-1)!) continue
            if (floor.on(side, p[side])) along++
            else {
              const far = Math.min(...lines.map((line) => Math.abs(line - p[side])))
              expect([told.title, side, far < (side ? 30 : 37)]).toEqual([told.title, side, true])
              beside++
            }
          }
        })
      }
      expect([along > routes.size / 2, beside > 0]).toEqual([true, true])
    }
  }
})

test('a drag on a map for a wide screen: the actor takes the cell under the pointer, thin or whole', () => {
  // the balancer of the 40 stands in no zone. Column 13 and row 7 hold nobody, and their cell is on no plate
  const [place, before] = [flat(tools).place, of(desktops)]
  expect(cells(desktops).balancer).toEqual([2, 0])
  expect(Object.values(cells(desktops)).some(([col, row]) => col === 13 || row === 7)).toBe(false)
  const cell = (way: ReturnType<typeof of>, x: number, y: number) =>
    way.under(x, y).map((value) => Math.round(value / CELL))
  // the pointer over the middle of that cell, then near its edges: the cell is 37 by 54 there, and it is the cell
  const [x, y] = before.at(13 * CELL, 7 * CELL)
  expect([cell(before, x, y), cell(before, x - 16, y - 24), cell(before, x + 16, y + 24)]).toEqual([
    [13, 7],
    [13, 7],
    [13, 7],
  ])
  // and a little further is the next cell, where on a map of whole cells it would still be this one
  expect([cell(before, x + 24, y), cell(before, x, y + 32), cell(before, x - 24, y - 32)]).toEqual([
    [14, 7],
    [13, 8],
    [12, 6],
  ])
  // let go there, the balancer takes the cell and every other actor keeps its own, as on any map
  const moved = moveActor(desktops, 'balancer', cell(before, x, y) as [number, number], place)!
  expect(Object.fromEntries(moved)).toEqual({ ...cells(desktops), balancer: [13, 7] })
  // Its column and its row are whole now, and the map is drawn again around them. The pointer has not moved, and
  // the cell under it on the new drawing is still the one the balancer took: it does not leave for another
  const after = of(parseStory(arrange(DESKTOPS, Object.fromEntries(moved))))
  expect(cell(after, x, y)).toEqual([13, 7])
  const [nx, ny] = after.at(13 * CELL, 7 * CELL)
  expect([Math.abs(nx - x) <= 148 / 2, Math.abs(ny - y) <= 120 / 2]).toEqual([true, true])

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
  // the drawing is told the same, and puts the actor where that way does: under the pointer
  const shown = pictures(draw(taken, { step: 0, endless: true, labels: 1, kept }).body, taken).find(
    ({ id }) => id === 'x',
  )!
  expect([shown.left < px && px < shown.right, Math.abs((shown.top + shown.bottom) / 2 - py) < 20]).toEqual([
    true,
    true,
  ])
  // let go, its column is thin again and the map is as it is drawn from then on, with another cell at that place
  expect(cell(of(taken), px, py)).toEqual([12, 1])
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
  // And no route ends on a name: one that comes to an actor from straight below stops under its name, with its tip
  // and the dot that lands there, and any other at one distance from the middle of the tile, whatever is drawn in it
  let [under, beside] = [0, 0]
  for (const told of stories) {
    const { body } = draw(told, { step: 0, motion: false })
    const names = pills(body).filter(({ cls }) => cls === 'name')
    const spots = Array.from(placeFlat(told, tools).values(), (spot) => of(told).at(...spot))
    for (const points of wires(body)) {
      for (const [x, y] of [points[0], points.at(-1)!]) {
        // the actor this end is at, if it is at one: an end on the edge of a plate is at none
        const at = spots.findIndex(([ax, ay]) => Math.hypot(x - ax, y - ay) < 62 && (x - ax === 0 || y - ay === 0))
        if (at < 0) continue
        const [ax, ay] = spots[at]
        if (y > ay && Math.abs(x - ax) < 20) {
          expect([told.title, names[at].text, y >= names[at].bottom - 0.5]).toEqual([told.title, names[at].text, true])
          under++
        } else if (x === ax || y === ay) {
          expect([told.title, names[at].text, Math.hypot(x - ax, y - ay)]).toEqual([told.title, names[at].text, 35])
          beside++
        }
      }
    }
  }
  expect([under > 10, beside > 50]).toEqual([true, true])
})

test('a step: the whole map is there, who takes part has a ring, and whoever has not taken part yet is dim', () => {
  // the third step: the connection servers, the desktops and a ward take part; the balancer and the directory took part
  const { body } = draw(nurse, { step: 2 })
  // every actor and every zone from the first frame on, and every route a message of the story uses
  expect(body.match(/data-actor=/g)).toHaveLength(6)
  expect(body.match(/<rect class="plate/g)).toHaveLength(4)
  expect(body.match(/<path class="route"/g)).toHaveLength(7)
  // a ring around each of the three who take part: one square for everyone, 54 units a side, whatever is drawn in it
  const rings = [
    ...body.matchAll(/<rect class="ring" x="[-\d.]+" y="[-\d.]+" width="([\d.]+)" height="([\d.]+)" rx="10"/g),
  ]
  expect(rings.map(([, w, h]) => [+w, +h])).toEqual([
    [54, 54],
    [54, 54],
    [54, 54],
  ])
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
  expect([calm.includes('<animate'), calm.match(/<rect class="ring"/g)?.length]).toEqual([false, 3])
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
  // the names and the titles are placed once for the frame, once for that size, and once for the size it zooms to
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
  expect([placed.get('name'), placed.get('zone')]).toEqual([3 * large.actors.length, 3 * zones])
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

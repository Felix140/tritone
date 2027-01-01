/**
 * The layout of the player, held to what `styles.ts` says of it. A layout only exists in a browser, so these tests
 * open `player.cases.ts` in a headless Chrome and read back where every part of the player ended up: at each
 * width, in a page, as a canvas in a frame of a fixed height and as a chat frames it, with an everyday story, with
 * one where everything is long, the words of its legend too, with one that plays every kind of message, with one
 * whose legend has four entries of its own beside every arrow, with a still picture, with one with icons, with one in
 * zones, with one in zones drawn flat, with a message to a zone, on the floor and flat, and with one of three flows. They
 * check rules (nothing sticks out, the narration is beside the scene from `BESIDE` on) and not pixels, so they say the
 * same on a Mac and on Linux, whose fonts differ. And what the legend says, which of it rests at each step, how many
 * actors a flat story holds on a phone, the row of a story of 35 steps and of one of 100, which have more steps than it
 * has room for, what the player of a story with flows says as a reader goes from one flow to another, and as a page
 * moves it with the commands of its handle, beside a twin moved by its buttons and keys, how far every word a
 * story writes on a patch is from the colour of that patch, in both themes, on the floor and flat, and that a story, a
 * map and a graph in space keep the spacing of their lists and paragraphs in a page whose theme styles its text.
 *
 * The page they measured stays in `node_modules/.cache/tritone/player.html`: open it to look at every case.
 */
import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { TONES } from '../types'
import type { Box, Case, Commanded, Flowing, Mapped, Painted, Row, Themed, Watched, Zoom } from './player.cases'
import { BESIDE, LEVEL, NAMED, REACH } from './styles'

// the height of the frame a canvas is given in `player.cases.ts`, which runs in the browser and cannot be imported here
const FRAME = 680

const here = (path: string) => new URL(path, import.meta.url).pathname
const CACHE = here('../../../../node_modules/.cache/tritone/')
const chrome =
  process.env.CHROME_PATH ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].find(existsSync) ??
  ['google-chrome', 'chromium', 'chromium-browser'].map((name) => Bun.which(name)).find(Boolean)
// a machine with no Chrome skips these; the one that checks every pull request must not
if (!chrome && process.env.CI) throw new Error('player.test.ts: no Chrome to measure the layout in. Set CHROME_PATH')

type Measured = {
  cases: Case[]
  rows: Row[]
  flows: Flowing[]
  commanded: Commanded[]
  phone: [actors: number, words: number, size: number][]
  long: [actors: number, words: number, size: number][]
  map: { from: number[]; to: number[]; alone: boolean; thin: boolean; told: number[] }
  mapped: Mapped[]
  watched: Watched[]
  painted: Painted[]
  themed: Themed[]
}
async function measure(browser: string): Promise<Measured> {
  const built = await Bun.build({ entrypoints: [here('./player.cases.ts')], target: 'browser', format: 'iife' })
  const script = (await built.outputs[0].text()).replace(/<\/script/g, '<\\/script')
  // The page has scroll bars that take room, as the runner's Chrome has, where a Mac's lie over the page: what a case
  // measures against the window is the window less its scroll bars, on every machine
  await Bun.write(
    `${CACHE}player.html`,
    `<!doctype html><meta charset="utf-8"><title>The Tritone player, every layout</title>
<style>body{margin:24px;background:#000;color:#999;font:12px/1.5 ui-monospace,monospace}h2{margin:48px 0 12px;font:inherit}::-webkit-scrollbar{width:15px;height:15px}</style>
<body><script>${script}</script>`,
  )
  const run = Bun.spawn(
    [
      browser,
      '--headless',
      '--disable-gpu',
      '--no-first-run',
      // its own profile: a Chrome that is already open would take the page and print nothing
      `--user-data-dir=${CACHE}chrome`,
      // the runner of a pull request is a container, where the sandbox of Chrome cannot start; the page is ours
      ...(process.env.CI ? ['--no-sandbox'] : []),
      // the light scheme the runner's Chrome has, whatever this machine's is: a case that sets the theme of its stage
      // and takes it away again measures the same change on every machine
      '--blink-settings=preferredColorScheme=1',
      '--dump-dom',
      `file://${CACHE}player.html`,
    ],
    { stdout: 'pipe', stderr: 'ignore' },
  )
  const page = await new Response(run.stdout).text()
  const [cases, rows, flows, commanded, phone, long, map, mapped, watched, painted, themed, took] = [
    'cases',
    'rows',
    'flows',
    'commanded',
    'phone',
    'long',
    'map',
    'mapped',
    'watched',
    'painted',
    'themed',
    'took',
  ].map((id) => new RegExp(` id="${id}">(.*?)<\\/script>`, 's').exec(page)?.[1])
  if (
    !cases ||
    !rows ||
    !flows ||
    !commanded ||
    !phone ||
    !long ||
    !map ||
    !mapped ||
    !watched ||
    !painted ||
    !themed ||
    !took
  )
    throw new Error(`player.test.ts: ${browser} did not give the page back`)
  // Where the time of the page went, which is most of the time of this file: the cases of each story, then each
  // group after them, in seconds. A run of the checks says so which of them are slow on its machine
  const laps: [group: string, ms: number][] = JSON.parse(took)
  const seconds = (ms: number) => (ms / 1000).toFixed(1)
  console.log(
    `player.test.ts: the page took ${seconds(laps.reduce((sum, [, ms]) => sum + ms, 0))} s: ${laps.map(([group, ms]) => `${group} ${seconds(ms)}`).join(', ')}`,
  )
  return {
    cases: JSON.parse(cases),
    rows: JSON.parse(rows),
    flows: JSON.parse(flows),
    commanded: JSON.parse(commanded),
    phone: JSON.parse(phone),
    long: JSON.parse(long),
    map: JSON.parse(map),
    mapped: JSON.parse(mapped),
    watched: JSON.parse(watched),
    painted: JSON.parse(painted),
    themed: JSON.parse(themed),
  }
}

const { cases, rows, flows, commanded, phone, long, map, mapped, watched, painted, themed } = chrome
  ? await measure(chrome)
  : {
      cases: [],
      rows: [],
      flows: [],
      commanded: [],
      phone: [],
      long: [],
      map: { from: [], to: [], alone: false, thin: false, told: [] },
      mapped: [],
      watched: [],
      painted: [],
      themed: [],
    }
const check = test.skipIf(!chrome)
const name = (each: Case) => `${each.story} at ${each.width}px, ${each.mode}`
const right = (box: Box) => box.x + box.w
const bottom = (box: Box) => box.y + box.h
const wide = (each: Case) => each.width >= BESIDE
/** Every case that passes `only`, with its name: a failure then says which one it is. */
const each = (only: (each: Case) => boolean = () => true) => cases.filter(only).map((one) => [name(one), one] as const)

check('every case was measured', () => {
  // 11 stories, including metrics that wrap in plain and reset across flows, mounted 3 ways (in a page, as a canvas in a frame, as a chat frames it), at 10 widths
  expect(cases).toHaveLength(330)
})

check('nothing sticks out of the player, at any width and with any content', () => {
  for (const [label, { spill }] of each()) expect([label, spill]).toEqual([label, []])
})

check('a narrow player is one column, in the order a reader needs', () => {
  for (const [label, { parts }] of each((one) => !wide(one) && one.story !== 'bare')) {
    const column = [parts.ctl, parts.head, parts.chips, parts.legend, parts.stage, parts.nav, parts.side] as Box[]
    for (const [i, part] of column.entries()) {
      // every part starts at the same edge, and under the part before it; Back and Next are in the middle, and
      // the controls of the scene, the first row, end at the other edge
      if (part !== parts.nav && part !== parts.ctl)
        expect([label, i, Math.round(part.x)]).toEqual([label, i, Math.round(parts.head!.x)])
      if (i) expect([label, i, part.y >= bottom(column[i - 1])]).toEqual([label, i, true])
    }
    expect([label, Math.round(right(parts.ctl!))]).toEqual([label, Math.round(right(parts.stage!))])
    // the scene has the whole width, as the legend over it; the narration stops where a line gets
    // too long to read, and the title is never wider than its column
    expect([label, Math.round(parts.stage!.w)]).toEqual([label, Math.round(parts.legend!.w)])
    expect([label, parts.side!.w <= parts.legend!.w, parts.head!.w <= parts.legend!.w + 0.5]).toEqual([
      label,
      true,
      true,
    ])
    // Back and Next are right under the scene they change: on a phone the three are on screen together
    expect([label, parts.nav!.y - bottom(parts.stage!) <= 24]).toEqual([label, true])
  }
})

check('from BESIDE on, each row means one thing: story, scene and words, steps', () => {
  for (const [label, { parts, width, mode }] of each((one) => wide(one) && one.story !== 'bare')) {
    const { head, chips, legend, ctl, stage, nav, side } = parts as Record<string, Box>
    const same = (what: string, a: number, b: number) =>
      expect([label, what, Math.round(a)]).toEqual([label, what, Math.round(b)])
    // The story: its title, and beside it its metrics, which end where the row does. In a page the title has the
    // whole of its place; in a canvas it is as tall as its words, from the top of that place
    if (mode === 'page') same('metrics end with the title', bottom(chips), bottom(head))
    else expect([label, bottom(head) <= bottom(chips) + 0.5]).toEqual([label, true])
    same('metrics over the narration', chips.x, side.x)
    // The controls of the scene are the top right corner of the player, over the metrics. The title is level with
    // them once the column they stand over is as wide as they are, and a row lower until then: they never meet
    same('the controls end where the narration ends', right(ctl), right(side))
    if (width >= LEVEL) same('the controls start with the title', ctl.y, head.y)
    else expect([label, head.y >= bottom(ctl)]).toEqual([label, true])
    expect([label, ctl.x >= right(head) || head.y >= bottom(ctl)]).toEqual([label, true])
    // The scene starts with the narration and has the space beside the legend as well.
    same('narration starts with the scene', side.y, stage.y)
    same('the legend starts under the narration', legend.x, side.x)
    same('the legend is as wide as the narration', legend.w, side.w)
    expect([label, bottom(legend) <= bottom(stage) + 1]).toEqual([label, true])
    expect([label, side.x > right(stage)]).toEqual([label, true])
    // No part lies over another: down the side of the scene, and down the side of the narration. Back and Next,
    // with the steps between them, are under both
    for (const column of [
      [head, stage, nav],
      [ctl, chips, side, legend, nav],
    ]) {
      for (const [i, part] of column.entries()) {
        if (i) expect([label, i, part.y >= bottom(column[i - 1])]).toEqual([label, i, true])
      }
    }
    // the narration keeps a width a line of text reads well at; the scene has the rest, and it is the larger
    expect([label, side.w >= 200 && side.w <= 380]).toEqual([label, true])
    expect([label, stage.w > side.w]).toEqual([label, true])
  }
})

check(
  'a control is a round button, and Back and Next are the two ends of the row of steps, with the links after Next',
  () => {
    for (const [label, { parts, round }] of each((one) => one.story !== 'bare')) {
      const { nav, back, rail, next, links } = parts as Record<string, Box>
      for (const [w, h] of round) expect([label, w, w >= 32]).toEqual([label, h, true])
      // 34 pixels under a pointer that is a mouse or a trackpad, as the Chrome of these tests has: a thumb gets 44
      expect([label, back.w, next.w]).toEqual([label, 34, 34])
      // the control of every link is the last of the row, the size of a control of the scene: a story with no message
      // has none, and Next is the end of its row
      const last = links ?? next
      if (links) expect([label, links.w, links.x >= right(next)]).toEqual([label, 32, true])
      expect([label, Math.round(back.x), Math.round(right(last))]).toEqual([
        label,
        Math.round(nav.x),
        Math.round(right(nav)),
      ])
      expect([label, rail.x >= right(back) && right(rail) <= next.x]).toEqual([label, true])
    }
  },
)

check('one press shows every link at once, on the same step, and the next shows them as the story reaches them', () => {
  const pressed = each((one) => !!one.wired)
  expect(pressed.length).toBeGreaterThan(20)
  let grew = 0
  for (const [label, { wired }] of pressed) {
    const { says, shows } = wired!
    expect([label, says]).toEqual([
      label,
      [
        'Show every link at once false',
        'Show the links as the story reaches them true',
        'Show every link at once false',
      ],
    ])
    const [before, whole, after] = shows
    // nobody leaves and no route goes, each route is a line to read, and the reader is where they were
    expect([label, whole.actors >= before.actors, whole.routes >= before.routes]).toEqual([label, true, true])
    expect([label, whole.ink, whole.step]).toEqual([label, '0.6', before.step])
    // and the second press gives back the scene as it was
    expect([label, after]).toEqual([label, before])
    // a page that sets it does what the presses do, and the value it has already draws nothing
    expect([label, wired!.set]).toEqual([label, [true, true, true]])
    if (whole.actors > before.actors && whole.routes > before.routes) grew++
  }
  // a story whose first step has not reached everyone shows more of it
  expect(grew).toBeGreaterThan(0)
})

check('Back and Next are never further apart than a hand moves at once, in the middle of the player', () => {
  for (const [label, one] of each((one) => one.story !== 'bare')) {
    const { nav, stage, side } = one.parts as Record<string, Box>
    // the room the player has from edge to edge: the scene, and from BESIDE on the narration beside it
    const [left, end] = [stage.x, wide(one) && side ? right(side) : right(stage)]
    // as wide as the scene on a phone, where a thumb reaches both, and no wider than REACH in a wide window
    expect([label, Math.round(nav.w)]).toEqual([label, Math.round(Math.min(end - left, REACH))])
    // and always in the middle of the player, at every width: not under the scene alone
    expect([label, Math.round(nav.x + nav.w / 2)]).toEqual([label, Math.round((left + end) / 2)])
  }
})

check('the line that says the keys is the last thing in the player, under Back and Next and under the words', () => {
  // a page that says the keys itself, as the live editor does, asks for none: `keys: false`
  for (const [label, { parts, hovers }] of each((one) => one.story !== 'bare')) {
    const { keys, nav, side } = parts as Record<string, Box>
    // the keys are for a reader with a keyboard: a browser with no pointer that hovers, a phone, and the Chrome
    // of some machines that run these tests, is shown no line
    expect([label, !!keys]).toEqual([label, hovers])
    if (keys) expect([label, keys.y >= bottom(nav) && keys.y >= bottom(side)]).toEqual([label, true])
  }
})

check('the controls have a row of their own, so a canvas shows every one of them at every width', () => {
  for (const [label, { parts }] of each()) {
    const { ctl, body } = parts as Record<string, Box>
    // one row at every width, a frame narrower than a phone too, and none of them out of the player
    expect([label, ctl.x >= body.x, Math.round(ctl.h)]).toEqual([label, true, 32])
  }
})

/**
 * Whether the two that zoom stand where they go, as `zoomAt` in `player.cases.ts` reads them: at the right edge of the
 * controls over the scene; in a wide player with Back and Next, on their line, and else 8 pixels over the bottom of
 * the scene.
 */
const placed = (one: Case, zoom: Zoom) =>
  Math.abs(zoom.right) <= 1 &&
  (wide(one) && zoom.line !== undefined ? Math.abs(zoom.line) <= 1 : Math.abs(zoom.over - 8) <= 1)

check('the two that zoom stand at the right edge, on the line of Back and Next, for a pointer that hovers only', () => {
  for (const [label, one] of each()) {
    // a finger pinches: a phone, and the Chrome of some machines that run these tests, are shown neither
    const shown = one.mode !== 'page' && one.hovers
    expect([label, one.zooms, one.zoom && placed(one, one.zoom)]).toEqual([label, shown ? 2 : 0, shown || undefined])
  }
})

check('the control of Motion is painted as no other, and says its name where the row has the room', () => {
  for (const [label, { motion, mode, width }] of each()) {
    // only a canvas has a view to move
    if (mode === 'page') expect([label, motion]).toEqual([label, undefined])
    else {
      const { w, h, named, paint, set } = motion!
      // a picture of several colours that turns, and the others are one flat colour
      expect([label, paint]).toEqual([label, ['linear-gradient', 'tts-flow']])
      expect([label, h, named, named ? w > 60 : w === 32]).toEqual([label, 32, width >= NAMED, true])
      // a page that sets it turns it on and off as the control says, and the value it has already draws nothing
      expect([label, set]).toEqual([label, [true, true, true]])
    }
  }
})

check('a handle sets the choices a player offers, and its snapshot says which those are', () => {
  for (const [label, { offers, mode, wired }] of each()) {
    // a canvas offers Motion and the scene alone, and a story every link at once where a message travels
    const canvas = mode !== 'page'
    expect([label, offers]).toEqual([label, [canvas || Boolean(wired), canvas, canvas, Boolean(wired)]])
  }
})

check('one press shows the scene alone, with Back and Next under it, and the next brings the words back', () => {
  for (const [label, one] of each()) {
    const { alone, mode, story, hovers } = one
    if (mode === 'page') expect([label, alone]).toEqual([label, undefined])
    else {
      const { says, words, stage, ctl, nav, fits, same } = alone!
      expect([label, says]).toEqual([
        label,
        ['Show the scene alone false', 'Show the words again true', 'Show the scene alone false'],
      ])
      // the title, the metrics, the legend, the narration and the keys are gone, and the scene has their room
      expect([label, words, nav, fits]).toEqual([label, [], true, true])
      // the controls stay where they were, to the pixel: the one that was pressed is still under the pointer
      expect([label, ctl[1]]).toEqual([label, ctl[0]])
      // and the two that zoom are where they go in the scene alone too
      expect([label, alone!.zoom && placed(one, alone!.zoom)]).toEqual([label, hovers || undefined])
      // never narrower, and never lower either, but beside a narration taller than its frame, which had stretched it
      expect([label, stage[1].w >= stage[0].w - 1]).toEqual([label, true])
      if (story !== 'long') expect([label, stage[1].h >= stage[0].h - 1]).toEqual([label, true])
      expect([label, same]).toEqual([label, true])
      // a page that sets it puts the words away as the press did, the value it has already changes nothing, and
      // Escape brings every part back
      expect([label, alone!.set]).toEqual([label, [true, true, true]])
    }
  }
})

check('a player drawn with no controls shows no button, and its title or its scene stands where they stood', () => {
  // a film only to watch: nothing in it looks pressable, at any width, with its words or as the scene alone, and the
  // first thing in it is right under the padding of the player, with no row left empty over it
  expect(watched.map(({ width, bare, shown, top }) => [width, bare, shown, Math.round(top)])).toEqual(
    [360, 900, 1300].flatMap((width) => [
      [width, false, 0, 0],
      // put away by its page, and back with Escape: none of its controls comes with the words
      [width, 'set', 0, 0],
      [width, 'escaped', 0, 0],
      [width, true, 0, 0],
    ]),
  )
})

check('a step of the row is a bar and nothing else, at every width: no number and no title under it', () => {
  for (const [label, { parts, steps, grouped, story, width }] of each((one) => one.story !== 'bare')) {
    const { nav, back, rail } = parts as Record<string, Box>
    // the title of a step is in the name of its button and beside the scene, and takes no room under the scene
    expect([label, steps]).toEqual([label, { words: '', tall: 34, named: true }])
    // a mark for each step where they all fit: the 12 steps of the long story, under 360 pixels, are in groups of 7.
    // In a story with flows the groups are its flows, at every width: at its first step, a mark for each other flow
    expect([label, grouped]).toEqual([label, story === 'flows' ? 2 : story === 'long' && width < 360 ? 1 : 0])
    // so the row is as low as Back and Next, with its bars in the middle of them
    expect([label, nav.h, rail.h, Math.round(rail.y)]).toEqual([label, 34, 34, Math.round(back.y)])
  }
})

check('nothing moves from step to step: the player is as tall as its longest step', () => {
  for (const [label, { nav, tall, fixed }] of each((one) => one.story !== 'bare')) {
    expect([label, nav.length > 1, new Set(nav.map(Math.round)).size]).toEqual([label, true, 1])
    expect([label, new Set(tall.map(Math.round)).size]).toEqual([label, 1])
    for (const step of fixed) {
      expect([label, step.every(Boolean)]).toEqual([label, true])
      expect([label, step]).toEqual([label, fixed[0]])
    }
  }
})

check('a canvas fills its frame, and its scene is never smaller than its drawing asks', () => {
  for (const [label, one] of each((one) => one.mode === 'canvas')) {
    const { stage, body } = one.parts as Record<string, Box>
    // what does not fit makes the player taller, and its frame scrolls: nothing is squeezed or cut
    expect([label, body.h >= FRAME]).toEqual([label, true])
    if (wide(one) && one.story !== 'long') expect([label, Math.round(body.h)]).toEqual([label, FRAME])
    // beside the narration it only asks for 180px, so it fits a frame of a fixed height; alone, for what its
    // drawing needs at that width, up to 440px and to the width of the player
    const most = wide(one) ? 180 : Math.min(440, one.width)
    expect([label, stage.h >= Math.min(most, Math.max(180, stage.w * one.shape)) - 1]).toEqual([label, true])
  }
})

check('the floor of a canvas reaches every edge of the player, and no patch under the words covers the scene', () => {
  for (const [label, one] of each()) {
    // in a page the floor ends with the drawing, which fades it; a canvas shows more than the drawing
    expect([label, one.floor]).toEqual([label, one.mode !== 'page'])
    expect([label, one.covered]).toEqual([label, []])
  }
})

/**
 * What the legend says of each story: the entries of the story's own, in the order declared, then what an arrow does,
 * in the order of the arrows, `->`, `-->`, `<->`, `if` and `else`, or the words the story gives one. Each cut at 24
 * characters as a name is, and shown as text.
 */
const LEGENDS: Record<Case['story'], string[]> = {
  plain: ['goes', 'comes back', 'both ways'],
  long: ['a request that goes on…', '<b>what comes back</b>…'],
  kinds: ['goes', 'comes back', 'both ways', 'yes', 'no'],
  entries: [
    'The order',
    'The money that goes fro…',
    '<b>The parcel</b> & "bo…',
    'A notice',
    'goes',
    'comes back',
    'both sides',
    'yes',
    'no',
  ],
  bare: [],
  icons: ['goes', 'comes back'],
  flat: ['goes', 'comes back', 'both ways'],
  release: ['goes', 'comes back'],
  'release flat': ['goes', 'comes back'],
  zones: ['goes', 'comes back'],
  flows: ['goes', 'comes back'],
}

check('the legend fills up to two columns from the top and has its own patch on a canvas', () => {
  for (const [label, { items, parts, mode, patch }] of each((one) => one.story !== 'bare')) {
    expect([label, patch]).toEqual([label, mode !== 'page'])
    const columns = new Set(items.map((item) => item.x))
    expect([label, columns.size]).toEqual([label, parts.legend!.w >= 232 ? 2 : 1])
    for (const [i, item] of items.entries()) {
      const before = items[i - 1]
      if (!before || item.x > before.x) expect([label, item.y]).toEqual([label, parts.legend!.y])
      else expect([label, item.x, item.y >= bottom(before)]).toEqual([label, before.x, true])
    }
  }
})

check('the legend is named, and says what each arrow does, or the words the story gives it, as text', () => {
  for (const [label, { story, legend }] of each()) {
    expect([label, legend]).toEqual([label, { name: 'Legend', words: LEGENDS[story] }])
  }
})

/**
 * In the story with entries of its own, what is at rest in the legend at each step: every entry and every arrow that no
 * message of the step runs, and nothing at the last step, which plays none. A story with no entry rests nothing.
 */
const RESTS = (() => {
  const [order, money, parcel, notice, goes, back, both, yes, no] = LEGENDS.entries
  return [
    [money, parcel, notice, goes, back, yes, no],
    [order, parcel, notice, back, both, yes, no],
    [order, money, parcel, notice, goes, back, both],
    [order, money, goes, both, yes, no],
    [],
  ]
})()

check('in a story with entries of its own the legend says what travels at each step, and the rest is at rest', () => {
  for (const [label, { story, rests }] of each()) {
    if (story === 'entries') expect([label, rests]).toEqual([label, RESTS])
    else expect([label, rests.flat()]).toEqual([label, []])
  }
})

check('an entry has the same sign in the legend and along a route, in its colour, in both themes', () => {
  // the order takes the first colour no entry was given: sky, as the money is amber, the parcel sand, the notice lilac
  const tones = [
    ['rgb(168, 197, 240)', 'rgb(244, 213, 141)', 'rgb(226, 226, 222)', 'rgb(205, 194, 240)'],
    ['rgb(79, 115, 171)', 'rgb(168, 135, 63)', 'rgb(69, 69, 63)', 'rgb(111, 98, 171)'],
  ]
  for (const [label, { entries }] of each((one) => one.story === 'entries')) {
    expect([label, entries]).toEqual([
      label,
      tones.map((theme) => theme.map((tone) => ({ legend: tone, route: tone, same: true }))),
    ])
  }
})

check('each message uses one hue and its sign stays legible in either theme', () => {
  const themes = cases.find(({ colours }) => colours)!.colours!
  expect(themes).toHaveLength(2)
  for (const paints of themes) {
    expect(new Set(paints.map(({ sign }) => sign)).size).toBe(9)
    expect(new Set(paints.map(({ stroke }) => stroke)).size).toBe(6)
    for (const paint of paints) {
      const { sign, source, tone, stroke, growing, tip, packet, patch, line, words, mark } = paint
      expect([sign, tone, paint.packetTone, paint.labelTone]).toEqual([sign, source, source, source])
      expect([sign, growing, tip]).toEqual([sign, sign === 'no' ? undefined : stroke, 'context-stroke'])
      if (sign.startsWith('k-')) expect(packet).toBe(patch)
      else {
        expect(packet).toBe(stroke)
        const open = sign === 'returns' || sign === 'no'
        expect(paint.filled).toBe(!open)
        expect(paint.outline).toBe(open ? stroke : 'none')
        expect(patch === paint.paper).toBe(open)
      }
      expect(line).toBeGreaterThanOrEqual(3)
      expect(Math.min(words, mark)).toBeGreaterThanOrEqual(4.5)
    }
  }
})

check(
  'every word a story writes on a patch reads at 4.5:1 or more on it, in both themes, on the floor and flat',
  () => {
    // Each patch was measured in each view and each theme: the label of a message from each colour, going, an `if` and
    // an `else`, a return from the database, which is lilac, a message both ways, which is sand, and one that carries
    // the entry in lilac, each with words marked on it; a note; a name; the title of a zone of each colour and of one
    // of none; a caption; and on the floor the patch of ink the coral zone answers a message with: flat, a zone answers
    // with a ring on its edge
    const tones = (what: string) => TONES.map((tone) => `${what} k-${tone}`)
    const marked = (what: string) => [what, `${what} mark`]
    const patches = [
      ...['message goes', 'message yes', 'message no'].flatMap(tones).flatMap(marked),
      ...['message returns k-lilac', 'message both k-sand', 'message k-lilac', 'note'].flatMap(marked),
      'name',
      ...tones('zone'),
      'zone',
      'caption',
    ]
    for (const view of ['floor', 'flat'])
      for (const theme of ['light', 'dark']) {
        const shown = painted.filter((pair) => pair.view === view && pair.theme === theme).map(({ what }) => what)
        const all = [...patches, ...(view === 'floor' ? ['zone k-coral answers'] : [])].sort()
        expect([view, theme, [...new Set(shown)].sort()]).toEqual([view, theme, all])
      }
    const low = painted.flatMap(({ view, theme, what, ratio }) =>
      ratio < 4.5 ? [`${view}, ${theme}: ${what} at ${ratio.toFixed(2)}:1`] : [],
    )
    expect([...new Set(low)]).toEqual([])
  },
)

check('no reader is shown the name the code gives a kind of message, but where the story or the legend says it', () => {
  // in the words of the player, its labels and its titles: the legend says "comes back" and never "returns", and
  // "request" when the story does
  for (const [label, { leaks }] of each()) expect([label, leaks]).toEqual([label, []])
})

check('no name, no label of a message and no title of a zone lies over a shape, as the browser draws them', () => {
  for (const [label, { hidden }] of each()) expect([label, hidden]).toEqual([label, []])
})

check(
  'no label lies over the end of a route on the edge of a plate, its tip and its dot, on the floor and flat',
  () => {
    // the release, at the step it goes to production, at every width and mounted every way
    const release = each((one) => one.story.startsWith('release'))
    expect(release).toHaveLength(60)
    for (const [label, { edge }] of release) expect([label, edge]).toEqual([label, []])
  },
)

check('the edges of a shape are a pixel wide at any size, and its contour grows with the drawing', () => {
  // the first is a width on the screen, the second one in the units of the drawing: 5, half of it past the shape
  for (const [label, { line }] of each()) {
    expect([label, line]).toEqual([label, [['1px non-scaling-stroke'], ['5px none']]])
  }
})

check('the dark faces of a shape are one colour, with the class on a face or on the group around several', () => {
  // a slot of a server and a groove of a database have the class, the faces of the lid of a laptop are in a group
  for (const [label, { dark }] of each()) expect([label, dark.length]).toEqual([label, 1])
})

check('a label of a canvas is read at 11 to 14 pixels, on a phone, in a chat and in a wide window', () => {
  // In a page a label is a part of the drawing, and as large as the page makes the drawing. In a canvas it is never
  // larger than its drawing has room for, which the drawing says. On the floor that is as large as no more names
  // leave their shapes than at the drawing's own size, twice at most: the five actors of the story in zones stand as
  // wide apart as their plates ask, and in a frame as narrow as a phone their labels are under 11 pixels. A flat map
  // says how large its names still stand in their cards, beside their pictures, where a line of a name has 104 units:
  // the one of the nurse has a zone in a zone, whose two titles are one above the other, so its labels are a fifth
  // larger than the drawing has them at most; the longest name of the release has 9 letters
  const told = Object.fromEntries(each().map(([, { story, most }]) => [story, most]))
  expect(told).toMatchObject({ plain: 2, zones: 2, release: 1.5, flat: 1.2, 'release flat': 104 / (9 * 7.3) })
  for (const [label, { words, drawn, most }] of each((one) => one.mode !== 'page')) {
    if (drawn * most < 11) expect([label, Math.abs(words - drawn * most) < 0.05]).toEqual([label, true])
    else expect([label, words > 10.95 && words < 14.05]).toEqual([label, true])
  }
  // and that is another size than the drawing has: smaller in a wide canvas, larger on a phone
  const sizes = each((one) => one.story === 'plain' && one.mode === 'canvas').map(([, { words }]) => Math.round(words))
  expect([Math.min(...sizes), Math.max(...sizes)]).toEqual([11, 14])
})

check('a canvas leaves the names out only where a label would be under 4 pixels', () => {
  // `FAR` in player.ts: there the stage of a canvas is `far` and leaves its names out, and a page never does. Of these
  // stories, fitted, only the map of the nurse is that small, 260 pixels wide, as a canvas and in a chat: its cards
  // are three to a line, and its labels a fifth larger than the drawing has them at most
  for (const [label, { far, left, words, mode }] of each()) {
    expect([label, far, left > 0]).toEqual([label, mode !== 'page' && words < 4, far])
  }
  expect(each((one) => one.far).map(([label]) => label)).toEqual(['flat at 260px, canvas', 'flat at 260px, chat'])
})

/**
 * How many actors in no zone a flat story holds on a phone, where their names are short: names of up to 7 letters are
 * read at 11 pixels at least in a canvas 380 pixels wide, as "What one story holds" in docs/language.md says. A story
 * is not always narrower for an actor fewer: three stand in one line, and four in two lines of two. One of more
 * actors is a map for a wide screen: `PHONE` in flat/layout.ts is this number. At any count a canvas writes the labels
 * no larger than the longest name has room for in its card, beside its picture, 104 units: for names of 7 letters that
 * is twice as large as the drawing has them, the most any canvas writes, and for names of 14 letters, which fill their
 * line, 104 / (14 × 7.3).
 */
const HOLDS = 15

check(
  'a flat story of up to HOLDS actors with short names is read at 11 pixels on a phone, and no name is written larger than its card holds',
  () => {
    // flat stories of 2 to 40 actors in a canvas 380 pixels wide: the pixels of a label, and how many times as large
    // as the drawing has it
    expect([phone.length, long.length]).toEqual([39, 39])
    const room = (letters: number) => Math.min(2, 104 / (letters * 7.3))
    for (const [actors, words, size] of phone) {
      // names of 7 letters: read at 11 pixels up to HOLDS actors, and a map of more has them a fifth larger than the
      // drawing at most, where the lower edge of a plate would be
      if (actors <= HOLDS) expect([actors, words > 10.95, size <= room(7) + 0.001]).toEqual([actors, true, true])
      else expect([actors, words < 10.95, size.toFixed(3)]).toEqual([actors, true, '1.200'])
    }
    for (const [actors, words, size] of long) {
      // names of 14 letters fill their line: the labels are held to what a card has room for at every count, and are
      // read at 11 pixels only while the drawing is large enough for that, which is a story of a few actors
      const held = size.toFixed(3) === room(14).toFixed(3)
      expect([actors, size <= room(14) + 0.001, held ? words < 11.05 : words > 10.95]).toEqual([actors, true, true])
      if (actors > 6) expect([actors, held, words < 10.95]).toEqual([actors, true, true])
    }
  },
)

check(
  'on a map for a wide screen, an actor dragged onto a thin cell takes the cell under the pointer, and keeps it',
  () => {
    // A pointer took an actor that stood alone in its row to the middle of a cell in a column nobody stood on, a thin
    // one, where the drawing had it. The cell is not the one a map of whole cells has there
    expect([map.from, map.to, map.alone, map.thin]).toEqual([[8, 2], [10, 4], true, true])
    // The holder of the text is told that cell. The pointer moved once more without going anywhere: the row the actor
    // left stays whole until it is let go, so the map did not close under the pointer and the actor did not go on
    expect(map.told).toEqual(map.to)
  },
)

check(
  'a map handed in is a scene and a side: no title, no legend, no steps, every node a button that a press picks',
  () => {
    expect(mapped).toHaveLength(8)
    const hint = 'Select a node to read its notes and links.'
    const cart =
      'Cloud › Services › Shop | Cart | Keeps a basket for a day. | Never charges a card. | ←Web shopbasket | →Cachereads'
    for (const {
      width,
      mode,
      shown,
      stage,
      side,
      spill,
      loops,
      links,
      streams,
      over,
      lines,
      actors,
      said,
      selected,
      commanded,
      moves,
    } of mapped) {
      const label = `a map at ${width}px, ${mode}`
      // the controls, the scene and the side: the map has no title, its legend is empty and it has one step
      expect([label, shown]).toEqual([label, ['tts-ctl', 'tts-stage', 'tts-side']])
      expect([label, spill]).toEqual([label, []])
      // the side is beside the scene from BESIDE on, and under it narrower, as the narration of a story is
      if (width >= BESIDE) expect([label, side.x >= right(stage), side.y <= stage.y]).toEqual([label, true, true])
      else expect([label, side.y >= bottom(stage) - 1]).toEqual([label, true])
      // it plays for ever, with every link
      expect([label, loops, links]).toEqual([label, true, true])
      // and a stream along each of the six, in the colour of the group it leaves, with one more for the way back of
      // the one that goes both ways, which leaves another group. None is in sight until a node is picked, and then
      // those of its two links are
      const tones = ['coral', 'coral', ...Array(5).fill('mint')].map((tone) => `pkt stream k-${tone}`)
      expect([label, streams, over]).toEqual([label, tones, [0, 2]])
      // the line of each of the seven, broken in dashes, and no thin line of a route under them
      expect([label, lines]).toEqual([label, [7, '5px, 7px']])
      // every node a button the keyboard reaches, which says its name and that it is not pressed
      expect([label, [...actors].sort()]).toEqual([
        label,
        ['Bank', 'Cache', 'Cart', 'Customer', 'Orders', 'Orders DB', 'Web shop']
          .map((name) => `button ${name} false 0`)
          .sort(),
      ])
      const first = mode === 'canvas' ? `${hint} Drag a node to move it. Pinch to zoom, then scroll to move.` : hint
      expect([label, said]).toEqual([
        label,
        [
          { side: first, pressed: [], focus: undefined },
          // a press that moves nothing picks Cart: the side says the way to its group, its note and its links
          { side: cart, pressed: ['cart'], focus: undefined },
          // a link of the side picks the node at its other end, and the keyboard goes there
          { side: 'Cloud › Data | Cache | ←Cartreads', pressed: ['cache'], focus: 'cache' },
          // Enter on another picks that one, and Escape lets it go
          {
            side: 'Cloud › Services › Shop | Web shop | ←Customeropens | →Cartbasket | →Orderscheckout',
            pressed: ['web'],
            focus: 'cache',
          },
          { side: first, pressed: [], focus: 'cache' },
          // a second press on the one picked lets it go, and so does a press on the floor
          { side: cart, pressed: ['cart'], focus: 'cache' },
          { side: first, pressed: [], focus: 'cache' },
          { side: cart, pressed: ['cart'], focus: 'cache' },
          { side: first, pressed: [], focus: 'cache' },
        ],
      ])
      // its handle selects, and its snapshot says the node pressed at each of those moments
      expect([label, selected]).toEqual([label, [true, null, 'cart', 'cache', 'web', null, 'cart', null, 'cart', null]])
      // a button of the page selects a node as a press does, the same one again changes nothing, and none lets it go;
      // the button keeps the keyboard
      expect([label, commanded]).toEqual([
        label,
        ['orders · orders · Orders · page', 'orders · orders · Orders · page', `null · none · ${first} · page`],
      ])
      // and none of it moved a node
      expect([label, moves]).toEqual([label, 0])
    }
  },
)

check('in a frame that grows with it, the scene fits the taller of the drawing and the column beside it', () => {
  for (const [label, one] of each((one) => one.mode === 'chat')) {
    const { stage, side, legend } = one.parts
    const asks = Math.min(440, one.width, Math.max(180, stage!.w * one.shape))
    const beside = wide(one) && side ? bottom(legend ?? side) - side.y : 0
    expect([label, Math.round(stage!.h)]).toEqual([label, Math.round(Math.max(asks, beside))])
  }
})

check(
  'a canvas has a button that puts the actors back, and its page a command: off until one is dragged, and the text gets its places back',
  () => {
    for (const [label, { mode, back }] of each()) {
      // in a page nothing is dragged, and there is no such button
      if (mode === 'page') expect([label, back]).toEqual([label, undefined])
      else
        expect([label, back]).toEqual([
          label,
          // The button is out of sight, there after a drag and gone after its press, which leaves the keyboard in
          // the player, and the actors are where they were. A holder of the text mounts the story again after each
          // of two drags: the button is still there, and its press gives the text back to the byte. A text the
          // writer changed after a drag starts from the places it says.
          {
            off: [true, false, true, false, true, true],
            told: true,
            home: true,
            text: [true, true],
            focus: [true, true],
            // The same from a button of the page, through the handle: its snapshot says an actor stands elsewhere
            // once the two drags are let go, and none once its command put them back, which tells of it once and
            // gives the text back to the byte, with the keyboard still on the button. The handle the second mount
            // replaced tells nothing, and neither does the command with every actor home.
            page: { has: true, can: [false, true, false, false], told: [0, 1, 0], same: true, kept: true },
          },
        ])
    }
  },
)

check(
  'an actor dragged onto a zone it is not in stays where it was, and nothing is told, on the floor and flat',
  () => {
    for (const [label, { mode, story, refused }] of each()) {
      const zoned = story === 'zones' || story === 'flat'
      expect([label, refused]).toEqual([label, mode !== 'page' && zoned ? [true, true, true] : undefined])
    }
  },
)

check('with nothing to say, the scene has the whole width', () => {
  for (const [label, { parts, width }] of each((one) => one.story === 'bare')) {
    const { stage } = parts as Record<string, Box>
    expect([label, parts.side, parts.nav, parts.rail, parts.keys]).toEqual([
      label,
      undefined,
      undefined,
      undefined,
      undefined,
    ])
    expect([label, Math.round(right(stage))]).toEqual([label, Math.round(width - stage.x)])
  }
})

check('in a canvas the part of the title is as large as its words: its patch covers no more of the floor', () => {
  for (const [label, { loose, mode, parts, story }] of each((one) => one.story !== 'bare')) {
    if (mode === 'page') continue
    expect([label, Math.abs(loose) < 0.5]).toEqual([label, true])
    // a title of four words is far from the width of its column, where there is one beside the narration
    const { head, stage } = parts as Record<string, Box>
    if (story === 'plain' && stage.w > 500) expect([label, head.w < stage.w / 2]).toEqual([label, true])
  }
})

check('the size of the text says what matters: story, step, narration, labels', () => {
  for (const [label, { type, mode }] of each((one) => one.story !== 'bare')) {
    expect([label, type.step > type.say && type.say > type.label]).toEqual([label, true])
    // in a page the title of the story is the largest; in a canvas it is small, since the room is the scene's
    expect([label, mode === 'page' ? type.title > type.step : type.title === 16]).toEqual([label, true])
    // read at arm's length on a phone too
    expect([label, type.say >= 15]).toEqual([label, true])
  }
})

check('a long list of steps keeps the step on screen in sight', () => {
  for (const [label, { current }] of each()) expect([label, current]).toEqual([label, true])
})

check('a row of more steps than it has room for is in groups, fits at every step and moves at every step', () => {
  // 2 stories, in a page and as a canvas, at 10 widths
  expect(rows).toHaveLength(40)
  const steps = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => `Step ${from + i}: Call ${from + i}`)
  for (const { count, width, mode, out, more, at, least, gap, names } of rows) {
    const label = `${count} steps at ${width}px, ${mode}`
    // every mark is inside the row, and the row holds no more than it shows: it never scrolls
    expect([label, at.length, Math.max(...out), Math.max(...more)]).toEqual([label, count, 0, 0])
    // from step to step the mark of the step on screen moves: in its group, or to the group that opens
    const still = at.flatMap((x, i) => (i && Math.abs(x - at[i - 1]) < 1 ? [i + 1] : []))
    expect([label, still]).toEqual([label, []])
    // a mark is 12 pixels wide at least and 4 from the next; where no group fits that, both shrink alike
    expect([label, (least >= 12 && gap === 4) || (least < 12 && Math.abs(least / gap - 3) < 0.05)]).toEqual([
      label,
      true,
    ])
    // 35 steps are in groups of 7: at the first step the row is the 7 steps of the first group and a mark for each
    // of the other 4, whole in a row of 270 pixels and smaller on a phone. 100 fit at no width: in groups of 13, the
    // size that needs the least room, the row is 20 marks
    const groups =
      count === 35
        ? [...steps(1, 7), 'Steps 8 to 14', 'Steps 15 to 21', 'Steps 22 to 28', 'Steps 29 to 35']
        : [...steps(1, 13), ...[14, 27, 40, 53, 66, 79].map((n) => `Steps ${n} to ${n + 12}`), 'Steps 92 to 100']
    expect([label, names, least >= 12]).toEqual([label, groups, count === 35 && width >= 560])
  }
})

check(
  'a story with flows says the flow on screen, lists every flow, and a flow chosen opens on a stage of its own',
  () => {
    // the story of three flows, in a page and as a canvas, on a phone and in a wide window
    expect(flows).toHaveLength(4)
    const [A, B, C] = [
      'An order is placed',
      'A parcel never arrives, and its order is refunded weeks later',
      'Every night',
    ]
    for (const { width, mode, first, list, chosen, walk, end, asked } of flows) {
      const label = `${width}px, ${mode}`
      // The first step: the control says the flow, and the row has its two steps, numbered in it, and a mark for each
      // other flow. Its metric has its value, the one of another flow none. Three actors take part in its first step
      expect([label, first[0]]).toMatchObject([
        label,
        {
          count: 'Flow A · Step 1 / 2',
          name: `Flow A of 3: ${A}`,
          row: ['Step 1: She pays (current)', 'Step 2: The bank answers', `Flow B: ${B}`, `Flow C: ${C}`],
          metrics: ['Orders = 1', 'Refunds = —'],
          next: 'Next step: The bank answers',
          actors: 3,
        },
      ])
      // the last step of a flow: Next leads to the next flow, and says so. Five actors are on the stage by then
      expect([label, first[1]]).toMatchObject([
        label,
        { count: 'Flow A · Step 2 / 2', next: `Next flow: ${B}`, actors: 5, metrics: ['Orders = 1', 'Refunds = —'] },
      ])
      // The list the control opens: in the window, right under the control, over everything, and every flow in it with
      // its letter, its title, its subtitle where it has one, and how many steps it has, the one on screen marked. The
      // case leaves the list less room than its flows need: it ends 8 pixels over the foot of the window, and scrolls.
      // With room for less than two flows, it has two and runs past the foot, where the page scrolls
      const [w, h] = list.window
      expect([label, list.open, list.over, list.left >= 8, list.right <= w - 8, list.bottom <= h - 8 + 0.5]).toEqual([
        label,
        true,
        true,
        true,
        true,
        true,
      ])
      expect([label, Math.round(list.below), Math.round(list.least)]).toEqual([label, 6, 160])
      expect([label, list.items]).toEqual([
        label,
        [
          `A · ${A} · From the basket to the receipt. · 2 steps (current)`,
          `B · ${B} · The same parts, the other way. · 2 steps`,
          `C · ${C} · 1 step`,
        ],
      ])
      // The second flow chosen there: the list closes, and the flow opens on its first step, on a stage of its own. The
      // three who take part in it, and not the five the first flow had at its end; its metric, and none of the other
      expect([label, chosen]).toMatchObject([
        label,
        {
          open: false,
          count: 'Flow B · Step 1 / 2',
          name: `Flow B of 3: ${B}`,
          row: [
            `Flow A: ${A}`,
            'Step 1: He asks for his money (current)',
            'Step 2: The money goes back',
            `Flow C: ${C}`,
          ],
          metrics: ['Orders = —', 'Refunds = 1'],
          next: 'Next step: The money goes back',
          actors: 3,
        },
      ])
      // Next walks the whole story: the last step of the second flow, then the one step of the third, which is the end,
      // and Back walks it too
      expect([label, walk.map(({ count, next }) => [count, next]), end]).toEqual([
        label,
        [
          ['Flow B · Step 2 / 2', `Next flow: ${C}`],
          ['Flow C · Step 1 / 1', 'The end'],
          ['Flow B · Step 2 / 2', `Next flow: ${C}`],
        ],
        true,
      ])
      expect([label, walk[1].row]).toEqual([
        label,
        [`Flow A: ${A}`, `Flow B: ${B}`, 'Step 1: The orders are counted (current)'],
      ])
      // Nothing moves from one flow to another: the control holds the title of every flow, and is as large as the longest
      for (const said of [first[1], chosen, ...walk, asked])
        expect([label, said.name, said.control]).toEqual([label, said.name, first[0].control])
      // the second flow's title needs two lines on a phone, so the control is that tall from the first flow on
      expect([label, first[0].control.h > 36]).toEqual([label, width < 560])
      // a step asked for, as an address asks for one, opens in its flow
      expect([label, asked]).toMatchObject([label, { count: 'Flow B · Step 2 / 2', name: `Flow B of 3: ${B}` }])
    }
  },
)

/** How light a colour the browser gives as `rgb(…)` is, from 0 for black to 1 for white. */
const light = (colour: string) => {
  const [r, g, b] = colour.match(/[\d.]+/g)!.map((part) => Number(part) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

check(
  'a page moves a story with no controls as its buttons and keys do: one step a command, none past an end, and the same words',
  () => {
    expect(commanded.map(({ view }) => view)).toEqual(['floor', 'flat'])
    for (const { moves, titles, flows, others } of commanded) {
      // each move made on the twin with buttons and keys, which says the same at every one; `NaN` and a number that is
      // not whole, which no press makes, change nothing, and one before the first is the first
      expect(moves).toEqual([
        'previous: same · 0 · playing · kept',
        'next: same · 1 · playing · drawn',
        'next: same · 2 · playing · drawn',
        'next: same · 3 · playing · drawn',
        'next: same · 4 · playing · drawn',
        'next: same · 4 · playing · kept',
        '→: same · 4 · playing · kept',
        'pause: same · 4 · paused · kept',
        'replay: same · 4 · playing · drawn',
        'show 1.5: same · 4 · playing · kept',
        'show NaN: same · 4 · playing · kept',
        'show -Infinity: same · 0 · playing · drawn',
        'show 2: same · 2 · playing · drawn',
        '←: same · 1 · playing · drawn',
        // Pause of the page holds the step where it is, as the button does, and again changes nothing; Play goes on
        // from there, and again changes nothing; Stop draws the first step at its start, paused, and Play plays it
        'pause: same · 1 · paused · kept',
        'pause: same · 1 · paused · kept',
        'play: same · 1 · playing · kept',
        'play: same · 1 · playing · kept',
        'stop: same · 0 · paused · drawn',
        'stop: same · 0 · paused · drawn',
        'play: same · 0 · playing · kept',
        'links: same · 0 · playing · drawn',
        'links: same · 0 · playing · kept',
        'links off: same · 0 · playing · drawn',
      ])
      expect(titles).toEqual([
        'She pays',
        'The bank answers',
        'He asks for his money',
        'The money goes back',
        'The orders are counted',
      ])
      expect(flows).toEqual([
        { title: 'An order is placed', subtitle: 'From the basket to the receipt.', first: 0 },
        {
          title: 'A parcel never arrives, and its order is refunded weeks later',
          subtitle: 'The same parts, the other way.',
          first: 2,
        },
        { title: 'Every night', first: 4 },
      ])
      // a story of one step, and one of actors alone, which has none: Back and Next change nothing, Replay draws again,
      // Pause holds the step and Play lets it go on, and Stop draws the first step again
      expect(others).toEqual([
        [['Read'], 1, ['0 kept', '0 kept', '0 drawn', '0 kept', '0 kept', '0 drawn']],
        [[], 0, ['0 kept', '0 kept', '0 drawn', '0 kept', '0 kept', '0 drawn']],
      ])
    }
  },
)

check('the lists and paragraphs of a player keep their own spacing in a page whose theme styles its text', () => {
  // five players, each in a page of no theme, of VitePress and of Docusaurus
  expect(themed).toHaveLength(15)
  const own = new Map(themed.filter(({ theme }) => theme === 'none').map(({ what, parts }) => [what, parts]))
  // what is measured is there: the bars of the steps, the legend and the line of keys; the paragraphs and the links of
  // a node; the list of flows
  const story = own.get('a story in a page')!.join('\n')
  for (const part of ['tts-steps > li', 'tts-body > ul.tts-legend', 'tts-legend > li', 'tts-body > p.tts-keys'])
    expect([part, story.includes(part)]).toEqual([part, true])
  expect(own.get('flows')!.some((part) => part.startsWith('tts-head > ul.tts-flows'))).toBe(true)
  for (const what of ['a map, a node picked', 'a graph in space, a node selected']) {
    const parts = own.get(what)!.join('\n')
    for (const part of ['p.tritone-kicker', 'p.tritone-title', 'ul.tritone-links', 'tritone-links > li'])
      expect([what, part, parts.includes(part)]).toEqual([what, part, true])
  }
  expect(own.get('a graph in space, a node selected')!.some((part) => part.includes('ul.tritone-legend'))).toBe(true)
  // a theme moves a part by 4 pixels or more. The list of flows is placed in the page, where a player in another place
  // lays it out a 64th of a pixel apart: a part within a tenth of a pixel of its place in no theme is where it was
  const number = /-?\d+(?:\.\d+)?/g
  const kept = (part: string, was = '') => {
    const [now, then] = [part.match(number) ?? [], was.match(number) ?? []]
    const near = now.every((value, i) => Math.abs(Number(value) - Number(then[i])) <= 0.1)
    return part.replace(number, '#') === was.replace(number, '#') && near ? was : part
  }
  for (const { what, theme, parts } of themed) {
    const was = own.get(what)!
    expect([what, theme, parts.map((part, i) => kept(part, was[i]))]).toEqual([what, theme, was])
  }
})

check('a mark is on a light plate in both themes, and an icon drawn in lines is the ink on the paper', () => {
  for (const [label, { icons }] of each((one) => one.story === 'icons')) {
    expect([label, icons!.length]).toEqual([label, 2])
    for (const [theme, { plate, line, marks }] of icons!.entries()) {
      // a badge on a bucket and a database, the card of a plinth, the title of a zone: four marks
      expect([label, theme, marks.length]).toEqual([label, theme, 4])
      for (const mark of marks) expect([label, theme, mark, light(mark) > 0.85]).toEqual([label, theme, mark, true])
      // the line is as far from its plate as the ink is from the paper: dark on light, then light on dark
      expect([label, theme, Math.abs(light(line) - light(plate)) > 0.8]).toEqual([label, theme, true])
      expect([label, theme, light(plate) > 0.5]).toEqual([label, theme, !theme])
    }
  }
})

check('a plate a message goes to answers in the ink of the theme, its edge and its title, in both themes', () => {
  for (const [label, { answers }] of each((one) => one.story === 'release')) {
    expect([label, answers!.length]).toEqual([label, 4])
    for (const [i, [edge, title, ink]] of answers!.entries()) {
      expect([label, i, edge, title]).toEqual([label, i, ink, ink])
      // both deployments on light paper, then both on dark
      expect([label, i, light(ink) < 0.5]).toEqual([label, i, i < 2])
    }
  }
})

/**
 * The pictures of a film, held to what a film is: `filmStory` of film.ts and `film` of the package. Most of it is
 * text, and is read here. That the picture of a second is the drawing that plays, paused at that second, only a
 * browser can say: the first test opens a page in a headless Chrome, with each drawing twice, and reads both.
 *
 * The page it read stays in `node_modules/.cache/tritone/film.html`: open it to look at every pair.
 */
import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { stories, trails } from '../../../samples'
import { film, initialize, registerIcons, render, TritoneError } from '../../index'
import { readTrail } from '../trail/pipeline'
import { flat } from './flat/render'
import { parseStory } from './language/parser'
import { isometric, renderStory, type StoryView } from './render/renderer'
import { tools } from './render/tools'
import { TONES } from './types'

const here = (path: string) => new URL(path, import.meta.url).pathname
const CACHE = here('../../../node_modules/.cache/tritone/')
const chrome =
  process.env.CHROME_PATH ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].find(existsSync) ??
  ['google-chrome', 'chromium', 'chromium-browser'].map((name) => Bun.which(name)).find(Boolean)
// a machine with no Chrome skips the test of a browser; the one that checks every pull request must not
if (!chrome && process.env.CI) throw new Error('film.test.ts: no Chrome to read a picture in. Set CHROME_PATH')

// the frames a film is made in, lying and upright, with what each keeps clear for words at its top and at its foot
const LYING = { frame: [1920, 1080], zoom: 2, clear: [156, 304] } as const
const UPRIGHT = { frame: [1080, 1920], zoom: 2, clear: [468, 884] } as const
/** What a picture shows of its drawing: where it starts, how wide and how tall. */
const shown = (svg: string) =>
  svg
    .match(/viewBox="([^"]+)"/)![1]
    .split(' ')
    .map(Number)
/** The actors a picture has on its stage. */
const cast = (svg: string) => [...new Set(Array.from(svg.matchAll(/ data-actor="([^"]+)"/g), ([, id]) => id))].sort()

test.skipIf(!chrome)(
  'film: the drawing of a step held at a second is that drawing, playing and paused there',
  async () => {
    // A step of a story, on the floor and flat, and a station of a trail, on its road and in its chart, each at a few
    // of its seconds: before its first message leaves, while one is on its way, and at its end
    const story = parseStory(stories.story)
    const road = (model?: string) => readTrail(trails.trail, model === 'flat', { TritoneError, TONES }, tools)
    const drawn = [
      { name: 'story', told: story, projection: isometric, step: 1, seconds: [0.4, 2, 4.3, 6.6] },
      { name: 'story, flat', told: story, projection: flat(tools), step: 1, seconds: [0.4, 2, 4.3, 6.6] },
      { name: 'trail', told: road().story, projection: road().projection, step: 2, seconds: [0.3, 0.9, 1.7] },
      { name: 'trail, flat', told: road('flat').story, projection: road('flat').projection, step: 2, seconds: [0.9] },
    ]
    const pairs = drawn.flatMap(({ name, told, projection, step, seconds }) =>
      seconds.map((second) => {
        const view: StoryView = { step, filmed: true, paper: true }
        const picture = (at?: number) => renderStory(told, { ...view, at }, projection.draw(told, { ...view, at }))
        // the drawing that plays, its picture at that second, and its picture a second later, which is another
        return `<section data-name="${name}" data-at="${second}"><h2>${name}, ${second} s</h2>${picture()}${picture(second)}${picture(second + 1)}</section>`
      }),
    )
    // What a browser shows of a drawing: for each thing it draws, how much of it shows, where it is and how large,
    // what its line is dashed by, and whether its ends have a tip
    const read = `
const state = (svg) => {
  const base = svg.getBoundingClientRect()
  return [...svg.querySelectorAll('*')].filter((part) => part instanceof SVGGraphicsElement).map((part) => {
    const [box, style] = [part.getBoundingClientRect(), getComputedStyle(part)]
    // what is not drawn, a tile of the floor in its pattern or a part that is put away, has no place in the page
    const [x, y] = box.width || box.height ? [box.x - base.x, box.y - base.y] : [0, 0]
    return [[style.opacity, x, y, box.width, box.height, parseFloat(style.strokeDashoffset) || 0].map(Number), [style.markerStart, style.markerEnd, style.visibility, style.display].join()]
  })
}
// how far apart two drawings are, in pixels or as a part of what shows: 1e9 where one has a part the other has not
const apart = (one, other) => one.length !== other.length ? 1e9 : Math.max(...one.map(([numbers, words], i) => words !== other[i][1] ? 1e9 : Math.max(...numbers.map((value, j) => Math.abs(value - other[i][0][j])))))
// The line of time of a drawing starts once its page has loaded, and what it shows at a second is there a moment
// after it is asked for. A timer, since the Chrome that prints a page draws no frame for it
const frame = () => new Promise((done) => setTimeout(done, 100))
addEventListener('load', async () => {
  const sections = [...document.querySelectorAll('section')].map((section) => [section, ...section.querySelectorAll('svg')])
  for (const [section, playing, held, later] of sections) {
    playing.pauseAnimations()
    playing.setCurrentTime(Number(section.dataset.at))
    held.setCurrentTime(1)
    later.setCurrentTime(1)
  }
  await frame()
  const first = sections.map(([, ...drawings]) => drawings.map(state))
  // a picture is still: it shows the same a second after it is shown and seven seconds after
  for (const [, , held] of sections) held.setCurrentTime(7)
  await frame()
  const out = document.createElement('script')
  out.type = 'application/json'
  out.id = 'film'
  out.textContent = JSON.stringify(sections.map(([section, , held], i) => {
    const [paused, still, later] = first[i]
    return { name: section.dataset.name, at: Number(section.dataset.at), parts: paused.length, apart: apart(paused, still), moves: apart(still, state(held)), differs: apart(still, later) }
  }))
  document.body.append(out)
})`
    await Bun.write(
      `${CACHE}film.html`,
      `<!doctype html><meta charset="utf-8"><title>Tritone, a picture of a film beside the drawing that plays</title>
<style>body{margin:24px;font:12px/1.5 ui-monospace,monospace}section{display:grid;grid-template-columns:repeat(3,400px);gap:12px}h2{grid-column:1/-1;font:inherit}</style>
<body>${pairs.join('')}<script>${read}</script>`,
    )
    const run = Bun.spawn(
      [
        chrome!,
        '--headless',
        '--disable-gpu',
        '--no-first-run',
        // its own profile: a Chrome that is already open would take the page and print nothing
        `--user-data-dir=${CACHE}chrome-film`,
        // the runner of a pull request is a container, where the sandbox of Chrome cannot start; the page is ours
        ...(process.env.CI ? ['--no-sandbox'] : []),
        // the page is printed once it has read its drawings, which it does a moment after it has loaded
        '--virtual-time-budget=10000',
        '--dump-dom',
        `file://${CACHE}film.html`,
      ],
      { stdout: 'pipe', stderr: 'ignore' },
    )
    const page = await new Response(run.stdout).text()
    const found = / id="film">(.*?)<\/script>/s.exec(page)?.[1]
    if (!found) throw new Error(`film.test.ts: ${chrome} did not give the page back`)
    const pictures: { name: string; at: number; parts: number; apart: number; moves: number; differs: number }[] =
      JSON.parse(found)
    expect(pictures).toHaveLength(pairs.length)
    for (const { name, at, parts, apart, moves, differs } of pictures) {
      const which = `${name}, ${at} s`
      // every part of the drawing is where it is in the drawing that plays, to within a pixel: a picture rests a
      // thousandth of a second past its second
      expect([which, parts > 40, apart < 1]).toEqual([which, true, true])
      // no clock moves it, and the picture of another second is another picture: the page reads what moves
      expect([which, moves, differs >= 1]).toEqual([which, 0, true])
    }
  },
  30000,
)

test('film: the camera goes 4% of the frame at the most between two frames, at a change of step as anywhere else', async () => {
  for (const text of [stories.story, trails.trail]) {
    for (const frame of [LYING, UPRIGHT]) {
      const { seconds, at } = await film(text, frame)
      // the middle of what the camera shows, across and up and down, as a part of what it shows
      const middle = (second: number) => {
        const [x, y, wide, tall] = shown(at(second))
        return [x + wide / 2, y + tall / 2, wide, tall]
      }
      let [was, most] = [middle(0), 0]
      for (let n = 1; n <= seconds * 30; n++) {
        const now = middle(n / 30)
        most = Math.max(most, Math.abs(now[0] - was[0]) / now[2], Math.abs(now[1] - was[1]) / now[3])
        was = now
      }
      expect(most).toBeGreaterThan(0.005)
      expect(most).toBeLessThanOrEqual(0.04)
    }
  }
})

test('film: it opens from a little further away, each step starts as the one before ends, and it ends on the whole diagram', async () => {
  const made = await film(stories.story, LYING)
  const { seconds, leaves, steps, at } = made
  // the film rests on its first frame, then each step starts as the one before ends, the last one to `leaves`
  expect(steps[0].from).toBeGreaterThan(0.5)
  expect(steps.every((step, k) => step.to > step.from && (!k || step.from === steps[k - 1].to))).toBe(true)
  expect(steps.at(-1)!.to).toBe(leaves)
  // from there its camera glides to the whole diagram, in 1.1 seconds at the most, and rests on it for 1.8
  expect(seconds - leaves).toBeGreaterThan(1.8 + 0.55)
  expect(seconds - leaves).toBeLessThanOrEqual(1.8 + 1.1)
  // it opens on what its first shot shows, in the middle of 1.2 times as much of the drawing
  const [first, last] = [shown(at(0)), shown(at(seconds))]
  const long = await film(stories.story, { ...LYING, lasts: [6] })
  const close = shown(long.at(long.steps[0].from + 3))
  expect(shown(long.at(0))).toEqual(first)
  expect(first[2] / close[2]).toBeCloseTo(1.2, 1)
  expect(first[0] + first[2] / 2).toBeCloseTo(close[0] + close[2] / 2, 0)
  // it rests there half a second, but for a camera that never starts at once
  expect(shown(at(0.3)).every((value, i) => Math.abs(value - first[i]) < first[2] * 0.02)).toBe(true)
  // The last picture is the whole diagram, in the middle of the part of the frame kept clear for it, where it has
  // all but come to rest, with everyone as they are drawn: nobody stands back, is lit or is pointed at
  const [x, y, wide, tall] = (await render(stories.story, { step: 0 })).svg
    .match(/viewBox="([^"]+)"/)![1]
    .split(' ')
    .map(Number)
  const scale = Math.max(wide / 1920, tall / (1080 - 156 - 304))
  expect(last[2]).toBeCloseTo(1920 * scale, 1)
  expect(last[0] + last[2] / 2).toBeCloseTo(x + wide / 2, 1)
  expect(last[1] + (last[3] * (156 + (1080 - 156 - 304) / 2)) / 1080).toBeCloseTo(y + tall / 2, 1)
  expect(shown(at(seconds - 0.3)).every((value, i) => Math.abs(value - last[i]) < 2)).toBe(true)
  for (const second of [0, seconds]) {
    expect(at(second)).toContain('{opacity:1.000}')
    expect(at(second)).not.toMatch(/transform-box|\[data-actor="[^"]+"\] \.rim/)
  }
  // a picture is a whole SVG of the size of the frame, which shows a part of the drawing of the shape of the frame
  for (const second of [0, 3, seconds]) {
    const svg = at(second)
    expect(svg).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene"')
    expect(svg).toContain(' width="1920" height="1080"')
    expect(shown(svg)[2] / shown(svg)[3]).toBeCloseTo(1920 / 1080, 2)
  }
  // a second before the film is its first picture, and one past it its last
  expect([at(-3), at(seconds + 3)]).toEqual([at(0), at(seconds)])
  // and what whoever writes over a picture writes with is what the stylesheet of the picture says
  expect(made.colours).toEqual({
    light: { paper: '#ffffff', ink: '#111111', soft: '#6b6b6b' },
    dark: { paper: '#010101', ink: '#ededed', soft: '#8f8f8f' },
  })
  for (const { paper, ink, soft } of [made.colours.light, made.colours.dark])
    for (const colour of [paper, ink, soft]) expect(at(0)).toContain(colour)
})

test('film: a step has one place for each label, dissolves into the next, and lights who plays', async () => {
  const { steps, at } = await film(stories.story, LYING)
  const start = steps[1].from
  // No label of a step is in two places in two pictures of it, as far apart as the camera goes while it plays: a
  // label is written where it stands, and a film has one size of them
  const labels = (second: number) =>
    at(second)
      .match(/<g class="pill [^>]*>/g)!
      .sort()
  expect(labels(start + 0.5).length).toBeGreaterThan(4)
  expect(labels(start + 0.5)).toEqual(labels(start + 2.5))
  expect(labels(start + 0.5)).toEqual(labels(steps[1].to - 0.4))
  expect(shown(at(start + 0.5))).not.toEqual(shown(at(steps[1].to - 0.4)))
  const sizes = (second: number) =>
    at(second)
      .match(/font-size:[\d.]+px/g)
      ?.join()
  expect(sizes(start + 1.5)).toBe(sizes(steps[2].from + 1.5))
  // two pictures, one over the other, from 0.25 seconds before a step starts to 0.3 after, ever more of the one that
  // comes: and one alone before and after
  const coming = /<g opacity="([\d.]+)"><rect class="paper"/
  const parts = [-0.15, 0, 0.2].map((second) => Number(at(start + second).match(coming)![1]))
  expect(parts).toEqual([...parts].sort())
  expect([parts[0] > 0, parts[2] < 1]).toEqual([true, true])
  for (const second of [0, start - 0.3, start + 0.35]) expect(at(second)).not.toMatch(coming)
  // on a step, who takes no part in it keeps 28% of itself, and who plays is lit, its contour heavy and its name dark
  expect(at(start + 2)).toContain('{opacity:0.280}')
  expect(at(start + 2)).toMatch(/\.token\[data-actor="[^"]+"\] \.rim \*\{stroke-width:9\.00\}/)
  expect(at(start + 2)).toMatch(
    /\.pill\.name\[data-name="[^"]+"\] rect\{fill:color-mix\(in srgb,var\(--t-ink\) 100\.0%/,
  )
  // whoever comes into the light is larger for a moment, by 12% and a little more for who is new, and once
  const grown = Array.from({ length: 100 }, (_, n) => at(start + n / 20)).flatMap(
    (svg) => svg.match(/\{transform-box:fill-box;transform-origin:50% 100%;scale:[\d.]+\}/g) ?? [],
  )
  const most = Math.max(...grown.map((rule) => Number(rule.match(/scale:([\d.]+)/)![1])))
  expect([most > 1.1, most < 1.16]).toEqual([true, true])
})

test('film: a zone that plays is lit as a player lights it, its plate and its title', async () => {
  const text =
    'story A message to a zone\nuser(user)[User]\nzone shop[Shop]\n  api(server)[API]\nend\nstep Ask\n  user -> shop: order\n  shop --> user: done'
  const { steps, at } = await film(text, LYING)
  const lit = at(steps[0].from + 1.5)
  expect(lit).toContain('.plate[data-zone="shop"]{stroke:var(--t-ink);stroke-width:2}')
  expect(lit).toContain('.pill.zone[data-zone="shop"] rect{fill:var(--t-ink)}')
  expect(at(0)).not.toContain('.plate[data-zone')
})

test('film: no picture has a rule for a preference of its reader, and the same second is the same text', async () => {
  for (const [text, model] of [
    [stories.story],
    [stories.story, 'flat'],
    [stories.zones],
    [trails.trail],
    [trails.trail, 'flat'],
  ]) {
    const options = { ...LYING, model }
    const [made, again] = [await film(text, options), await film(text, options)]
    const seconds = [0, 0.7, made.steps[1].from, made.steps[1].from + 1, made.leaves, made.seconds]
    const pictures = seconds.map((second) => made.at(second))
    for (const picture of pictures) expect(picture).not.toMatch(/prefers-|@media/)
    // asked again, in another order, and of a film made again: the same text, and every animation rests where it
    // was at that second, with no clock to wait for
    expect([...seconds].reverse().map((second) => made.at(second))).toEqual([...pictures].reverse())
    expect(seconds.map((second) => again.at(second))).toEqual(pictures)
    expect(new Set(pictures).size).toBe(pictures.length)
    const timings = pictures.flatMap((picture) => picture.match(/<animate[^>]* dur="[\d.]+s"[^>]*/g) ?? [])
    expect(timings.length).toBeGreaterThan(0)
    expect(timings.every((timing) => / begin="-[\d.]+s" end="0\.001s" fill="freeze"/.test(timing))).toBe(true)
  }
  // the picture of a trail that loops keeps its rule: it is what the page of a reader shows
  expect((await render(trails.trail)).svg).toContain('@media (prefers-reduced-motion:reduce)')
  expect((await render(trails.trail, { step: 1 })).svg).toContain('@media (prefers-reduced-motion:reduce)')
})

test('film: a story with flows is filmed a flow at a time, which starts as its player does and ends on who it brought', async () => {
  const text = stories.flows
  const told = parseStory(text)
  const [first, second, last] = await Promise.all([
    film(text, LYING),
    film(text, { ...LYING, flow: 1 }),
    film(text, { ...LYING, flow: told.flows!.length - 1 }),
  ])
  // the first flow without `flow`, and past the last: its steps alone, with its title and its subtitle
  expect(first.flow).toEqual({ title: 'An order is placed', subtitle: 'From the basket to the receipt.' })
  expect(second.flow).toEqual({ title: 'An order is refunded', subtitle: 'The same parts, the other way.' })
  expect(first.title).toBe('A shop, and what goes through it')
  expect(first.subtitle).toBe('One map, three flows: choose one under the title.')
  expect(first.steps.map((step) => step.title)).toEqual(['She pays', 'The bank answers'])
  expect(second.steps.map((step) => step.title)).toEqual(['He asks for his money', 'The money goes back'])
  expect(last.steps.map((step) => step.title)).toEqual(told.steps.slice(told.flows!.at(-1)!.first).map((s) => s.title))
  expect((await film(text, { ...LYING, flow: 9 })).flow).toEqual(first.flow)
  expect((await film(text, { ...LYING, flow: 9 })).at(1)).toBe(first.at(1))
  // it starts as the player of that flow does: on the first step of the flow, with who that step has on its stage
  const opens = async (step: number) => cast((await render(text, { step })).svg)
  expect(cast(second.at(0))).toEqual(await opens(told.flows![1].first))
  expect(cast(first.at(0))).toEqual(await opens(0))
  expect(cast(second.at(0))).not.toEqual(cast(last.at(0)))
  // It ends on everyone the flow brought, which is less than the whole diagram: flat, and with every link, everyone
  // is on the stage from the first step, and the film ends on the whole diagram
  const wide = (made: typeof first) => shown(made.at(made.seconds))[2]
  const [map, linked] = await Promise.all([
    film(text, { ...LYING, flow: 1, model: 'flat' }),
    film(text, { ...LYING, flow: 1, links: true }),
  ])
  const whole = (svg: string) => {
    const [, , width, height] = shown(svg)
    return 1920 * Math.max(width / 1920, height / (1080 - 156 - 304))
  }
  expect(wide(second)).toBeLessThan(whole((await render(text, { step: 0 })).svg) * 0.9)
  expect(Math.abs(wide(linked) - whole((await render(text, { step: 0, links: true })).svg))).toBeLessThan(1)
  expect(Math.abs(wide(map) - whole((await render(text, { step: 0, model: 'flat' })).svg))).toBeLessThan(1)
  expect(map.at(1)).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene flat"')
  // a story with no flows says none
  expect((await film(stories.story, LYING)).flow).toBeUndefined()
})

test('film: what a step says ends with its idea, no word has a mark, and a step lasts what its messages take and a rest', async () => {
  const text = `story Marked
subtitle What is said, and how long
a(server)[A]
b(server)[B]
step Two messages
  a -> b: ask
  b --> a: answer
step Words
  a -> b: ask ==again==
  say The first ==thing== it says.
  say The second.
  idea And the ==one== to remember.
step Nothing moves
  note a: waits`
  const plain = await film(text, LYING)
  expect(plain.steps.map((step) => step.say)).toEqual([
    [],
    ['The first thing it says.', 'The second.', 'And the one to remember.'],
    [],
  ])
  expect(plain.title).toBe('Marked')
  expect(plain.subtitle).toBe('What is said, and how long')
  // Two messages one after the other, at 1.6 times the pace of a player under Motion: 0.5 seconds before the first,
  // 1.22 for each, and a second of rest. A step where nothing moves rests a second
  const lasts = (made: typeof plain) => made.steps.map((step) => step.to - step.from)
  expect(lasts(plain)[0]).toBeCloseTo(3.94, 2)
  expect(lasts(plain)[2]).toBeCloseTo(1, 6)
  // and a step lasts what it is asked to, the time its words take to read, where that is longer
  const read = await film(text, { ...LYING, lasts: [1, 9] })
  expect(lasts(read)[0]).toBeCloseTo(3.94, 2)
  expect(lasts(read)[1]).toBeCloseTo(9, 6)
  expect(read.seconds - plain.seconds).toBeCloseTo(9 - lasts(plain)[1], 6)
  // The walk to a station of a trail takes 0.81 seconds, with its second of rest. A station says its own words, or
  // else what it takes, the lines of its card, and the start and the goal say theirs
  const trail = await film(
    'trail Ship it\nstart Nothing yet\nmilestone Build\n  - Write ==the code==\n  - Test it\nmilestone Launch\n  - A post\n  say Tell ==everyone==.\ngoal Paid plan',
    LYING,
  )
  expect(trail.steps.map((step) => [step.title, step.say])).toEqual([
    ['Start', ['Nothing yet']],
    ['Build', ['Write the code', 'Test it']],
    ['Launch', ['Tell everyone.']],
    ['Goal', ['Paid plan']],
  ])
  expect(lasts(trail)[1]).toBeCloseTo(1.81, 2)
  expect(trail.title).toBe('Ship it')
  // every word a film of the samples answers is plain
  for (const sample of [stories.story, stories.flows, trails.trail, trails.roadmap]) {
    const made = await film(sample, LYING)
    const words = [
      made.title,
      made.subtitle,
      made.flow?.title,
      made.flow?.subtitle,
      ...made.steps.flatMap((step) => [step.title, ...step.say]),
    ]
    expect(words.filter((word) => word?.includes('=='))).toEqual([])
  }
  expect((await film(trails.trail, LYING)).steps[1].say).toEqual([
    'Interview 20 teams that pay for a rival',
    'Three plans and their prices',
  ])
})

test('film: a picture has the icons its text names, as that of `render` has', async () => {
  registerIcons({ prefix: 'film-pack', icons: { 'film-gear': { body: '<path d="M1 1h14v14H1z"/>' } } })
  const text = 'story Icons\na(server)[A] icon film-gear\nb(film-gear)[B]\nstep One\n  a -> b: go'
  const made = await film(text, LYING)
  const symbol = /<symbol id="[^"]*film-gear[^"]*"[^>]*>.*?<\/symbol>/.exec((await render(text)).svg)![0]
  for (const second of [0, made.steps[0].from + 1, made.seconds]) {
    expect(made.at(second)).toContain(symbol)
    expect(made.at(second)).toMatch(/<use [^>]*href="#[^"]*film-gear/)
  }
  expect((await film('story None\na(server)[A]\nb(server)[B]\nstep One\n  a -> b: go', LYING)).at(1)).not.toContain(
    '<symbol',
  )
})

test('film: a sequence diagram has one, on the floor and flat, and a diagram with no steps has none', async () => {
  // what Tritone asks of Mermaid, answered by hand as Mermaid 12.3.0 answers it: see the tests of the package
  const LINETYPE = { SOLID: 0, DOTTED: 1, NOTE: 2 }
  const db = {
    getActorKeys: () => ['web', 'api'],
    getActors: () =>
      new Map([
        ['web', { description: 'Web app' }],
        ['api', {}],
      ]),
    getBoxes: () => [],
    getMessages: () => [
      { from: 'web', to: 'api', message: 'GET /orders', type: 0 },
      { from: 'api', to: 'web', message: '200', type: 1 },
    ],
    getDiagramTitle: () => 'An order, read',
    LINETYPE,
  }
  const mermaid = (diagramType: string, answer: object) => ({
    parse: async () => ({ diagramType }),
    mermaidAPI: { getDiagramFromText: async () => ({ db: answer }) },
  })
  const text = 'sequenceDiagram\n  web->>api: GET /orders\n  api-->>web: 200'
  initialize({ mermaid: mermaid('sequence', db) })
  try {
    const [floor, map] = [await film(text, LYING), await film(text, { ...LYING, model: 'flat' })]
    for (const made of [floor, map]) {
      expect(made.title).toBe('An order, read')
      expect(made.steps).toHaveLength(2)
      expect(made.seconds).toBeGreaterThan(made.leaves)
      expect(made.at(made.steps[0].from + 1)).toContain('>GET /orders<')
      expect(made.at(made.steps[0].from + 1)).toContain(' end="0.001s" fill="freeze"')
    }
    expect(floor.at(1)).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene"')
    expect(map.at(1)).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene flat"')
    // a graph a model draws has no step to play: a mistake of the text, as one that does not draw is
    initialize({
      mermaid: mermaid('flowchart-v2', {
        getData: () => ({ nodes: [{ id: 'A' }, { id: 'B' }], edges: [{ start: 'A', end: 'B' }] }),
      }),
    })
    const refused = await film('flowchart LR\nA --> B', LYING).catch((error) => error)
    expect(refused).toBeInstanceOf(TritoneError)
    expect(refused.message).toBe('Tritone: line 1: a film plays the steps of a diagram, and this one has none')
    expect(await film('flowchart LR\nA --> B', { ...LYING, model: 'flat' }).catch((error) => error)).toEqual(refused)
  } finally {
    initialize({ mermaid: undefined }) // the other tests are of a page with no Mermaid
  }
  // a story with no step, and a text that does not draw, which says its own line
  const none = await film('story Nothing\na(server)[A]', LYING).catch((error) => error)
  expect([none instanceof TritoneError, none.line]).toEqual([true, 1])
  const wrong = await film('story Wrong\na(server)[A]\nstep One\n  a -> nobody: go', LYING).catch((error) => error)
  expect([wrong instanceof TritoneError, wrong.line]).toEqual([true, 4])
})

/**
 * The pictures of a film, held to what a film is: `filmStory` of film.ts and `film` of the package. Most of it is
 * text, and is read here. That the picture of a second is the drawing that plays, paused at that second, only a
 * browser can say: the first test opens a page in a headless Chrome, with each drawing twice, and reads both. And so
 * for the light of a picture, which is rules a browser reads or leaves: the page has three pictures of a film too, in
 * the one tree: one lit, one not, and one where a step dissolves into the next, which is two drawings, each with its
 * own light.
 *
 * A browser reads those rules its own way, and Firefox once lit a film wrong where Chrome lit it right. So the page
 * reads its drawings by itself and says its verdict in words, at its top, in whichever browser opens it: the second
 * test has a headless Firefox open it, and before a release it is opened in Safari by hand, as `RELEASING.md` says.
 *
 * The page stays in `node_modules/.cache/tritone/film.html`: open it to look at every pair. It is written at every
 * run, on a machine with neither browser too, so the page opened by hand is never one of another tree.
 */
import { expect, test } from 'bun:test'
import { existsSync, mkdirSync } from 'node:fs'
import { stories, trails } from '../../../samples'
import { type FilmOptions, film, initialize, registerIcons, render, TritoneError } from '../../index'
import { readTrail } from '../trail/pipeline'
import { flat } from './flat/render'
import { parseStory } from './language/parser'
import { along, isometric, type Projection, renderStory, type StoryView } from './render/renderer'
import { tools } from './render/tools'
import { type Story, TONES } from './types'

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
// and so for the Firefox the page is read in too
const firefox =
  process.env.FIREFOX_PATH ??
  ['/Applications/Firefox.app/Contents/MacOS/firefox'].find(existsSync) ??
  Bun.which('firefox')
if (!firefox && process.env.CI) throw new Error('film.test.ts: no Firefox to read a picture in. Set FIREFOX_PATH')

// the frames a film is made in, lying and upright, with what each keeps clear for words at its top and at its foot
const LYING = { frame: [1920, 1080], zoom: 2, clear: [156, 304] } as const
const UPRIGHT = { frame: [1080, 1920], zoom: 2, clear: [468, 884] } as const
/** What a picture shows of its drawing: where it starts, how wide and how tall. */
const shown = (svg: string) =>
  svg
    .match(/viewBox="([^"]+)"/)![1]
    .split(' ')
    .map(Number)
/**
 * A film read at thirty pictures a second, with what it was asked for: what picture `n` of it shows, each drawn once
 * however many times a test reads it.
 */
async function reel(text: string, to: FilmOptions) {
  const made = await film(text, to)
  const boxes: number[][] = []
  return {
    ...made,
    to,
    box(n: number) {
      boxes[n] ??= shown(made.at(n / 30))
      return boxes[n]
    },
  }
}
type Reel = Awaited<ReturnType<typeof reel>>
/**
 * How far inside the part of its frame a film leaves the diagram what runs along a route is, at the least and in
 * pixels of the frame, over the pictures of the film at thirty a second, and in how many of them something runs: a
 * message on its way, or what walks in a trail. A film plays a step 1.6 times as fast as its clock says. It is read
 * on the route alone (`runs` of a play), where the dot is, and not from the foot of who sends it, where a shot starts.
 * And the turns of the film: each picture a round sets off in after another of its step.
 */
function running({ steps, to, box }: Reel, { story, projection }: { story: Story; projection: Projection }) {
  const { frame, clear = [0, 0] } = to
  const view: StoryView = { filmed: true, endless: true, paper: true }
  const ground = projection.ground(story, view)
  const first = story.flows?.[to.flow ?? 0].first ?? 0
  let [nearest, seen] = [Infinity, 0]
  const turns: number[] = []
  for (const [k, { from, to: ends }] of steps.entries()) {
    const { runs, wait, hop } = ground({ ...view, step: first + k }).play
    let round = 0
    for (let n = Math.ceil(from * 30); n / 30 < ends; n++) {
      // the round the second is in, and how far through it
      const played = ((n / 30 - from) * 1.6 - wait) / hop
      if (played < 0 || played >= runs.length) continue
      if (Math.floor(played) > round) turns.push(n)
      round = Math.floor(played)
      const [x, y, wide] = box(n)
      for (const way of runs[round]) {
        const [across, down] = along(way, tools.eased(played % 1))
        const [fromLeft, fromTop] = [across - x, down - y].map((value) => (value * frame[0]) / wide)
        nearest = Math.min(nearest, fromLeft, frame[0] - fromLeft, fromTop - clear[0], frame[1] - clear[1] - fromTop)
      }
      seen++
    }
  }
  return { nearest, seen, turns }
}
/** How far the middle of what a film shows goes from a picture to the next, across or down, as a part of what it shows. */
const gone = (was: number[], now: number[]) =>
  Math.max(
    ...[0, 1].map((axis) => Math.abs(now[axis] + now[axis + 2] / 2 - was[axis] - was[axis + 2] / 2) / now[axis + 2]),
  )
/**
 * How far the camera of a film goes between two of its pictures at thirty a second, at the most: its middle (`gone`),
 * and how much more of the drawing it shows than in the picture before, or less.
 */
function moving({ seconds, box }: Reel) {
  let [goes, opens, closes] = [0, 0, 0]
  for (let n = 1; n <= seconds * 30; n++) {
    const [was, now] = [box(n - 1), box(n)]
    goes = Math.max(goes, gone(was, now))
    opens = Math.max(opens, now[2] / was[2] - 1)
    closes = Math.max(closes, was[2] / now[2] - 1)
  }
  return { goes, opens, closes }
}
/** The actors a picture has on its stage. */
const cast = (svg: string) => [...new Set(Array.from(svg.matchAll(/ data-actor="([^"]+)"/g), ([, id]) => id))].sort()

/**
 * The light each of the four drawings of the page has to have: the picture of a step, the first picture, and the two
 * drawings of a picture where a step dissolves. The page holds its own verdict to it, and so does the first test.
 */
const LIGHT = [
  { heavy: ['a', 'c'], back: ['b'], dark: ['a', 'c'] },
  { heavy: [], back: [], dark: [] },
  { heavy: ['a', 'b'], back: [], dark: ['a', 'b'] },
  { heavy: ['a', 'c'], back: ['b'], dark: ['a', 'c'] },
]

/** The page a browser reads, written once whichever test asks for it first: how many pairs of drawings it has. */
let written: Promise<number> | undefined
function page() {
  written ??= write()
  return written
}
async function write() {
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
  // Three pictures of a film in the one tree of the page, among all the others: a step with its light on, where two
  // of three play, the first picture, where nobody is lit, and a picture where the first step dissolves into the
  // second, which has the drawing of each: `a` and `b` lit in the one, `a` and `c` in the other, where `b` stands
  // back. The light of each drawing is its own, which only a browser can say
  const made = await film(
    'story Three\na(server)[A]\nb(server)[B]\nc(server)[C]\nstep One\n  a -> b: go\nstep Two\n  c -> a: back',
    LYING,
  )
  const lights = `<article>${[made.steps[1].from + 2, 0, made.steps[1].from + 0.05].map(made.at).join('')}</article>`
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
  // the light of each drawing of a picture of a film: which of its actors have a heavy contour, stand back, and
  // have a dark name
  const light = document.createElement('script')
  light.type = 'application/json'
  light.id = 'light'
  light.textContent = JSON.stringify([...document.querySelectorAll('article .take')].map((take) => {
    const tokens = [...take.querySelectorAll('.token[data-actor]')]
    const names = (parts) => parts.map((part) => part.dataset.actor ?? part.dataset.name).sort()
    return {
      heavy: names(tokens.filter((token) => getComputedStyle(token.querySelector('.rim *')).strokeWidth === '9px')),
      back: names(tokens.filter((token) => getComputedStyle(token).opacity === '0.28')),
      dark: names([...take.querySelectorAll('.pill.name')].filter((pill) => getComputedStyle(pill.querySelector('rect:not(.drop)')).fillOpacity === '1')),
    }
  }))
  document.body.append(out, light)
  // The verdict of the page, in words at its top: what the first test asks of what is read above, so a browser no
  // test starts says by itself whether every picture is its drawing and has its light. Every picture, counted: a
  // page that found none of its pairs would have nothing wrong to say. A page that is served, and not opened from
  // its file, tells whoever serves it
  const wrong = [
    ...(sections.length === ${pairs.length} ? [] : [sections.length + ' pairs of drawings, not ${pairs.length}']),
    ...JSON.parse(out.textContent).filter(({ parts, apart, moves, differs }) => !(parts > 40 && apart < 1 && moves === 0 && differs >= 1)).map(({ name, at }) => name + ', ' + at + ' s'),
    ...(light.textContent === '${JSON.stringify(LIGHT)}' ? [] : ['the light, ' + light.textContent]),
  ]
  const verdict = document.createElement('h1')
  verdict.id = 'verdict'
  verdict.textContent = wrong.length ? 'Failed: ' + wrong.join('; ') : 'Passed: every picture is its drawing, and each is lit as it has to be'
  document.body.prepend(verdict)
  if (location.protocol !== 'file:') fetch('/verdict', { method: 'POST', body: verdict.textContent })
})`
  await Bun.write(
    `${CACHE}film.html`,
    `<!doctype html><meta charset="utf-8"><title>Tritone, a picture of a film beside the drawing that plays</title>
<style>body{margin:24px;font:12px/1.5 ui-monospace,monospace}section{display:grid;grid-template-columns:repeat(3,400px);gap:12px}h2{grid-column:1/-1;font:inherit}article svg{width:600px;height:auto}</style>
<body>${pairs.join('')}${lights}<script>${read}</script>`,
  )
  return pairs.length
}

test.skipIf(!chrome)(
  'film: the drawing of a step held at a second is that drawing, playing and paused there',
  async () => {
    const pairs = await page()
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
    const printed = await new Response(run.stdout).text()
    const found = / id="film">(.*?)<\/script>/s.exec(printed)?.[1]
    if (!found) throw new Error(`film.test.ts: ${chrome} did not give the page back`)
    const pictures: { name: string; at: number; parts: number; apart: number; moves: number; differs: number }[] =
      JSON.parse(found)
    expect(pictures).toHaveLength(pairs)
    for (const { name, at, parts, apart, moves, differs } of pictures) {
      const which = `${name}, ${at} s`
      // every part of the drawing is where it is in the drawing that plays, to within a pixel: a picture rests a
      // thousandth of a second past its second
      expect([which, parts > 40, apart < 1]).toEqual([which, true, true])
      // no clock moves it, and the picture of another second is another picture: the page reads what moves
      expect([which, moves, differs >= 1]).toEqual([which, 0, true])
    }
    // The picture of a step lights who plays and has the others stand back, and the first picture beside it, in the
    // same tree, has nobody lit: the rules of a picture are for its own drawing. And for each of the two drawings of
    // a picture where a step dissolves: the first step, ended, which `c` is not in yet, under the second, which starts
    expect(JSON.parse(/ id="light">(.*?)<\/script>/s.exec(printed)![1])).toEqual(LIGHT)
    // and the page says so itself, in the words another browser is read by
    expect(/ id="verdict">(.*?)<\/h1>/s.exec(printed)?.[1]).toStartWith('Passed')
  },
  30000,
)

test.skipIf(!firefox)(
  'film: Firefox draws the picture of a second as its drawing and lights it, as Chrome does',
  async () => {
    await page()
    // Firefox prints no page: it is served the page, which tells its verdict back
    const told = Promise.withResolvers<string>()
    const server = Bun.serve({
      port: 0,
      hostname: '127.0.0.1',
      async fetch(request) {
        if (request.method !== 'POST') return new Response(Bun.file(`${CACHE}film.html`))
        told.resolve(await request.text())
        return new Response()
      },
    })
    // Its own profile, as the Chrome above. It stays from one run to the next, and an older Firefox leaves at once on
    // the profile a newer one wrote, with nothing read, unless it is told it may open it
    mkdirSync(`${CACHE}firefox-film`, { recursive: true })
    const run = Bun.spawn(
      [
        firefox!,
        '--headless',
        '-no-remote',
        '--allow-downgrade',
        '-profile',
        `${CACHE}firefox-film`,
        `http://127.0.0.1:${server.port}/`,
      ],
      { stdout: 'ignore', stderr: 'ignore' },
    )
    try {
      // A Firefox that says nothing fails here, with its name, where a wait with no end would leave it open. The one
      // of the runner takes 16 seconds to start and say it, and a runner is several times slower one hour than the next
      const silent = Bun.sleep(100000).then(() => `${firefox} did not say its verdict`)
      // and one that could not start says so at once, with its code, and not after that wait
      const left = run.exited.then((code) => `${firefox} left with code ${code} before it said its verdict`)
      expect(await Promise.race([told.promise, silent, left])).toStartWith('Passed')
    } finally {
      run.kill()
      server.stop(true)
    }
  },
  120000,
)

// A machine with neither browser skips the two tests above. The page was then left as an earlier run wrote it, or
// was not there, and the one read in Safari before a release could be of another version, and say it passed
test('film: the page a browser reads is written at every run, with every pair of its drawings', async () => {
  expect(await page()).toBe(12)
})

test('film: the camera goes 5% of the frame at the most between two frames, at a change of step as anywhere else', async () => {
  for (const text of [stories.story, trails.trail]) {
    for (const frame of [LYING, UPRIGHT]) {
      // the middle of what the camera shows, across and up and down, as a part of what it shows
      const { goes } = moving(await reel(text, frame))
      expect(goes).toBeGreaterThan(0.005)
      expect(goes).toBeLessThanOrEqual(0.05)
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
  // And so is every card of a trail. The one of the station the walk leaves steps back at each step, and at the last
  // it is back as the step ends: the last picture is of the last hundredth of the clock of that step
  const trail = await film(trails.trail, LYING)
  const ending = trail.at(trail.seconds)
  expect(ending).toContain('dur="2.20s" begin="-2.190s"')
  expect(ending).toContain('values="1;1;0.4;0.4;0.4;0.4;1;1"')
  expect(ending).not.toContain('values="1;1;0.4;0.4"')
  expect(trail.at(trail.steps.at(-1)!.from - 0.5)).toContain('values="1;1;0.4;0.4"')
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
  expect(at(start + 2)).toMatch(/\.pill\.name\[data-name="[^"]+"\] rect\{fill:var\(--t-ink\);fill-opacity:1\}/)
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

test('film: the light comes on a contour a little at a time and on a name at once, and leaves while the step rests', async () => {
  const text =
    'story Three\na(server)[A]\nb(server)[B]\nc(server)[C]\nstep One\n  a -> b: go\n  b -> c: on\nstep Two\n  c -> a: back'
  const { steps, at } = await film(text, { ...LYING, lasts: [10] })
  const start = steps[0].from
  // The light of `b` through the half second it comes on in: its contour at every width from 5 to 9, and its name in
  // one of two pairs of colours, the ink on the paper as it is drawn or the paper on the ink. Never a mix of the
  // two, which is words of the colour of their patch halfway
  const coming = Array.from({ length: 17 }, (_, n) => at(start + (n - 8) / 30 + 1 / 60))
  // the rules a picture has for its light
  const light = (svg: string) => svg.match(/<g class="take [^"]*"><style>(.*?)<\/style>/s)![1]
  const widths = coming.map((svg) => Number(/data-actor="b"\] \.rim \*\{stroke-width:([\d.]+)/.exec(svg)?.[1] ?? 5))
  expect([widths[0], widths.at(-1), new Set(widths).size > 6]).toEqual([5, 9, true])
  expect(widths).toEqual([...widths].sort((one, other) => one - other))
  const named = '.pill.name[data-name="b"] rect{fill:var(--t-ink);fill-opacity:1}'
  expect(coming.map((svg) => svg.includes(named))).toEqual(widths.map((width) => width >= 7))
  for (const svg of coming) expect(light(svg)).not.toContain('color-mix')
  // A step of ten seconds, whose last message lands after 2.9: everyone who played is lit four seconds in, and
  // nobody eight seconds in. The light leaves on the clock of the step, as it does in a player
  expect(at(start + 4)).toMatch(/data-actor="c"\] \.rim \*\{stroke-width:9\.00\}/)
  expect(light(at(start + 8))).not.toMatch(/\.rim|\.pill\.name\[/)
  // and the step before is under the next, while it dissolves, as it was at that second: still lit
  const plain = await film(text, LYING)
  const two = plain.at(plain.steps[1].from + 0.05)
  expect(two.match(/<g class="take [^"]*">/g)).toHaveLength(2)
  expect(two.match(/data-actor="b"\] \.rim \*\{stroke-width:9\.00\}/g)).toHaveLength(1)
})

test('film: the rules of a picture are for its own drawing, and the shape by a station of a trail stands back for none', async () => {
  // Every rule of the light is nested in a class of the group it is written in, at a step and where two dissolve,
  // and the class is named after the step of the group, then after the rules, in two hashes. No `@scope`, under
  // which Firefox draws an actor that plays as the one before it of the same classes, which stands back
  const { steps, at } = await film(stories.story, LYING)
  for (const [second, ...takes] of [
    [0, 0],
    [steps[1].from + 0.05, 0, 1],
    [steps[1].from + 2, 1],
  ]) {
    const sheets = at(second).match(/<g class="take[^>]*><style>.*?<\/style>/gs)!
    const read = sheets.map((sheet) =>
      /^<g class="take (t(\d+)-[0-9a-z]+-[0-9a-z]+)"><style>\.take\.\1\{(.*)\}<\/style>$/s.exec(sheet),
    )
    // the two takes of a picture are of two steps, so they have two names whatever their rules are: a hash is
    // not the rules, and two that are lit differently once had one name, each lit by the rules of both
    expect(read.map((found) => Number(found?.[2]))).toEqual(takes)
    // and each rule is said of that group, `&` as a picture escapes it: none is a rule of the tree a picture is
    // put in
    for (const found of read)
      for (const rule of found![3].match(/[^{}]+(?=\{)/g) ?? [])
        expect(rule).toMatch(/^(\.tritone-story-scene )?&#38; /)
  }
  // Who stands back is a shape that says whose it is. The one by a station of a trail says nothing: its station
  // does, and how a station is shown from a step to the next is the trail's
  const trail = await film(trails.trail, LYING)
  const station = trail.at(trail.steps[1].from + 1)
  expect(station).toContain('&#38; :is(.token[data-actor],.pill.name):not(')
  expect(station).toMatch(/<g class="token"/)
  expect(station).not.toMatch(/<g class="token[^>]* data-actor=/)
})

test('film: a message on a long route stays in the frame all the way', async () => {
  // A route of twenty cells, there and back. A film plays a step 1.6 times as fast as its clock says, and its camera
  // follows as fast: at the pace of a player's it came after the message had left the frame. And it is held to the
  // message, so with a band kept clear at the top and at the foot the message is in neither, on the floor and flat
  const text = 'story Far\na(server)[A] at 0,0\nb(server)[B] at 20,0\nstep One\n  a -> b: go\n  b --> a: back'
  const story = parseStory(text)
  for (const frame of [{ frame: [1920, 1080] }, { frame: [1080, 1920] }, LYING, UPRIGHT] as const) {
    for (const model of [undefined, 'flat'] as const) {
      const drawn = { story, projection: model ? flat(tools) : isometric }
      const { nearest, seen } = running(await reel(text, { ...frame, model }), drawn)
      expect(seen).toBeGreaterThan(60)
      expect(nearest).toBeGreaterThan('clear' in frame ? 30 : 40)
    }
  }
})

// Two rounds that share nobody, from eight cells apart to forty. The second leaves from the edge of a card, past the
// foot of who sends it: half a card and its gap on a flat map. A camera held to the foot had the dot past the edge of
// the frame for a picture or two. Held to the route of the round that plays alone, it had the dot, and went to it in
// one picture where the first round lands further from there than the frame shows: 9% of the frame at eight cells,
// more than a whole frame at forty. Then two messages that play together far apart, after a round close by and
// before one: the camera had not opened for them in time, and one was past an edge for a few pictures. A test a
// story: together they took longer than a test may on the machine that checks a pull request
const apart = (far: number) =>
  `story P\na(server)[A] at 0,0\nb(server)[B] at 1,0\nc(server)[C] at ${far},0\nd(server)[D] at ${far + 1},0\nstep One\n`
for (const { name, text, alone } of [
  ...[8, 12, 20, 40].map((far) => ({
    name: `a round ${far} cells from the one before`,
    text: `${apart(far)}  a -> b: hi\n  c -> d: hi`,
    alone: true,
  })),
  {
    name: 'messages together 40 cells apart, after a round close by',
    text: `${apart(40)}  a -> b: hi\n  b --> a: back\n  and c -> d: hi`,
    alone: false,
  },
  {
    name: 'messages together 20 cells apart, before a round close by',
    text: `${apart(20)}  a -> b: hi\n  and c -> d: hi\n  d --> c: back`,
    alone: false,
  },
])
  test(`film: a frame that opens in time and never jumps holds ${name}`, async () => {
    const story = parseStory(text)
    for (const { frame, zoom, clear } of [LYING, UPRIGHT]) {
      const edge = 0.06 * Math.min(frame[0], frame[1] - clear[0] - clear[1])
      for (const model of [undefined, 'flat'] as const) {
        const made = await reel(text, { frame, zoom, clear, model })
        // What runs is 6% of the part of the frame left to the diagram from its edges, the shorter way, in every
        // picture: less a pixel, for a `viewBox` written to two digits
        const { nearest, seen, turns } = running(made, { story, projection: model ? flat(tools) : isometric })
        expect(seen).toBeGreaterThan(60)
        expect(nearest).toBeGreaterThan(edge - 1)
        // It is held to where the next round sets off from as this one lands, and where that is further apart than
        // it shows, it shows more: it opens in time and closes no faster, 5% in a picture, and with what it follows
        // besides, its middle goes under 8% of what it shows in a picture and it opens by under 10%
        const { goes, opens, closes } = moving(made)
        expect([goes < 0.08, opens < 0.1, closes < 0.06]).toEqual([true, true, true])
        // And no cut at the turn, which those most would let through under 8%: in the picture a round sets off in
        // alone, far from the one before, the camera goes no further than in the picture before it
        if (alone)
          expect(
            turns.map((n) => gone(made.box(n - 1), made.box(n)) <= gone(made.box(n - 2), made.box(n - 1))),
          ).toEqual([true])
      }
    }
  })

test('film: a message is in the frame from the picture it sets off in, whenever it leaves between two pictures', async () => {
  // Two messages that set off together twenty rows apart, after a step that lasts so long that the picture they
  // leave in is drawn between two of the times the camera is worked out at, the one before they leave and the one
  // after. Held to them from the second only, the camera was not there in that picture: with a foot of 1200 pixels
  // kept clear, the message that leaves lower down was 4 pixels under it, and with the bands of the upright frame it
  // was 13 pixels from the foot, where it is held 34
  const text =
    'story P\na(server)[A] at 0,0\nb(server)[B] at 1,0\nc(server)[C] at 0,20\nd(server)[D] at 1,20\nstep One\n  a -> b: first\nstep Two\n  a -> b: hi\n  and c -> d: hi'
  const drawn = { story: parseStory(text), projection: flat(tools) }
  for (const [clear, lasts] of [
    [[300, 1200], 3.9],
    [UPRIGHT.clear, 3.07],
  ] as const) {
    const { nearest, seen } = running(await reel(text, { ...UPRIGHT, clear, lasts: [lasts], model: 'flat' }), drawn)
    expect(seen).toBeGreaterThan(60)
    expect(nearest).toBeGreaterThan(0.06 * (1920 - clear[0] - clear[1]) - 1)
  }
})

test('film: what runs along a route is in the part of the frame left to the diagram in every picture, of every sample', async () => {
  // Every story of the samples, a flow at a time, and every trail, on the floor and flat, lying and upright with the
  // bands each keeps clear: a message on its way, and what walks in a trail, is in no band and past no side of the
  // frame in any picture, and no nearer either than 30 pixels. A camera that only followed lost it for a few
  // pictures: on a long route, where the shot went ahead of it, and around the end of a row of a chart
  const told = [
    ...Object.values(stories).map((text) => ({ text, road: false })),
    ...Object.values(trails).map((text) => ({ text, road: true })),
  ]
  let [films, pictures] = [0, 0]
  for (const { text, road } of told) {
    for (const model of [undefined, 'flat'] as const) {
      const drawn = road
        ? readTrail(text, !!model, { TritoneError, TONES }, tools)
        : { story: parseStory(text), projection: model ? flat(tools) : isometric }
      for (let flow = 0; flow < (drawn.story.flows?.length ?? 1); flow++) {
        for (const frame of [LYING, UPRIGHT]) {
          const { nearest, seen } = running(await reel(text, { ...frame, model, flow }), drawn)
          const said = [drawn.story.title, model, flow, frame.frame]
          expect([...said, Math.min(30, Math.floor(nearest))]).toEqual([...said, 30])
          films++
          pictures += seen
        }
      }
    }
  }
  // and that is many films, with something on its way in thousands of their pictures
  expect(films).toBeGreaterThan(100)
  expect(pictures).toBeGreaterThan(10000)
}, 120000)

test('film: what it is asked for with is read first, and is no other film’s to change', async () => {
  const text = 'story Asked\na(server)[A]\nb(server)[B]\nstep One\n  a -> b: go'
  // a frame with no room, a zoom and a step that are no number, more kept clear than the frame is tall: each is said
  // with what was given, before anything is worked out with it
  const refused = async (options: Partial<Parameters<typeof film>[1]>) =>
    (await film(text, { frame: [640, 360], ...options }).catch((error) => error)).message
  expect(await refused({ frame: [0, 360] })).toBe(
    'Tritone: the frame of a film is a width and a height over 0, not 0,360',
  )
  expect(await refused({ frame: [640, Infinity] })).toContain('the frame of a film')
  expect(await refused({ zoom: Number.NaN })).toBe('Tritone: the zoom of a film is a number over 0, not NaN')
  expect(await refused({ zoom: 0 })).toContain('the zoom of a film')
  expect(await refused({ clear: [180, 180] })).toBe(
    'Tritone: the top and the foot a film keeps clear are 0 or more, and less than the height of its frame together, not 180,180',
  )
  expect(await refused({ clear: [-1, 0] })).toContain('a film keeps clear are 0 or more')
  expect(await refused({ lasts: [Number.NaN] })).toBe('Tritone: a step of a film lasts a number of seconds, not NaN')
  expect(await refused({ lasts: [Infinity] })).toContain('a step of a film lasts')
  // of a trail as of a story, and a mistake of the options is no mistake of the text: it has no line
  const wrong = await film(trails.trail, { frame: [640, 360], zoom: -1 }).catch((error) => error)
  expect([wrong instanceof Error, wrong instanceof TritoneError]).toEqual([true, false])
  // a second that is no number is no second of the film
  const frame: [number, number] = [640, 360]
  const made = await film(text, { frame, clear: [0, 0], lasts: [0] })
  expect(() => made.at(Number.NaN)).toThrow('Tritone: a picture of a film is of a second, not NaN')
  // the list a page gave is the page's: changed, it changes no picture of the film
  const picture = made.at(1)
  frame[0] = 800
  expect(made.at(1)).toBe(picture)
  // and the colours a film answers are its own
  const other = await film(text, { frame })
  made.colours.light.paper = 'red'
  expect(other.colours.light.paper).toBe('#ffffff')
  expect((await film(text, { frame })).colours.light.paper).toBe('#ffffff')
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
    // Mermaid allows any sign in the id of a participant, and the light names an actor by its id in a rule of the
    // picture: a quote or a backslash stays inside the string it is written in, and ends neither it nor the sheet
    const [quote, slash] = ['a"]{}*{fill:red}</style>', 'b\\']
    const hostile = {
      ...db,
      getActorKeys: () => [quote, slash],
      getActors: () => new Map(),
      getMessages: () => [{ from: quote, to: slash, message: 'go', type: 0 }],
    }
    initialize({ mermaid: mermaid('sequence', hostile) })
    const lit = await film(text, LYING).then((made) => made.at(made.steps[0].from + 1))
    expect(lit).toContain('.token[data-actor="a\\&#34;]{}*{fill:red}&#60;/style&#62;"] .rim')
    expect(lit).toContain(':not([data-actor="b\\\\"],[data-name="b\\\\"])')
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

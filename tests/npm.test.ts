/**
 * The package as somebody who installs it gets it. `npm.ts` writes what is published, `npm pack` makes the archive of
 * it, and the archive is installed in an empty project in the folder of temporary files, where nothing of this
 * checkout is within reach: no `src`, no workspace, no `node_modules` but its own and the types of markdown-it. There
 * Node draws a story and answers a request for an image, TypeScript reads the declarations as a project of Node and as
 * one with a bundler, and a browser mounts a story from the files as they are, with nothing built: once from the entry
 * that fetches its parts when a text needs them, once from the one file that holds them all.
 *
 * It needs `node` and `npm`, and a Chrome for the last part: with none it is skipped, and the checks of a pull
 * request, which have them, fail without.
 */
import { expect, test } from 'bun:test'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { mkdir, mkdtemp, rm, symlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'

const ROOT = join(import.meta.dir, '..')
const OUT = join(ROOT, 'dist/npm')
const [node, npm] = ['node', 'npm'].map((name) => Bun.which(name))
const chrome =
  process.env.CHROME_PATH ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].find(existsSync) ??
  ['google-chrome', 'chromium', 'chromium-browser'].map((name) => Bun.which(name)).find(Boolean)
if (process.env.CI && !(node && npm && chrome)) throw new Error('npm.test.ts needs node, npm and a Chrome: CHROME_PATH')

const STORY = `story A cache in front of a database
app(service)[App]
db(database)[Orders DB] icon postgres
step Read
  app -> db: get user:42
  db --> app: found`

// What a project of Node does with the package: every entry, the three packs as JSON, an icon registered with one
// entry and drawn by another, a story of many steps, the pictures of a film, whose direction is a file fetched
// from the archive, and the two files that are read and not imported, the notices and a page
const USE = `import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import tritone, { detect, encode, film, registerIcons, render } from 'tritone'
import { advise, BEST } from 'tritone/advise'
import { highlight } from 'tritone/highlight'
import markdown from 'tritone/markdown-it'
import { handleSvg, iconsOf } from 'tritone/server'
import general from 'tritone/icons/general' with { type: 'json' }
import tech from 'tritone/icons/tech' with { type: 'json' }
import k8s from 'tritone/icons/k8s' with { type: 'json' }

const story = ${JSON.stringify(STORY)}
const where = (entry) => createRequire(import.meta.url).resolve(entry)
const before = (await render(story)).svg
registerIcons(tech)
const after = (await render(story)).svg
const flat = (await render(story, { model: 'flat' })).svg
const long = [
  'story Overview',
  ...Array.from({ length: 80 }, (_, i) => 'zone z' + i + '[Zone ' + i + ']\\na' + i + '[Node ' + i + '] at ' + (i % 10) * 3 + ',' + Math.floor(i / 10) * 3 + '\\nend'),
  ...Array.from({ length: 810 }, (_, i) => 'step Part ' + i + '\\nsay Part ' + i),
].join('\\n')
const answer = await handleSvg(new Request('https://example.org/svg/' + encode(story) + '.svg'))
const movie = await film(story, { frame: [640, 360] })
console.log(JSON.stringify({
  whole: typeof tritone.render,
  type: detect(story),
  svg: before.startsWith('<svg'),
  icon: [before.includes('tritone-icon-'), after.includes('tritone-icon-')],
  flat: flat.startsWith('<svg') && flat !== after,
  long: (await render(long)).svg.startsWith('<svg'),
  film: [movie.steps.length, movie.at(1).includes(' width="640" height="360"'), movie.at(1).includes('tritone-icon-')],
  advise: advise(story),
  best: BEST.actors,
  highlight: highlight(story).includes('<'),
  markdown: typeof markdown,
  server: [answer.status, answer.headers.get('content-type'), (await answer.text()).includes('tritone-icon-')],
  packs: [general.prefix, tech.prefix, k8s.prefix],
  named: (await iconsOf(story)).map((pack) => pack.prefix),
  notices: readFileSync(where('tritone/icons/general').replace(/general\\.json$/, 'NOTICES.txt'), 'utf8').length > 100,
  page: readFileSync(where('tritone/docs/README.md'), 'utf8').startsWith('#'),
  from: where('tritone'),
}))
`

// What a project of TypeScript writes against the declarations. The lines after \`@ts-expect-error\` are mistakes
// TypeScript has to see: with declarations it could not follow, everything would be \`any\`, and a mistake would pass.
// What \`mount\` gives is told apart by the checks the package exports, with no cast, and a type of the page's own may
// give nothing or anything
const TYPED = `import tritone, {
  type CanvasHandle,
  type ChoiceHandle,
  type Diagram,
  type Handle,
  hasCanvas,
  hasChoices,
  hasPositions,
  hasSelection,
  hasSteps,
  isHandle,
  type Model,
  type Options,
  mount,
  type PositionHandle,
  registerModel,
  render,
  type SelectionHandle,
  type SelectionSnapshot,
  type Snapshot,
  type StepHandle,
  type StepSnapshot,
} from 'tritone'
import { advise, MOST } from 'tritone/advise'
import { highlight } from 'tritone/highlight'
import markdown, { type MarkdownOptions } from 'tritone/markdown-it'
import { handleSvg, type Store } from 'tritone/server'
import general from 'tritone/icons/general' with { type: 'json' }
import MarkdownIt from 'markdown-it'

const options: Options = { model: 'flat', step: 1 }
const row: Model = (graph) => ({
  items: graph.nodes.map((node, i) => ({ kind: 'ball', layer: 0, at: [i, 0, 0], r: 0.4, node: node.id })),
  camera: { yaw: 20, pitch: 20 },
  yawRange: [-180, 180],
  pitchRange: [0, 45],
  fog: true,
})
registerModel('row', row)
export const picture: Promise<{ svg: string; type: string }> = render('story x', options)
export const lines: string[] = advise('story x')
export const most: number = MOST.actors
export const painted: string = highlight('story x')
export const answer: Promise<Response> = handleSvg(new Request('https://example.org/svg/x.svg'))
export const prefix: string = general.prefix
// the plugin on a real markdown-it, whose rules read more of a token than the plugin declares
export const md: MarkdownIt = new MarkdownIt().use(markdown, { host: 'https://d.example' })
md.use(markdown, { as: 'element' })
export { markdown, mount, tritone }
export type { Diagram, MarkdownOptions, Store }
export async function controls(host: HTMLElement, text: string): Promise<Handle | undefined> {
  const player = await mount(host, text, { canvas: true, controls: false })
  if (hasSteps(player)) player.show(player.step + 1)
  if (hasSteps(player)) player.hold(true)
  if (hasSteps(player)) {
    player.next()
    player.previous()
    player.replay()
    player.pause()
    player.play()
    player.stop()
    const first: number | undefined = player.flows[0]?.first
    const titles: readonly string[] = player.titles
    player.show(first ?? titles.length - 1)
  }
  if (hasSelection(player)) player.select('api')
  if (hasSelection(player)) player.select(0)
  if (hasSelection(player)) {
    // what is selected, a node by its id or a bar by its place, or none, and handed back as it is
    const selected: string | number | null = player.getSnapshot().selected
    player.select(selected)
    player.select(null)
  }
  if (hasCanvas(player)) {
    player.zoomIn()
    player.zoomOut()
    player.fit()
  }
  if (hasChoices(player) && player.getSnapshot().canSetMotion) player.setMotion(!player.getSnapshot().motion)
  if (hasChoices(player)) {
    player.setBare(true)
    player.setLinks(false)
  }
  if (hasPositions(player) && player.getSnapshot().canResetPositions) player.resetPositions()
  const either: StepHandle | SelectionHandle | undefined = hasSteps(player) || hasSelection(player) ? player : undefined
  const again = await mount(host, text, { view: isHandle(player) ? player.view : undefined })
  // the handle the second mount replaced: it lets nothing go, and the one after it holds the element
  if (isHandle(player)) player.destroy()
  return isHandle(again) ? again : either
}
// a button of the page that shows the whole drawing of whichever canvas it is handed
export const fitted = (player: CanvasHandle): void => player.fit()
// the row of a list beside a graph that says it is the one selected, from what its graph says
export const current = (id: string, { selected }: SelectionSnapshot): boolean => selected === id
// and one that says whether the words are put away, which it puts away or brings back
export const pressed = (player: ChoiceHandle): boolean => {
  const { bare, canSetBare } = player.getSnapshot()
  if (canSetBare) player.setBare(!bare)
  return bare
}
// and one that puts back the actors a reader dragged, while one stands elsewhere
export const putBack = (player: PositionHandle): boolean => {
  const { canResetPositions } = player.getSnapshot()
  if (canResetPositions) player.resetPositions()
  return canResetPositions
}
// what React asks of a store, as a page that follows a player with it hands them on
declare function useSyncExternalStore<T>(subscribe: (onChange: () => void) => () => void, getSnapshot: () => T): T
export function toolbar(player: Handle): string {
  const shown: Snapshot = useSyncExternalStore(player.subscribe, player.getSnapshot)
  const end: () => void = player.subscribe(() => {})
  end()
  if (!hasSteps(player)) return String(shown.step ?? '')
  const steps: StepSnapshot = player.getSnapshot()
  return \`\${steps.step + 1} of \${steps.steps}\${steps.hasNext ? ' →' : ''} \${steps.playback}\`
}
export const silent: Diagram = { id: 'silent', detect: () => false, render: async () => '', mount: async () => {} }
export const own: Diagram = { id: 'own', detect: () => false, render: async () => '', mount: async () => ({ own: 1 }) }
export async function guessed(host: HTMLElement) {
  const player = await mount(host, 'story x')
  // @ts-expect-error
  player.show(1)
  if (hasSelection(player)) {
    // @ts-expect-error
    player.show(1)
  }
  // @ts-expect-error
  if (isHandle(player)) player.next()
  // @ts-expect-error
  if (isHandle(player)) player.stop()
  // @ts-expect-error
  if (hasSteps(player)) player.fit()
  // @ts-expect-error
  if (hasCanvas(player)) player.setMotion(true)
  // @ts-expect-error
  if (hasCanvas(player)) player.select('api')
  // @ts-expect-error
  if (hasCanvas(player)) player.resetPositions()
  // @ts-expect-error
  if (hasSelection(player)) player.resetPositions()
  if (hasSteps(player)) {
    // @ts-expect-error
    player.titles.push('x')
    // @ts-expect-error
    player.flows[0].first = 2
    // @ts-expect-error
    player.select('api')
    // @ts-expect-error
    player.step = 2
    // @ts-expect-error
    player.getSnapshot().step = 2
  }
  if (isHandle(player)) {
    // @ts-expect-error
    const step: number = player.getSnapshot().step
  }
  // @ts-expect-error
  if (isHandle(player)) player.hold(true)
  // @ts-expect-error
  player.destroy()
}
// @ts-expect-error
export const wrong: number = highlight('story x')
`

// The examples of the pages for developers: each block of JavaScript or of TypeScript, with or without the name of its
// tab after the language, that imports the package, Node, Mermaid or markdown-it and nothing else. A block that
// imports a framework is read in a project of that framework, by hand, as `frameworks.md` says
const EXAMPLES = ['quick-start', 'controls', 'api', 'frameworks'].flatMap((name) =>
  [...readFileSync(join(ROOT, `docs/${name}.md`), 'utf8').matchAll(/^```(js|ts)(?: [^\n]*)?\n([\s\S]*?)^```/gm)]
    .map(([, language, code], index) => ({ file: `examples/${name}-${index + 1}.${language}`, language, code }))
    // an example of the package, and of nothing a framework or a tool of its own would have to bring
    .filter(({ code }) => {
      const from = [...code.matchAll(/(?:\bfrom|^import) '([^']+)'/gm)].map(([, from]) => from)
      return (
        from.some((name) => /^tritone(\/|$)/.test(name)) &&
        from.every((name) => /^(tritone(\/|$)|node:|mermaid$|markdown-it$)/.test(name))
      )
    }),
)

// What the examples are handed that the archive does not hold: Mermaid, which a page loads, and what `wrangler types`
// writes for a worker of Cloudflare with a namespace of KV bound as DIAGRAMS
const SHIMS = `declare module 'mermaid' {
  const mermaid: any
  export default mermaid
}
interface KVNamespace {
  get(key: string, type: 'arrayBuffer'): Promise<ArrayBuffer | null>
  put(key: string, value: ArrayBuffer | ArrayBufferView | string): Promise<void>
}
interface Env {
  DIAGRAMS: KVNamespace
}
interface ExportedHandler<E> {
  fetch?(request: Request, env: E): Response | Promise<Response>
}
`

// What a script of a page knows that the DOM of TypeScript does not, for the examples in JavaScript: the event a
// player sends its element, by its name. An example in TypeScript says it with a cast, as a project of its own would
const EVENTS = `interface HTMLElementEventMap {
  'tritone:move': CustomEvent<import('tritone').Moved>
}
`

// What a page does with the files of the package as they are: a story, the same flat, Mermaid text read by a stand-in
// for Mermaid, and a story with an icon of a pack fetched as JSON. After each, how many files of code the page has
// asked for so far
const page = (
  entry: string,
) => `<!doctype html><meta charset="utf-8"><title>Tritone from its archive</title><link rel="icon" href="data:,">
<body><div id="a"></div><div id="b"></div><div id="c" style="height:400px"></div><div id="d"></div>
<div id="e"></div><div id="f"></div><div id="g"></div><div id="h"></div><div id="i" class="ours" aria-label="Ours"></div><div id="j"></div>
<div id="k"></div>
<script type="module">
const out = {}
const asked = () => performance.getEntriesByType('resource').filter((entry) => entry.name.endsWith('.js')).length
try {
  const {
    defineElement,
    hasCanvas,
    hasChoices,
    hasPositions,
    hasSelection,
    hasSteps,
    initialize,
    isHandle,
    mount,
    registerDiagram,
    registerIcons,
    run,
  } = await import('./node_modules/tritone/dist/${entry}')
  // what a handle is, as the six checks say it: the player that drew it, and no guess from its text
  const handles = {}
  const said = (name, handle) =>
    (handles[name] = [
      isHandle(handle),
      hasSteps(handle),
      hasSelection(handle),
      hasCanvas(handle),
      hasChoices(handle),
      hasPositions(handle),
    ])
  const story = ${JSON.stringify(STORY)}
  said('story', await mount(document.querySelector('#a'), story))
  out.story = [document.querySelectorAll('#a [data-actor]').length, asked()]
  said('flat', await mount(document.querySelector('#b'), story, { model: 'flat' }))
  out.flat = [document.querySelectorAll('#b [data-actor]').length, asked()]
  const db = {
    getGroups: () => [{ id: 'aws', title: 'AWS' }],
    getServices: () => [{ id: 'fn', title: 'Resize', in: 'aws' }, { id: 'db', title: 'Orders DB', in: 'aws' }],
    getEdges: () => [{ lhsId: 'fn', rhsId: 'db' }],
  }
  // and of a sequence diagram, a participant each and a message between them, as Mermaid hands them over
  const sequence = {
    getActorKeys: () => ['app', 'api'],
    getActors: () => new Map([['app', { description: 'App' }], ['api', { description: 'API' }]]),
    getBoxes: () => [],
    getMessages: () => [{ from: 'app', to: 'api', message: 'get', type: 0 }],
    LINETYPE: { SOLID: 0, NOTE: 2 },
  }
  const read = (text) => (text.startsWith('sequenceDiagram') ? ['sequence', sequence] : ['architecture', db])
  initialize({
    mermaid: {
      parse: async (text) => ({ diagramType: read(text)[0] }),
      mermaidAPI: { getDiagramFromText: async (text) => ({ db: read(text)[1] }) },
    },
  })
  said('graph', await mount(document.querySelector('#c'), 'architecture-beta', { canvas: true, model: 'ring' }))
  out.graph = [document.querySelectorAll('#c svg [data-id]').length, asked()]
  registerIcons(await (await fetch('./node_modules/tritone/dist/icons/tech.json')).json())
  await mount(document.querySelector('#d'), story)
  out.icon = document.querySelector('#d').innerHTML.includes('tritone-icon-')
  const mapped = await mount(document.querySelector('#e'), 'architecture-beta', { model: 'flat' })
  said('map', mapped)
  const sequenced = await mount(document.querySelector('#f'), 'sequenceDiagram')
  said('sequence', sequenced)
  // the map selects a node as a graph in space does, and says which; a sequence diagram has no node to select
  const unselected = mapped.getSnapshot().selected
  mapped.select('db')
  out.selected = [unselected, mapped.getSnapshot().selected, 'select' in sequenced]
  const trail = 'trail Go\\nstart Here\\ngoal There\\nmilestone a[A]\\n  now\\nmilestone b[B]'
  const walked = await mount(document.querySelector('#g'), trail)
  said('trail', walked)
  // What a page builds its own controls from: the steps as the player has them, a message each and a station each.
  // A trail opens on the milestone marked now, goes on one step, stays at its goal, and opens on its start when the
  // page asks for that step; the map of a graph has no other step to go to
  const opened = walked.step
  walked.next()
  walked.next()
  walked.next()
  out.titled = [
    sequenced.titles,
    walked.titles,
    [opened, walked.step, (await mount(document.querySelector('#g'), trail, { step: 0 })).step],
    ['next' in mapped, 'titles' in mapped],
  ]
  // Pause, Play and Stop of a page, on the clock of the drawing, set at a quarter of a second: a sequence and a trail
  // held there, twice, played on from there, twice, then stopped at the start of their first step and played from it.
  // The map of a graph has none of them
  const transport = async (selector, text) => {
    const player = await mount(document.querySelector(selector), text)
    const svg = () => document.querySelector(selector + ' .tts-stage svg')
    const at = () => [player.step, player.getSnapshot().playback, svg().getCurrentTime(), svg().animationsPaused()]
    svg().setCurrentTime(0.25)
    return [player.pause, player.pause, player.play, player.play, player.stop, player.play].map((command) => {
      command()
      return at()
    })
  }
  out.transport = [
    await transport('#f', 'sequenceDiagram'),
    await transport('#g', trail),
    ['play' in mapped, 'stop' in mapped],
  ]
  // a type of the page that takes over the text of a story, and gives what the story player would
  registerDiagram({
    id: 'takeover',
    detect: (text) => text.startsWith('story Taken over'),
    render: async () => '<svg/>',
    mount: async () => ({ show() {}, step: 0, hold() {}, view: undefined }),
  })
  said('plugin', await mount(document.querySelector('#h'), 'story Taken over'))
  out.handles = handles

  // A story mounted over another: the handle it replaced lets nothing go, twice, and the one after it plays a step,
  // then lets the element go as the page had it, with its class and its label
  const ours = document.querySelector('#i')
  const replaced = await mount(ours, story)
  const after = await mount(ours, story + '\\nstep Write\\n  app -> db: save')
  replaced.destroy()
  replaced.destroy()
  after.show(1)
  out.destroyed = [after.step, ours.querySelectorAll('[data-actor]').length]
  after.destroy()
  out.destroyed.push([...ours.attributes].map((attribute) => attribute.name + '=' + attribute.value), ours.childElementCount)

  // A page follows a story: the same frozen snapshot read twice, one update for a step it shows, none once its
  // listener ended
  const watched = await mount(document.querySelector('#j'), story + '\\nstep Write\\n  app -> db: save')
  const first = watched.getSnapshot()
  const heard = []
  const stop = watched.subscribe(() => heard.push(watched.getSnapshot().step))
  watched.show(1)
  await new Promise((done) => setTimeout(done))
  stop()
  watched.show(0)
  await new Promise((done) => setTimeout(done))
  out.followed = [first === watched.getSnapshot() ? 'same' : 'new', Object.isFrozen(first), first.steps, heard]
  // the choices it offers in a page: every link at once, which the page sets, and neither Motion nor the scene alone
  const { canSetMotion, canSetBare, canSetLinks } = watched.getSnapshot()
  watched.setLinks(true)
  out.chosen = [hasChoices(watched), canSetMotion, canSetBare, canSetLinks, watched.getSnapshot().links]
  watched.destroy()
  // a canvas with no controls of its own, whose page puts the actors back: with none moved it offers nothing, and its
  // command sends nothing
  const framed = await mount(document.querySelector('#k'), story, { canvas: true, controls: false })
  let sent = 0
  document.querySelector('#k').addEventListener('tritone:move', () => sent++)
  const can = framed.getSnapshot().canResetPositions
  framed.resetPositions()
  out.positions = [hasPositions(framed), can, sent]
  framed.destroy()

  // Move the element before its first draw, then move the player itself and take it out and back.
  // Four steps leave room for a second listener to take a single press too far after reconnection.
  defineElement()
  const diagram = document.createElement('tritone-diagram')
  diagram.textContent = story + '\\nstep Write\\n  app -> db: save\\nstep Done\\n  db --> app: saved\\nstep Read again\\n  app -> db: get'
  const target = document.createElement('div')
  document.body.append(diagram, target)
  target.append(diagram)
  const turn = () => new Promise(resolve => setTimeout(resolve, 0))
  await turn()
  const player = diagram.firstElementChild
  const step = () => diagram.querySelector('[aria-current=step]')?.dataset.step
  const next = () => diagram.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
  next()
  document.body.append(diagram)
  await turn()
  out.moved = [player === diagram.firstElementChild, step()]
  diagram.remove()
  target.append(diagram)
  await turn()
  out.back = [player === diagram.firstElementChild, !!diagram.querySelector('[data-actor=app]'), step()]
  next()
  out.back.push(step())

  // A failed draw leaves its message on the element. Reconnecting does not read it as a new diagram. A page that calls
  // \`mount\` on the element takes it: its diagram stays there, out of the page and back.
  const failed = document.createElement('tritone-diagram')
  failed.textContent = 'story Broken\\na[A]\\na -> missing'
  document.body.append(failed)
  await turn()
  const message = failed.textContent
  target.append(failed)
  await turn()
  out.retry = [message.includes('is not declared'), failed.textContent === message]
  await mount(failed, story)
  out.retry.push(!!failed.querySelector('[data-actor=app]'))
  failed.remove()
  await turn()
  target.append(failed)
  await turn()
  out.retry.push(!!failed.querySelector('[data-actor=app]'))

  // An element in the page before its text, as Angular makes one: drawn once its text is written. Then taken away:
  // its player let go, and its text back. And a block run() drew, let go by the next run() once its page went
  const late = document.createElement('tritone-diagram')
  document.body.append(late)
  const written = late.appendChild(new Text(''))
  await turn()
  out.late = [late.childElementCount]
  written.data = story
  await turn()
  out.late.push(!!late.querySelector('[data-actor=app]'))
  late.remove()
  await turn()
  out.late.push(late.className, late.textContent === story)
  const block = Object.assign(document.createElement('pre'), { className: 'tritone', textContent: story })
  document.body.append(block)
  await run()
  out.swept = [!!block.querySelector('[data-actor=app]')]
  block.remove()
  await run()
  out.swept.push(block.dataset.processed ?? 'none', block.textContent === story)
  // a block run() drew that the page has called \`mount\` on since is the page's: run() leaves it
  document.body.append(block)
  await run()
  await mount(block, story)
  block.remove()
  await run()
  out.swept.push(!!block.querySelector('[data-actor=app]'))

  // A page that streams in, its element defined before the parser is there and its text in two pieces, a task apart:
  // nothing is drawn of the first, then the whole text
  const streamed = document.body.appendChild(document.createElement('iframe')).contentDocument
  streamed.open()
  await new Promise((ready) => {
    window.ready = ready
    streamed.write(
      '<script type="module" async>import { defineElement } from "/node_modules/tritone/dist/${entry}"; defineElement(); parent.ready()<\\/script>',
    )
  })
  const half = story.indexOf('step')
  streamed.write('<tritone-diagram>' + story.slice(0, half))
  await turn()
  out.streamed = [streamed.querySelector('tritone-diagram').childElementCount]
  streamed.write(story.slice(half) + '</tritone-diagram><p>')
  await turn()
  out.streamed.push(streamed.querySelectorAll('[data-actor]').length)
  streamed.close()
} catch (error) {
  out.error = String(error)
}
const result = document.createElement('pre')
result.id = 'result'
result.textContent = JSON.stringify(out)
document.body.append(result)
</script>`

type Seen = {
  story: number[]
  flat: number[]
  graph: number[]
  icon: boolean
  handles: Record<
    string,
    [handle: boolean, steps: boolean, selection: boolean, canvas: boolean, choices: boolean, positions: boolean]
  >
  chosen: boolean[]
  positions: [boolean, boolean, number]
  selected: (string | number | null | boolean)[]
  moved: [boolean, string]
  back: [boolean, boolean, string, string]
  retry: boolean[]
  late: [number, boolean, string, boolean]
  swept: [boolean, string, boolean, boolean]
  streamed: [number, number]
  destroyed: [number, number, string[], number]
  followed: [string, boolean, number, number[]]
  titled: [string[], string[], number[], boolean[]]
  transport: [[number, string, number, boolean][], [number, string, number, boolean][], boolean[]]
  error?: string
}

/** Runs a command and gives back what it wrote, or stops with what it said. */
function run(command: string[], cwd: string) {
  const done = Bun.spawnSync(command, { cwd, env: { ...process.env, npm_config_update_notifier: 'false' } })
  if (!done.success) throw new Error(`npm.test.ts: ${command.join(' ')}\n${done.stdout}${done.stderr}`)
  return done.stdout.toString()
}

async function install() {
  // a process of its own: inside `bun test`, Bun 1.3.9 loses files of the package as it bundles
  run([process.execPath, 'npm.ts'], ROOT)
  if (!node || !npm) return undefined
  const project = await mkdtemp(join(tmpdir(), 'tritone-npm-'))
  try {
    const [{ filename, files }] = JSON.parse(run([npm, 'pack', '--json', '--pack-destination', project], OUT))
    await Bun.write(join(project, 'package.json'), '{ "name": "consumer", "private": true, "type": "module" }\n')
    // from the archive alone: the package depends on nothing, so nothing is asked of a registry
    run([npm, 'install', '--offline', '--no-audit', '--no-fund', '--ignore-scripts', `./${filename}`], project)
    // the types a project that uses the plugin installs: this checkout's, a dev dependency, asked of no registry either
    await mkdir(join(project, 'node_modules/@types'))
    await symlink(join(ROOT, 'node_modules/@types/markdown-it'), join(project, 'node_modules/@types/markdown-it'))
    await Bun.write(join(project, 'use.mjs'), USE)
    const used = JSON.parse(run([node, 'use.mjs'], project))

    // TypeScript, the one of this checkout, on a project that resolves as Node does and on one with a bundler
    await Bun.write(join(project, 'use.ts'), TYPED)
    const tsc = Bun.resolveSync('typescript/bin/tsc', ROOT)
    const typed = [
      ['nodenext', 'nodenext'],
      ['esnext', 'bundler'],
    ].map(([module, moduleResolution]) => {
      const options = {
        compilerOptions: {
          module,
          moduleResolution,
          target: 'es2022',
          lib: ['es2022', 'dom', 'dom.iterable'],
          strict: true,
          // not part of `strict`, and in the settings `tsc --init` writes
          exactOptionalPropertyTypes: true,
          noEmit: true,
          // the declarations themselves are checked, not only what uses them
          skipLibCheck: false,
          resolveJsonModule: true,
          types: [],
        },
        files: ['use.ts'],
      }
      const config = `tsconfig.${moduleResolution}.json`
      writeFileSync(join(project, config), JSON.stringify(options))
      const checked = Bun.spawnSync([process.execPath, tsc, '-p', config], { cwd: project })
      return [moduleResolution, checked.stdout.toString() + checked.stderr.toString()]
    })

    // the examples of the pages, with a bundler: JavaScript as an editor checks it, with no type written, and
    // TypeScript as strict as the project above. Bun's types bring Node's, for an example that runs on a server
    for (const { file, code } of EXAMPLES) await Bun.write(join(project, file), code)
    await Bun.write(join(project, 'examples/shims.d.ts'), SHIMS)
    await Bun.write(join(project, 'examples/events.d.ts'), EVENTS)
    const examples = (['js', 'ts'] as const).map((language) => {
      const files = EXAMPLES.filter((example) => example.language === language).map((example) => example.file)
      const options = {
        compilerOptions: {
          module: 'esnext',
          moduleResolution: 'bundler',
          target: 'es2022',
          lib: ['es2022', 'dom', 'dom.iterable'],
          allowJs: true,
          checkJs: true,
          strict: language === 'ts',
          noEmit: true,
          skipLibCheck: true,
          resolveJsonModule: true,
          typeRoots: [join(ROOT, 'node_modules/@types')],
          types: ['bun'],
        },
        files: [...files, 'examples/shims.d.ts', ...(language === 'js' ? ['examples/events.d.ts'] : [])],
      }
      const config = `tsconfig.examples.${language}.json`
      writeFileSync(join(project, config), JSON.stringify(options))
      const checked = Bun.spawnSync([process.execPath, tsc, '-p', config], { cwd: project })
      return [language, files.length, checked.stdout.toString() + checked.stderr.toString()]
    })

    // a browser, on the files as they are installed, served from the project
    let seen: Record<string, Seen> | undefined
    if (chrome) {
      const server = Bun.serve({
        port: 0,
        fetch: async (request) => {
          const file = Bun.file(join(project, decodeURIComponent(new URL(request.url).pathname)))
          return (await file.exists()) ? new Response(file) : new Response('', { status: 404 })
        },
      })
      try {
        seen = {}
        for (const entry of ['index.js', 'tritone.js']) {
          await Bun.write(join(project, `${entry}.html`), page(entry))
          // not `run`: a command that is waited for holds this process, which is the one that serves the page
          const printing = Bun.spawn(
            [
              chrome,
              '--headless',
              '--disable-gpu',
              '--no-first-run',
              `--user-data-dir=${join(project, 'chrome')}`,
              ...(process.env.CI ? ['--no-sandbox'] : []),
              // the page is printed once its script has finished, and not at its first frame
              '--virtual-time-budget=20000',
              '--dump-dom',
              `${server.url}${entry}.html`,
            ],
            { cwd: project, stdout: 'pipe', stderr: 'ignore', timeout: 60_000 },
          )
          const printed = await new Response(printing.stdout).text()
          const result = /<pre id="result">(.*?)<\/pre>/s.exec(printed)?.[1]
          if (!result) throw new Error(`npm.test.ts: ${chrome} did not give the page of ${entry} back`)
          seen[entry] = JSON.parse(result.replace(/&quot;/g, '"').replace(/&amp;/g, '&'))
        }
      } finally {
        server.stop(true)
      }
    }
    return {
      files: (files as { path: string }[]).map((file) => file.path).sort(),
      used,
      typed,
      examples,
      seen,
      project,
    }
  } finally {
    await rm(project, { recursive: true, force: true })
  }
}

const installed = await install()
const check = test.skipIf(!installed)
const staged = (path: string) => readFileSync(join(OUT, path), 'utf8')

/** `entry` of the staged package: the files it loads at once, and the ones it fetches when a text needs them. */
function parts(entry: string) {
  const scan = new Bun.Transpiler({ loader: 'js' })
  const [now, later] = [new Set<string>(), new Set<string>()]
  const take = (path: string) => {
    if (now.has(path)) return
    now.add(path)
    for (const found of scan.scanImports(staged(path))) {
      const next = join(dirname(path), found.path)
      if (found.kind === 'dynamic-import') later.add(next)
      else take(next)
    }
  }
  take(`dist/${entry}`)
  return { now: [...now], later: [...later] }
}

test('the manifest that is published leads every entry of the checkout to a built file, and carries no tool', () => {
  const source = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'))
  const published = JSON.parse(staged('package.json'))
  // what says what the package is, as the checkout says it, then where its files are
  const said = ['name', 'version', 'description', 'license', 'keywords', 'homepage', 'repository', 'bugs', 'type']
  const carried = said.filter((key) => key in source)
  expect(Object.keys(published)).toEqual([...carried, 'main', 'types', 'exports'])
  for (const key of carried) expect([key, published[key]]).toEqual([key, source[key]])
  // every entry of the checkout, by the same name, then the one file and the manifest itself
  expect(Object.keys(published.exports)).toEqual([
    ...Object.keys(source.exports),
    './dist/tritone.js',
    './package.json',
  ])
  const files = Object.values(published.exports).flatMap((to) => (typeof to === 'string' ? [to] : Object.values(to!)))
  for (const file of files.filter((file) => !file.includes('*'))) {
    expect([file, existsSync(join(OUT, file))]).toEqual([file, true])
  }
  expect(JSON.stringify(published)).not.toContain('src/')
})

test('what `import()` fetched in the source is still fetched when a text needs it, and the one file holds it all', () => {
  // the graph pipeline, the ten models, the flat view, the trail pipeline and what directs a film wait behind
  // `tritone`, and the flat view and the trail pipeline behind the server
  const index = parts('index.js')
  expect(index.later).toHaveLength(14)
  expect(parts('server.js').later).toHaveLength(2)
  for (const entry of ['advise.js', 'highlight.js', 'markdown-it.js']) expect(parts(entry).later).toEqual([])
  expect(parts('tritone.js')).toEqual({ now: ['dist/tritone.js'], later: [] })
  // no file names a `require`: Bun writes its stand-in for one into a split build, which `npm.ts` takes out, since a
  // bundler that reads the package would be handed a `require` it cannot follow
  for (const file of new Bun.Glob('dist/*.js').scanSync(OUT))
    expect([file, /\brequire\b/.test(staged(file))]).toEqual([file, false])
  // the figures of the pages: the one file, and what a page of stories fetches of the entry and the files beside it
  const kB = (files: string[]) =>
    (files.reduce((sum, file) => sum + Bun.gzipSync(Buffer.from(staged(file)), { level: 9 }).length, 0) / 1000).toFixed(
      1,
    )
  const readme = readFileSync(join(ROOT, 'README.md'), 'utf8').replace(/\s+/g, ' ')
  const api = readFileSync(join(ROOT, 'docs/api.md'), 'utf8').replace(/\s+/g, ' ')
  expect(readme).toContain(`with every part inside it: ${kB(['dist/tritone.js'])} kB compressed, one request`)
  expect(api).toContain(`with every part inside it: ${kB(['dist/tritone.js'])} kB, one request`)
  expect(api).toContain(`A page of stories then fetches ${index.now.length} of them, ${kB(index.now)} kB in all`)
})

check(
  'the archive holds the built files, the packs with their notices, the pages and the licence, and nothing else',
  () => {
    const { files } = installed!
    const top = (file: string) => file.split('/')[0]
    expect([...new Set(files.map(top))]).toEqual([
      'CHANGELOG.md',
      'LICENSE',
      'README.md',
      'dist',
      'docs',
      'package.json',
    ])
    for (const file of [
      'dist/index.js',
      'dist/index.d.ts',
      'dist/server.js',
      'dist/server.d.ts',
      'dist/tritone.js',
      'dist/icons/general.json',
      'dist/icons/tech.json',
      'dist/icons/k8s.json',
      'dist/icons/NOTICES.txt',
      'docs/language.md',
      'docs/assets/place-an-order.svg',
    ]) {
      expect([file, files.includes(file)]).toEqual([file, true])
    }
    // no test, no page of a test, no source, no playground, no sample, no setting of a tool
    expect(
      files.filter(
        (file) =>
          /\.(test|cases)\.|\.ts$|playground|samples|tsconfig|biome|bun\.lock|\.github/.test(file) &&
          !file.endsWith('.d.ts'),
      ),
    ).toEqual([])
    expect(files.filter((file) => file.startsWith('dist/') && !/\.(js|d\.ts|json|txt)$/.test(file))).toEqual([])
  },
)

check('Node draws a story from the archive, floor and flat, and every other entry and pack loads', () => {
  const { used, project } = installed!
  expect(used).toEqual({
    whole: 'function',
    type: 'story',
    svg: true,
    // a pack registered with `tritone` is the one `tritone/server` draws with: one registry, whatever the entry
    icon: [false, true],
    flat: true,
    // 80 zones that stand still through 810 steps of words: the frame of the floor once handed every title of every
    // step to one `Math.max`, 129 600 arguments, which Bun takes and Node does not
    long: true,
    film: [1, true, true],
    advise: [],
    best: 8,
    highlight: true,
    markdown: 'function',
    server: [200, 'image/svg+xml; charset=utf-8', true],
    packs: ['lucide', 'logos', 'k8s'],
    named: ['logos'],
    notices: true,
    page: true,
    from: used.from,
  })
  // the installed copy, and no file of this checkout
  expect(used.from).toEndWith('node_modules/tritone/dist/index.js')
  expect(used.from).toContain(project.split('/').pop()!)
})

check('TypeScript reads the declarations, in a project of Node and in one with a bundler, and sees a mistake', () => {
  // no line at all: every import was followed, every declaration holds, and every mistake was expected
  expect(installed!.typed).toEqual([
    ['nodenext', ''],
    ['bundler', ''],
  ])
})

check(
  'every example of the pages for developers reads against the declarations, in JavaScript and in TypeScript',
  () => {
    // no line at all, for a number of blocks that says none was lost on the way
    const [[, js], [, ts]] = installed!.examples
    expect([js, ts].every((count) => (count as number) >= 3)).toBe(true)
    expect(installed!.examples.map(([language, , said]) => [language, said])).toEqual([
      ['js', ''],
      ['ts', ''],
    ])
  },
)

test.skipIf(!installed?.seen)(
  'a handle says what it can do: steps, a selection, a canvas, choices, positions or none',
  () => {
    for (const seen of Object.values(installed!.seen!)) {
      expect(seen.error).toBeUndefined()
      // one registry for the entry and the files it fetches: a graph in space is drawn by a file the page fetched later.
      // In a page a story of one step offers no choice; one of two, every link at once, which its page sets
      expect(seen.handles).toEqual({
        story: [true, true, false, false, false, false],
        flat: [true, true, false, false, false, false],
        graph: [true, false, true, true, false, false],
        map: [true, false, true, false, false, false],
        sequence: [true, true, false, false, false, false],
        trail: [true, true, false, false, false, false],
        plugin: [false, false, false, false, false, false],
      })
      expect(seen.chosen).toEqual([true, false, false, true, true])
      // a story as a canvas puts back the actors a reader dragged, which a page does too: nothing while none was
      expect(seen.positions).toEqual([true, false, 0])
      // the map of a graph selects as a graph in space does, and its snapshot says the node: a sequence has none
      expect(seen.selected).toEqual([null, 'db', false])
    }
  },
)

test.skipIf(!installed?.seen)('a page lets a diagram go, and the handle a later mount replaced lets nothing go', () => {
  for (const seen of Object.values(installed!.seen!)) {
    expect(seen.error).toBeUndefined()
    // the step the diagram after it plays and its two actors, then the element as the page wrote it, and empty
    expect(seen.destroyed).toEqual([1, 2, ['id=i', 'class=ours', 'aria-label=Ours'], 0])
  }
})

test.skipIf(!installed?.seen)(
  'a page builds its own controls of steps from the titles of a sequence and a trail',
  () => {
    for (const seen of Object.values(installed!.seen!)) {
      expect(seen.error).toBeUndefined()
      expect(seen.titled).toEqual([
        // the one message of the stand-in, and the start, each milestone and the goal of the trail
        ['get'],
        ['Start', 'A', 'B', 'Goal'],
        // opened on A, marked now; on to B, to the goal, and no further; then on the start, asked for
        [1, 3, 0],
        [false, false],
      ])
    }
  },
)

test.skipIf(!installed?.seen)(
  'a page pauses, plays and stops a sequence and a trail on the clock of their drawing, and a map has no such command',
  () => {
    for (const seen of Object.values(installed!.seen!)) {
      // the step, how it plays, the clock of the drawing and whether it is held: Pause twice, Play twice, Stop, Play
      const commands = (step: number): [number, string, number, boolean][] => [
        [step, 'paused', 0.25, true],
        [step, 'paused', 0.25, true],
        [step, 'playing', 0.25, false],
        [step, 'playing', 0.25, false],
        [0, 'paused', 0, true],
        [0, 'playing', 0, false],
      ]
      // the one step of the sequence, and the trail from A, marked now, to its start
      expect(seen.transport).toEqual([commands(0), commands(1), [false, false]])
    }
  },
)

test.skipIf(!installed?.seen)('a page follows a player: one update for a step it shows, none once it ended', () => {
  for (const seen of Object.values(installed!.seen!)) {
    expect(seen.error).toBeUndefined()
    // the snapshot read last is a new one, since the step changed; the first was frozen, and said two steps
    expect(seen.followed).toEqual(['new', true, 2, [1]])
  }
})

test.skipIf(!installed?.seen)('a custom element keeps its player and step when moved or reinserted', () => {
  for (const seen of Object.values(installed!.seen!)) {
    expect(seen.error).toBeUndefined()
    expect(seen.moved).toEqual([true, '1'])
    expect(seen.back).toEqual([true, true, '1', '2'])
  }
})

test.skipIf(!installed?.seen)('a custom element keeps an error on reconnection and accepts a new mount', () => {
  for (const seen of Object.values(installed!.seen!)) {
    expect(seen.error).toBeUndefined()
    expect(seen.retry).toEqual([true, true, true, true])
  }
})

test.skipIf(!installed?.seen)('a custom element draws a text written after it, and lets its player go with it', () => {
  for (const seen of Object.values(installed!.seen!)) {
    expect(seen.error).toBeUndefined()
    // nothing while it has no text, a story once it has, and once taken away no class of a player and its text back
    expect(seen.late).toEqual([0, true, '', true])
    // a block run() drew, and once its page went, no mark of run() and its text back; one the page drew in since stays
    expect(seen.swept).toEqual([true, 'none', true, true])
    // half a text waits for the rest, then both actors
    expect(seen.streamed).toEqual([0, 2])
  }
})

test.skipIf(!installed?.seen)(
  'a browser mounts a story from the installed files, and fetches the flat view and a model when asked',
  () => {
    const { 'index.js': split, 'tritone.js': one } = installed!.seen!
    // two actors on the floor and flat, two nodes in a ring, and an icon of a pack fetched as JSON
    for (const seen of [split, one]) {
      expect(seen.error).toBeUndefined()
      expect([seen.story[0], seen.flat[0], seen.graph[0], seen.icon]).toEqual([2, 2, 2, true])
    }
    // the entry and the files beside it that a story needs, then the flat view, then the pipeline and one model
    const [story, flat, graph] = [split.story[1], split.flat[1], split.graph[1]]
    expect(story).toBe(parts('index.js').now.length)
    expect(flat).toBeGreaterThan(story)
    expect(graph).toBeGreaterThan(flat + 1)
    // the one file is one request, whatever is drawn
    expect([one.story[1], one.flat[1], one.graph[1]]).toEqual([1, 1, 1])
  },
)

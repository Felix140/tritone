/**
 * The playground in a real browser, used as somebody who changes a model uses it. A model that passes its pure tests
 * may still be a file the page cannot fetch, a scene the widget cannot mount, or a canvas that does not come back
 * after a mistake in the text: only a browser with the real Mermaid says.
 *
 * The test starts the server as `pnpm run playground` starts it, opens its page in a headless Chrome, and drives it
 * over the port of the debugger, with a real mouse, real keys and a real wheel: every model on the four Mermaid texts
 * of `samples/`, then one diagram through a change of model, an edit, a mistake put right, a turn, a zoom and a
 * press on a node, a second scene with the model the page registers, and the layout in a wide window and a narrow one.
 *
 * With no Chrome on the machine it is skipped: `CHROME_PATH` names one. Its Chrome keeps its profile in
 * `node_modules/.cache/tritone/chrome-playground`.
 */
import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { graphs } from '../samples'

const ROOT = `${import.meta.dir}/..`
const CACHE = `${ROOT}/node_modules/.cache/tritone/`
const chrome =
  process.env.CHROME_PATH ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].find(existsSync) ??
  ['google-chrome', 'chromium', 'chromium-browser'].map((name) => Bun.which(name)).find(Boolean)
// a machine with no Chrome skips these; the one that checks every pull request must not
if (!chrome && process.env.CI) throw new Error('browser.test.ts: no Chrome to open the playground in. Set CHROME_PATH')

/** What a scene shows: the mistake over it, how many nodes of the text it draws, and whether it draws at all. */
type Shown = { error: string; nodes: number; drawn: boolean }
/** Where two parts of the page are: left, top, right, bottom, in pixels of the window. */
type Box = [left: number, top: number, right: number, bottom: number]
type Layout = { window: number[]; page: number[]; source: Box; scenes: Box[] }

// What the page is asked through `Runtime.evaluate`, defined there once: what a scene shows, a choice in a menu, a
// node a press at its middle lands on, and where the parts of the page are
const PAGE = `
window.shown = (i = 0) => {
  const preview = document.querySelectorAll('.preview')[i]
  const marks = preview.querySelectorAll('.scene svg [data-id], .scene svg [data-actor]')
  const error = preview.querySelector('.error')
  return {
    error: error.hidden ? '' : error.textContent,
    nodes: new Set(Array.from(marks, (mark) => mark.dataset.id ?? mark.dataset.actor)).size,
    drawn: !!preview.querySelector('.scene svg'),
  }
}
window.choose = (selector, value) => {
  const select = document.querySelector(selector)
  select.value = value
  select.dispatchEvent(new Event('change', { bubbles: true }))
}
window.target = () => {
  for (const node of document.querySelectorAll('.scene svg [data-id]')) {
    const box = node.getBoundingClientRect()
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]
    if (document.elementFromPoint(x, y)?.closest('[data-id]') === node) return { id: node.dataset.id, x, y }
  }
}
window.box = (element) => {
  const { left, top, right, bottom } = element.getBoundingClientRect()
  return [left, top, right, bottom].map(Math.round)
}
window.layout = () => ({
  window: [innerWidth, innerHeight],
  page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
  source: box(document.querySelector('#text')),
  scenes: Array.from(document.querySelectorAll('.preview:not([hidden]) .scene'), box),
})
window.where = (id) => box(document.querySelector('.scene svg [data-id="' + id + '"]'))
`

async function play(browser: string) {
  const server = Bun.spawn([process.execPath, 'playground/serve.ts'], {
    cwd: ROOT,
    env: { ...process.env, PORT: '0' },
    stdout: 'pipe',
    stderr: 'inherit',
  })
  // its own profile: a Chrome that is already open would take the page. Chrome writes there the port it listens on
  const profile = `${CACHE}chrome-playground`
  await rm(`${profile}/DevToolsActivePort`, { force: true })
  let run: Bun.Subprocess | undefined
  try {
    // the first line of the server says where it listens
    const { value } = await server.stdout.getReader().read()
    const address = /http:\/\/\S+/.exec(new TextDecoder().decode(value))![0]
    run = Bun.spawn(
      [
        browser,
        '--headless',
        '--disable-gpu',
        '--no-first-run',
        `--user-data-dir=${profile}`,
        // the runner of a pull request is a container, where the sandbox of Chrome cannot start; the page is ours
        ...(process.env.CI ? ['--no-sandbox'] : []),
        '--remote-debugging-port=0',
        address,
      ],
      { stdout: 'ignore', stderr: 'ignore' },
    )
    let port = ''
    for (let tries = 0; tries < 300 && !port; tries++) {
      await Bun.sleep(50)
      port = (
        await Bun.file(`${profile}/DevToolsActivePort`)
          .text()
          .catch(() => '')
      ).split('\n')[0]
    }
    const pages: { type: string; webSocketDebuggerUrl: string }[] = await (
      await fetch(`http://127.0.0.1:${port}/json`)
    ).json()
    const socket = new WebSocket(pages.find((page) => page.type === 'page')!.webSocketDebuggerUrl)
    await new Promise((done) => socket.addEventListener('open', done))

    let id = 0
    const send = (method: string, params: object = {}) =>
      new Promise<{ result?: { value?: unknown } }>((done) => {
        const mine = ++id
        const listen = (message: MessageEvent) => {
          const answer = JSON.parse(String(message.data))
          if (answer.id !== mine) return
          socket.removeEventListener('message', listen)
          done(answer.result)
        }
        socket.addEventListener('message', listen)
        socket.send(JSON.stringify({ id: mine, method, params }))
      })
    const read = async <T>(expression: string) =>
      (await send('Runtime.evaluate', { expression, returnByValue: true })).result?.value as T
    /** Waits for the drawing that answers the last change: the page says it is busy until then. */
    const settled = async () => {
      for (let tries = 0; tries < 300; tries++) {
        if ((await read("document.querySelector('main')?.ariaBusy")) === 'false') return
        await Bun.sleep(50)
      }
      throw new Error(`browser.test.ts: the playground at ${address} did not finish a drawing in 15 seconds`)
    }
    // a view a key, a wheel or a button sent somewhere gets there over a few frames
    const rest = () => Bun.sleep(500)
    const choose = async (selector: string, value: string) => {
      await read(`choose('${selector}', '${value}')`)
      await settled()
    }
    const mouse = (type: string, x: number, y: number, more: object = {}) =>
      send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...more })
    const press = async (x: number, y: number) => {
      await mouse('mousePressed', x, y)
      await mouse('mouseReleased', x, y)
    }
    const key = async (key: string, code: number) => {
      await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code: key, windowsVirtualKeyCode: code })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code })
    }
    const sized = async (width: number, height: number, mobile: boolean) => {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
      await rest()
    }

    await sized(1280, 900, false)
    await settled()
    await read(PAGE)
    const models = await read<string[]>(
      "Array.from(document.querySelector('.model').options, (option) => option.value)",
    )

    // every model on every Mermaid text of the samples: a flowchart that comes back on itself, groups three deep, an
    // architecture, a sankey
    const mounts: Record<string, Record<string, Shown>> = {}
    for (const sample of Object.keys(graphs)) {
      await choose('#sample', sample)
      mounts[sample] = {}
      for (const model of models) {
        await choose('.model', model)
        mounts[sample][model] = await read<Shown>('shown()')
      }
    }

    // one diagram, as it is worked on: the groups three deep, in a model and then in another
    await choose('#sample', 'nested')
    await choose('.model', 'city')
    const first = {
      text: await read<string>("document.querySelector('#text').value"),
      at: await read<Box>("where('db')"),
    }
    await choose('.model', 'ring')
    const switched = {
      kept: (await read<string>("document.querySelector('#text').value")) === first.text,
      moved: String(await read<Box>("where('db')")) !== String(first.at),
      shown: await read<Shown>('shown()'),
    }

    // an edit, typed at the end of the text: one more node
    await read(
      "(() => { const text = document.querySelector('#text'); text.focus(); text.setSelectionRange(text.value.length, text.value.length) })()",
    )
    await send('Input.insertText', { text: '  extra[Extra node] --> dns\n' })
    await settled()
    const edited = {
      shown: await read<Shown>('shown()'),
      there: await read<boolean>(`!!document.querySelector('.scene svg [data-id="extra"]')`),
    }
    // a mistake, an arrow that leads nowhere: Mermaid says it over the scene, and the last diagram stays under it
    const mistake = '  extra -->'
    await send('Input.insertText', { text: mistake })
    await settled()
    const broken = await read<Shown>('shown()')
    // put right with the keyboard, a character at a time
    for (const _ of mistake) await key('Backspace', 8)
    await settled()
    const mended = await read<Shown>('shown()')

    // a press on a node says its notes and its links beside the scene
    const node = (await read<{ id: string; x: number; y: number }>('target()'))!
    await press(node.x, node.y)
    await rest()
    const picked = {
      id: node.id,
      pressed: await read<string>(`document.querySelector('.scene svg [aria-pressed="true"]')?.dataset.id`),
      panel: await read<string>("document.querySelector('.scene .tritone-panel').textContent"),
    }
    // a drag on the paper turns the scene, and so do the arrow keys on its stage
    const stage = await read<Box>("box(document.querySelector('.scene .tritone-stage'))")
    const before = await read<Box>("where('users')")
    await mouse('mousePressed', stage[0] + 24, stage[1] + 24)
    await mouse('mouseMoved', stage[0] + 144, stage[1] + 44)
    await mouse('mouseReleased', stage[0] + 144, stage[1] + 44)
    await rest()
    const dragged = await read<Box>("where('users')")
    await read("document.querySelector('.scene .tritone-stage').focus()")
    for (let turn = 0; turn < 4; turn++) await key('ArrowLeft', 37)
    await rest()
    const turned = await read<Box>("where('users')")
    // Ctrl and the wheel, which is what a pinch on a trackpad sends, zoom on the pointer
    const wide = await read<number>("document.querySelector('.scene svg').viewBox.baseVal.width")
    const [x, y] = [(stage[0] + stage[2]) / 2, (stage[1] + stage[3]) / 2]
    await mouse('mouseWheel', x, y, { deltaX: 0, deltaY: -300, modifiers: 2 })
    await rest()
    const zoomed = await read<number>("document.querySelector('.scene svg').viewBox.baseVal.width")

    // a second scene, in the model of the page's own, beside the first
    const box = await read<Box>("box(document.querySelector('#compare'))")
    await press((box[0] + box[2]) / 2, (box[1] + box[3]) / 2)
    await settled()
    const compared = {
      models: await read<string[]>("Array.from(document.querySelectorAll('.model'), (model) => model.value)"),
      shown: [await read<Shown>('shown(0)'), await read<Shown>('shown(1)')],
      layout: await read<Layout>('layout()'),
    }

    // the same page in the window of a phone: one column, and a node still answers a press
    await sized(390, 844, true)
    const narrow = await read<Layout>('layout()')
    await read("document.querySelector('.scene').scrollIntoView()")
    const small = (await read<{ id: string; x: number; y: number }>('target()'))!
    await press(small.x, small.y)
    await rest()
    const tapped = {
      id: small.id,
      pressed: await read<string>(`document.querySelector('.scene svg [aria-pressed="true"]')?.dataset.id`),
    }
    return {
      models,
      mounts,
      switched,
      edited,
      broken,
      mended,
      picked,
      turns: [before, dragged, turned].map(String),
      zoom: [wide, zoomed],
      compared,
      narrow,
      tapped,
    }
  } finally {
    run?.kill()
    server.kill()
  }
}

const played = chrome ? await play(chrome) : undefined
const check = test.skipIf(!played)
// the nodes each text names
const NODES = { architecture: 6, cycle: 7, nested: 10, sankey: 9 }
const LABELS: Record<string, string> = {
  users: 'Users',
  dns: 'DNS',
  balancer: 'Load balancer',
  web1: 'Web 1',
  api1: 'API 1',
  web2: 'Web 2',
  api2: 'API 2',
  cache: 'Cache',
  db: 'Database',
  replica: 'Replica',
  extra: 'Extra node',
}

check('the menu of models is the list the library gives, with the model the page registers after it', () => {
  // asked of a process of its own: in this one another test may have registered a model of its own
  const names = Bun.spawnSync(
    [process.execPath, '-e', "import { modelNames } from './src/index.ts'; console.log(JSON.stringify(modelNames()))"],
    { cwd: ROOT },
  )
  expect(played!.models).toEqual([...JSON.parse(names.stdout.toString()), 'row'])
})

check('every model mounts on a flowchart with a loop, groups three deep, an architecture and a sankey', () => {
  for (const [sample, nodes] of Object.entries(NODES)) {
    for (const model of played!.models) {
      expect([sample, model, played!.mounts[sample][model]]).toEqual([sample, model, { error: '', nodes, drawn: true }])
    }
  }
})

check('another model draws the same text another way, and the text stays as it was', () => {
  expect(played!.switched).toEqual({ kept: true, moved: true, shown: { error: '', nodes: 10, drawn: true } })
})

check(
  'a node typed into the text is drawn, a mistake is said over the last diagram, and a text put right draws again',
  () => {
    expect(played!.edited).toEqual({ shown: { error: '', nodes: 11, drawn: true }, there: true })
    // the words are Mermaid's own; what is under them is the diagram of before the mistake
    expect(played!.broken.error).toMatch(/\S/)
    expect({ ...played!.broken, error: '' }).toEqual({ error: '', nodes: 11, drawn: true })
    expect(played!.mended).toEqual({ error: '', nodes: 11, drawn: true })
  },
)

check('a press on a node picks it, and the side says its name', () => {
  const { id, pressed, panel } = played!.picked
  expect(pressed).toBe(id)
  expect(panel).toContain(LABELS[id])
})

check('a drag on the paper and the arrow keys each turn the scene, and Ctrl with the wheel zooms in', () => {
  const [before, dragged, turned] = played!.turns
  expect(dragged).not.toBe(before)
  expect(turned).not.toBe(dragged)
  const [wide, zoomed] = played!.zoom
  expect(zoomed).toBeLessThan(wide)
})

check('a second scene draws the same text in the model the page registers, beside the first in a wide window', () => {
  const { models, shown, layout } = played!.compared
  expect(models).toEqual(['ring', 'row'])
  expect(shown).toEqual([
    { error: '', nodes: 11, drawn: true },
    { error: '', nodes: 11, drawn: true },
  ])
  const [first, second] = layout.scenes
  // the text, then a column a scene, and the page is the window: nothing of it scrolls
  expect(layout.source[2]).toBeLessThanOrEqual(first[0])
  expect(first[2]).toBeLessThanOrEqual(second[0])
  expect(first[3] - first[1]).toBeGreaterThan(400)
  expect(layout.page).toEqual(layout.window)
})

check('in the window of a phone the page is one column, each scene has a height, and a node answers a press', () => {
  const { window, page, source, scenes } = played!.narrow
  expect(page[0]).toBe(window[0])
  expect(scenes).toHaveLength(2)
  expect(source[3]).toBeLessThanOrEqual(scenes[0][1])
  expect(scenes[0][3]).toBeLessThanOrEqual(scenes[1][1])
  for (const [left, top, right, bottom] of scenes) {
    expect(right - left).toBeGreaterThan(300)
    expect(bottom - top).toBeGreaterThanOrEqual(320)
  }
  expect(played!.tapped.pressed).toBe(played!.tapped.id)
})

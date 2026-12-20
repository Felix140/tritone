/**
 * The playground in a real browser, used as somebody who changes a model uses it. A model that passes its pure tests
 * may still be a file the page cannot fetch, a scene the widget cannot mount, or a canvas that does not come back
 * after a mistake in the text: only a browser with the real Mermaid says.
 *
 * The test starts the server as `pnpm run playground` starts it, opens its page in a headless Chrome, and drives it
 * over the port of the debugger, with a real mouse, real keys and a real wheel. First a node pressed, and drags that
 * start above the scene, after a pan and on the node; then a node dragged in the last diagram that worked under a
 * mistake, which writes nothing, and in the text put right. Then the buttons beside the menu of samples, and a story:
 * its icons, its two views, a step kept through an edit and in the address, a mistake marked on its line, two scenes on
 * one step, the dark theme, and the same case opened again from its address, an emptied text too. Then the controls of
 * the page, asked for with the keyboard, which keep both scenes on one step, as a key and a command do, and a zoom in
 * its scene, through an edit and a reload, beside a Mermaid sequence, a graph and less motion. Then every model on
 * the five Mermaid texts of `samples/`, the sequence diagram among them, which every model plays as a story, and one
 * diagram through a change of model, an edit, a mistake put right, a turn, a zoom and a press on a node, a second scene
 * with the model the page registers, and the layout in a wide window and a narrow one.
 *
 * It reaches the page as a later end-to-end suite will. A control is found by its role and its accessible name, as
 * Chrome's accessibility tree says them, and one that is not there once, under one name, fails the test. A scene is
 * found by its `data-testid`, and what it shows is read from the `data-*` of its section and from the address. The
 * test waits for a drawing by `aria-busy` of the page's `main`, and for nothing else of the page.
 *
 * With no Chrome on the machine it is skipped: `CHROME_PATH` names one. Its Chrome keeps its profile in
 * `node_modules/.cache/tritone/chrome-playground`.
 */
import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import { graphs, stories, trails } from '../samples'
import { pack, unpack } from '../src/index'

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
/** What a scene says of itself on its section, and the step its player marks as the one on screen. */
type Told = { type: string; model: string; step?: string; current?: string }
/** The mistake under the text: whether the text is marked, what is said, and the line painted as the one it is on. */
type Mistaken = { invalid: string; said: string; line: number }
/** The address, the theme and the two checkboxes: what is left of a case when its page is opened again. */
type Case = { search: string; hash: string; theme: string; paper: string; dark: boolean; two: boolean }
/** Where two parts of the page are: left, top, right, bottom, in pixels of the window. */
type Box = [left: number, top: number, right: number, bottom: number]
/** The text and its painted copy: how wide and how tall each is, which is the same when they wrap alike. */
type Editor = { text: number[]; copy: number[] }
type Layout = { window: number[]; page: number[]; source: Box; scenes: Box[]; controls: Box[]; editor: Editor }

/** Every control and every part of the page a script names, by its role and its accessible name. */
const CONTROLS = [
  'combobox Sample',
  'button Previous sample',
  'button Next sample',
  'checkbox Dark theme',
  'checkbox Two scenes',
  'checkbox Page controls',
  'region Source',
  'textbox Diagram text',
  'region Scene',
  'combobox Model',
  'button Previous model',
  'button Next model',
  'combobox View',
  'region Second scene',
  'combobox Second model',
  'button Previous second model',
  'button Next second model',
  'combobox Second view',
]
/** The buttons of the controls of the page under a scene, drawn where its handle has them. */
const OWN = ['Back', 'Next', 'Replay', 'Play', 'Pause', 'Stop', 'Zoom out', 'Zoom in', 'Fit', 'Put the actors back']
/** Those of both scenes, by the names a script finds them by: those of the second scene say it. */
const BOTH = [...OWN, ...OWN.map((name) => `${name}, second scene`)]

// What the page is asked through `Runtime.evaluate`, defined there each time it is opened: a scene, what it shows and
// what it says of itself, the mistake under the text, what an address keeps, a node a press at its middle lands on,
// and where the parts of the page are
const PAGE = `
window.scene = (i = 0) => document.querySelector('[data-testid="' + (i ? 'second-scene' : 'scene') + '"]')
window.shown = (i = 0) => {
  const marks = scene(i).querySelectorAll('svg [data-id], svg [data-actor]')
  const error = scene(i).closest('section').querySelector('[role=alert]')
  return {
    error: error.hidden ? '' : error.textContent,
    nodes: new Set(Array.from(marks, (mark) => mark.dataset.id ?? mark.dataset.actor)).size,
    drawn: !!scene(i).querySelector('svg'),
  }
}
window.told = (i = 0) => ({
  ...scene(i).closest('section').dataset,
  current: scene(i).querySelector('[aria-current="step"]')?.dataset.step,
})
window.mistaken = () => {
  const text = document.querySelector('#text')
  const said = document.getElementById(text.getAttribute('aria-errormessage'))
  const lines = Array.from(document.querySelectorAll('[data-testid="paint"] > *'), (line) => line.matches('.bad'))
  return { invalid: text.ariaInvalid, said: said.hidden ? '' : said.textContent, line: lines.indexOf(true) + 1 }
}
window.kept = () => ({
  search: location.search,
  hash: location.hash,
  theme: document.documentElement.dataset.theme,
  paper: getComputedStyle(document.body).backgroundColor,
  dark: document.querySelector('#dark').checked,
  two: document.querySelector('#two').checked,
})
// a node of either scene: the first may be zoomed past every one of its own
window.target = () => {
  for (const node of document.querySelectorAll('[data-testid$="scene"] svg [data-id]')) {
    const box = node.getBoundingClientRect()
    const [x, y] = [box.left + box.width / 2, box.top + box.height / 2]
    if (document.elementFromPoint(x, y)?.closest('[data-id]') === node) return { id: node.dataset.id, x, y }
  }
}
window.box = (element) => {
  const { left, top, right, bottom } = element.getBoundingClientRect()
  return [left, top, right, bottom].map(Math.round)
}
window.layout = () => {
  const text = document.querySelector('#text')
  const copy = text.previousElementSibling
  return {
    window: [innerWidth, innerHeight],
    page: [document.documentElement.scrollWidth, document.documentElement.scrollHeight],
    source: box(text),
    scenes: [scene(0), scene(1)].filter((scene) => scene.offsetParent).map(box),
    // what a finger presses of each control: a button, or the label around a menu or a checkbox
    controls: Array.from(document.querySelectorAll(':is(header, .bar) :is(label, button)'))
      .filter((control) => control.offsetParent)
      .map(box),
    editor: { text: [text.clientWidth, text.scrollHeight], copy: [copy.clientWidth, copy.scrollHeight] },
  }
}
window.where = (id) => box(scene().querySelector('svg [data-id="' + id + '"]'))
// the text scrolled to its end, and how far under its last painted line the bottom of the textarea then is
window.scrolled = async () => {
  const text = document.querySelector('#text')
  text.scrollTop = text.scrollHeight
  // the copy follows at the frame after the one that scrolls
  for (let frame = 0; frame < 2; frame++) await new Promise(requestAnimationFrame)
  const last = document.querySelector('[data-testid="paint"]').lastElementChild
  return Math.round(text.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom)
}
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
    const send = <T = { result?: { value?: unknown } }>(method: string, params: object = {}) =>
      new Promise<T>((done) => {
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
    // a page that is being opened has nothing to ask yet, and gives no answer
    const read = async <T>(expression: string) =>
      (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true }))?.result?.value as T
    const until = async (expression: string) => {
      for (let tries = 0; tries < 300; tries++) {
        if (await read(expression)) return
        await Bun.sleep(50)
      }
      throw new Error(`browser.test.ts: the playground at ${address} did not finish a drawing in 15 seconds`)
    }
    /** Waits for the drawing that answers the last change: the page says it is busy until then. */
    const settled = () => until("document.querySelector('main')?.ariaBusy === 'false'")
    /** Waits for a page that has just been opened, which has none of the questions yet, and gives it them. */
    const fresh = async () => {
      await until("typeof shown === 'undefined' && document.querySelector('main')?.ariaBusy === 'false'")
      await read(PAGE)
    }
    // a view a key, a wheel or a button sent somewhere gets there over a few frames
    const rest = () => Bun.sleep(500)

    /** The parts of the page Chrome's accessibility tree gives this role and this name: `'button Next sample'`. */
    const named = async (control: string) => {
      const [role, name] = [control.slice(0, control.indexOf(' ')), control.slice(control.indexOf(' ') + 1)]
      const { root } = await send<{ root: { backendNodeId: number } }>('DOM.getDocument')
      const { nodes } = await send<{ nodes: { ignored: boolean; backendDOMNodeId: number }[] }>(
        'Accessibility.queryAXTree',
        { backendNodeId: root.backendNodeId, role, accessibleName: name },
      )
      return nodes.filter((node) => !node.ignored)
    }
    /** Calls a function, written as text, on the one part of the page that is this control. */
    const ask = async <T>(control: string, body: string, ...given: unknown[]) => {
      const found = await named(control)
      if (found.length !== 1) throw new Error(`browser.test.ts: ${found.length} parts of the page are "${control}"`)
      const { object } = await send<{ object: { objectId: string } }>('DOM.resolveNode', {
        backendNodeId: found[0].backendDOMNodeId,
      })
      const answer = await send('Runtime.callFunctionOn', {
        objectId: object.objectId,
        functionDeclaration: body,
        arguments: given.map((value) => ({ value })),
        returnByValue: true,
      })
      return answer.result?.value as T
    }
    /** Which of the controls a script names are in the page now, each once. */
    const reached = async (controls = CONTROLS) => {
      const there: string[] = []
      for (const control of controls) if ((await named(control)).length === 1) there.push(control)
      return there
    }
    const chosen = (menu: string) => ask<string>(`combobox ${menu}`, 'function () { return this.value }')
    const choose = async (menu: string, option: string) => {
      await ask(
        `combobox ${menu}`,
        "function (option) { this.value = option; this.dispatchEvent(new Event('change', { bubbles: true })) }",
        option,
      )
      await settled()
    }
    const mouse = (type: string, x: number, y: number, more: object = {}) =>
      send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...more })
    const press = async (x: number, y: number) => {
      await mouse('mousePressed', x, y)
      await mouse('mouseReleased', x, y)
    }
    /** A press of the real mouse at the middle of a control, and the drawing it asks for, when it asks for one. */
    const click = async (control: string) => {
      const [x, y] = await ask<number[]>(
        control,
        'function () { const box = this.getBoundingClientRect(); return [box.left + box.width / 2, box.top + box.height / 2] }',
      )
      await press(x, y)
      await settled()
    }
    const key = async (key: string, code: number) => {
      // A native button needs the character too for Enter to activate it, and a checkbox for Space.
      const down =
        key === 'Enter'
          ? { type: 'keyDown', text: '\r' }
          : key === ' '
            ? { type: 'keyDown', text: ' ' }
            : { type: 'rawKeyDown' }
      await send('Input.dispatchKeyEvent', { ...down, key, code: key, windowsVirtualKeyCode: code })
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code })
    }
    /** Types at the end of the text, as a keyboard does, and waits for the drawing. */
    const type = async (text: string) => {
      await ask(
        'textbox Diagram text',
        'function () { this.focus(); this.setSelectionRange(this.value.length, this.value.length) }',
      )
      await send('Input.insertText', { text })
      await settled()
    }
    const written = () => ask<string>('textbox Diagram text', 'function () { return this.value }')
    // what has the keyboard, by the name it was given or by the words of its label, which come before it
    const focused = () =>
      read<string>(
        "document.activeElement.ariaLabel ?? document.activeElement.labels?.[0]?.firstChild.textContent.trim() ?? ''",
      )
    const sized = async (width: number, height: number, mobile: boolean) => {
      await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
      await rest()
    }

    // a reader whose system is dark: the page opens light all the same, and says nothing in its address
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
    await sized(1280, 900, false)
    await fresh()
    const opened = { kept: await read<Case>('kept()'), reached: await reached() }

    // Click a node, then press in the strip above the scene and drag in. Only a fresh press on the node moves it.
    const firstNode = await read<{ x: number; y: number }>('target()')
    await press(firstNode.x, firstNode.y)
    await rest()
    const grabbed = await read<{ id: string; x: number; y: number }>('target()')
    const [left, topEdge, right] = await read<Box>('box(scene())')
    const above = topEdge - 8
    const centre = (left + right) / 2
    const source = await written()
    const viewBox = "scene().querySelector('svg').getAttribute('viewBox')"
    const initialView = await read<string>(viewBox)
    for (const start of ['outside', 'after pan', 'node']) {
      if (start === 'after pan') {
        // Leave the stage before a Shift drag captures the mouse. The next press starts outside.
        await mouse('mousePressed', centre, topEdge + 2, { modifiers: 8 })
        await mouse('mouseMoved', centre, above, { buttons: 1, modifiers: 8 })
        await mouse('mouseReleased', centre, above, { modifiers: 8 })
      }
      const y = start === 'node' ? grabbed.y : above
      await mouse('mousePressed', grabbed.x, y)
      await mouse('mouseMoved', grabbed.x + 60, grabbed.y, { buttons: 1 })
      await mouse('mouseReleased', grabbed.x + 60, grabbed.y)
      await settled()
      if (start === 'node') expect((await written()).split(`%% @${grabbed.id} at `)).toHaveLength(2)
      else {
        await rest()
        expect(await written()).toBe(source)
        expect(await read<string>(viewBox)).toBe(initialView)
      }
    }

    // The last diagram that worked, in sight under a mistake, is the drawing of an older text: what is dragged in it
    // is not written into the text as it is now. A story typed over a graph, with an actor of the name of one of its
    // nodes, keeps its whole cell and its mistake on line 3, and a Mermaid text with an arrow that leads nowhere keeps
    // a place for B the last diagram never had. Put right, the text is drawn again, and a drag writes its place
    const replace = async (text: string) => {
      await ask('textbox Diagram text', 'function () { this.focus(); this.select() }')
      await send('Input.insertText', { text })
      await settled()
    }
    const drag = async (id: string) => {
      const [left, top, right, bottom] = await read<Box>(`where('${id}')`)
      const [x, y] = [(left + right) / 2, (top + bottom) / 2]
      await mouse('mousePressed', x, y)
      await mouse('mouseMoved', x + 60, y + 20, { buttons: 1 })
      await mouse('mouseReleased', x + 60, y + 20)
      await settled()
      await rest()
      return written()
    }
    await replace('flowchart LR\nA --> B')
    const unfinished = 'story Demo\nA[A] at 5,2\nA -> C'
    await replace(unfinished)
    expect([await drag('A'), (await read<Mistaken>('mistaken()')).line, await read<Shown>('shown()')]).toEqual([
      unfinished,
      3,
      { error: '', nodes: 2, drawn: true },
    ])
    const placed = 'flowchart LR\nA --> B\n  %% @B at 0,2,0 in planes\nA -->'
    await replace(placed)
    expect(await drag('A')).toBe(placed)
    await replace(placed.slice(0, placed.lastIndexOf('\n')))
    expect(await drag('A')).toMatch(
      /^flowchart LR\nA --> B\n {2}%% @A at \S+ in planes\n {2}%% @B at 0,2,0 in planes\n$/,
    )
    // two moves before the drawing that answers the first, each with every place of the model as the widget sends
    // them: the scene shows the text with the first in it, and the second is written too
    const twice = `(() => {
      const move = (B) => scene().dispatchEvent(
        new CustomEvent('tritone:move', { detail: { id: 'B', at: { A: [1, 0, 0], B }, model: 'planes' } }),
      )
      move([0, 2, 0])
      move([0, 1, 0])
      return document.querySelector('#text').value
    })()`
    expect(await read<string>(twice)).toBe(
      'flowchart LR\nA --> B\n  %% @A at 1,0,0 in planes\n  %% @B at 0,1,0 in planes\n',
    )
    await settled()

    // Tab from a selected node or bar to its links. Escape removes the link that has the keyboard. The section of the
    // scene says what its graph says is selected: the id of the node, or the place of the bar
    const told = "scene().closest('section').dataset.selected"
    for (const [model, item] of [
      ['planes', '[data-id=A]'],
      ['matrix', '[data-bar]'],
    ]) {
      await choose('Model', model)
      const shape = `scene().querySelector('.tritone-stage ${item}')`
      await read(`${shape}.focus()`)
      await key('Enter', 13)
      expect(await read<string>(`${shape}.ariaPressed`)).toBe('true')
      expect(await read<string>(told)).toBe(await read<string>(`${shape}.dataset.id ?? ${shape}.dataset.bar`))
      for (let i = 0; i < 4 && (await focused()) !== 'to B'; i++) await key('Tab', 9)
      expect(await focused()).toBe('to B')
      await key('Escape', 27)
      expect(
        await read<[boolean, string, boolean]>(`[document.activeElement === ${shape}, ${shape}.ariaPressed,
        !!scene().querySelector('.tritone-panel .tritone-hint')]`),
      ).toEqual([true, 'false', true])
      expect(await read<string>(told)).toBeUndefined()
      await key('Enter', 13)
      await read("scene().querySelector('.tritone-panel [data-id=B]').focus()")
      if (model === 'planes') await key('Enter', 13)
      else await key(' ', 32)
      expect(await read<string[]>('[document.activeElement.dataset.id, document.activeElement.ariaPressed]')).toEqual([
        'B',
        'true',
      ])
      // a link of the panel selects the node at its other end, which the section says too
      expect(await read<string>(told)).toBe('B')
      // These controls stay in the page when the panel closes, so they keep the keyboard. The two that zoom are not
      // drawn where no pointer hovers, as on the runner of a pull request.
      const hovers = await read<boolean>("matchMedia('(hover: hover)').matches")
      for (const action of hovers ? ['fit', 'out', 'in'] : ['fit']) {
        const button = `scene().querySelector('[data-do=${action}]')`
        await read(`${button}.focus()`)
        await key('Escape', 27)
        expect(
          await read<boolean[]>(`[document.activeElement === ${button},
          !!scene().querySelector('.tritone-panel .tritone-hint')]`),
        ).toEqual([true, true])
        await read(`${shape}.focus()`)
        await key('Enter', 13)
        expect(await read<string>(`${shape}.ariaPressed`)).toBe('true')
      }
    }

    // Two cells alike, then a cell on somebody else's plate. The last map keeps its selection and both
    // the keyboard and the buttons beside it still pick nodes. A corrected text gives a new map.
    await choose('Model', 'flat')
    const grouped = 'flowchart LR\nsubgraph G\nA --> B\nend\nB --> C'
    await replace(grouped)
    const saved = `${grouped}\n%% @A at 0,0,0 in flat\n%% @B at 2,0,0 in flat`
    const selected = `scene().querySelector('[data-actor][aria-pressed=true]')?.dataset.actor`
    for (const [text, message] of [
      [saved.replace('2,0,0', '0,0,0'), 'both have flat cell'],
      [`${saved}\n%% @C at 1,0,0 in flat`, 'overlap'],
    ]) {
      await read("scene().querySelector('[data-actor=A]').focus()")
      await key('Enter', 13)
      await replace(text)
      const map = await read<Shown>('shown()')
      expect(map.error).toContain(message)
      expect([map.nodes, await read<string>(selected), await read<string>(told)]).toEqual([3, 'A', 'A'])
      await read("scene().querySelector('.tts-side [data-id=B]').click()")
      expect([await read<string>(selected), await read<string>(told)]).toEqual(['B', 'B'])
    }
    await replace(`${saved}\n%% @C at 3,0,0 in flat`)
    expect(await read<Shown>('shown()')).toEqual({ error: '', nodes: 3, drawn: true })
    expect([await read<string | undefined>(selected), await read<string | undefined>(told)]).toEqual([
      undefined,
      undefined,
    ])
    await choose('Model', 'planes')

    // the two buttons beside the menu of samples: before the first one is the last, and the button keeps the keyboard
    const names = [...Object.keys(graphs), ...Object.keys(stories), ...Object.keys(trails)]
    await choose('Sample', names[0])
    await click('button Previous sample')
    const before = { sample: await chosen('Sample'), focused: await focused() }
    await click('button Next sample')
    const after = await chosen('Sample')

    // a story with icons and two flows: on its floor, then flat, which is in the address
    await choose('Sample', 'release')
    const floor = {
      told: await read<Told>('told()'),
      icons: await read<number>("scene().querySelectorAll('svg use.icon').length"),
      search: await read<string>('location.search'),
    }
    await choose('View', 'flat')
    const flat = { told: await read<Told>('told()'), search: await read<string>('location.search') }
    // the next step, with the keyboard, on the player
    await read('scene().focus()')
    await key('ArrowRight', 39)
    const stepped = { told: await read<Told>('told()'), search: await read<string>('location.search') }
    // a mistake typed on a last line of its own: it is said under the text and marked on that line, the story of
    // before stays in the scene, on the step it was on
    const slip = '\n  nobody -> ci: nothing'
    await type(slip)
    const slipped = {
      mistaken: await read<Mistaken>('mistaken()'),
      lines: (await written()).split('\n').length,
      shown: await read<Shown>('shown()'),
      told: await read<Told>('told()'),
    }
    for (const _ of slip) await key('Backspace', 8)
    await settled()
    const righted = { mistaken: await read<Mistaken>('mistaken()'), told: await read<Told>('told()') }
    // a line of its own, which draws nothing: the text is no longer the sample's, and the address carries it
    await type('\n%% tried in the playground')
    // a second scene, on the floor beside the flat one: a step taken in one is the step of both
    await click('checkbox Two scenes')
    await choose('Second view', 'floor')
    const both = await reached()
    await read('scene().focus()')
    await key('ArrowRight', 39)
    const paired = [await read<Told>('told(0)'), await read<Told>('told(1)')]
    await click('checkbox Dark theme')
    const dark = {
      kept: await read<Case>('kept()'),
      scheme: await read<string>("getComputedStyle(scene()).getPropertyValue('--tritone-scheme')"),
      text: await written(),
    }
    // Tab leaves the text for the control after it
    await ask('textbox Diagram text', 'function () { this.focus() }')
    await key('Tab', 9)
    const tabbed = await focused()

    // the same address opened again is the same case: nothing of it is kept anywhere else
    await send('Page.reload')
    await fresh()
    const again = {
      kept: await read<Case>('kept()'),
      text: await written(),
      told: [await read<Told>('told(0)'), await read<Told>('told(1)')],
      sample: await chosen('Sample'),
    }
    // and the address with nothing in it is the page as it opens
    await send('Page.navigate', { url: address })
    await fresh()
    const bare = await read<Case>('kept()')

    // A graph has no step to give a trail, even when the second scene is a flat map. Once the reader
    // goes back to the start, that choice survives an edit and the address opens there too.
    const launch = 'trail Launch\nstart Start\ngoal Goal\nmilestone a[A]\n  now'
    for (const two of [false, true]) {
      if (two) {
        await choose('Sample', 'cycle')
        await click('checkbox Two scenes')
        await choose('Second model', 'flat')
      }
      const opening = async (step: string) => {
        expect(await read<string>("new URLSearchParams(location.search).get('step')")).toBe(step)
        for (const i of two ? [0, 1] : [0]) {
          expect(await read<Told>(`told(${i})`)).toEqual({
            type: 'story',
            model: i ? 'flat' : 'floor',
            step,
            current: step,
          })
        }
      }
      await replace(launch)
      await opening('1')
      await read('scene().focus()')
      await key('ArrowLeft', 37)
      await type('\n%% still at the start')
      await opening('0')
      await send('Page.reload')
      await fresh()
      await opening('0')

      // The first step of a story is a real choice, but it belongs to that story.
      await choose('Sample', 'release')
      await replace(launch)
      await opening('1')
    }

    // Both views of a Mermaid sequence follow the address and each other, even back to the first step.
    await send('Page.navigate', { url: `${address}?sample=sequence&scenes=2&model2=flat&step=2` })
    await fresh()
    expect(await read<string[]>('[told().current, told(1).current]')).toEqual(['2', '2'])
    expect(await read<string>('location.search')).toContain('step=2')
    await read('scene(1).focus()')
    await key('ArrowLeft', 37)
    expect(await read<string[]>('[told().current, told(1).current]')).toEqual(['1', '1'])
    expect(await read<string>('location.search')).toContain('step=1')
    await read(`scene().querySelector('[data-go="-1"]').click()`)
    expect(await read<string[]>('[told().current, told(1).current]')).toEqual(['0', '0'])
    expect(await read<string>('location.search')).not.toContain('step=')

    // Controls of the page, asked for with the keyboard: each scene has its own under it, and the player draws none. A
    // step taken with one of them, with a key on a player or with a command that is no step, is the step of both scenes
    // and of the address; a zoom stays in the scene it was asked of. The page hears each from the handle of its scene
    const owned = await (async () => {
      const own = async () => ({
        search: await read<string>('location.search'),
        steps: [await read<Told>('told(0)'), await read<Told>('told(1)')].map((told) => told.step),
        counts: await read<string[]>(`Array.from(document.querySelectorAll('.own > span'),
          (count) => count.offsetParent ? count.textContent : '')`),
        // the buttons in sight that say they have nothing to do now, by their names
        off: await read<string[]>(`Array.from(document.querySelectorAll('.own [aria-disabled=true]'))
          .filter((off) => off.offsetParent).map((off) => off.ariaLabel ?? off.textContent)`),
        // the row of steps of a player in sight, in either scene: a player with no control of its own draws none
        native: await read<number>(`Array.from(document.querySelectorAll('[data-testid$=scene] .tts-nav'))
          .filter((nav) => nav.getClientRects().length).length`),
        // the button of the page that has the keyboard, by its name
        focused: await read<string>(`document.activeElement.closest('.own')
          ? document.activeElement.ariaLabel ?? document.activeElement.textContent : ''`),
      })
      // what a check of a moment may hold: Play, Pause and Stop say what the step does, which goes on by the clock
      const settledOff = (off: string[]) => off.filter((name) => !/^(Play|Pause|Stop)\b/.test(name))
      await send('Page.navigate', { url: `${address}?sample=release&scenes=2` })
      await fresh()
      await ask('checkbox Page controls', 'function () { this.focus() }')
      await key(' ', 32)
      await settled()
      const opted = {
        checked: await ask<boolean>('checkbox Page controls', 'function () { return this.checked }'),
        keyboard: await ask<boolean>(
          'checkbox Page controls',
          'function () { return document.activeElement === this }',
        ),
        reached: await reached(BOTH.map((name) => `button ${name}`)),
        ...(await own()),
      }
      await click('button Next')
      const nexted = await own()
      await read('scene(1).focus()')
      await key('ArrowRight', 39)
      const keyed = await own()
      await click('button Stop, second scene')
      const stopped = await own()
      await click('button Play')
      const playing = await own()
      await click('button Pause')
      const paused = await own()
      const widths = "[scene(0), scene(1)].map((scene) => scene.querySelector('.tts-stage svg').viewBox.baseVal.width)"
      const whole = await read<number[]>(widths)
      await click('button Zoom in')
      await rest()
      const zoomed = await read<number[]>(widths)
      await click('button Fit')
      await rest()
      const fitted = await read<number[]>(widths)
      // drawn again from an edit, each scene has a new player, heard as the one before was
      await type('\n%% with the controls of the page')
      await click('button Next, second scene')
      const edited = await own()
      await send('Page.reload')
      await fresh()
      const reopened = {
        checked: await ask<boolean>('checkbox Page controls', 'function () { return this.checked }'),
        ...(await own()),
      }
      await ask('checkbox Page controls', 'function () { this.focus() }')
      await key(' ', 32)
      await settled()
      const restored = await own()
      // a Mermaid sequence plays as a story in both scenes, and its steps are heard so too
      await send('Page.navigate', { url: `${address}?sample=sequence&scenes=2&model2=flat&step=1&controls=page` })
      await fresh()
      const sequenced = [await own()]
      await click('button Back')
      sequenced.push(await own())
      // a graph has no step: a graph in space has the controls that frame it, and its map those and the one that puts
      // its nodes back
      await send('Page.navigate', { url: `${address}?sample=cycle&scenes=2&model2=flat&controls=page` })
      await fresh()
      const graphed = { reached: await reached(BOTH.map((name) => `button ${name}`)), ...(await own()) }
      // in the window of a phone, every control of the page is whole in it, and tall enough for a finger
      await send('Page.navigate', { url: `${address}?sample=release&scenes=2&controls=page` })
      await fresh()
      await sized(390, 844, true)
      const phone = await read<{ width: number; boxes: Box[] }>(
        `({ width: innerWidth, boxes: Array.from(document.querySelectorAll('.own button'))
          .filter((button) => button.offsetParent).map(box) })`,
      )
      await sized(1280, 900, false)
      // for a reader who asked for less motion nothing moves: nothing to play, to pause or to play again
      await send('Emulation.setEmulatedMedia', {
        features: [
          { name: 'prefers-color-scheme', value: 'dark' },
          { name: 'prefers-reduced-motion', value: 'reduce' },
        ],
      })
      await send('Page.reload')
      await fresh()
      const still = await own()
      await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] })
      return {
        opted: { ...opted, off: settledOff(opted.off) },
        nexted: { ...nexted, off: settledOff(nexted.off) },
        keyed: { ...keyed, off: settledOff(keyed.off) },
        stopped: { ...stopped, off: settledOff(stopped.off) },
        playing: playing.off.filter((name) => /^(Play|Pause)$/.test(name)),
        paused: paused.off.filter((name) => /^(Play|Pause)$/.test(name)),
        framed: [whole, zoomed, fitted],
        edited: { ...edited, off: settledOff(edited.off) },
        reopened: { ...reopened, off: settledOff(reopened.off) },
        restored,
        sequenced: sequenced.map(({ search, steps, counts }) => ({ search, steps, counts })),
        graphed,
        phone,
        still,
      }
    })()

    // An empty text is a case too. Loaded again with no edit the page is its sample; a text emptied is a `#` with
    // nothing after it, and loads again empty; a space is packed as any other text
    const reload = async () => {
      await send('Page.reload')
      await fresh()
      return { address: (await read<string>('location.href')).slice(address.length), text: await written() }
    }
    await send('Page.navigate', { url: `${address}?sample=story` })
    await fresh()
    const reloaded = [await reload()]
    await ask('textbox Diagram text', 'function () { this.focus(); this.select() }')
    await key('Backspace', 8)
    await settled()
    reloaded.push(await reload())
    await type(' ')
    reloaded.push(await reload())
    expect(reloaded).toEqual([
      { address: '?sample=story', text: stories.story },
      { address: '?sample=story#', text: '' },
      { address: '?sample=story#IA', text: ' ' },
    ])

    const models = await ask<string[]>(
      'combobox Model',
      'function () { return Array.from(this.options, (option) => option.value) }',
    )

    // every model on every Mermaid text of the samples: a flowchart that comes back on itself, groups three deep, an
    // architecture, a sankey, and a sequence diagram, which is a story whatever the model
    const mounts: Record<string, Record<string, Shown>> = {}
    for (const sample of Object.keys(graphs)) {
      await choose('Sample', sample)
      mounts[sample] = {}
      for (const model of models) {
        await choose('Model', model)
        mounts[sample][model] = await read<Shown>('shown()')
      }
    }

    // one diagram, as it is worked on: the groups three deep, in a model and then in another
    await choose('Sample', 'nested')
    await choose('Model', 'city')
    // a zoom is of the drawing it was made in: the same text in another model, and back, is whole again
    const width = () => read<number>("scene().querySelector('svg').viewBox.baseVal.width")
    const middle = await read<Box>("box(scene().querySelector('.tritone-stage'))")
    const whole = await width()
    await mouse('mouseWheel', (middle[0] + middle[2]) / 2, (middle[1] + middle[3]) / 2, {
      deltaX: 0,
      deltaY: -300,
      modifiers: 2,
    })
    await rest()
    const near = await width()
    await choose('Model', 'ring')
    await choose('Model', 'city')
    const framing = [whole, near, await width()]
    const first = { text: await written(), at: await read<Box>("where('db')") }
    await choose('Model', 'ring')
    const switched = {
      kept: (await written()) === first.text,
      moved: String(await read<Box>("where('db')")) !== String(first.at),
      shown: await read<Shown>('shown()'),
      told: await read<Told>('told()'),
      search: await read<string>('location.search'),
    }
    // the model after it in the menu, with the button beside it, and back
    await click('button Next model')
    const next = { model: await chosen('Model'), focused: await focused(), shown: await read<Shown>('shown()') }
    await click('button Previous model')

    // an edit, typed at the end of the text: one more node
    await type('  extra[Extra node] --> dns\n')
    const edited = {
      shown: await read<Shown>('shown()'),
      there: await read<boolean>(`!!scene().querySelector('svg [data-id="extra"]')`),
      carried: (await unpack((await read<string>('location.hash')).slice(1))) === (await written()),
    }
    // a mistake, an arrow that leads nowhere: Mermaid says it over the scene, and the last diagram stays under it
    const mistake = '  extra -->'
    await type(mistake)
    const broken = { shown: await read<Shown>('shown()'), mistaken: await read<Mistaken>('mistaken()') }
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
      pressed: await read<string>(`document.querySelector('[data-testid$="scene"] [aria-pressed="true"]')?.dataset.id`),
      panel: await read<string>("scene().querySelector('.tritone-panel').textContent"),
      told: await read<string>(told),
    }
    // a drag on the paper turns the scene, and so do the arrow keys on its stage
    const stage = await read<Box>("box(scene().querySelector('.tritone-stage'))")
    const start = await read<Box>("where('users')")
    await mouse('mousePressed', stage[0] + 24, stage[1] + 24)
    await mouse('mouseMoved', stage[0] + 144, stage[1] + 44)
    await mouse('mouseReleased', stage[0] + 144, stage[1] + 44)
    await rest()
    const dragged = await read<Box>("where('users')")
    await read("scene().querySelector('.tritone-stage').focus()")
    for (let turn = 0; turn < 4; turn++) await key('ArrowLeft', 37)
    await rest()
    const turned = await read<Box>("where('users')")
    // Ctrl and the wheel, which is what a pinch on a trackpad sends, zoom on the pointer
    const wide = await width()
    const [x, y] = [(stage[0] + stage[2]) / 2, (stage[1] + stage[3]) / 2]
    await mouse('mouseWheel', x, y, { deltaX: 0, deltaY: -300, modifiers: 2 })
    await rest()
    const zoomed = await width()

    // a second scene, in the model of the page's own, beside the first
    await click('checkbox Two scenes')
    const compared = {
      models: [await chosen('Model'), await chosen('Second model')],
      shown: [await read<Shown>('shown(0)'), await read<Shown>('shown(1)')],
      layout: await read<Layout>('layout()'),
      search: await read<string>('location.search'),
    }

    // the same page in the window of a phone: one column, the text under its painted copy to its last line, and a
    // node still answers a press
    await sized(390, 844, true)
    const narrow = { layout: await read<Layout>('layout()'), under: await read<number>('scrolled()') }
    await read('scene().scrollIntoView()')
    const small = (await read<{ id: string; x: number; y: number }>('target()'))!
    await press(small.x, small.y)
    await rest()
    const tapped = {
      id: small.id,
      pressed: await read<string>(`document.querySelector('[data-testid$="scene"] [aria-pressed="true"]')?.dataset.id`),
    }
    // Let Chrome take a vertical gesture on a node to scroll the page after the first few pixels of a drag.
    await send('Page.navigate', { url: `${address}?sample=cycle` })
    await fresh()
    await send('Emulation.setTouchEmulationEnabled', { enabled: true })
    await read("scene().querySelector('svg [data-id]').scrollIntoView({ block: 'center' })")
    const finger = await read<{ x: number; y: number }>('target()')
    const top = await read<number>('scrollY')
    const original = await written()
    for (let dy = 0; dy <= 72; dy += 4) {
      await send('Input.dispatchTouchEvent', {
        type: dy ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: finger.x, y: finger.y + dy, id: 1 }],
      })
    }
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await until(`scrollY < ${top}`)
    await settled()
    expect(await written()).toBe(original)
    await send('Emulation.setTouchEmulationEnabled', { enabled: false })

    // The trail as a presenter sees it, then in a phone canvas. Measure the actual type and its footprint in
    // Chrome, including the registered icons. A resize keeps the step and puts the current leg in reading range.
    await send('Page.navigate', { url: `${address}?sample=trail` })
    await sized(1280, 900, false)
    await fresh()
    expect((await read<Told>('told()')).current).toBe('3')
    // A station is a step, the start among them, and the player shows no metrics: a card says its own. The title is
    // level with the controls, and the scene starts under both
    const laid = `(() => {
      const [head, ctl, stage] = ['.tts-head', '.tts-ctl', '.tts-stage'].map(part => scene().querySelector(part).getBoundingClientRect())
      return [scene().querySelectorAll('[data-step]').length, scene().querySelectorAll('.tts-chips li').length,
        head.top < ctl.bottom && head.right < ctl.left && stage.top >= Math.max(head.bottom, ctl.bottom)]
    })()`
    expect(await read<unknown[]>(laid)).toEqual([7, 0, true])
    const clear = `(() => {
      const boxes = Array.from(scene().querySelectorAll('.callout'), el => el.getBoundingClientRect())
      const collides = boxes.some((a,i) => boxes.slice(i+1).some(b =>
        a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom))
      return boxes.length === 7 && !collides
    })()`
    expect(await read<boolean>(clear)).toBe(true)
    await choose('View', 'flat')
    expect(await read<boolean>(clear)).toBe(true)
    const columns = "new Set([...scene().querySelectorAll('.stop')].map(el => el.getAttribute('cx'))).size"
    expect(await read<number>(columns)).toBeGreaterThan(1)
    await sized(390, 844, true)
    expect(await read<number>(columns)).toBe(1)
    expect(await read<boolean>(clear)).toBe(true)
    expect((await read<Told>('told()')).current).toBe('3')
    const line = "scene().querySelector('.detail').getScreenCTM().a * 17"
    expect(await read<number>(line)).toBeGreaterThan(11)
    await read('scene().focus()')
    await key('ArrowLeft', 37)
    expect((await read<Told>('told()')).current).toBe('2')
    // Back at the start, where nobody takes part, the stage shows the start alone, its words as large: the whole
    // column in the window of a phone would have them too small to read
    for (let press = 0; press < 2; press++) await key('ArrowLeft', 37)
    await rest()
    expect([(await read<Told>('told()')).current, (await read<number>(line)) > 11]).toEqual(['0', true])
    await sized(1280, 900, false)
    expect(await read<number>(columns)).toBeGreaterThan(1)
    // Under Motion a step is a slide. The first is the start, where nothing walks: its card alone, and the camera on
    // it, the drawing far larger than whole. The stations ahead of a walk are their stops alone, and the camera
    // rides to the station the walk lands at, until its title is far larger than in the whole drawing. The last
    // step ends the talk, and the camera stays on it: seconds after the walk has landed the title is as large, and
    // the cards of the other stations still stand back.
    await choose('View', 'floor')
    const title = `scene().querySelector('[data-actor="beta"] .subject').getBoundingClientRect().height`
    const drawn = await read<number>(title)
    const close = "scene().querySelector('.tts-stage svg').getScreenCTM().a"
    const fitted = await read<number>(close)
    await click('button Motion')
    await click('button Step 1: Start')
    await until(`scene().querySelectorAll('.callout').length === 1 && ${close} > ${fitted} * 1.5`)
    expect((await read<Told>('told()')).current).toBe('0')
    for (let press = 0; press < 3; press++) await key('ArrowRight', 39)
    await until("scene().querySelectorAll('.callout').length === 4")
    expect((await read<Told>('told()')).current).toBe('3')
    await until(`${title} > ${drawn} * 1.5`)
    expect(await read<number>("scene().querySelectorAll('.station.rest').length")).toBe(5)
    for (let press = 0; press < 3; press++) await key('ArrowRight', 39)
    await until("scene().querySelectorAll('.spark').length === 14")
    expect((await read<Told>('told()')).current).toBe('6')
    await until("scene().querySelector('.tts-stage svg').getCurrentTime() > 4")
    expect(await read<number>(title)).toBeGreaterThan(drawn * 1.5)
    expect(await read<string>("getComputedStyle(scene().querySelector('.station.rest .callout')).opacity")).toBe('0.4')
    await click('button Motion')
    expect(await read<number>("scene().querySelectorAll('.callout').length")).toBe(7)
    // In a wide window the short trail has its cards: a line of one is still read. In the window of a 14-inch
    // laptop it would have them too small to read, and so would the long one, so the stage is far: each station
    // shows its sign, its number and its title, in place of its card, and a zoom brings the cards back. The whole
    // player is in its scene, with nothing to scroll to, and no narration is shown under the road: the words of the
    // step are in a box of one pixel, which a screen reader is still told.
    const shows = `['.callout', '.sign'].map(part => getComputedStyle(scene().querySelector('.station ' + part)).opacity).join()`
    const far = "scene().querySelector('.tts-stage').classList.contains('far')"
    await sized(1800, 900, false)
    expect([await read<boolean>(far), await read<string>(shows)]).toEqual([false, '1,0'])
    await sized(1512, 817, false)
    await until(`${far} && ${shows} === '0,1'`)
    await send('Page.navigate', { url: `${address}?sample=roadmap` })
    await fresh()
    await until(`${far} && ${shows} === '0,1'`)
    expect(await read<number>("scene().querySelectorAll('.sign').length")).toBe(14)
    const fits = `(() => {
      const [side, keys] = ['.tts-side', '.tts-keys'].map(part => scene().querySelector(part).getBoundingClientRect())
      return [scene().scrollHeight <= scene().clientHeight, keys.bottom <= innerHeight, side.width * side.height <= 1,
        scene().querySelector('.tts-side [aria-live]').textContent]
    })()`
    const said = 'This is where we are today. One depot each, a review every week, and 9,000 routes a night.'
    expect(await read<unknown[]>(fits)).toEqual([true, true, true, `Step 7 / 14Private beta${said}`])
    // with the keys: the two buttons that zoom are not drawn where no pointer hovers
    await read('scene().focus()')
    for (let press = 0; press < 4; press++) await key('+', 187)
    await until(`!${far} && ${shows} === '1,0'`)
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
    await choose('View', 'floor')
    expect(await read<number>("scene().querySelectorAll('animate, animateMotion, animateTransform').length")).toBe(0)

    // Every word a trail writes on a colour reads at 4.5:1 or more on it, on the floor and in a chart, in the light
    // theme and in the dark, in a phase of each of the six colours: each badge of a card, the risk and the initials of
    // its owner among them, its title on its tab, its number on its card, on its sign from far and on its stop in a
    // chart, and the words marked on its lines, in what is said at it too. Each colour is read in sRGB, as a canvas
    // paints it: the browser gives a mix as `color(srgb …)` and the colour of a station as `oklch(…)`. Words are
    // painted over their patch as much as their fill-opacity and their opacity say: what is said is in a lighter ink.
    // WCAG works out the contrast of two.
    const colours = ['sky', 'amber', 'lilac', 'mint', 'coral', 'sand']
    const coloured = await pack(`trail Words on colour
start Here
goal There
${colours
  .map(
    (tone) => `phase ${tone}[A phase in ${tone}] in ${tone}
  milestone in-${tone}[A milestone in ${tone}]
    by May
    tag A tag
    - An item, ==marked==
    risk A risk, ==marked==
    say What is said, ==marked== here.
    set Done = 1
    owner Somebody Else
end`,
  )
  .join('\n')}
milestone alone[A milestone of no phase]
  owner Nobody
  now
`)
    const painted = `(() => {
      const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
      // A part is painted as much as its fill-opacity and its opacity say. A colour the canvas does not take leaves the
      // one it had: set after black and after white, it has to read back the same.
      const paint = (part) => {
        const { fill, fillOpacity, opacity } = getComputedStyle(part)
        const taken = ['#000', '#fff'].map((before) => {
          pen.fillStyle = before
          pen.fillStyle = fill
          return pen.fillStyle
        })
        pen.globalAlpha = fillOpacity * opacity
        pen.fillRect(0, 0, 1, 1)
        pen.globalAlpha = 1
        return taken[0] === taken[1]
      }
      // words over their patch, which shows through them
      const srgb = (part, under) => {
        pen.clearRect(0, 0, 1, 1)
        return (!under || paint(under)) && paint(part) ? Array.from(pen.getImageData(0, 0, 1, 1).data.slice(0, 3)) : null
      }
      const pairs = []
      const pair = (part, patch, words) => {
        const tone = Array.from(patch.closest('.station').classList).find((name) => name.startsWith('k-'))
        pairs.push({ what: part + ' ' + tone, patch: srgb(patch), words: srgb(words, patch) })
      }
      const svg = scene().querySelector('.tts-stage svg')
      // a date is in an outline, on the paper of its card
      for (const chip of svg.querySelectorAll('.chip:not(.due)')) pair(chip.classList[1], chip, chip.nextElementSibling)
      for (const tab of svg.querySelectorAll('.tab'))
        for (const title of tab.closest('.callout').querySelectorAll('.subject')) pair('tab', tab, title)
      for (const disc of svg.querySelectorAll('.disc')) pair(disc.closest('.sign') ? 'sign' : 'disc', disc, disc.nextElementSibling)
      for (const number of svg.querySelectorAll('.stop + .number')) pair('stop', number.previousElementSibling, number)
      // the stroke of a marker and the words over its middle, the run of a row where it is written apart
      for (const mark of svg.querySelectorAll('.hl')) {
        const { x, y, width, height } = mark.getBoundingClientRect()
        const over = (part) => {
          const box = part.getBoundingClientRect()
          return box.left < x + width / 2 && x + width / 2 < box.right && box.top < y + height / 2 && y + height / 2 < box.bottom
        }
        const words = Array.from(mark.closest('.callout').querySelectorAll('text')).find(over)
        pair('mark', mark, Array.from(words.querySelectorAll('tspan')).find(over) ?? words)
      }
      return pairs
    })()`
    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map((value) => {
        const c = value / 255
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const contrast = (a: number[], b: number[]) => {
      const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
      return (light + 0.05) / (dark + 0.05)
    }
    for (const view of ['floor', 'flat'])
      for (const theme of ['light', 'dark']) {
        await send('Page.navigate', { url: `${address}?view=${view}&theme=${theme}#${coloured}` })
        await fresh()
        const pairs = await read<{ what: string; patch: number[] | null; words: number[] | null }[]>(painted)
        const seen = new Set(pairs.map(({ what }) => what))
        const parts = ['phase', 'risk', 'who', 'mark', ...(view === 'flat' ? ['stop'] : ['tab', 'disc', 'sign'])]
        const missing = parts
          .flatMap((part) => colours.map((tone) => `${part} k-${tone}`))
          .filter((what) => !seen.has(what))
        const low = pairs.flatMap(({ what, patch, words }) => {
          if (!patch || !words) return [`${what}: a colour no canvas takes`]
          const ratio = contrast(patch, words)
          return ratio < 4.5 ? [`${what} at ${ratio.toFixed(2)}:1`] : []
        })
        expect([view, theme, missing, [...new Set(low)]]).toEqual([view, theme, [], []])
      }

    return {
      opened,
      samples: { names, before, after },
      story: { floor, flat, stepped, slipped, righted, both, paired, dark, tabbed, again, bare },
      owned,
      models,
      mounts,
      framing,
      switched,
      next,
      edited,
      broken,
      mended,
      picked,
      turns: [start, dragged, turned].map(String),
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
const WHITE = 'rgb(255, 255, 255)'

check('controls of the page, asked for with the keyboard, keep both scenes and the address on one step', () => {
  const { opted, nexted, keyed, stopped, playing, paused, framed, edited, reopened, restored } = played!.owned
  const release = '?sample=release&scenes=2'
  const both = (count: string) => [count, count]
  const home = ['Put the actors back', 'Put the actors back, second scene']
  // the player draws none of its own, and the page draws each of its controls once, those of the second scene by name
  expect(opted).toEqual({
    checked: true,
    keyboard: true,
    reached: BOTH.map((name) => `button ${name}`),
    search: `${release}&controls=page`,
    steps: ['0', '0'],
    counts: both('Step 1 of 6'),
    off: ['Back', 'Put the actors back', 'Back, second scene', 'Put the actors back, second scene'],
    native: 0,
    focused: '',
  })
  // a button of the page, a key on the player of the other scene, a command that is no step: one step for both
  const on = (step: number, focused = '') => ({
    search: `${release}${step ? `&step=${step}` : ''}&controls=page`,
    steps: both(String(step)),
    counts: both(`Step ${step + 1} of 6`),
    off: step ? home : ['Back', home[0], 'Back, second scene', home[1]],
    native: 0,
    focused,
  })
  expect(nexted).toEqual(on(1, 'Next'))
  expect(keyed).toEqual(on(2))
  expect(stopped).toEqual(on(0, 'Stop, second scene'))
  // what the step does: a step that plays has nothing to play, and one paused nothing to pause
  expect([playing, paused]).toEqual([['Play'], ['Pause']])
  // a zoom, and the whole drawing again, in the scene the controls are under
  const [whole, zoomed, fitted] = framed
  expect(zoomed[0]).toBeLessThan(whole[0])
  expect([zoomed[1], fitted]).toEqual([whole[1], whole])
  // drawn again from an edit and from the address, the new players are heard as the first were
  expect(edited).toEqual(on(1, 'Next, second scene'))
  expect(reopened).toEqual({ checked: true, ...on(1) })
  // and the player's own controls are back once the box is unticked, on the same step
  expect(restored).toEqual({
    search: `${release}&step=1`,
    steps: both('1'),
    counts: both(''),
    off: [],
    native: 2,
    focused: '',
  })
})

check(
  'the controls of the page are those of the handle: a sequence has steps, a graph a framing, less motion no play',
  () => {
    const { sequenced, graphed, phone, still } = played!.owned
    const sequence = '?sample=sequence&scenes=2&model2=flat'
    expect(sequenced).toEqual([
      { search: `${sequence}&step=1&controls=page`, steps: ['1', '1'], counts: ['Step 2 of 8', 'Step 2 of 8'] },
      { search: `${sequence}&controls=page`, steps: ['0', '0'], counts: ['Step 1 of 8', 'Step 1 of 8'] },
    ])
    // a graph in space, then its map, which puts its nodes back
    expect(graphed).toEqual({
      reached: [
        'button Zoom out',
        'button Zoom in',
        'button Fit',
        'button Zoom out, second scene',
        'button Zoom in, second scene',
        'button Fit, second scene',
        'button Put the actors back, second scene',
      ],
      search: '?scenes=2&model2=flat&controls=page',
      steps: [undefined, undefined],
      counts: ['', ''],
      off: ['Put the actors back, second scene'],
      native: 0,
      focused: '',
    })
    // in the window of a phone every control is whole in it, and tall enough for a finger
    expect(phone.boxes).toHaveLength(2 * OWN.length)
    for (const [left, top, right, bottom] of phone.boxes) {
      expect(left).toBeGreaterThanOrEqual(0)
      expect(right).toBeLessThanOrEqual(phone.width)
      expect(bottom - top).toBeGreaterThanOrEqual(32)
    }
    // nothing moves for a reader who asked for less motion: Replay, Play and Pause have nothing to do
    const off = ['Back', 'Replay', 'Play', 'Pause', 'Stop', 'Put the actors back']
    expect(still).toEqual({
      search: '?sample=release&scenes=2&controls=page',
      steps: ['0', '0'],
      counts: ['Step 1 of 6', 'Step 1 of 6'],
      off: [...off, ...off.map((name) => `${name}, second scene`)],
      native: 0,
      focused: '',
    })
  },
)

check('the page opens light for a reader whose system is dark, with nothing in its address', () => {
  expect(played!.opened.kept).toEqual({ search: '', hash: '', theme: 'light', paper: WHITE, dark: false, two: false })
  expect(played!.story.bare).toEqual(played!.opened.kept)
})

check('every control is in the accessibility tree once, under its role and its name', () => {
  // a Mermaid text in one scene: its model, and nothing of a view or of a second scene
  const second = (control: string) => /second/i.test(control)
  expect(played!.opened.reached).toEqual(CONTROLS.filter((control) => !second(control) && !/ View$/.test(control)))
  // a story in two scenes: a view each, and no model
  expect(played!.story.both).toEqual(CONTROLS.filter((control) => !/model$/i.test(control)))
})

check(
  'the buttons beside a menu take it to the choice before and after, around its ends, and keep the keyboard',
  () => {
    const { names, before, after } = played!.samples
    expect(before).toEqual({ sample: names.at(-1)!, focused: 'Previous sample' })
    expect(after).toBe(names[0])
    expect(played!.next).toEqual({
      model: 'stages',
      focused: 'Next model',
      shown: { error: '', nodes: 10, drawn: true },
    })
  },
)

check('a story is drawn with the icons it names, on its floor and flat, and says which in its address', () => {
  const { floor, flat } = played!.story
  expect(floor.told).toEqual({ type: 'story', model: 'floor', step: '0', current: '0' })
  expect(floor.icons).toBeGreaterThan(0)
  expect(floor.search).toBe('?sample=release')
  expect(flat).toEqual({
    told: { type: 'story', model: 'flat', step: '0', current: '0' },
    search: '?sample=release&view=flat',
  })
})

check('a step is kept in the address and through an edit, and a mistake of a story is marked on its line', () => {
  const { stepped, slipped, righted } = played!.story
  const second = { type: 'story', model: 'flat', step: '1', current: '1' }
  expect(stepped).toEqual({ told: second, search: '?sample=release&view=flat&step=1' })
  // under the text and on the line it names, the last one; over the scene nothing, and the story of before
  expect(slipped.mistaken).toEqual({
    invalid: 'true',
    said: `Tritone: line ${slipped.lines}: "nobody" is not declared. Declare it first, like nobody(server)[Label]`,
    line: slipped.lines,
  })
  expect(slipped.shown).toEqual({ error: '', nodes: 5, drawn: true })
  expect(slipped.told).toEqual(second)
  expect(righted).toEqual({ mistaken: { invalid: 'false', said: '', line: 0 }, told: second })
})

check('two scenes of a story are on one step, the dark theme reaches the diagram, and Tab leaves the text', () => {
  const { paired, dark, tabbed } = played!.story
  expect(paired).toEqual([
    { type: 'story', model: 'flat', step: '2', current: '2' },
    { type: 'story', model: 'floor', step: '2', current: '2' },
  ])
  expect(dark.kept.search).toBe('?sample=release&view=flat&scenes=2&view2=floor&step=2&theme=dark')
  expect(dark.kept.theme).toBe('dark')
  expect(dark.kept.paper).not.toBe(WHITE)
  expect(dark.scheme).toBe('dark')
  expect(tabbed).toBe('View')
})

check('an address opens the case it was written for: the text, the views, the step, the theme', () => {
  const { dark, again, paired } = played!.story
  // the text is in it once it is no longer the sample's
  expect(dark.text).toBe(`${stories.release}\n%% tried in the playground`)
  expect(dark.kept.hash).toStartWith('#~')
  expect(again).toEqual({
    kept: { ...dark.kept, dark: true, two: true },
    text: dark.text,
    told: paired,
    sample: 'release',
  })
})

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

check(
  'a sequence diagram is played as a story in every model, on its first step: flat in `flat`, the floor in any other',
  () => {
    // the floor has the two actors of the first message, and the map has all four from its first step
    for (const model of played!.models) {
      const nodes = model === 'flat' ? 4 : 2
      expect([model, played!.mounts.sequence[model]]).toEqual([model, { error: '', nodes, drawn: true }])
    }
  },
)

check('another model draws the same text another way, on a framing of its own, and the text stays as it was', () => {
  const [whole, near, back] = played!.framing
  expect(near).toBeLessThan(whole)
  expect(back).toBe(whole)
  expect(played!.switched).toEqual({
    kept: true,
    moved: true,
    shown: { error: '', nodes: 10, drawn: true },
    told: { type: 'graph', model: 'ring' },
    search: '?sample=nested&model=ring',
  })
})

check(
  'a node typed into the text is drawn, a mistake is said over the last diagram, and a text put right draws again',
  () => {
    expect(played!.edited).toEqual({ shown: { error: '', nodes: 11, drawn: true }, there: true, carried: true })
    // the words are Mermaid's own, which names no line of the text as it is written: nothing is marked in it. What
    // is under them is the diagram of before the mistake
    const { shown, mistaken } = played!.broken
    expect(shown.error).toMatch(/\S/)
    expect({ ...shown, error: '' }).toEqual({ error: '', nodes: 11, drawn: true })
    expect(mistaken).toEqual({ invalid: 'false', said: '', line: 0 })
    expect(played!.mended).toEqual({ error: '', nodes: 11, drawn: true })
  },
)

check('a press on a node picks it, and the side says its name', () => {
  const { id, pressed, panel, told } = played!.picked
  expect(pressed).toBe(id)
  expect(panel).toContain(LABELS[id])
  // and the section of the scene says it, as the handle of the graph tells the page
  expect(told).toBe(id)
})

check('a drag on the paper and the arrow keys each turn the scene, and Ctrl with the wheel zooms in', () => {
  const [before, dragged, turned] = played!.turns
  expect(dragged).not.toBe(before)
  expect(turned).not.toBe(dragged)
  const [wide, zoomed] = played!.zoom
  expect(zoomed).toBeLessThan(wide)
})

check('a second scene draws the same text in the model the page registers, beside the first in a wide window', () => {
  const { models, shown, layout, search } = played!.compared
  expect(models).toEqual(['ring', 'row'])
  expect(search).toBe('?sample=nested&model=ring&scenes=2')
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
  // the text and the scenes start on one line, under a row of controls each, and the header is one row
  expect(Math.abs(layout.source[1] - first[1])).toBeLessThanOrEqual(1)
  expect(new Set(layout.controls.slice(0, 6).map(([, top]) => top)).size).toBe(1)
  expect(layout.editor.copy).toEqual(layout.editor.text)
})

check('in the window of a phone the page is one column, each scene has a height, and a node answers a press', () => {
  const { window, page, source, scenes, controls, editor } = played!.narrow.layout
  expect(page[0]).toBe(window[0])
  // every control is whole in the window, and tall enough for a finger
  expect(controls).toHaveLength(12)
  for (const [left, top, right, bottom] of controls) {
    expect(left).toBeGreaterThanOrEqual(0)
    expect(right).toBeLessThanOrEqual(window[0])
    expect(bottom - top).toBeGreaterThanOrEqual(32)
  }
  expect(scenes).toHaveLength(2)
  expect(source[3]).toBeLessThanOrEqual(scenes[0][1])
  expect(scenes[0][3]).toBeLessThanOrEqual(scenes[1][1])
  for (const [left, top, right, bottom] of scenes) {
    expect(right - left).toBeGreaterThan(300)
    expect(bottom - top).toBeGreaterThanOrEqual(320)
  }
  expect(played!.tapped.pressed).toBe(played!.tapped.id)
  // The text is taller than its box there, and its lines wrap: the painted copy is as wide and as tall, so each
  // letter is under the one typed, and scrolled to its end the copy ends where the text does, over its padding
  expect(editor.text[1]).toBeGreaterThan(source[3] - source[1])
  expect(editor.copy).toEqual(editor.text)
  expect(Math.abs(played!.narrow.under - 8)).toBeLessThanOrEqual(1)
})

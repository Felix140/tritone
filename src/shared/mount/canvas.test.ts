/**
 * What fingers do to a canvas, on a touch screen. Two of them pinch: the drawing grows by as much as they part,
 * about the point between them, and nothing else happens to it, wherever they landed. One still does what it did.
 * A pointer only exists in a browser, so these tests open `canvas.cases.ts` in a headless Chrome, as
 * `player.test.ts` does for the layout of the player, and read back what the made-up fingers of that page did.
 *
 * And how a graph view fills its widget as a canvas, which `widgetCss` says: the drawing goes on past its stage to
 * the edges of the widget, and the side lies over it on a patch of paper. The layout of a story as a canvas is
 * held by `player.test.ts`.
 *
 * And the keyboard on the row of steps of a story too long for it, under real keys and a real mouse, the list of the
 * flows of a story under real keys, a real mouse and a finger, and the map of a graph, whose nodes a real mouse, a
 * finger and real keys pick and let go: those a page makes up move no keyboard, press no button and close no popover,
 * so these go over the port of the debugger the page is read from. So does a real mouse that hovers a map, in a canvas
 * and in a page, and the preference for less motion the map is read under, which a page cannot make up either. And so
 * does a finger that scrolls the page: what the browser does with one by `touch-action`, and with a wheel nobody
 * prevented, it does only for input that is not made up.
 *
 * The page they played stays in `node_modules/.cache/tritone/canvas.html`.
 */
import { expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { rm } from 'node:fs/promises'
import type { Cases } from './canvas.cases'

const here = (path: string) => new URL(path, import.meta.url).pathname
const CACHE = here('../../../node_modules/.cache/tritone/')
const chrome =
  process.env.CHROME_PATH ??
  [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
  ].find(existsSync) ??
  ['google-chrome', 'chromium', 'chromium-browser'].map((name) => Bun.which(name)).find(Boolean)
// a machine with no Chrome skips these; the one that checks every pull request must not
if (!chrome && process.env.CI) throw new Error('canvas.test.ts: no Chrome to play the fingers in. Set CHROME_PATH')

/**
 * Where the keyboard is after each real key or press on the row of the story of 35 steps that the page leaves: the
 * name of the mark it is on, said `(current)` for the step on screen, then the step and the marks of the row.
 */
type Keys = { tab: string[]; enter: string[]; press: string[]; leave: string[] }

/**
 * After each real key, press of the mouse and tap of a finger on the list of the flows of the story of two flows that
 * the page leaves: whether the list is open, where the keyboard is (on the control of the flow, on a flow of the list,
 * or on the page), and the count beside the scene. And where the list a finger opened is in the window of a phone:
 * its left, right and bottom edges, and the width and height of the window.
 */
type Lists = { keys: string[]; mouse: string[]; finger: string[]; phone: number[] }

/**
 * After each real press of a mouse, key and tap of a finger on the map of a graph that the page leaves, and after a drag
 * of a node: the node that says it is pressed, the one that has the keyboard (`page` for none), the one that is lit,
 * what the side says first, how many moves the page was told of, the ring the node that has the keyboard wears (`-`
 * for none), and the node the page read as selected (`null` for none).
 */
type Picks = {
  mouse: string[]
  keys: string[]
  finger: string[]
  drag: string
  roundTrip: string
  activated: string
  escapeFocus: string
  paused: boolean
  storyLayout: string[][]
}

/**
 * What a test sends the page over the port of the debugger: a call of the protocol, an expression it reads back, and a
 * real key, as Puppeteer sends them. A browser moves the keyboard with Tab, presses a button with Enter and closes a
 * popover with Escape only for input that is not made up.
 */
function driver(socket: WebSocket) {
  let id = 1000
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
  const key = async (key: string, code: number, modifiers = 0) => {
    const text = key === 'Enter' ? { text: '\r' } : {}
    await send('Input.dispatchKeyEvent', {
      type: key === 'Enter' ? 'keyDown' : 'rawKeyDown',
      key,
      code: key,
      windowsVirtualKeyCode: code,
      modifiers,
      ...text,
    })
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code: key, windowsVirtualKeyCode: code, modifiers })
  }
  return { send, read, key }
}
type Driver = ReturnType<typeof driver>

/** Real keys and a real mouse on that row. */
async function keys({ send, read, key }: Driver): Promise<Keys> {
  const on = () =>
    read<string>(
      "(document.activeElement.getAttribute('aria-label') ?? '') + (document.activeElement.ariaCurrent ? ' (current)' : '')",
    )
  const row = async () => [
    await on(),
    await read<string>("document.querySelector('#row .tts-count').textContent"),
    await read<string>(
      "[...document.querySelectorAll('#row .tts-steps li:not([hidden]) button')].map((mark) => mark.getAttribute('aria-label')).join(' | ')",
    ),
  ]
  await read("document.getElementById('row').scrollIntoView({ block: 'center' })")
  await read(`document.querySelector('#row [data-step="0"]').focus()`)
  const tab = [await on()]
  for (let press = 0; press < 12; press++) {
    await key('Tab', 9)
    tab.push(await on())
  }
  // back to the mark of the third group, and Enter on it
  for (let press = 0; press < 4; press++) await key('Tab', 9, 8)
  await key('Enter', 13)
  const enter = await row()
  // the mouse on the mark of the last group
  const [x, y] = await read<number[]>(
    "(({ x, y, width, height }) => [x + width / 2, y + height / 2])([...document.querySelectorAll('#row .tts-steps li:not([hidden]) button')].pop().getBoundingClientRect())",
  )
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
    await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  const press = await row()
  // a step back, which closes the group the keyboard is on into its mark, then on to the step before, and forward:
  // the group that closes puts the mark the keyboard is on away
  await key('ArrowLeft', 37)
  const leave = [await on()]
  await key('Tab', 9, 8)
  leave.push(await on())
  await key('ArrowRight', 39)
  leave.push(await on())
  return { tab, enter, press, leave }
}

/**
 * Real keys on the toolbar a page wrote over a story with no controls, then on the player itself, then on Pause, Play
 * and Stop of the page: after each, the button of the page that has the keyboard (`player` when the player has it), the
 * line the page writes, the count and the current mark of the player, what its Next says it leads to, and whether the
 * drawing on the stage is still the one from before the key; after the last three, how the page was told the step
 * plays, and what the button of the player that runs it would do.
 */
async function toolbars({ read, key }: Driver): Promise<string[]> {
  const state = (playing = false) =>
    read<string>(`(() => {
      const host = document.getElementById('toolbar')
      const svg = host.querySelector('.tts-stage svg')
      const kept = svg.dataset.kept === 'yes'
      svg.dataset.kept = 'yes'
      return [
        document.activeElement.dataset.command ?? (host.contains(document.activeElement) ? 'player' : 'page'),
        document.querySelector('#tools p').textContent,
        host.querySelector('.tts-count').textContent,
        host.querySelector('[aria-current=step]').getAttribute('aria-label'),
        host.querySelector('.tts-nav>.go').getAttribute('aria-label'),
        kept ? 'kept' : 'drawn',
        ...(${playing} ? [
          document.querySelector('#tools p').dataset.playback,
          host.querySelector('[data-do=play]').getAttribute('aria-label'),
        ] : []),
      ].join(' | ')
    })()`)
  const presses = async (times: number, name = 'Enter', code = 13, playing = false) => {
    const seen = []
    for (let press = 0; press < times; press++) {
      await key(name, code)
      seen.push(await state(playing))
    }
    return seen
  }
  await read("document.getElementById('toolbar').scrollIntoView({ block: 'center' })")
  await read("document.querySelector('#tools [data-command=next]').focus()")
  const seen = [await state(), ...(await presses(4))]
  // to Replay, then back to Back
  await key('Tab', 9)
  seen.push(...(await presses(1)))
  for (let press = 0; press < 2; press++) await key('Tab', 9, 8)
  seen.push(...(await presses(4)))
  // on to the button of the second flow
  for (let press = 0; press < 4; press++) await key('Tab', 9)
  seen.push(...(await presses(1)))
  // the keys of the player, on the player
  await read("document.getElementById('toolbar').focus()")
  seen.push(
    ...(await presses(2, 'ArrowRight', 39)),
    ...(await presses(1, 'r', 82)),
    ...(await presses(1, 'ArrowLeft', 37)),
  )
  // Pause, Play and Stop of the page, twice each, then Play once more
  await read("document.querySelector('#tools [data-command=pause]').focus()")
  seen.push(...(await presses(2, 'Enter', 13, true)))
  await key('Tab', 9, 8)
  seen.push(...(await presses(2, 'Enter', 13, true)))
  for (let press = 0; press < 2; press++) await key('Tab', 9)
  seen.push(...(await presses(2, 'Enter', 13, true)))
  for (let press = 0; press < 2; press++) await key('Tab', 9, 8)
  seen.push(...(await presses(1, 'Enter', 13, true)))
  return seen
}

/** Real keys, a real mouse and a finger on the list of the flows, the last on a phone. */
async function lists({ send, read, key }: Driver): Promise<Lists> {
  const state = () =>
    read<string>(`(() => {
      const host = document.getElementById('flows')
      const list = host.querySelector('.tts-flows')
      const on = document.activeElement
      const where =
        on === host.querySelector('.tts-flow') ? 'control' : list.contains(on) ? 'flow ' + on.dataset.flow : 'page'
      return [list.matches(':popover-open') ? 'open' : 'closed', where, host.querySelector('.tts-count').textContent]
        .join(', ')
    })()`)
  const middle = (selector: string) =>
    read<number[]>(
      `(({ x, y, width, height }) => [x + width / 2, y + height / 2])(document.querySelector('${selector}').getBoundingClientRect())`,
    )
  const press = async ([x, y]: number[]) => {
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased'])
      await send('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 })
  }
  const tap = async ([x, y]: number[]) => {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await Bun.sleep(30)
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    // the browser turns the two into a press once the finger is up
    await Bun.sleep(100)
  }
  await read("document.getElementById('flows').scrollIntoView({ block: 'center' })")
  await read("document.querySelector('#flows .tts-flow').focus()")
  // Enter opens the list and leaves the keyboard on the control; Tab walks the list, Shift Tab back, and Escape closes
  // it and gives the keyboard back to the control. Then the second flow chosen with Enter, and a step on with an arrow
  const keys = [await state()]
  for (const [name, code, modifiers] of [
    ['Enter', 13],
    ['Tab', 9],
    ['Tab', 9],
    ['Tab', 9, 8],
    ['Escape', 27],
    ['Enter', 13],
    ['Tab', 9],
    ['Tab', 9],
    ['Enter', 13],
    ['ArrowRight', 39],
  ] as [string, number, number?][]) {
    await key(name, code, modifiers)
    keys.push(await state())
  }
  // a real mouse on the control, on the first flow of the list, on the control again, then on the page beside the player
  const mouse: string[] = []
  for (const at of ['#flows .tts-flow', '#flows [data-flow="0"]', '#flows .tts-flow', undefined]) {
    await press(at ? await middle(at) : [4, 4])
    mouse.push(await state())
  }
  // a finger on the control and on the second flow, in the window of a phone
  await send('Emulation.setDeviceMetricsOverride', { width: 414, height: 740, deviceScaleFactor: 2, mobile: false })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  await read("document.getElementById('flows').scrollIntoView({ block: 'center' })")
  await tap(await middle('#flows .tts-flow'))
  const finger = [await state()]
  const phone = await read<number[]>(
    "(({ left, right, bottom }) => [left, right, bottom, innerWidth, innerHeight])(document.querySelector('#flows .tts-flows').getBoundingClientRect())",
  )
  await tap(await middle('#flows [data-flow="1"]'))
  finger.push(await state())
  return { keys, mouse, finger, phone }
}

/** Real presses, real keys, a finger and a drag on the map. */
async function picks({ send, read, key }: Driver): Promise<Picks> {
  const storyLayout = await read<string[][]>(`(() => {
    const host = document.getElementById('row')
    const toggle = host.querySelector('[data-do=links]')
    const layout = () => [getComputedStyle(host).display, getComputedStyle(host).marginLeft,
      getComputedStyle(host.querySelector('[data-step="0"]')).paddingTop]
    const before = layout()
    toggle.click()
    const after = layout()
    toggle.click()
    return [before, after]
  })()`)
  const state = () =>
    read<string>(`(() => {
      const host = document.getElementById('pick')
      const ids = (selector) => [...host.querySelectorAll(selector)].map((one) => one.dataset.actor).join() || 'none'
      return [
        ids('.tts-stage [aria-pressed=true]'),
        document.activeElement?.dataset?.actor ?? 'page',
        ids('.tts-stage .token.over'),
        host.querySelector('.tts-side :is(.tritone-title, .tritone-hint)').textContent.split('.')[0],
        host.dataset.moves ?? '0',
        document.activeElement?.dataset?.actor ? getComputedStyle(document.activeElement).outlineStyle : '-',
        host.dataset.selected ?? 'null',
      ].join(', ')
    })()`)
  const middle = (selector: string) =>
    read<number[]>(
      `(({ x, y, width, height }) => [x + width / 2, y + height / 2])(document.querySelector('${selector}').getBoundingClientRect())`,
    )
  // a press where it goes down, or a drag in four moves to `to`, as a hand makes one
  const press = async ([x, y]: number[], [tx, ty] = [x, y]) => {
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
    for (let i = 1; i <= 4 && (tx !== x || ty !== y); i++) {
      const [mx, my] = [x + ((tx - x) * i) / 4, y + ((ty - y) * i) / 4]
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: mx, y: my, button: 'left', buttons: 1 })
    }
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: tx, y: ty, button: 'left', clickCount: 1 })
  }
  const tap = async ([x, y]: number[]) => {
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    await Bun.sleep(30)
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await Bun.sleep(100)
  }
  await read("document.getElementById('pick').scrollIntoView({ block: 'center' })")
  const actor = (id: string) => middle(`#pick .tts-stage [data-actor=${id}]`)
  // the floor, in the corner of the scene where no node is
  const floor = await read<number[]>(
    "(({ x, y }) => [x + 6, y + 6])(document.querySelector('#pick .tts-stage').getBoundingClientRect())",
  )
  // A mouse: a press on Cart, on Cart again, on the Web shop, then on the floor
  const mouse = [await state()]
  for (const at of [await actor('cart'), await actor('cart'), await actor('web'), floor]) {
    await press(at)
    mouse.push(await state())
  }
  // The keys, with the mouse away from the map: from the button that runs it, Tab to the first node, Enter on it, Tab to
  // the next, Space on it, Escape, then Tab on to the end of the map
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 })
  await read("document.querySelector('#pick [data-do=play]').focus()")
  const keys = [await state()]
  for (const [name, code] of [
    ['Tab', 9],
    ['Enter', 13],
    ['Tab', 9],
    [' ', 32],
    ['Escape', 27],
    ['Tab', 9],
    ['Tab', 9],
    ['Tab', 9],
    ['Tab', 9],
  ] as [string, number][]) {
    await key(name, code)
    keys.push(await state())
  }
  // A finger: a tap on Cart, then on Cart again, with the map on screen. Where no pointer hovers, as on the runner of a
  // pull request, the map has no buttons to zoom, and the last Tab left it for the map after it, which the browser
  // scrolled to
  await read("document.getElementById('pick').scrollIntoView({ block: 'center' })")
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  const finger: string[] = []
  for (const at of [await actor('cart'), await actor('cart')]) {
    await tap(at)
    finger.push(await state())
  }
  await send('Emulation.setTouchEmulationEnabled', { enabled: false })
  // An excursion past the tap threshold that returns to the same pixel still counts as a drag.
  const [cx, cy] = await actor('cart')
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x: cx, y: cy, button: 'left', clickCount: 1 })
  for (const x of [cx + 12, cx]) await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y: cy, buttons: 1 })
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: cx, y: cy, button: 'left', clickCount: 1 })
  const roundTrip = await state()
  await key('Escape', 27)
  // Assistive technology can activate a button with a click without sending pointer or key events.
  await read(
    `document.querySelector('#pick [data-actor=web]').dispatchEvent(new MouseEvent('click', { bubbles: true }))`,
  )
  const activated = await state()
  await read(`document.querySelector('#pick .tts-side [data-id]')?.focus()`)
  await key('Escape', 27)
  const escapeFocus = await read<string>("document.activeElement?.dataset?.actor ?? 'page'")
  await read("document.querySelector('#pick [data-do=play]').click()")
  await key('ArrowRight', 39)
  const paused = await read<boolean>("document.querySelector('#pick .tts-stage svg').animationsPaused()")
  // A drag that takes the Customer to the cell between it and the Bank, which nobody stands on: it moves the node, and
  // picks nothing
  const [[x, y], [bx, by]] = [await actor('customer'), await actor('bank')]
  await press([x, y], [(x + bx) / 2, (y + by) / 2])
  await Bun.sleep(100)
  return { mouse, keys, finger, drag: await state(), roundTrip, activated, escapeFocus, paused, storyLayout }
}

/**
 * A real mouse on the map as a canvas and on the map in a page: how many streams run after a press on Cart, with the
 * pointer then over the Bank, and then away from the map.
 */
async function hovers({ send, read }: Driver): Promise<number[][]> {
  const seen: number[][] = []
  for (const map of ['pick', 'paged']) {
    await read(`document.getElementById('${map}').scrollIntoView({ block: 'center' })`)
    // where the keyboard is wins over what is picked, and where a press leaves it is the browser's
    await read('document.activeElement?.blur()')
    const streams = () =>
      read<number>(
        `[...document.querySelectorAll('#${map} .tts-stage .pkt.stream')].filter((stream) => getComputedStyle(stream).visibility === 'visible').length`,
      )
    const [x, y] = await read<number[]>(
      `(({ x, y, width, height }) => [x + width / 2, y + height / 2])(document.querySelector('#${map} [data-actor=cart]').getBoundingClientRect())`,
    )
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y })
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 })
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 })
    const counts = [await streams()]
    const [bx, by] = await read<number[]>(
      `(({ x, y, width, height }) => [x + width / 2, y + height / 2])(document.querySelector('#${map} [data-actor=bank]').getBoundingClientRect())`,
    )
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: bx, y: by })
    counts.push(await streams())
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 })
    counts.push(await streams())
    seen.push(counts)
  }
  return seen
}

type Motion = {
  step: string
  /** What a page that follows the film last heard of it: whether it is a film, Motion and less motion. */
  followed: boolean[]
  film: boolean
  control: string | null
  drawing: boolean
  graph: boolean
  selected: string
  hidden: boolean
}

/** Change the preference on the same players, with a film on screen and a node picked. Read the dashes
 * of a map and its stream at two moments of the clock, then try the controls each player offers. */
async function quiet({ send, read }: Driver) {
  // The page of the cases holds hundreds of drawings, and every player on it answers a change of the preference in
  // the one turn the browser tells them in: about 150 ms here, and more on a slower machine. So nothing is read a set
  // time after the page was asked for something: it is asked until it says so, and what it did not say within five
  // seconds is a sentence here, which a check reads first
  const late: string[] = []
  const until = async (what: string, said: string) => {
    for (let tries = 0; tries < 200; tries++) {
      if (await read<boolean>(said)) return
      await Bun.sleep(25)
    }
    late.push(`the page did not ${what} within 5 seconds`)
  }
  /** Sets the preference, and waits for the page that follows the film to have heard of it, the last a player tells. */
  const prefer = async (value: string) => {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] })
    await until(
      `hear that its reader asks for ${value === 'reduce' ? 'less motion' : 'no less motion'}`,
      `JSON.parse(document.querySelector('#live').dataset.followed).reducedMotion === ${value === 'reduce'}`,
    )
  }
  const dashes: string[][] = []
  const pictures: { dot: number | null; growing: number; whole: number; words: string[]; scale: string }[][][] = []
  const players = () =>
    read<Motion>(`(() => {
    const film = document.querySelector('#live')
    const graph = document.querySelector('#selected')
    const { film: rolling, motion, reducedMotion } = JSON.parse(film.dataset.followed)
    return {
      step: film.querySelector('[aria-current=step]').dataset.step,
      followed: [rolling, motion, reducedMotion],
      film: film.classList.contains('tritone-film'),
      control: film.querySelector('[data-do=motion]')?.getAttribute('aria-pressed') ?? null,
      drawing: !!film.querySelector('animateMotion'),
      graph: !!graph.querySelector('animateMotion'),
      selected: graph.querySelector('.tritone-title').textContent,
      hidden: document.querySelector('#paged [data-do=play]').hidden,
    }
  })()`)
  await read("document.getElementById('live').scrollIntoView({ block: 'center' })")
  const states: Motion[] = []
  for (const value of ['no-preference', 'reduce']) {
    await prefer(value)
    const offsets: string[] = []
    for (const part of ['.route.way', '.pkt.stream']) {
      for (const t of [0.2, 0.8]) {
        await read(
          `(() => { const svg = document.querySelector('#paged .tts-stage svg'); svg.pauseAnimations(); svg.setCurrentTime(${t}) })()`,
        )
        await Bun.sleep(100)
        offsets.push(
          await read<string>(`(() => {
            const path = document.querySelector('#paged .tts-stage ${part}')
            return path ? getComputedStyle(path).strokeDashoffset : 'absent'
          })()`),
        )
      }
    }
    dashes.push(offsets)
    states.push(await players())
    // Two moments of the first trip, then the moment the prize springs up in the second step.
    pictures.push(
      await read(`Array.from(document.querySelectorAll('#pictures svg'), svg => {
      svg.pauseAnimations()
      const seen = selector => Array.from(svg.querySelectorAll(selector)).filter(
        part => part.getBoundingClientRect().width && part.checkVisibility({ opacityProperty: true }))
      return [0.2, 0.8, 5.2].map(t => {
        svg.setCurrentTime(t)
        const dot = seen('.pkt')[0]
        const pop = seen('.pop > g')[0]
        return {
          dot: dot ? dot.getCTM().e : null,
          growing: seen('.route[pathLength]').length,
          whole: seen('.route.now[marker-end]').length,
          words: seen('.message, .caption').map(label => label.textContent),
          scale: pop ? getComputedStyle(pop).transform : '',
        }
      })
    })`),
    )
  }
  // With less motion a turn draws no packets and a press takes the view the whole way in one frame.
  await read(`(() => {
    const graph = document.querySelector('#selected')
    graph.querySelector('.tritone-stage').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    const box = graph.querySelector('svg').viewBox.baseVal
    const width = box.width
    graph.querySelector('[data-do=in]').click()
    requestAnimationFrame(() => { graph.dataset.zoom = (width / box.width).toFixed(2) })
  })()`)
  await until('draw the frame after a press on Zoom in', "'zoom' in document.querySelector('#selected').dataset")
  const turned = await players()
  const zoom = await read<string>("document.querySelector('#selected').dataset.zoom")
  await prefer('')
  const back = await players()
  await read("document.querySelector('#live [data-do=play]').click()")
  return { dashes, pictures, states, turned, zoom, back, replay: await players(), late }
}

/**
 * What one real gesture did over a canvas: how far the page went, in pixels, whether the view and the angle are as they
 * were, how many times as large the drawing is, and how many moves the page was told of.
 */
type Done = { page: number; same: boolean; grew: number; moves: number }
/**
 * What the stylesheet leaves to the browser of a finger on a stage, whether its page is of another origin, what a graph
 * says a reader can do, and each gesture.
 */
type Scrolls = Record<string, { touch: string; apart: boolean; hint?: string; did: Record<string, Done> }>

/**
 * A real finger and a real wheel over the canvases the page leaves, each with its view moved: by the camera of Motion,
 * by a zoom of its reader, on a story, a trail and a graph in space, mounted for a page that keeps its scroll
 * (`scroll: 'page'`), then in a frame of another origin, and last on a story mounted with no such option. One finger
 * goes up from a shape, where the canvas has one a finger drags, and from the floor; one goes sideways; two part; the
 * wheel turns alone, then with Ctrl.
 */
async function scrolls({ send, read }: Driver): Promise<Scrolls> {
  type Read = {
    view?: string
    ticks: number
    moves: number
    touch: string
    on?: number[]
    off?: number[]
    page: number
    apart: boolean
    hint?: string
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 414, height: 740, deviceScaleFactor: 2, mobile: false })
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 })
  const seen: Scrolls = {}
  for (const name of ['motion', 'zoomed', 'trail', 'graph', 'frame', 'off']) {
    /**
     * What the page says of the canvas, once it says the same twice with two frames of its page drawn between: a
     * camera, a glide and a scroll have come to rest. A tenth of a second alone is no frame on a slow machine: there a
     * view on its way said the same twice, and was taken for the view a finger found.
     */
    const rest = async () => {
      const said = (of: Read) => JSON.stringify({ ...of, ticks: 0 })
      let last: Read | undefined
      for (let tries = 0; tries < 100; tries++) {
        await Bun.sleep(100)
        const now = JSON.parse(await read<string>(`scrolling('${name}')`)) as Read
        if (!last || said(now) !== said(last)) last = now
        else if (now.view && now.ticks - last.ticks >= 2) return now
      }
      throw new Error(`canvas.test.ts: the canvas ${name} did not come to rest`)
    }
    /** Fingers that land, move in eight moves as a hand does, and leave. */
    const slide = async (...fingers: { from: number[]; by: number[] }[]) => {
      const at = (part: number) =>
        fingers.map(({ from, by }, id) => ({ x: from[0] + by[0] * part, y: from[1] + by[1] * part, id }))
      await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) })
      for (let move = 1; move <= 8; move++) {
        await Bun.sleep(30)
        await send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(move / 8) })
      }
      await Bun.sleep(30)
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    }
    const wheel = (at: number[], deltaY: number, modifiers = 0) =>
      send('Input.dispatchMouseEvent', { type: 'mouseWheel', x: at[0], y: at[1], deltaX: 0, deltaY, modifiers })
    const width = (of: Read) => Number((JSON.parse(of.view!) as string[])[0].split(' ')[2])
    const did: Record<string, Done> = {}
    let first: Read | undefined
    for (const [gesture, make] of [
      ['up', ({ on, off }: Read) => slide({ from: on ?? off!, by: [0, -160] })],
      ['floor', ({ off }: Read) => slide({ from: off!, by: [0, -160] })],
      ['sideways', ({ off }: Read) => slide({ from: off!, by: [120, 0] })],
      [
        'pinch',
        ({ off }: Read) =>
          slide({ from: [off![0] - 30, off![1]], by: [-70, 0] }, { from: [off![0] + 30, off![1]], by: [70, 0] }),
      ],
      ['wheel', ({ off }: Read) => wheel(off!, 120)],
      ['zoom', ({ off }: Read) => wheel(off!, -120, 2)],
    ] as const) {
      // with no such option a finger on a shape drags it, as it always did: only the floor and the wheel are read
      if (name === 'off' && gesture !== 'floor' && gesture !== 'wheel') continue
      await read(`document.getElementById('scroll-${name}').scrollIntoView({ block: 'center' })`)
      const from = await rest()
      first ??= from
      await make(from)
      const to = await rest()
      did[gesture] = {
        page: Math.round(to.page - from.page),
        same: to.view === from.view,
        grew: width(from) / width(to),
        moves: to.moves - from.moves,
      }
    }
    seen[name] = { touch: first!.touch, apart: first!.apart, hint: first!.hint, did }
  }
  return seen
}

async function play(browser: string): Promise<
  Cases & {
    keys: Keys
    lists: Lists
    picks: Picks
    hovers: number[][]
    quiet: Awaited<ReturnType<typeof quiet>>
    toolbars: string[]
    scrolls: Scrolls
    /** How many of the pages a router took away are still in memory once the garbage is collected. */
    collected: number
  }
> {
  // A module: the page waits for a frame after its fingers moved, and only a module may wait where it stands. Built
  // by `bun build` in a process of its own: inside `bun test`, Bun 1.3.9 loses files of the package as it bundles
  // this page, and says it cannot resolve them
  const built = Bun.spawnSync([
    process.execPath,
    'build',
    here('./canvas.cases.ts'),
    '--target=browser',
    '--format=esm',
  ])
  if (!built.success) throw new Error(`canvas.test.ts: the page did not build\n${built.stderr}`)
  const script = built.stdout.toString().replace(/<\/script/g, '<\\/script')
  await Bun.write(
    `${CACHE}canvas.html`,
    `<!doctype html><meta charset="utf-8"><title>The Tritone canvas, under two fingers</title>
<style>body{margin:24px;background:#000;color:#999;font:12px/1.5 ui-monospace,monospace}h2{margin:48px 0 12px;font:inherit}</style>
<body><script type="module">${script}</script>`,
  )
  // its own profile: a Chrome that is already open would take the page. Chrome writes there the port it listens on
  const profile = `${CACHE}chrome-canvas`
  await rm(`${profile}/DevToolsActivePort`, { force: true })
  // A canvas writes its view once a frame, and a Chrome asked to print a page draws one frame and stops. So this
  // one stays open with a port for a debugger, draws as a browser does, and is asked for the cases over that port.
  const run = Bun.spawn(
    [
      browser,
      '--headless',
      '--disable-gpu',
      '--no-first-run',
      `--user-data-dir=${profile}`,
      // the browser only says what is under a point of its window: one that holds the widest case
      '--window-size=1280,900',
      // the runner of a pull request is a container, where the sandbox of Chrome cannot start; the page is ours
      ...(process.env.CI ? ['--no-sandbox'] : []),
      '--remote-debugging-port=0',
      `file://${CACHE}canvas.html`,
    ],
    { stdout: 'ignore', stderr: 'ignore' },
  )
  try {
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
    // The page writes its cases last. A slower frame rate can take the cameras and views past two minutes
    // before they all come to rest, on a machine that draws other pages too. Allow two and a half and read the
    // cases as soon as they are there.
    for (let id = 1; id <= 1500; id++) {
      const answer = await new Promise<string>((done) => {
        socket.addEventListener('message', (message) => done(String(message.data)), { once: true })
        const expression = "document.getElementById('cases')?.textContent ?? ''"
        socket.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression } }))
      })
      const cases = JSON.parse(answer).result?.result?.value
      if (cases) {
        const drive = driver(socket)
        // the maps before the list of the flows, which leaves the window a phone's
        const [row, map, still] = [await keys(drive), await picks(drive), await quiet(drive)]
        const [lit, bar] = [await hovers(drive), await toolbars(drive)]
        // the pages a router took away, once the garbage is collected: see `element` of the cases
        await drive.send('HeapProfiler.collectGarbage')
        const collected = await drive.read<number>('visited()')
        // the list of the flows, then the canvases a finger scrolls the page over, both in the window of a phone
        const flows = await lists(drive)
        return {
          ...JSON.parse(cases),
          keys: row,
          picks: map,
          quiet: still,
          hovers: lit,
          toolbars: bar,
          lists: flows,
          scrolls: await scrolls(drive),
          collected,
        }
      }
      await Bun.sleep(100)
    }
    throw new Error(`canvas.test.ts: ${browser} did not give the cases back`)
  } finally {
    run.kill()
  }
}

const cases = chrome ? await play(chrome) : undefined
const check = test.skipIf(!cases)

check('the latest mount wins on each element even when Mermaid finishes out of order or a text fails', () => {
  expect(cases!.order).toEqual({
    rejected: true,
    mounted: [false, false, false, true, false],
    steps: ['Second', 'Second', 'Second'],
    step: 1,
    nodes: ['New', 'Old'],
  })
})

check('graph commands leave browser shortcuts alone without losing ordinary keys or Shift pan', () => {
  expect(cases!.graphKeys).toEqual([
    ['Meta+-', false, false],
    ['Meta+0', false, false],
    ['Ctrl+Left', false, false],
    ['Alt+Right', false, false],
    ['Left', true, true],
    ['Shift+Right', true, true],
    ['Shift+plus', true, true],
  ])
})

check('an actor added after a drag has a free cell to return to in both views', () => {
  const moves = ['0,0', '2,0', 'placed', '0,0', '2,0', 'free', 'back']
  expect(cases!.mixed).toEqual([
    ['floor', ...moves],
    ['flat', ...moves],
  ])
})

check('two fingers that part zoom on the point between them, in a story and in a graph view', () => {
  for (const name of ['story', 'onActor', 'graph'] as const) {
    const { parted, grew, off } = cases![name]
    expect([name, parted > 1.5]).toEqual([name, true])
    // a viewBox is written to a tenth of a unit: the drawing is where the fingers are to a pixel or so
    expect([name, Math.abs(grew / parted - 1) < 0.01]).toEqual([name, true])
    expect([name, off < 1.5]).toEqual([name, true])
  }
})

check('one finger scrolls the page past a drawing that is whole, and belongs to the scene once it is not', () => {
  for (const name of ['story', 'onActor', 'graph'] as const) {
    expect([name, ...cases![name].touch]).toEqual([name, 'pan-y', 'none'])
  }
})

check('a finger the browser took to scroll the page leaves the drawing whole: the next one scrolls it too', () => {
  // the finger had moved the view before the browser took it: the stage was the scene's for that long
  expect(cases!.scrolled).toEqual(['none', 'pan-y'])
})

check('over a page that keeps its scroll, one finger up and the wheel alone scroll the page, whatever the view', () => {
  for (const name of ['motion', 'zoomed', 'trail', 'graph', 'frame']) {
    const { touch, did } = cases!.scrolls[name]
    // the stage is never marked as moved, so the stylesheet goes on leaving the browser a finger that goes up or down
    expect([name, touch]).toEqual([name, 'pan-y'])
    // the finger went up 160 pixels, from a shape and from the floor: the page went with it, and nothing of the diagram
    for (const slid of [did.up, did.floor]) {
      expect([name, slid.page > 100, slid.same, slid.moves]).toEqual([name, true, true, 0])
    }
    expect([name, did.wheel.page > 50, did.wheel.same]).toEqual([name, true, true])
    // sideways, two fingers and Ctrl with the wheel are still the diagram's, and the page stays
    expect([name, did.sideways.page, did.sideways.same]).toEqual([name, 0, false])
    expect([name, did.pinch.page, did.pinch.grew > 1.3]).toEqual([name, 0, true])
    // after that pinch a view is near the closest it goes, and grows by what is left
    expect([name, did.zoom.page, did.zoom.grew > 1.1]).toEqual([name, 0, true])
  }
  // the page in the frame is of another origin: the page around it cannot read it
  expect(cases!.scrolls.frame.apart).toBe(true)
  // and a graph does not say the wheel moves its view, which it leaves to the page
  expect(cases!.scrolls.graph.hint).toEndWith('Drag a node to move it. Pinch to zoom.')
})

check('with no such option a moved view keeps one finger and the wheel, as it did', () => {
  const { touch, did } = cases!.scrolls.off
  expect(touch).toBe('none')
  expect([did.floor.page, did.floor.same]).toEqual([0, false])
  expect([did.wheel.page, did.wheel.same]).toEqual([0, false])
})

check('over a page that keeps its scroll, Motion keeps its camera through a wheel and a finger that scrolled', () => {
  const { went, prevented } = cases!.lent
  expect(prevented).toBe(false)
  // After the wheel alone, which a listener of the page may have prevented, and after the finger the browser took, the
  // camera went on to the second pair. Ctrl and the wheel, which the canvas zooms with, and a press took the view
  expect(went.map((pixels) => pixels > 20)).toEqual([true, true, false, true, false])
  expect(Math.max(went[2], went[4])).toBeLessThan(1)
})

check('a finger on an actor that the browser takes to scroll leaves the step as it was, paused or under Motion', () => {
  for (const name of ['floor', 'flat', 'whole', 'motion'] as const) {
    const { drawn, playback, time, same, back, told, went } = cases!.unmoved[name]
    // the finger went past the edge of the cell before the browser took it: the story was drawn under it
    expect([name, drawn]).toEqual([name, true])
    // and it is as it was: the step at its second, held where it was held, the actor in its cell, and no move told
    expect([name, playback[1], time[1].toFixed(2)]).toEqual([name, playback[0], time[0].toFixed(2)])
    expect([name, back < 2, told]).toEqual([name, true, 0])
    // under Motion the camera still has the view, and goes on to the next pair; a paused story keeps its view
    if (name === 'motion') expect(went).toBeGreaterThan(20)
    else expect([name, playback[0], same]).toEqual([name, 'paused', true])
  }
})

check('a move belongs to the drawn text, through a mistake, a pending mount, two drags and a reset', () => {
  const corrected = 'story Demo\na(user)[A]\nb(server)[B] at 4,0\nstep One\na -> b: hello'
  expect(cases!.edits.from).toEqual(['0,-1', '0,-1', '4,0', '4,0', '4,0'])
  expect(cases!.edits.texts).toEqual([
    corrected.replace('-> b', '-> c'),
    corrected,
    corrected.replace('[A]', '[A] at 1,0'),
    corrected.replace('[A]', '[A] at 2,0'),
    corrected,
  ])
})

check('an interrupted drag restores the actor or node and only a completed drag reports a move', () => {
  for (const { preview, restored, reentered, touch, moves } of cases!.cancelled) {
    expect(preview).toBeGreaterThan(10)
    expect(restored).toBeLessThan(1)
    expect(reentered).toBeLessThan(1)
    expect(touch).toBe('pan-y')
    expect(moves).toEqual([0, 0, 1])
  }
  // The last actor had no explicit place before the drag.
  expect(cases!.restoredCells).toEqual(['0,0', '18,1', 'undefined'])
})

check('what the events of a frame come to is written once, by that frame: a drag, a pinch', () => {
  const { burst, story, onActor, graph } = cases!
  // Nothing is written while events come, so nothing a handler asks makes the browser lay the drawing out again:
  // it does that once a frame, however many moves a fast mouse or two fingers put in it.
  for (const [name, writes] of Object.entries({ burst, story, onActor, graph }).map(([name, each]) => [
    name,
    each.writes,
  ])) {
    expect([name, writes]).toEqual([name, [0, 1]])
  }
  // and the eight moves were all taken: the drawing is under the pointer where it was pressed, to a pixel or so
  expect(burst.off).toBeLessThan(1.5)
})

check('a floor let go while it moves glides on the same way, and one let go at rest stays', () => {
  const { on, rested } = cases!.glide
  // 12 pixels a frame when it was let go: it loses an eighth of that a frame, which is some hundred pixels in all
  expect(on).toBeGreaterThan(40)
  expect(on).toBeLessThan(200)
  expect(rested).toBeLessThan(1)
  // and so in a frame its page loaded lazily, whose `performance.now()` is not on the clock frames are handed
  expect(cases!.glide.late).toBeGreaterThan(40)
  expect(cases!.glide.late).toBeLessThan(200)
})

check(
  'a view that glides stops where it is the moment a pointer lands, and stays there when the pointer leaves',
  () => {
    for (const moved of cases!.glide.stopped) expect(moved).toBeLessThan(1)
  },
)

check('a button takes the view to the next zoom over a few frames, not in one', () => {
  const [first, last] = cases!.glide.eased
  expect(first).toBeGreaterThan(1.02)
  expect(first).toBeLessThan(1.22)
  expect(last).toBeCloseTo(1.25, 2)
})

check('a reader who asked for less motion gets none: a floor let go stays, and a zoom is there at once', () => {
  expect(Math.abs(cases!.calm.on)).toBeLessThan(1)
  expect(cases!.calm.eased).toBeCloseTo(2, 2)
  // and a story has no Motion to offer, and no actor that grows into its place
  expect([cases!.calm.motion, cases!.calm.grew]).toEqual([false, 0])
})

check('Motion: the camera holds who sends a message and who gets it while it is on its way, then who took part', () => {
  const { close, halfway, group } = cases!.film
  const inside = (at: number[]) => at.every((part) => part > 0.05 && part < 0.95)
  // before the message leaves, the one that sends it and the one that gets it are both in the stage, one on each
  // side of its middle, a good deal larger than fitted
  expect(close.size).toBeGreaterThan(1.2)
  expect([inside(close.from), inside(close.to)]).toEqual([true, true])
  expect(close.from[0]).toBeLessThan(0.5)
  expect(close.to[0]).toBeGreaterThan(0.5)
  // halfway nothing has moved but the message: the camera rests on the two while it runs between them
  expect(halfway.size).toBeCloseTo(close.size, 2)
  for (const [now, then] of [
    [halfway.from, close.from],
    [halfway.to, close.to],
  ]) {
    expect(Math.hypot(now[0] - then[0], now[1] - then[1])).toBeLessThan(0.005)
  }
  // once the step is over the two are together in the stage, still closer than the whole story of four
  expect([inside(group.from), inside(group.to)]).toEqual([true, true])
  expect(group.size).toBeGreaterThan(1.05)
})

check('Motion: messages that leave together are one shot, which holds who sends them and who gets them', () => {
  const { together } = cases!.film
  // as the step starts, before they leave, the three who send and the one they send to are all in the stage
  expect(together).toHaveLength(4)
  expect(together.map((at) => at.every((part) => part > 0.05 && part < 0.95))).toEqual([true, true, true, true])
})

check('Motion: in a frame its page loaded lazily, a step that starts sets off from where the camera is', () => {
  // three frames take the camera a part of its way: a clock it misread would throw the drawing out of sight
  expect(cases!.film.late).toBeGreaterThan(0.5)
  expect(cases!.film.late).toBeLessThan(2)
})

check('Motion: between two flows far apart the camera shows both, as one lands and the other leaves', () => {
  const [first, between, second] = cases!.film.apart
  const inside = (at: number[]) => at.every((part) => part > 0.02 && part < 0.98)
  // while the first message is on its way its two actors are in the stage, and the other two are out of it
  expect(first.at.map(inside)).toEqual([true, true, false, false])
  // As it lands and the next one leaves, all four are in the stage: the drawing is smaller than at either shot, since
  // the stage holds both flows, and it is never gone over the floor between them with neither in sight
  expect(between.at.map(inside)).toEqual([true, true, true, true])
  expect(between.size).toBeLessThan(Math.min(first.size, second.size) * 0.7)
  // then the second pair alone, as close as the first was
  expect(second.at.map(inside)).toEqual([false, false, true, true])
  expect(second.size).toBeCloseTo(first.size, 1)
})

check('Motion: who plays in the round on the clock is lit, with its name, and a pointer that hovers wins', () => {
  const { shone, looks } = cases!.film
  // the round that reads the database, both rounds as the camera turns to the log, the log, everyone in the step as
  // the camera draws back, nobody once it rests; then the first pair of two flows far apart, all four, the second
  expect(shone).toEqual([
    ['API', 'DB', 'api', 'db'],
    ['API', 'DB', 'Log', 'api', 'db', 'log'],
    ['API', 'Log', 'api', 'log'],
    ['API', 'DB', 'Log', 'api', 'db', 'log'],
    [],
    ['Broker', 'Directory', 'a', 'b'],
    ['Broker', 'Directory', 'Monitor', 'Vault', 'a', 'b', 'c', 'd'],
    ['Monitor', 'Vault', 'c', 'd'],
  ])
  // Lit, the API looks as an actor under a pointer: a heavier contour, its name on the ink, and its shadow glows in
  // its colour. The log, which plays later, does not, and the browser, which has no part, stands back with its name
  const [alone, hovered, left] = looks
  expect(alone).toEqual({ rim: ['9px', alone.rim[1]], inked: [true, false], glow: true, rest: ['0.35', '0.35'] })
  expect(alone.rim[1]).not.toBe('9px')
  // a mouse over the log wins: the log is the one drawn so, and the API is not, though it still plays
  expect(hovered).toMatchObject({ rim: [alone.rim[1], '9px'], inked: [false, true], glow: false })
  // and once it has left, the light is the clock's again
  expect(left).toEqual(alone)
  // from far, where the names are left out, the glow is a point of light, twice as large and more
  expect(cases!.film.glows).toEqual(['1.2', '2.2'])
})

check('Motion: the camera goes ahead of a long message, and rests on who gets it before it lands', () => {
  // halfway through its seconds the camera is on the message, between the two; at two thirds it rests on who gets it,
  // whole with its name, and still at nine tenths; who sends it is out of the stage by then
  expect(cases!.film.ahead).toEqual([
    [false, false],
    [true, false],
    [true, false],
  ])
})

check('Motion: what runs along a route is on the stage, wherever along its way the step is paused', () => {
  // A long message on the floor, one across a flat map, and the walk of a trail as a chart around the end of a row,
  // each at three moments of its way: the camera rests ahead of it, and no further than has it five pixels inside the
  // stage. With nothing to hold it the camera left each of them behind, tens of pixels past an edge
  expect(cases!.film.kept.map((way) => way.map((inside) => inside >= 5))).toEqual([
    [true, true, true],
    [true, true, true],
    [true, true, true],
  ])
})

check('Motion: what runs stays on the stage at every frame, from round to round, paused and late', () => {
  const { rounds, together, paused, resumed, late } = cases!.film.live
  // No nearer an edge than 6% of the stage, or than it was as it set off, where a shot that holds fifteen cells has
  // it nearer: to half a hundredth, two pixels of this stage
  const held = ([first, least]: number[]) => least >= Math.min(0.06, first) - 0.005
  // Two messages one after the other, the second leaving eight cells from where the first lands. The camera turned
  // to the second before the first had landed, which was 61 px past an edge; held to the first alone, it had the
  // second 47 px past one as it set off, 12% of the stage. The stage shows both places as the one lands and the
  // other leaves: the second sets off on it
  expect(rounds.map(held)).toEqual([true, true])
  expect(rounds[1][0]).toBeGreaterThan(0.055)
  // Two that play together fourteen cells apart, and their answer: the camera closed on the answer while they were
  // on their way, and a stage held to them by its place alone showed neither, each 5% past an edge. It shows as
  // much more as holds both, and the answer sets off on it
  expect(together.map(held)).toEqual([true, true, true])
  expect(together.map(([, least]) => least > 0.03)).toEqual([true, true, true])
  expect(together[2][0]).toBeGreaterThan(0.055)
  // so both are there in a step the handle pauses as they land, once the camera has rested
  expect(paused.map((near, i) => held([together[i][0], near]))).toEqual([true, true])
  // and played again, the camera goes on from where it rested: half a hundredth of what it shows in a frame, no leap
  expect(resumed).toBeLessThan(0.03)
  // A frame that comes a fifth of a second late finds the message that far on, and the camera with it. Without the
  // hold it was 37 px off the stage. The view goes as far at once as it had to in that time, and for each sixtieth
  // of a second of it no faster than in any other frame
  expect(late[0]).toBeGreaterThan(0.055)
  expect(late[1]).toBeGreaterThan(0)
  expect(late[1]).toBeLessThanOrEqual(late[2])
})

check("Motion: the view is the reader's as soon as it is pressed, who has no part stands back, and off is off", () => {
  const { taken, rest, pressed, whole, sign, lit, band } = cases!.film
  // the clock went on to the end of the message, and the camera did not follow it
  expect(taken).toBeLessThan(1)
  expect(rest).toEqual(['0.35', '1'])
  // on, still on for the story mounted next in the element, then off: the whole drawing, and nothing left moved
  expect(pressed).toEqual(['true', 'true', 'false'])
  expect(whole).toBe(true)
  // the control shows the square that stops it while it is on, and its camera again once it is off
  expect(sign).toEqual([
    ['0', '1'],
    ['1', '0'],
  ])
  // Its band is a line around it, with its name in it in ink, until it is pressed: then the band fills it, and it
  // is round, with the square alone, in white
  expect(band).toEqual([
    ['named', '2px', false, 'ink'],
    [32, '2px', true, 'rgb(255, 255, 255)'],
    ['named', '2px', false, 'ink'],
  ])
  // While it is on, Back and Next carry its band, to say what to press: Next beats, Back is fainter and as good
  // to press. Off, they are the two buttons they were
  expect(lit).toEqual(['linear-gradient tts-flow, tts-beat 1', 'linear-gradient tts-flow 0.55', 'none none 1'])
})

check('one button runs a step: it pauses it, plays it on, and once the step is over plays it again', () => {
  // Space does what the button says, and the step drawn again starts from its first second
  expect(cases!.runs).toEqual({ says: ['Pause', 'Play', 'Pause', 'Replay this step', 'Pause'], again: true })
})

check('on a map a press that moves nothing picks a node, and a second press or one on the floor lets it go', () => {
  const { mouse, finger, drag } = cases!.picks
  // what is pressed, what the side says and how many moves were told of: where the keyboard goes after a press, and
  // whether the pointer is still said to hover, are the browser's
  const picked = (state: string) => state.split(', ').filter((_, i) => i === 0 || i === 3 || i === 4)
  const none = ['none', 'Select a node to read its notes and links', '0']
  // a mouse: Cart, Cart again, the Web shop, the floor
  expect(mouse.map(picked)).toEqual([none, ['cart', 'Cart', '0'], none, ['web', 'Web shop', '0'], none])
  // a finger: Cart, then Cart again
  expect(finger.map(picked)).toEqual([['cart', 'Cart', '0'], none])
  // a press that moves the node is a drag: it is told, and picks nothing
  expect(picked(drag)).toEqual(['none', 'Select a node to read its notes and links', '1'])
  // and a node a press or a finger gave the keyboard to wears no ring, being lit, where a browser rings any shape that
  // has the keyboard
  const rings = [...mouse, ...finger, drag].map((state) => state.split(', ')[5])
  expect(rings).toContain('none')
  expect(rings.filter((ring) => ring !== 'none' && ring !== '-')).toEqual([])
})

check('a drag returning to its origin leaves the map selection alone', () => {
  expect(cases!.picks.roundTrip.split(', ')[0]).toBe('none')
})

check(
  'on a map the snapshot says the node a mouse, a finger, a key or a link picked, and a pointer or drag none',
  () => {
    const { mouse, keys, finger, drag, roundTrip, activated } = cases!.picks
    // what is pressed and what the page was told is selected, at every moment: a pointer that hovers over another node
    // on its way, and a drag, change neither
    for (const state of [...mouse, ...keys, ...finger, drag, roundTrip, activated]) {
      const parts = state.split(', ')
      expect([state, parts[6]]).toEqual([state, parts[0] === 'none' ? 'null' : parts[0]])
    }
  },
)

check(
  'a page selects a node of a graph by its id and a bar by its place, in space and on a map, and follows it',
  () => {
    const { space, map, kept } = cases!.selection
    const hint = 'Select a node to read its notes and links'
    expect(space).toEqual([
      `null · none · ${hint}, or a bar to read the links it counts · page · 0 · 0`,
      // a string is the id of a node, `'0'` among them: it is pressed, the side says it, and the page keeps the keyboard
      '"0" · 0 · Zero · page · 1 · 0',
      // the one selected again changes nothing, and nobody is told
      '"0" · 0 · Zero · page · 1 · 0',
      // a number is the place of a bar among the items: the first is one
      '0 · bar 0 · Calls · page · 2 · 0',
      // an id no node has changes nothing
      '0 · bar 0 · Calls · page · 2 · 0',
      // none lets it go, and none again changes nothing
      `null · none · ${hint}, or a bar to read the links it counts · page · 3 · 0`,
      `null · none · ${hint}, or a bar to read the links it counts · page · 3 · 0`,
    ])
    expect(map).toEqual([
      `null · none · ${hint} · page · 0 · 0`,
      '"0" · 0 · Zero · page · 1 · 0',
      '"0" · 0 · Zero · page · 1 · 0',
      // a map draws no bar, and a number changes nothing
      '"0" · 0 · Zero · page · 1 · 0',
      '"0" · 0 · Zero · page · 1 · 0',
      `null · none · ${hint} · page · 2 · 0`,
      `null · none · ${hint} · page · 2 · 0`,
    ])
    // the node selected again leaves the side and the view as they were, in both
    expect(kept).toEqual([true, true, true, true])
  },
)
check('an actor that is dragged is under the pointer at every move, and what the move changes eases in', () => {
  for (const model of ['floor', 'flat'] as const) {
    const { under, drawn, name, beside, gone, moved, told, lands, kept } = cases!.carried[model]
    // Under the pointer, to two pixels, after a move of a few pixels, which leaves it in its cell and draws nothing
    // again, and after one to another cell, which does: the drawing is the one of the cell it would be let go on
    expect([model, under[0] < 2, under[1] < 2, drawn]).toEqual([model, true, true, [false, true]])
    // its name went with it, and is by its shape still right after the move to another cell, a long one: it does not
    // glide there from where it was while its shape is under the pointer already
    expect([model, name < 2, beside < 2]).toEqual([model, true, true])
    // The routes that were there are still on the stage as the cell changes, going, under the new ones, which are
    // marked to come; then they are gone. So a reader sees what the move changed
    expect([model, gone[0] > 0, gone[1], moved]).toEqual([model, true, 0, true])
    // nothing is told while the pointer is down, and one move once it lets go, at once
    expect([model, told]).toEqual([model, [0, 1]])
    // let go, it glides from the pointer into its cell, and is there a moment later with nothing of its own left
    expect([model, lands]).toEqual([model, [true, true]])
    // And every name glides with its shape then, from where each was drawn. The name of an actor whose id is the
    // word `undefined`, which the player once took for the one nobody holds; and of the actor beside it when the
    // pointer lets go two frames after a cell changed, which glided from where it was as its card jumped to where
    // it was going
    expect([model, ...kept.map((moved) => moved < 2)]).toEqual([model, true, true])
  }
})

check('a pause between two steps holds the plate that grows, and no tip is under the dot that leaves', () => {
  // held short of its place where the pause found it, still there a moment later, and in its place once it plays on
  expect(cases!.between.plate).toEqual([true, true, true])
  // the message of the step before leaves from the end of its line, whose thin line has no tip under it meanwhile,
  // and has it again once the dot has gone
  expect(cases!.between.tip).toEqual([1, false, 0, true])
  // A film out of sight holds by itself: the step its page asks for then is held from its first frame, the plate that
  // grows with it too, which `running` once held before the step had made it
  expect(cases!.between.unseen).toEqual([true, true])
  // and a step that changes as its message comes in, the dot a few units short of the end of its line and over it,
  // has no tip under that dot either, on the floor and flat
  expect(cases!.between.lands).toEqual([true, true, true, true])
})

check('a page puts back the actors a reader dragged, as Put the actors back does, and follows when it may', () => {
  const { page, button } = cases!.putBack
  const moments = [
    'mounted: false, 0 told, step 1',
    // a gesture taken from the reader moves nothing and tells nothing, and with nothing moved nothing is put back
    'a drag taken from the reader: false, 0 told, step 1',
    'put back with none moved: false, 0 told, step 1',
    // once a drag is let go, an actor stands elsewhere, in the mount of the text the holder wrote too
    'dragged, written and mounted again: true, 1 told, step 1',
    'dragged again, written and mounted again: true, 2 told, step 1',
    // the handle a later mount replaced puts back nothing of the story after it
    'put back by the handle a mount replaced: true, 2 told, step 1',
    // one move, and the step stays
    'put back: false, 3 told, step 1',
    'written and mounted again: false, 3 told, step 1',
    'put back with every actor home: false, 3 told, step 1',
    // a text written another way starts from the places it says, and so does what puts them back
    'dragged, then written another way: false, 4 told, step 1',
    'put back in the other text: false, 4 told, step 1',
    'put back once let go: false, 4 told, step 1',
  ]
  // The button of the page keeps the keyboard throughout. A press on Put the actors back, which then goes, leaves it in
  // the player, and once the player lets the element go it is nowhere, as the element is the page's again
  expect(page.said).toEqual(moments.map((moment) => `${moment}, page`))
  expect(button.said).toEqual(
    moments.map((moment, i) => `${moment}, ${i < 6 ? 'page' : i < moments.length - 1 ? 'player' : 'elsewhere'}`),
  )
  // The moves the holder was told of: each drag names its actor, and gives every actor a cell. Putting them back names
  // none, gives the browser the cell the text gave it and the service, which the layout placed, none; with the model
  expect(page.told).toEqual([
    '{"id":"web","at":{"web":[2,0],"api":[0,0]},"model":"floor"}',
    '{"id":"api","at":{"web":[2,0],"api":[0,1]},"model":"floor"}',
    '{"at":{"web":[1,0],"api":[]},"model":"floor"}',
    '{"id":"web","at":{"web":[2,0],"api":[0,0]},"model":"floor"}',
  ])
  // the page and the button do the same: the same moves, the text back to the byte, the same drawing in the frame
  expect([button.told, button.same, button.view]).toEqual([page.told, true, page.view])
  expect(page.same).toBe(true)
})

check('a map node accepts an assistive click and Escape from a panel link returns focus to its node', () => {
  expect(cases!.picks.activated.split(', ')[0]).toBe('web')
  expect(cases!.picks.escapeFocus).toBe('web')
  expect(cases!.picks.paused).toBe(true)
})

check('a graph panel on the page leaves the controls and margins of a story with every link intact', () => {
  const [before, after] = cases!.picks.storyLayout
  expect(after).toEqual(before)
})

check('on a map a pointer that hovers a node shows its streams, in a canvas and in a page, then the one picked', () => {
  // Cart, picked, talks to two nodes; the Bank under the pointer to one; and with the pointer gone, Cart again
  expect(cases!.hovers).toEqual([
    [2, 1, 2],
    [2, 1, 2],
  ])
})

check('the rules of a map name its own drawing: a story beside it keeps every route it draws', () => {
  const [all, seen] = cases!.traced
  expect(all).toBeGreaterThan(0)
  expect(seen).toBe(all)
})

check('the dashes of a map run, and stand still in the drawing itself for a reader who asked for less motion', () => {
  const [moving, still] = cases!.quiet.dashes
  // a link and its stream, each at two moments of the clock
  expect([moving[0] !== moving[1], moving[2] !== moving[3]]).toEqual([true, true])
  expect(still).toEqual(['0px', '0px', 'absent', 'absent'])
})

check('standalone pictures play on their own and hold the last frame for a reader who asks for less motion', () => {
  const [moving, still] = cases!.quiet.pictures
  expect(moving).toHaveLength(4)
  for (const [first, next] of moving) {
    expect(first.dot).not.toBeNull()
    expect(next.dot).not.toBeNull()
    expect(next.dot).not.toBe(first.dot)
  }
  // The floor, the flat story and the image endpoint all keep the last caption, line and prize.
  for (const i of [0, 1, 2]) {
    expect(moving[i][0].growing).toBe(1)
    expect(moving[i][1].words).toEqual(['first', '1/2 · Send'])
    expect(moving[i][2].words).toEqual(['last', '2/2 · Deliver'])
    for (const frame of still[i]) {
      expect(frame).toEqual({ dot: null, growing: 0, whole: 1, words: ['last', '2/2 · Deliver'], scale: 'none' })
    }
  }
  // The links of a 3D graph have no moving dots either.
  expect(still[3].map((frame) => frame.dot)).toEqual([null, null, null])
})

check('a live change to less motion ends a film, keeps the selected node and stops the canvas gliding', () => {
  const {
    states: [playing, reduced],
    turned,
    zoom,
    back,
    replay,
    late,
  } = cases!.quiet
  // the page answered each change, in its own time
  expect(late).toEqual([])
  expect(playing).toEqual({
    step: '1',
    followed: [true, true, false],
    film: true,
    control: 'true',
    drawing: true,
    graph: true,
    selected: 'API',
    hidden: false,
  })
  // a page that follows the film hears of each change of the preference, the one that leaves the film off too
  expect(reduced).toEqual({
    ...playing,
    followed: [false, false, true],
    film: false,
    control: null,
    drawing: false,
    graph: false,
    hidden: true,
  })
  expect(turned).toEqual(reduced)
  expect(zoom).toBe('1.25')
  expect(back).toEqual({ ...playing, followed: [false, false, false], film: false, control: 'false', drawing: false })
  expect(replay).toEqual({ ...back, drawing: true })
})

check(
  'on a map Tab reaches every node, the one it is on is lit, Enter and Space pick it, and Escape lets it go',
  () => {
    const hint = 'Select a node to read its notes and links'
    expect(cases!.picks.keys).toEqual([
      // from the button that runs the map
      `none, page, none, ${hint}, 0, -, null`,
      // Tab: the first node has the keyboard, and is lit as under a pointer, with a ring in the ink: it is not selected
      `none, customer, customer, ${hint}, 0, solid, null`,
      // Enter picks it, and the snapshot says it is selected
      'customer, customer, customer, Customer, 0, solid, customer',
      // Tab: the next one is lit, and the one picked stays picked
      'customer, web, web, Customer, 0, solid, customer',
      // Space picks that one
      'web, web, web, Web shop, 0, solid, web',
      // Escape lets it go
      `none, web, web, ${hint}, 0, solid, null`,
      // Tab goes on through every node, in the order of the map, and out of it
      `none, cart, cart, ${hint}, 0, solid, null`,
      `none, cache, cache, ${hint}, 0, solid, null`,
      `none, bank, bank, ${hint}, 0, solid, null`,
      `none, page, none, ${hint}, 0, -, null`,
    ])
  },
)

check('the row of a long story, under real keys: Tab goes through its marks, Enter and a press open a group', () => {
  const { tab, enter, press, leave } = cases!.keys
  const steps = (from: number, to: number) =>
    Array.from({ length: to - from + 1 }, (_, i) => `Step ${from + i}: Call ${from + i}`)
  // at the first step, the steps of the first group and a mark for each other group, then Next and every link
  expect(tab).toEqual([
    'Step 1: Call 1 (current)',
    ...steps(2, 7),
    'Steps 8 to 14',
    'Steps 15 to 21',
    'Steps 22 to 28',
    'Steps 29 to 35',
    'Next step: Call 2',
    'Show every link at once',
  ])
  // Enter on a group goes to its first step, whose mark the keyboard stays on, and the group opens
  expect(enter).toEqual([
    'Step 15: Call 15 (current)',
    'Step 15 / 35',
    ['Steps 1 to 7', 'Steps 8 to 14', ...steps(15, 21), 'Steps 22 to 28', 'Steps 29 to 35'].join(' | '),
  ])
  // and so does a press of the mouse
  expect(press).toEqual([
    'Step 29: Call 29 (current)',
    'Step 29 / 35',
    ['Steps 1 to 7', 'Steps 8 to 14', 'Steps 15 to 21', 'Steps 22 to 28', ...steps(29, 35)].join(' | '),
  ])
  // A step back closes that group into the mark the keyboard is on, which keeps it. From the step before, a step on
  // puts the mark of that step away with its group, and the mark of the step on screen takes the keyboard
  expect(leave).toEqual(['Steps 29 to 35', 'Step 28: Call 28 (current)', 'Step 29: Call 29 (current)'])
})

check(
  'a toolbar of the page over a story with no controls, under real keys: one step a press, none past an end, Pause, Play and Stop, and the keyboard stays',
  () => {
    const said = (step: number) =>
      [
        '1 of 4: She pays | Flow A · Step 1 / 2 | Step 1: She pays | Next step: The bank answers',
        '2 of 4: The bank answers | Flow A · Step 2 / 2 | Step 2: The bank answers | Next flow: An order is refunded',
        '3 of 4: He asks for his money | Flow B · Step 1 / 2 | Step 1: He asks for his money | Next step: The money goes back',
        '4 of 4: The money goes back | Flow B · Step 2 / 2 | Step 2: The money goes back | The end',
      ][step]
    expect(cases!.toolbars).toEqual([
      `next | ${said(0)} | drawn`,
      // Next of the page, three times to the end, and once more, which changes nothing
      `next | ${said(1)} | drawn`,
      `next | ${said(2)} | drawn`,
      `next | ${said(3)} | drawn`,
      `next | ${said(3)} | kept`,
      // Replay plays the step again
      `replay | ${said(3)} | drawn`,
      // Back, three times to the start, and once more
      `back | ${said(2)} | drawn`,
      `back | ${said(1)} | drawn`,
      `back | ${said(0)} | drawn`,
      `back | ${said(0)} | kept`,
      // the button of the second flow opens its first step
      `An order is refunded | ${said(2)} | drawn`,
      // → twice on the player, the second at the end; R; ←
      `player | ${said(3)} | drawn`,
      `player | ${said(3)} | kept`,
      `player | ${said(3)} | drawn`,
      `player | ${said(2)} | drawn`,
      // Pause of the page holds the step, and again changes nothing; Play goes on, and again changes nothing; Stop
      // draws the first step at its start, paused, twice; Play plays it. Each keeps the keyboard on its button, and
      // the page is told what the button of the player would say
      `pause | ${said(2)} | kept | paused | Play`,
      `pause | ${said(2)} | kept | paused | Play`,
      `play | ${said(2)} | kept | playing | Pause`,
      `play | ${said(2)} | kept | playing | Pause`,
      `stop | ${said(0)} | drawn | paused | Play`,
      `stop | ${said(0)} | drawn | paused | Play`,
      `play | ${said(0)} | kept | playing | Pause`,
    ])
  },
)

check(
  'the list of the flows of a story, under real keys, a real mouse and a finger: it opens, is walked and closes',
  () => {
    const { keys, mouse, finger, phone } = cases!.lists
    const [A1, B1, B2] = ['Flow A · Step 1 / 2', 'Flow B · Step 1 / 2', 'Flow B · Step 2 / 2']
    expect(keys).toEqual([
      `closed, control, ${A1}`,
      // Enter opens the list, and the keyboard stays on the control
      `open, control, ${A1}`,
      // Tab walks the list, from the first flow, and Shift Tab goes back
      `open, flow 0, ${A1}`,
      `open, flow 1, ${A1}`,
      `open, flow 0, ${A1}`,
      // Escape closes it, and gives the keyboard back to the control
      `closed, control, ${A1}`,
      // Enter on a flow of the list opens it on its first step, and the keyboard is on the control again
      `open, control, ${A1}`,
      `open, flow 0, ${A1}`,
      `open, flow 1, ${A1}`,
      `closed, control, ${B1}`,
      // where the arrows still go from step to step
      `closed, control, ${B2}`,
    ])
    // A press on the control opens the list, and a press on a flow opens that flow. A press anywhere else closes it
    expect(mouse).toEqual([
      `open, control, ${B2}`,
      `closed, control, ${A1}`,
      `open, control, ${A1}`,
      `closed, page, ${A1}`,
    ])
    // and so does a finger, on a phone, where the list is inside the window, 8 pixels from its edges at least
    expect(finger).toEqual([`open, control, ${A1}`, `closed, control, ${B1}`])
    const [left, right, bottom, width, height] = phone
    expect([left >= 8, right <= width - 8, bottom <= height - 8 + 0.5, width, height]).toEqual([
      true,
      true,
      true,
      414,
      740,
    ])
  },
)

check('a film of actors alone stays at zero through the first rest, and a single written step loops', () => {
  expect(cases!.rests.errors).toEqual([])
  expect(cases!.rests.films).toEqual([
    ['floor', 0, true, false],
    ['floor', 0, false, true],
    ['flat', 0, true, false],
    ['flat', 0, false, true],
  ])
})

check('a film has Motion on, holds out of the window, goes from step to step and round again, until a press', () => {
  const { motion, held, steps, scene, watch, commands } = cases!.plays
  expect(motion).toBe('true')
  // while it plays its scene takes no pointer, so the wheel and a finger scroll the page past it; pressed, it does
  expect(scene).toEqual(['none', 'auto'])
  // Its clock is stopped under the window, runs in it, and stops again each time the film leaves. Held by its page it
  // stops, and stays stopped when it comes back into the window, until the page lets it go
  expect(held).toEqual(['true', 'false', 'true', 'false', 'true', 'true', 'false'])
  // each step goes on to the next and the last to the first; after a press on the scene the step on screen stays
  expect(steps).toEqual([1, 2, 0, 0])
  // a film only to watch is no reader's: a press and the keyboard leave it a film, whose scene takes no pointer
  expect(watch).toEqual(['true', 'none'])
  // Its page pauses it and plays it on, from where it was, and a second press changes nothing; the window does not
  // undo a pause. Paused once its step and its rest are over, it waits, and goes on once played. Stopped, it is the
  // first step at its start, in the window too; played, that step plays and the film goes no further; over, it plays
  // again. What the page is told and what the button would do agree at every command
  expect(commands).toEqual([
    'pause: 1 paused film held at 0 Play kept',
    'pause: 1 paused film held at 0 Play kept',
    'out of the window and back: 1 paused film held at 0 Play kept',
    'play: 1 playing film runs Pause kept',
    'play: 1 playing film runs Pause kept',
    'pause past its rest: 1 paused film held at 60 Play kept',
    'play, and the film goes on: 2 playing film runs Pause drawn',
    'out of the window: 2 paused film held Play kept',
    'stop: 0 paused no film held at 0 Play drawn',
    'back in the window: 0 paused no film held at 0 Play kept',
    'stop: 0 paused no film held at 0 Play drawn',
    'play: 0 playing no film runs Pause kept',
    'past its end and its rest: 0 ended no film runs Replay this step kept',
    'play: 0 playing no film runs Pause drawn',
  ])
})

check(
  'a page zooms and fits each canvas as its buttons and keys do, and keeps the keyboard, the step and the angle',
  () => {
    const { moves, kept, canvas, bare, motion, told } = cases!.framed
    const players = ['story', 'story, flat', 'map of a graph', 'graph']
    // twice in, once out, then the whole drawing: the three twins end in the same view, and the button keeps the
    // keyboard
    expect(moves).toEqual(
      players.flatMap((name) =>
        ['zoom in', 'zoom in', 'zoom out', 'show the whole diagram'].map((what) => `${name}, ${what}: same, page`),
      ),
    )
    // the drawing and the step of a player of steps and of a map, the angle and the node selected of a graph
    expect(kept).toEqual(players.map((name) => `${name}: kept, kept`))
    // a story and a graph as a canvas can be framed, and in a page they cannot
    expect(canvas).toEqual([true, true, false, false])
    // with no controls a graph has no button that frames it, its stage takes the keyboard, a command and a key both
    // zoom, and its panel and its legend are there
    expect(bare).toEqual([0, true, true, true, true])
    // under Motion the view stays where the command left it, and the step plays on in the same drawing
    expect(motion).toEqual([true, true, true])
    // and no move is told: framing moves nobody
    expect(told).toBe(0)
  },
)

check('a page sets the choices: Motion off ends a film on its step, and words put away keep the keyboard', () => {
  const { films, away, reduced, trail, focus } = cases!.chose
  // Motion off ends a film for good on the step on screen, which plays on: the scene takes the pointer, nobody is lit,
  // the whole drawing is back, no next step comes past the end and the rest, and the same value again changes nothing
  expect(films).toEqual(
    ['only to watch', 'controls'].map(
      (film) =>
        `${film}: film, Motion offered, playing at 1 · no film, no Motion offered, playing at 1 · auto · 0 lit · whole · no film at 1 · same`,
    ),
  )
  // a film held out of the window plays on once Motion is off, but where its page holds it, and less motion then
  // motion again bring back no film: the step is drawn still
  expect(away).toEqual(
    [
      ['let play', 'playing'],
      ['held', 'paused'],
    ].map(
      ([film, then]) =>
        `${film}: film, Motion offered, paused at 1 · no film, no Motion offered, ${then} at 1 · no film, no Motion offered, ended at 1`,
    ),
  )
  // for less motion no Motion is offered, and a page turns none on; once motion is allowed it does
  expect(reduced).toEqual([
    'no film, no Motion not offered, ended at 1',
    'no film, no Motion offered, ended at 1',
    'no film, Motion offered, playing at 1',
    'no film, no Motion not offered, ended at 1',
  ])
  // a trail under Motion leaves out the cards ahead of its walk, and has them all once it is off, floor and chart; one
  // its page holds has them all too, and stays held
  expect(trail).toEqual([
    [5, 3, 5, 5, 1],
    [5, 3, 5, 5, 1],
  ])
  // the words put away give the keyboard they had to the player and close the list; a button of the page keeps it, a
  // value that is no boolean changes nothing, Escape brings the words back, and the player keeps its name throughout
  expect(focus).toEqual([
    'AAn order is placed2 steps, open, words, named',
    'player, closed, bare, named',
    'page, closed, bare, named',
    'page, closed, bare, named',
    'player, closed, words, named',
  ])
})

check('a film only to watch plays on once motion is allowed again, held by its page or out of the window', () => {
  // a film, its drawing moves, it is held
  const [on, still, held] = [
    [true, true, false],
    [false, false, false],
    [true, true, true],
  ]
  expect(cases!.resumes).toEqual({
    // played on; held by its page; out of the window; stopped by its page, then still for less motion, and still once
    // motion is allowed again; and, mounted for less motion, still
    states: [
      on,
      still,
      on,
      held,
      still,
      held,
      on,
      held,
      still,
      held,
      on,
      [false, true, true],
      still,
      still,
      still,
      still,
    ],
    // from the step it stopped on, then the next after its rest; the first step, once stopped
    steps: [1, 2, 0],
  })
})

check(
  'the flat view: its labels hold their size through a zoom, Motion follows its messages, and a film plays it',
  () => {
    const { tall, film, plays, tile } = cases!.flat
    // 11 pixels at least and 14 at most, and never more than twice what the drawing has, which its longest name,
    // Browser, has room for on its card (`player.test.ts` has the names that fill theirs): fitted in a phone and at
    // the closest. At the farthest the labels are beside the drawing what they were with the whole of it in sight:
    // they shrink with it
    const most = Math.min(2, 104 / (7 * 7.3))
    const [fitted, closest, farthest] = tall
    for (const [words, drawn] of [fitted, closest]) {
      expect(words).toBeCloseTo(Math.min(most * drawn, Math.min(14, Math.max(11, drawn))), 1)
    }
    expect(farthest[0] / farthest[1]).toBeCloseTo(fitted[0] / fitted[1], 2)
    expect([tall.length, closest[1] > 40, farthest[1] < fitted[1] / 2]).toEqual([3, true, true])
    // The camera holds who sends and who gets the message, one on each side, from before it leaves, and rests there
    // while it runs; then it holds the two who took part, which are the same two. The map of these four is two
    // lines of two cards, and a line of it is as wide as the map: the camera stands about as far as it does with the
    // whole map in sight, the two cards with air beside them
    const [close, halfway, group] = film
    const inside = (at: number[]) => at.every((part) => part > 0.05 && part < 0.95)
    expect([close.size > 0.9 && close.size < 1.1, inside(close.from), inside(close.to)]).toEqual([true, true, true])
    expect([close.from[0] < 0.5, close.to[0] > 0.5]).toEqual([true, true])
    expect(halfway.size).toBeCloseTo(close.size, 2)
    expect([inside(halfway.from), inside(halfway.to)]).toEqual([true, true])
    expect([inside(group.from), inside(group.to)]).toEqual([true, true])
    expect(group.size).toBeCloseTo(close.size, 2)
    // and a film goes from step to step, and from the last to the first
    expect(plays).toEqual([1, 2, 0])
    // While it plays, the tile of an actor takes no pointer, as nothing of its scene does: a finger that lands on a
    // picture scrolls the page past the film. On a map that is no film the whole tile is the actor's
    expect(tile).toEqual(['none', 'all'])
  },
)

check(
  'Motion: a message to a zone is held with the point of the edge it lands on, and the step ends on the whole plate',
  () => {
    // on the floor, then flat
    expect(cases!.edge).toHaveLength(2)
    for (const [i, { lands, whole }] of cases!.edge.entries()) {
      // as the release lands, the point of the edge it lands on is in the stage, with CI, which sent it
      expect([i, lands.map((part) => part > 0.05 && part < 0.95)]).toEqual([i, [true, true]])
      // once the step is over, the camera has drawn back to the whole plate of production, and to its title
      expect([i, whole]).toEqual([i, [true, true]])
    }
    // The plate answers on the clock: on the floor its edge is drawn again from the second the release lands, and flat
    // the zone has the ring of who takes part for the whole step, as an actor has. The last two on the floor are
    // the edge and the patch of the title at rest when the message to production ends its step.
    expect(cases!.edge.map(({ answered }) => answered)).toEqual([
      ['0', '1', '1', '1'],
      ['1', '1'],
    ])
  },
)

check('an actor that comes at a step grows out of its place, and one the reader steps back from shrinks away', () => {
  const { came, names, off, left } = cases!.pop
  // nobody grows at the first drawing, nor when a step is played again: only who was not there the step before
  expect(came).toEqual([[], ['db', 'log'], []])
  expect(names).toBe(2)
  // from the foot of the shape, which is the middle of the shadow it stands on
  expect(off).toBeLessThan(5)
  // stepping back, the two shrink and are no longer actors of the scene, and then they are gone
  expect(left).toEqual([2, 2, 2])
})

check('the line of a message that had landed goes into its end when the reader moves on, under the shapes', () => {
  const { whole, left, gone, dots } = cases!.undrawn
  // the one message of the first step, whole once its clock is past its end
  expect(whole).toBe(1)
  // at the next step it is written under every shape again, told it is one long, and goes from its tail
  expect(left).toEqual(['true 1 tts-undraw'])
  // then it is gone
  expect(gone).toBe(0)
  // What ran along it stood on its end, in the place of the tip: it is still there as the reader moves on, where it
  // stood, marked to go after the line, and then it is gone
  expect(dots).toEqual([1, 1, 0, 0])
})

check('a pause holds the line that goes into its end where it is, as it holds the drawing', () => {
  // still in the page, and where it stopped, past the time it takes to go
  expect(cases!.undrawn.held).toEqual([true, true])
})

check('a reader who moves on and straight back takes the lines that go into their ends away with their step', () => {
  // The two lines of the second step that are whole leave, with a button then a key, and with a key then a button:
  // the answer of the database, whose request stepped back as it set off on the same route, and the line to the log.
  // None is still in the page, and none goes again in the step the reader is back at
  expect(cases!.undrawn.again).toEqual([
    [2, 0, 0],
    [2, 0, 0],
  ])
})

check('a dot sets off slowly, is fastest halfway and slows down to land, the head of its line under it', () => {
  const { held, gap, off } = cases!.eased
  // three messages, on the floor and flat, at five moments of the seconds of each
  expect(held).toBe(30)
  expect(gap).toBeLessThan(0.5)
  // the head is as far along its way, all of which a dot runs, as `eased` says: at one speed it would be up to 0.09
  // off
  expect(off).toBeLessThan(0.01)
})

check('a zone that comes grows from the middle of its plate before its actor, and shrinks after it going back', () => {
  const { first, marked, came, off, grew, again, leaving, left, gone, waits, calm } = cases!.plates
  // at the first drawing the subnet is not on the stage, and nothing grows: two plates, and their two titles
  expect(first).toEqual([4, 0])
  // At the next step the plate and the title of the subnet come, and the Lambda and its name wait a turn for the
  // plate. The zone of AWS was there and the subnet is in it: it does not come again
  expect(marked).toEqual(['true 0', 'true 0', 'true 1', 'true 1', '2'])
  // At each moment, how large the plate is, how solid its title, how large the Lambda and how solid its name. The plate
  // grows past its size and back while the Lambda waits, nowhere to be seen; its title comes once it is nearly there.
  // The Lambda starts growing once the plate has nearly grown, and its name comes after it
  const at = (t: number) => came.find(([second]) => second === t)!.slice(1)
  const [plate, title, lambda, name] = at(0.15)
  expect([plate > 0.1 && plate < 0.9, title, lambda, name]).toEqual([true, 0, 0, 0])
  expect(at(0.3)[0]).toBeGreaterThan(0.95)
  expect(at(0.3).slice(1)).toEqual([0, 0, 0])
  expect(at(0.45)[0]).toBeGreaterThan(1)
  expect([at(0.45)[2] > 0, at(0.45)[2] < 0.5, at(0.45)[3]]).toEqual([true, true, 0])
  expect(at(1.4)).toEqual([1, 1, 1, 1])
  // from the middle of the plate, which does not move as it grows
  expect(off).toBeLessThan(1)
  // The plate of AWS was there, around Cognito alone, and holds the subnet from this step: it grows from the plate it
  // was, one animation, to the taller one it is
  expect(grew).toEqual([1, true, true])
  // Nothing comes when the step is played again, nor when an actor dragged to another cell draws it again. Under
  // Motion the camera gives the labels their places again as it zooms, and the name of the Lambda still waits
  expect(again).toEqual([0, 1, 0])
  expect(waits).toEqual([1, 1])
  // Stepping back the Lambda shrinks, and the plate, which waits a turn for it, shrinks into its middle once it has:
  // at each moment how large the plate is, and how large the Lambda. Then both are gone, and the subnet with them
  expect(leaving).toEqual([1, 1, 1])
  const back = (t: number) => left.find(([second]) => second === t)!.slice(1)
  expect([back(0.45)[0], back(0.45)[1] > 0 && back(0.45)[1] < 0.5]).toEqual([1, true])
  expect(back(0.7)[0]).toBeGreaterThan(0.95)
  expect(back(0.7)[1]).toBe(0)
  expect([back(1)[0] > 0, back(1)[0] < 0.9]).toEqual([true, true])
  expect(back(1.3)).toEqual([0, 0])
  expect(gone).toEqual([0, 2, 0])
  // for a reader who asked for less motion nothing grows or shrinks: the plate is there at once, and gone at once
  expect(calm).toEqual([
    [0, 0, 3],
    [0, 0, 2],
  ])
})

check(
  'what a step says stays said: a label that stays glides, one that comes fades in, one that goes fades out, and a pause holds them',
  () => {
    const { glided, came, comes, turned, left, leaves, gone, again, held, calm } = cases!.said
    const [drawn, landed, row, back, home] = glided
    // As the second step is drawn the request is where it was, and once it has glided it is a row of labels higher,
    // piled on the answer, 26 units of the label. Stepping back it is first where it was at the second step, then
    // where it was at the first
    expect(drawn).toBeLessThan(1)
    expect(Math.abs(landed - row)).toBeLessThan(1)
    expect(row).toBeGreaterThan(10)
    expect([back < 1, home < 1]).toEqual([true, true])
    // The answer comes in, from nothing to solid in three tenths of a second, with its line: a line is a label too, and
    // the request, which stays, is not one that comes. The words beside the scene come in, and the value of the metric
    expect(came.filter((label) => label !== 'lead')).toEqual(['503'])
    expect([comes[0], comes[1] > 0 && comes[1] < 1, comes[2]]).toEqual([0, true, 1])
    expect(turned).toEqual(['tts-said', 'tts-fade'])
    // stepping back the answer goes, from solid to nothing in as long, and then it is gone
    expect(left.filter((label) => label !== 'lead')).toEqual(['503'])
    expect([leaves[0], leaves[1] > 0 && leaves[1] < 1, leaves[2]]).toEqual([1, true, 0])
    expect(gone).toBe(0)
    // the same step again moves no label, and for a reader who asked for less motion no label comes, goes or glides,
    // and the words and the metric are there at once
    expect(again).toBe(0)
    // Paused as the step changes, nothing moves: on, the request is where it was and the answer still nothing; back,
    // the request is where it was and the answer still solid. Once the step plays on, the request has glided its row
    // and the answer has come, or gone
    expect(held.map(([still, solid]) => [still < 0.5, solid])).toEqual([
      [true, 0],
      [true, 1],
    ])
    expect(held.map(([, , moved, solid]) => [Math.abs(moved - row) < 1, solid])).toEqual([
      [true, 1],
      [true, -1],
    ])
    expect(calm).toEqual(['0', '', ''])
  },
)

check(
  'a label of a story holds its size on the screen as the reader zooms in, and shrinks with the drawing from far',
  () => {
    const { tall, kept, same, tied, glides } = cases!.labels
    // 11 pixels at least and 14 at most, and never more than twice what the drawing has, which is as large as the
    // names of this floor still stand by their shapes: fitted, and at the closest
    const [fitted, closest, farthest] = tall
    for (const [words, drawn] of [fitted, closest]) {
      expect(words).toBeCloseTo(Math.min(2 * drawn, Math.min(14, Math.max(11, drawn))), 1)
    }
    // At the farthest, with more than the whole drawing in sight, a label is beside the drawing what it was with the
    // whole of it in sight, and so smaller on the screen: from far the labels do not grow over what they name
    expect(farthest[0] / farthest[1]).toBeCloseTo(fitted[0] / fitted[1], 2)
    expect(farthest[0]).toBeLessThan(fitted[0] / 2)
    // the zooms went past both ends: the drawing had its labels far larger, then far smaller
    expect(closest[1]).toBeGreaterThan(40)
    expect(farthest[1]).toBeLessThan(fitted[1] / 2)
    expect([kept, same]).toEqual([true, true])
    // The second label of a route is piled on the first, which stands beside the line and clear of it, so more than a
    // row and a half from the middle of the route: its line starts under it and ends on that middle, as the browser
    // draws the two, fitted in a phone, close up and from far
    expect(tied.map((lines) => lines.length)).toEqual([1, 1, 1])
    for (const [to, from] of tied.flat()) expect([to < 1, from < 1]).toEqual([true, true])
    // A label a zoom gives another place glides there, and its line with it, each time by an animation of its
    // `translate` and never by a transition of `transform`: while one runs Chrome draws the label off its place,
    // without the `translate` and the `scale` of its element
    const [transitions, glided, jumped] = glides
    expect([transitions, jumped]).toEqual([0, 0])
    expect(glided).toBeGreaterThan(0)
    // and so does the title of a zone, fitted, at the closest and at the farthest, and its icon is as tall as its words
    const { titles } = cases!.labels
    for (const [words, , icon] of titles) expect(icon).toBeCloseTo(words, 1)
    for (const [words, drawn] of titles.slice(0, 2)) {
      expect(words).toBeCloseTo(Math.min(2 * drawn, Math.min(14, Math.max(11, drawn))), 1)
    }
    expect(titles[2][0] / titles[2][1]).toBeCloseTo(titles[0][0] / titles[0][1], 2)
    expect([titles.length, titles[1][1] > 40, titles[2][1] < titles[0][1] / 2]).toEqual([3, true, true])
  },
)

check(
  'from far a canvas leaves out the names and the details of the shapes, all but the name under a mouse, and keeps every shape whole',
  () => {
    // `FAR` in player.ts. Fitted and at the closest a label is read, and every name and every detail is drawn. At the
    // farthest it is under 4 pixels, and the stage is `far`: the three names are left out, and so are the slots and
    // the screens of the shapes, so what is seen from there is the shapes, the routes and what runs along them. At
    // the three every face of a shape is drawn, the lid of the laptop with the rest
    const { tall, far, lit } = cases!.labels
    expect(tall.map(([words]) => words < 4)).toEqual([false, false, true])
    expect(far.map(([away, names, , faces]) => [away, names, faces])).toEqual([
      [false, 0, 0],
      [false, 0, 0],
      [true, 3, 0],
    ])
    expect(far.map(([, , details]) => details > 0)).toEqual([false, false, true])
    // a mouse over the API writes its name, and no other, and the name goes again with the mouse
    expect(lit).toEqual([['API'], []])
    // As far as a zoom goes, on the floor and flat, a browser and a phone keep their body and a laptop its lid, each
    // a group in `bezel`, with its contour, and every detail of the four shapes is left out
    expect(cases!.shapes.map(([away, faces, details, of]) => [away, faces, details === of && of > 0])).toEqual([
      [true, 0, true],
      [true, 0, true],
    ])
  },
)

check(
  'what runs along a route passes under the labels, and a label is sheer while a dot is under it, at any zoom',
  () => {
    const { order, scans } = cases!.under
    // every dot is written after the last shape and before the first label, so it is over the shapes and under the words
    expect(order).toBe(true)
    // with the whole drawing in sight, then zoomed in, where the player gave the labels other places
    expect(scans).toHaveLength(2)
    for (const [i, { missed, stray, turns }] of scans.entries()) {
      // whenever a dot has its middle under a label, the patch of that label lets it through; no patch does for a dot
      // that never came near it; and a patch turns sheer once, not at every edge the dot crosses nor again for the
      // answer that comes back under it a moment later
      expect([i, missed, stray, turns <= 1]).toEqual([i, 0, [], true])
    }
    expect(scans[0].under).toBeGreaterThan(3)
  },
)

check(
  'the labels of a flat map keep to their cells: no name lies over another or over a picture, from far either',
  () => {
    // nine actors in three zones in a scene 600 pixels wide, where a canvas used to write the names twice as large as
    // the drawing has them, over each other and over the pictures: with the whole map in sight, from far, and close up
    const [whole, far, close] = cases!.tidy
    // larger than the drawing has them, and no larger than the longest of them stands in its card, beside its picture
    expect([whole[0] > 1, whole[0] <= 2]).toEqual([true, true])
    expect(whole[1]).toBeLessThan(11)
    // from far they are beside the drawing what they were, and smaller on the screen
    expect(far[0]).toBe(whole[0])
    expect(far[1]).toBeLessThan(whole[1] / 2)
    // close up they are read at 14 pixels, smaller than the drawing has them
    expect(close[1]).toBeCloseTo(14, 0)
    expect(close[0]).toBeLessThan(1)
    // and at each of the three no two names lie over each other, and none over a picture
    expect(cases!.tidy.map(([, , names, pictures]) => [names, pictures])).toEqual([
      [0, 0],
      [0, 0],
      [0, 0],
    ])
    // From far a name is under 4 pixels, and the stage leaves every name out: the plates and their titles are what
    // the map is from there, and the names come back as the reader zooms in
    expect(cases!.tidy.map(([, , , , away, left]) => [away, left])).toEqual([
      [0, 0],
      [1, 9],
      [0, 0],
    ])
  },
)

check(
  'a pointer that hovers lights the actor under it and its links, a finger does not, and a drag keeps it lit',
  () => {
    // on the floor, then flat
    expect(cases!.hover).toHaveLength(2)
    for (const [i, { marks, drawn, hollow }] of cases!.hover.entries()) {
      const none = { over: [], aside: [], names: [], routes: 0, any: false }
      // API talks to the browser and to the database: its two routes are lit, and the log, which it has no link to,
      // stands aside. The route of the step on screen, from the database to the log, is none of its own
      const lit = { over: ['api'], aside: ['log'], names: ['API'], routes: 2, any: true }
      const [finger, mouse, again, dragged, left, log] = marks
      expect([i, finger, mouse, again]).toEqual([i, none, lit, lit])
      // while it is dragged it is still the one that is lit, on the stage drawn again with it in its new cell
      expect([i, dragged.over, dragged.names, dragged.any]).toEqual([i, ['api'], ['API'], true])
      expect([i, left]).toEqual([i, none])
      // The log has one route, to the database, and the lines of the step on it are its own: the line and its answer
      // as they grow, and the answer whole, since the line steps back as its answer sets off on the same route. The
      // answer is written from the log, the way it goes, and is lit all the same
      expect([i, log.over, log.routes]).toEqual([i, ['log'], 4])
      // its name is written in the paper on the ink; a route of its own is in the ink, heavier than a route, and any
      // other is fainter than a route is; who stands aside is as faint as an actor that stands back under Motion
      expect([i, drawn.name, drawn.routes, drawn.aside]).toEqual([i, [true, true], ['1 2.5px', '0.12 1.5px'], '0.35'])
      // On the floor the contour of its shape is nearly twice as heavy. Flat it wears an icon, which has no contour,
      // and a press in the middle of its card, beside the icon, is a press on the actor
      expect([i, drawn.rim, hollow]).toEqual(i ? [i, '', true] : [i, '9px', null])
    }
  },
)

check(
  'a label of a graph view holds its size through a zoom, makes room, and only the labels are written again',
  () => {
    const { tall, kept, same, page, worn, icons, panel, lines, roofs } = cases!.names
    // 11 pixels at least and 14 at most, fitted, at the closest and at the farthest, and no label over another, its
    // icon and all
    for (const [least, most, , crossed] of tall) {
      expect(least).toBeGreaterThan(10.9)
      expect(most).toBeLessThan(14.1)
      expect(crossed).toBe(0)
    }
    // close up every name has room; fitted in a phone one of the four is left out, and from far two are
    expect(tall.map(([, , written]) => written)).toEqual([3, 4, 2])
    expect([kept, same]).toEqual([true, true])
    // a figure in a page is as it was: every label, as large as the drawing has it
    expect(page).toEqual(['13.5px', 4])
    // The two blocks at the ends wear an icon, as tall as the words it stands before on the screen, at every zoom, to
    // a tenth of a pixel: the drawing writes its box to a tenth of a unit. It is there when they are: from far the
    // name of the first block is left out and takes it along, and close up again both are back
    const both = ['Ledger service', 'Orders service']
    expect(worn).toEqual([both, both, ['Ledger service'], both])
    expect(icons).toHaveLength(5)
    for (const [icon, words] of icons) expect(Math.abs(icon - words)).toBeLessThan(0.1)
    // and the panel has it before the name of the node, used from the drawing, four fifths of the size of the name
    expect(panel[0]).toBeCloseTo(panel[1] * 0.8, 1)
    // The rule that gives every polygon of the scene a line of 1 does not reach one of an icon, which the stage and
    // the panel use from the <defs> of the drawing: it keeps the line of its group
    expect(lines).toEqual(['2px', 'round'])
    // On roofs the size a model gives them a name of 30 letters is cut to its roof: fitted, at each of four presses of
    // Zoom in and at each of four of Zoom out, none is wider on the screen than the roof it lies on
    expect(roofs.map(([, wider]) => wider)).toEqual(Array(9).fill(0))
    // Fitted, the four are written with six letters and the ellipsis or more. Closer a roof holds more of them, up to
    // the 22 a picture writes; from further fewer, and then the name is left out, for a zoom to bring back
    const letters = roofs.map(([, , fewest]) => fewest)
    const [closer, further] = [letters.slice(0, 5), [letters[0], ...letters.slice(5)]]
    expect([roofs[0][0], closer[0] >= 7, closer[4]]).toEqual([4, true, 22])
    expect(closer).toEqual([...closer].sort((a, b) => a - b))
    expect(further).toEqual([...further].sort((a, b) => b - a))
    expect(further.filter((fewest) => fewest && fewest < 7)).toEqual([])
    expect(roofs[8][0]).toBe(0)
  },
)

check('a tall or wide drawing zooms out from fit and pinches to the same limits after a resize', () => {
  expect(cases!.resized).toBeCloseTo(1, 2)
  expect(cases!.limits).toHaveLength(4)
  for (const [button, key, out, into, fit] of cases!.limits) {
    expect(button).toBeCloseTo(0.8, 2)
    expect(key).toBeCloseTo(0.64, 2)
    expect(out).toBeCloseTo(1 / 3, 2)
    expect(into).toBeCloseTo(8, 2)
    expect(fit).toBeCloseTo(1, 2)
  }
})

check('a canvas tells the pixels of a unit as the page has them: fitted, zoomed, resized, redrawn', () => {
  const { scales } = cases!
  expect(scales.map(([told]) => told)).toEqual([0.5, 1, 0.5, 0.125])
  for (const [told, onPage] of scales) expect(told).toBeCloseTo(onPage, 3)
})

check(
  'the control that shows the whole drawing again is four arrows that point out, in a story and in a graph view',
  () => {
    // the same line on both, drawn about 12 pixels across in a sign of 16
    for (const [same, wide, tall] of cases!.expand) {
      expect(same).toBe(true)
      expect(wide).toBeGreaterThan(11)
      expect(tall).toBeGreaterThan(11)
    }
  },
)

check('a page lets go of a diagram with destroy: nothing of it is left or moves, and the one after it answers', () => {
  // the class and the label the page gave its element, and no child: the player's markup, classes and attributes are
  // gone, and a class of the library's the page gave, which asks for Motion, stays
  const ours = 'ours | aria-label=Ours | 0'
  expect(cases!.destroyed).toEqual({
    // nothing written after, no move told, and the old handle still says its step, its view, its angle
    gone: [
      ['ours tritone-motion | aria-label=Ours | 0', 0, 0, 0, true],
      [ours, 0, 0, 30],
    ],
    apart: [ours, 1, 3],
    across: [[0, true], ['API'], [ours], [0, true], [1], [ours]],
    again: [true, 1, ours],
    kept: [true, 1, true, ours],
  })
})

check(
  '<tritone-diagram> draws the text a framework writes when it writes it, and lets its player go with its page',
  () => {
    // the step on screen, the title, and how many texts the page wrote are still in sight beside the player
    expect(cases!.element).toEqual({
      // in the page before its text: nothing in it, and no message
      waits: [0, ''],
      // its text in a later task, as Angular writes it: drawn
      late: ['0', 'Sign in', 0],
      // a text written over the player on its second step, as React and Vue write it: drawn there, and the next key takes
      // it one step on, since the player before it was let go
      over: ['1', 'Sign up', 0, '2'],
      // a text written in the node the player took away, as Svelte and Angular write it
      taken: ['false', '1', 'Sign up', 0],
      // the same text written back before the player, as SvelteKit hydrates a page the element drew first
      hydrated: ['1', 'Sign up', 0],
      filled: ['1', 'Sign in', 0],
      // a mistake in place of the diagram, the player before it let go, then the text put right, on the same step
      wrong: [' | 0', 'Tritone: line 3: "missing" is not declared. Declare it first, like missing(server)[Label]'],
      mended: ['1', 'Sign up', 0],
      // moved in one task, then swapped with its page and put back in the new one: the same player, on its step
      moved: ['true', '1', 'Sign up', 0],
      // taken away: its player let go, its text back, and a key changes nothing in it
      removed: [' | 0', 'its text', 0],
      // put back: drawn again on its step
      back: ['1', 'Sign up', 0],
      // run() draws a block, two actors on its first step; taken away, the next run() lets it go and gives it back its
      // text; put back, drawn again
      ran: ['true', 2, 'none', 'tritone', 'its text', 2],
    })
  },
)

check('a page a router took away is not kept in memory, with the element and with run()', () => {
  expect(cases!.collected).toBe(0)
})

check(
  'a page follows a player: one update a change, once its turn is over, and none from another or once it ended',
  () => {
    expect(cases!.followed).toEqual({
      // the first read, the same object read again, frozen
      same: ['0/2 -> playing', true, true],
      // a key, Back, the button that runs the step and Space, a command, the scene alone, every link, which plays the
      // step again, then its end, which comes with no input; nothing once the page ended its listener
      story: [
        '1/2 <- playing',
        '0/2 -> playing',
        '0/2 -> paused',
        '0/2 -> playing',
        '1/2 <- playing',
        '1/2 <- playing bare',
        '1/2 <- playing bare links',
        '1/2 <- ended bare links',
      ],
      // out of sight, where it holds by itself, and back; held, and held again, which changes nothing; let go past its
      // end, where it rests; gone on by itself; taken by a press of the reader
      film: [
        '0/3 -> paused film motion',
        '0/3 -> playing film motion',
        '0/3 -> paused film motion',
        '0/3 -> ended film motion',
        '1/3 <> playing film motion',
        '1/3 <> playing motion',
      ],
      apart: ['right 1', 'right 0', 'left 1'],
      // the listener of the handle replaced and of the one let go are not called again; each still says its step
      ended: [['before', 'after'], 1, 1, 'function'],
      // a graph in space says which node is selected: one update for a selection, none for the same one again
      scene: ['{"selected":null}', '{"selected":"api"}', false, true, 1, 'function'],
      // the map's one step, which plays for ever with every link: its scene alone, then paused
      map: ['0/1 -- playing links', '0/1 -- playing bare links', '0/1 -- paused bare links'],
    })
  },
)

check('a view that waits for its frame is not written on the diagram that took its element', () => {
  expect(cases!.left).toBe('0 0 1200 200')
})

check('a pinch moves no shape and turns no scene, even with a finger on an actor or on a node', () => {
  const { onActor, graph } = cases!
  expect([onActor.moves, onActor.cells]).toEqual([0, ['you ', 'api ', 'db ']])
  expect(graph.moves).toBe(0)
  expect(graph.yaw[1]).toBe(graph.yaw[0])
})

check('a second finger leaves an actor to the finger that drags it', () => {
  const { cells, sizes, moves } = cases!.drag
  // the first finger took it to another cell; the second one changed neither its cell nor the size of the drawing
  expect(cells[1]).not.toBe(cells[0])
  expect(cells[2]).toBe(cells[1])
  expect(sizes[2]).toBeCloseTo(sizes[0], 2)
  // and did not end the move when it left: the actor went on with the first, which ended it
  expect(cells[3]).not.toBe(cells[2])
  expect(moves).toEqual([0, 1])
})

check('a graph tells of a move with every node, `[]` for one at its place, which a page can pass on as JSON', () => {
  expect(Object.keys(cases!.relayed)).toEqual(['web', 'api'])
  expect(cases!.relayed.web).toEqual([])
  expect(cases!.relayed.api).toHaveLength(3)
})

check('one finger alone still turns a graph view', () => {
  expect(cases!.turn[1]).not.toBe(cases!.turn[0])
})

check('only the pointer that pressed a graph node can move it, and only until the press ends', () => {
  expect(cases!.nodeMoves).toEqual([0, 0, 0, 0, 0, 1])
})

check('a graph view as a canvas is cut by the edge of its widget, and by nothing before it', () => {
  for (const name of ['narrow', 'wide'] as const) {
    const { inside, outside } = cases!.fill[name]
    // the left, the top, the right and the bottom of the widget
    expect([name, inside]).toEqual([name, [true, true, true, true]])
    expect([name, outside]).toEqual([name, [false, false, false, false]])
  }
})

check('the side of a graph view lies over the drawing, on a patch of paper that lets it through', () => {
  for (const name of ['narrow', 'wide'] as const) {
    const { apart, pressed, under, paper, filter } = cases!.fill[name]
    // the hint and the button with the four arrows: the drawing is under each, and a press finds the part, not the drawing
    expect([name, under]).toEqual([name, [true, true]])
    expect([name, pressed]).toEqual([name, [true, true]])
    expect([name, paper > 0.5 && paper < 0.9]).toEqual([name, true])
    expect([name, filter]).toEqual([name, expect.stringMatching(/blur\(.*saturate\(/)])
    // a drawing that is whole is in its stage, and the patch is not over it
    expect([name, apart]).toEqual([name, true])
  }
})

check('the buttons that zoom a graph view stand in its bottom right corner, for a pointer that hovers only', () => {
  for (const name of ['narrow', 'wide'] as const) {
    const { hovers, zoom } = cases!.fill[name]
    // a finger pinches: where no pointer hovers, a phone, and the Chrome of some machines that run these tests, the
    // two are not shown. Elsewhere their patch ends where the words of the widget end, at its padding from each
    // edge, and a press lands on the button
    expect([name, zoom && { ...zoom, corner: zoom.corner.map((gap) => gap - zoom.pad) }]).toEqual([
      name,
      hovers ? { corner: [0, 0], pad: expect.any(Number), pressed: true } : null,
    ])
  }
})

check('a drag turns a graph view from anywhere on the paper of its widget, and never from its side', () => {
  for (const name of ['narrow', 'wide'] as const) {
    expect([name, cases!.fill[name].turns]).toEqual([name, { side: false, paper: true }])
  }
})

check('a graph view in a page ends with its stage, and its side has no patch and is over nothing', () => {
  const [overflow, filter, position] = cases!.page
  expect(overflow).not.toBe('visible')
  expect([filter, position]).toEqual(['none', 'static'])
})

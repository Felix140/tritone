import { expect, spyOn, test } from 'bun:test'
import { claim, follow, handOver, release } from './host'

// the slice of an element `claim` and `release` touch: the tests run without a DOM. The page gave it a class of its
// own, `card`, one of the library's, `tritone-motion`, with which it asks for Motion, and a label of its own
function element(own = ['card', 'tritone-motion']) {
  const classes = new Set(own)
  // whether it has a class attribute: as in a page, one written stays, empty once its classes are taken away
  let classed = classes.size > 0
  const attributes = new Map([['aria-label', 'Our checkout']])
  const children = ['<p>story Checkout</p>']
  const host = {
    classList: {
      add: (...names: string[]) => {
        for (const name of names) classes.add(name)
        classed ||= names.length > 0
      },
      remove: (...names: string[]) => {
        for (const name of names) classes.delete(name)
      },
      get length() {
        return classes.size
      },
      [Symbol.iterator]: () => classes.values(),
    },
    hasAttribute: (name: string) => (name === 'class' ? classed : attributes.has(name)),
    getAttribute: (name: string) => attributes.get(name) ?? null,
    setAttribute: (name: string, value: string) => attributes.set(name, value),
    removeAttribute: (name: string) => {
      if (name === 'class') classed = false
      else attributes.delete(name)
    },
    replaceChildren: () => children.splice(0),
  } as unknown as HTMLElement
  /** What a player writes on it as it mounts: its markup, a reader's choice and the attributes of a group. */
  const play = (name: string) => {
    const signal = claim(host, name)
    children.splice(0, children.length, `<div class="${name}">…</div>`)
    classes.add('tritone-canvas')
    classes.delete('tritone-motion')
    attributes.set('role', 'group').set('aria-label', 'Checkout. Arrow keys change step.').set('tabindex', '0')
    return signal
  }
  return { host, classes, attributes, children, play, classed: () => classed }
}

test('mounting again ends the listeners of the diagram that was there, and keeps what the reader chose', () => {
  const { host, classes, attributes, play } = element()
  const first = play('tritone-story')
  const second = claim(host, 'tritone-story')
  expect(first.aborted).toBe(true)
  expect(second.aborted).toBe(false)
  expect([...classes]).toEqual(['card', 'tritone-story', 'tritone-canvas'])
  expect(attributes.get('role')).toBe('group')
})

test('another type of diagram takes the class of the old one away, and gives the page its attributes back', () => {
  const { host, classes, attributes, play } = element()
  play('tritone-story')
  claim(host, 'tritone-graph')
  expect([...classes]).toEqual(['card', 'tritone-canvas', 'tritone-graph'])
  expect(Object.fromEntries(attributes)).toEqual({ 'aria-label': 'Our checkout' })
})

test('the handle that holds the element lets it go, as the page had it, and only once', () => {
  const { host, classes, attributes, children, play } = element()
  const signal = play('tritone-story')
  release(host, signal)
  expect(signal.aborted).toBe(true)
  expect(children).toEqual([])
  // the page's class, and the one of the library's it had given, where it gave them; the player's are gone
  expect([...classes]).toEqual(['card', 'tritone-motion'])
  expect(Object.fromEntries(attributes)).toEqual({ 'aria-label': 'Our checkout' })
  // the element is the page's: mounted in again, it is a first mount, and a second release of the first does nothing
  const next = play('tritone-graph')
  release(host, signal)
  expect([next.aborted, children.length, classes.has('tritone-graph')]).toEqual([false, 1, true])
  release(host, next)
  expect([...classes]).toEqual(['card', 'tritone-motion'])
})

test('an element the page gave no class is let go with no class attribute, and one it gave a class keeps it', () => {
  const bare = element([])
  release(bare.host, bare.play('tritone-story'))
  expect([bare.classed(), [...bare.classes]]).toEqual([false, []])
  const ours = element()
  release(ours.host, ours.play('tritone-story'))
  expect([ours.classed(), [...ours.classes]]).toEqual([true, ['card', 'tritone-motion']])
})

test('a handle a later mount replaced lets nothing go: the element is the later one', () => {
  const { host, classes, attributes, children, play } = element()
  const first = play('tritone-story')
  const second = play('tritone-graph')
  release(host, first)
  expect([second.aborted, children.length, [...classes]]).toEqual([
    false,
    1,
    ['card', 'tritone-canvas', 'tritone-graph'],
  ])
  expect(attributes.get('role')).toBe('group')
})

test('every command of a handle does nothing once its element is let go or taken, and it still says what it saw', () => {
  const { host, children, play } = element()
  let shown = 0
  const life = play('tritone-story')
  const old = handOver(
    host,
    life,
    {
      show: (by: number) => {
        shown += by
      },
      get step() {
        return shown
      },
    },
    follow(life, () => ({ step: shown })).followed,
  )
  old.show(2)
  // a later mount takes the element: the old handle moves nothing, and lets nothing go
  const later = play('tritone-story')
  const next = handOver(host, later, { show: () => {} }, follow(later, () => ({})).followed)
  old.show(5)
  old.destroy()
  expect([shown, old.step, children.length]).toEqual([2, 2, 1])
  // what a page follows of it still answers: what it said last, and a listener that is never called, ended in vain
  const end = old.subscribe(() => {})
  end()
  expect([old.getSnapshot(), typeof end]).toEqual([{ step: 2 }, 'function'])
  next.destroy()
  next.destroy()
  expect(children.length).toBe(0)
})

/** What a page awaits to have heard of a change: the end of the turn it was made in, and of what that turn queued. */
const turn = () => new Promise((done) => setTimeout(done))

test('a page follows a player: the same snapshot until a field changes, and one call a turn, once it is over', async () => {
  const life = new AbortController()
  let step = 0
  let paused = false
  const { publish, followed } = follow(life.signal, () => ({ step, paused }))
  const first = followed.getSnapshot()
  expect([followed.getSnapshot() === first, Object.isFrozen(first)]).toEqual([true, true])
  const heard: unknown[] = []
  const stop = followed.subscribe(() => heard.push(followed.getSnapshot()))
  // two changes in one turn are one call, after it, which reads both
  step = 1
  publish()
  paused = true
  publish()
  expect(heard).toEqual([])
  await turn()
  expect(heard).toEqual([{ step: 1, paused: true }])
  // nothing changed, or changed and back in one turn: nobody is called, and a read is the object read before
  const second = followed.getSnapshot()
  publish()
  paused = false
  publish()
  paused = true
  publish()
  await turn()
  expect([heard.length, followed.getSnapshot() === second]).toEqual([1, true])
  // the same function given twice is two listeners, each ended apart; one that throws is reported, and the ones after
  // it are called all the same; one that a listener before it ended is not called
  const calls: string[] = []
  const reported = spyOn(globalThis, 'reportError').mockImplementation(() => {})
  const twice = () => calls.push('twice')
  const once = followed.subscribe(twice)
  followed.subscribe(twice)
  const throwing = followed.subscribe(() => {
    throw new Error('a listener of the page')
  })
  let never = () => {}
  followed.subscribe(() => never())
  never = followed.subscribe(() => calls.push('never'))
  step = 2
  publish()
  await turn()
  throwing()
  const errors = reported.mock.calls.map(([error]) => String(error))
  reported.mockRestore()
  expect([calls, errors]).toEqual([['twice', 'twice'], ['Error: a listener of the page']])
  once()
  once()
  stop()
  step = 3
  publish()
  await turn()
  expect([calls, heard.length]).toEqual([['twice', 'twice', 'twice'], 2])
  // the player ends: what it said as it ended is what it says, and nobody is called or kept any more
  step = 4
  life.abort()
  step = 5
  publish()
  await turn()
  const end = followed.subscribe(() => calls.push('after'))
  end()
  expect([followed.getSnapshot(), calls.length, typeof end]).toEqual([{ step: 4, paused: true }, 3, 'function'])
})

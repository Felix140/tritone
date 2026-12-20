import { expect, test } from 'bun:test'
import { claim, handOver, release } from './host'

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
  const old = handOver(host, play('tritone-story'), {
    show: (by: number) => {
      shown += by
    },
    get step() {
      return shown
    },
  })
  old.show(2)
  // a later mount takes the element: the old handle moves nothing, and lets nothing go
  const next = handOver(host, play('tritone-story'), { show: () => {} })
  old.show(5)
  old.destroy()
  expect([shown, old.step, children.length]).toEqual([2, 2, 1])
  next.destroy()
  next.destroy()
  expect(children.length).toBe(0)
})

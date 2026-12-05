import { expect, test } from 'bun:test'
import { claim } from './host'

// the slice of an element `claim` touches: the tests run without a DOM
function element() {
  const classes = new Set<string>()
  const attributes = new Map([['aria-label', 'A story']])
  const host = {
    classList: { add: (name: string) => classes.add(name), remove: (name: string) => classes.delete(name) },
    removeAttribute: (name: string) => attributes.delete(name),
  } as unknown as HTMLElement
  return { host, classes, attributes }
}

test('mounting again ends the listeners of the diagram that was there', () => {
  const { host, classes, attributes } = element()
  const first = claim(host, 'tritone-story')
  const second = claim(host, 'tritone-story')
  expect(first.aborted).toBe(true)
  expect(second.aborted).toBe(false)
  expect([...classes]).toEqual(['tritone-story'])
  expect(attributes.has('aria-label')).toBe(true)
})

test('another type of diagram takes the class and the attributes of the old one away', () => {
  const { host, classes, attributes } = element()
  claim(host, 'tritone-story')
  claim(host, 'tritone-graph')
  expect([...classes]).toEqual(['tritone-graph'])
  expect(attributes.size).toBe(0)
})

import { expect, test } from 'bun:test'
import { esc } from './escape'
import { marked, marking } from './marks'

test('words between two `==` are marked, where the run starts and ends on a word and is closed', () => {
  expect(marked('POST ==/orders== 201')).toEqual(['POST /orders 201', [[5, 12]]])
  expect(marked('==one== and ==two words==')).toEqual([
    'one and two words',
    [
      [0, 3],
      [8, 17],
    ],
  ])
  // a sign that stands apart, one that closes nothing and signs with nothing between them are text
  for (const plain of ['a == b', 'a == b == c', 'half ==open', '====', 'x == ==y', '']) {
    expect([plain, marked(plain)]).toEqual([plain, [plain, []]])
  }
  // after a sign that opened nothing, the next one may open a run
  expect(marked('a == ==b== c')).toEqual(['a == b c', [[5, 6]]])
})

test('a text with its marked runs is markup, every part of it escaped', () => {
  const [plain, runs] = marked('<b> ==a & b== </b>')
  expect(marking(plain, runs, '<mark>', '</mark>')).toBe(`${esc('<b> ')}<mark>${esc('a & b')}</mark>${esc(' </b>')}`)
  expect(marking(plain, runs, '<mark>', '</mark>')).not.toMatch(/<\/?b>/)
  // a run past the end of a text that was cut is left out, and one over its end stops there
  expect(marking('abc', [[1, 9]], '[', ']')).toBe('a[bc]')
  expect(marking('abc', [[5, 9]], '[', ']')).toBe('abc')
})

test('a long text is read at once, however many signs it has', () => {
  const started = performance.now()
  expect(marked('==a '.repeat(200_000))[1]).toEqual([])
  expect(marked('==a== '.repeat(200_000))[1]).toHaveLength(200_000)
  expect(performance.now() - started).toBeLessThan(1000)
})

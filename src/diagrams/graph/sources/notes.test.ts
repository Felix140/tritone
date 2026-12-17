import { expect, test } from 'bun:test'
import { parseNotes, parsePlaces, writePlaces } from './notes'

test('reads notes, joins the lines of one node, ignores plain comments', () => {
  const notes = parseNotes(
    `flowchart TB
  a --> b
  %% a plain comment
  %% @a: First line.
%%@a:Second line.
  %% @node-2 : Spaces around the colon.  
  %% @Set aside: The name of a sankey node is its id: it may hold spaces.`,
    new Set(),
  )
  expect(notes.get('a')).toBe('First line.\nSecond line.')
  expect(notes.get('node-2')).toBe('Spaces around the colon.')
  expect(notes.get('Set aside')).toBe('The name of a sankey node is its id: it may hold spaces.')
  expect(notes.size).toBe(3)
})

test('a long line is read at once, and a \\r ends a line, as it does for Mermaid', () => {
  // Each took seconds: a lazy id or note beside `[ \t]*` tried every way to share out the spaces
  const spaces = ' '.repeat(100_000)
  const started = performance.now()
  expect(parseNotes(`flowchart TB\n%% @a: x${spaces}y`, new Set(['a'])).get('a')).toBe(`x${spaces}y`)
  for (const line of [`%% @a${spaces}y`, `%% @a at 1,2,3 in planes${spaces}y`]) {
    const text = `flowchart TB\n${line}`
    expect([parseNotes(text, new Set(['a'])).size, parsePlaces(text, 'planes', new Set(['a'])).size]).toEqual([0, 0])
    expect(writePlaces(text, {}, 'planes')).toBe(`${text}\n`)
  }
  // the id of a place is what comes before its ` at`, less its spaces
  expect([...parsePlaces(`%% @Set aside${spaces}at 1,2,3 in sankey`, 'sankey', new Set(['Set aside']))]).toEqual([
    ['Set aside', [1, 2, 3]],
  ])
  expect(performance.now() - started).toBeLessThan(500)
  expect([...parseNotes('flowchart TB\r\n%% @a: One.\r\n%% @a: Two.\r%% @b: Three.\r\n', new Set(['a', 'b']))]).toEqual(
    [
      ['a', 'One.\nTwo.'],
      ['b', 'Three.'],
    ],
  )
  // and a place on a line that ends in \r\n is read, and a drag writes it again in place of the old line
  const windows = 'flowchart TB\r\n  %% @a at 1,2,3 in planes\r\n  a --> b\r\n'
  expect([...parsePlaces(windows, 'planes', new Set(['a', 'b']))]).toEqual([['a', [1, 2, 3]]])
  const moved = writePlaces(windows, { a: [4, 5, 6] }, 'planes')
  expect(moved).not.toContain('1,2,3')
  expect([...parsePlaces(moved, 'planes', new Set(['a', 'b']))]).toEqual([['a', [4, 5, 6]]])
})

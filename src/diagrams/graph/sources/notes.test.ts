import { expect, test } from 'bun:test'
import { parseNotes } from './notes'

test('reads notes, joins the lines of one node, ignores plain comments', () => {
  const notes = parseNotes(`flowchart TB
  a --> b
  %% a plain comment
  %% @a: First line.
%%@a:Second line.
  %% @node-2 : Spaces around the colon.  
  %% @Set aside: The name of a sankey node is its id: it may hold spaces.`)
  expect(notes.get('a')).toBe('First line.\nSecond line.')
  expect(notes.get('node-2')).toBe('Spaces around the colon.')
  expect(notes.get('Set aside')).toBe('The name of a sankey node is its id: it may hold spaces.')
  expect(notes.size).toBe(3)
})

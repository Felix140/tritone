import { expect, test } from 'bun:test'
import type { Vec3 } from '../types'
import { flatCells, parseNotes, parsePlaces, writePlaces } from './notes'

test('only the cells of present nodes count, and a sequence ignores height and fractional cells', () => {
  const places = new Map([
    ['gone', [0, 0, 0]],
    ['A', [0, 0, 1]],
    ['B', [0.5, 0, 0]],
  ])
  expect(flatCells(['A', 'B'], places, true)).toEqual(new Map([['A', [0, 0]]]))
  expect(() => flatCells(['A'], places)).toThrow('zero height')
  places.set('B', [0, 0, 0])
  expect(() => flatCells(['A', 'B'], places, true)).toThrow('both have flat cell 0,0')
})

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

// the nodes of the flowcharts the places below are read in
const ab = new Set(['a', 'b'])

test('places: written as comments, one model at a time, and read back', () => {
  const text = 'flowchart LR\n  a --> b\n  %% @a: A note.\n  %% @b at 9,9,9 in city\n\n'
  const written = writePlaces(text, { a: [1.5, -2, 0], b: undefined, c: [0, 0, 0], d: [-0, 0, -0] }, 'planes')
  // the note and the place of another model stay; a node that is where its model put it has no line
  expect(written).toBe(
    'flowchart LR\n  a --> b\n  %% @a: A note.\n  %% @b at 9,9,9 in city\n  %% @a at 1.5,-2,0 in planes\n',
  )
  expect([...parsePlaces(written, 'planes', ab)]).toEqual([['a', [1.5, -2, 0]]])
  expect([...parsePlaces(written, 'city', ab)]).toEqual([['b', [9, 9, 9]]])
  // written again, the lines of that model are replaced, not added to
  expect(writePlaces(written, { a: [0, 0, 0] }, 'planes')).toBe(
    'flowchart LR\n  a --> b\n  %% @a: A note.\n  %% @b at 9,9,9 in city\n',
  )
  // the id of a sankey node is its name, spaces and all: its line is read back, and replaced, like any other
  const named = writePlaces('sankey-beta\nRevenue,Set aside,3\n', { 'Set aside': [1, 0.5, 0] }, 'sankey')
  expect([...parsePlaces(named, 'sankey', new Set(['Revenue', 'Set aside']))]).toEqual([['Set aside', [1, 0.5, 0]]])
  expect(writePlaces(named, { 'Set aside': [2, 0, 0] }, 'sankey')).toBe(
    'sankey-beta\nRevenue,Set aside,3\n  %% @Set aside at 2,0,0 in sankey\n',
  )
  // on the flat map a place is the cell a node stands on, with a third number, 0: the cell 0,0 is one, and a node with
  // no cell of its own has no line
  const flat = writePlaces(text, { a: [0, 0], b: [3, -1], c: [] }, 'flat')
  expect(flat).toBe(
    'flowchart LR\n  a --> b\n  %% @a: A note.\n  %% @b at 9,9,9 in city\n  %% @a at 0,0,0 in flat\n  %% @b at 3,-1,0 in flat\n',
  )
  expect([...parsePlaces(flat, 'flat', ab)]).toEqual([
    ['a', [0, 0, 0]],
    ['b', [3, -1, 0]],
  ])
})

test('places: a drag keeps notes and the places of nodes no longer in the graph', () => {
  // the words of a note that end as a place does, and the place of a node taken out of the graph, which nobody reads
  const text =
    'flowchart LR\n  a --> b\n  %% @a: Upgraded at 2.1.0, 2.1.1, 2.2.0 in stages\n  %% @gone at 1,0,0 in stages\n'
  const moved = writePlaces(text, { a: [1, 0, 0], b: [] }, 'stages')
  expect(moved).toBe(`${text}  %% @a at 1,0,0 in stages\n`)
  // a node dragged home is named with `[]`, which a page that passes the move on as JSON keeps: its line goes
  const home = JSON.parse(JSON.stringify({ id: 'a', at: { a: [], b: [] }, model: 'stages' }))
  expect(writePlaces(moved, home.at, home.model)).toBe(text)
  // `undefined` is no JSON: a node named so would be lost on the way, and its line would stay
  expect(writePlaces(moved, JSON.parse(JSON.stringify({ a: undefined, b: undefined })), 'stages')).toBe(moved)
})

test('places: a line ends at a \\n, a \\r\\n or a \\r alone, as Mermaid reads it', () => {
  // a \r alone: the mistake is said on its line, and a drag writes the line again
  const lone = 'flowchart LR\r  a --> b\r  %% @a at 1..5,0,0 in planes\r'
  expect(() => parsePlaces(lone, 'planes', ab)).toThrow('Tritone: line 3: the position of "a" in planes')
  expect(writePlaces(lone, { a: [2, 0, 0] }, 'planes')).toBe('flowchart LR\r  a --> b\n  %% @a at 2,0,0 in planes\n')
  // a \r\n: the place is read, and the first two lines keep their ends
  const windows = 'flowchart LR\r\n  a --> b\r\n  %% @a at 1,0,0 in planes\r\n  %% @b: A note.\r\n'
  expect([...parsePlaces(windows, 'planes', ab)]).toEqual([['a', [1, 0, 0]]])
  expect(writePlaces(windows, { a: [2, 0, 0] }, 'planes')).toBe(
    'flowchart LR\r\n  a --> b\r\n  %% @b: A note.\n  %% @a at 2,0,0 in planes\n',
  )
})

test('places: a move and a move back trim the end of the retained text and leave one LF', () => {
  const text = 'flowchart LR\r\n  a --> b  \r\n  %% @a: A note.  \r\n\r\n'
  const kept = 'flowchart LR\r\n  a --> b  \r\n  %% @a: A note.\n'
  const moved = writePlaces(text, { a: [1, 0, 0] }, 'planes')
  expect(moved).toBe(`${kept}  %% @a at 1,0,0 in planes\n`)
  expect(writePlaces(moved, { a: [] }, 'planes')).toBe(kept)
  expect(writePlaces('flowchart LR\n  a --> b', { a: [] }, 'planes')).toBe('flowchart LR\n  a --> b\n')
})

test('places: every number a drag or a page gives is read back as written, and a line of it replaced', () => {
  const text = 'flowchart LR\n  a --> b\n'
  for (const at of [
    [1.5, -2, 0],
    [-1.25, 0.25, 0.75],
    [1e-7, -3, 1000000], // as JavaScript writes them: `1e-7`, and the farthest a node goes
    [-1000000, 0.1 + 0.2, 7],
  ] as Vec3[]) {
    const written = writePlaces(text, { a: at }, 'planes')
    expect([...parsePlaces(written, 'planes', ab)]).toEqual([['a', at]])
    // written again, its line is replaced, and no other one is added
    const again = writePlaces(written, { a: [2, 0, 0] }, 'planes')
    expect(again).toBe(`${text}  %% @a at 2,0,0 in planes\n`)
  }
})

test('places: the line of a node whose numbers are not numbers is a mistake on its line, of its own model alone', () => {
  for (const [numbers, said] of [
    ['1..5,0,0', '1..5,0,0'],
    ['.,0,0', '.,0,0'],
    ['1,2.3.4,0', '1,2.3.4,0'],
    ['-., 0, 0', '-.,0,0'],
    ['0,1e999,0', '0,1e999,0'], // a number too large for JavaScript, which reads it as Infinity
    ['0,0,1000000.25', '0,0,1000000.25'], // further than a node goes: the frame of the drawing would outgrow its numbers
  ]) {
    const text = `flowchart LR\n  a --> b\n  %% @a at ${numbers} in planes\n`
    expect(() => parsePlaces(text, 'planes', ab)).toThrow(
      `Tritone: line 3: the position of "a" in planes needs three numbers from -1000000 to 1000000, as 1.5,-2,0, not ${said}`,
    )
    // another model does not read it, and a drag in this one writes it again
    expect(parsePlaces(text, 'city', ab).size).toBe(0)
    expect(writePlaces(text, { a: [1, 0, 0] }, 'planes')).toBe('flowchart LR\n  a --> b\n  %% @a at 1,0,0 in planes\n')
  }
  // a line that has no three numbers is no place: a comment Tritone leaves as written, and a drag too
  for (const line of ['%% @a at -,0,0 in planes', '%% @a at ,0,0 in planes', '%% @a at 1,0 in planes']) {
    const text = `flowchart LR\n  a --> b\n  ${line}\n`
    expect(parsePlaces(text, 'planes', ab).size).toBe(0)
    expect(writePlaces(text, { a: [1, 0, 0] }, 'planes')).toBe(`${text}  %% @a at 1,0,0 in planes\n`)
  }
  // a line of no node whose numbers are not numbers is not read either: it is the words of a note of `a`
  const note = 'flowchart LR\n  a --> b\n  %% @a: Upgraded at 2.1.0, 2.1.1, 2.2.0 in planes\n'
  expect(parsePlaces(note, 'planes', ab).size).toBe(0)
  expect(() => parsePlaces(note, 'planes', new Set(['a: Upgraded']))).toThrow('line 3: the position of "a: Upgraded"')
  // a page that gives a place that is not numbers is told so, and no line is written that nothing would read
  expect(() => writePlaces('flowchart LR\n  a --> b\n', { a: [Number.NaN, 1, 0] }, 'planes')).toThrow(
    'Tritone: the position of "a" in planes needs three numbers from -1000000 to 1000000, as 1.5,-2,0, not NaN,1,0',
  )
  // NaN beside zeros is no node put back where its model put it, which has no line: it is refused too
  for (const at of [
    [Number.NaN, 0, 0],
    [0, Number.NaN],
    [Number.NaN, Number.NaN, Number.NaN],
  ])
    expect(() => writePlaces('flowchart LR\n  a --> b\n', { a: at }, 'planes')).toThrow('"a" in planes needs three')
  // and so is `null`, which JSON makes of NaN: `Math.abs` makes 0 of it, and the line would be `at ,0,0`
  const relayed = JSON.parse(JSON.stringify({ a: [Number.NaN, 0, 0] }))
  expect(() => writePlaces('flowchart LR\n  a --> b\n', relayed, 'planes')).toThrow('in planes needs three')
  expect(() => writePlaces('flowchart LR\n  a --> b\n', relayed, 'planes')).toThrow('not null,0,0')
  // on the map the example is a cell
  expect(() => writePlaces('flowchart LR\n  a --> b\n', { a: [Number.POSITIVE_INFINITY, 0] }, 'flat')).toThrow(
    'as 3,2,0, not Infinity,0,0',
  )
})

test('places: a node whose name has a colon, beside the one before it, is read back and replaced, and is no note', () => {
  // `A,A:B,2`: two names of a sankey, both moved, then one of them back where its model put it
  const text = 'sankey-beta\nA,A:B,2\n%% @A: Splits in two.\n'
  const nodes = new Set(['A', 'A:B'])
  const written = writePlaces(text, { A: [1, 0, 0], 'A:B': [0, 2.5, 0] }, 'planes')
  expect([...parsePlaces(written, 'planes', nodes)]).toEqual([
    ['A', [1, 0, 0]],
    ['A:B', [0, 2.5, 0]],
  ])
  expect([...parseNotes(written, nodes)]).toEqual([['A', 'Splits in two.']])
  const again = writePlaces(written, { A: [], 'A:B': [-1, 0, 0] }, 'planes')
  expect(again).toBe(`${text}  %% @A:B at -1,0,0 in planes\n`)
  expect([...parsePlaces(again, 'planes', nodes)]).toEqual([['A:B', [-1, 0, 0]]])
  expect([...parseNotes(again, nodes)]).toEqual([['A', 'Splits in two.']])
})

test('places: a model with dots in its name has its lines read back and replaced; a name no line can end with is refused', () => {
  const text = 'flowchart LR\n  a --> b\n  %% @a at 9,9,9 in row\n'
  const moved = writePlaces(text, { a: [1, 0, 0] }, 'row.v2')
  expect([...parsePlaces(moved, 'row.v2', ab)]).toEqual([['a', [1, 0, 0]]])
  // written again, its line is replaced; the line of `row`, another model, stays, and neither reads the other's
  const again = writePlaces(moved, { a: [2, 0, 0] }, 'row.v2')
  expect(again).toBe(`${text}  %% @a at 2,0,0 in row.v2\n`)
  expect([...parsePlaces(again, 'row', ab)]).toEqual([['a', [9, 9, 9]]])
  expect([...parsePlaces(again, 'row.v2', ab)]).toEqual([['a', [2, 0, 0]]])
  for (const model of ['my model', '', 'row.', '.row', 'row..v2', 'modèle', 'acme/row', 'row\n']) {
    expect(() => writePlaces(text, { a: [1, 0, 0] }, model)).toThrow(`Tritone: "${model}" is no name`)
  }
})

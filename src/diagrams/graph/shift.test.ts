import { expect, test } from 'bun:test'
import { city } from './models/city'
import { matrix } from './models/matrix'
import { nodes } from './models/nodes'
import { planes } from './models/planes'
import { projector, UNIT, unproject } from './render/project'
import { shift } from './shift'
import { parseNotes, parsePlaces, writePlaces } from './sources/notes'
import type { Graph, Item, Vec3 } from './types'

const graph: Graph = {
  type: 'flowchart',
  nodes: [
    { id: 'web', label: 'Web', group: 'app' },
    { id: 'api', label: 'API', group: 'app' },
    { id: 'db', label: 'DB', group: 'data' },
  ],
  groups: [
    { id: 'app', label: 'Application' },
    { id: 'data', label: 'Data' },
  ],
  edges: [
    { from: 'web', to: 'api' },
    { from: 'api', to: 'db' },
  ],
}
const node = (items: Item[], id: string) =>
  items.find((item) => (item.kind === 'box' || item.kind === 'ball') && item.node === id) as Extract<
    Item,
    { kind: 'box' | 'ball' }
  >
const link = (items: Item[], edge: number) =>
  items.find((item) => item.kind === 'link' && item.edge === edge) as Extract<Item, { kind: 'link' }>
const minus = (a: Vec3, b: Vec3) => a.map((value, k) => value - b[k])

test('no node moved: the scene is the one the model made', () => {
  const scene = planes(graph)
  expect(shift(graph, scene, new Map())).toBe(scene)
})

test('a moved block takes its links along: an end follows its node, the top of an arc follows both', () => {
  const scene = planes(graph)
  const moved = shift(graph, scene, new Map([['api', [2, -1, 0]]]))
  expect(minus(node(moved.items, 'api').at, node(scene.items, 'api').at)).toEqual([2, -1, 0])
  expect(node(moved.items, 'web').at).toEqual(node(scene.items, 'web').at)

  // web -> api, an arc over their plane: three points
  const [arc, arcBefore] = [link(moved.items, 0).path, link(scene.items, 0).path]
  expect(arc[0]).toEqual(arcBefore[0])
  expect(minus(arc[1], arcBefore[1])).toEqual([1, -0.5, 0])
  expect(minus(arc[2], arcBefore[2])).toEqual([2, -1, 0])

  // api -> db, a drop between two planes: the half on the side of api moves, the half on the side of db stays
  const [drop, dropBefore] = [link(moved.items, 1).path, link(scene.items, 1).path]
  expect(drop.map((point, i) => minus(point, dropBefore[i]))).toEqual([
    [2, -1, 0],
    [2, -1, 0],
    [0, 0, 0],
    [0, 0, 0],
  ])
})

test('a floor reaches under a node taken past its edge, and only the floor that node stood on', () => {
  for (const model of [planes, city]) {
    const scene = model(graph)
    const moved = shift(graph, scene, new Map([['api', [6, 0, 0]]]))
    const slabs = (items: Item[]) => items.filter((item) => item.kind === 'slab')
    const [app, data] = [0, 1].map((i) => [slabs(scene.items)[i], slabs(moved.items)[i]])
    const grown = [app, data].find(([before]) => before.kind === 'slab' && before.group === 'app')!
    const still = [app, data].find(([before]) => before.kind === 'slab' && before.group === 'data')!
    const block = node(moved.items, 'api') as Extract<Item, { kind: 'box' }>
    const floor = grown[1] as Extract<Item, { kind: 'slab' }>
    expect(floor.at[0] + floor.size[0]).toBeGreaterThan(block.at[0] + block.size[0])
    expect(floor.at[0]).toBe((grown[0] as typeof floor).at[0])
    expect(still[1]).toEqual(still[0])
  }
})

test('a block dragged off the tile of its group takes the tile under it, as it takes the plane', () => {
  // a VPC in an AWS account, with Cognito beside it on the plane of the account
  const nested: Graph = {
    type: 'flowchart',
    groups: [{ id: 'aws', label: 'AWS account' }],
    inner: [{ id: 'vpc', label: 'VPC', in: 'aws' }],
    nodes: [
      { id: 'cognito', label: 'Cognito', group: 'aws' },
      { id: 'api', label: 'Orders API', group: 'aws', in: 'vpc' },
      { id: 'db', label: 'Orders DB', group: 'aws', in: 'vpc' },
    ],
    edges: [{ from: 'api', to: 'db' }],
  }
  const scene = planes(nested)
  const floor = (items: Item[], group: string) =>
    items.find((item) => item.kind === 'slab' && item.group === group) as Extract<Item, { kind: 'slab' }>
  const moved = shift(nested, scene, new Map([['api', [-2, 6, 0]]]))
  const block = node(moved.items, 'api') as Extract<Item, { kind: 'box' }>
  for (const group of ['vpc', 'aws']) {
    const [before, after] = [floor(scene.items, group), floor(moved.items, group)]
    // under the block where it went, in front of where it was, and as it was on the far sides
    expect(after.at[1] + after.size[1]).toBeGreaterThan(block.at[1] + block.size[1])
    expect(after.at[1] + after.size[1]).toBeGreaterThan(before.at[1] + before.size[1])
    expect([after.at[1], after.at[0] + after.size[0]]).toEqual([before.at[1], before.at[0] + before.size[0]])
  }
  // a block that never stood on the tile leaves it where it was
  const away = shift(nested, scene, new Map([['cognito', [0, 9, 0]]]))
  expect(floor(away.items, 'vpc')).toEqual(floor(scene.items, 'vpc'))
  expect(floor(away.items, 'aws')).not.toEqual(floor(scene.items, 'aws'))
})

test('a bar stays where its model put it: the node goes, its link follows, its lane reaches under it', () => {
  const scene = matrix(graph)
  const moved = shift(graph, scene, new Map([['api', [0, 9, 0]]]))
  const [bars, slabs] = (['bar', 'slab'] as const).map(
    (kind) => (items: Item[]) => items.filter((item) => item.kind === kind) as Extract<Item, { size: Vec3 }>[],
  )
  expect(bars(scene.items)).toHaveLength(2)
  expect(bars(moved.items)).toEqual(bars(scene.items))
  expect(minus(node(moved.items, 'api').at, node(scene.items, 'api').at)).toEqual([0, 9, 0])
  expect(minus(link(moved.items, 0).path[2], link(scene.items, 0).path[2])).toEqual([0, 9, 0])
  // the lane of Application, where the node stood, and no other floor
  const [lane, ...rest] = slabs(moved.items)
  const [before, ...others] = slabs(scene.items)
  expect(lane.size[1]).toBeGreaterThan(before.size[1] + 8)
  expect(rest).toEqual(others)
})

test('a link still ends on the surface of a ball that moved, facing the other end', () => {
  const scene = nodes(graph)
  const moved = shift(graph, scene, new Map([['api', [1, 2, -3]]]))
  const [web, api] = ['web', 'api'].map((id) => node(moved.items, id) as Extract<Item, { kind: 'ball' }>)
  const [from, to] = link(moved.items, 0).path
  expect(Math.hypot(...minus(from, web.at))).toBeCloseTo(web.r)
  expect(Math.hypot(...minus(to, api.at))).toBeCloseTo(api.r)
  // the three of them on one line: the link points from centre to centre
  const along = minus(api.at, web.at)
  const out = minus(from, web.at)
  expect(out[0] * along[1] - out[1] * along[0]).toBeCloseTo(0)
})

test('the way back from the screen: a point moves on screen by exactly what was asked', () => {
  const start: Vec3 = [1, -2, 0.5]
  for (const [camera, floor] of [
    [{ yaw: 45, pitch: 30 }, true],
    [{ yaw: -70, pitch: 12 }, true],
    [{ yaw: 30, pitch: 18 }, false],
    [{ yaw: 200, pitch: -40 }, false],
    [{ yaw: 10, pitch: 0 }, true], // a floor seen from its edge: the point leaves it instead of flying away
  ] as const) {
    const by = unproject(camera, 1.5, -0.75, floor)
    const { point } = projector(camera)
    const [before, after] = [point(start), point(start.map((value, k) => value + by[k]) as Vec3)]
    expect((after[0] - before[0]) / UNIT).toBeCloseTo(1.5)
    expect((after[1] - before[1]) / UNIT).toBeCloseTo(-0.75)
    if (floor && camera.pitch) expect(by[2]).toBe(0)
  }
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

test('places: a drag writes the lines of the nodes it names again, and leaves every other line as it is', () => {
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

test('places: a line ends at a \\n, a \\r\\n or a \\r alone, as Mermaid reads it, and is written with its own end', () => {
  // a \r alone: the mistake is said on its line, and a drag writes the line again
  const lone = 'flowchart LR\r  a --> b\r  %% @a at 1..5,0,0 in planes\r'
  expect(() => parsePlaces(lone, 'planes', ab)).toThrow('Tritone: line 3: the position of "a" in planes')
  expect(writePlaces(lone, { a: [2, 0, 0] }, 'planes')).toBe('flowchart LR\r  a --> b\n  %% @a at 2,0,0 in planes\n')
  // a \r\n: the place is read, and the lines that stay keep their ends
  const windows = 'flowchart LR\r\n  a --> b\r\n  %% @a at 1,0,0 in planes\r\n  %% @b: A note.\r\n'
  expect([...parsePlaces(windows, 'planes', ab)]).toEqual([['a', [1, 0, 0]]])
  expect(writePlaces(windows, { a: [2, 0, 0] }, 'planes')).toBe(
    'flowchart LR\r\n  a --> b\r\n  %% @b: A note.\n  %% @a at 2,0,0 in planes\n',
  )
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

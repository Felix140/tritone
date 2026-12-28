import { expect, test } from 'bun:test'
import type { Graph, Item } from '../types'
import { city } from './city'
import { dominators } from './dominators'
import { lanes } from './lanes'
import { matrix } from './matrix'
import { nodes } from './nodes'
import { planes } from './planes'
import { ring } from './ring'
import { sankey } from './sankey'
import { amounts } from './shared/amounts'
import { ranks } from './shared/ranks'
import { stages } from './stages'
import { tree } from './tree'

const all = { planes, nodes, city, tree, ring, stages, lanes, dominators, sankey, matrix }

const graph: Graph = {
  type: 'flowchart-v2',
  groups: [
    { id: 'top', label: 'Top' },
    { id: 'bottom', label: 'Bottom' },
  ],
  nodes: [
    { id: 'a', label: 'A', group: 'top' },
    { id: 'b', label: 'B', group: 'top' },
    { id: 'c', label: 'C', group: 'bottom' },
    { id: 'd', label: 'D' },
  ],
  edges: [
    { from: 'a', to: 'b' },
    { from: 'a', to: 'c' },
    { from: 'c', to: 'a' },
    { from: 'a', to: 'missing' },
  ],
}
// a graph from its edges alone: 'a>b' is an edge from a to b
const flow = (...edges: string[]): Graph => ({
  type: 'flowchart-v2',
  groups: [],
  nodes: [...new Set(edges.flatMap((edge) => edge.split('>')))].map((id) => ({ id, label: id })),
  edges: edges.map((edge) => ({ from: edge.split('>')[0], to: edge.split('>')[1] })),
})
const only = <K extends Item['kind']>(items: Item[], kind: K) =>
  items.filter((item): item is Extract<Item, { kind: K }> => item.kind === kind)

test('planes: the first group is on top, loose nodes above it, every block stands on its plane', () => {
  const { items } = planes(graph)
  const slabs = only(items, 'slab')
  const height = (group: string) => slabs.find((s) => s.group === group)!.at[2]
  expect(height('')).toBeGreaterThan(height('top'))
  expect(height('top')).toBeGreaterThan(height('bottom'))
  for (const box of only(items, 'box')) {
    const group = graph.nodes.find((n) => n.id === box.node)!.group ?? ''
    const slab = slabs.find((s) => s.group === group)!
    expect(box.at[2]).toBeCloseTo(slab.at[2] + slab.size[2])
    expect(box.at[0]).toBeGreaterThanOrEqual(slab.at[0])
    expect(box.at[0] + box.size[0]).toBeLessThanOrEqual(slab.at[0] + slab.size[0])
  }
})

// A flowchart of groups in groups, and more: a VPC and an edge network in an AWS account, a private subnet in the VPC,
// Cognito and a queue beside them on the plane of the account, and a web app in no group
const nested: Graph = {
  type: 'flowchart-v2',
  groups: [{ id: 'aws', label: 'AWS account' }],
  inner: [
    { id: 'vpc', label: 'VPC', in: 'aws' },
    { id: 'private', label: 'Private subnet', in: 'vpc' },
    { id: 'edge', label: 'Edge', in: 'aws' },
  ],
  nodes: [
    { id: 'cognito', label: 'Cognito', group: 'aws' },
    { id: 'api', label: 'Orders API', group: 'aws', in: 'vpc' },
    { id: 'cdn', label: 'CDN', group: 'aws', in: 'edge' },
    { id: 'db', label: 'Orders DB', group: 'aws', in: 'private' },
    { id: 'queue', label: 'Queue', group: 'aws' },
    { id: 'waf', label: 'Firewall', group: 'aws', in: 'edge' },
    { id: 'web', label: 'Web app' },
  ],
  edges: [
    { from: 'web', to: 'cdn' },
    { from: 'cdn', to: 'api' },
    { from: 'api', to: 'db' },
    { from: 'api', to: 'cognito' },
  ],
}
// a box or a slab inside another slab, seen from above
const within = (item: { at: number[]; size: number[] }, slab: { at: number[]; size: number[] }) =>
  [0, 1].every((k) => item.at[k] >= slab.at[k] - 1e-9 && item.at[k] + item.size[k] <= slab.at[k] + slab.size[k] + 1e-9)

test('planes: a group in a group is a tile on the plane of its outermost one, under its blocks and no other', () => {
  const { items } = planes(nested)
  const slabs = only(items, 'slab')
  const plane = slabs.find((s) => s.group === 'aws')!
  // a tile for each group in the account; the private subnet is one with the VPC it is in
  const tiles = slabs.filter((s) => s.group !== plane.group && s.group !== '')
  expect(tiles.map((s) => s.group)).toEqual(['vpc', 'edge'])
  const boxes = only(items, 'box')
  const on = (box: (typeof boxes)[number]) => tiles.find((tile) => within(box, tile))?.group ?? 'none'
  // each block stands on the tile of the group it is in, the subnet's on the VPC's, and the others on none
  expect(Object.fromEntries(boxes.map((box) => [box.node, on(box)]))).toEqual({
    cognito: 'none',
    api: 'vpc',
    cdn: 'edge',
    db: 'vpc',
    queue: 'none',
    waf: 'edge',
    web: 'none',
  })
  for (const tile of tiles) {
    expect(within(tile, plane)).toBe(true)
    // thinner than its plane, drawn after it and before its blocks, its top the plane's, where its blocks stand
    expect(tile.size[2]).toBeLessThan(plane.size[2])
    const blocks = boxes.filter((box) => on(box) === tile.group)
    expect(tile.layer).toBeGreaterThan(plane.layer)
    for (const block of blocks) expect(tile.layer).toBeLessThan(block.layer)
    expect(tile.at[2] + tile.size[2]).toBeCloseTo(plane.at[2] + plane.size[2])
    for (const block of blocks) expect(block.at[2]).toBeCloseTo(tile.at[2] + tile.size[2])
    // a unit in from its back left corner its name is written, and no block stands there
    const [x, y] = [tile.at[0] + 1, tile.at[1] + 1]
    const under = boxes.filter(
      (box) => x >= box.at[0] && x <= box.at[0] + box.size[0] && y >= box.at[1] && y <= box.at[1] + box.size[1],
    )
    expect(under).toEqual([])
  }
  // two tiles side by side do not touch
  const [vpc, edge] = tiles
  const apart = [0, 1].some((k) => vpc.at[k] + vpc.size[k] < edge.at[k] || edge.at[k] + edge.size[k] < vpc.at[k])
  expect(apart).toBe(true)
})

test('planes: with no group in a group, a plane is the grid it always was, filled row by row', () => {
  // seven nodes on one plane: four to a row, in the order written, at 2.8 by 2.3 units a cell
  const seven: Graph = {
    type: 'flowchart-v2',
    groups: [{ id: 'g', label: 'G' }],
    nodes: Array.from({ length: 7 }, (_, i) => ({ id: `n${i}`, label: `n${i}`, group: 'g' })),
    edges: [],
  }
  const { items } = planes(seven)
  const [x0, y0] = only(items, 'box')[0].at
  const cells = only(items, 'box').map((box) => [(box.at[0] - x0) / 2.8, (box.at[1] - y0) / 2.3].map(Math.round))
  expect(cells).toEqual([
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ])
  const [plane, ...more] = only(items, 'slab')
  expect(more).toEqual([])
  expect(plane.size[0]).toBeCloseTo(4 * 2.8 + 0.6)
  expect(plane.size[1]).toBeCloseTo(2 * 2.3 + 0.6)
})

test('the nine other models draw a group in a group as they drew it before: as the group outermost of it', () => {
  const { inner, ...rest } = nested
  const flat: Graph = { ...rest, nodes: nested.nodes.map(({ in: _, ...node }) => node) }
  expect(inner).toHaveLength(3)
  for (const [name, model] of Object.entries(all)) {
    if (model !== planes) expect(model(nested), name).toEqual(model(flat))
  }
})

test('planes: an arc inside a plane, a drop between planes that runs from source to target', () => {
  const links = only(planes(graph).items, 'link')
  expect(links.map((l) => [l.edge, l.path.length])).toEqual([
    [0, 3],
    [1, 4],
    [2, 4],
  ])
  const [, down, up] = links
  expect(down.path[0][2]).toBeGreaterThan(down.path[3][2]) // a (top) → c (bottom)
  expect(up.path[0][2]).toBeLessThan(up.path[3][2]) // c (bottom) → a (top)
})

test('city: the node with most links is the tallest, every building stands in its district', () => {
  const { items } = city(graph)
  const boxes = only(items, 'box')
  const height = (node: string) => boxes.find((b) => b.node === node)!.size[2]
  expect(height('a')).toBeGreaterThan(height('c')) // a has 3 links, c has 2
  expect(height('c')).toBeGreaterThan(height('d')) // d has none
  for (const box of boxes) {
    const group = graph.nodes.find((n) => n.id === box.node)!.group ?? ''
    const slab = only(items, 'slab').find((s) => s.group === group)!
    expect(box.at[2]).toBeCloseTo(slab.at[2] + slab.size[2])
    expect(box.at[1]).toBeGreaterThanOrEqual(slab.at[1])
    expect(box.at[1] + box.size[1]).toBeLessThanOrEqual(slab.at[1] + slab.size[1])
  }
})

test('tree: children hang one level below their parent, a cycle still gets a root', () => {
  const height = (scene: ReturnType<typeof tree>, node: string) =>
    only(scene.items, 'ball').find((b) => b.node === node)!.at[2]
  const scene = tree(graph)
  expect(height(scene, 'b')).toBeCloseTo(height(scene, 'c')) // both children of a
  expect(height(scene, 'a')).toBeGreaterThan(height(scene, 'b'))
  expect(height(scene, 'd')).toBeCloseTo(height(scene, 'a')) // a second root, beside the first

  const loop: Graph = {
    ...graph,
    edges: [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'a' },
    ],
  }
  expect(height(tree(loop), 'a')).toBeGreaterThan(height(tree(loop), 'b'))
})

test('ring: every node at the same distance from the middle, a group sits together', () => {
  const balls = only(ring(graph).items, 'ball')
  const reach = balls.map((b) => Math.hypot(b.at[0], b.at[1]))
  for (const r of reach) expect(r).toBeCloseTo(reach[0])
  expect(balls.map((b) => b.node)).toEqual(['a', 'b', 'c', 'd'])
  const gap = (i: number, j: number) => Math.hypot(balls[i].at[0] - balls[j].at[0], balls[i].at[1] - balls[j].at[1])
  expect(gap(0, 1)).toBeLessThan(gap(1, 2)) // a and b share a group, b and c do not
})

test('ranks: a node comes after the last node that leads to it, and a cycle shares a rank', () => {
  // http is reached straight from the client and through auth: it comes after auth, the longer way
  expect(Object.fromEntries(ranks(flow('app>client', 'client>http', 'client>auth', 'auth>http')))).toEqual({
    app: 0,
    client: 1,
    http: 3,
    auth: 2,
  })
  expect(Object.fromEntries(ranks(flow('a>b', 'b>c', 'c>b', 'c>d', 'd>d')))).toEqual({ a: 0, b: 1, c: 1, d: 2 })
})

test('stages: a step lower for each rank, a cycle on one step, every block stands on its step', () => {
  const { items } = stages(graph)
  const boxes = only(items, 'box')
  const height = (node: string) => boxes.find((b) => b.node === node)!.at[2]
  expect(height('a')).toBeCloseTo(height('c')) // a and c point at each other
  expect(height('d')).toBeCloseTo(height('a')) // nothing points at d
  expect(height('b')).toBeLessThan(height('a'))
  const slabs = only(items, 'slab')
  expect(slabs).toHaveLength(2)
  for (const box of boxes) {
    const slab = slabs.find((s) => Math.abs(s.at[2] + s.size[2] - box.at[2]) < 0.01)!
    for (const k of [0, 1]) {
      expect(box.at[k]).toBeGreaterThanOrEqual(slab.at[k])
      expect(box.at[k] + box.size[k]).toBeLessThanOrEqual(slab.at[k] + slab.size[k])
    }
  }
  // downhill: no link ends above where it starts
  for (const link of only(items, 'link')) expect(link.path[2][2]).toBeLessThanOrEqual(link.path[0][2])
})

test('lanes: a lane per group in the order written, loose nodes last, a node as far along it as its rank', () => {
  const { items } = lanes(graph)
  const slabs = only(items, 'slab')
  expect(slabs.map((s) => s.group)).toEqual(['top', 'bottom', ''])
  expect(slabs[0].at[1]).toBeLessThan(slabs[1].at[1])
  expect(slabs[1].at[1]).toBeLessThan(slabs[2].at[1])
  const boxes = only(items, 'box')
  const at = (node: string) => boxes.find((b) => b.node === node)!.at
  expect(at('a')[0]).toBeCloseTo(at('c')[0]) // one step, two lanes
  expect(at('b')[0]).toBeGreaterThan(at('a')[0])
  for (const box of boxes) {
    const group = graph.nodes.find((n) => n.id === box.node)!.group ?? ''
    const slab = slabs.find((s) => s.group === group)!
    expect(box.at[2]).toBeCloseTo(slab.at[2] + slab.size[2])
    for (const k of [0, 1]) {
      expect(box.at[k]).toBeGreaterThanOrEqual(slab.at[k])
      expect(box.at[k] + box.size[k]).toBeLessThanOrEqual(slab.at[k] + slab.size[k])
    }
  }
  // two nodes of one lane at the same step stand side by side, not on each other
  const pair: Graph = { ...graph, edges: [], nodes: graph.nodes.map((n) => ({ ...n, group: 'top' })) }
  expect(new Set(only(lanes(pair).items, 'box').map((b) => b.at.join())).size).toBe(4)
})

test('dominators: a node hangs under the nearest node no way to it avoids, not the first that reaches it', () => {
  const at = (scene: ReturnType<typeof dominators>, node: string) =>
    only(scene.items, 'ball').find((b) => b.node === node)!.at
  // the database is reached through the orders or through the catalog: only the gateway is on every way to it
  const shop = flow('web>gateway', 'gateway>orders', 'gateway>catalog', 'orders>db', 'catalog>db', 'catalog>cache')
  const scene = dominators(shop)
  expect(at(scene, 'gateway')[2]).toBeLessThan(at(scene, 'web')[2])
  expect(at(scene, 'db')[2]).toBeCloseTo(at(scene, 'orders')[2])
  expect(at(scene, 'cache')[2]).toBeLessThan(at(scene, 'catalog')[2])
  const fromGateway = (node: string) =>
    Math.hypot(at(scene, node)[0] - at(scene, 'gateway')[0], at(scene, node)[1] - at(scene, 'gateway')[1])
  expect(fromGateway('db')).toBeCloseTo(fromGateway('orders')) // on the circle of the gateway, with its two edges
  expect(only(scene.items, 'link').map((l) => l.edge)).toEqual([0, 1, 2, 3, 4, 5]) // the real edges, none added
  expect(at(tree(shop), 'db')[2]).toBeLessThan(at(tree(shop), 'orders')[2]) // where `tree` hangs it under the orders

  // no single entry is on every way to what two of them reach: it stands beside them
  const clients = dominators(flow('web>gateway', 'mobile>gateway', 'gateway>orders'))
  expect(at(clients, 'gateway')[2]).toBeCloseTo(at(clients, 'web')[2])
  expect(at(clients, 'orders')[2]).toBeLessThan(at(clients, 'gateway')[2])

  // a cycle nothing leads into gets its first node as the entry, and an edge back up changes nothing
  const loop = dominators(flow('a>b', 'b>c', 'c>a'))
  expect(at(loop, 'a')[2]).toBeGreaterThan(at(loop, 'b')[2])
  expect(at(loop, 'b')[2]).toBeGreaterThan(at(loop, 'c')[2])
})

// 10,000 of revenue: 7,000 to operations and 3,000 set aside, and operations split in three
const budget: Graph = {
  type: 'sankey',
  groups: [],
  nodes: ['Revenue', 'Operations', 'Set aside', 'People', 'Infrastructure', 'Marketing'].map((id) => ({
    id,
    label: id,
  })),
  edges: [
    { from: 'Revenue', to: 'Operations', value: 7000 },
    { from: 'Revenue', to: 'Set aside', value: 3000 },
    { from: 'Operations', to: 'People', value: 4000 },
    { from: 'Operations', to: 'Infrastructure', value: 2000 },
    { from: 'Operations', to: 'Marketing', value: 1000 },
  ],
}

test('amounts: a node is what passes through it, and says its share of the whole and of where it comes from', () => {
  const { of, node, link } = amounts(budget)
  expect(of.get('Operations')).toBe(7000)
  expect(node('Infrastructure')).toBe('2,000 · 20% of Revenue')
  expect(link(budget.edges[3])).toBe('2,000 · 28.6% of Operations')
  expect(node('Revenue')).toBe('10,000') // the one node everything comes from has no share to tell

  // two nodes bring something in: the whole has no name of its own
  const grant: Graph = {
    ...budget,
    nodes: [...budget.nodes, { id: 'Grant', label: 'Grant' }],
    edges: [...budget.edges, { from: 'Grant', to: 'Set aside', value: 2500.5 }],
  }
  expect(amounts(grant).node('Set aside')).toBe('5,500.5 · 44% of the total')

  // no amount written: an edge counts 1. Round a cycle nothing comes in, so there is no whole to share
  expect(amounts(graph).of.get('a')).toBe(2)
  expect(amounts(graph).node('a')).toBe('2')
  // a negative amount carries nothing
  expect(amounts({ ...budget, edges: [{ from: 'Revenue', to: 'People', value: -5 }] }).of.get('People')).toBe(0)
})

test('sankey: columns in the order of the flow, a block as long as its amount, a band as wide as its own', () => {
  const { items } = sankey(budget)
  const boxes = only(items, 'box')
  const box = (node: string) => boxes.find((b) => b.node === node)!
  expect(box('Revenue').at[0]).toBeLessThan(box('Operations').at[0])
  expect(box('Operations').at[0]).toBeCloseTo(box('Set aside').at[0])
  expect(box('Operations').at[0]).toBeLessThan(box('People').at[0])
  // one scale for the whole picture
  const unit = box('Revenue').size[1] / 10000
  for (const b of boxes) expect(b.size[1]).toBeCloseTo(amounts(budget).of.get(b.node)! * unit)

  const links = only(items, 'link')
  for (const link of links) {
    const edge = budget.edges[link.edge]
    const [from, to] = [box(edge.from), box(edge.to)]
    expect(link.width![1]).toBeCloseTo(edge.value! * unit)
    // from the side of its source that faces the flow to the side of its target that faces back, square to both
    expect(link.path[0][0]).toBeCloseTo(from.at[0] + from.size[0])
    expect(link.path[3][0]).toBeCloseTo(to.at[0])
    expect(link.path[1][1]).toBe(link.path[0][1])
    expect(link.path[2][1]).toBe(link.path[3][1])
  }
  // along a side the bands lie one after the other: none over another, none past the ends of the block
  for (const [end, side] of [
    [0, 'from'],
    [3, 'to'],
  ] as const) {
    for (const b of boxes) {
      const spans = links
        .filter((link) => budget.edges[link.edge][side] === b.node)
        .map((link) => [link.path[end][1] - link.width![1] / 2, link.path[end][1] + link.width![1] / 2])
        .sort((p, q) => p[0] - q[0])
      spans.forEach(([low, high], i) => {
        expect(low).toBeGreaterThanOrEqual((spans[i - 1]?.[1] ?? b.at[1]) - 1e-9)
        expect(high).toBeLessThanOrEqual(b.at[1] + b.size[1] + 1e-9)
      })
    }
  }
  // the blocks of a column stand apart, and all of them on the one floor
  expect(box('Set aside').at[1]).toBeGreaterThan(box('Operations').at[1] + box('Operations').size[1])
  const [floor] = only(items, 'slab')
  for (const b of boxes) {
    expect(b.at[2]).toBeCloseTo(floor.at[2] + floor.size[2])
    for (const k of [0, 1]) {
      expect(b.at[k]).toBeGreaterThanOrEqual(floor.at[k])
      expect(b.at[k] + b.size[k]).toBeLessThanOrEqual(floor.at[k] + floor.size[k])
    }
  }
})

test('sankey: bands and blocks are ordered so as not to cross, and a flowchart counts 1 for every link', () => {
  // written the other way round, the band to Operations is still the first: the two do not cross
  const swapped: Graph = { ...budget, edges: [budget.edges[1], budget.edges[0], ...budget.edges.slice(2)] }
  const [aside, operations] = only(sankey(swapped).items, 'link')
  expect(operations.path[0][1]).toBeLessThan(aside.path[0][1])

  // and a block stands across from where its amount comes from, whatever the order its column was written in
  const crossed: Graph = {
    ...budget,
    nodes: ['A', 'B', 'Y', 'X'].map((id) => ({ id, label: id })),
    edges: [
      { from: 'A', to: 'X', value: 1 },
      { from: 'B', to: 'Y', value: 1 },
    ],
  }
  const across = (node: string) => only(sankey(crossed).items, 'box').find((b) => b.node === node)!.at[1]
  expect(across('A')).toBeLessThan(across('B'))
  expect(across('X')).toBeLessThan(across('Y'))
  // fed by the same block, nodes keep the order they were written in, whatever their amounts do to the last digit
  const rows =
    'Salary>Income>5200 Freelance>Income>1400 Income>Housing>2100 Income>Savings>1800 Savings>Pension>900 Savings>Fund>500 Savings>Holiday>400'
  const home: Graph = {
    ...budget,
    nodes: [...new Set(rows.split(/[ >]/).filter((word) => !Number(word)))].map((id) => ({ id, label: id })),
    edges: rows
      .split(' ')
      .map((row) => ({ from: row.split('>')[0], to: row.split('>')[1], value: Number(row.split('>')[2]) })),
  }
  const last = only(sankey(home).items, 'box')
    .filter((b) => ['Pension', 'Fund', 'Holiday'].includes(b.node))
    .sort((p, q) => p.at[1] - q.at[1])
  expect(last.map((b) => b.node)).toEqual(['Pension', 'Fund', 'Holiday'])

  const boxes = only(sankey(graph).items, 'box')
  const long = (node: string) => boxes.find((b) => b.node === node)!.size[1]
  expect(long('a')).toBeCloseTo(2 * long('b')) // two links leave a, one reaches b
  expect(long('d')).toBeGreaterThan(0) // no link at all: still a block to select
})

// the example of docs/models.md: six links, two of them from Checkout to Accounts and none the other way
const shop: Graph = {
  type: 'flowchart-v2',
  groups: ['Checkout', 'Catalog', 'Accounts'].map((label) => ({ id: label.toLowerCase(), label })),
  nodes: [
    'cart checkout',
    'payment checkout',
    'products catalog',
    'search catalog',
    'users accounts',
    'sessions accounts',
  ]
    .map((node) => node.split(' '))
    .map(([id, group]) => ({ id, label: id, group })),
  edges: ['cart payment', 'cart products', 'cart sessions', 'payment users', 'search products', 'sessions users']
    .map((edge) => edge.split(' '))
    .map(([from, to]) => ({ from, to })),
}

test('matrix: a bar for each pair of groups with links, named after them, as tall as their number', () => {
  const bars = only(matrix(shop).items, 'bar')
  expect(Object.fromEntries(bars.map((b) => [b.label, b.edges]))).toEqual({
    'Inside Checkout': [0],
    'Checkout to Catalog': [1],
    'Checkout to Accounts': [2, 3],
    'Inside Catalog': [4],
    'Inside Accounts': [5],
  })
  const height = (label: string) => bars.find((b) => b.label === label)!.size[2]
  expect(height('Checkout to Accounts')).toBeCloseTo(height('Checkout to Catalog') * 2)
  // a bar has the colour of the group its links reach
  expect(bars.find((b) => b.label === 'Checkout to Accounts')!.group).toBe('accounts')

  // an edge to a node that is not there and one from a node to itself are not links: no bar counts them
  const loose = only(matrix({ ...graph, edges: [...graph.edges, { from: 'd', to: 'd' }] }).items, 'bar')
  expect(loose.map((b) => [b.label, b.edges])).toEqual([
    ['Inside Top', [0]],
    ['Bottom to Top', [2]],
    ['Top to Bottom', [1]],
  ])
  expect(only(matrix({ ...graph, edges: [{ from: 'd', to: 'c' }] }).items, 'bar')[0].label).toBe('No group to Bottom')

  // with more links than fit, the bars are scaled down together: the tallest stops growing, the proportions stay
  const many = { ...shop, edges: [...Array(40).fill(shop.edges[2]), ...Array(10).fill(shop.edges[1])] }
  const [low, high] = only(matrix(many).items, 'bar').map((b) => b.size[2])
  expect(high).toBeLessThan(height('Checkout to Accounts') * 20)
  expect(high).toBeCloseTo(low * 4)
})

test('matrix: a lane per group with its nodes at the head, a bar where its lane meets its column, no overlap', () => {
  // a group with more nodes than stand side by side, a long name, and nodes with no group
  const wide: Graph = {
    ...shop,
    groups: shop.groups.map((g) => (g.id === 'catalog' ? { ...g, label: 'Catalog and everything in it' } : g)),
    nodes: [
      ...shop.nodes,
      ...['p1', 'p2', 'p3', 'p4', 'p5'].map((id) => ({ id, label: id, group: 'catalog' })),
      graph.nodes[3],
    ],
    edges: [...shop.edges, { from: 'd', to: 'cart' }, { from: 'users', to: 'p5' }],
  }
  for (const text of [shop, wide, graph]) {
    const { items } = matrix(text)
    const slabs = only(items, 'slab')
    const ids = [...text.groups.map((g) => g.id), ''].filter((id) => text.nodes.some((n) => (n.group ?? '') === id))
    // the lane of a group, and then the tile that names its column
    expect(slabs.map((s) => s.group)).toEqual(ids.flatMap((id) => [id, id]))
    const lane = (group?: string) => slabs.find((s) => s.group === (group ?? ''))!
    const tile = (group?: string) => slabs.filter((s) => s.group === (group ?? ''))[1]
    const on = (item: { at: number[]; size: number[] }, slab: { at: number[]; size: number[] }, k: number) =>
      item.at[k] >= slab.at[k] && item.at[k] + item.size[k] <= slab.at[k] + slab.size[k]
    const front = Math.max(...ids.map((id) => lane(id).at[1] + lane(id).size[1]))
    ids.forEach((id, i) => {
      if (i) expect(lane(id).at[1]).toBeGreaterThan(lane(ids[i - 1]).at[1] + lane(ids[i - 1]).size[1])
      if (i) expect(tile(id).at[0]).toBeGreaterThan(tile(ids[i - 1]).at[0] + tile(ids[i - 1]).size[0])
      expect(tile(id).at[1]).toBeGreaterThan(front)
      // the title lying in front of a tile ends before the next one starts: a letter is 0.29 of a unit, as drawn
      const title = text.groups.find((g) => g.id === id)?.label ?? ''
      expect(tile(id).size[0]).toBeGreaterThan(0.2 + title.length * 0.29)
    })

    const group = (node: string) => text.nodes.find((n) => n.id === node)!.group
    const boxes = only(items, 'box')
    for (const box of boxes) {
      expect(box.at[2]).toBeCloseTo(0)
      expect(on(box, lane(group(box.node)), 0) && on(box, lane(group(box.node)), 1), box.node).toBe(true)
      // at the head of the lane: before the first column
      expect(box.at[0] + box.size[0]).toBeLessThan(tile(ids[0]).at[0])
    }
    const bars = only(items, 'bar')
    for (const bar of bars) {
      const from = group(text.edges[bar.edges[0]].from)
      expect(bar.at[2]).toBeCloseTo(0)
      expect(on(bar, lane(from), 1), bar.label).toBe(true)
      expect(on(bar, tile(bar.group), 0), bar.label).toBe(true)
    }
    const standing = [...boxes, ...bars]
    for (const a of standing) {
      for (const b of standing) {
        const apart = [0, 1].some((k) => a.at[k] + a.size[k] <= b.at[k] || b.at[k] + b.size[k] <= a.at[k])
        expect(a === b || apart).toBe(true)
      }
    }
  }
})

test('every model: each node once, a link per valid edge, same text same picture, no overlap', () => {
  for (const [name, model] of Object.entries(all)) {
    const scene = model(graph)
    expect(model(graph), name).toEqual(scene)
    const placed = [...only(scene.items, 'box'), ...only(scene.items, 'ball')].map((item) => item.node).sort()
    expect(placed, name).toEqual(['a', 'b', 'c', 'd'])
    expect(
      only(scene.items, 'link').map((l) => l.edge),
      name,
    ).toEqual([0, 1, 2])
    const balls = only(scene.items, 'ball')
    for (const a of balls) {
      for (const b of balls) {
        if (a === b) continue
        expect(Math.hypot(a.at[0] - b.at[0], a.at[1] - b.at[1], a.at[2] - b.at[2]), name).toBeGreaterThan(a.r + b.r)
      }
    }
  }
})

test('every model copes with an empty graph', () => {
  const empty: Graph = { type: 'flowchart-v2', groups: [], nodes: [], edges: [] }
  for (const [name, model] of Object.entries(all)) expect(model(empty).items, name).toEqual([])
})

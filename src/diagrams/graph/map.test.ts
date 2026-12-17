import { expect, test } from 'bun:test'
import { renderStory, seen } from '../story'
import { TONES } from '../story/types'
import { mapOf } from './map'
import { tone } from './render/svg'
import { parsePlaces } from './sources/notes'
import { fromSankey } from './sources/sankey'
import type { Graph } from './types'

// A platform in groups three deep, a group beside it and a node in none, with icons, an edge to itself and two edges
// between the same two nodes
const graph: Graph = {
  type: 'flowchart-v2',
  nodes: [
    { id: 'user', label: 'User', icon: 'lucide:user' },
    { id: 'web', label: 'Web shop', group: 'cloud', in: 'edge' },
    { id: 'api', label: 'Orders API', group: 'cloud', in: 'core', note: 'Takes every order.' },
    { id: 'db', label: 'Orders DB', group: 'cloud', in: 'data', icon: 'logos:postgresql' },
    { id: 'queue', label: 'Queue', group: 'cloud' },
    { id: 'bank', label: 'Bank', group: 'partners' },
  ],
  groups: [
    { id: 'cloud', label: 'Cloud', icon: 'logos:aws' },
    { id: 'partners', label: 'Partners' },
  ],
  inner: [
    { id: 'edge', label: 'Edge', in: 'cloud' },
    { id: 'core', label: 'Core', in: 'cloud' },
    { id: 'data', label: 'Data', in: 'core' },
  ],
  edges: [
    { from: 'user', to: 'web', label: 'opens' },
    { from: 'web', to: 'api', label: 'places' },
    { from: 'api', to: 'api', label: 'retries' },
    { from: 'api', to: 'db' },
    { from: 'api', to: 'queue' },
    { from: 'api', to: 'bank', label: 'charges' },
    { from: 'api', to: 'bank', label: 'refunds' },
  ],
}

test('a node is an actor in the group it stands in, a group a zone, an edge a message of the one step', () => {
  const map = mapOf(graph, new Map())
  expect(map.title).toBe('')
  expect(map.actors).toEqual([
    { id: 'user', kind: 'service', label: 'User', icon: 'lucide:user' },
    { id: 'web', kind: 'service', label: 'Web shop', zone: 'edge' },
    { id: 'api', kind: 'service', label: 'Orders API', zone: 'core' },
    { id: 'db', kind: 'service', label: 'Orders DB', icon: 'logos:postgresql', zone: 'data' },
    { id: 'queue', kind: 'service', label: 'Queue', zone: 'cloud' },
    { id: 'bank', kind: 'service', label: 'Bank', zone: 'partners' },
  ])
  // an outer group before the ones in it, each in the one it is in: three deep
  expect(map.zones).toEqual([
    { id: 'cloud', label: 'Cloud', icon: 'logos:aws', tone: 'sky' },
    { id: 'partners', label: 'Partners', tone: 'amber' },
    { id: 'edge', label: 'Edge', tone: 'lilac', in: 'cloud' },
    { id: 'core', label: 'Core', tone: 'mint', in: 'cloud' },
    { id: 'data', label: 'Data', tone: 'coral', in: 'core' },
  ])
  // one step, every link in it at once and with no label, but the one from a node to itself, and one for the two
  // edges to the bank: each in the colour of the group it leaves, the innermost, and coral from a node in none
  expect(map.steps).toHaveLength(1)
  expect(map.steps[0].messages).toEqual([
    { from: 'user', to: 'web', kind: 'goes', tone: 'coral', with: false },
    { from: 'web', to: 'api', kind: 'goes', tone: 'lilac', with: true },
    { from: 'api', to: 'db', kind: 'goes', tone: 'mint', with: true },
    { from: 'api', to: 'queue', kind: 'goes', tone: 'mint', with: true },
    { from: 'api', to: 'bank', kind: 'goes', tone: 'mint', with: true },
  ])
})

test('a link both ways is two, and the way back never has the colour of the way there', () => {
  const nodes = ['a', 'b', 'c', 'd', 'e', 'f'].map((id, i) => ({ id, label: id, group: ['g', 'g', 'h', 'h'][i] }))
  const pairs = (groups: string[]) => {
    const both: Graph = {
      type: 'flowchart-v2',
      nodes,
      groups: groups.map((id) => ({ id, label: id })),
      // one written with an arrow at both ends, one as two edges, and one between two nodes in no group
      edges: [
        { from: 'a', to: 'b', both: true },
        { from: 'c', to: 'd' },
        { from: 'd', to: 'c' },
        { from: 'e', to: 'f', both: true },
        { from: 'a', to: 'c', both: true },
      ],
    }
    return mapOf(both, new Map()).steps[0].messages.map(({ from, to, tone }) => `${from}>${to} ${tone}`)
  }
  // within a group the way back is mint; between two groups each way has the colour of the group it leaves
  expect(pairs(['g', 'h'])).toEqual([
    ...['a>b sky', 'b>a mint', 'c>d amber', 'd>c mint', 'e>f coral', 'f>e mint'],
    ...['a>c sky', 'c>a amber'],
  ])
  // and in a group that is mint itself, coral
  expect(pairs(['x', 'y', 'z', 'g', 'h']).slice(0, 4)).toEqual(['a>b mint', 'b>a coral', 'c>d coral', 'd>c mint'])
})

test('a stream: one along each link in its colour, two side by side for a link both ways, and none with no motion', async () => {
  // the graph, with an edge back from the bank and one that goes both ways: `api -> bank` twice, `bank -> api`, and
  // `api <-> db` in place of `api -> db`
  const edges = [...graph.edges.filter((edge) => edge.to !== 'db'), { from: 'bank', to: 'api' }]
  const map = mapOf({ ...graph, edges: [...edges, { from: 'api', to: 'db', both: true }] }, new Map())
  expect(map.steps[0].messages.slice(-2)).toEqual([
    { from: 'api', to: 'db', kind: 'goes', tone: 'mint', with: true },
    { from: 'db', to: 'api', kind: 'goes', tone: 'coral', with: true },
  ])
  const flat = await seen('flat')
  const view = { loop: true, links: true, stream: true }
  const svg = renderStory(map, view, flat.draw(map, view))
  const streams = Array.from(
    svg.matchAll(/<path class="pkt stream k-(\w+)" d="([^"]+)"><animate([^>]+)\/><\/path>/g),
    ([, tone, dots, moves]) => ({ tone, dots, moves }),
  )
  // seven links, each with a route and a stream of its own: the two edges to the bank are one
  expect(streams.map(({ tone }) => tone)).toEqual(['coral', 'lilac', 'mint', 'mint', 'amber', 'mint', 'coral'])
  expect(svg.match(/class="pkt/g)).toHaveLength(7)
  const lines = new Set(
    Array.from(svg.matchAll(/class="route" d="([^"]+)" marker-end="url\(#tritone-tip\)"\/>/g), ([, d]) => d),
  )
  expect(lines.size).toBe(7)
  for (const { tone, dots, moves } of streams) {
    // a stream is the line of its route, which has one tip, and the heavy line under it is in its colour
    expect([tone, lines.has(dots)]).toEqual([tone, true])
    expect(svg).toContain(`class="route now way k-${tone}" d="${dots}"`)
    // it goes down the line the way it runs, a whole number of dots in a loop, and starts again with the loop
    const [, far] = /values="0;(-?\d+)"/.exec(moves)!
    expect([Math.sign(+far), Math.abs(+far) % 18]).toEqual([-1, 0])
    expect(moves).toContain('attributeName="stroke-dashoffset"')
    expect(moves).toContain('repeatCount="indefinite"')
    // and its line is broken in dashes that go down it the same way, slower, a whole number of dashes in a loop
    const [, drift] = /^[^>]*><animate attributeName="stroke-dashoffset" [^>]*values="0;(-?\d+)"\/><\/path>/.exec(
      svg.slice(svg.indexOf(`class="route now way k-${tone}" d="${dots}"`)),
    )!
    expect([Math.sign(+drift), Math.abs(+drift) % 12, Math.abs(+drift) < Math.abs(+far)]).toEqual([-1, 0, true])
  }
  // the way back runs beside the way there: the same line turned round, moved to one side, so the two never share one
  const turned = (d: string) => (d.match(/-?[\d.]+,-?[\d.]+/g) ?? []).length
  const [there, back] = [streams[5].dots, streams[6].dots]
  expect([there !== back, turned(there)]).toEqual([true, turned(back)])
  expect(svg).not.toContain('marker-start')
  // no dot crosses once, no patch of a label is made sheer for a stream, and the rules of a stream come with it
  expect(svg).not.toContain('animateMotion')
  expect(svg).not.toContain('attributeName="opacity"')
  expect(svg).toContain('.pkt.stream')
  // a view that asks for none has a dot on each link and no colour of a stream, and a reader who asked for less
  // motion sees no stream
  const plain = renderStory(map, { loop: true, links: true }, flat.draw(map, { loop: true, links: true }))
  expect([plain.includes('pkt stream'), plain.includes(' way'), plain.match(/animateMotion/g)?.length]).toEqual([
    false,
    false,
    7,
  ])
  const still = { ...view, motion: false }
  expect(renderStory(map, still, flat.draw(map, still))).not.toMatch(/class="pkt|attributeName="stroke-dashoffset"/)
})

test('an outer group has the colour its place gives it in every model, in turn', () => {
  const groups = Array.from({ length: 7 }, (_, i) => ({ id: `g${i}`, label: `Group ${i}` }))
  const many: Graph = { type: 'flowchart-v2', nodes: [], groups, edges: [] }
  const map = mapOf(many, new Map())
  // `tone` names a colour of the other models by its place among five, g0 to g4: the map takes the same place in TONES
  expect(map.zones.map((zone) => zone.tone)).toEqual(groups.map(({ id }) => TONES[Number(tone(many, id).slice(1))]))
  expect(map.zones.map((zone) => zone.tone)).toEqual(['sky', 'amber', 'lilac', 'mint', 'coral', 'sky', 'amber'])
})

test('a node moved on the map stands on the cell its place in flat says, and a place of another model is not read', () => {
  const text = 'flowchart LR\n  %% @api at 3,2,0 in flat\n  %% @db at 0,0,0 in flat\n  %% @web at 1,1,0 in planes\n'
  const map = mapOf(graph, parsePlaces(text, 'flat', new Set(graph.nodes.map(({ id }) => id))))
  const at = Object.fromEntries(map.actors.map((actor) => [actor.id, actor.at]))
  expect(at).toEqual({ user: undefined, web: undefined, api: [3, 2], db: [0, 0], queue: undefined, bank: undefined })
})

test('a sankey routes to nodes and rings their tiles even when its groups have the same names', async () => {
  const graph = {
    type: 'sankey',
    ...fromSankey({
      getGraph: () => ({
        nodes: ['Income', ':Income', 'Savings'].map((id) => ({ id })),
        links: [
          { source: 'Income', target: ':Income', value: 7 },
          { source: ':Income', target: 'Savings', value: 5 },
        ],
      }),
    }),
  }
  const map = mapOf(graph, new Map([['Savings', [3, 2, 0]]]))
  expect(map.actors.map(({ id }) => id)).toEqual(graph.nodes.map(({ id }) => id))
  expect(map.actors.map(({ zone }) => zone)).toEqual([map.zones[0].id, map.zones[1].id, map.zones[1].id])
  expect(new Set([...map.actors, ...map.zones].map(({ id }) => id)).size).toBe(5)
  expect(map.actors[2].at).toEqual([3, 2])
  const drawing = (await seen('flat')).draw(map, { loop: true, links: true })
  expect(drawing.body.match(/class="ring"[^>]+rx="10"/g)).toHaveLength(3)
  expect(drawing.ways).toHaveLength(2)
})

test('new nodes on a partly positioned flat map have free cells in their groups', async () => {
  const pinned = new Map([
    ['web', [0, 0, 0]],
    ['api', [8, 0, 0]],
  ])
  const map = mapOf(graph, pinned)
  const flat = await seen('flat', true)
  const placed = flat.place(map)
  expect(new Set(Array.from(placed.values(), String)).size).toBe(map.actors.length)
  expect(placed.get('web')).toEqual([0, 0])
  expect(flat.place(map)).toEqual(placed)
  expect(flat.draw(map, { loop: true, links: true }).ways).toHaveLength(5)
  expect(() => mapOf(graph, new Map([...pinned, ['db', [0, 0, 0]]]))).toThrow('both have flat cell 0,0')
  expect(() => mapOf(graph, new Map([['api', [0.5, 0, 0]]]))).toThrow('whole column and row')
})

test('a saved cell on the plate of another group prevents the flat layout', async () => {
  const grouped: Graph = {
    type: 'flowchart',
    nodes: [
      { id: 'A', label: 'A', group: 'G' },
      { id: 'B', label: 'B', group: 'G' },
      { id: 'C', label: 'C' },
    ],
    groups: [{ id: 'G', label: 'G' }],
    edges: [
      { from: 'A', to: 'B' },
      { from: 'B', to: 'C' },
    ],
  }
  const places = new Map([
    ['A', [0, 0, 0]],
    ['B', [2, 0, 0]],
    ['C', [1, 0, 0]],
  ])
  const flat = await seen('flat', true)
  expect(() => flat.ground(mapOf(grouped, places))).toThrow('the saved flat positions of "C" and "G" overlap')
  places.set('C', [3, 0, 0])
  expect(flat.draw(mapOf(grouped, places)).ways).toHaveLength(2)
})

test('the map is drawn by the flat view of stories: a plate for every group, a picture for every node, every link', async () => {
  const map = mapOf(graph, new Map())
  const view = { loop: true, links: true, paper: true }
  const svg = renderStory(map, view, (await seen('flat')).draw(map, view))
  expect(svg.match(/data-actor=/g)).toHaveLength(graph.nodes.length)
  // each outer group in its colour, an inner one in the grey of the theme
  for (const { id, tone } of map.zones)
    expect(svg).toContain(`class="plate${tone ? ` k-${tone}` : ''}" data-zone="${id}"`)
  // two edges the same way between the same two nodes are one link: five routes, all in the ink, and a message on each
  expect(svg).toContain('class="tritone-story-scene links"')
  expect(svg.match(/class="route"/g)).toHaveLength(5)
  expect(svg.match(/class="route now goes k-\w+" d="[^"]+" marker/g)).toHaveLength(5)
  // and it loops: what runs along a route starts again
  expect(svg).toContain('repeatCount="indefinite"')
  expect(svg).toContain('animateMotion')
})

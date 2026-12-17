import { expect, test } from 'bun:test'
import type { Graph } from '../types'
import { fromArchitecture } from './architecture'
import { fromFlowchart } from './flowchart'
import { parseMermaid } from './index'
import { fromSankey } from './sankey'
import { fromSequence } from './sequence'

// the shape Mermaid's flowchart db returns from getData(): subgraphs last-closed first, nodes in writing order
const flowDb = {
  getData: () => ({
    nodes: [
      { id: 'data', label: 'Data', isGroup: true },
      { id: 'app', label: 'Application', isGroup: true },
      { id: 'inner', label: 'Inner', isGroup: true, parentId: 'app' },
      { id: 'web', label: 'Web<br/>app', parentId: 'inner' },
      { id: 'db', parentId: 'data' },
      { id: 'loose', label: 'Loose' },
    ],
    edges: [
      { start: 'web', end: 'db', label: 'reads' },
      { start: 'web', end: 'data' },
    ],
  }),
}

test('flowchart: groups in writing order, a group in a group is kept beside them, HTML leaves the labels', () => {
  const graph = fromFlowchart(flowDb)
  expect(graph.groups.map((g) => g.id)).toEqual(['app', 'data'])
  expect(graph.inner).toEqual([{ id: 'inner', label: 'Inner', in: 'app' }])
  // the outermost group of a node is what it was; the group it stands in is said beside it, when it is an inner one
  expect(graph.nodes).toEqual([
    { id: 'web', label: 'Web app', group: 'app', in: 'inner' },
    { id: 'db', label: 'db', group: 'data' },
    { id: 'loose', label: 'Loose', group: undefined },
  ])
})

test('flowchart: groups three deep, as Mermaid 12.3.0 hands them over, come back in the order written', () => {
  // getData() of: aws [cognito, vpc [pub [alb], priv [api]], s3], onprem [ldap], other [x], then web, and an edge
  // to the subgraph vpc
  const graph = fromFlowchart({
    getData: () => ({
      nodes: [
        { id: 'other', label: 'Other', isGroup: true },
        { id: 'onprem', label: 'On premises', isGroup: true },
        { id: 'aws', label: 'AWS account', isGroup: true },
        { id: 'vpc', label: 'VPC', parentId: 'aws', isGroup: true },
        { id: 'priv', label: 'Private subnet', parentId: 'vpc', isGroup: true },
        { id: 'pub', label: 'Public subnet', parentId: 'vpc', isGroup: true },
        { id: 'cognito', label: 'Cognito', parentId: 'aws', isGroup: false },
        { id: 'alb', label: 'Load balancer', parentId: 'pub', isGroup: false },
        { id: 'api', label: 'Orders API', parentId: 'priv', isGroup: false },
        { id: 's3', label: 'S3', parentId: 'aws', isGroup: false },
        { id: 'ldap', label: 'LDAP', parentId: 'onprem', isGroup: false },
        { id: 'x', label: 'x', parentId: 'other', isGroup: false },
        { id: 'web', label: 'web', isGroup: false },
      ],
      edges: [
        { start: 'web', end: 'alb' },
        { start: 'alb', end: 'api' },
        { start: 'web', end: 'vpc' },
      ],
    }),
  })
  expect(graph.groups.map((g) => g.id)).toEqual(['aws', 'onprem', 'other'])
  expect(graph.inner).toEqual([
    { id: 'vpc', label: 'VPC', in: 'aws' },
    { id: 'pub', label: 'Public subnet', in: 'vpc' },
    { id: 'priv', label: 'Private subnet', in: 'vpc' },
  ])
  expect(graph.nodes.map((n) => [n.id, n.group, n.in])).toEqual([
    ['cognito', 'aws', undefined],
    ['alb', 'aws', 'pub'],
    ['api', 'aws', 'priv'],
    ['s3', 'aws', undefined],
    ['ldap', 'onprem', undefined],
    ['x', 'other', undefined],
    ['web', undefined, undefined],
  ])
  expect(graph.edges).toHaveLength(2)

  // two subgraphs each inside the other, which Mermaid lets through, are under no outermost group: neither is kept
  const loop = fromFlowchart({
    getData: () => ({
      nodes: [
        { id: 'a', isGroup: true, parentId: 'b' },
        { id: 'b', isGroup: true, parentId: 'a' },
      ],
      edges: [],
    }),
  })
  expect([loop.groups, loop.inner]).toEqual([[], undefined])
})

test('flowchart and architecture: with no group in a group, the graph is the value it was', () => {
  const flat = fromFlowchart({
    getData: () => ({
      nodes: [{ id: 'app', label: 'App', isGroup: true }, { id: 'web', parentId: 'app' }, { id: 'db' }],
      edges: [{ start: 'web', end: 'db' }],
    }),
  })
  // strictly: no key holds nothing where there was none
  expect(flat).toStrictEqual({
    nodes: [
      { id: 'web', label: 'web', group: 'app' },
      { id: 'db', label: 'db', group: undefined },
    ],
    groups: [{ id: 'app', label: 'App' }],
    edges: [{ from: 'web', to: 'db', label: undefined }],
  })
  const plain = fromArchitecture({
    getGroups: () => [{ id: 'app', title: 'Application' }],
    getServices: () => [{ id: 'api', in: 'app' }],
    getEdges: () => [],
  })
  expect(plain).toStrictEqual({
    nodes: [{ id: 'api', label: 'api', group: 'app' }],
    groups: [{ id: 'app', label: 'Application' }],
    edges: [],
  })
})

test('architecture and flowchart: the icon a service, a group or a node is given is kept, as it was written', () => {
  // as Mermaid 12.3.0 hands them over: the name in the parentheses, with its pack or one of Mermaid's own with none
  const arch = fromArchitecture({
    getGroups: () => [
      { id: 'aws', icon: 'cloud', title: 'AWS' },
      { id: 'vpc', icon: 'logos:aws-vpc', title: 'VPC', in: 'aws' },
      { id: 'plain', title: 'Plain' },
    ],
    getServices: () => [
      { id: 'fn', type: 'service', icon: 'logos:aws-lambda', title: 'Resize function', in: 'aws' },
      { id: 'db', type: 'service', icon: 'database', title: 'Orders DB', in: 'vpc' },
      { id: 'web', type: 'service', title: 'Web' },
    ],
    getEdges: () => [],
  })
  expect(arch.groups).toEqual([
    { id: 'aws', label: 'AWS', icon: 'cloud' },
    { id: 'plain', label: 'Plain' },
  ])
  expect(arch.inner).toEqual([{ id: 'vpc', label: 'VPC', in: 'aws', icon: 'logos:aws-vpc' }])
  expect(arch.nodes).toStrictEqual([
    { id: 'fn', label: 'Resize function', group: 'aws', icon: 'logos:aws-lambda' },
    { id: 'db', label: 'Orders DB', group: 'aws', in: 'vpc', icon: 'database' },
    { id: 'web', label: 'Web', group: undefined },
  ])
  // `user@{ icon: "lucide:user" }`: a node with an icon and no label has an empty one, and is named by its id
  const flow = fromFlowchart({
    getData: () => ({
      nodes: [
        { id: 'user', label: 'Customer', icon: 'lucide:user', shape: 'icon', isGroup: false },
        { id: 'bare', label: '', icon: 'lucide:user', shape: 'icon', isGroup: false },
        { id: 'api', label: 'Orders API', shape: 'squareRect', isGroup: false },
      ],
      edges: [],
    }),
  })
  expect(flow.nodes).toStrictEqual([
    { id: 'user', label: 'Customer', group: undefined, icon: 'lucide:user' },
    { id: 'bare', label: 'bare', group: undefined, icon: 'lucide:user' },
    { id: 'api', label: 'Orders API', group: undefined },
  ])
})

test('flowchart: an edge that ends on a subgraph is dropped', () => {
  expect(fromFlowchart(flowDb).edges).toEqual([{ from: 'web', to: 'db', label: 'reads' }])
})

test('architecture: services become nodes, a group `in` another is kept, a left-pointing arrow is turned round', () => {
  const graph = fromArchitecture({
    // as Mermaid hands them over: a group after the one it is in, which it refuses otherwise
    getGroups: () => [
      { id: 'app', title: 'Application' },
      { id: 'inner', in: 'app' },
      { id: 'deep', title: 'Deep', in: 'inner' },
    ],
    getServices: () => [
      { id: 'api', title: 'API', in: 'inner' },
      { id: 'db', in: undefined },
      { id: 'cache', in: 'deep' },
      { id: 'web', in: 'app' },
    ],
    getEdges: () => [
      { lhsId: 'api', rhsId: 'db', lhsInto: true, rhsInto: false, title: 'reads' },
      { lhsId: 'api', rhsId: 'junction1' },
    ],
  })
  expect(graph.groups).toEqual([{ id: 'app', label: 'Application' }])
  expect(graph.inner).toEqual([
    { id: 'inner', label: 'inner', in: 'app' },
    { id: 'deep', label: 'Deep', in: 'inner' },
  ])
  expect(graph.nodes).toEqual([
    { id: 'api', label: 'API', group: 'app', in: 'inner' },
    { id: 'db', label: 'db', group: undefined },
    { id: 'cache', label: 'cache', group: 'app', in: 'deep' },
    { id: 'web', label: 'web', group: 'app' },
  ])
  expect(graph.edges).toEqual([{ from: 'db', to: 'api', label: 'reads' }])
})

test('an edge that goes both ways says so, in a flowchart and in architecture-beta, and no other edge says anything', () => {
  // as Mermaid 12.3.0 hands them over: `a --> b`, `a <--> b`, and `a --- b`, whose two ends have no tip
  const node = (id: string) => ({ id })
  const flow = fromFlowchart({
    getData: () => ({
      nodes: ['a', 'b'].map(node),
      edges: [
        { start: 'a', end: 'b', arrowTypeStart: 'none', arrowTypeEnd: 'arrow_point' },
        { start: 'a', end: 'b', arrowTypeStart: 'arrow_point', arrowTypeEnd: 'arrow_point' },
        { start: 'a', end: 'b', arrowTypeStart: 'none', arrowTypeEnd: 'none' },
      ],
    }),
  })
  expect(flow.edges).toEqual([
    { from: 'a', to: 'b', label: undefined },
    { from: 'a', to: 'b', label: undefined, both: true },
    { from: 'a', to: 'b', label: undefined },
  ])
  // `a:R --> L:b`, `a:R <--> L:b` and `a:R <-- L:b`, which is turned round
  const arch = fromArchitecture({
    getGroups: () => [],
    getServices: () => ['a', 'b'].map(node),
    getEdges: () => [
      { lhsId: 'a', rhsId: 'b', lhsInto: false, rhsInto: true },
      { lhsId: 'a', rhsId: 'b', lhsInto: true, rhsInto: true },
      { lhsId: 'a', rhsId: 'b', lhsInto: true, rhsInto: false },
    ],
  })
  expect(arch.edges).toEqual([
    { from: 'a', to: 'b', label: undefined },
    { from: 'a', to: 'b', label: undefined, both: true },
    { from: 'b', to: 'a', label: undefined },
  ])
})

// the shape Mermaid's sankey db returns from getGraph(): a node is its name, a row of the text is a link
const sankeyDb = {
  getGraph: () => ({
    nodes: [{ id: 'Revenue' }, { id: 'Set aside' }, { id: 'Operations' }, { id: 'People' }, { id: 'Grant' }],
    links: [
      { source: 'Revenue', target: 'Set aside', value: 3000 },
      { source: 'Grant', target: 'Operations', value: 500 },
      { source: 'Revenue', target: 'Operations', value: 7000 },
      { source: 'Operations', target: 'People', value: 4000 },
    ],
  }),
}

test('sankey: a name is a node, a row is an edge with its amount, and a note finds a name with a space', async () => {
  expect(fromSankey(sankeyDb)).toEqual({
    // a name an amount leaves is a group, and so a colour; a name where it ends has the colour of what sends it most
    nodes: [
      { id: 'Revenue', label: 'Revenue', group: 'Revenue' },
      { id: 'Set aside', label: 'Set aside', group: 'Revenue' },
      { id: 'Operations', label: 'Operations', group: 'Operations' },
      { id: 'People', label: 'People', group: 'Operations' },
      { id: 'Grant', label: 'Grant', group: 'Grant' },
    ],
    groups: [
      { id: 'Revenue', label: 'Revenue' },
      { id: 'Operations', label: 'Operations' },
      { id: 'Grant', label: 'Grant' },
    ],
    edges: [
      { from: 'Revenue', to: 'Set aside', value: 3000 },
      { from: 'Grant', to: 'Operations', value: 500 },
      { from: 'Revenue', to: 'Operations', value: 7000 },
      { from: 'Operations', to: 'People', value: 4000 },
    ],
  })
  const mermaid = {
    parse: async () => ({ diagramType: 'sankey' }),
    mermaidAPI: { getDiagramFromText: async () => ({ db: sankeyDb }) },
  }
  const graph = (await parseMermaid(
    mermaid,
    'sankey-beta\n%% @Set aside: Kept for later.\nRevenue,Set aside,3000',
  )) as Graph
  expect(graph.nodes[1].note).toBe('Kept for later.')
  expect(graph.edges[0].value).toBe(3000)
})

test('parseMermaid: the place of a node whose name has a colon is no note of the name before its colon', async () => {
  // what Mermaid 12.3.0 hands over of a sankey whose names hold a colon, as `A,A:B,2`: the name is the id
  const sankey = (names: string[]) => ({
    parse: async () => ({ diagramType: 'sankey' }),
    mermaidAPI: {
      getDiagramFromText: async () => ({
        db: {
          getGraph: () => ({
            nodes: names.map((id) => ({ id })),
            links: names.slice(1).map((target) => ({ source: names[0], target, value: 2 })),
          }),
        },
      }),
    },
  })
  const notes = async (names: string[], lines: string[]) => {
    const graph = (await parseMermaid(sankey(names), ['sankey-beta', ...lines].join('\n'))) as Graph
    return graph.nodes.map(({ id, note }) => [id, note])
  }
  // the places of `A:B` say nothing of `A`, and a note of `A` keeps the colons of its body
  expect(
    await notes(
      ['A', 'A:B'],
      ['%% @A: Splits in two: one part each.', '%% @A:B at 1,0,0 in planes', '%% @A:B at 2.5,-1,0 in city'],
    ),
  ).toEqual([
    ['A', 'Splits in two: one part each.'],
    ['A:B', undefined],
  ])
  // read both ways, the line is the place of the node it names whole; a note of `A` that says it ends with a stop
  expect(await notes(['A', 'A: B'], ['%% @A: B at 1,0,0 in planes'])).toEqual([
    ['A', undefined],
    ['A: B', undefined],
  ])
  expect(await notes(['A', 'A: B'], ['%% @A: B at 1,0,0 in planes.'])).toEqual([
    ['A', 'B at 1,0,0 in planes.'],
    ['A: B', undefined],
  ])
  // a note is a note beside a node named '', which a sankey has when a name is spaces alone
  expect(await notes(['A', 'A:B', ''], ['%% @A: Splits in two.'])).toEqual([
    ['A', 'Splits in two.'],
    ['A:B', undefined],
    ['', undefined],
  ])
  // a note that ends as a place does, of no node, is a note
  expect(await notes(['Revenue', 'Profit'], ['%% @Revenue: Peaked at 1,500,000 in 2024'])).toEqual([
    ['Revenue', 'Peaked at 1,500,000 in 2024'],
    ['Profit', undefined],
  ])
})

test('parseMermaid: picks the source by diagram type and attaches the notes', async () => {
  const mermaid = (diagramType: string) => ({
    parse: async () => ({ diagramType }),
    mermaidAPI: { getDiagramFromText: async () => ({ db: flowDb }) },
  })
  const graph = (await parseMermaid(mermaid('flowchart-v2'), 'flowchart TB\n%% @web: Renders pages.')) as Graph
  expect(graph.type).toBe('flowchart-v2')
  expect(graph.nodes[0].note).toBe('Renders pages.')
  // a type that is not drawn is named, with those that are
  expect(parseMermaid(mermaid('pie'), 'pie')).rejects.toThrow(
    'Tritone: a "pie" diagram of Mermaid is not drawn yet. Those that are: flowchart, architecture-beta, sankey and sequenceDiagram',
  )
})

test('parseMermaid: a text Mermaid cannot name is explained, any other mistake keeps its own words', async () => {
  const failing = (name: string) => ({
    parse: () => Promise.reject(Object.assign(new Error("Mermaid's words"), { name })),
    mermaidAPI: { getDiagramFromText: async () => ({ db: flowDb }) },
  })
  expect(parseMermaid(failing('UnknownDiagramError'), 'sto')).rejects.toThrow('a story starts with: story <title>')
  expect(parseMermaid(failing('Error'), 'flowchart LR\n a -->')).rejects.toThrow("Mermaid's words")
})

// What Mermaid 12.3.0's sequence db names each record of getMessages(), and the db of a text, written by hand as it
// hands it over: the participants in the order they come, the boxes with who is in each, and a record for each line
const LINETYPE = {
  SOLID: 0,
  DOTTED: 1,
  NOTE: 2,
  SOLID_CROSS: 3,
  DOTTED_CROSS: 4,
  SOLID_OPEN: 5,
  DOTTED_OPEN: 6,
  LOOP_START: 10,
  LOOP_END: 11,
  ALT_START: 12,
  ALT_ELSE: 13,
  ALT_END: 14,
  OPT_START: 15,
  OPT_END: 16,
  ACTIVE_START: 17,
  ACTIVE_END: 18,
  PAR_START: 19,
  PAR_AND: 20,
  PAR_END: 21,
  RECT_START: 22,
  RECT_END: 23,
  SOLID_POINT: 24,
  DOTTED_POINT: 25,
  AUTONUMBER: 26,
  CRITICAL_START: 27,
  CRITICAL_OPTION: 28,
  CRITICAL_END: 29,
  BREAK_START: 30,
  BREAK_END: 31,
  PAR_OVER_START: 32,
  BIDIRECTIONAL_SOLID: 33,
  BIDIRECTIONAL_DOTTED: 34,
  SOLID_TOP: 41,
  SOLID_ARROW_TOP_REVERSE: 45,
  STICK_TOP_DOTTED: 53,
  STICK_ARROW_BOTTOM_REVERSE_DOTTED: 58,
  CENTRAL_CONNECTION: 59,
}
type Line = [type: keyof typeof LINETYPE, from?: string, to?: string, message?: unknown]
const sequenceDb = (
  actors: Record<string, { description?: string; type?: string }>,
  records: Line[],
  boxes: { name?: string; actorKeys: string[] }[] = [],
  title = '',
) => ({
  getActorKeys: () => Object.keys(actors),
  getActors: () => new Map(Object.entries(actors)),
  getBoxes: () => boxes,
  getMessages: () =>
    records.map(([type, from, to, message = ''], id) => ({ id: String(id), from, to, message, type: LINETYPE[type] })),
  getDiagramTitle: () => title,
  LINETYPE,
})
const none = new Map<string, number[]>()
const empty = { say: [], notes: [], pops: [], set: [] }

test('sequence: a participant is an actor in the kind of its type, a box a zone, and a message a step named after it', () => {
  // actor U as User, W as Web app, then `box Backend` with S and a database, D: the title, and what only Mermaid draws
  const story = fromSequence(
    sequenceDb(
      {
        U: { description: 'User', type: 'actor' },
        W: { description: 'Web<br/>app', type: 'participant' },
        S: { description: 'Auth service', type: 'participant' },
        D: { description: 'D', type: 'database' },
      },
      [
        ['AUTONUMBER', undefined, undefined, { visible: true }],
        ['SOLID', 'U', 'W', 'Open the page'],
        ['ACTIVE_START', 'W'],
        ['SOLID', 'W', 'S', 'POST /login'],
        ['DOTTED', 'S', 'W', ''],
        ['ACTIVE_END', 'W'],
      ],
      [{ name: 'Backend', actorKeys: ['S', 'D'] }],
      'Sign in',
    ),
    none,
  )
  // strictly: no key holds nothing, as in a story that was written
  expect(story).toStrictEqual({
    title: 'Sign in',
    actors: [
      { id: 'U', kind: 'user', label: 'User' },
      { id: 'W', kind: 'service', label: 'Web app' },
      { id: 'S', kind: 'service', label: 'Auth service', zone: 'box 1' },
      { id: 'D', kind: 'database', label: 'D', zone: 'box 1' },
    ],
    zones: [{ id: 'box 1', label: 'Backend', tone: 'sky' }],
    steps: [
      { ...empty, title: 'Open the page', messages: [{ from: 'U', to: 'W', kind: 'goes', label: 'Open the page' }] },
      { ...empty, title: 'POST /login', messages: [{ from: 'W', to: 'S', kind: 'goes', label: 'POST /login' }] },
      // a message that says nothing is a step with no title, and its arrow has no label
      { ...empty, title: '', messages: [{ from: 'S', to: 'W', kind: 'returns', label: undefined }] },
    ],
  })
})

test('sequence: a text is one line, as Mermaid shows it: a <br> is a space, and every other sign stays as written', () => {
  // Mermaid writes the text of a sequence diagram as it is, and breaks its line at a <br>, </br> or <br />, in any case
  const story = fromSequence(
    sequenceDb(
      { A: { description: 'Orders<BR>API' }, B: {} },
      [
        ['SOLID', 'A', 'B', 'GET /orders?limit<10'],
        ['NOTE', 'B', 'B', 'retries < 3, timeout > 5s'],
        ['DOTTED', 'B', 'A', 'Map<String, Int><br />or <b>none</b>'],
      ],
      [{ name: 'Data <i>tier</i>', actorKeys: ['B'] }],
      'Orders,</br>read',
    ),
    none,
  )
  expect([story.title, story.actors[0].label, story.zones[0].label]).toEqual([
    'Orders, read',
    'Orders API',
    'Data <i>tier</i>',
  ])
  expect(story.steps.map(({ title, say, messages }) => [title, say, messages[0].label])).toEqual([
    ['GET /orders?limit<10', ['B: retries < 3, timeout > 5s'], 'GET /orders?limit<10'],
    ['Map<String, Int> or <b>none</b>', [], 'Map<String, Int> or <b>none</b>'],
  ])
})

test('sequence: the title, which Mermaid 12.3.0 hands sanitized as it does the name of a box, is as written', () => {
  // `title retries < 3 & more`, and a message, which Mermaid hands as it is written
  const story = fromSequence(
    sequenceDb({ A: {}, B: {} }, [['SOLID', 'A', 'B', 'x < 3 & y']], [], 'retries &lt; 3 &amp; more'),
    none,
  )
  expect([story.title, story.steps[0].title]).toEqual(['retries < 3 & more', 'x < 3 & y'])
})

test('sequence: the kinds of the types, a box with no name, an id of a box that an actor has, and who is in a box together', () => {
  const types = ['actor', 'participant', 'boundary', 'control', 'entity', 'database', 'collections', 'queue']
  const story = fromSequence(
    sequenceDb(
      Object.fromEntries([...types.map((type) => [type, { type }]), ['box 1', {}]]),
      [],
      [
        // declared apart in the text: the actors of a zone stand together, at the place of its first
        { actorKeys: ['participant', 'queue'] },
        { name: 'Data', actorKeys: ['database'] },
      ],
    ),
    none,
  )
  expect(story.actors.map(({ id, kind, zone }) => [id, kind, zone])).toEqual([
    ['actor', 'user', undefined],
    ['participant', 'service', ':box 1'],
    ['queue', 'queue', ':box 1'],
    ['boundary', 'gateway', undefined],
    ['control', 'service', undefined],
    ['entity', 'service', undefined],
    ['database', 'database', 'box 2'],
    ['collections', 'fleet', undefined],
    ['box 1', 'service', undefined],
  ])
  expect(story.zones).toEqual([
    { id: ':box 1', label: '', tone: 'sky' },
    { id: 'box 2', label: 'Data', tone: 'amber' },
  ])
  // a text of participants alone has no step
  expect([story.title, story.steps]).toEqual(['', []])
})

test('sequence: a solid line goes, a dotted one comes back, two tips go both ways, a tip at the start turns it round', () => {
  const arrows: [keyof typeof LINETYPE, string, string, string][] = [
    ['SOLID', 'A', 'B', 'goes'],
    ['SOLID_OPEN', 'A', 'B', 'goes'],
    ['SOLID_CROSS', 'A', 'B', 'goes'],
    ['SOLID_POINT', 'A', 'B', 'goes'],
    ['SOLID_TOP', 'A', 'B', 'goes'],
    ['DOTTED', 'A', 'B', 'returns'],
    ['DOTTED_OPEN', 'A', 'B', 'returns'],
    ['DOTTED_CROSS', 'A', 'B', 'returns'],
    ['DOTTED_POINT', 'A', 'B', 'returns'],
    ['STICK_TOP_DOTTED', 'A', 'B', 'returns'],
    ['BIDIRECTIONAL_SOLID', 'A', 'B', 'both'],
    ['BIDIRECTIONAL_DOTTED', 'A', 'B', 'both'],
    // `A/|-B` and `A\\--B`: the tip is at A
    ['SOLID_ARROW_TOP_REVERSE', 'B', 'A', 'goes'],
    ['STICK_ARROW_BOTTOM_REVERSE_DOTTED', 'B', 'A', 'returns'],
  ]
  const story = fromSequence(
    sequenceDb({ A: {}, B: {} }, [
      ...arrows.map(([type]): Line => [type, 'A', 'B', type]),
      // the other end of `A->>()B`, a record of its own with one participant: no message
      ['CENTRAL_CONNECTION', 'B'],
      // what a participant sends itself has no route: a step with no message, and a note on it
      ['SOLID', 'A', 'A', 'Thinks'],
      // a type a later Mermaid adds is a message that goes
      ['SOLID', 'B', 'A', 'x'],
    ]),
    none,
  )
  expect(story.steps.slice(0, arrows.length).map(({ messages: [m] }) => [m.label, m.from, m.to, m.kind])).toEqual(
    arrows,
  )
  expect(story.steps.slice(arrows.length)).toEqual([
    { ...empty, title: 'Thinks', messages: [], notes: [{ actor: 'A', text: 'Thinks' }] },
    { ...empty, title: 'x', messages: [{ from: 'B', to: 'A', kind: 'goes', label: 'x' }] },
  ])
})

test('sequence: a note is of the message before it, or after it where a block starts; a step says the blocks it is in', () => {
  const story = fromSequence(
    sequenceDb({ A: { description: 'Alice' }, B: { description: 'Bob' } }, [
      // at the start: of the first message
      ['NOTE', 'A', 'A', 'Wakes up'],
      ['SOLID', 'A', 'B', 'Hello'],
      ['NOTE', 'B', 'B', 'Thinks<br/>twice'],
      ['NOTE', 'A', 'B', 'They know each other'],
      ['LOOP_START', undefined, undefined, 'Every minute'],
      ['RECT_START', undefined, undefined, 'rgb(200, 220, 255)'],
      ['ALT_START', undefined, undefined, 'Bob is in'],
      ['NOTE', 'B', 'B', 'At his desk'],
      ['DOTTED', 'B', 'A', 'Hi'],
      ['ALT_ELSE', undefined, undefined, 'Bob is out'],
      // no message comes in this part of the block: a step of its own
      ['NOTE', 'A', 'A', 'Waits'],
      ['ALT_END'],
      ['RECT_END'],
      ['LOOP_END'],
      ['OPT_START', undefined, undefined, ''],
      ['SOLID', 'A', 'B', 'Bye'],
      ['OPT_END'],
      ['PAR_START', undefined, undefined, 'Mail'],
      ['SOLID', 'A', 'B', 'One'],
      ['PAR_AND', undefined, undefined, 'Log'],
      ['SOLID', 'A', 'B', 'Two'],
      ['PAR_END'],
      ['CRITICAL_START', undefined, undefined, 'Pay'],
      ['SOLID', 'A', 'B', 'Three'],
      ['CRITICAL_OPTION', undefined, undefined, 'No money'],
      ['SOLID', 'A', 'B', 'Four'],
      ['CRITICAL_END'],
      ['BREAK_START', undefined, undefined, 'Bob left'],
      ['SOLID', 'A', 'B', 'Five'],
      ['BREAK_END'],
      // at the end, after a block: a step of its own, in no block
      ['NOTE', 'A', 'B', 'Done'],
    ]),
    none,
  )
  expect(
    story.steps.map(({ title, say, notes }) => [title, say, notes.map(({ actor, text }) => `${actor}: ${text}`)]),
  ).toEqual([
    [
      'Hello',
      ['Alice: Wakes up', 'Bob: Thinks twice', 'Alice and Bob: They know each other'],
      ['A: Wakes up', 'B: Thinks twice', 'A: They know each other'],
    ],
    // a rect is a colour, and says nothing
    ['Hi', ['Loop: Every minute', 'If: Bob is in', 'Bob: At his desk'], ['B: At his desk']],
    ['', ['Loop: Every minute', 'Otherwise: Bob is out', 'Alice: Waits'], ['A: Waits']],
    ['Bye', ['Optional'], []],
    ['One', ['In parallel: Mail'], []],
    ['Two', ['In parallel: Log'], []],
    ['Three', ['Critical: Pay'], []],
    ['Four', ['Option: No money'], []],
    ['Five', ['Break: Bob left'], []],
    ['', ['Alice and Bob: Done'], ['A: Done']],
  ])
  // a text of notes alone is one step
  const notes = fromSequence(sequenceDb({ A: {} }, [['NOTE', 'A', 'A', 'Alone']]), none)
  expect(notes.steps).toEqual([
    { ...empty, title: '', messages: [], say: ['A: Alone'], notes: [{ actor: 'A', text: 'Alone' }] },
  ])
})

test('sequence: Mermaid says the text is one, and it is read as a story, with its actors on the cells a reader gave them', async () => {
  const db = sequenceDb({ A: {}, B: {}, C: {} }, [['SOLID', 'A', 'B', 'Hi']])
  const mermaid = {
    parse: async () => ({ diagramType: 'sequence' }),
    mermaidAPI: { getDiagramFromText: async () => ({ db }) },
  }
  // a cell is written as one of the map: two whole numbers of `flat`. Any other model's place is no cell, nor half a one
  const text =
    'sequenceDiagram\n  A->>B: Hi\n  %% @A at 2,-1,0 in flat\n  %% @B at 1,1,0 in planes\n  %% @C at 0.5,1,0 in flat'
  const story = await parseMermaid(mermaid, text)
  expect('steps' in story && story.actors).toEqual([
    { id: 'A', kind: 'service', label: 'A', at: [2, -1] },
    { id: 'B', kind: 'service', label: 'B' },
    { id: 'C', kind: 'service', label: 'C' },
  ])
})

test('flowchart, sankey and sequence box decode HTML entities left by DOMPurify', () => {
  const flow = fromFlowchart({
    getData: () => ({
      nodes: [
        { id: 's', label: 'R&amp;D &lt; 2', isGroup: true },
        { id: 'check', label: 'retries &lt; 3 and timeout &gt; 5s', parentId: 's' },
        { id: 'lit', label: '&amp;lt;literal&amp;gt; &quot;ok&quot; &#39;x&#39;' },
        { id: 'br', label: 'x<br>y&nbsp;z' },
      ],
      edges: [{ start: 'check', end: 'lit', label: 'x &lt; 3' }],
    }),
  })
  expect(flow.groups[0]?.label).toBe('R&D < 2')
  expect(flow.nodes.map((n) => n.label)).toEqual([
    'retries < 3 and timeout > 5s',
    '&lt;literal&gt; "ok" \'x\'',
    'x y z',
  ])
  expect(flow.edges[0]?.label).toBe('x < 3')

  const sankey = fromSankey({
    getGraph: () => ({
      nodes: [{ id: 'a &lt; b &amp; c' }, { id: 'Out' }],
      links: [{ source: 'a &lt; b &amp; c', target: 'Out', value: 3 }],
    }),
  })
  expect(sankey.nodes.map((n) => [n.id, n.label])).toEqual([
    ['a < b & c', 'a < b & c'],
    ['Out', 'Out'],
  ])
  expect(sankey.groups).toEqual([{ id: 'a < b & c', label: 'a < b & c' }])
  expect(sankey.edges).toEqual([{ from: 'a < b & c', to: 'Out', value: 3 }])

  const seq = fromSequence(
    {
      LINETYPE: { SOLID: 0 },
      getActorKeys: () => ['A'],
      getActors: () => new Map([['A', { description: 'A', type: 'participant' }]]),
      getBoxes: () => [{ name: 'a &lt; b &amp; c', actorKeys: ['A'] }],
      getMessages: () => [{ type: 0, from: 'A', to: 'A', message: 'Hi' }],
    },
    new Map(),
  )
  expect(seq.zones?.[0]?.label).toBe('a < b & c')
})

test('flowchart, architecture and sequence decode Mermaid entity-code placeholders', () => {
  const flow = fromFlowchart({
    getData: () => ({
      nodes: [
        { id: 's', label: 'Rﬂ°amp¶ßD', isGroup: true },
        { id: 'a', label: 'A double quote:ﬂ°quot¶ß', parentId: 's' },
        { id: 'b', label: 'A dec char:ﬂ°°9829¶ß ﬂ°infin¶ß' },
        { id: 'c', label: 'ﬂ°lt¶ßbﬂ°gt¶ß is bold' },
        { id: 'd', label: 'ﬂ°amp¶ßlt;bﬂ°amp¶ßgt;' },
        { id: 'e', label: 'x &lt; y ﬂ°lt¶ß z' },
        {
          id: 'f',
          label: 'issue ﬂ°°12¶ß ﬂ°°0¶ß ﬂ°°999999999¶ß ﬂ°unknown¶ß ﬂ°constructor¶ß ﬂ°toString¶ß',
        },
        { id: 'g', label: 'line1ﬂ°°10¶ßline2' },
      ],
      edges: [{ start: 'a', end: 'b', label: 'I ﬂ°°9829¶ß you' }],
    }),
  })
  expect(flow.groups[0]?.label).toBe('R&D')
  expect(flow.nodes.map((n) => n.label)).toEqual([
    'A double quote:"',
    'A dec char:♥ ∞',
    '<b> is bold',
    '&lt;b&gt;',
    'x < y < z',
    'issue #12; #0; #999999999; #unknown; #constructor; #toString;',
    'line1 line2',
  ])
  expect(flow.edges[0]?.label).toBe('I ♥ you')

  const arch = fromArchitecture({
    getGroups: () => [{ id: 'g', title: 'Cloud ﬂ°amp¶ß Edge' }],
    getServices: () => [
      { id: 'api', title: 'APIﬂ°°10¶ßGateway ﬂ°°9829¶ß', in: 'g' },
      { id: 'db', title: 'DB' },
    ],
    getEdges: () => [{ lhsId: 'api', rhsId: 'db', rhsInto: true, title: 'x ﬂ°lt¶ß y' }],
  })
  expect(arch.groups[0]?.label).toBe('Cloud & Edge')
  expect(arch.nodes.map((n) => n.label)).toEqual(['API Gateway ♥', 'DB'])
  expect(arch.edges[0]?.label).toBe('x < y')

  const seq = fromSequence(
    {
      LINETYPE: { SOLID: 0, NOTE: 1, LOOP_START: 2, LOOP_END: 3 },
      getDiagramTitle: () => 'ﬂ°amp¶ßltﬂ°°59¶ß I ﬂ°°9829¶ß Mermaid',
      getActorKeys: () => ['Aﬂ°°9829¶ß', 'B'],
      getActors: () =>
        new Map([
          ['Aﬂ°°9829¶ß', { description: 'Alice ﬂ°°9829¶ß', type: 'participant' }],
          ['B', { description: 'Bob', type: 'participant' }],
        ]),
      getBoxes: () => [{ name: 'Rﬂ°amp¶ßD ﬂ°amp¶ßlt;', actorKeys: ['Aﬂ°°9829¶ß'] }],
      getMessages: () => [
        { type: 2, message: 'every ﬂ°°9829¶ß beat' },
        { type: 0, from: 'Aﬂ°°9829¶ß', to: 'B', message: 'I ﬂ°°9829¶ß you ﬂ°lt¶ß3' },
        { type: 1, from: 'B', to: 'B', message: 'ﬂ°quot¶ßHiﬂ°quot¶ßﬂ°°59¶ß said Bob' },
        { type: 3 },
      ],
    },
    new Map(),
  )
  expect(seq.title).toBe('&lt; I ♥ Mermaid')
  expect(seq.actors[0]?.id).toBe('Aﬂ°°9829¶ß')
  expect(seq.actors[0]?.label).toBe('Alice ♥')
  expect(seq.zones?.[0]?.label).toBe('R&D &lt;')
  expect(seq.steps[0]?.title).toBe('I ♥ you <3')
  expect(seq.steps[0]?.say[0]).toBe('Loop: every ♥ beat')
  expect(seq.steps[0]?.notes[0]?.text).toBe('"Hi"; said Bob')
})

import { expect, test } from 'bun:test'
import { fromArchitecture } from './architecture'
import { fromFlowchart } from './flowchart'
import { parseMermaid } from './index'
import { fromSankey } from './sankey'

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
  const graph = await parseMermaid(mermaid, 'sankey-beta\n%% @Set aside: Kept for later.\nRevenue,Set aside,3000')
  expect(graph.nodes[1].note).toBe('Kept for later.')
  expect(graph.edges[0].value).toBe(3000)
})

test('parseMermaid: picks the source by diagram type and attaches the notes', async () => {
  const mermaid = (diagramType: string) => ({
    parse: async () => ({ diagramType }),
    mermaidAPI: { getDiagramFromText: async () => ({ db: flowDb }) },
  })
  const graph = await parseMermaid(mermaid('flowchart-v2'), 'flowchart TB\n%% @web: Renders pages.')
  expect(graph.type).toBe('flowchart-v2')
  expect(graph.nodes[0].note).toBe('Renders pages.')
  expect(parseMermaid(mermaid('pie'), 'pie')).rejects.toThrow('no 3D source for "pie"')
})

test('parseMermaid: a text Mermaid cannot name is explained, any other mistake keeps its own words', async () => {
  const failing = (name: string) => ({
    parse: () => Promise.reject(Object.assign(new Error("Mermaid's words"), { name })),
    mermaidAPI: { getDiagramFromText: async () => ({ db: flowDb }) },
  })
  expect(parseMermaid(failing('UnknownDiagramError'), 'sto')).rejects.toThrow('a story starts with: story <title>')
  expect(parseMermaid(failing('Error'), 'flowchart LR\n a -->')).rejects.toThrow("Mermaid's words")
})

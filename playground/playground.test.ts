/**
 * The playground, as far as no browser is needed: its model `row` is the example of docs/plugins.md and draws a
 * graph, the Mermaid the package pins for it is the version its pages name, and its server, started as
 * `pnpm run playground` starts it, hands out the page, the script the bundler makes of this checkout and the samples.
 */
import { expect, test } from 'bun:test'
import type { Graph } from '../src/index'
import { row } from './row'

const ROOT = `${import.meta.dir}/..`
const read = (path: string) => Bun.file(`${ROOT}/${path}`).text()

test('the model of the playground is the example of the plugin guide, to the letter, and puts every node on a line', async () => {
  const guide = /^const row: Model = [\s\S]+?^}\)$/m.exec(await read('docs/plugins.md'))![0]
  expect(await read('playground/row.ts')).toContain(`export ${guide}\n`)
  const graph: Graph = {
    type: 'flowchart',
    nodes: ['a', 'b', 'c'].map((id) => ({ id, label: id })),
    groups: [],
    edges: [{ from: 'a', to: 'b' }],
  }
  const { items } = row(graph)
  // a ball a node, two apart, centred on the middle one
  expect(items.map((item) => [item.kind, 'node' in item && item.node, 'at' in item && item.at])).toEqual([
    ['ball', 'a', [-2, 0, 0]],
    ['ball', 'b', [0, 0, 0]],
    ['ball', 'c', [2, 0, 0]],
  ])
})

test('the Mermaid the package installs for its playground is the version its pages tell a page to load', async () => {
  const { devDependencies, dependencies } = await Bun.file(`${ROOT}/package.json`).json()
  const version = devDependencies.mermaid
  expect(version).toMatch(/^\d+\.\d+\.\d+$/)
  // a tool of who works here, and nothing a user of the package installs
  expect(dependencies).toBeUndefined()
  expect(await read('docs/graph.md')).toContain(`Mermaid must be loaded on the page first: version **${version}**.`)
  expect(await read('README.md')).toContain(`Mermaid text needs Mermaid ${version} loaded on the page first`)
  expect(await read('ARCHITECTURE.md')).toContain(`the Mermaid version is **pinned to ${version}**`)
})

test('the server hands out the page, its script made of the code of this checkout with Mermaid in it, and the samples', async () => {
  const server = Bun.spawn([process.execPath, 'playground/serve.ts'], {
    cwd: ROOT,
    env: { ...process.env, PORT: '0' },
    stdout: 'pipe',
    stderr: 'inherit',
  })
  try {
    // its first line says where it listens
    const { value } = await server.stdout.getReader().read()
    const address = /http:\/\/\S+/.exec(new TextDecoder().decode(value))![0]
    const page = await (await fetch(address)).text()
    expect(page).toContain('<h1>Playground</h1>')
    const script = await fetch(new URL(/<script[^>]+src="([^"]+)"/.exec(page)![1], address))
    expect(script.status).toBe(200)
    const code = await script.text()
    // the entry point of the library, the model of the page and a setting only Mermaid has, in one answer
    for (const word of ['registerModel', 'yawRange', 'startOnLoad'])
      expect([word, code.includes(word)]).toEqual([word, true])
    const samples = await (await fetch(new URL('/samples', address))).json()
    expect(Object.keys(samples.graphs)).toEqual(['architecture', 'cycle', 'nested', 'sankey', 'sequence'])
    expect(Object.keys(samples.stories).length).toBe(20)
    expect(Object.keys(samples.trails)).toEqual(['roadmap', 'trail'])
    expect(samples.stories.story).toStartWith('story ')
  } finally {
    server.kill()
  }
}, 30_000)

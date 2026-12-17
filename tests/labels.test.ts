import { expect, test } from 'bun:test'
import { labelsFor, MANAGED } from '../.github/labels'
import labels from '../.github/labels.json'

// The labels a pull request is given, held to what CONTRIBUTING.md says of them: the type from the title, the
// areas from the files. `.github/workflows/labels.yml` runs the same function on every pull request.
const file = (filename: string, changes = 10) => ({ filename, changes })

test('the type of a pull request is the type of its title', () => {
  const type = (title: string) => labelsFor(title, [])
  expect(type('feat(story): add a zone statement')).toEqual(['enhancement'])
  expect(type('fix: keep focus after a rotation')).toEqual(['bug'])
  expect(type('docs: explain image embeds')).toEqual(['documentation'])
  expect(type('perf(graph): lay out once')).toEqual(['performance'])
  for (const other of ['chore', 'ci', 'build', 'refactor', 'test', 'style']) {
    expect(type(`${other}: something`)).toEqual(['upkeep'])
  }
  expect(type('feat(story)!: rename area to zone')).toEqual(['enhancement', 'breaking'])
  expect(type('fix(graph)!: x')).toEqual(['bug', 'breaking'])
  // a title CI refuses gets no type
  expect(type('Add a zone statement')).toEqual([])
})

test('the areas of a pull request are where its lines are, and the documentation is no area', () => {
  const areas = (...files: { filename: string; changes: number }[]) => labelsFor('feat: x', files).slice(1)
  expect(
    areas(file('src/diagrams/story/layout.ts'), file('docs/language.md', 200), file('README.md'), file('AGENTS.md')),
  ).toEqual(['area: story'])
  expect(areas(file('src/diagrams/graph/models/ring.ts'))).toEqual(['area: graph'])
  expect(areas(file('icons/tech.txt'), file('src/icons/tech.json'), file('src/shared/icons.ts'))).toEqual([
    'area: icons',
  ])
  expect(areas(file('src/index.ts'), file('src/server.ts'), file('src/shared/mount/canvas.ts'))).toEqual(['area: api'])
  expect(areas(file('playground/playground.ts'), file('samples/cycle.mmd'))).toEqual(['area: playground'])
  expect(
    areas(
      file('.github/workflows/ci.yml'),
      file('package.json'),
      file('pnpm-lock.yaml'),
      file('npm.ts'),
      file('.releaserc.js'),
    ),
  ).toEqual(['area: repository'])
  // a change to two parts is a change to both; a line or two elsewhere does not make an area
  expect(areas(file('src/diagrams/story/layout.ts', 300), file('src/diagrams/graph/map.ts', 80))).toEqual([
    'area: story',
    'area: graph',
  ])
  expect(areas(file('src/diagrams/story/layout.ts', 300), file('playground/row.ts', 4))).toEqual(['area: story'])
  // a picture has no lines, and still counts; one of the documentation is the documentation
  expect(areas(file('playground/mark.png', 0))).toEqual(['area: playground'])
  expect(areas(file('docs/assets/place-an-order.svg', 0))).toEqual([])
})

test('the workflow of the labels runs the Bun the package names', async () => {
  // it installs nothing, so it sets up a Bun of its own: the one pnpm brings everyone else
  const { devEngines } = await Bun.file(`${import.meta.dir}/../package.json`).json()
  const named = devEngines.runtime.find((runtime: { name: string }) => runtime.name === 'bun').version
  const workflow = await Bun.file(`${import.meta.dir}/../.github/workflows/labels.yml`).text()
  const set = [...workflow.matchAll(/bun-version: (\S+)/g)].map(([, version]) => version)
  expect(set).toEqual([named, named])
})

test('every label a pull request can be given is a label of the repository', () => {
  const names = labels.map(({ name }) => name)
  expect(new Set(names).size).toBe(names.length)
  for (const label of MANAGED) expect(names).toContain(label)
  for (const { name, color, description } of labels) {
    expect([name, /^[0-9a-f]{6}$/.test(color)]).toEqual([name, true])
    // GitHub takes a description of 100 characters at most
    expect([name, description.length > 0 && description.length <= 100]).toEqual([name, true])
  }
})

test('the templates of an issue name labels of the repository, and a new issue waits to be looked at', async () => {
  const names = labels.map(({ name }) => name)
  for (const template of ['bug_report', 'feature_request', 'documentation']) {
    const text = await Bun.file(`${import.meta.dir}/../.github/ISSUE_TEMPLATE/${template}.yml`).text()
    const named = /^labels: \[(.+)\]$/m.exec(text)![1].split(', ')
    for (const label of named) expect([template, names.includes(label)]).toEqual([template, true])
    expect([template, named.includes('triage')]).toEqual([template, true])
  }
})

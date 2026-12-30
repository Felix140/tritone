/**
 * How the package is laid out, held to "How the package is laid out" in ARCHITECTURE.md and to the rules of
 * AGENTS.md: the entry points alone at the top, a test beside the file it is named after, the page only in the
 * `mount/` folders, one `esc`, and a kind in the file of its family. A file put in the wrong folder, a test named
 * after nothing, or a stage that reaches into the page, fails here.
 */
import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { people } from '../src/diagrams/story/kinds/people'
import { places } from '../src/diagrams/story/kinds/places'
import { rules } from '../src/diagrams/story/kinds/rules'
import { software } from '../src/diagrams/story/kinds/software'
import { things } from '../src/diagrams/story/kinds/things'

const SRC = join(import.meta.dir, '../src')
const transpiler = new Bun.Transpiler({ loader: 'ts' })
// the files of the library, the tests and the pages they open aside
const files = [...new Bun.Glob('**/*.ts').scanSync(SRC)].filter((file) => !/\.(test|cases)\.ts$/.test(file)).sort()
const source = (file: string) => readFileSync(join(SRC, file), 'utf8')
// what runs: the types and the comments are gone, so a word in a comment is not a use
const code = (file: string) => transpiler.transformSync(source(file))

/** `file` and every file of the package it imports, with a statement or with `import()`. */
function closure(file: string, seen = new Set<string>()): Set<string> {
  if (seen.has(file)) return seen
  seen.add(file)
  for (const { path } of transpiler.scanImports(source(file))) {
    const base = join(dirname(file), path)
    const next = [`${base}.ts`, `${base}/index.ts`].find((candidate) => existsSync(join(SRC, candidate)))
    if (!next) throw new Error(`${file} imports ${path}, which is no file of the package`)
    closure(next, seen)
  }
  return seen
}

test('the top of src holds the entry points the package exports, and nothing else but tests and the packs', async () => {
  const { exports } = await Bun.file(join(SRC, '../package.json')).json()
  // what is code: the pages of `docs/`, an entry too, are no file of `src`
  const entries = Object.values(exports as Record<string, string>)
    .filter((path) => path.startsWith('./src/'))
    .map((path) => path.replace('./src/', ''))
  // the code, a file each at the top, and the packs of the kit, a file each in `icons/`: every pack is an entry
  expect(files.filter((file) => !file.includes('/'))).toEqual(entries.filter((entry) => !entry.includes('/')).sort())
  const packs = [...new Bun.Glob('icons/*.json').scanSync(SRC)]
  expect(entries.filter((entry) => entry.includes('/')).sort()).toEqual(packs.sort())
})

test('a test stands beside the file it is named after, or is named after its folder, and no test is at the root', () => {
  const beside = (file: string, name: string) => existsSync(join(SRC, dirname(file), name))
  // `map.test.ts` is beside `map.ts`, and `models/models.test.ts` holds every file of `models/` to one thing
  const named = (file: string, name = basename(file, '.test.ts')) =>
    beside(file, `${name}.ts`) || basename(dirname(file)) === name
  // the one still named after no file: its cases are those of `index.ts`, `server.ts` and `markdown-it.ts`
  expect([...new Bun.Glob('**/*.test.ts').scanSync(SRC)].filter((file) => !named(file))).toEqual(['api.test.ts'])
  // the page a test opens in a browser is beside that test, under its name
  const cases = [...new Bun.Glob('**/*.cases.ts').scanSync(SRC)]
  expect(cases.filter((file) => !beside(file, `${basename(file, '.cases.ts')}.test.ts`))).toEqual([])
  // and a test of no file, which holds the repository to a rule or uses the package as npm gets it, is in `tests/`
  expect([...new Bun.Glob('*.test.ts').scanSync(join(SRC, '..'))]).toEqual([])
})

// the page, the clock and chance: what makes a drawing depend on where and when it is drawn
const PAGE =
  /\b(?:document|window|navigator|customElements|localStorage|sessionStorage|performance)\s*\.|\b(?:requestAnimationFrame|cancelAnimationFrame|matchMedia|getComputedStyle|setTimeout|setInterval|addEventListener)\s*\(|\bnew\s+(?:ResizeObserver|IntersectionObserver|MutationObserver|Date)\b|\b(?:Math\.random|Date\.now)\b/

test('only the mount folders touch the page, with run and defineElement in index.ts: the rest is pure', () => {
  const touching = files.filter((file) => PAGE.test(code(file)))
  expect(touching.filter((file) => !file.includes('mount/'))).toEqual(['index.ts'])
  // in index.ts, only the two functions that put diagrams in a page by themselves
  expect(PAGE.test(code('index.ts').replace(/function (?:run|defineElement)\([\s\S]*?\n}\n/g, ''))).toBe(false)
  // and the rule finds what it looks for: both players touch the page
  expect(touching).toContain('diagrams/story/mount/player.ts')
  expect(touching).toContain('diagrams/graph/mount/widget.ts')
})

test('an entry point that is not a page takes nothing of the players, and not the whole library', () => {
  for (const entry of ['advise.ts', 'highlight.ts', 'markdown-it.ts', 'server.ts']) {
    const taken = [...closure(entry)].filter((file) => file.includes('mount/') || file === 'index.ts')
    expect([entry, taken]).toEqual([entry, []])
  }
  // a page takes both players, so the walk through the imports reaches them
  expect([...closure('index.ts')]).toContain('diagrams/graph/mount/widget.ts')
})

test('the flat view is fetched, and runs nothing of the library but the tools it is handed', () => {
  const flat = (file: string) => file.startsWith('diagrams/story/flat/')
  const reach = (file: string, kind: string) =>
    transpiler
      .scanImports(code(file))
      .filter((found) => found.kind === kind)
      .map(({ path }) => join(dirname(file), path))
  // Imported with a statement, what it shares with the floor would leave `tritone` for a file of its own, which every
  // page of stories would fetch: its own files import only each other, and the types are gone once it runs
  for (const file of files.filter(flat)) {
    expect([file, reach(file, 'import-statement').filter((path) => !flat(path))]).toEqual([file, []])
  }
  // and nothing reaches it but the `import()` of the story diagram and that of the image endpoint, which hand it
  // the tools
  const statements = files.filter((file) => !flat(file)).flatMap((file) => reach(file, 'import-statement'))
  expect(statements.filter(flat)).toEqual([])
  const fetching = files.filter((file) => reach(file, 'dynamic-import').some(flat))
  expect(fetching).toEqual(['diagrams/story/index.ts', 'server.ts'])
  for (const file of fetching) expect([file, /\.flat\(tools[,)]/.test(code(file))]).toEqual([file, true])
})

test('what directs a film is fetched, and runs nothing of the library but what it is handed', () => {
  const film = 'diagrams/story/film.ts'
  const reach = (file: string, kind: string) =>
    transpiler
      .scanImports(code(file))
      .filter((found) => found.kind === kind)
      .map(({ path }) => join(dirname(file), `${path}.ts`))
  // as the flat view: imported with a statement, what it shares with the page would leave `tritone` for a file of
  // its own. Its types are gone once it runs, and it imports nothing else
  expect(transpiler.scanImports(code(film))).toEqual([])
  // nothing reaches it but the `import()` of the story diagram, which hands it its crew: a page that makes no film
  // never asks for it, and the image endpoint has none
  const others = files.filter((file) => file !== film)
  expect(others.filter((file) => reach(file, 'import-statement').includes(film))).toEqual([])
  expect(others.filter((file) => reach(file, 'dynamic-import').includes(film))).toEqual(['diagrams/story/index.ts'])
  expect([...closure('server.ts')]).not.toContain(film)
})

test('a diagram that draws with another reaches it through its index.ts, and takes nothing else of it but its words', () => {
  // the diagram a file is of, and the files of other diagrams each file of a diagram imports: the entry points of the
  // package take what they draw with from any
  const of = (file: string) => /^diagrams\/(\w+)/.exec(file)?.[1]
  const reached = files.filter(of).flatMap((file) =>
    transpiler
      .scanImports(source(file))
      .map(({ path }) => join(dirname(file), path))
      .filter((path) => of(path) && of(path) !== of(file))
      .map((path) => `${of(file)} -> ${path.replace(/\/index$/, '')}`),
  )
  // The graph draws its model `flat` with the flat view, the picture and the player of stories, which the story hands
  // out in its index.ts, and its groups take the colours of stories, `TONES` of its types.ts. A story knows nothing of
  // graphs, and no other file of one diagram is a file another imports: moved, it moves nothing in the other
  // A trail is drawn as a story, with the picture and the player of stories and a view of its own, and is handed the
  // colours too
  expect([...new Set(reached)].sort()).toEqual([
    'graph -> diagrams/story',
    'graph -> diagrams/story/types',
    'trail -> diagrams/story',
    'trail -> diagrams/story/types',
  ])
})

test('one esc: no other file writes a character as a number or as an entity', () => {
  // entities.ts decodes DOMPurify entities back to plain text rather than writing markup
  expect(files.filter((file) => /&#|&(?:amp|lt|gt|quot|apos);/.test(code(file)))).toEqual([
    'diagrams/graph/sources/entities.ts',
    'shared/escape.ts',
  ])
})

test('a kind is in the file of its family, and the families are the five of docs/README.md, in its order', async () => {
  const readme = await Bun.file(join(SRC, '../docs/README.md')).text()
  // after the sentence that names them, a part for each family under its name in bold, a kind a line of its blocks,
  // `service(service)[service]`: a family of more kinds than one story holds is shown in two
  const families = readme
    .split('kinds come in five families')[1]
    .split('\n## ')[0]
    .split(/^\*\*[^*]+\*\*: /m)
    .slice(1)
  const shown = families.map((family) => [...family.matchAll(/^\w+\((\w+)\)/gm)].map(([, kind]) => kind))
  expect(shown).toEqual([software, people, places, things, rules].map(Object.keys))
  expect(shown.flat()).toHaveLength(40)
})

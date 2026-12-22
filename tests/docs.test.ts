/**
 * The pages of `docs/`, the README and ARCHITECTURE.md, held to what the library itself says: the overview to the
 * tables it counts, the numbers of what one story holds to the ones `advise` advises with, every story a page
 * shows to a drawing and to those numbers, every link to a heading to a heading that is there, and the API reference
 * to every export of the package. The site that draws the pages builds each of them; a checkout of the library has
 * no site, and reads them here.
 */
import { expect, test } from 'bun:test'
import ts from 'typescript'
import { advise, BEST, MOST, WHOLE } from '../src/advise'
import { detect, render } from '../src/index'

const ROOT = `${import.meta.dir}/..`
const names = [...new Bun.Glob('*.md').scanSync(`${ROOT}/docs`)].map((file) => `docs/${file}`).sort()
const read = (path: string) => Bun.file(`${ROOT}/${path}`).text()

test('the overview lists every actor kind and every model, each with what it is for', async () => {
  // the names in the first column of the table under `heading`
  const listed = async (path: string, heading: string) => {
    const text = `\n${await read(path)}`
    return Array.from(
      text
        .split(`\n${heading}\n`)[1]
        .split(/\n#{2,3} /)[0]
        .matchAll(/^\| `(\w+)` \|/gm),
      ([, row]) => row,
    )
  }
  expect(await listed('docs/README.md', '## Actors')).toEqual(await listed('docs/language.md', '### Kinds'))
  expect(await listed('docs/README.md', '## Models')).toEqual(await listed('docs/models.md', '# Models'))
})

test('how much one story holds is said with the numbers the library advises with', async () => {
  // the table of the language, which is the page an agent is most often handed, and the page on choosing
  const language = await read('docs/language.md')
  const rows =
    /## What one story holds\n[\s\S]+?\n\| \| Reads best \| Too much \|\n\| --- \| --- \| --- \|\n((?:\|.+\n)+)/.exec(
      language,
    )![1]
  expect(rows).toContain(`| Actors | 3 to ${BEST.actors} | More than ${MOST.actors}: `)
  expect(rows).toContain(`| Steps | Up to ${BEST.steps}, `)
  expect(rows).toContain(`| More than ${MOST.steps}: `)
  expect(rows).toContain(`| More than ${MOST.characters} characters: `)
  // and from how many actors a story with flows shows its whole map in every flow, said with what the reader sees on
  // either side of it, wherever a writer decides how to write one
  expect(rows).toContain(
    `| Actors of a story with [flows](#flows) | Up to ${WHOLE}, each flow on a stage of its own | More than ${WHOLE}: `,
  )
  expect(language).toContain(`**Up to ${WHOLE} actors, a flow plays as a story of its own.**`)
  expect(language).toContain(
    `**More than ${WHOLE}, the story is a map: the whole of it is there, and the flow lights what it walks.**`,
  )
  const choosing = await read('docs/choosing.md')
  expect(choosing).toContain(`| 3 to ${BEST.actors} actors and up to ${BEST.steps} steps |`)
  expect(choosing).toContain(
    `more than ${MOST.actors} actors, more than ${MOST.steps} steps, more than ${MOST.characters} characters in a step`,
  )
  expect(choosing).toContain(`each flow on a floor of its own up to ${WHOLE} actors, on the whole map past ${WHOLE} |`)
  const said = choosing.replace(/\s+/g, ' ')
  expect(said).toContain(`up to ${WHOLE}, a flow plays as a story of its own`)
  expect(said).toContain(`past ${WHOLE}, every flow plays on the whole map`)
  // and the reference of `tritone/advise`, which gives the numbers as the package exports them
  const api = (await read('docs/api.md')).replace(/\s+/g, ' ')
  expect(api).toContain(
    `| \`BEST\` | The numbers a story reads best with: \`{ actors: ${BEST.actors}, steps: ${BEST.steps} }\` |`,
  )
  const most = `{ actors: ${MOST.actors}, steps: ${MOST.steps}, characters: ${MOST.characters}, map: ${MOST.map}, items: ${MOST.items} }`
  expect(api).toContain(`| \`MOST\` | The most one story holds: \`${most}\``)
  expect(api).toContain(`| \`WHOLE\` | ${WHOLE}: the number of actors past which`)
  expect(api).toContain(
    `more than ${MOST.actors} actors, more than ${MOST.steps} steps, or more than ${MOST.characters} characters said in a step`,
  )
  expect(api).toContain(`one for a wide screen, which holds up to ${MOST.map}`)
  expect(api).toContain(`more than ${MOST.steps} milestones, or a card more than ${MOST.items} items`)
  // and Mermaid text drawn `flat`, the model that draws a system as that map, holds what the map of a story holds
  expect(said).toContain(`A story told flat with more than ${MOST.map} actors is a system`)
  expect(choosing).toContain(
    `| About ${MOST.map} nodes with the whole map in sight on a wide screen; more, read with a zoom |`,
  )
  const models = (await read('docs/models.md')).replace(/\s+/g, ' ')
  expect(models).toContain(`about ${MOST.map} nodes on a wide screen, with the whole map in sight`)
  const graph = (await read('docs/graph.md')).replace(/\s+/g, ' ')
  expect(graph).toContain(`with the whole of it in sight, up to ${MOST.map} nodes on a wide screen`)
  // why that number and not the other, in the language and among the decisions
  expect(language).toContain(`**${WHOLE} is not the ${MOST.actors} of [what one story holds](#what-one-story-holds).**`)
  const architecture = await read('ARCHITECTURE.md')
  expect(architecture).toContain(
    `| **A flow on a stage of its own up to ${WHOLE} actors, on the whole map past that** |`,
  )
  expect(architecture).toContain(`\`WHOLE\` is ${WHOLE}, and not the ${MOST.actors} of \`MOST.actors\``)
})

test('every story a page shows is drawn, floor or flat as the page asks, and reads within what one story holds', async () => {
  const stories: [string, string, string][] = []
  for (const path of [...names, 'README.md']) {
    const page = await read(path)
    // a block is drawn in the model named after `tritone`; Mermaid text is read by Mermaid, which the library has not
    for (const [, model, block] of page.matchAll(/^```tritone(?: (\w+))?\n([\s\S]*?)^```/gm)) {
      if (detect(block) !== 'graph') stories.push([path, model ?? '', block])
    }
    // and a story or a trail an example of code writes out whole, as the string it mounts or renders, in a block of
    // any language a page writes code in, with or without the name of its tab after the language
    for (const [, code] of page.matchAll(
      /^```(?:js|jsx|ts|tsx|html|vue|svelte|astro|mdx)(?: [^\n]*)?\n([\s\S]*?)^```/gm,
    )) {
      for (const [, text] of code.matchAll(/`((?:story|trail) [^`]*)`/g)) {
        if (!text.includes('${')) stories.push([path, '', text])
      }
      // or as the text of an element that draws it, in the model the element names
      const elements =
        /<(?:tritone-diagram|pre class="tritone")([^>]*)>\s*((?:story|trail) [\s\S]*?)<\/(?:tritone-diagram|pre)>/g
      for (const [, attributes, text] of code.matchAll(elements)) {
        const shown = text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')
        stories.push([path, /model="(\w+)"/.exec(attributes)?.[1] ?? '', shown])
      }
    }
  }
  // the stories the pages at the root show as pictures, the engine and the way of a release: a text beside its picture
  for (const file of new Bun.Glob('.github/assets/*.tritone').scanSync({ cwd: ROOT, dot: true })) {
    stories.push([file, '', await read(file)])
    expect([file, await Bun.file(`${ROOT}/${file.replace('.tritone', '.svg')}`).exists()]).toEqual([file, true])
  }
  expect(stories.length).toBeGreaterThan(20)
  for (const [path, model, block] of stories) {
    // what one story holds is the same text, whichever way it is drawn
    expect([path, advise(block)]).toEqual([path, []])
    expect([path, (await render(block, model ? { model } : {})).svg.startsWith('<svg')]).toEqual([path, true])
  }
})

test('every link to a heading leads to a heading the page has', async () => {
  // the anchor of a heading, as GitHub and the site both make it, with github-slugger: its words, lower case, a
  // hyphen for each space, no other sign, and a second heading of the same words with -1 after it
  const slug = (heading: string) =>
    heading
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\p{M}\p{Pc}\- ]/gu, '')
      .replaceAll(' ', '-')
  const pages = [...names, 'README.md', 'ARCHITECTURE.md', 'CONTRIBUTING.md']
  // a page without its blocks of code, where a line that starts with # is no heading
  const prose = async (path: string) => (await read(path)).replace(/^```[\s\S]*?^```/gm, '')
  const anchors = new Map<string, Set<string>>()
  for (const path of pages) {
    const seen = new Map<string, number>()
    const found = new Set<string>()
    for (const [, heading] of (await prose(path)).matchAll(/^#{1,6} (.+)$/gm)) {
      const anchor = slug(heading)
      const before = seen.get(anchor) ?? 0
      seen.set(anchor, before + 1)
      found.add(before ? `${anchor}-${before}` : anchor)
    }
    anchors.set(path, found)
  }
  const broken: string[] = []
  for (const path of pages) {
    const folder = path.includes('/') ? path.slice(0, path.lastIndexOf('/') + 1) : ''
    for (const [, target, anchor] of (await prose(path)).matchAll(/\]\(((?:\.\.\/|docs\/)?[\w-]+\.md)?#([^)\s]+)\)/g)) {
      const page = target ? new URL(target, `file:///${folder}`).pathname.slice(1) : path
      if (anchors.has(page) && !anchors.get(page)!.has(anchor)) broken.push(`${path}: ${page}#${anchor}`)
    }
  }
  expect(broken).toEqual([])
})

test('the API reference names every export of every entry, and every member of what a page hands and gets', async () => {
  const api = await read('docs/api.md')
  // a name is there as code: alone, called, or with its type after it
  const named = (name: string) => new RegExp(`\`${name}[\`(?:]`).test(api)
  const entries = ['index', 'highlight', 'advise', 'markdown-it', 'server'].map((name) => `${ROOT}/src/${name}.ts`)
  const program = ts.createProgram(entries, {
    noEmit: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    resolveJsonModule: true,
    types: [],
  })
  const checker = program.getTypeChecker()
  const missing: string[] = []
  const exported = new Map<string, ts.Symbol>()
  for (const entry of entries) {
    for (const symbol of checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(entry)!)!)) {
      // a default export is said with its entry: the object of the main one, the plugin of markdown-it
      if (symbol.name !== 'default' && !named(symbol.name)) missing.push(symbol.name)
      exported.set(symbol.name, symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol)
    }
  }
  expect(exported.size).toBeGreaterThan(60)
  // the options a page hands, the move it is told of, the handles it gets, their snapshots, and the store it writes
  const handed = ['Options', 'Moved', 'Handle', 'StepHandle', 'SelectionHandle', 'CanvasHandle', 'ChoiceHandle']
  for (const name of [...handed, 'PositionHandle', 'StepSnapshot', 'SelectionSnapshot', 'Store']) {
    for (const member of checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(exported.get(name)!))) {
      if (!named(member.name)) missing.push(`${name}.${member.name}`)
    }
  }
  expect(missing).toEqual([])
})

test('every address of a CDN names one version of the package, and the version of Mermaid the library reads', async () => {
  const { mermaid } = (await Bun.file(`${ROOT}/package.json`).json()).devDependencies
  const versions = new Set<string>()
  for (const path of [...names, 'README.md']) {
    const page = await read(path)
    for (const [, version] of page.matchAll(/\/tritone@([^/\s'"`]+)\//g)) versions.add(version)
    for (const [, version] of page.matchAll(/\/mermaid@([^/\s'"`]+)\//g))
      expect([path, version]).toEqual([path, mermaid])
  }
  // the version a release published: one whose pages show what the version before it has not moves every address
  expect(versions.size).toBe(1)
})

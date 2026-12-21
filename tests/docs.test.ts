/**
 * The pages of `docs/`, the README and ARCHITECTURE.md, held to what the library itself says: the overview to the
 * tables it counts, the numbers of what one story holds to the ones `advise` advises with, and every story a page
 * shows to a drawing and to those numbers. The site that draws the pages builds each of them; a checkout of the
 * library has no site, and reads them here.
 */
import { expect, test } from 'bun:test'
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
    // and a story or a trail an example of code writes out whole, as the string it mounts or renders
    for (const [, code] of page.matchAll(/^```(?:js|jsx|ts|tsx)\n([\s\S]*?)^```/gm)) {
      for (const [, text] of code.matchAll(/`((?:story|trail) [^`]*)`/g)) {
        if (!text.includes('${')) stories.push([path, '', text])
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

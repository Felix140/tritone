/**
 * The samples as files: every story among them is one the library draws, on the floor and flat, and the five Mermaid
 * texts are there for a page that has Mermaid, each saying what it is with its first word.
 */
import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { detect, render } from '../src/index'
import { graphs, stories, trails } from './index'

test('every story of the samples is drawn, on the floor and flat', async () => {
  expect(Object.keys(stories).length).toBe(20)
  for (const [name, text] of Object.entries(stories)) {
    expect([name, detect(text)]).toEqual([name, 'story'])
    for (const model of [undefined, 'flat']) {
      expect([name, model, (await render(text, { model })).svg.startsWith('<svg')]).toEqual([name, model, true])
    }
  }
})

test('every trail of the samples is drawn, on the floor and flat', async () => {
  expect(Object.keys(trails)).toEqual(['roadmap', 'trail'])
  for (const [name, text] of Object.entries(trails)) {
    expect([name, detect(text)]).toEqual([name, 'trail'])
    for (const model of [undefined, 'flat']) {
      expect([name, model, (await render(text, { model })).svg.startsWith('<svg')]).toEqual([name, model, true])
    }
  }
})

test('the five Mermaid texts are there, each of the type its name says, with notes for the nodes of a graph', () => {
  // the library reads no Mermaid text (rule 3): what Mermaid makes of each is for a page that loads it
  expect(Object.entries(graphs).map(([name, text]) => [name, text.split(/\s/)[0]])).toEqual([
    ['architecture', 'architecture-beta'],
    ['cycle', 'flowchart'],
    ['nested', 'flowchart'],
    ['sankey', 'sankey-beta'],
    ['sequence', 'sequenceDiagram'],
  ])
  for (const [name, text] of Object.entries(graphs)) {
    expect([name, detect(text)]).toEqual([name, 'graph'])
    // a sequence diagram is played as a story, which has no side for the note of a node
    expect([name, /^\s*%% @\w+: \S/m.test(text)]).toEqual([name, name !== 'sequence'])
  }
  // the sequence diagram is the example of its section of the documentation, to the letter
  const page = readFileSync(`${import.meta.dir}/../docs/graph.md`, 'utf8')
  expect(page).toContain(`\`\`\`tritone\n${graphs.sequence}\`\`\``)
})

import { expect, test } from 'bun:test'
import { advise, BEST, MOST } from './advise'

/**
 * A story of `actors` services and `steps` steps. Step `i` plays `cast - 1` messages from actor `i * stride`
 * onwards, so it brings `cast` actors on stage, and says what `say(i)` gives. With a stride of 1 a step goes on
 * from the one before it, as one flow does; with a stride of `cast` it shares nobody with it.
 */
function story(actors: number, steps: number, say = (_: number) => 'One sentence.', cast = 2, stride = 1) {
  const cells = Array.from({ length: actors }, (_, i) => `a${i}(service)[Part ${i}]`)
  const played = Array.from({ length: steps }, (_, i) => {
    const messages = Array.from(
      { length: cast - 1 },
      (_, k) => `  a${(i * stride + k) % actors} -> a${(i * stride + k + 1) % actors}: go`,
    )
    return `step Step\n${messages.join('\n')}\n  say ${say(i)}`
  })
  return `story A story\n${cells.join('\n')}\n${played.join('\n')}`
}

test('a story within the limits gets no advice, and neither does a text that is not a story', () => {
  expect(advise(story(MOST.actors, MOST.steps, () => 'x'.repeat(MOST.characters)))).toEqual([])
  expect(advise('story Still\na(server)\nb(db)')).toEqual([])
  expect(advise('flowchart LR\n  a --> b')).toEqual([])
})

test('a mistake is thrown as render throws it, with its line', () => {
  expect(() => advise('story x\na(server)\na -> b: hi')).toThrow('Tritone: line 3: "b" is not declared')
  // a story with zones is read as render reads it, and so is the mistake the layout finds in one
  expect(advise('story x\nzone aws\n  a(server)\nend\nb(server)\nstep s\n  b -> a: hi')).toEqual([])
  expect(() => advise('story x\nzone aws\n  a(server) at 0,0\n  c(server) at 2,0\nend\nb(server) at 1,0')).toThrow(
    'Tritone: line 6: "b" stands on the zone "aws"',
  )
})

test('many actors, in steps that share nobody with the step before, are several stories on one floor', () => {
  // the shape of a tour of a whole system: 32 parts, 26 steps of 4 of them, a page of narration in each
  const [actors, steps, words] = advise(story(32, 26, () => 'A long paragraph. '.repeat(30).trim(), 4, 4))
  expect(actors).toBe(
    '32 actors, and no step uses more than 4 of them: these are several stories on one floor, and on a phone their shapes and labels are too small to read. Tell each flow as a story of its own, with only the actors it uses, or, to show that they share the map, as a flow of this story.',
  )
  expect(steps).toBe(
    '26 steps: past 12 a reader loses the thread. Split the story where its subject changes, up to 7 steps each: into stories of their own, or into flows of this one.',
  )
  expect(words).toStartWith('Every step says more than 280 characters, up to 539 in step 1: ')
})

test('a step that brings many actors on stage is told to keep the ones the reader needs', () => {
  expect(advise(story(MOST.actors + 1, 1, () => 'Everyone.', MOST.actors + 1))).toEqual([
    `13 actors: past 12 their shapes and labels are too small to read on a phone. Keep the ones the reader needs, up to ${BEST.actors}, or tell the story as several stories.`,
  ])
  // one flow, however long, is one story: each step goes on from the one before it, and nobody is told otherwise
  expect(advise(story(14, 12))).toEqual([
    `14 actors: past 12 their shapes and labels are too small to read on a phone. Keep the ones the reader needs, up to ${BEST.actors}, or tell the story as several stories.`,
  ])
  // with no step at all it is a map, and a map of many parts is a graph; so it is when its steps only narrate
  const map =
    '20 actors: past 12 their shapes and names are too small to read on a phone. A map of that many parts reads better as a graph, Mermaid text in a model, or as a few maps of up to 8.'
  expect(advise(story(20, 0))).toEqual([map])
  expect(advise(story(20, 2, undefined, 1))).toEqual([map])
})

test('a story drawn flat is told of too many actors as a map: what it is read on, and how many it holds', () => {
  // up to what any story holds, nothing, flat or not
  expect(advise(story(MOST.actors, 3), 'flat')).toEqual([])
  // past it a flat story is a map for a wide screen, whatever its steps play: none, one flow, or several
  for (const [count, told] of [
    [28, story(28, 0)],
    [28, story(28, 4)],
    [MOST.map, story(MOST.map, 6, undefined, 4, 4)],
  ] as const)
    expect(advise(told, 'flat')).toEqual([
      `${count} actors: drawn flat, a map of more than 12 is for a wide screen, where it holds up to 40. On a phone its names are too small to read: follow it there with Motion, or zoom into it.`,
    ])
  // and past what a map holds, it is told to be a graph and its stories
  expect(advise(story(MOST.map + 1, 2), 'flat')).toEqual([
    '41 actors: drawn flat, a map holds up to 40 on a wide screen. Draw what the system is made of as a graph, Mermaid text in a model, and tell each flow as a story of its own.',
  ])
  // any other model is the floor, as for `render`, and the steps and what they say are advised the same
  expect(advise(story(28, 4), 'planes')).toEqual(advise(story(28, 4)))
  expect(advise(story(28, MOST.steps + 1), 'flat')[1]).toBe(advise(story(28, MOST.steps + 1))[1])
})

/** The same text, with a `flow` before each step whose place is in `firsts`, which starts with the first step. */
function flowed(text: string, firsts: number[], title = (at: number) => `Walk ${at}`) {
  let at = -1
  return text.replace(/^step /gm, (line) => (firsts.includes(++at) ? `flow ${title(at)}\n${line}` : line))
}

test('a story with flows is advised flow by flow, and a flow is named by its letter', () => {
  // two flows of 8 steps: 16 in all, and each flow within what a flow holds
  expect(advise(flowed(story(4, 16), [0, 8]))).toEqual([])
  expect(advise(flowed(story(4, 2 * MOST.steps), [0, MOST.steps]))).toEqual([])
  // one flow of too many steps, then two, with the longest
  expect(advise(flowed(story(4, 20), [0, 6]))).toEqual([
    'Flow B has 14 steps: past 12 a reader loses the thread. Split it where its subject changes, into flows of up to 7 steps.',
  ])
  expect(advise(flowed(story(4, 30), [0, 13, 16]))).toEqual([
    'Flows A and C have more than 12 steps, up to 14 in flow C: past 12 a reader loses the thread. Split each where its subject changes, into flows of up to 7 steps.',
  ])
  // and it quotes no title of a flow
  for (const line of advise(flowed(story(14, 20), [0, 6], () => '<img src=x onerror=alert(1)> "Part"')))
    expect(line).not.toMatch(/[<>"'()[\]]|Part|img/)
})

test('the first step of a flow may start with nobody the flow before it used: one map walked twice', () => {
  // 16 parts, and two walks of three steps over them, each going on from step to step, that share nobody
  const parts = Array.from({ length: 16 }, (_, i) => `a${i}(service)[Part ${i}]`).join('\n')
  const walk = (from: number) =>
    Array.from({ length: 3 }, (_, i) => `step Step\n  a${from + i} -> a${from + i + 1}: go`).join('\n')
  const crowd = `16 actors: past 12 their shapes and labels are too small to read on a phone. Keep the ones the reader needs, up to ${BEST.actors}, or tell the story as several stories.`
  const floor =
    '16 actors, and no step uses more than 2 of them: these are several stories on one floor, and on a phone their shapes and labels are too small to read. Tell each flow as a story of its own, with only the actors it uses, or, to show that they share the map, as a flow of this story.'
  // with no flow, the second walk starts with nobody the step before it used: several stories on one floor
  expect(advise(`story A map\n${parts}\n${walk(0)}\n${walk(8)}`)).toEqual([floor])
  // each a flow, they are one map walked twice, which only has many actors
  expect(advise(`story A map\n${parts}\nflow One\n${walk(0)}\nflow Two\n${walk(8)}`)).toEqual([crowd])
  // and a flow that jumps from one walk to the other is still several stories
  expect(advise(`story A map\n${parts}\nflow One\n${walk(0)}\n${walk(8)}`)).toEqual([floor])
})

test('a step that says too much is named by its number, and an idea counts with its narration', () => {
  const idea = (i: number) => (i === 1 ? `${'x'.repeat(270)}\n  idea ${'y'.repeat(20)}` : 'One sentence.')
  expect(advise(story(3, 3, idea))).toEqual([
    'Step 2 says 290 characters: with the drawing on screen a reader takes in about 280, a sentence or two. Keep what it shows, and leave the rest to the text around the story.',
  ])
  const some = (i: number) => ([0, 2, 3].includes(i) ? 'z'.repeat(MOST.characters + 1 + i) : 'One sentence.')
  expect(advise(story(5, 5, some))[0]).toStartWith(
    'Steps 1, 3 and 4 say more than 280 characters, up to 284 in step 4: ',
  )
})

test('the signs of marked words are not counted in what a step says, and a sign that marks nothing is', () => {
  // the story of the issue: 279 characters on screen, and 283 with the signs around its last word
  expect(advise(`story Test\na[A]\nsay ${'text '.repeat(55)}==line==`)).toEqual([])
  const said = (statement: string, text: string) => advise(`story x\na(server)\nstep One\n  ${statement} ${text}`)
  const past = `Step 1 says ${MOST.characters + 1} characters: with the drawing on screen a reader takes in about ${MOST.characters}, a sentence or two. Keep what it shows, and leave the rest to the text around the story.`
  // as many characters on screen, written plain; with 28 marked words, 112 signs that are not shown; and with signs
  // that stand apart or close nothing, which are shown as they are written
  const plain = (shown: number) => 'x'.repeat(shown)
  const marked = (shown: number) => `${'==mark== '.repeat(28)}${'x'.repeat(shown - 140)}`
  const loose = (shown: number) => `${'x'.repeat(shown - 20)} a == b, half ==open`
  for (const statement of ['say', 'idea'])
    for (const text of [plain, marked, loose]) {
      // which case it is, in the one line a failure prints
      const at = `${statement}, ${text.name}`
      expect([at, said(statement, text(MOST.characters))]).toEqual([at, []])
      expect([at, said(statement, text(MOST.characters + 1))]).toEqual([at, [past]])
    }
  // each line is read on its own, as the player shows it: a sign that would close one opened on the line before is shown
  const lines = (shown: number) =>
    advise(`story x\na(server)\nstep One\n  say ==${'x'.repeat(138)}\n  say ${'x'.repeat(shown - 142)}==`)
  expect(lines(MOST.characters)).toEqual([])
  expect(lines(MOST.characters + 1)).toEqual([past])
  // and words marked on every line of a step: each line leaves its own signs out, the idea's too
  const each = (shown: number) =>
    advise(`story x\na(server)\nstep One\n  say ==a== ${'x'.repeat(shown - 6)}\n  say ==b==\n  idea ==c== y`)
  expect(each(MOST.characters)).toEqual([])
  expect(each(MOST.characters + 1)).toEqual([past])
})

test('advice quotes nothing of the story: no word of it, and no sign that markup or a link could be made of', () => {
  const hostile = story(14, 14, () => `<img src=x onerror=alert(1)> "](javascript:alert(1)) ${'x'.repeat(300)}`)
  const advice = advise(hostile.replace(/\[Part (\d+)\]/g, '[<b>$1</b>]'))
  expect(advice).toHaveLength(3)
  for (const line of advice) expect(line).not.toMatch(/[<>"'()[\]]|Part|javascript/)
})

test('a story is advised the same with a legend of its own and without one', () => {
  // the legend names the arrows of a story and changes nothing of what it holds
  for (const told of [story(3, 2), story(14, 14, () => 'x'.repeat(300)), story(32, 26, () => 'A paragraph.', 4, 4)]) {
    const named = told.replace(
      'story A story',
      'story A story\nlegend -> request\nlegend --> response\nlegend if <b>yes</b>',
    )
    expect(named).toContain('\nlegend if <b>yes</b>\n')
    expect(advise(named)).toEqual(advise(told))
  }
})

test('a story is advised the same with entries of its own in its legend, and messages that carry them', () => {
  // what travels changes nothing of how much a story holds
  for (const told of [story(3, 2), story(14, 14, () => 'x'.repeat(300)), story(32, 26, () => 'A paragraph.', 4, 4)]) {
    const carried = told
      .replace('story A story', 'story A story\nlegend brief[A <b>brief</b>] in lilac\nlegend data[Numbers]')
      .replaceAll(': go', ' as brief: go')
    expect(carried).toContain(' as brief: go')
    expect(advise(carried)).toEqual(advise(told))
  }
})

test('a trail is advised on its milestones and on the items of a card, and a short one on nothing', () => {
  const trail = (milestones: number, items: number) =>
    `trail x\n${Array.from({ length: milestones }, (_, i) => `milestone m${i}\n${'- an item\n'.repeat(items)}`).join('')}`
  expect(advise(trail(MOST.steps, MOST.items))).toEqual([])
  expect(advise(trail(MOST.steps + 1, 1))).toEqual([
    `${MOST.steps + 1} milestones: past ${MOST.steps} a reader loses the way. Keep the ones that decide it, up to ${BEST.steps}, or tell each phase as a trail of its own.`,
  ])
  const [long] = advise(trail(2, MOST.items + 1))
  expect(long).toStartWith(`Milestones 1 and 2 have more than ${MOST.items} items`)
  // a trail with a mistake is advised all the same: its lines are counted, and nothing is thrown
  expect(advise('trail x\nowner Ann')).toEqual([])
})

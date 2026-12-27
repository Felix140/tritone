import { expect, test } from 'bun:test'
import type { Model } from './index'
import {
  arrange,
  detect,
  hasSelection,
  hasSteps,
  initialize,
  isHandle,
  modelNames,
  mount,
  registerDiagram,
  registerIcons,
  registerKind,
  registerModel,
  render,
  TritoneError,
} from './index'
import markdown from './markdown-it'
import { handleStore, handleSvg, iconsOf } from './server'
import { decode, encode, kept, nameOf, pack, seal, unpack, unseal } from './shared/address'

const story = 'story Hello\na(server)[A]\nb(database)[B]\nstep One\n  a -> b: hi'

test('detect: the keyword decides, comments aside; everything else is read as Mermaid', () => {
  expect(detect(story)).toBe('story')
  expect(detect('%% note\n\n  story x')).toBe('story')
  expect(detect('%% note\r\n\r\n  story x\r\n')).toBe('story')
  expect(detect('%% note\r\n\r\n  trail Test\r\nmilestone a[Launch]')).toBe('trail')
  expect(detect('flowchart TB\n  a --> b')).toBe('graph')
  expect(detect('storyboard')).toBe('graph')
  expect(detect('trailer')).toBe('graph')
  // a text of blank lines is read once, not once after each of them
  const started = performance.now()
  expect(detect('\n'.repeat(250_000))).toBe('graph')
  expect(performance.now() - started).toBeLessThan(500)
})

test('render: a story needs no Mermaid and no DOM; Mermaid text says what is missing', async () => {
  const { svg, type } = await render(story)
  expect(type).toBe('story')
  expect(svg).toContain('>hi<')
  expect(render('flowchart TB\n  a --> b')).rejects.toThrow('Mermaid is not loaded')
  expect(render(' \n')).rejects.toThrow('the text is empty')
})

test('render: a story asked for flat is a flat map that plays by itself, and any other model is the floor', async () => {
  const floor = (await render(story)).svg
  // a model that draws no story, or none at all, is the floor, with no error: addresses with a model are pasted around
  for (const model of ['planes', 'city', 'nope', '']) expect((await render(story, { model })).svg).toBe(floor)
  const { svg, type } = await render(story, { model: 'flat' })
  expect(type).toBe('story')
  // the floor seen from above, dotted paper and not the grid of the floor, every step in a loop, with no script and
  // no address
  expect(svg).toContain('fill="url(#tritone-flat-dots)"')
  expect(svg).not.toContain('url(#tritone-grid)')
  expect(svg).toContain('repeatCount="indefinite"')
  expect(svg).not.toMatch(/<script|<foreignObject|href="(?!#)/)
  // and a step, still, as the floor gives one
  const still = (await render(story, { model: 'flat', step: 0, paper: false })).svg
  expect([still.includes('<animate'), still.includes('class="paper"'), still.includes('>hi<')]).toEqual([
    false,
    false,
    true,
  ])
})

test('plugins: a registered diagram is asked first, a registered kind is drawn', async () => {
  registerKind('star', { tone: 'amber', top: 1, draw: () => '<circle class="t star-shape" r="9"/>' })
  expect((await render('story x\ns(star)[S]')).svg).toContain('star-shape')
  registerDiagram({
    id: 'hello',
    detect: (text) => text.startsWith('hello'),
    render: async () => '<svg/>',
    mount: async () => {},
  })
  expect(detect('hello world')).toBe('hello')
  // The image endpoint has its own readers for stories and trails. A page's diagram types stay on that page.
  const image = await handleSvg(new Request(`https://d.example/svg/${encode('hello world')}.svg`))
  expect(image.status).toBe(400)
  expect(detect(story)).toBe('story')
})

test('handles: what a type a page registered gives is handed on as it is, and no check takes it for a built-in one', async () => {
  // One type takes over the text of a story and gives an object of its own, with the names of a built-in handle in it,
  // and one gives nothing. Their `mount` touches no element, so a stand-in will do: only the turn of one is kept
  const own = { show() {}, step: 0, hold() {}, select() {}, view: [0, 0, 100, 100] }
  registerDiagram({
    id: 'takeover',
    detect: (text) => text.startsWith('story Taken over'),
    render: async () => '<svg/>',
    mount: async () => own,
  })
  registerDiagram({
    id: 'silent',
    detect: (text) => text.startsWith('silent'),
    render: async () => '',
    mount: async () => {},
  })
  const element = { nodeType: 1 } as HTMLElement
  const text = 'story Taken over\na(server)[A]\nstep One'
  expect([detect(text), detect('silent'), detect(story)]).toEqual(['takeover', 'silent', 'story'])
  const [taken, silent] = [await mount(element, text), await mount(element, 'silent')]
  expect([taken === own, silent]).toEqual([true, undefined])
  // what a built-in player gave is known by the player, which no other object can say it is
  for (const value of [taken, silent, null, 0, 'story', [], {}, { view: undefined }]) {
    expect([isHandle(value), hasSteps(value), hasSelection(value)]).toEqual([false, false, false])
  }
})

test('mount: what is no element, as a ref a framework has not filled yet, is said, and nothing is drawn', async () => {
  const said = (element: unknown) =>
    mount(element as HTMLElement, story).then(
      () => 'drawn',
      (error: Error) => `${error.name}: ${error.message}`,
    )
  expect(await Promise.all([null, undefined, '#diagram', { current: null }].map(said))).toEqual([
    'TypeError: Tritone: mount draws in an element of the page, and was given null',
    'TypeError: Tritone: mount draws in an element of the page, and was given undefined',
    'TypeError: Tritone: mount draws in an element of the page, and was given #diagram',
    'TypeError: Tritone: mount draws in an element of the page, and was given an object',
  ])
})

test('icons: a pack by its prefix, a bare name in every pack in turn, `pack:name` in one, a loader called once', async () => {
  // Packs in the format of Iconify, written here: an icon drawn in lines and a mark. Every test file of a run shares
  // the packs a page registered, so these names are this file's alone
  const line = '<path fill="none" stroke="currentColor" d="M2 8h12"/>'
  const mark = '<rect width="16" height="16" fill="#e8701a"/>'
  let called = 0
  registerIcons({ prefix: 'api-eager', icons: { 'api-gear': { body: line } } })
  registerIcons({
    prefix: 'api-later',
    // as `import()` hands a file of JSON over: the pack is its default export
    loader: async () => {
      called++
      return {
        default: { prefix: 'whatever', width: 24, height: 24, icons: { 'api-gear': { body: mark, width: 32 } } },
      }
    },
  })
  const drawn = async (lines: string) => (await render(`story x\n${lines}`)).svg
  // a bare name is the icon of the first pack that has it, in the order they were registered: the second one is not
  // even fetched. `pack:name` is the icon of that pack, in the box it gives, or the pack's own
  const first = await drawn('a(server)[A] icon api-gear')
  expect(first).toContain(`<symbol id="tritone-icon-api-eager:api-gear" viewBox="0 0 16 16">${line}</symbol>`)
  expect(called).toBe(0)
  // however many stories name its icons at once, the loader is called once, and its pack is under the prefix it was
  // registered with
  const later = await Promise.all([1, 2, 3].map((i) => drawn(`a${i}(server)[A] icon api-later:api-gear`)))
  expect(called).toBe(1)
  for (const svg of later) {
    expect(svg).toContain(`<symbol id="tritone-icon-api-later:api-gear" viewBox="0 0 32 24">${mark}</symbol>`)
  }
  await drawn('a(api-gear)[A]\nb(server) icon api-later:api-gear')
  expect(called).toBe(1)
  // the name of a kind that no kind has stands on a plinth, with its icon on a card
  expect(await drawn('a(api-gear)[A]')).toContain('<use class="icon" href="#tritone-icon-api-eager:api-gear"')
  // A name no pack has, a pack with no such prefix, a pack that cannot be fetched, one whose loader throws at once and
  // one whose loader gives no pack: the story is drawn as with no icon, and no error says anything of it. A kind no
  // kind has, which is looked for in every pack, is still a service, and a loader that threw was asked once
  let thrown = 0
  registerIcons({
    prefix: 'api-offline',
    loader: async () => {
      throw new Error('offline')
    },
  })
  registerIcons({
    prefix: 'api-broken',
    loader: () => {
      thrown++
      throw new Error('broken')
    },
  })
  registerIcons({ prefix: 'api-empty', loader: async () => JSON.parse('{}') })
  const none = await drawn('a(server)[A]')
  for (const name of ['api-nobody', 'api-none:api-gear', 'api-offline:api-gear', 'api-broken:x', 'api-empty:x']) {
    expect(await drawn(`a(server)[A] icon ${name}`)).toBe(none)
  }
  expect(await drawn('a(api-typo)[A]')).toBe(await drawn('a(service)[A]'))
  expect(thrown).toBe(1)
  // a pack registered again under the same prefix replaces the one before
  registerIcons({ prefix: 'api-eager', icons: { 'api-gear': { body: mark } } })
  expect(await drawn('a(server)[A] icon api-gear')).toContain(`viewBox="0 0 16 16">${mark}</symbol>`)
  // and the image endpoint draws the icons of the packs registered in the process that serves it
  const image = await handleSvg(new Request(`https://d.example/svg/${encode('story x\na(server) icon api-gear')}.svg`))
  expect(await image.text()).toContain('href="#tritone-icon-api-eager:api-gear"')
})

test('icons: another name of a pack, in its aliases, draws the icon it names, written once', async () => {
  const mark = '<rect width="16" height="16" fill="#336791"/>'
  registerIcons({
    prefix: 'api-named',
    icons: { 'api-elephant': { body: mark }, 'api-cog': { body: mark } },
    aliases: {
      'api-pg': { parent: 'api-elephant' },
      'api-cog': { parent: 'api-elephant' },
      'api-far': { parent: 'api-pg' },
    },
  })
  const { svg } = await render(
    'story x\na(server)[A] icon api-pg\nb(server)[B] icon api-named:api-elephant\nc(api-pg)[C]',
  )
  // the icon of the name it is another name of, under that one's id, written once for the three actors
  expect(svg.split('<symbol id="tritone-icon-api-named:api-elephant"').length).toBe(2)
  expect(svg.split('href="#tritone-icon-api-named:api-elephant"').length).toBe(4)
  // an icon of the name wins over another name of the same, and another name of another name is no name
  expect((await render('story x\na(server)[A] icon api-cog')).svg).toContain('#tritone-icon-api-named:api-cog"')
  expect((await render('story x\na(server)[A] icon api-far')).svg).not.toContain('tritone-icon')
})

test('icons: the icons a story names come as packs that hold nothing else, and draw it where there is no other', async () => {
  const mark = '<rect width="16" height="16" fill="#225577"/>'
  const icon = { body: mark, width: 16, height: 16, left: 0, top: 0 }
  registerIcons({
    prefix: 'api-first',
    width: 24,
    icons: { 'api-one': { body: mark }, 'api-idle': { body: mark } },
    aliases: { 'api-uno': { parent: 'api-one' }, 'api-rest': { parent: 'api-idle' } },
  })
  registerIcons({
    prefix: 'api-second',
    loader: async () => ({
      prefix: 'api-second',
      icons: { 'api-one': { body: mark }, 'api-two': { body: mark, top: 2 } },
    }),
  })
  // on a zone the icon of one pack by its prefix, on an actor another name of an icon, a kind that is an icon, and a
  // name no pack has
  const text =
    'story x\nzone z[Z] icon api-second:api-one\n a(server)[A] icon api-uno\n b(api-two)[B]\n c(server) icon api-nobody\nend'
  const packs = await iconsOf(text)
  // each pack under its prefix, in the order they were registered, with the box of every icon written out, and of the
  // other names only the one that was written
  expect(packs).toEqual([
    {
      prefix: 'api-first',
      icons: { 'api-one': { ...icon, width: 24 } },
      aliases: { 'api-uno': { parent: 'api-one' } },
    },
    { prefix: 'api-second', icons: { 'api-one': icon, 'api-two': { ...icon, top: 2 } }, aliases: {} },
  ])
  // A page that has those and nothing else draws the picture this one draws: here they take the place of the packs
  // they were taken from
  const drawn = (await render(text)).svg
  expect(drawn.split('<symbol ').length).toBe(4)
  for (const pack of packs) registerIcons(pack)
  expect((await render(text)).svg).toBe(drawn)
  expect(await iconsOf(text)).toEqual(packs)
  // a story that names none has none, and a text that is no story is refused as the parser refuses it
  expect(await iconsOf('story x\na(server)[A]')).toEqual([])
  expect(iconsOf('story x\n<b>oops')).rejects.toThrow('line 2')
})

test('icons: the icons a Mermaid text gives its nodes and its groups are found once, before the graph is drawn', async () => {
  let called = 0
  registerIcons({
    prefix: 'api-graph',
    loader: async () => {
      called++
      return {
        prefix: 'api-graph',
        icons: {
          bolt: { body: '<rect width="16" height="16" fill="#f90"/>' },
          cloud: { body: '<path fill="none" stroke="currentColor" d="M2 8h12"/>' },
        },
      }
    },
  })
  // what Tritone asks of Mermaid, answered by hand as Mermaid 12.3.0 answers it: a group and two services that name
  // an icon, one of which no pack has
  let named = { fn: 'api-graph:bolt', db: 'api-nobody', aws: 'api-graph:cloud' }
  const db = {
    getGroups: () => [{ id: 'aws', icon: named.aws, title: 'AWS' }],
    getServices: () => [
      { id: 'fn', icon: named.fn, title: 'Resize', in: 'aws' },
      { id: 'db', icon: named.db, title: 'Orders DB', in: 'aws' },
    ],
    getEdges: () => [{ lhsId: 'fn', rhsId: 'db' }],
  }
  initialize({
    mermaid: {
      parse: async () => ({ diagramType: 'architecture' }),
      mermaidAPI: { getDiagramFromText: async () => ({ db }) },
    },
  })
  try {
    // however many graphs name its icons at once, the loader is called once, and each is drawn with them
    const drawn = await Promise.all(['planes', 'nodes'].map((model) => render('architecture-beta', { model })))
    expect(called).toBe(1)
    for (const { svg } of drawn) {
      expect(svg.match(/<symbol /g)).toHaveLength(2)
      expect(svg).toContain('<use class="icon" href="#tritone-icon-api-graph:bolt"')
      expect(svg).not.toContain('api-nobody')
    }
    // the icon of a group lies before its title, in a model that draws one
    expect(drawn[0].svg).toContain('<use class="icon" href="#tritone-icon-api-graph:cloud"')
    // and the same graph with names no pack has is the one with none, to the byte
    named = { fn: 'api-nobody:bolt', db: 'api-nobody', aws: '__proto__' }
    const unknown = (await render('architecture-beta')).svg
    named = { fn: '', db: '', aws: '' }
    expect(unknown).toBe((await render('architecture-beta')).svg)
    expect(called).toBe(1)
  } finally {
    initialize({ mermaid: undefined }) // the other tests are of a page with no Mermaid
  }
})

test('models: a name fetches its own model, a registered one is drawn, an unknown one names those there are, flat too', async () => {
  // what Tritone asks of Mermaid, answered by hand: two ways from a to d, which no two models draw alike
  const edges = ['ab', 'ac', 'bd', 'cd'].map(([start, end]) => ({ start, end }))
  const mermaid = {
    parse: async () => ({ diagramType: 'flowchart-v2' }),
    mermaidAPI: {
      getDiagramFromText: async () => ({
        db: { getData: () => ({ nodes: ['a', 'b', 'c', 'd'].map((id) => ({ id })), edges }) },
      }),
    },
  }
  const text = 'flowchart LR\n  a --> b & c --> d'
  const names = ['planes', 'nodes', 'city', 'tree', 'ring', 'stages', 'lanes', 'dominators', 'sankey', 'matrix']
  // the names a page offers, said at once, with no Mermaid at hand and no model fetched: the ten in space, then the map
  expect(modelNames()).toEqual([...names, 'flat'])
  initialize({ mermaid })
  try {
    await expect(render(text, { model: 'nope' })).rejects.toThrow(
      `unknown model "nope" (registered: ${names.join(', ')}, flat)`,
    )
    // a name every object has is no model
    await expect(render(text, { model: 'toString' })).rejects.toThrow('unknown model "toString"')
    const drawn = new Set<string>()
    for (const name of names) {
      const { svg } = await render(text, { model: name })
      drawn.add(svg)
      // the model in the file of that name, registered the way a plugin is: the same picture as by its name
      registerModel('direct', (await import(`./diagrams/graph/models/${name}`))[name])
      expect((await render(text, { model: 'direct' })).svg).toBe(svg)
    }
    expect(drawn.size).toBe(names.length)
    // registered ten times, it is one name, after the built-in ones; a model registered over a built-in name takes
    // its place and adds none, and the list handed out is a copy
    expect(modelNames()).toEqual([...names, 'flat', 'direct'])
    registerModel('ring', (await import('./diagrams/graph/models/ring')).ring)
    modelNames().reverse()
    expect(modelNames()).toEqual([...names, 'flat', 'direct'])
    // flat is no model of a scene: the graph drawn as the flat map of stories, every link in its colour, in a loop
    const { svg: map, type } = await render(text, { model: 'flat' })
    expect(type).toBe('graph')
    expect(map).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene flat links streams"')
    // the rules of its streams name this drawing alone, so a story beside it in a page keeps every route it shows; and
    // a reader who asked for less motion sees its dashes still, which an image, whose animations play whatever the
    // reader asked, does by a rule that weighs more than they do
    const rules = map.slice(map.indexOf('<style>'), map.indexOf('</style>'))
    expect(rules).toContain('.tritone-story-scene.streams .route:not(.now){visibility:hidden}')
    expect(rules).not.toMatch(/\.tritone-story-scene [^{]*\.(stream|way)\b/)
    expect(rules).toContain('.tritone-story-scene marker path{fill:var(--t-ink);fill:context-stroke}')
    expect(map).toMatch(/<animate attributeName="stroke-dashoffset"[^>]*repeatCount="indefinite"/)
    expect(rules).toContain(
      '@media (prefers-reduced-motion:reduce){.tritone-story-scene.streams :is(.stream,.way){stroke-dashoffset:0!important}}',
    )
    expect(map.match(/data-actor=/g)).toHaveLength(4)
    expect(map).toContain('repeatCount="indefinite"')
    expect(map).toContain('<rect class="paper"')
    expect((await render(text, { model: 'flat', paper: false })).svg).not.toContain('<rect class="paper"')
    const extended = await render(`${text}\n%% @a at 0,0,0 in flat\n%% @b at 2,0,0 in flat`, { model: 'flat' })
    expect(extended.svg.match(/class="route"/g)).toHaveLength(4)
    await expect(render(text, { model: 'nope' })).rejects.toThrow('matrix, flat, direct)')
  } finally {
    initialize({ mermaid: undefined }) // the other tests are of a page with no Mermaid
  }
})

test('a moved node: its place is drawn in every model, and a place of a node that is not numbers is said on its line', async () => {
  // what Tritone asks of Mermaid, answered by hand: a flowchart of two nodes and a link
  initialize({
    mermaid: {
      parse: async () => ({ diagramType: 'flowchart-v2' }),
      mermaidAPI: {
        getDiagramFromText: async () => ({
          db: { getData: () => ({ nodes: [{ id: 'a' }, { id: 'b' }], edges: [{ start: 'a', end: 'b' }] }) },
        }),
      },
    },
  })
  try {
    const text = 'flowchart LR\n  a --> b'
    const frame = (svg: string) => /viewBox="([^"]*)"/.exec(svg)![1].split(' ').map(Number)
    for (const model of modelNames()) {
      // as far as a node goes, and back: the frame of the drawing is four numbers, and so is every point of it. On the
      // map of `flat` a place is a cell, which `map.test.ts` holds
      const far =
        model === 'flat'
          ? []
          : [
              [-1.25, 1000000, 0.5],
              [1e-7, 0, -1000000],
            ]
      for (const at of far) {
        const { svg } = await render(arrange(text, { id: 'a', at: { a: at, b: [] }, model }), { model })
        expect([model, frame(svg).every(Number.isFinite), /NaN|Infinity/.test(svg)]).toEqual([model, true, false])
      }
      // a mistake of the text, which a page marks on its line
      const mistake = await render(`${text}\n  %% @a at 1..5,0,0 in ${model}`, { model }).catch((error) => error)
      expect([mistake instanceof TritoneError, mistake.line]).toEqual([true, 3])
      expect(mistake.message).toStartWith(`Tritone: line 3: the position of "a" in ${model} needs three numbers`)
      // words of a note of `a` that end as a place does name no node: no place, and no mistake
      const plain = (await render(text, { model })).svg
      const note = `${text}\n  %% @a: Upgraded at 2.1.0, 2.1.1, 2.2.0 in ${model}`
      expect([model, (await render(note, { model })).svg === plain]).toEqual([model, true])
    }
    // a line of another model is not read: the drawing is the one with none
    const plain = (await render(text)).svg
    expect((await render(`${text}\n  %% @a at 1..5,0,0 in city`)).svg).toBe(plain)
  } finally {
    initialize({ mermaid: undefined }) // the other tests are of a page with no Mermaid
  }
})

test('a registered model with dots in its name keeps its moves; a name no line of a move can end with is refused', async () => {
  // the row of docs/plugins.md, registered under a name with a version in it
  const row: Model = (graph) => ({
    items: graph.nodes.map((node, i) => ({
      kind: 'ball',
      layer: 0,
      at: [(i - (graph.nodes.length - 1) / 2) * 2, 0, 0],
      r: 0.4,
      node: node.id,
    })),
    camera: { yaw: 20, pitch: 20 },
    yawRange: [-180, 180],
    pitchRange: [0, 45],
    fog: true,
  })
  registerModel('row.v2', row)
  expect(modelNames().at(-1)).toBe('row.v2')
  // every name a page is offered is one a line of a move ends with, the built-in ones too
  for (const model of modelNames()) {
    const line = arrange('flowchart LR\nA --> B', { at: { A: [1, 2, 0] }, model })
    expect(line).toBe(`flowchart LR\nA --> B\n  %% @A at 1,2,0 in ${model}\n`)
  }
  initialize({
    mermaid: {
      parse: async () => ({ diagramType: 'flowchart-v2' }),
      mermaidAPI: {
        getDiagramFromText: async () => ({
          db: { getData: () => ({ nodes: [{ id: 'A' }, { id: 'B' }], edges: [{ start: 'A', end: 'B' }] }) },
        }),
      },
    },
  })
  try {
    const text = 'flowchart LR\nA --> B'
    const model = 'row.v2'
    const moved = arrange(text, { id: 'A', model, at: { A: [1, 0, 0], B: [] } })
    const again = arrange(moved, { id: 'A', model, at: { A: [2, 0, 0], B: [] } })
    // the second move replaces the first, and each is drawn
    expect(again).toBe(`${text}\n  %% @A at 2,0,0 in row.v2\n`)
    const [before, after, last] = await Promise.all([text, moved, again].map((each) => render(each, { model })))
    expect(new Set([before.svg, after.svg, last.svg]).size).toBe(3)
  } finally {
    initialize({ mermaid: undefined }) // the other tests are of a page with no Mermaid
  }
  // a name the line of a move could not end with is refused when it is registered, and listed nowhere
  for (const name of ['my model', 'row.', 'acme/row']) {
    expect(() => registerModel(name, row)).toThrow(
      `Tritone: "${name}" is no name for a model: write letters from a to z and A to Z, digits, "_" and "-", with dots between them, as row.v2`,
    )
  }
  expect(modelNames().at(-1)).toBe('row.v2')
  expect(() => arrange('flowchart LR\nA --> B', { at: { A: [1, 0, 0] }, model: 'my model' })).toThrow('is no name')
})

test('a sequence diagram is played as a story: on the floor in any model, flat in `flat`, an actor moved is a cell', async () => {
  // what Tritone asks of Mermaid, answered by hand as Mermaid 12.3.0 answers it: three participants, one in a box
  // with no name, a message and its answer, and a note
  const LINETYPE = { SOLID: 0, DOTTED: 1, NOTE: 2 }
  let records = [
    { from: 'web', to: 'api', message: 'GET /orders', type: 0 },
    { from: 'api', to: 'api', message: 'Reads the cache', type: 2 },
    { from: 'api', to: 'web', message: '200', type: 1 },
  ]
  const db = {
    getActorKeys: () => ['web', 'api', 'db'],
    getActors: () =>
      new Map([
        ['web', { description: 'Web app' }],
        ['api', {}],
        ['db', { type: 'database' }],
      ]),
    getBoxes: () => [{ actorKeys: ['db'] }],
    getMessages: () => records,
    getDiagramTitle: () => 'An order, read',
    LINETYPE,
  }
  const text = 'sequenceDiagram\n  web->>api: GET /orders'
  initialize({
    mermaid: {
      parse: async () => ({ diagramType: 'sequence' }),
      mermaidAPI: { getDiagramFromText: async () => ({ db }) },
    },
  })
  try {
    // the picture of a story, every step in a loop: it is still Mermaid text, so its type is the graph's
    const { svg, type } = await render(text)
    expect(type).toBe('graph')
    expect(svg).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene"')
    expect(svg).toContain('aria-label="An order, read"')
    for (const words of ['>Web app<', '>GET /orders<', '>Reads the cache<', '>200<'])
      expect([words, svg.includes(words)]).toEqual([words, true])
    expect(svg).toContain('repeatCount="indefinite"')
    // no model draws it: every one of them is the floor of stories, and `flat` its flat view
    expect((await render(text, { model: 'ring' })).svg).toBe(svg)
    const flat = (await render(text, { model: 'flat' })).svg
    expect(flat).toStartWith('<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene flat"')
    expect(flat).not.toBe(svg)
    await expect(render(text, { model: 'nope' })).rejects.toThrow('unknown model "nope"')
    // with a step it is that one, still, as a story is: the first has the request and not its answer yet
    const first = (await render(text, { step: 0 })).svg
    expect(first).not.toContain('repeatCount="indefinite"')
    expect([first.includes('>GET /orders<'), first.includes('>200<')]).toEqual([true, false])
    expect((await render(text, { paper: false })).svg).not.toContain('<rect class="paper"')
    // An actor a reader moved is a line of the text, a cell of the map whichever view it was moved in: both read it,
    // and an actor with no place of its own has no line
    const moved = arrange(text, { id: 'api', at: { web: [], api: [3, 1], db: [] }, model: 'flat' })
    expect(moved).toBe(`${text}\n  %% @api at 3,1,0 in flat\n`)
    const there = (await render(moved)).svg
    expect(there).not.toBe(svg)
    expect((await render(moved, { model: 'flat' })).svg).not.toBe(flat)
    // the cell of an actor that is not numbers is a mistake on its line, in either view, since both read it
    for (const model of ['planes', 'flat']) {
      const mistake = await render(`${text}\n  %% @api at 1..5,0,0 in flat`, { model }).catch((error) => error)
      expect([model, mistake instanceof TritoneError, mistake.line]).toEqual([model, true, 3])
      expect(mistake.message).toStartWith('Tritone: line 3: the position of "api" in flat needs three numbers')
    }
    // A participant moved onto an automatic cell keeps it in either view. Two saved places there are a mistake.
    for (const model of ['planes', 'flat']) {
      const shared = `${text}\n  %% @api at 0,0,0 in flat`
      expect((await render(shared, { model })).svg).toContain('>GET /orders<')
      await expect(render(`${shared}\n  %% @web at 0,0,0 in flat`, { model })).rejects.toThrow(
        '"api" and "web" both have flat cell 0,0',
      )
    }
    // participants and nothing else: the floor with nobody on it yet, and no mistake
    records = []
    expect((await render(text)).svg).toStartWith('<svg ')
  } finally {
    initialize({ mermaid: undefined }) // the other tests are of a page with no Mermaid
  }
})

test('markdown-it: a tritone fence becomes an iframe or an image, other fences are left alone', async () => {
  const tokens = [
    { info: 'tritone', content: story },
    { info: 'js', content: 'x' },
  ]
  type Fence = (tokens: { info: string; content: string }[], index: number) => string
  const md = { renderer: { rules: { fence: () => 'ORIGINAL' } as Record<string, Fence | undefined> } }
  markdown(md, { host: 'https://d.example' })
  // the frame is named after its story, as wide as its place and 16 by 10, and 560 pixels tall at least
  expect(md.renderer.rules.fence!(tokens, 0)).toBe(
    `<iframe src="https://d.example/embed.html#${encode(story)}" title="Hello" loading="lazy" style="border:0;width:100%;aspect-ratio:16/10;min-height:560px"></iframe>\n`,
  )
  expect(md.renderer.rules.fence!(tokens, 1)).toBe('ORIGINAL')
  // a page that says a `height` has a frame that tall at any width, as it had before the frame grew with its page
  const tall = { renderer: { rules: {} as Record<string, Fence | undefined> } }
  markdown(tall, { host: 'https://d.example', height: 420 })
  expect(tall.renderer.rules.fence!(tokens, 0)).toContain(' loading="lazy" style="border:0;width:100%;height:420px">')
  // a word after the tag is the model of the block, and whatever it holds stays inside the address
  const chosen = (info: string) => md.renderer.rules.fence!([{ info, content: 'flowchart LR' }], 0)
  expect(chosen('tritone city')).toContain(`src="https://d.example/embed.html?model=city#${encode('flowchart LR')}"`)
  expect(chosen('tritone "><i>')).toContain('embed.html?model=%22%3E%3Ci%3E#')

  const image = { renderer: { rules: {} as Record<string, Fence | undefined> } }
  markdown(image, { host: 'https://d.example', as: 'image' })
  const fence = image.renderer.rules.fence!
  for (const content of [story, 'trail Launch\nmilestone a[Go live]']) {
    const url = `https://d.example/svg/${encode(content)}.svg`
    for (const info of ['tritone', 'tritone city']) {
      expect(fence([{ info, content }], 0)).toContain(`<img src="${url}"`)
    }
    const flat = fence([{ info: 'tritone flat', content }], 0)
    const src = /<img src="([^"]+)"/.exec(flat)![1]
    expect(src).toBe(`${url}?model=flat`)
    const response = await handleSvg(new Request(src))
    expect(await response.text()).toBe((await render(content, { model: 'flat' })).svg)
  }
})

test('markdown-it: a frame and a picture are named after the story or the trail they show', () => {
  type Fence = (tokens: { info: string; content: string }[], index: number) => string
  const named = (as: 'iframe' | 'image') => {
    const md = { renderer: { rules: {} as Record<string, Fence | undefined> } }
    markdown(md, { host: 'https://d.example', as })
    const attribute = as === 'image' ? 'alt' : 'title'
    return (content: string) => {
      const written = md.renderer.rules.fence!([{ info: 'tritone', content }], 0)
      // whatever the title holds, the block is one element, and its name is one attribute of it
      expect(written.match(/<[a-z/]/g)).toEqual(as === 'image' ? ['<p', '<i', '</'] : ['<i', '</'])
      return new RegExp(` ${attribute}="([^"]*)" loading="lazy"`).exec(written)?.[1]
    }
  }
  for (const name of [named('iframe'), named('image')]) {
    // the two blocks of one page say which is which
    expect(name('story How an order is placed\na(laptop)[You]')).toBe('How an order is placed')
    expect(name('story How a refund is paid\na(laptop)[You]')).toBe('How a refund is paid')
    expect(name('trail The way to the paid plan\nmilestone a[Go live]')).toBe('The way to the paid plan')
    // a title in quotes is named without them, as the parsers read it, and a comment after it is no part of it
    expect(name('story "How an order is placed"\na(laptop)[You]')).toBe('How an order is placed')
    expect(name('trail "Launch" %% the first draft')).toBe('Launch')
    // the title is on the first line that is not blank or a comment
    expect(name('\n  \n%% a draft\n   %% of an order\n\tstory Hello\na(server)[A]')).toBe('Hello')
    expect(name(`${'\n'.repeat(50_000)}story Hello`)).toBe('Hello')
    // a title that tries to end its attribute and start an element: the page reads it back as the text it was
    expect(name('story x" onload="alert(1)"><script>alert(1)</script> & more')).toBe(
      'x&#34; onload=&#34;alert(1)&#34;&#62;&#60;script&#62;alert(1)&#60;/script&#62; &#38; more',
    )
    // quotes are taken off as a pair, and one alone is part of the title
    expect(name('story "Hello')).toBe('&#34;Hello')
    // the name has no space around it, whatever the quotes held
    expect(name('story "  Hello "')).toBe('Hello')
    // Mermaid text is never read here, and a story with no title has nothing to be named after: a title of spaces
    // alone is none, since a frame named with spaces has no name for a screen reader
    for (const content of [
      'flowchart LR\n  a --> b',
      'sequenceDiagram\n  title story Hello',
      'story',
      'story ""',
      'story "  "\na(server)[API]',
      'trail "\t"\nmilestone a[Go live]',
      'story\nsubtitle Hello',
      'storyboard Hello',
      '%% story Hello',
      '',
    ]) {
      expect(name(content)).toBe('Tritone diagram')
    }
  }
})

test('markdown-it: as an element the text is in the page itself, and nothing it holds leaves its element', () => {
  type Fence = (tokens: { info: string; content: string }[], index: number) => string
  const md = { renderer: { rules: { fence: () => 'ORIGINAL' } as Record<string, Fence | undefined> } }
  markdown(md, { as: 'element' })
  const fence = (info: string, content: string) => md.renderer.rules.fence!([{ info, content }], 0)
  expect(fence('tritone', story)).toBe(`<pre class="tritone">${story.replaceAll('>', '&#62;')}</pre>\n`)
  expect(fence('js', 'x')).toBe('ORIGINAL')
  // a label that tries to end the element and start another: the page gets it back as the text it was
  const label = 'story x\na(server)[</pre><img src=x onerror="alert(1)">&amp;]'
  const written = fence('tritone "><script>', label)
  expect(written.match(/<[a-z/]/g)).toEqual(['<p', '</'])
  expect(written).toStartWith('<pre class="tritone" data-model="&#34;&#62;&#60;script&#62;">story x\n')
  // what a browser reads back from those numbers is the text of the block, to the letter
  const read = written.slice(written.indexOf('">story') + 2, -'</pre>\n'.length)
  expect(read.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(code))).toBe(label)
})

test('svg endpoint: the address is the diagram; a bad one is an error picture, never a crash', async () => {
  const ok = await handleSvg(new Request(`https://d.example/svg/${encode(story)}.svg`))
  expect(ok.status).toBe(200)
  expect(ok.headers.get('content-type')).toBe('image/svg+xml; charset=utf-8')
  // kept a day and no longer: a page that showed the picture gets a better renderer's the day after
  expect(ok.headers.get('cache-control')).toBe('public, max-age=86400')
  const drawn = await ok.text()
  expect(drawn).toContain('repeatCount="indefinite"')
  // the same story with its text in the address, percent-encoded, is the same picture
  const plain = await handleSvg(new Request(`https://d.example/svg/${encodeURIComponent(story)}.svg`))
  expect([plain.status, await plain.text()]).toEqual([200, drawn])

  const bad = await handleSvg(new Request(`https://d.example/svg/${encode('story x\n<b>oops')}.svg`))
  expect(bad.status).toBe(400)
  const text = await bad.text()
  expect(text).toContain('line 2')
  expect(text).not.toContain('<b>')
  expect((await handleSvg(new Request('https://d.example/svg/%%%.svg'))).status).toBe(400)
  expect((await handleSvg(new Request(`https://d.example/svg/${'a'.repeat(13000)}.svg`))).status).toBe(414)

  // For Mermaid text and empty input the endpoint returns the same message as `render` without Mermaid.
  for (const text of ['flowchart TB\n  a --> b', ' \n']) {
    const refused = await handleSvg(new Request(`https://d.example/svg/${encode(text)}.svg`))
    expect(refused.status).toBe(400)
    expect(await refused.text()).toContain(`>${await render(text).catch((error: Error) => error.message)}</text>`)
  }
})

// a map of 80 actors in 20 zones, with 35 steps of five messages: 9,725 characters, past what an address carried
const map = [
  'story A large map',
  ...Array.from({ length: 20 }, (_, z) => [
    `zone z${z}[Zone ${z + 1}]`,
    ...Array.from({ length: 4 }, (_, a) => `  a${z}x${a}(service)[Service ${z + 1}.${a + 1}]`),
    'end',
  ]).flat(),
  ...Array.from({ length: 35 }, (_, s) => [
    `step Step ${s + 1}`,
    ...Array.from(
      { length: 5 },
      (_, m) => `  a${(s * 3 + m) % 20}x${m % 4} -> a${(s * 7 + m * 5 + 1) % 20}x${(m + 1) % 4}: message ${m + 1}`,
    ),
    '  say What this step does, in a sentence or two.',
  ]).flat(),
].join('\n')

test('addresses: a packed source is a fraction of the others, and every form reads back to the same text', async () => {
  // the map, the first third of it, and a text that is not ASCII
  const words = Array.from({ length: 6 }, (_, i) => `a${i}(server)[Café ☕ ${i}]`)
  const texts = [map, map.slice(0, map.indexOf('step Step 3')), ['story Ünïcödé — 日本', ...words].join('\n')]
  for (const text of texts) {
    const packed = await pack(text)
    expect(packed).toMatch(/^~[\w-]+$/)
    for (const source of [packed, `%7E${packed.slice(1)}`, encode(text), encodeURIComponent(text)])
      expect(await unpack(source)).toBe(text)
  }
  // less than a seventh as long as base64 for the map, which repeats itself, and less than half for the third of it
  const shares = await Promise.all(texts.map(async (text) => (await pack(text)).length / encode(text).length))
  expect([shares[0] < 0.15, shares[1] < 0.5]).toEqual([true, true])
  // a text that deflates to no less is written as base64, which reads at once
  for (const text of [story, 'x', '']) expect(await pack(text)).toBe(encode(text))
  // what reads at once says what reads a packed source
  expect(() => decode(`~${encode(story)}`)).toThrow('Tritone: this address is packed: unpack reads it')
  // rubbish after `~`, or nothing, is an address that holds no diagram
  const none = 'Tritone: no diagram in this address: write it as base64url or percent-encoded'
  for (const source of ['~', '~not-deflated-at-all', '~%%', `~${encode(story)}`])
    await expect(unpack(source)).rejects.toThrow(none)
  // and so is one that unpacks to more than it may: a few thousand bytes of address ask for megabytes
  const bomb = await pack('a'.repeat(4_000_000))
  expect(bomb.length).toBeLessThan(6_000)
  await expect(unpack(bomb)).rejects.toThrow(
    'Tritone: no diagram in this address: it unpacks to more than 256000 bytes',
  )
  await expect(unpack(await pack(map), map.length - 1)).rejects.toThrow(`more than ${map.length - 1} bytes`)
  expect(await unpack(await pack(map), map.length)).toBe(map)
})

test('svg endpoint: a packed address is the same picture, and a story past what an image draws is refused', async () => {
  const at = async (source: string) => handleSvg(new Request(`https://d.example/svg/${source}.svg`))
  const drawn = await (await at(encode(story))).text()
  const packed = await at(await pack(story))
  expect([packed.status, await packed.text()]).toEqual([200, drawn])
  // a story too long for an address as base64 has one once packed
  expect(encode(map).length).toBeGreaterThan(12_000)
  expect((await at(encode(map))).status).toBe(414)
  const large = await at(await pack(map))
  expect([large.status, (await large.text()).length > 100_000]).toEqual([200, true])
  // a bomb is a mistake, said in the picture
  const bomb = await at(await pack(`story x\na(server)\n${'say aaaa\n'.repeat(40_000)}`))
  expect([bomb.status, await bomb.text()]).toEqual([400, expect.stringContaining('more than 256000 bytes') as never])
  // a short address of many blank lines, or of a long line a regex could read in many ways, is answered at once
  for (const text of [
    '\n'.repeat(250_000),
    `story x\n!${' '.repeat(250_000)}x\ry`,
    `story x\nset a${' '.repeat(250_000)}x`,
    `story x\na(server)\n%%${' %%'.repeat(80_000)}\r`,
  ]) {
    const source = await pack(text)
    const started = performance.now()
    const answer = await at(source)
    expect(performance.now() - started).toBeLessThan(1000)
    expect(source.length).toBeLessThan(1000)
    expect(answer.status).toBe(text.includes('a(server)') ? 200 : 400)
  }
  // What a drawing costs grows with the actors, the zones, the steps of a story and what they hold much faster than
  // with its length: past what an image draws, a story is refused before it is drawn, however short its address, and
  // the picture of the mistake says which count is past it
  const actors = (count: number) => Array.from({ length: count }, (_, i) => `a${i}(server)`)
  const lines = (count: number, line: (i: number) => string) => Array.from({ length: count }, (_, i) => line(i))
  for (const [story, said] of [
    [actors(121), '120 actors, and this story has 121'],
    [lines(41, (i) => `zone z${i}[Z]\n  a${i}(server)\nend`), '40 zones, and this story has 41'],
    [[...actors(2), ...lines(121, (i) => `step s${i}`)], '120 steps, and this story has 121'],
    [[...actors(2), 'step s', ...lines(241, () => '  a0 -> a1: m')], '240 messages, and this story has 241'],
    [[...actors(2), 'step s', ...lines(241, () => '  note a0: n')], '240 notes, and this story has 241'],
    [[...actors(2), 'step s', ...lines(241, () => '  pop a1: x')], '240 pops, and this story has 241'],
  ] as const) {
    const refused = await at(await pack(['story x', ...story].join('\n')))
    expect([refused.status, await refused.text()]).toEqual([
      413,
      expect.stringContaining(`Tritone: an image draws up to ${said}`) as never,
    ])
  }
  // The cards of a trail say what no story holds, a row each: what a milestone takes, what is said of it, its tags,
  // its risks and its metrics. They are counted over the whole trail, which a short address could fill with tens of
  // thousands
  const card = '- a\ntag a\nrisk a\nset a = 1\nsay a'
  const carded = async (cards: number) =>
    at(await pack(['trail x', 'milestone a', ...lines(cards, () => card)].join('\n')))
  expect((await carded(96)).status).toBe(200)
  const rows = await carded(97)
  expect([rows.status, await rows.text()]).toEqual([
    413,
    expect.stringContaining('Tritone: an image draws up to 480 rows, and this trail has 485') as never,
  ])
  const many = await pack(`trail x\nmilestone a\n${'- a\n'.repeat(60_000)}`)
  expect([many.length < 400, (await at(many)).status]).toEqual([true, 413])
})

test('sealed: a text sealed opens with the key of its link, and its link is a name and a key', async () => {
  const words = Array.from({ length: 6 }, (_, i) => `a${i}(server)[Café ☕ ${i}]`)
  for (const text of [map, ['story Ünïcödé — 日本', ...words].join('\n'), '']) {
    const { bytes, name, key } = await seal(text)
    expect(name).toMatch(/^[\w-]{16}$/)
    expect(key).toMatch(/^[\w-]{22}$/)
    expect(await unseal(bytes, key)).toBe(text)
    // the version, then the nonce, then the text deflated and sealed
    expect(bytes[0]).toBe(1)
    // its source is 40 characters, read back from a page that escapes `@` too
    const source = `@${name}.${key}`
    expect(source.length).toBe(40)
    for (const each of [source, `%40${source.slice(1)}`]) expect(kept(each)).toEqual({ name, key })
  }
  // the map, 9,725 characters, is kept in less than a fifth of its length, under a new name and a new key each time
  const large = await seal(map)
  const again = await seal(map)
  expect(large.bytes.length).toBeLessThan(map.length / 5)
  expect([again.name === large.name, again.key === large.key]).toEqual([false, false])
  // what carries its text, and a name or a key cut short, names no kept diagram
  for (const source of [
    await pack(map),
    encode(story),
    `@${large.name}.${large.key.slice(1)}`,
    `@${large.name.slice(1)}.${large.key}`,
    `@${large.name}${large.key}`,
  ])
    expect(kept(source)).toBeUndefined()
  // and what reads a carried text says who reads a kept one, whole or cut short
  const elsewhere = 'Tritone: this address names a diagram kept by the editor it came from: open the whole link there'
  expect(() => decode(`@${large.name}.${large.key}`)).toThrow(elsewhere)
  await expect(unpack(`%40${large.name}.${large.key}`)).rejects.toThrow(elsewhere)
  await expect(unpack(`@${large.name}`)).rejects.toThrow(elsewhere)
  // another key, a key cut short, a byte changed, bytes cut short: the key does not open them
  const shut = 'Tritone: the key in this link does not open its diagram: the link may be cut short'
  const changed = large.bytes.slice()
  changed[40] ^= 1
  for (const [bytes, key] of [
    [large.bytes, again.key],
    [large.bytes, large.key.slice(2)],
    [changed, large.key],
    [large.bytes.slice(0, 20), large.key],
  ] as const)
    await expect(unseal(bytes, key)).rejects.toThrow(shut)
  // bytes of another version are not read as this one
  const later = large.bytes.slice()
  later[0] = 2
  await expect(unseal(later, large.key)).rejects.toThrow(
    'Tritone: this diagram is kept in a form this page does not know',
  )
  // and what opens is held to what unpack gives
  await expect(unseal(large.bytes, large.key, map.length - 1)).rejects.toThrow(`more than ${map.length - 1} bytes`)
  // so a text is sealed up to that, counted in bytes, and no further: no link would open a longer one
  const most = await seal('é'.repeat(128_000))
  expect(await unseal(most.bytes, most.key)).toBe('é'.repeat(128_000))
  await expect(seal('é'.repeat(128_001))).rejects.toThrow('Tritone: a diagram is kept up to 256000 bytes of text')
})

test('store: a sealed diagram is put once, under the name of its bytes, and got back as it was', async () => {
  const shelf = new Map<string, Uint8Array<ArrayBuffer>>()
  let puts = 0
  const store = {
    get: async (name: string) => shelf.get(name),
    put: async (name: string, bytes: Uint8Array<ArrayBuffer>) => {
      puts++
      shelf.set(name, bytes)
    },
  }
  const ask = (name: string, init?: RequestInit) => handleStore(new Request(`https://d.example/s/${name}`, init), store)
  const { bytes, name, key } = await seal(map)
  // written once, and a request sent again does no harm
  expect((await ask(name, { method: 'PUT', body: bytes })).status).toBe(201)
  expect((await ask(name, { method: 'PUT', body: bytes })).status).toBe(200)
  expect(puts).toBe(1)
  // got back as it was, kept by a cache for a year, as bytes no browser reads as a page, and opened to no other origin
  const got = await ask(name)
  expect(got.status).toBe(200)
  expect(Object.fromEntries(got.headers)).toEqual({
    'content-type': 'application/octet-stream',
    'cache-control': 'public, max-age=31536000, immutable',
    'x-content-type-options': 'nosniff',
  })
  expect(await unseal(new Uint8Array(await got.arrayBuffer()), key)).toBe(map)
  // nobody puts other bytes under a name, nor bytes under a name that is not theirs, nor under what is no name
  const other = await seal(story)
  for (const [at, body] of [
    [name, other.bytes],
    [other.name, bytes],
    ['not-a-name', other.bytes],
    [`${other.name}x`, other.bytes],
  ] as const)
    expect((await ask(at, { method: 'PUT', body })).status).toBe(400)
  expect(puts).toBe(1)
  // past what one diagram may be, whether the request says how long it is or not
  const many = new Uint8Array(64_001)
  expect((await ask(await nameOf(many), { method: 'PUT', body: many })).status).toBe(413)
  const endless = new ReadableStream({ pull: (controller) => controller.enqueue(new Uint8Array(64_000)) })
  const streamed = await ask(other.name, { method: 'PUT', body: endless, duplex: 'half' } as RequestInit)
  expect([streamed.status, await streamed.text()]).toEqual([413, 'Tritone: a diagram is kept up to 64000 bytes'])
  // a name it has not got, and what is no name
  for (const at of [other.name, 'not-a-name', '']) expect((await ask(at)).status).toBe(404)
  // nothing lists, and nothing deletes
  const removed = await ask(name, { method: 'DELETE' })
  expect([removed.status, removed.headers.get('allow')]).toEqual([405, 'GET, PUT'])
  expect([...shelf.keys()]).toEqual([name])
})

test('svg endpoint: an address that names a kept diagram is the picture of what its store keeps, opened with its key', async () => {
  const shelf = new Map<string, Uint8Array<ArrayBuffer>>()
  const store = { get: async (name: string) => shelf.get(name) }
  const at = (source: string, kept: typeof store | undefined, query = '') =>
    handleSvg(new Request(`https://d.example/svg/${source}.svg${query}`), kept)
  const { bytes, name, key } = await seal(story)
  shelf.set(name, bytes)
  // the picture of the same story carried in its address, flat too, and from a page that escapes `@`
  for (const [source, query] of [
    [`@${name}.${key}`, ''],
    [`%40${name}.${key}`, ''],
    [`@${name}.${key}`, '?model=flat'],
  ]) {
    const [named, carried] = await Promise.all([
      at(source, store, query),
      handleSvg(new Request(`https://d.example/svg/${encode(story)}.svg${query}`)),
    ])
    expect([named.status, named.headers.get('cache-control'), await named.text()]).toEqual([
      200,
      'public, max-age=86400',
      await carried.text(),
    ])
  }
  // each mistake in its own words, kept by no cache: a name the store has not got, or no store to ask, a key that
  // does not open the bytes, and a store that does not answer
  const other = await seal(story)
  for (const [source, kept, status, words] of [
    [`@${other.name}.${other.key}`, store, 404, 'Tritone: no diagram is kept under this name'],
    [`@${name}.${key}`, undefined, 404, 'Tritone: no diagram is kept under this name'],
    [`@${name}.${other.key}`, store, 400, 'Tritone: the key in this link does not open its diagram'],
    [
      `@${name}.${key}`,
      { get: () => Promise.reject(new Error('down')) },
      503,
      'Tritone: the store of this server did not answer',
    ],
  ] as const) {
    const refused = await at(source, kept)
    expect([refused.status, refused.headers.get('cache-control')]).toEqual([status, 'no-store'])
    expect(await refused.text()).toContain(words)
  }
  // what a runtime hands its handler after the request is no store: a page in plain JavaScript may mount
  // `{ fetch: handleSvg }`, which TypeScript refuses, and Bun hands it the server
  const mounted = Bun.serve({ port: 0, fetch: handleSvg as never })
  try {
    const refused = await fetch(new URL(`/svg/@${name}.${key}.svg`, mounted.url))
    expect([refused.status, await refused.text()]).toEqual([
      404,
      expect.stringContaining('Tritone: no diagram is kept under this name') as never,
    ])
  } finally {
    mounted.stop(true)
  }
  // A stored graph gets the same error as a graph carried in the address.
  const graph = await seal('graph TD\n  a --> b')
  shelf.set(graph.name, graph.bytes)
  const [kept, carried] = await Promise.all([
    at(`@${graph.name}.${graph.key}`, store),
    handleSvg(new Request(`https://d.example/svg/${encode('graph TD\n  a --> b')}.svg`)),
  ])
  expect([kept.status, await kept.text()]).toEqual([400, await carried.text()])
})

test('svg endpoint: an address that asks for the model flat gets the picture `render` gives of the flat view', async () => {
  const at = async (query: string) =>
    (await handleSvg(new Request(`https://d.example/svg/${encode(story)}.svg${query}`))).text()
  const flat = await at('?model=flat')
  expect(flat).toContain('id="tritone-flat-dots"')
  expect(flat).toBe((await render(story, { model: 'flat' })).svg)
  // any other model is the floor, with no error, as it is for `render`: such an address is pasted in other pages
  const floor = await at('')
  expect(floor).toBe((await render(story)).svg)
  expect([await at('?model=planes'), await at('?model=')]).toEqual([floor, floor])
})

test('arrange: each diagram type writes what was moved in its own way, and a type with no way leaves the text', () => {
  expect(arrange(story, { id: 'a', at: { a: [2, 1], b: [0, -1] } })).toContain(
    'a(server)[A] at 2,1\nb(database)[B] at 0,-1',
  )
  expect(arrange('flowchart LR\n  a --> b', { id: 'a', at: { a: [1, 0, 0] }, model: 'city' })).toBe(
    'flowchart LR\n  a --> b\n  %% @a at 1,0,0 in city\n',
  )
  // a node of the flat map is moved to a cell, and every cell is written, 0,0 too
  expect(arrange('flowchart LR\n  a --> b', { id: 'a', at: { a: [0, 0], b: [2, 1] }, model: 'flat' })).toBe(
    'flowchart LR\n  a --> b\n  %% @a at 0,0,0 in flat\n  %% @b at 2,1,0 in flat\n',
  )
  expect(arrange('hello world', { id: 'x', at: { x: [1, 1] } })).toBe('hello world')
})

test('arrange: the move that puts the actors back gives the text back to the byte, after the drags it undoes', () => {
  const text = [
    'story Restore an order',
    'web(laptop)[Browser] at 1,0',
    'api(server)[Orders]',
    'step Send',
    '  web -> api: POST /orders',
  ].join('\n')
  // each drag gives every actor a cell, the one the layout placed too
  const moved = arrange(text, { id: 'web', at: { web: [2, 0], api: [0, 0] }, model: 'floor' })
  const again = arrange(moved, { id: 'api', at: { web: [2, 0], api: [0, 1] }, model: 'floor' })
  expect(again).toContain('web(laptop)[Browser] at 2,0\napi(server)[Orders] at 0,1')
  // what Put the actors back and `resetPositions` of a page send: no actor dragged, the cell the text gave the browser,
  // and none for the service, which the layout places again
  expect(arrange(again, { at: { web: [1, 0], api: [] }, model: 'floor' })).toBe(text)
})

test('render: a story asked for with every link is the picture with everyone on it and every route in the ink, in both views', async () => {
  const text = 'story x\na(server)[A]\nb(database)[B]\nc(queue)[C]\nstep One\n  a -> b: hi\nstep Two\n  b -> c: on'
  const [plain, whole, map] = await Promise.all(
    [{ step: 0 }, { step: 0, links: true }, { step: 0, links: true, model: 'flat' }].map(
      async (options) => (await render(text, options)).svg,
    ),
  )
  // as the story reaches it, the first step has two of the three: with every link, all of them and both routes
  expect(plain).not.toContain('links')
  expect(
    [plain, whole].map((svg) => [svg.match(/data-actor=/g)?.length, svg.match(/<path class="route"/g)?.length]),
  ).toEqual([
    [2, 1],
    [3, 2],
  ])
  // (the root of a map says it is one, `flat`, for the rules only a map has)
  expect(whole).toContain('class="tritone-story-scene links"')
  expect(map).toContain('class="tritone-story-scene flat links"')
  // on the map nobody waits dimmed
  expect((await render(text, { step: 0, model: 'flat' })).svg).toContain('<g opacity="0.2">')
  expect(map).not.toContain('<g opacity="0.2">')
})

test('the image endpoint draws a trail, on the floor and flat, and says its mistake on its line', async () => {
  const trail = 'trail x\nstart here\nmilestone a[A]\n- one thing\nmilestone b[B]'
  for (const model of ['', '?model=flat']) {
    const image = await handleSvg(new Request(`https://d.example/svg/${encode(trail)}.svg${model}`))
    expect([model, image.status, image.headers.get('content-type')]).toEqual([
      model,
      200,
      'image/svg+xml; charset=utf-8',
    ])
    const { svg, type } = await render(trail, { model: model ? 'flat' : undefined })
    expect(type).toBe('trail')
    expect(await image.text()).toBe(svg)
  }
  const bad = await handleSvg(new Request(`https://d.example/svg/${encode('trail x\nowner Ann')}.svg`))
  expect(bad.status).toBe(400)
  expect(await bad.text()).toContain('line 2')
  expect(await iconsOf(trail)).toEqual([])
})

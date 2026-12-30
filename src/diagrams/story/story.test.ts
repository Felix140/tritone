import { expect, spyOn, test } from 'bun:test'
import { stories as samples } from '../../../samples'
import { esc } from '../../shared/escape'
import { type FoundIcon, findIcons } from '../../shared/icons'
import { placeFlat } from './flat/layout'
import { flat } from './flat/render'
import { story } from './index'
import { kindOf } from './kinds'
import { bounds } from './kinds/shapes'
import { arrange, parseStory, TritoneError, WORDS } from './language/parser'
import * as layout from './layout'
import { CELL, misplaced, moveActor, placeActors, plates, route } from './layout'
import { lit, shot, TAIL, underway } from './render/camera'
import { clock } from './render/clock'
import * as labelling from './render/labels'
import { type Box, settle, width } from './render/labels'
import { floorAt, iso, UNIT } from './render/project'
import {
  along,
  crossed,
  drawStory,
  eased,
  groundStory,
  iconNames,
  isometric,
  pair,
  paths,
  renderStory,
  SHAPES,
  voiced,
} from './render/renderer'
import { entryCss } from './render/styles'
import { tools } from './render/tools'
import { type Floor, type Story, WHOLE } from './types'

const text = `%% a comment before the keyword
story "Read <through> a cache"
subtitle Two reads

app(service)[App]
cache(cache)
db[The "main" DB] at 2,0
you(laptop)[You]

step First read
  app -> cache: get & miss   %% trailing comment
  cache --> app
  app <-> db: SELECT
  say The database answers.
  idea Cache what you read twice.
  note db: slow
  set "Read time" = 24 ms

step Second read
  app ->> cache: get
  set Read time = 1 ms
`

test('parser: actors, steps and every statement', () => {
  const story = parseStory(text)
  expect(story.title).toBe('Read <through> a cache')
  expect(story.subtitle).toBe('Two reads')
  expect(story.actors).toEqual([
    { id: 'app', kind: 'service', label: 'App' },
    { id: 'cache', kind: 'cache', label: 'cache' },
    { id: 'db', kind: 'service', label: 'The "main" DB', at: [2, 0] },
    { id: 'you', kind: 'laptop', label: 'You' },
  ])
  expect(story.steps.map((step) => step.title)).toEqual(['First read', 'Second read'])
  expect(story.steps[0].messages).toEqual([
    { from: 'app', to: 'cache', kind: 'goes', label: 'get & miss' },
    { from: 'cache', to: 'app', kind: 'returns', label: undefined },
    { from: 'app', to: 'db', kind: 'both', label: 'SELECT' },
  ])
  expect(story.steps[0]).toMatchObject({
    say: ['The database answers.'],
    idea: 'Cache what you read twice.',
    notes: [{ actor: 'db', text: 'slow' }],
    set: [{ metric: 'Read time', value: '24 ms' }],
  })
  expect(story.steps[1].set).toEqual([{ metric: 'Read time', value: '1 ms' }])
})

test('parser: the whole arrow belongs to a return even with no space after the sender', () => {
  for (const arrow of ['-->', '-->>']) {
    const source = `story x
a[A]
b[B]
a${arrow}b`
    expect(parseStory(source).steps[0].messages).toEqual([{ from: 'a', to: 'b', kind: 'returns' }])
    const [step] = parseStory(`story x
a[A]
a-[A dash]
web-api[API]
b[B]
a${arrow}b
web-api${arrow}b
a- ${arrow} b
a- -> b
a->b
a<->b`).steps
    expect(step.messages.map((m) => [m.from, m.kind])).toEqual([
      ['a', 'returns'],
      ['web-api', 'returns'],
      ['a-', 'returns'],
      ['a-', 'goes'],
      ['a', 'goes'],
      ['a', 'both'],
    ])
  }
})

test('parser: messages that play together, the two ways out of a condition, and what springs up', () => {
  const [step] = parseStory(`story x
a(server)
b(server)
c(server)
step s
  pop a: 🚀
  a -> b: one
  and a -> c: two
  if b -> c: yes, go
  else b --> a: no
  pop c: 💰`).steps
  // `and` and `else` play with the message before them; `if` and `else` are a kind of their own, whatever the arrow
  expect(step.messages).toEqual([
    { from: 'a', to: 'b', kind: 'goes', label: 'one' },
    { from: 'a', to: 'c', kind: 'goes', label: 'two', with: true },
    { from: 'b', to: 'c', kind: 'yes', label: 'yes, go' },
    { from: 'b', to: 'a', kind: 'no', label: 'no', with: true },
  ])
  // what springs up knows how many messages were written before it
  expect(step.pops).toEqual([
    { actor: 'a', text: '🚀', after: 0 },
    { actor: 'c', text: '💰', after: 4 },
  ])
})

test('clock: an else joins the preceding message even when the if played in an earlier round', () => {
  const story = parseStory(`story x
a[A]
b[B]
c[C]
if a -> b: yes
b -> c: next
else a -> c: no`)
  expect(clock(story, {}).rounds).toEqual([[0, 1, 1]])
})

test('parser: mistakes name their line', () => {
  const line = (source: string) => {
    try {
      parseStory(source)
    } catch (error) {
      return error instanceof TritoneError ? `${error.line}: ${error.message}` : String(error)
    }
  }
  expect(line('flowchart TB')).toContain('1: Tritone: line 1: a story starts with')
  expect(line('')).toContain('a story starts with')
  expect(line('story x\na(server)\na -> b')).toContain('line 3: "b" is not declared')
  expect(line('story x\na(server)\na(server)')).toContain('line 3: "a" is declared twice')
  expect(line('story x\na(server)\na -> a')).toContain('two different actors')
  expect(line('story x\nwhatever this is')).toContain('line 2: cannot read')
  expect(line('story x\nnote nobody: hi')).toContain('"nobody" is not declared')
  expect(line('story x\na(server)[A] in red')).toContain('line 2: "red" is not a colour. Write one of: sky, amber')
  // the words that go before a message need one after them, and one before them where they play with it
  expect(line('story x\na(server)\nb(server)\nand a -> b')).toContain('line 4: "and" plays a message together')
  expect(line('story x\na(server)\nb(server)\nelse a -> b')).toContain('line 4: "else" is the other way out')
  expect(line('story x\na(server)\nif it rains')).toContain('line 3: "if" comes before a message')
  expect(line('story x\npop nobody: 💰')).toContain('"nobody" is not declared')
  expect(line('story x\na(server)\npop a')).toContain('line 3: write what springs up as: pop')
})

test('parser: a line that is not read says what it shows of its mistake, and how to write it', () => {
  const said = (line: string) => {
    try {
      parseStory(`story x\nweb(server)\napi(server)\n${line}`)
    } catch (error) {
      return (error as Error).message.replace('Tritone: line 4: ', '')
    }
  }
  // An arrow the language does not have, between two names: it is named, with the arrows there are. `->>` and `-->>`
  // are read, and said as `->` and `-->`
  const arrows = 'Write one of: ->, -->, <->'
  for (const [line, sign] of [
    ['web => api: GET /orders', '=>'],
    ['web=>api', '=>'],
    ['web ==> api', '==>'],
    ['web <- api: 200', '<-'],
    ['web <-- api', '<--'],
    ['web <--> api', '<-->'],
    ['web ~> api', '~>'],
    ['web → api', '→'],
    ['web -- api', '--'],
    ['web - api', '-'],
    ['web -x api', '-'],
    ['if web => api: paid', '=>'],
    ['and web => api', '=>'],
  ])
    expect([line, said(line)]).toEqual([line, `"${sign}" is not an arrow. ${arrows}`])
  expect(said('web ->> api: asks')).toBeUndefined()
  expect(said('web -->> api: answers')).toBeUndefined()
  // a dash with no space before it is part of an id: `web-api` is a name, and one with no kind
  expect(said('web-api')).toBe('"web-api" needs a kind or a label to be an actor, like web-api(server)[Label]')
  expect(said('web')).toContain('"web" needs a kind or a label')
  expect(said('db in coral')).toContain('"db" needs a kind or a label')
  // an arrow of the language, and a message that is not one: an end missing, a label with no colon before it
  const message = 'Write a message as: <actor> -> <actor>: <label>'
  for (const line of [
    'web -> api GET /orders',
    'web ->',
    '-> api: hi',
    'web -> : hi',
    'web.app -> api: hi',
    'web -> api:',
  ])
    expect([line, said(line)]).toEqual([line, `cannot read "${line}". ${message}`])
  // a word of the language with a capital, said as it is written
  expect(said('Step Checkout')).toBe('"Step" is written in lower case: step Checkout')
  expect(said('NOTE web: hi -> there')).toBe('"NOTE" is written in lower case: note web: hi -> there')
  expect(said('If web -> api: paid')).toBe('"If" is written in lower case: if web -> api: paid')
  // the words that go before a message, with none after them
  expect(said('else')).toBe('"else" comes before a message: else <actor> -> <actor>: <label>')
  expect(said('story again')).toBe('a story is named once, on its first line')
  // an actor whose brackets or clauses are written another way
  const actor = 'Write an actor as: <id>(<kind>)[Label] icon <name> in <colour> at <col>,<row>'
  for (const line of [
    'db(database)[Orders DB',
    'my db(database)',
    'db(database) in sky icon postgres',
    'db[Orders] at 2',
  ])
    expect([line, said(line)]).toEqual([line, `cannot read "${line}". ${actor}`])
  // and a line that shows nothing of what it was meant to be is told what a line may be
  expect(said('whatever this is')).toBe(
    'cannot read "whatever this is". A line is an actor, like api(server)[API], a message, like web -> api: label, or a statement, like say <text>',
  )
})

test('parser: a long line is read at once, a \\r in it too, and a text with Windows line ends reads as with \\n alone', () => {
  // Each took seconds: a `.` stops at a \r, a \u2028 or a \u2029, and the regex then tried every way to share the
  // spaces before it. Each line is read, or is a mistake said on its line
  const spaces = ' '.repeat(100_000)
  for (const line of [
    `!${spaces}x\ry`,
    `set a${spaces}x`,
    `%%${' %%'.repeat(30_000)}\r`,
    `a -> b:${spaces}x\ry`,
    `note a:${spaces}x\u2028y`,
    `pop a:${spaces}x\u2029y`,
    `legend${spaces}x\ry`,
    `legend ->${spaces}x\ry`,
    // and a line that is not read, where an arrow is looked for among dashes and names
    `a${'-'.repeat(100_000)}!`,
    `${'a-'.repeat(50_000)}!`,
    `a${spaces}${'='.repeat(100_000)}!`,
  ]) {
    const started = performance.now()
    try {
      parseStory(`story x\na(server)\nb(server)\n${line}`)
    } catch (error) {
      expect(error).toBeInstanceOf(TritoneError)
    }
    expect(performance.now() - started).toBeLessThan(500)
  }
  // comments included, which a \r before the end of the line kept in it
  const windows =
    'story x %% a title\r\na(server)[A] %% an actor\r\nb(server)\r\nstep s\r\n  a -> b: hi %% a message\r\n'
  expect(parseStory(windows)).toEqual(parseStory(windows.replaceAll('\r', '')))
  expect(arrange(windows, { a: [1, 2] })).toBe(windows.replace('[A] %%', '[A] at 1,2 %%'))
  // and an actor is placed at once, whatever its label holds: `\s+at` was looked for from every space of it
  const long = `story x\na(server)[x${spaces}y]`
  const started = performance.now()
  expect(arrange(arrange(long, { a: [1, 2] }), { a: [3, 4] })).toBe(`${long} at 3,4`)
  expect(performance.now() - started).toBeLessThan(500)
  // a metric is named by what comes before its first =, less the spaces around it
  expect(parseStory('story x\nset Read  time  =  1 ms = fast').steps[0].set).toEqual([
    { metric: 'Read  time', value: '1 ms = fast' },
  ])
})

test('parser: no actor and no zone is named with a word of the language, and the mistake is on its line', async () => {
  const line = (source: string) => {
    try {
      parseStory(source)
    } catch (error) {
      return error instanceof TritoneError ? error.message : String(error)
    }
  }
  // the words are the statements and the three before a message, as the page of the language lists them
  const page = await Bun.file(`${import.meta.dir}/../../../docs/language.md`).text()
  const listed = /^An id is no word of the language.*\n(?:.+\n)*/m.exec(page)![0].matchAll(/`(\w+)`/g)
  expect([...listed].map((found) => found[1]).sort()).toEqual([...WORDS].sort())
  expect(WORDS).toHaveLength(15)
  // Before, `idea -> deal` was an idea and `step -> deal` a step, `note -> deal` a mistake of its own, and `if`, `zone`
  // or `story` an actor. Now the mistake is on the line that declares the id, and the id it offers is the story meant
  const told = (id: string) => `story x\n${id}(lightbulb)[Idea]\ndeal(handshake)\nstep one\n  ${id} -> deal: a pitch`
  for (const word of WORDS) {
    expect(line(told(word))).toBe(
      `Tritone: line 2: "${word}" is a word of the language and cannot name an actor. Give the actor another id, like ${word}1`,
    )
    expect(parseStory(told(`${word}1`)).steps[0].messages).toEqual([
      { from: `${word}1`, to: 'deal', kind: 'goes', label: 'a pitch' },
    ])
    expect(line(`story x\na(server)\nzone ${word}[Z]\n  b(server)\nend`)).toBe(
      `Tritone: line 3: "${word}" is a word of the language and cannot name a zone. Give the zone another id, like ${word}1`,
    )
    // and where only that line was given another id, the message is from no actor, and no statement's text. Only
    // `legend -->` is one, which names an arrow
    expect(line(told(`${word}1`).replace(`  ${word}1 ->`, `  ${word} -->`))).toBe(
      word === 'legend'
        ? 'Tritone: line 5: the legend is said before the first step: it holds for the whole story'
        : `Tritone: line 5: "${word}" is a word of the language, not an actor: a message starts with the id of the actor it comes from`,
    )
  }
  // an id that only starts like a word, or is one in capitals, is an id
  const ids = parseStory(
    'story x\nsteps(server)\nstep-1(server)\nIdea(server)\nstep one\n  Idea -> steps\n  step-1 --> Idea',
  )
  expect(ids.steps.map((step) => step.messages.map((m) => `${m.from} ${m.to}`))).toEqual([
    ['Idea steps', 'step-1 Idea'],
  ])
})

test('parser: an actor takes a colour with `in`, which a place written after it leaves alone', () => {
  const source = 'story x\nfin(team)[Finance] in mint\ncfo(user)[The CFO in person] in mint at 2,0\nboss[Boss]'
  expect(parseStory(source).actors).toEqual([
    { id: 'fin', kind: 'team', label: 'Finance', tone: 'mint' },
    { id: 'cfo', kind: 'user', label: 'The CFO in person', tone: 'mint', at: [2, 0] },
    { id: 'boss', kind: 'service', label: 'Boss' },
  ])
  expect(arrange(source, { fin: [1, 1], cfo: [3, 0] })).toContain(
    'fin(team)[Finance] in mint at 1,1\ncfo(user)[The CFO in person] in mint at 3,0',
  )
  // the shape is in that colour, and one that names none keeps the colour of its kind
  const body = drawStory(parseStory(source)).body
  expect(body).toContain('<g class="token k-mint" data-actor="fin">')
  expect(body).toContain('<g class="token k-sky" data-actor="boss">')
})

test('parser: statements before any step open an untitled one', () => {
  const story = parseStory('story x\na(server)\nb(db)\na -> b')
  expect(story.steps).toHaveLength(1)
  expect(story.steps[0].title).toBe('')
})

test('parser: a step that starts with its own number is titled without it', () => {
  const titles = (steps: string) => parseStory(`story x\n${steps}`).steps.map((step) => step.title)
  // whoever shows a step numbers it: the player, the caption of an image
  expect(titles('step 1. Ask\nstep 2) Save\nstep Step 3: Answer\nstep 4 - Wait\nstep "5: Done"')).toEqual([
    'Ask',
    'Save',
    'Answer',
    'Wait',
    'Done',
  ])
  // a number that is part of the title stays, and so does the number of another step
  const kept = ['1.5x faster', '2-phase commit', '3 replicas answer', '7. Later', '5.']
  expect(titles(kept.map((title) => `step ${title}`).join('\n'))).toEqual(kept)
})

// one map and two flows over it, the example of the language page
const SHOP = `story A shop
subtitle One map, and what goes through it.

customer(user)[Customer]
zone shop[Shop]
  web(laptop)[Web shop]
  orders(service)[Orders]
  db(database)[Orders DB]
end
bank(bank)[Bank]

flow An order is placed
subtitle From the basket to the receipt.

step She pays
  customer -> web: pay
  web -> orders: place the order
step The bank answers
  orders -> bank: charge the card
  bank --> orders: paid
  orders -> db: save the order

flow "An order is refunded"
subtitle The same parts, the other way.

step He asks for his money
  customer -> web: refund
  web -> orders: cancel the order
step The money goes back
  orders -> bank: give it back
  orders -> db: mark it refunded
`

test('parser: a flow is the steps after it, with a title and the subtitle right after it, beside one list of steps', () => {
  const told = parseStory(SHOP)
  expect(told.subtitle).toBe('One map, and what goes through it.')
  expect(told.flows).toEqual([
    { title: 'An order is placed', subtitle: 'From the basket to the receipt.', first: 0 },
    { title: 'An order is refunded', subtitle: 'The same parts, the other way.', first: 2 },
  ])
  expect(told.steps.map((step) => step.title)).toEqual([
    'She pays',
    'The bank answers',
    'He asks for his money',
    'The money goes back',
  ])
  // the actors and the zones are the story's, wherever they are declared, and a flow needs no subtitle
  const late = parseStory(
    'story x\na(server)\nflow One\nstep A\n  note a: hi\nb(server)\nflow Two\nstep B\n  a -> b: hi',
  )
  expect(late.actors.map((actor) => actor.id)).toEqual(['a', 'b'])
  expect(late.flows).toEqual([
    { title: 'One', first: 0 },
    { title: 'Two', first: 1 },
  ])
  // statements before the first step of a flow open an untitled one in it, as at the start of a story
  expect(parseStory('story x\na(server)\nflow One\n  note a: hi').steps).toHaveLength(1)
  // a story with no flow has none, and its subtitle is the last one written, wherever it is, as it always was
  expect(parseStory(text).flows).toBeUndefined()
  expect(parseStory('story x\na(server)\nstep One\n  note a: hi\nsubtitle Late').subtitle).toBe('Late')
  // A writer numbers the steps of each flow from 1, or through the story: both are read, and a number of another
  // place stays, as a number that is part of the title does
  const titles = (steps: string) => parseStory(`story x\n${steps}`).steps.map((step) => step.title)
  expect(
    titles('flow A\nstep 1. Ask\nstep 2. Save\nflow B\nstep 1. Refund\nstep 2. Pay\nflow C\nstep 5. Done'),
  ).toEqual(['Ask', 'Save', 'Refund', 'Pay', 'Done'])
  expect(titles('flow A\nstep 1. Ask\nstep 2. Save\nflow B\nstep 2. Refund\nstep 4) Pay')).toEqual([
    'Ask',
    'Save',
    '2. Refund',
    'Pay',
  ])
})

test('parser: a story has flows or has none, a flow has steps, and each mistake is said on its line', () => {
  const line = (source: string) => {
    try {
      parseStory(source)
    } catch (error) {
      return error instanceof TritoneError ? error.message : String(error)
    }
  }
  // a step before the first flow, written as a step or opened by a statement that belongs to one
  expect(line('story x\na(server)\nstep One\n  note a: hi\nflow F\nstep Two\n  note a: hi')).toBe(
    'Tritone: line 3: this story has flows, and this step is in none: write a flow before it',
  )
  expect(line('story x\na(server)\nb(server)\n\na -> b\nflow F\nstep Two\n  note a: hi')).toBe(
    'Tritone: line 5: this story has flows, and this step is in none: write a flow before it',
  )
  // a flow with no step, followed by another or at the end of the text
  expect(line('story x\na(server)\nflow F\nflow G\nstep One\n  note a: hi')).toBe(
    'Tritone: line 3: the flow "F" has no step: write its steps after it',
  )
  expect(line('story x\na(server)\nflow F\nstep One\n  note a: hi\n\nflow G\n%% later')).toBe(
    'Tritone: line 7: the flow "G" has no step: write its steps after it',
  )
  expect(line('story x\na(server)\nflow\nstep One')).toBe('Tritone: line 3: a flow needs a title: flow <title>')
  expect(line('story x\na(server)\nflow ""\nstep One')).toBe('Tritone: line 3: a flow needs a title: flow <title>')
  expect(line('story x\nzone z[Z]\n  a(server)\n  flow F\nend')).toBe(
    'Tritone: line 4: close the zone "z" before the flow: a flow is not in a zone',
  )
  // the subtitle of a flow is said before its steps, as that of the story is
  expect(line('story x\na(server)\nflow F\nstep One\n  note a: hi\nsubtitle Late')).toBe(
    'Tritone: line 6: a subtitle says what the story or a flow is: write it right after the story or the flow',
  )
  // and `flow` names no actor and no zone, which the test of the words holds for every word
  expect(line('story x\nflow(server)')).toContain('line 2: "flow" is a word of the language and cannot name an actor')
})

// a story of requests that names its arrows so, with words for the two ways out of a condition, one of them markup
const NAMED = `story Loading a page through a CDN
subtitle The first visitor pays for the trip to the origin.
legend -> request
legend --> response
legend <-> handshake
legend if a hit
legend else a <b>miss</b> & "more"

you(user)[You]
edge(cloud)[CDN edge]
origin(server)[Origin]

step Connect
  you <-> edge: TLS handshake

step Ask
  you -> edge: GET /index.html
  if edge --> you: 200
  else edge ->> origin: GET /index.html
`

test('parser: the legend gives each arrow the words of the story, and a story with no legend line has none', () => {
  expect(parseStory(NAMED).legend).toEqual({
    goes: 'request',
    returns: 'response',
    both: 'handshake',
    yes: 'a hit',
    no: 'a <b>miss</b> & "more"',
  })
  // the words are kept as written, markup too: the player writes them as text, through esc, and cuts them at 24
  // characters. `->>` and `-->>` are `->` and `-->` here too, as in a message
  expect(parseStory('story x\nlegend ->> sent\nlegend -->>back').legend).toEqual({ goes: 'sent', returns: 'back' })
  expect(parseStory('story x\nlegend->sent').legend).toEqual({ goes: 'sent' })
  expect(parseStory('story x\na(server)\nb(server)\na -> b')).not.toHaveProperty('legend')
  // an id that only starts with the word is an id like any other
  expect(parseStory('story x\nlegend-api(server)\nlegends(db)\nlegend-api -> legends: hi').steps[0].messages).toEqual([
    { from: 'legend-api', to: 'legends', kind: 'goes', label: 'hi' },
  ])
})

test('parser: a legend line changes no drawing, on the floor and flat, and arrange leaves it as it is', () => {
  const bare = NAMED.replace(/^legend.*\n/gm, '')
  expect(bare).not.toContain('legend')
  for (const view of [
    { loop: true, paper: true },
    { step: 1, motion: false },
    { step: 1, endless: true, labels: 1.5 },
  ]) {
    for (const seen of [isometric, flat(tools)]) {
      const drawn = (text: string) => renderStory(parseStory(text), view, seen.draw(parseStory(text), view))
      expect(drawn(NAMED)).toBe(drawn(bare))
    }
  }
  // the player tells every actor with no place of its own as `[]`: nothing moved, and the text comes back to the
  // byte. A move writes the place of that actor, and nothing else
  expect(arrange(NAMED, { you: [], edge: [], origin: [] })).toBe(NAMED)
  expect(arrange(NAMED, { edge: [3, 1] })).toBe(NAMED.replace('edge(cloud)[CDN edge]', 'edge(cloud)[CDN edge] at 3,1'))
})

test('parser: a legend line is said once for each arrow, before the first step and outside the zones', () => {
  const line = (source: string) => {
    try {
      parseStory(source)
    } catch (error) {
      return (error as Error).message
    }
  }
  // the three mistakes of the statement, each named on its line
  expect(line('story x\nlegend -> request\nlegend => response')).toBe(
    'Tritone: line 3: write an entry of the legend as: legend <id>[Label] in <colour>, or legend -> <words>',
  )
  expect(line('story x\nlegend -> request\nlegend --> response\nlegend ->> a call')).toBe(
    'Tritone: line 4: the legend names "->" twice',
  )
  expect(line('story x\na(server)\nb(server)\nstep s\n  a -> b\nlegend -> request')).toBe(
    'Tritone: line 6: the legend is said before the first step: it holds for the whole story',
  )
  // a message before any step opens a step, untitled: what comes after it is after the first step
  expect(line('story x\na(server)\nb(server)\na -> b\nlegend -> request')).toContain(
    'line 5: the legend is said before',
  )
  // words after an arrow, `if` or `else`, and after anything else an entry: an id, its label and its colour
  for (const wrong of [
    'legend',
    'legend ->',
    'legend if',
    'legend else',
    'legend if[Approved]',
    'legend => sent',
    'legend (server)',
    'legend brief[A brief] icon book',
    'legend brief in',
    'legend brief [A brief]',
  ])
    expect([wrong, line(`story x\n${wrong}`)]).toEqual([
      wrong,
      'Tritone: line 2: write an entry of the legend as: legend <id>[Label] in <colour>, or legend -> <words>',
    ])
  expect(line('story x\nlegend if yes\nlegend if approved')).toBe('Tritone: line 3: the legend names "if" twice')
  // the legend is the whole story's: not a zone's
  expect(line('story x\nzone aws\n  legend -> request\n  a(server)\nend')).toBe(
    'Tritone: line 3: close the zone "aws" before the legend: it holds for the whole story',
  )
  // and nothing is called legend, even with no kind
  expect(line('story x\nlegend[Key]')).toBe(
    'Tritone: line 2: "legend" is a word of the language and cannot name an actor. Give the actor another id, like legend1',
  )
})

// The sample of the issue that asked for entries of a story's own: three of them, one with no colour, and words for an
// arrow. A brief, work to approve and numbers each travel in steps of their own, and a post goes as a hand-off
const SOCIAL = `story A social post, from an idea to its numbers
legend brief[A brief] in lilac
legend work[Work to approve] in amber
legend data[Numbers]
legend -> a hand-off

pillars(book)[Content pillars]
writer(user)[Copywriter] at 0,-2
designer(user)[Designer] at 2,0
review(check)[Approval] at 2,-2
planner(clock)[Scheduler] at 2,-3
feed(phone)[The feed] at 3,-3
numbers(chart)[Analytics] at 3,-4

step One brief, two crafts
  pillars -> writer as brief: one theme
  and pillars -> designer as brief: one theme

step Both meet at approval
  writer -> review as work: caption
  and designer -> review as work: visual

step Approved, or back
  if review -> planner: approved
  else review -> writer: changes

step Out at the right hour
  planner -> feed: posted

step The numbers come back
  feed -> numbers as data: reach, saves
  numbers -> pillars as data: what worked
`

test("parser: the legend has entries of the story's own, in the order declared, which a message carries with as", () => {
  const story = parseStory(SOCIAL)
  // one with no colour takes the first that no entry has, of sky, amber, lilac and sand
  expect(story.entries).toEqual([
    { id: 'brief', label: 'A brief', tone: 'lilac' },
    { id: 'work', label: 'Work to approve', tone: 'amber' },
    { id: 'data', label: 'Numbers', tone: 'sky' },
  ])
  expect(story.legend).toEqual({ goes: 'a hand-off' })
  // the arrow keeps its job, which way the message goes, and `as` says what it carries
  expect(story.steps[0].messages).toEqual([
    { from: 'pillars', to: 'writer', kind: 'goes', label: 'one theme', carries: 'brief' },
    { from: 'pillars', to: 'designer', kind: 'goes', label: 'one theme', with: true, carries: 'brief' },
  ])
  expect(story.steps[3].messages).toEqual([{ from: 'planner', to: 'feed', kind: 'goes', label: 'posted' }])
  // a colour written with `in` is the entry's own, on whichever line it is said; with no label, the label is the id,
  // and an id that only starts like `if` is an id
  expect(parseStory('story x\nlegend a\nlegend b in sky\nlegend iffy[If, then] in sand\nlegend c').entries).toEqual([
    { id: 'a', label: 'a', tone: 'amber' },
    { id: 'b', label: 'b', tone: 'sky' },
    { id: 'iffy', label: 'If, then', tone: 'sand' },
    { id: 'c', label: 'c', tone: 'lilac' },
  ])
  // every arrow carries one, a message to a zone too, and one with no label; a story with no entry has none
  const zoned = parseStory(`story x
legend release[A release]
ci(service)[CI]
web(server)[Web]
zone prod[Production]
  db(database)[DB]
end
step s
  ci -> prod as release: deploy v2
  and ci <-> web as release
  db -->> ci as release: live`)
  expect(zoned.steps[0].messages.map(({ to, kind, label, carries }) => [to, kind, label, carries])).toEqual([
    ['prod', 'goes', 'deploy v2', 'release'],
    ['web', 'both', undefined, 'release'],
    ['ci', 'returns', 'live', 'release'],
  ])
  expect(parseStory(NAMED)).not.toHaveProperty('entries')
  expect(parseStory(NAMED).steps[1].messages[0]).not.toHaveProperty('carries')
})

test('parser: an entry of the legend, and what a message carries, each say their mistakes on their line', () => {
  const said = (...lines: string[]) => {
    try {
      parseStory(['story x', 'a(server)', 'b(server)', 'c(server)', ...lines].join('\n'))
    } catch (error) {
      return (error as Error).message
    }
  }
  expect(said('legend brief[A brief] in lilac icon book')).toBe(
    'Tritone: line 5: write an entry of the legend as: legend <id>[Label] in <colour>, or legend -> <words>',
  )
  expect(said('legend brief[A brief]', 'legend brief[Again]')).toBe('Tritone: line 6: "brief" is in the legend twice')
  // the legend has four colours and each entry has its own
  expect(said('legend brief[A brief] in coral')).toBe(
    'Tritone: line 5: "coral" is not a legend colour. Write one of: sky, amber, lilac, sand',
  )
  expect(said('legend brief in mint')).toBe(
    'Tritone: line 5: "mint" is not a legend colour. Write one of: sky, amber, lilac, sand',
  )
  expect(said('legend brief in red')).toBe(
    'Tritone: line 5: "red" is not a legend colour. Write one of: sky, amber, lilac, sand',
  )
  expect(said('legend work[Work] in amber', 'legend brief[A brief] in amber')).toBe(
    'Tritone: line 6: "amber" is the colour of "work" already',
  )
  expect(said('legend a', 'legend b', 'legend c', 'legend d', 'legend e')).toBe(
    'Tritone: line 9: the legend has room for four names of its own',
  )
  // the legend is the whole story's: before the first step, and outside the zones
  expect(said('step s', '  a -> b', 'legend brief')).toBe(
    'Tritone: line 7: the legend is said before the first step: it holds for the whole story',
  )
  expect(said('zone z', '  legend brief', '  d(server)', 'end')).toBe(
    'Tritone: line 6: close the zone "z" before the legend: it holds for the whole story',
  )
  // a message carries an entry declared before it, and a way out of a condition carries none
  expect(said('legend brief', 'step s', '  a -> b as breif: one theme')).toBe(
    'Tritone: line 7: "breif" is not in the legend. Declare it first, like: legend breif[Label]',
  )
  expect(said('a -> b as brief', 'legend brief')).toBe(
    'Tritone: line 5: "brief" is not in the legend. Declare it first, like: legend brief[Label]',
  )
  expect(said('legend brief', 'step s', '  if a -> b as brief: approved')).toBe(
    'Tritone: line 7: a way out of a condition has its own look: write it without "as"',
  )
  expect(said('legend brief', 'step s', '  if a -> b: approved', '  else a -> c as brief: changes')).toBe(
    'Tritone: line 8: a way out of a condition has its own look: write it without "as"',
  )
  // who sends it and who gets it are said first
  expect(said('legend brief', 'a -> nobody as brief')).toBe(
    'Tritone: line 6: "nobody" is not declared. Declare it first, like nobody(server)[Label]',
  )
})

test('renderer: what runs along a route is the shape of its entry, in its colour, at the same seconds as a dot', () => {
  // Without an entry each of these messages runs a dot. Only the sign and the colour of the message change.
  const bare = SOCIAL.replace(/^legend \w.*\n/gm, '').replaceAll(/ as \w+/g, '')
  expect(bare).not.toMatch(/ as |legend \w/)
  const dot = (svg: string) =>
    svg
      .replace(entryCss, '')
      .replaceAll(/class="(pill message|route now) (?:goes )?k-\w+"/g, 'class="$1 goes"')
      .replaceAll(/class="pkt goes k-\w+"/g, 'class="pkt goes"')
      .replaceAll(
        /<path class="pkt k-\w+ \w+" d="[^"]+">(<animateMotion [^>]+\/>)<\/path>/g,
        '<circle class="pkt goes" r="5.5">$1</circle>',
      )
  for (const view of [
    { loop: true, paper: true },
    { step: 0 },
    { step: 4, motion: false },
    { step: 4, filmed: true },
    { step: 1, endless: true, labels: 1.5 },
  ]) {
    for (const seen of [isometric, flat(tools)]) {
      const drawn = (text: string) => renderStory(parseStory(text), view, seen.draw(parseStory(text), view))
      const told = drawn(SOCIAL)
      expect(told).not.toBe(drawn(bare))
      expect(dot(told)).toBe(dot(drawn(bare)))
    }
  }
  // each entry its shape, in the order declared, and its colour; a dot and a diamond for the rest
  const packets = drawStory(parseStory(SOCIAL), { loop: true }).body.match(/<(path|circle) class="pkt [^>]+>/g)
  expect([...new Set(packets)]).toEqual([
    '<path class="pkt k-lilac square" d="M-5.5-5.5h11v11h-11z">',
    '<path class="pkt k-amber triangle" d="M0-8 7 4.5-7 4.5z">',
    '<path class="pkt yes k-mint" d="M0-7 7 0 0 7-7 0z">',
    '<path class="pkt no k-mint" d="M0-7 7 0 0 7-7 0z">',
    '<circle class="pkt goes k-coral" r="5.5">',
    '<path class="pkt k-sky hexagon" d="M-7 0-3.5-6.1h7L7 0 3.5 6.1h-7z">',
  ])
  expect(SHAPES.map(([shape]) => shape)).toEqual(['square', 'triangle', 'hexagon', 'cross'])
  // and the rule of the colour comes with a message that carries one: entries no message carries are no change
  expect(renderStory(parseStory(SOCIAL))).toContain(entryCss)
  const unused = SOCIAL.replaceAll(/ as \w+/g, '')
  expect(renderStory(parseStory(unused), { loop: true })).toBe(renderStory(parseStory(bare), { loop: true }))
})

test('renderer: an id of the legend is never a class, and its label is never drawn: the picture has no legend', () => {
  // ids that are classes of the drawing and of the player, a label that tries to be markup, and the fourth shape
  const named = (ids: string[]) => `story x
${ids.map((id, i) => `legend ${id}[<b>${i}</b> & "more"]`).join('\n')}
a(server)
b(server)
step s
${ids.map((id) => `  a -> b as ${id}: x`).join('\n')}
  b --> a: back`
  for (const ids of [
    ['now', 'no', 'route', 'rest'],
    ['request', 'pkt', 'in', 'yes'],
  ]) {
    for (const seen of [isometric, flat(tools)]) {
      const svg = (text: string) =>
        renderStory(parseStory(text), { loop: true }, seen.draw(parseStory(text), { loop: true }))
      // the drawing is the same whatever the entries are called, and says nothing of their labels
      expect(svg(named(ids))).toBe(svg(named(['e1', 'e2', 'e3', 'e4'])))
      expect(svg(named(ids))).not.toMatch(/<b>|&#60;b|more/)
      expect(svg(named(ids)).match(/class="pkt [^"]+"/g)).toEqual([
        'class="pkt k-sky square"',
        'class="pkt k-amber triangle"',
        'class="pkt k-lilac hexagon"',
        'class="pkt k-sand cross"',
        'class="pkt returns k-sky"',
      ])
    }
  }
})

test('parser: arrange leaves the legend and what a message carries as they are', () => {
  const told = parseStory(SOCIAL)
  expect(arrange(SOCIAL, Object.fromEntries(told.actors.map((actor) => [actor.id, actor.at ?? []])))).toBe(SOCIAL)
  expect(arrange(SOCIAL, { feed: [4, -3] })).toBe(
    SOCIAL.replace('feed(phone)[The feed] at 3,-3', 'feed(phone)[The feed] at 4,-3'),
  )
})

test('layout: a staircase that reads left to right, and `at` wins', () => {
  const placed = placeActors(parseStory('story x\na(server)\nb(server)\nc(server)\nd[D] at 5,5'))
  expect([...placed.values()]).toEqual([
    [0, 0],
    [0, -CELL],
    [CELL, -CELL],
    [5 * CELL, 5 * CELL],
  ])
  const screenX = [...placed.values()].slice(0, 3).map(([u, v]) => u - v)
  expect(screenX).toEqual([...screenX].sort((a, b) => a - b))
})

test('parser: two written places on the same cell name both actors on the second line, even without a message', () => {
  const text = 'story Shop\nweb(browser) at 0,-1\n\napi(service) at -0, -01'
  expect(() => parseStory(text)).toThrow(TritoneError)
  expect(() => parseStory(text)).toThrow('line 4: "api" stands on the cell of "web". Give it a cell of its own with at')
})

test('layout: each staircase skips taken cells, even those written later or added by a drag', () => {
  const text = 'story Shop\nweb(browser)[Web]\napi(service)[API]\nstep Order\nweb -> api: POST /orders'
  const moved = arrange(text, Object.fromEntries(moveActor(parseStory(text), 'api', [2, 0])!))
  const shop = parseStory(`${moved.replace('step Order', 'db(database)[Orders]\nstep Order')}\nweb -> db: INSERT`)
  expect([...placeActors(shop).values()]).toEqual([
    [0, 0],
    [2 * CELL, 0],
    [0, -CELL],
  ])
  expect(drawStory(shop).ways).toHaveLength(2)

  const actors = Array.from({ length: 8 }, (_, i) => `a${i}[A]`).join('\n')
  const mixed = parseStory(`story x\n${actors}\nb[B] at 0,0\nc[C] at 0,-1\nd[D] at 2,2`)
  const places = placeActors(mixed)
  expect(places.get('a0')).toEqual([CELL, -CELL])
  expect(places.get('a4')).toEqual([2 * CELL, CELL])
  expect(new Set(Array.from(places.values(), String)).size).toBe(11)
})

test('layout: neighbours get a straight route, others an L that avoids a third actor', () => {
  const placed = placeActors(parseStory('story x\na(server)\nb(server)\nc(server)\nd(server)'))
  expect(route(placed, 'a', 'b')).toHaveLength(2)
  const bend = route(placed, 'b', 'd') // b is at (0,-1), d at (1,-2): the corner (1,-1) is c
  expect(bend).toHaveLength(3)
  expect(bend[1]).toEqual([0, -2 * CELL])
  // both ends stop short of the actors
  expect(route(placed, 'a', 'b')[0][1]).toBeLessThan(0)
})

test('layout: more actors than one staircase holds stand on several, one below the other', () => {
  const cells = (count: number) =>
    [
      ...placeActors(
        parseStory(`story x\n${Array.from({ length: count }, (_, i) => `a${i}(server)`).join('\n')}`),
      ).values(),
    ].map(([u, v]) => [Math.round(u / CELL), Math.round(v / CELL)])
  // six are one staircase, as they always were
  expect(cells(6)).toEqual([
    [0, 0],
    [0, -1],
    [1, -1],
    [1, -2],
    [2, -2],
    [2, -3],
  ])
  // seven are four and three: the second staircase starts under the first, two cells nearer the eye
  const seven = cells(7)
  expect(seven.slice(4)).toEqual([
    [2, 2],
    [2, 1],
    [3, 1],
  ])
  expect(seven[4][0] - seven[4][1]).toBe(seven[0][0] - seven[0][1])
  // and thirteen are three staircases of five, five and three
  expect(cells(13).map(([u, v]) => (u + v + 1) >> 2)).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2])
})

test('layout: a route steps around an actor that stands in its way', () => {
  const placed = placeActors(parseStory('story x\na(server) at 0,0\nm(server) at 1,0\nb(server) at 2,0'))
  // a and b share an axis, and m is between them: a line under m would read as a line to m
  const around = route(placed, 'a', 'b')
  expect(around).toHaveLength(4)
  expect(around[1][1]).toBe(around[2][1])
  expect(around[1][1]).not.toBe(0)
  // with nobody in the way it is the straight line
  expect(route(placed, 'a', 'm')).toHaveLength(2)
})

test('layout: a route never passes over a third actor, wherever the actors stand', () => {
  // how near the route between two actors comes to the middle of each of the others, at its nearest
  const nearest = (cells: number[][]) => {
    const placed = new Map(
      cells.map(([col, row], i): [string, [number, number]] => [`a${i}`, [col * CELL, row * CELL]]),
    )
    const gaps: number[] = []
    for (const from of placed.keys()) {
      for (const to of placed.keys()) {
        if (from >= to) continue
        const way = route(placed, from, to)
        for (const [id, [u, v]] of placed) {
          if (id === from || id === to) continue
          gaps.push(
            Math.min(
              ...way.slice(1).map((q, i) => {
                const [p, du, dv] = [way[i], q[0] - way[i][0], q[1] - way[i][1]]
                const t = Math.max(0, Math.min(1, ((u - p[0]) * du + (v - p[1]) * dv) / (du * du + dv * dv || 1)))
                return Math.hypot(u - p[0] - t * du, v - p[1] - t * dv)
              }),
            ),
          )
        }
      }
    }
    return Math.min(...gaps)
  }
  // a row, where the middle one is in the way of the two ends: the route goes around it a whole cell away
  expect(nearest([[0, 0], [1, 0], [2, 0]])).toBeCloseTo(CELL) // biome-ignore format: cells
  // a full square of nine: every route between two of its sides goes around the outside
  const square = Array.from({ length: 9 }, (_, i) => [i % 3, Math.floor(i / 3)])
  expect(nearest(square.filter((_, i) => i !== 4))).toBeCloseTo(CELL)
  // The one in the middle has a neighbour on every side, and no line of the grid leads out: its routes leave
  // halfway between two neighbours, as far from each as a route can be, which is clear of both shapes.
  expect(nearest(square)).toBeCloseTo(CELL / 2)
  // and actors anywhere: 40 floors of 8, each from the one before it, with no randomness in the test
  let seed = 7
  const next = (below: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % below
  }
  for (let floor = 0; floor < 40; floor++) {
    const cells = new Map<string, number[]>()
    while (cells.size < 8) {
      const cell = [next(4), next(4)]
      cells.set(String(cell), cell)
    }
    expect([floor, nearest([...cells.values()]) >= CELL / 2 - 1e-9]).toEqual([floor, true])
  }
})

test('camera: a shot holds who sends a message and who gets it, turns to the next round, and the step ends on all who took part', () => {
  const told = parseStory(
    'story x\na(server)[A]\nb(server)[B]\nc(server)[C]\nd(server)[D]\nstep one\n  a -> b: ask\n  b -> c: pass it on\nstep two\n  note d: alone',
  )
  const { play } = drawStory(told, { step: 0, filmed: true })
  const { wait, hop } = play
  const placed = placeActors(told)
  const [a, b, c, d] = ['a', 'b', 'c', 'd'].map((id) => iso(...placed.get(id)!))
  // whether a point of the drawing is in a shot
  const holds = ([x, y, width, height]: number[], [px, py]: number[]) =>
    px > x && px < x + width && py > y && py < y + height
  // each message is the points it passes, from the foot of who sends it, along its route, to the foot of who gets
  // it, and the next one leaves from where the first landed. Each plays in a round of its own, which has its shot
  expect(play.hops).toHaveLength(2)
  expect([play.hops[0][0][0], play.hops[0][0].at(-1), play.hops[1][0][0], play.hops[1][0].at(-1)]).toEqual([a, b, b, c])
  expect(play.holds).toHaveLength(2)
  // Before a message leaves the shot holds who sends it and who gets it, both, from the top of each shape to under
  // its name, and nobody else: it is the shot of the round, which is larger than a close shot here. It is the same
  // shot for as long as the step waits, which is when whoever is new comes on the stage, and while the message is on
  // its way: the camera rests, and what runs along the route is what moves
  const leaves = shot(play, 0)
  expect(leaves).toEqual(play.holds[0])
  expect([holds(leaves, a), holds(leaves, b), holds(leaves, c)]).toEqual([true, true, false])
  expect([holds(leaves, [a[0], a[1] - 100]), holds(leaves, [b[0], b[1] + 60])]).toEqual([true, true])
  expect(wait).toBeGreaterThan(0.5)
  for (const t of [wait / 2, wait, wait + hop / 2, wait + hop * 0.74]) expect(shot(play, t)).toEqual(leaves)
  // It turns to the next round from a quarter of the way before the message lands to a quarter after the next has
  // left. The two share who plays, B, which a message lands on and the next one leaves: the shot moves straight
  // from one to the other, never larger than the larger of the two, with B in it all the way
  const lands = shot(play, wait + hop * 1.26)
  expect(lands).toEqual(play.holds[1])
  expect([holds(lands, a), holds(lands, b), holds(lands, c)]).toEqual([false, true, true])
  let before = leaves[0]
  for (const part of [0.76, 0.85, 0.95, 1, 1.05, 1.15, 1.24]) {
    const turning = shot(play, wait + hop * part)
    expect([part, holds(turning, b), turning[0] > before]).toEqual([part, true, true])
    expect(turning[2]).toBeLessThanOrEqual(Math.max(leaves[2], lands[2]) + 1e-9)
    before = turning[0]
  }
  // Once the last one has landed the camera draws back from that shot, over TAIL seconds and ever more slowly: it
  // has gone most of the way when half of them are over, and what is left takes the other half.
  const end = wait + 2 * hop
  expect(shot(play, end)).toEqual(lands)
  const [early, late] = [shot(play, end + TAIL / 2), shot(play, end + TAIL * 0.9)]
  expect((early[2] - lands[2]) / (play.group[2] - lands[2])).toBeGreaterThan(0.8)
  expect(late[2]).toBeGreaterThan(early[2])
  expect(late[2]).toBeLessThan(play.group[2])
  // Then the shot is everyone who took part, and nobody else: d is in the frame of the story and not in this shot.
  // A shot is the same at the same second: nothing in it is counted from a clock of its own.
  const last = shot(play, end + TAIL)
  expect(last).toEqual(play.group)
  expect(last).toEqual(shot(play, 99))
  expect([holds(last, a), holds(last, b), holds(last, c), holds(last, d)]).toEqual([true, true, true, false])
  // A message that goes around a corner is held with the whole of its route: the turn of it, which is far from the
  // straight line between its two ends, is in the shot with both of them
  const bent = drawStory(
    parseStory('story x\na(server)\nb(server)\nc(server)\nd(server)\nstep s\n  b -> d: around the corner'),
    { step: 0, filmed: true },
  ).play
  const [turn, [from, to]] = [along(bent.hops[0][0], 0.5), [bent.hops[0][0][0], bent.hops[0][0].at(-1)!]]
  expect(Math.hypot(turn[0] - (from[0] + to[0]) / 2, turn[1] - (from[1] + to[1]) / 2)).toBeGreaterThan(30)
  expect([turn, from, to].map((point) => holds(shot(bent, bent.wait + bent.hop / 2), point))).toEqual([
    true,
    true,
    true,
  ])
  // a step that is not filmed has no wait, and its messages take the time they take in a picture
  expect(drawStory(told, { step: 0 }).play).toMatchObject({ wait: 0, hop: 1.3 })
  // a shot is never closer than a close shot, 200 by 180: two actors that stand on one cell line, with no label
  // between them, are held in one that large, in the middle of it
  const near = drawStory(parseStory('story x\na(server)\nb(server) at 0,1\nstep s\n  a -> b'), {
    step: 0,
    filmed: true,
  })
  const close = shot(near.play, 0)
  expect([close[2] >= 200, close[3] >= 180]).toEqual([true, true])
  expect(close[0] + close[2] / 2).toBeCloseTo(near.play.holds[0][0] + near.play.holds[0][2] / 2, 6)
})

test('lit: who plays in the round on the clock is lit, both rounds as the camera turns, everyone in the step as it draws back, then nobody', () => {
  const told = parseStory(`story x
a(server)
b(server)
c(server)
d(server)
zone z[A zone]
  e(server)
end
step one
  a -> b: ask
  b -> c: pass it on
  note d: waits
step two
  note d: alone
step three
  a -> z: to all of them`)
  const { play } = drawStory(told, { step: 0, filmed: true })
  const { wait, hop } = play
  // who sends and who gets each message, round by round, and everyone who takes part in the step: d has a note
  expect([play.who, [...new Set(play.cast)].sort()]).toEqual([
    [
      ['a', 'b'],
      ['b', 'c'],
    ],
    ['a', 'b', 'c', 'd'],
  ])
  const at = (part: number) => lit(play, wait + hop * part)
  // The first round from the start of the step, as the camera holds it before the message leaves, and while it plays
  for (const seen of [lit(play, 0), at(0), at(0.5), at(0.74)]) expect(seen).toEqual(['a', 'b'])
  // both rounds while the camera turns, a quarter of the way each side of the moment one lands and the next leaves
  for (const seen of [at(0.76), at(1), at(1.24)]) expect(seen).toEqual(['a', 'b', 'c'])
  for (const seen of [at(1.26), at(1.99)]) expect(seen).toEqual(['b', 'c'])
  // Once the last message has landed everyone who takes part, d too, while the camera draws back to them, then nobody
  const end = wait + 2 * hop
  for (const seen of [lit(play, end), lit(play, end + TAIL * 0.99)]) expect(seen).toEqual(['a', 'b', 'c', 'd'])
  for (const seen of [lit(play, end + TAIL), lit(play, 99)]) expect(seen).toEqual([])
  // a step that plays no message lights nobody, and a zone a message goes to is one of its two ends
  expect(lit(drawStory(told, { step: 1, filmed: true }).play, 0)).toEqual([])
  const zone = drawStory(told, { step: 2, filmed: true }).play
  expect([zone.who, lit(zone, zone.wait + zone.hop / 2)]).toEqual([[['a', 'z']], ['a', 'z']])
})

test('camera: messages that play together are one shot, and two flows apart are shown together as the camera turns', () => {
  const holds = ([x, y, width, height]: number[], [px, py]: number[]) =>
    px > x && px < x + width && py > y && py < y + height
  // two pairs of actors far apart, as two zones of a system are
  const apart = 'a(server) at 0,0\nb(server) at 1,0\nc(server) at 7,0\nd(server) at 8,0'
  const feet = (play: ReturnType<typeof drawStory>['play']) => play.hops.flat().flatMap((way) => [way[0], way.at(-1)!])
  // Messages that leave together are one round, and one shot: it holds everyone who sends one and everyone who gets
  // one, in both places, from before they leave until they have landed, and does not move meanwhile
  const together = drawStory(parseStory(`story x\n${apart}\nstep s\n  a -> b: one\n  and c -> d: two`), {
    step: 0,
    filmed: true,
  }).play
  expect([together.hops.length, together.hops[0].length, together.holds.length]).toEqual([1, 2, 1])
  const whole = shot(together, 0)
  expect(feet(together).map((foot) => holds(whole, foot))).toEqual([true, true, true, true])
  for (const part of [0, 0.3, 0.6, 0.999]) expect(shot(together, together.wait + together.hop * part)).toEqual(whole)
  // and a stage with little room still shows them whole: several messages are never followed one at a time
  expect(shot(together, together.wait, [300, 300])).toEqual(whole)
  // Three from three actors to one, as three ways in that lead to the same page, and one actor to two: each of them
  // is in the shot at every tenth of its seconds, dot and all
  for (const text of [
    'a(server) at 0,-3\nb(server) at 2,-2\nc(server) at 3,0\nd(server) at 3,-3\nstep s\n  a -> d: one\n  and b -> d: two\n  and c -> d: three',
    'a(server)\nb(server)\nc(server) at 2,0\nstep s\n  a -> b: one\n  and a -> c: two',
  ]) {
    const { hops, wait, hop, ...rest } = drawStory(parseStory(`story x\n${text}`), { step: 0, filmed: true }).play
    expect(hops).toHaveLength(1)
    for (let tenth = 0; tenth <= 10; tenth++) {
      const seen = shot({ hops, wait, hop, ...rest }, wait + (hop * tenth) / 10)
      const dots = hops[0].flatMap((way) => [along(way, eased(tenth / 10)), along(way.slice(1, -1), eased(tenth / 10))])
      expect([tenth, ...dots.map((dot) => holds(seen, dot))]).toEqual([tenth, ...dots.map(() => true)])
    }
  }
  // The same two messages one after the other are two rounds with nobody in common. Each has its shot, which holds
  // its two actors and not the other two
  const {
    hops,
    holds: shots,
    wait,
    hop,
    ...rest
  } = drawStory(parseStory(`story x\n${apart}\nstep s\n  a -> b: one\n  c -> d: two`), { step: 0, filmed: true }).play
  const play = { hops, holds: shots, wait, hop, ...rest }
  const [[a, b], [c, d]] = hops.map(([way]) => [way[0], way.at(-1)!])
  const [first, second] = [shot(play, wait + hop / 2), shot(play, wait + hop * 1.5)]
  expect([first, second]).toEqual(shots)
  expect([a, b, c, d].map((foot) => holds(first, foot))).toEqual([true, true, false, false])
  expect([a, b, c, d].map((foot) => holds(second, foot))).toEqual([false, false, true, true])
  // The camera does not go from one to the other over a floor where nothing plays. As the first lands and the next
  // leaves, the shot holds both rounds whole: who got the first message and who sends the next one are both in it
  const between = shot(play, wait + hop)
  expect([a, b, c, d].map((foot) => holds(between, foot))).toEqual([true, true, true, true])
  expect(between[2]).toBeGreaterThan(first[2] + second[2])
  // It opens to that while the first message is on the last quarter of its seconds, and never loses it: the message
  // and both its ends are in the shot until it lands. Then it closes on the second round, which is in it from the
  // moment its message leaves
  let width = first[2]
  for (const part of [0.76, 0.85, 0.95, 0.999]) {
    const opening = shot(play, wait + hop * part)
    const dot = along(hops[0][0], eased(part))
    expect([part, holds(opening, a), holds(opening, b), holds(opening, dot), opening[2] > width]).toEqual([
      part,
      true,
      true,
      true,
      true,
    ])
    width = opening[2]
  }
  width = between[2]
  for (const part of [1.001, 1.05, 1.15, 1.24]) {
    const closing = shot(play, wait + hop * part)
    const dot = along(hops[1][0], eased(part - 1))
    expect([part, holds(closing, c), holds(closing, d), holds(closing, dot), closing[2] < width]).toEqual([
      part,
      true,
      true,
      true,
      true,
    ])
    width = closing[2]
  }
})

test('camera: what is underway is where each message is, and as a round lands the way to where the next one leaves', () => {
  const apart = 'a(server) at 0,0\nb(server) at 1,0\nc(server) at 7,0\nd(server) at 8,0'
  const play = drawStory(parseStory(`story x\n${apart}\nstep s\n  a -> b: one\n  c -> d: two`), {
    step: 0,
    filmed: true,
  }).play
  const { runs, wait, hop } = play
  // to a millionth of a unit: a second of the clock is not the part of a round to the last digit
  const fine = (spans: number[][] | undefined) => spans?.map((span) => span.map((value) => Number(value.toFixed(6))))
  // nothing is, before the first message leaves and once the last has landed
  expect([0, wait - 0.01, wait + hop * 2, 99].map((t) => underway(play, t))).toEqual([
    undefined,
    undefined,
    undefined,
    undefined,
  ])
  // One message is a point, where it is on its route at that second: the line it runs on, which starts and ends short
  // of the feet a shot reads its way from
  expect(runs.map((round) => round.length)).toEqual([1, 1])
  expect(runs[0][0][0]).not.toEqual(play.hops[0][0][0])
  for (const part of [0, 0.3, 0.74]) {
    const [x, y] = along(runs[0][0], eased(part))
    expect(fine(underway(play, wait + hop * part))).toEqual(
      fine([
        [x, x],
        [y, y],
      ]),
    )
  }
  // From a quarter of its seconds before it lands it reaches ever more of the way to where the next one leaves from,
  // which is far to the right and down, and never lets go of the message
  const [leaves] = runs[1][0]
  let reached = 0
  for (const part of [0.8, 0.9, 0.97, 0.999999]) {
    const [x, y] = along(runs[0][0], eased(part))
    const [[left, right], [top, bottom]] = underway(play, wait + hop * part)!
    const reach = (right - x) / (leaves[0] - x)
    expect(fine([[left, top]])).toEqual(fine([[x, y]]))
    expect([part, reach > reached, reach <= 1]).toEqual([part, true, true])
    expect((bottom - y) / (leaves[1] - y)).toBeCloseTo(reach, 9)
    reached = reach
  }
  // all of it as the one lands: the stage that holds it has what sets off next on it before it does
  expect(reached).toBeCloseTo(1, 6)
  // and from then on it is the next message alone: where the last one landed is nobody's to keep
  expect(fine(underway(play, wait + hop + 1e-9))).toEqual(
    fine([
      [leaves[0], leaves[0]],
      [leaves[1], leaves[1]],
    ]),
  )
  // Messages that play together are in it together, however far apart, and the last round reaches for nothing
  const together = drawStory(parseStory(`story x\n${apart}\nstep s\n  a -> b: one\n  and c -> d: two`), {
    step: 0,
    filmed: true,
  }).play
  for (const part of [0, 0.5, 0.9, 0.999]) {
    const [near, far] = together.runs[0].map((way) => along(way, eased(part)))
    expect(fine(underway(together, together.wait + together.hop * part))).toEqual(
      fine([
        [near[0], far[0]],
        [near[1], far[1]],
      ]),
    )
  }
})

test('camera: a message whose ends are further apart than the stage shows is the one the camera goes with, and it gets there first', () => {
  const holds = ([x, y, width, height]: number[], [px, py]: number[]) =>
    px > x && px < x + width && py > y && py < y + height
  const { play } = drawStory(parseStory('story x\na(server) at 0,0\nb(server) at 9,0\nstep s\n  a -> b: a long way'), {
    step: 0,
    filmed: true,
  })
  const { wait, hop } = play
  const [way] = play.hops[0]
  const [a, b] = [way[0], way.at(-1)!]
  // with room for it, or told of none, the round is held whole, as any other
  expect(play.holds[0][2]).toBeGreaterThan(600)
  expect(shot(play, wait + hop / 2, [2000, 2000])).toEqual(play.holds[0])
  expect(shot(play, wait + hop / 2)).toEqual(play.holds[0])
  // A stage that shows 400 units across with labels to read is given a shot that wide and no wider, as tall as the
  // round. It starts on who sends the message, with nothing in it past what the round holds, and ends on who gets it
  const room = [400, 2000]
  const starts = shot(play, 0, room)
  expect([starts[2], starts[3]]).toEqual([400, play.holds[0][3]])
  expect([holds(starts, a), holds(starts, b), starts[0]]).toEqual([true, false, play.holds[0][0]])
  const ends = shot(play, wait + hop * 0.999, room)
  expect([holds(ends, a), holds(ends, b)]).toEqual([false, true])
  expect(ends[0] + ends[2]).toBeCloseTo(play.holds[0][0] + play.holds[0][2], 6)
  // The message is in the shot all the way, in the middle of it up to the middle of its way, once the shot has left
  // the first end, where it sets off slowly and is fastest. Then the camera goes ahead of it, never by so much that
  // the message is out of the shot, and from seven tenths of its seconds it rests where the message lands, on who
  // gets it, whole from the top of its shape to under its name: the reader sees where the message goes before it
  // lands, and sees it come in. The shot only ever goes on, and never jumps: in a hundredth of the seconds it moves
  // less than five hundredths of the way
  const whole = (seen: number[]) => holds(seen, [b[0], b[1] - 100]) && holds(seen, [b[0], b[1] + 60])
  const length = way.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - way[i][0], p[1] - way[i][1]), 0)
  let before = starts
  for (let hundredth = 0; hundredth <= 100; hundredth++) {
    const part = hundredth / 100
    const seen = shot(play, wait + hop * part - (hundredth === 100 ? 1e-6 : 0), room)
    const dot = along(way, eased(part))
    const moved = Math.hypot(seen[0] - before[0], seen[1] - before[1])
    expect([hundredth, seen[0] >= before[0], moved < (5 * length) / 100, seen[2]]).toEqual([hundredth, true, true, 400])
    expect([hundredth, holds(seen, dot)]).toEqual([hundredth, true])
    if (part >= 0.4 && part <= 0.5) expect(seen[0] + 200).toBeCloseTo(dot[0], 6)
    const rests = seen.every((value, i) => Math.abs(value - ends[i]) < 1e-6)
    if (part >= 0.7) expect([hundredth, rests, whole(seen)]).toEqual([hundredth, true, true])
    before = seen
  }
  // On a way half as long again and a stage that shows less, the camera that only went ahead left the message out of
  // the shot. It is in it at every moment, a tenth of the shot from its edges and more while it is on its way, and
  // the shot rests later: by eight tenths of the seconds, with the message still to come in
  const far = drawStory(parseStory('story x\na(server) at 0,0\nb(server) at 14,0\nstep s\n  a -> b: further'), {
    step: 0,
    filmed: true,
  }).play
  const lands = shot(far, far.wait + far.hop * 0.999, [300, 2000])
  for (let hundredth = 1; hundredth < 100; hundredth++) {
    const part = hundredth / 100
    const seen = shot(far, far.wait + far.hop * part, [300, 2000])
    const [x] = along(far.hops[0][0], eased(part))
    const inside = Math.min(x - seen[0], seen[0] + seen[2] - x) / seen[2]
    expect([hundredth, inside > (part > 0.1 && part < 0.9 ? 0.1 : 0)]).toEqual([hundredth, true])
    if (part >= 0.8) expect([hundredth, seen]).toEqual([hundredth, lands])
  }
  expect([
    whole(shot(play, wait + hop / 2, room)),
    holds(shot(play, wait + hop * 0.9, room), along(way, eased(0.9))),
  ]).toEqual([false, true])
  // and it leaves the message as fast as the message goes halfway, with no jolt: as far in the moment after the middle
  // of its seconds as in the moment before
  const [ago, now, soon] = [-1e-4, 0, 1e-4].map((moment) => shot(play, wait + hop * (0.5 + moment), room)[0])
  expect((soon - now) / (now - ago)).toBeCloseTo(1, 2)
})

test('camera: a play that says where to ride goes from one shot to the other ahead of what walks, then on to all', () => {
  const told = parseStory('story x\na(server)[A] at 0,0\nb(server)[B] at 3,0\nstep one\n  a -> b: go')
  const { play } = drawStory(told, { step: 0 })
  // a shot about each end of the walk, and one of all
  const [way] = play.hops[0]
  const [a, b] = [way[0], way.at(-1)!].map((end) => end.map(Math.round))
  const [from, to, all] = [
    [a[0] - 150, a[1] - 100, 300, 200],
    [b[0] - 180, b[1] - 110, 360, 220],
    [-250, -250, 900, 700],
  ]
  const riding = { ...play, ride: [from, to], group: to }
  const { wait, hop } = riding
  const round = (box: number[]) => box.map((value) => Number(value.toFixed(6)))
  // it leaves the first shot with the message, on its curve and a little ahead of it, never by more than a sixth of
  // the way, and is there when a sixth of the seconds is left
  expect(round(shot(riding, 0))).toEqual(from)
  for (let part = 0.05; part < 1; part += 0.05) {
    const gone = (shot(riding, wait + hop * part)[0] - from[0]) / (to[0] - from[0])
    const message = part * part * (3 - 2 * part)
    expect(gone).toBeGreaterThan(message)
    expect(gone - message).toBeLessThan(1 / 6)
  }
  for (const part of [5 / 6, 0.9, 1, 1.5, 9]) expect(round(shot(riding, wait + hop * part))).toEqual(to)
  // Where the walk leaves the way between the two shots, as around the end of a row of a chart, the shot goes aside
  // with it: what walks is in it at every moment, and it is the two shots at the two ends all the same
  const aside = { ...riding, hops: [[[a, [a[0], b[1] + 400], b]]] }
  for (let part = 0.05; part < 1; part += 0.05) {
    const [x, y, width, height] = shot(aside, wait + hop * part)
    const [px, py] = along(aside.hops[0][0], eased(part))
    expect([part, px > x && px < x + width && py > y && py < y + height]).toEqual([part, true])
  }
  expect(shot(aside, wait + hop / 2)[1]).toBeGreaterThan(Math.max(from[1], to[1]) + 100)
  expect([0, 1].map((part) => round(shot(aside, wait + hop * part)))).toEqual([from, to])
  // What walks is asked no more room on a side than it has there where the shot rests. A station of a chart stands
  // under the top of its shot, nearer than a quarter of it, and the shots of a row are not one height: a walk along
  // the row moves the shot along it and no other way, and what walks is as far from the edge behind it as at rest
  const level = [a, [a[0] + 600, a[1]]]
  const [left, right] = level.map(([x, y], i) => [x - 70, y - 40, 384, 240 + 60 * i])
  const row = { ...riding, hops: [[level]], ride: [left, right], group: right }
  for (let part = 0; part <= 1; part += 0.05) {
    const [x, y, width] = shot(row, wait + hop * part)
    const [px] = along(level, eased(part))
    expect(y).toBeCloseTo(a[1] - 40, 6)
    expect([part, px >= x && px < x + width]).toEqual([part, true])
  }
  expect(a[0] + 300 - shot(row, wait + hop / 2)[0]).toBeCloseTo(70, 6)
  // told another place to end on, it goes there once the message has landed, slowly at both ends
  const ending = { ...riding, group: all }
  expect(round(shot(ending, wait + hop))).toEqual(to)
  const [early, half, late] = [0.1, 0.5, 0.9].map((part) => shot(ending, wait + hop + TAIL * part)[2])
  expect(early - to[2]).toBeLessThan((all[2] - to[2]) * 0.05)
  expect(half).toBeCloseTo((to[2] + all[2]) / 2, 6)
  expect(all[2] - late).toBeLessThan((all[2] - to[2]) * 0.05)
  expect(round(shot(ending, wait + hop + TAIL))).toEqual(all)
  expect(round(shot(ending, 99))).toEqual(all)
})

test('camera: a step with no message is one shot, and a story nobody takes part in is its whole drawing', () => {
  const told = parseStory(
    'story x\na(server)[A]\nb(server)[B]\nc(server)[C]\nd(server)[D]\nstep one\n  a -> b: ask\n  b -> c: pass it on\nstep two\n  note d: alone',
  )
  const placed = placeActors(told)
  const a = iso(...placed.get('a')!)
  const holds = ([x, y, width, height]: number[], [px, py]: number[]) =>
    px > x && px < x + width && py > y && py < y + height
  const { viewBox } = drawStory(told, { step: 0, filmed: true })
  // a step with no message is one shot, on who its note is pinned to; one nobody takes part in is the whole drawing
  const alone = drawStory(told, { step: 1 }).play
  expect(alone.hops).toEqual([])
  expect(holds(shot(alone, 0), iso(...placed.get('d')!))).toBe(true)
  expect(holds(shot(alone, 0), a)).toBe(false)
  const still = drawStory(parseStory('story x\na(server)\nb(server)'))
  expect(still.play.group.map((value) => value.toFixed(0)).join(' ')).toBe(still.viewBox)
  expect(viewBox).toBe(drawStory(told, { step: 1 }).viewBox)
})

test('renderer: what runs along a route passes under every label, and the patch of a label lets it through meanwhile', () => {
  // A reads the order from B and gets it back, along a route that runs under the note of N, a building that stands in
  // front of where it ends. The label of a message keeps off the lines of its step; a note stays over its actor,
  // whatever runs behind it
  const told = parseStory(
    'story x\na(server)[A]\nb(server)[B] at 4,0\nn(building)[N] at 4,1\nc(server)[C] at 5,0\nstep s\n  b -> c: first\n  a -> b: read order\n  b --> a: order\n  note n: kept until it is read',
  )
  const k = 0
  const { body } = drawStory(told, { step: k })
  // what moves is written after the last shape and before the first label, a name, the label of a message or its line
  const [first, last] = [body.indexOf('class="pkt '), body.lastIndexOf('class="pkt ')]
  expect([first > body.lastIndexOf('class="token'), last < body.search(/class="(?:lead|pill )/)]).toEqual([true, true])
  // Each label as it is written, with the animation of its patch where it has one: how solid at each turn, and when
  const written = (drawing: string) =>
    Array.from(
      drawing.matchAll(
        /<g class="pill (\w+)[^>]*><rect class="drop"[^>]*><rect[^>]*?(?:\/>|><animate attributeName="opacity" dur="([\d.]+)s" fill="freeze" values="([^"]+)" keyTimes="([^"]+)"\/><\/rect>).*?<text[^>]*>([^<]*)</g,
      ),
      ([, cls, span, values, keyTimes, text]) => ({ cls, text, span: Number(span), values, keyTimes }),
    )
  const labels = written(body)
  expect(labels.map(({ text }) => text)).toContain('read order')
  // The two messages along that route are the second and the third of the step: one each way, a hop each. The note
  // is solid as the step starts, sheer from the moment the first dot comes near it, and solid again once the second
  // has left it. Between the two it stays sheer: the answer is back under it in less than two thirds of a hop, and a
  // patch that came back for that moment would only flicker
  const sheer = labels.filter(({ values }) => values)
  expect(sheer.map(({ text }) => text)).toEqual(['kept until it is read'])
  const { span, values, keyTimes } = sheer[0]
  const [solid, when] = [values.split(';').map(Number), keyTimes.split(';').map(Number)]
  expect([values, when[0], when.at(-1)]).toEqual(['1;1;0.35;0.35;1;1', 0, 1])
  expect(when).toEqual([...when].sort((a, b) => a - b))
  /** How solid the patch is at a second of the drawing: between two turns, on the way from one to the other. */
  const at = (second: number) => {
    const part = second / span
    const i = Math.max(
      1,
      when.findIndex((turn) => turn >= part),
    )
    const [a, b] = [when[i - 1], when[i]]
    return solid[i - 1] + ((solid[i] - solid[i - 1]) * (part - a)) / (b - a || 1)
  }
  // A dot, and where it is at each hundredth of its seconds: on the way it is moved along, which goes the way its
  // message goes, all of it, to the end of its line, as far along as `eased` says
  const hop = 1.3
  const runs = Array.from(
    body.matchAll(/keyPoints="0;0;([\d.]+);[\d.]+" keyTimes="[^"]+" path="M([^"]+)"/g),
    ([, far, d]) => ({ far: Number(far), line: d.split('L').map((point) => point.split(',').map(Number)) }),
  )
  expect(runs.map(({ line }) => line.length)).toEqual([2, 2, 2])
  const box = pills(body).find(({ label }) => label === 'kept until it is read')!
  const inside = ([x, y]: number[], by: number) => Math.abs(x - box.x) < box.w / 2 + by && Math.abs(y - box.y) < 11 + by
  let [under, near] = [0, 0]
  for (const message of [1, 2]) {
    const { far, line } = runs[message]
    for (let hundredth = 0; hundredth <= 100; hundredth++) {
      const dot = along(line, far * eased(hundredth / 100))
      // With any of it over the box of the label, or within a few units of it, the dot is under the label, and the
      // patch is as sheer as it gets: nothing comes and goes for a dot that only grazes an edge
      if (!inside(dot, 10)) continue
      expect([message, hundredth, at((message + hundredth / 100) * hop)]).toEqual([message, hundredth, 0.35])
      under++
      if (!inside(dot, 0)) near++
    }
  }
  expect([under > 20, near > 4]).toEqual([true, true])
  // The patch is solid while the first message of the step plays, sheer only once the first of the two has left, a
  // hop into the step, and solid again as the step ends, three hops in. It fades in a quarter of a second, and back
  // in as much, or in what is left of the step
  expect([at(hop / 2), when[2] * span > hop, when[3] * span < 3 * hop, at(3 * hop)]).toEqual([1, true, true, 1])
  expect((when[2] - when[1]) * span).toBeCloseTo(0.25, 2)
  expect((when[4] - when[3]) * span).toBeCloseTo(Math.min(0.25, span - when[3] * span), 2)
  // the same route is used both ways: the line of the answer is that of the request, from its other end
  expect(runs[2].line).toEqual([...runs[1].line].reverse())
  // A step drawn as it ends has nothing that runs, and no label that lets anything through; a picture of every step
  // in a loop has the same label sheer, at the seconds of that step in the loop
  expect(written(drawStory(told, { step: k, motion: false }).body).filter(({ values }) => values)).toEqual([])
  expect(drawStory(told, { loop: true }).body).toMatch(
    /<rect [^>]*><animate attributeName="opacity" dur="[\d.]+s" repeatCount="indefinite" values="1;1;0\.35;0\.35;1;/,
  )
  // In a player a label has a size of its own, and every label has the animation, solid all through where nothing
  // runs under it: the player tells it again when the label moves, and never has to put one in
  const sized = drawStory(told, { step: k, labels: 1.5, endless: true })
  const patches = Array.from(
    sized.body.matchAll(
      /<rect[^>]*y="-11"><animate attributeName="opacity" [^>]*values="([^"]+)" keyTimes="([^"]+)"\/>/g,
    ),
  )
  const boxed = pills(sized.body).filter(({ cls }) => cls !== 'pop')
  expect([patches.length, patches.filter(([, values]) => values === '1;1').length < patches.length]).toEqual([
    boxed.length,
    true,
  ])
  // and `place` says, after the style of each label, what its animation says at that size: the same as the drawing.
  // The line of a label has a style and nothing after it
  const says = (size: number) =>
    sized
      .place(size)
      .filter(([, solid]) => solid)
      .map(([, solid, when]) => [solid, when])
  expect(says(1.5)).toEqual(patches.map(([, solid, when]) => [solid, when]))
  expect(sized.place(1.5).filter(([, solid]) => !solid).length).toBe(sized.body.split('class="lead"').length - 1)
  // at another size the labels are other boxes, and a dot is under them at other seconds
  expect(says(0.6)).not.toEqual(says(1.5))
  expect(says(2)).not.toEqual(says(1.5))
  expect(says(2).some(([solid]) => solid !== '1;1')).toBe(true)
})

test('renderer: the last dot to land stays under the label it landed under, which lets it through to the end of the step', () => {
  const told = parseStory(
    'story x\na(server)[A]\nb(server)[B] at 3,0\nstep s\n  a -> b: over there\n  say One message.',
  )
  const placed = placeActors(told)
  const [view, late] = [{ step: 0 }, { step: 0, filmed: true }]
  for (const each of [view, late]) {
    const time = clock(told, each)
    const { routes } = paths(time.steps, time.starts, placed, new Map())
    const [[, route]] = [...routes]
    const [start, end] = [route.path[0], route.path.at(-1)!].map((point) => iso(...point))
    const label = (x: number, y: number, cls = 'note') => ({ x, y, text: 'here', cls, a: 0, b: Infinity })
    // a label over where the route ends, one over where it starts, one far from it, and what springs up, which has no patch
    const [landed, left, far, pop] = crossed(
      [label(end[0], end[1]), label(start[0], start[1]), label(end[0], end[1] - 300), label(end[0], end[1], 'pop')],
      1,
      time,
      routes,
      iso,
    )
    expect([far, pop]).toEqual([undefined, undefined])
    // under the first from the moment the dot reaches it to the end of the drawing: sheer at the last turn
    const [solid, when] = landed!.map((turns) => turns.split(';').map(Number))
    expect([solid.at(-1), when.at(-1), solid.at(-2), solid[0]]).toEqual([0.35, 1, 0.35, 1])
    // under the second as it leaves, and solid again long before the end. It leaves once the step has waited
    const [gone, then] = left!.map((turns) => turns.split(';').map(Number))
    expect([gone.at(-1), gone.includes(0.35)]).toEqual([1, true])
    expect(then[gone.indexOf(0.35)]).toBeCloseTo(time.wait / time.span, 3)
    // a label twice as large is a box twice as large: the dot is under it sooner
    const [larger] = crossed([label(end[0] / 2, end[1] / 2)], 2, time, routes, iso)
    expect(larger![1].split(';').map(Number)[2]).toBeLessThan(when[2])
  }
})

test('renderer: a label lets a dot through at the seconds the dot is under it, which sets off slowly and slows down to land', () => {
  const told = parseStory('story x\na(server)[A]\nb(server)[B] at 3,0\nstep s\n  a -> b: over there')
  const time = clock(told, { step: 0 })
  const { routes } = paths(time.steps, time.starts, placeActors(told), new Map())
  const [[, route]] = [...routes]
  const way = route.path.map((point) => iso(...point))
  // a dot runs its whole way, to the end of its line, where it stands in the place of the tip
  const far = 1
  /** The first and the last of the seconds the dot is within a few units of `box`, as far along its run as `go` says. */
  const near = ([left, right, top, bottom]: Box, go: (part: number) => number, back = false) => {
    const seconds = Array.from({ length: 10001 }, (_, i) => i / 10000).filter((part) => {
      const [x, y] = along(way, back ? 1 - far * go(part) : far * go(part))
      return Math.max(left - x, x - right, top - y, y - bottom) <= 12
    })
    return [seconds[0], seconds.at(-1)!].map((part) => part * time.hop)
  }
  // A label a quarter of the way along, halfway and three quarters of the way: each is sheer from the second the dot
  // comes within a few units of it to the one it has gone that far, to a point of the way `crossed` looks at
  const [quarter, half, three] = [0.25, 0.5, 0.75].map((part) => {
    const [x, y] = along(way, part)
    const label = { x, y, text: 'here', cls: 'note', a: 0, b: Infinity }
    const [solid, when] = crossed([label], 1, time, routes, iso)[0]!.map((turns) => turns.split(';').map(Number))
    expect(solid).toEqual([1, 1, 0.35, 0.35, 1, 1])
    const [comes, goes] = [when[2] * time.span, when[3] * time.span]
    const [eases, one] = [near(labelling.boxOf(label), eased), near(labelling.boxOf(label), (part) => part)]
    expect([part, comes - eases[0] > -0.001, comes - eases[0] < 0.02]).toEqual([part, true, true])
    expect([part, goes - eases[1] > -0.001, goes - eases[1] < 0.02]).toEqual([part, true, true])
    return { comes, goes, one }
  })
  // which a dot at one speed is not: it would come to the first sooner, go by the middle one for longer, and leave the
  // last later
  expect([
    quarter.comes - quarter.one[0] > 0.05,
    half.goes - half.comes < (half.one[1] - half.one[0]) * 0.8,
    three.one[1] - three.goes > 0.05,
  ]).toEqual([true, true, true])
  // What has landed stands on the end of its line until its step ends, here a crossing later. A label it stands
  // under stays sheer for as long; one it passed under and stands beside, in plain sight, is solid again once it
  // has landed
  const rests = parseStory(
    'story x\na(server)[A]\nb(server)[B] at 3,0\nc(server)[C] at 3,3\nstep s\n  a -> b: one\n  b -> c: two',
  )
  const long = clock(rests, { step: 0 })
  const lines = paths(long.steps, long.starts, placeActors(rests), new Map()).routes
  const run = [...lines.values()][0].path.map((point) => iso(...point))
  const end = run.at(-1)!
  const off = (part: number) => {
    const [x, y] = along(run, part)
    const [left, right, top, bottom] = labelling.boxOf({ x, y, text: 'here', cls: 'note', a: 0, b: Infinity })
    return Math.max(left - end[0], end[0] - right, top - end[1], end[1] - bottom)
  }
  const beside = Array.from({ length: 50 }, (_, i) => 1 - i / 100).find((part) => off(part) > 4 && off(part) < 10)!
  const patch = (part: number) => {
    const [x, y] = along(run, part)
    const label = { x, y, text: 'here', cls: 'note', a: 0, b: Infinity }
    return crossed([label], 1, long, lines, iso)[0]!.map((turns) => turns.split(';').map(Number))
  }
  expect(long.span).toBeCloseTo(long.hop * 2, 6)
  expect(patch(1)[0]).toEqual([1, 1, 0.35, 0.35, 0.35])
  const [solid, when] = patch(beside)
  expect(solid).toEqual([1, 1, 0.35, 0.35, 1, 1])
  expect(when[3] * long.span).toBeCloseTo(long.hop, 3)
  // A message and its answer back along the same route. The answer comes back under a label the message left in about
  // the last quarter of its way more than half a crossing later, as the message slows down to land and the answer
  // sets off slowly, and less than two thirds: the label stays sheer between the two. One the message left halfway
  // turns solid between them, and sheer again
  const answered = parseStory('story x\na(server)[A]\nb(server)[B] at 3,0\nstep s\n  a -> b: there\n  b --> a: back')
  const both = clock(answered, { step: 0 })
  const ways = paths(both.steps, both.starts, placeActors(answered), new Map()).routes
  expect([...ways.values()].map(({ path }) => path)).toEqual([route.path])
  for (const [part, turns] of [
    [0.65, 1],
    [0.5, 2],
  ]) {
    const [x, y] = along(way, part)
    const label = { x, y, text: 'here', cls: 'note', a: 0, b: Infinity }
    // the seconds from the message leaving the label to its answer coming back under it, which goes the other way
    const box = labelling.boxOf(label)
    const apart = time.hop - near(box, eased)[1] + near(box, eased, true)[0]
    const [solid] = crossed([label], 1, both, ways, iso)[0]!
    expect([part, apart > time.hop / 2, apart < (time.hop * 2) / 3, solid.split('1;0.35').length - 1]).toEqual([
      part,
      true,
      turns === 1,
      turns,
    ])
  }
})

test('renderer: a drawing says which line is the route of which two ends, for a player to light the links of an actor', () => {
  const told = parseStory(
    'story x\na(server)\nb(server)\nzone z[Z]\n  c(server)\nend\nstep s\n  a -> b: one\n  b -> c: two\nstep t\n  c --> a: three\n  a -> z: four',
  )
  // every route of the story, in the order the story first uses them, each with its two ends, an actor or a zone
  const { ways, body } = drawStory(told, { step: 1 })
  expect(ways.map(({ ends }) => ends)).toEqual([
    ['a', 'b'],
    ['b', 'c'],
    ['a', 'c'],
    ['a', 'z'],
  ])
  // and its line as the drawing writes it: the thin line of the route, and the heavy one of a message that plays on it
  for (const { d } of ways) expect(body.split(`<path class="route" d="${d}"`)).toHaveLength(2)
  expect(body).toContain(`<path class="route now returns k-sky" d="${ways[2].d}"`)
  // a route says nothing of its ends in its markup: an id is the writer's, and is no part of a line
  expect(body).not.toMatch(/<path class="route[^>]*data-/)
  // on the floor a route comes with the step that first uses it: at the first step the last two are no lines yet
  const first = drawStory(told, { step: 0 })
  expect(first.ways).toEqual(ways)
  expect(ways.map(({ d }) => first.body.includes(`d="${d}"`))).toEqual([true, true, false, false])
  // and with every link asked for they all are, from that step
  const whole = drawStory(told, { step: 0, links: true })
  expect(whole.ways.map(({ d }) => whole.body.includes(`<path class="route" d="${d}"`))).toEqual([
    true,
    true,
    true,
    true,
  ])
})

test('renderer: messages written with `and` leave together, a condition has two ways out, and a prize springs up', () => {
  const told = parseStory(`story x
a(server)[A]
b(server)[B]
c(server)[C] at 2,0
step s
  a -> b: one
  and a -> c: two
  if b -> c: go
  else b -> a: back
  pop c: 💰
  note c: paid`)
  const { body, play } = drawStory(told, { step: 0 })
  // Two rounds of 1.3 seconds, and 0.9 more for what springs up to be seen. The two of a round start and end at
  // the same moments, and the two of the next one start when those have landed
  expect(body).toContain('dur="3.50s"')
  const runs = Array.from(body.matchAll(/keyPoints="[^"]+" keyTimes="0;([\d.]+);([\d.]+);1"/g), ([, a, b]) => [a, b])
  expect(runs).toEqual([
    ['0.0000', '0.3714'],
    ['0.0000', '0.3714'],
    ['0.3714', '0.7429'],
    ['0.3714', '0.7429'],
  ])
  expect(play.hops.map((round) => round.length)).toEqual([2, 2])
  // the way a condition takes and the one it does not: each a diamond, its label in its colour, the second a
  // broken line
  expect(body.match(/<path class="pkt (yes|no) k-sky" d="M0-7 7 0 0 7-7 0z">/g)).toHaveLength(2)
  expect(body.match(/<circle class="pkt goes k-sky"/g)).toHaveLength(2)
  expect(body.match(/<path class="route now no k-sky"/g)).toHaveLength(1)
  // The three others grow from who sends them. Two are then whole, under what ran along them; the first steps back
  // to the thin line of its route as the way the condition does not take comes over it, which a heavy line would hide
  expect(body.match(/<path class="route now (?:goes|yes) k-sky" d="[^"]+" pathLength="1"/g)).toHaveLength(3)
  expect(body.match(/<path class="route now (?:goes|yes) k-sky" d="[^"]+"\/>/g)).toHaveLength(2)
  expect(body).toMatch(/<g class="pill message yes k-sky" [^>]+>.*?<text y="4">go<\/text>/)
  expect(body).toMatch(/<g class="pill message no k-sky" [^>]+>.*?<text y="4">back<\/text>/)
  // What springs up is written large, with no box, in a group that grows past its size and back from the moment
  // the last message before it has landed. It stands over its actor, and over the note there
  const [, x, y, times] =
    /<g class="pill pop" transform="translate\(([-\d.]+),([-\d.]+)\)"><g><animateTransform [^>]*type="scale"[^>]*values="0;0;1.4;.9;1;1" keyTimes="0;([\d.;]+);1"\/><text y="9">💰<\/text>/.exec(
      body,
    )!
  expect(times.split(';')[0]).toBe('0.7429')
  const note = pills(body).find((pill) => pill.cls === 'note')!
  expect(Number(x)).toBeCloseTo(note.x, 1)
  expect(Number(y)).toBeLessThan(note.y - 20)
  // a picture with no motion shows it as it ends, and so does a reader who asked for less
  const still = drawStory(told, { step: 0, motion: false }).body
  expect(still).toContain('<g class="pill pop" ')
  expect(still).not.toContain('animateTransform')
  // an emoji is two halves in the text: a label that is cut is cut between two characters, never inside one
  const long = drawStory(parseStory(`story x\na(server)\nb(server)\nstep s\n  a -> b: ${'🚀'.repeat(40)}`), {
    step: 0,
  }).body
  expect(long).toContain(`${'🚀'.repeat(35)}…`)
})

test('renderer: the label of a message and a note come in, and what springs or plays is there at once', () => {
  const told = parseStory(
    'story x\nzone z[Zone]\n  a(server)[A]\nend\nb(server)[B]\nstep one\n  a -> b: ask\nstep two\n  note b: thinks\n  b --> a: done\n  pop a: 💰',
  )
  /** What a drawing that plays brings on screen, in its order: its class, and the seconds it takes to be solid. */
  const comes = (body: string) => {
    const span = Number(/dur="([\d.]+)s"/.exec(body)![1])
    return Array.from(
      body.matchAll(
        /<animate attributeName="opacity" [^>]*values="0;0;1;1;[01];[01]" keyTimes="0;([\d.]+);([\d.]+);[^"]+"\/><(?:path|g|circle) class="([\w -]+)"/g,
      ),
      ([, from, solid, cls]) => [cls, Math.round((Number(solid) - Number(from)) * span * 10) / 10],
    )
  }
  // Looping, the label of each message comes as its message sets off and the note as its step starts, in three
  // tenths of a second; what runs, its line, a pop, which springs, and the caption of a step are there at once. A name
  // and the title of a zone come with what they name: here, from the first frame
  expect(comes(drawStory(told, { loop: true }).body)).toEqual([
    ...Array(2).fill(['route now goes k-sky', 0]),
    ...Array(2).fill(['route now returns k-sky', 0]),
    ['pkt goes k-sky', 0],
    ['pkt returns k-sky', 0],
    ['pill message goes k-sky', 0.3],
    ['pill message returns k-sky', 0.3],
    ['pill note', 0.3],
    ['pill pop', 0],
    ['pill caption', 0],
    ['pill caption', 0],
  ])
  // A drawing of one step has its labels from its first frame to its last: they are there at once, as in a picture
  // that plays nothing, and a player brings in what is new at a step
  for (const step of [0, 1]) {
    const { body } = drawStory(told, { step })
    expect(comes(body).filter(([cls]) => !String(cls).startsWith('route now ') && cls !== 'pill pop')).toEqual([])
    expect(pills(body).filter(({ cls }) => cls === 'message' || cls === 'note')).toHaveLength(step + 1)
  }
})

test('renderer: no line is drawn over an actor, and a filmed step has more seconds on the same clock', () => {
  const told = parseStory('story x\na(server)[A]\nb(server)[B]\nstep one\n  a -> b: ask')
  const { body } = drawStory(told, { step: 0 })
  // The heavy line of the message that plays is written before every shape, as the thin line of its route is: a
  // shape hides the end of a line that reaches it from behind, and neither its tip nor its tail lies on an actor
  expect(body).toContain('class="route now goes k-sky"')
  expect(body.lastIndexOf('class="route')).toBeLessThan(body.indexOf('class="token'))
  // one message, and the step is as long as it takes to cross: it leaves at once
  expect(body).toContain('dur="1.30s"')
  expect(body).toContain('keyPoints="0;0;1;1" keyTimes="0;0.0000;1.0000;1"')
  // Filmed, the step waits before the message leaves, which then takes longer: its line, its label and what runs
  // along it all start after the wait, each on the clock of the step, which is that much longer
  const filmed = drawStory(told, { step: 0, filmed: true })
  const { wait, hop } = filmed.play
  expect(hop).toBeGreaterThan(1.3)
  expect(filmed.body).toContain(`dur="${(wait + hop).toFixed(2)}s"`)
  const left = (wait / (wait + hop)).toFixed(4)
  expect(filmed.body).toContain(`keyPoints="0;0;1;1" keyTimes="0;${left};1.0000;1"`)
  // its line and what runs along it are there as the wait ends, and its label comes from then, in three tenths
  expect(filmed.body.split(`keyTimes="0;${left};${left};1.0000;1.0000;1"`)).toHaveLength(3)
  const solid = ((wait + 0.3) / (wait + hop)).toFixed(4)
  expect(filmed.body).toContain(`keyTimes="0;${left};${solid};1.0000;1.0000;1"/><g class="pill message goes k-sky"`)
  // and a point along a line is counted by its length: an L of two legs has its turn halfway
  const bend = [
    [0, 0],
    [10, 0],
    [10, 10],
  ]
  expect([along(bend, 0), along(bend, 0.5), along(bend, 0.75), along(bend, 1)]).toEqual([
    [0, 0],
    [10, 0],
    [10, 5],
    [10, 10],
  ])
})

test('renderer: even without labels or motion two actors of the same colour trade distinct arrows', () => {
  const story = parseStory('story Exchange\na(server)\nb(server)\nstep Both\n  a -> b\n  b --> a')
  for (const seen of [isometric, flat(tools)]) {
    const { body } = seen.draw(story, { step: 0, motion: false })
    expect(body).not.toMatch(/class="pkt |class="pill message |<animate/)
    expect(body).toMatch(/class="route now goes k-sky" [^>]+marker-end="url\(#tritone-tip\)"/)
    expect(body).toMatch(/class="route now returns k-sky" [^>]+marker-end="url\(#tritone-open\)"/)
  }
})

test('renderer: the sender colours a message unless it carries a legend entry or goes both ways', () => {
  const story = parseStory(`story Back and forth
legend note[Notice] in amber
zone x[Billing] in lilac
  a(server)
end
zone y[Sales]
  b(server)
end
c(api) in mint
step Exchange
  c -> x: ask
  x --> c: reply
  c -> x as note: notice
  x --> c as note: receipt
  y -> c: order
  c <-> y: agreement`)
  for (const seen of [isometric, flat(tools)]) {
    const { body } = seen.draw(story, { step: 0, motion: false })
    const signs = ['goes k-mint', 'returns k-lilac', 'k-amber', 'k-amber', 'goes k-sand', 'both k-sand']
    expect(Array.from(body.matchAll(/class="route now ([^"]+)"/g), ([, sign]) => sign)).toEqual(signs)
    expect(Array.from(body.matchAll(/class="pill message ([^"]+)"/g), ([, sign]) => sign)).toEqual(signs)
  }
})

test('renderer: the line of a message grows from who sends it under what runs along it, which lands on its end in the place of the tip', () => {
  const told = parseStory(`story x
a(server)[A]
b(server)[B] in amber
c(server)[C]
step s
  a -> b: ask
  b --> a: answer
  a <-> c: open
  if a -> b: yes
  else b -> a: no`)
  const { body } = drawStory(told, { step: 0 })
  // the way each dot runs, all of it, and the seconds it runs in, in the order of the messages
  const runs = Array.from(body.matchAll(/keyPoints="0;0;1;1" keyTimes="([^"]+)" path="M([^"]+)"/g), ([, when, d]) => [
    d,
    when,
  ])
  expect(runs).toHaveLength(5)
  // Each lands on the end of its line, where the tip of the route was: that tip goes into the end over the last
  // three tenths of the way, made smaller around the point the line ends on, and is off the thin line of the route,
  // one turn of an animation, for as long as the message stands there
  const [leaves, lands] = [1, 2].map((turn) => runs.map(([, when]) => Number(when.split(';')[turn])))
  const gone = Array.from(
    body.matchAll(
      /<g transform="translate\(([-\d.]+),([-\d.]+)\) rotate\([-\d.]+\)"><path class="tip" d="M-6-5 4 0-6 5z"><animateTransform attributeName="transform" type="scale" [^>]*keyTimes="0;([\d.]+);([\d.]+);1" values="1;1;0;0"\/>/g,
    ),
    ([, x, y, since, until]) => ({ end: `${x},${y}`, since: Number(since), until: Number(until) }),
  )
  expect(gone).toHaveLength(5)
  for (const [i, { end, since, until }] of gone.entries()) {
    expect([i, runs[i][0].endsWith(end)]).toEqual([i, true])
    expect(since).toBeCloseTo(leaves[i] + (lands[i] - leaves[i]) * 0.7, 3)
    expect(until).toBeCloseTo(lands[i], 3)
  }
  const thin = Array.from(body.matchAll(/<path class="route" d="[^"]+"((?: marker-\w+="[^"]+")+)(\/>|>.*?<\/path>)/g))
  // the route of `a` and `b` at both its ends, and the one of `a` and `c`, which has a tip at each, at the end the
  // message lands on alone
  expect(thin.map(([, tips]) => tips.match(/marker-\w+/g))).toEqual([
    ['marker-end', 'marker-start'],
    ['marker-end', 'marker-start'],
  ])
  const off = thin.map(([, , inner]) =>
    Array.from(inner.matchAll(/<animate attributeName="(marker-\w+)" [^>]*calcMode="discrete" values="([^"]+)"/g)),
  )
  expect(off.map((all) => all.map(([, name]) => name))).toEqual([['marker-end', 'marker-start'], ['marker-end']])
  for (const [, , values] of off.flat())
    expect(values).toMatch(/^(url\(#tritone-tip\);)?none(;url\(#tritone-tip\);none)*(;url\(#tritone-tip\))?$/)
  // A tip at the end a message left is off too, from the second it sets off and for as long as its line is heavy:
  // alone on a heavy line, it would say the message goes the other way. On the route of `a` and `b` the tip at `b`
  // goes as the question lands and stays off, since the answer sets off from there; the one at `a` is off from the
  // start, back the second the answer sets off, which runs to it, and off again as the answer lands
  expect(
    Array.from(
      thin[0][2].matchAll(/attributeName="(marker-\w+)"[^>]*values="([^"]+)" keyTimes="([^"]+)"/g),
      ([, name, values, keys]) => [name, values.replaceAll('url(#tritone-tip)', 'tip'), keys],
    ),
  ).toEqual([
    ['marker-end', 'tip;none', '0.0000;0.1750'],
    ['marker-start', 'none;tip;none', '0.0000;0.2500;0.4250'],
  ])
  const tails = ['goes k-sky', 'returns k-amber', 'both k-sand', 'yes k-sky', 'no k-amber']
  expect(Array.from(body.matchAll(/class="pill message ([^"]+)"/g), ([, sign]) => sign)).toEqual(tails)
  expect(Array.from(body.matchAll(/class="pkt ([^"]+)"/g), ([, sign]) => sign)).toEqual(tails)
  // The line of each grows; then it is whole, but that of the request, which its answer sets off on the moment it
  // lands, and the way a condition does not take, which only comes into sight
  expect(Array.from(body.matchAll(/class="route now ([^"]+)"/g), ([, tail]) => tail)).toEqual(
    tails.flatMap((tail, i) => (i === 0 || i === 4 ? [tail] : [tail, tail])),
  )
  // Every line but the way a condition does not take grows along the way its dot runs, at the same seconds: a dash as
  // long as the line, which starts a line behind it and ends where the dot lands, on the end of the line
  const grows = Array.from(
    body.matchAll(
      /<path class="route now [\w -]+" d="M([^"]+)" pathLength="1" stroke-dasharray="1 2"><animate attributeName="stroke-dashoffset" [^>]*keyTimes="([^"]+)" values="1;1;0;0"\/><\/path>/g,
    ),
    ([, d, when]) => [d, when],
  )
  expect(grows).toEqual(runs.slice(0, 4))
  // the answer goes back along the line of the request
  expect(runs[1][0].split('L')).toEqual(runs[0][0].split('L').reverse())
  // Then each is whole, with no tip where it landed, which what ran along it stands on, and one at the end it left
  // for what goes both ways: from the moment its dot lands, or a hundredth of a hop before where the step ends with
  // it. It is the message said last on its route: the answer steps back to the thin line as the next message sets
  // off there, two rounds later, so no line grows over another, in two colours
  const whole = Array.from(
    body.matchAll(
      /values="([\d;]+)" keyTimes="0;([\d.]+);[\d.]+;([\d.]+);[^"]*"\/><path class="route now [\w -]+" d="M([^"]+)"((?: marker-\w+="url\(#tritone-(?:tip|open)\)")*)\/>/g,
    ),
    ([, solid, comes, goes, d, tips]) => ({
      solid,
      comes: Number(comes),
      goes: Number(goes),
      d,
      tips: tips.match(/marker-\w+/g),
    }),
  )
  expect(whole.map(({ d, tips }) => [d, tips])).toEqual([
    [runs[1][0], null],
    [runs[2][0], ['marker-start']],
    [runs[3][0], null],
  ])
  const span = Number(/dur="([\d.]+)s"/.exec(body)![1])
  expect(whole.slice(0, 2).map(({ comes }) => comes)).toEqual(lands.slice(1, 3))
  expect(whole.map(({ solid, goes }) => [solid, goes])).toEqual([
    ['0;0;1;1;0;0', leaves[3]],
    ['0;0;1;1;1;1', 1],
    ['0;0;1;1;1;1', 1],
  ])
  expect(lands[3]).toBe(1)
  expect(whole[2].comes).toBeCloseTo(1 - 1.3 / 100 / span, 4)
  // The broken line comes into sight over the seconds its dot runs, instead
  expect(body).toContain(
    `<animate attributeName="opacity" dur="${span.toFixed(2)}s" fill="freeze" keyTimes="${runs[4][1]}" values="0;0;1;1"/><path class="route now no k-amber" d="M${runs[4][0]}"/>`,
  )
  // A picture with no motion has each line whole, from the start of its round, the request too, each with its tip,
  // nothing that grows, and no tip that goes
  const still = drawStory(told, { step: 0, motion: false }).body
  expect([still.includes('pathLength'), still.match(/<path class="route now/g)?.length]).toEqual([false, 5])
  expect(still.match(/<path class="route now [\w -]+" d="[^"]+"(?: marker-start="[^"]+")? marker-end=/g)).toHaveLength(
    5,
  )
  expect([still.includes('class="tip"'), still.includes('attributeName="marker-')]).toEqual([false, false])
  // A picture that loops ends on the lines its last step leaves whole. A viewer that plays no animation, and a
  // reader who asked for less motion, see each with its tip and no dot: the tip is written, hollow for the way a
  // condition does not take, and an animation takes it off; and what stands on the end of a line is gone a moment
  // before the loop ends, so it is not there before any animation, as what stays to the end is
  const loop = renderStory(told, { loop: true })
  expect(
    Array.from(
      loop.matchAll(
        /<path class="route now ([\w -]+)" d="[^"]+"(?: marker-start="[^"]+")? marker-end="url\(#tritone-(\w+)\)"><set attributeName="marker-end" to="none"\/><\/path>/g,
      ),
      ([, sign, tip]) => `${sign} ${tip}`,
    ),
  ).toEqual(['both k-sand tip', 'yes k-sky tip', 'no k-amber open'])
  expect(loop.match(/class="pkt /g)).toHaveLength(5)
  expect(
    loop.match(/<g opacity="0"><animate attributeName="opacity"[^>]*\/><(?:circle|path) class="pkt /g),
  ).toHaveLength(5)
  expect(loop).toContain('.route:has(>[attributeName="marker-end"]){marker-end:url(#tritone-tip)!important}')
  expect(loop).toContain(
    '.route:is(.returns,.no):has(>[attributeName="marker-end"]){marker-end:url(#tritone-open)!important}',
  )
})

/**
 * What an animation of SMIL with `calcMode="spline"` says at `t` of its duration, from its `keyTimes`, `keySplines`
 * and `values`: in the stretch of `keyTimes` that `t` is in, the part of it gone is the x of a cubic Bézier from 0,0 to
 * 1,1 through the two handles of its spline, found by halving, and the part of the way from one value to the next is
 * its y.
 */
const smil = (keyTimes: number[], keySplines: number[][], values: number[], t: number) => {
  const i = Math.min(keyTimes.length - 2, keyTimes.filter((key) => key <= t).length - 1)
  const x = (t - keyTimes[i]) / (keyTimes[i + 1] - keyTimes[i])
  const [x1, y1, x2, y2] = keySplines[i]
  const bezier = (one: number, two: number, s: number) =>
    3 * (1 - s) ** 2 * s * one + 3 * (1 - s) * s ** 2 * two + s ** 3
  let [low, high] = [0, 1]
  for (let n = 0; n < 50; n++) {
    const middle = (low + high) / 2
    if (bezier(x1, x2, middle) < x) low = middle
    else high = middle
  }
  return values[i] + (values[i + 1] - values[i]) * bezier(y1, y2, low)
}

test('renderer: what runs along a route sets off slowly and slows down to land, and the line that grows under it keeps its head there', () => {
  const told = parseStory(
    'story x\na(server)[A]\nb(server)[B] at 3,0\nc(server)[C] at 3,3\nstep s\n  a -> b: one\n  b -> c: two',
  )
  const numbers = (list: string) => list.split(/[ ;]/).map(Number)
  const points = (d: string) => d.split('L').map((point) => point.split(',').map(Number))
  for (const view of [{ step: 0 }, { step: 0, filmed: true }, { loop: true }]) {
    const { body } = drawStory(told, view)
    // each dot and each line that grows under one: the curve of its seconds, the seconds, and its way
    const [dots, lines] = [
      /<animateMotion [^>]*calcMode="spline" keySplines="([^"]+)" keyPoints="0;0;([\d.]+);\2" keyTimes="([^"]+)" path="M([^"]+)"\/>/g,
      /<path class="route now [\w -]+" d="M([^"]+)" pathLength="1" stroke-dasharray="1 2"><animate attributeName="stroke-dashoffset" [^>]*calcMode="spline" keySplines="([^"]+)" keyTimes="([^"]+)" values="1;1;([\d.]+);\4"\/>/g,
    ].map((pattern, i) =>
      Array.from(body.matchAll(pattern), (found) => {
        // how far a dot goes along its way, and how much of its line is left to grow once it has landed
        const [splines, times, d, end] = i
          ? [found[2], found[3], found[1], found[4]]
          : [found[1], found[3], found[4], found[2]]
        return {
          splines,
          times: numbers(times),
          way: points(d),
          curve: splines.split(';').map(numbers),
          end: Number(end),
        }
      }),
    )
    expect([view, dots.length, lines.length]).toEqual([view, 2, 2])
    dots.forEach((dot, i) => {
      const line = lines[i]
      // One curve for both, the same seconds and the same way: still before the dot leaves and once it has landed,
      // and between the two the curve of `eased`, whose handles are at a third and two thirds of the time
      expect([dot.splines, line.splines, line.times, line.way]).toEqual([
        '0 0 1 1;.3333 0 .6667 1;0 0 1 1',
        dot.splines,
        dot.times,
        dot.way,
      ])
      const [, leaves, lands] = dot.times
      for (let tenth = 0; tenth <= 10; tenth++) {
        const t = leaves + ((lands - leaves) * tenth) / 10
        // where a browser has the dot is where `eased` says of its way, all of which it runs, to the fourth digit, and
        // the head of the line is there
        const gone = smil(dot.times, dot.curve, [0, 0, dot.end, dot.end], t)
        const head = 1 - smil(line.times, line.curve, [1, 1, line.end, line.end], t)
        const [here, there] = [along(dot.way, gone), along(line.way, head)]
        const apart = Math.hypot(here[0] - there[0], here[1] - there[1])
        expect([view, i, tenth, Math.abs(gone - dot.end * eased(tenth / 10)) < 1e-4, apart < 1e-6]).toEqual([
          view,
          i,
          tenth,
          true,
          true,
        ])
      }
    })
  }
  // It sets off slowly and slows down to land: in a quarter of its seconds it goes less than a sixth of its way, it
  // is halfway halfway, and in the last quarter it goes as far as in the first
  expect([eased(0.25) < 1 / 6, eased(0.5), eased(0.25) + eased(0.75)]).toEqual([true, 0.5, 1])
})

test('renderer: the frame is as wide as what is drawn in it, and no wider', () => {
  const frame = (source: string) => drawStory(parseStory(source)).viewBox.split(' ').map(Number)
  // one shape, 20 units of room on each side of it
  const [x, , width] = frame('story x\na(server)[A]')
  expect([x, width]).toEqual([-78, 156])
  // a name wider than its shape, a note, the label of a message: each one is inside the frame
  const [, , named] = frame('story x\na(server)[A name of twenty-four ch]')
  expect(named).toBe(Math.round(24 * 7.3 + 22 + 40))
  const [, , noted] = frame('story x\na(server)[A]\nnote a: a note of thirty-six characters, yes')
  expect(noted).toBeGreaterThan(named)
  // as an image, the name of a step under the scene is never cut
  const loop = renderStory(parseStory(`story x\na(server)[A]\nb(server)[B]\nstep ${'long '.repeat(12)}\nstep Two`), {
    loop: true,
  })
  expect(Number(/viewBox="\S+ \S+ (\S+)/.exec(loop)![1])).toBeGreaterThanOrEqual(48 * 7.3 + 22)
  // and the title of a zone that comes in a later flow alone, which stands at the foot of the drawing, is in the frame
  // of every step, with the room every title keeps under it
  const later = parseStory(
    'story Shop\na[A] at 0,0\nb[B] at 1,0\nzone db[Production database]\n  zone eu[Europe]\n    c[C] at 4,3\n  end\nend\nflow One\nstep A\na -> b\nflow Two\nstep B\nb -> c',
  )
  const foot = Math.max(...pills(drawStory(later, { step: 1 }).body).map(({ y }) => y + 11))
  for (const step of [0, 1]) {
    const [, top, , height] = drawStory(later, { step }).viewBox.split(' ').map(Number)
    expect(top + height).toBeGreaterThanOrEqual(Math.floor(foot + 38))
  }
})

/**
 * The points of a line as a drawing writes it: straight to each point, and each turn, a curve of the path, as nine
 * points of it, which is how the drawing itself counts along a route.
 */
const pointsOf = (d: string) =>
  d
    .replace(/^M/, '')
    .split('L')
    .flatMap((piece) => {
      const [s, p, e] = piece.split(/[Q ]/).map((point) => point.split(',').map(Number))
      if (!p) return [s]
      return Array.from({ length: 9 }, (_, j) => {
        const t = j / 8
        return [0, 1].map((axis) => (1 - t) ** 2 * s[axis] + 2 * t * (1 - t) * p[axis] + t ** 2 * e[axis])
      })
    })

/**
 * Every label of a drawing: its class, its text, and the box it is drawn in, which is 22 tall unless the drawing
 * was asked for labels of another size: then each says its own place, its size, and how far it moved from there.
 * The title of a zone says which zone it is, and its words are moved over by the room of its icon when it has one.
 */
const pills = (body: string) =>
  Array.from(
    body.matchAll(
      /<g class="pill (\w+)(?: [\w-]+)*"(?: data-zone="[\w-]+")? (?:transform="translate\(([-\d.]+),([-\d.]+)\)"|style="translate:([-\d.]+)px ([-\d.]+)px;scale:([\d.]+);transform:translate\(([-\d.]+)px,([-\d.]+)px\)")>.*?width="([\d.]+)".*?<text y="4"(?: x="[\d.]+")?>(.*?)<\/text>/g,
    ),
    ([, cls, x, y, ownX, ownY, size, dx, dy, w, label]) =>
      size
        ? {
            cls,
            label,
            x: Number(ownX) + Number(dx) * Number(size),
            y: Number(ownY) + Number(dy) * Number(size),
            w: Number(w) * Number(size),
            h: 22 * Number(size),
          }
        : { cls, label, x: Number(x), y: Number(y), w: Number(w), h: 22 },
  )

test('renderer: no label lies over another, and every label is drawn over every line', () => {
  // the last step of the first sample: a note over an actor a route ends at, two messages on one route
  const order = parseStory(
    `story x
you(laptop)[You]
api(server)[Orders API]
db(database)[Orders DB]
queue(queue)[Job queue]
mailer(service)[Mailer]
step Meanwhile
  queue -> mailer: receipt job
  mailer -> db: read order
  db --> mailer: order
  note mailer: e-mail sent
  note mailer: and a second note`,
  )
  for (const view of [{ step: 0 }, { step: 0, motion: false }, { loop: true }]) {
    const { body, viewBox } = drawStory(order, view)
    const labels = pills(body)
    expect(labels.map((label) => label.label)).toContain('e-mail sent')
    for (const [i, a] of labels.entries()) {
      for (const b of labels.slice(i + 1)) {
        const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= 22
        expect([a.label, b.label, apart]).toEqual([a.label, b.label, true])
      }
    }
    // the two messages of one route each have a row of their own beside its line, and the note stands clear of the
    // label of the route that ends under it
    const at = (label: string) => labels.find((each) => each.label === label)!
    expect(Math.abs(at('read order').y - at('order').y)).toBeGreaterThanOrEqual(26)
    expect(at('receipt job').y - at('e-mail sent').y).toBeGreaterThanOrEqual(22)
    // a label that moved up is still inside the frame
    const top = Number(viewBox.split(' ')[1])
    for (const label of labels) expect([label.label, label.y - 11 > top]).toEqual([label.label, true])
    // no route is drawn after a label: a line never crosses a word
    expect(body.lastIndexOf('class="route')).toBeLessThan(body.indexOf('class="pill'))
  }
})

test('labels: the words several messages bring to one actor, or take from one, are said once, by the end they share', () => {
  const told = parseStory(`story x
a(server)[A] at 0,0
b(server)[B] at 0,2
c(server)[C] at 0,4
hub(server)[Hub] at 4,2
step s
  a -> hub: metrics
  b -> hub: metrics
  c -> hub: logs
  hub -> a: config
  hub -> b: config
  a -> b
  hub -> c: metrics`)
  // Twenty services that each send `metrics` to one are a wall of the same word, twenty times. The first of them
  // speaks for all: those that arrive at one actor with the same words, or leave one with them. One that says the
  // same to somebody else speaks for itself, and one with no words says nothing
  expect(voiced(told.steps[0]).map(({ j, side, text }) => [j, side, text])).toEqual([
    [0, 'to', 'metrics'],
    [2, undefined, 'logs'],
    [3, 'from', 'config'],
    [6, undefined, 'metrics'],
  ])
  const placed = placeActors(told)
  for (const [view, at] of [
    [isometric, iso],
    [flat(tools), flat(tools).of().at],
  ] as const) {
    const { body } = view.draw(told, { step: 0, motion: false })
    const said = pills(body).filter(({ cls }) => cls === 'message')
    expect(said.map(({ label }) => label)).toEqual(['metrics', 'logs', 'config', 'metrics'])
    // every line of the step is there all the same, each with its tip
    expect(body.match(/<path class="route now /g)).toHaveLength(7)
    // and the words that speak for several stand by the actor they all reach, nearer it than whoever sent them
    const far = (label: (typeof said)[number], id: string) => {
      const [x, y] = at(...placed.get(id)!)
      return Math.hypot(label.x - x, label.y - y)
    }
    if (view === isometric)
      expect([far(said[0], 'hub') < far(said[0], 'a'), far(said[0], 'hub') < far(said[0], 'b')]).toEqual([true, true])
  }
})

test('labels: on the floor the label of a message stands beside the lines its step plays on, and never on one', () => {
  let checked = 0
  for (const text of Object.values(samples)) {
    const told = parseStory(text)
    told.steps.forEach((step, k) => {
      const { body } = drawStory(told, { step: k, motion: false })
      // every line the step plays on, as the drawing has it, a point at each unit of its way
      const lines = Array.from(body.matchAll(/<path class="route now [\w -]+" d="M([^"]+)"/g), ([, d]) => pointsOf(d))
      expect(lines).toHaveLength(step.messages.length)
      const dots = lines.flatMap((line) =>
        line.slice(1).flatMap((q, i) => {
          const p = line[i]
          const steps = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]))
          return Array.from({ length: steps + 1 }, (_, n) => [
            p[0] + ((q[0] - p[0]) * n) / (steps || 1),
            p[1] + ((q[1] - p[1]) * n) / (steps || 1),
          ])
        }),
      )
      for (const label of pills(body).filter(({ cls }) => cls === 'message')) {
        const on = dots.some(([x, y]) => Math.abs(x - label.x) < label.w / 2 && Math.abs(y - label.y) < 11)
        expect([told.title, k, label.label, on]).toEqual([told.title, k, label.label, false])
        checked++
      }
    })
  }
  expect(checked).toBeGreaterThan(40)
})

test('routes: a route goes around the plate of a zone neither of its ends is in, and into the zone of one that is', () => {
  // c and d stand in a zone between a and b: the plate holds the cell between the two, which nobody stands on, and
  // the straight way from a to b is through it
  const told = parseStory(
    'story x\na(server) at 0,1\nb(server) at 4,1\nzone z[Z]\n  c(server) at 2,0\n  d(server) at 2,2\nend\ne(server) at 2,4\nstep s\n  a -> b: around\n  a -> c: in\n  a -> z: to it',
  )
  const placed = placeActors(told)
  const rects = plates(told, placed)
  const [c0, r0, c1, r1] = rects.get('z')!.map((side) => side * CELL)
  const inside = ([u, v]: number[]) => u > c0 + 1e-6 && u < c1 - 1e-6 && v > r0 + 1e-6 && v < r1 - 1e-6
  /** Every point of a route, and those between two of them, a tenth of a unit apart. */
  const points = (path: number[][]) =>
    path.slice(1).flatMap((q, i) => {
      const p = path[i]
      const steps = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) * 10)
      return Array.from({ length: steps + 1 }, (_, n) => [
        p[0] + ((q[0] - p[0]) * n) / steps,
        p[1] + ((q[1] - p[1]) * n) / steps,
      ])
    })
  // with no plate the way is straight: three cells along the row
  const straight = route(placed, 'a', 'b')
  expect(straight.every(([, v]) => v === CELL)).toBe(true)
  expect(points(straight).some(inside)).toBe(true)
  // with it the route turns, and no point of it is on the plate: a line through a zone reads as a link of that zone
  const around = route(placed, 'a', 'b', rects)
  expect(around.length).toBeGreaterThan(2)
  expect(points(around).some(inside)).toBe(false)
  // a route to somebody in the zone goes in, as it has to
  expect(points(route(placed, 'a', 'c', rects)).some(inside)).toBe(true)
  // and so it is drawn, on the floor and flat: the line from a to b is outside the plate at every point
  const { routes } = paths(told.steps, clock(told, { step: 0 }).starts, placed, rects)
  expect(points(routes.get(pair(told.steps[0].messages[0]))!.path).some(inside)).toBe(false)
})

test('kinds: the box a shape is drawn in is read from its markup', () => {
  // a service is a box 1.15 wide and 0.85 tall, its upright edges round, 0.16 of a unit: its right side is the middle
  // of the arc of its right corner, and its top that of the arc of the far corner of its top
  const [left, right, top] = bounds(kindOf('service').draw(0, 0))
  const [soft, COS] = [0.16, Math.cos(Math.PI / 6)]
  expect(right).toBeCloseTo(iso(0.575 - soft, -0.575 + soft)[0] + soft * UNIT * Math.SQRT2 * COS, 1)
  expect(left).toBeCloseTo(-right, 1)
  expect(top).toBeCloseTo(iso(-0.575 + soft, -0.575 + soft, 0.85)[1] - (soft * UNIT) / Math.SQRT2, 1)
  // a box too thin to be rounded has its corners: a sheet, as wide as it is written
  expect(bounds(kindOf('document').draw(0, 0))[1]).toBeCloseTo(iso(0.44, -0.035)[0], 1)
  // a figure is as wide as its body, a cylinder, and as high as its head, a sphere: neither names a corner
  const figure = bounds(kindOf('user').draw(0, 0))
  expect(figure[1]).toBeCloseTo(0.36 * UNIT * Math.SQRT2 * Math.cos(Math.PI / 6), 0)
  expect(figure[2]).toBeCloseTo(iso(0, 0, 0.98)[1] - 0.3 * UNIT, 0)
  // and a shape stands where it is drawn
  const [x, y] = iso(3, -2)
  expect(bounds(kindOf('user').draw(3, -2)).map(Math.round)).toEqual(
    [figure[0] + x, figure[1] + x, figure[2] + y, figure[3] + y].map(Math.round),
  )
  // its bottom is the lowest point of it, under where it stands
  expect(figure[3]).toBeGreaterThan(0)
})

// neighbours with a head or a roof, two answers on one route, a chain of buildings, routes that go around
const dense = parseStory(
  `story x
eng(team)[Engineering]
head(user)[Head of Engineering]
buy(team)[Procurement]
sup(company)[Supplier]
fin(bank)[Finance]
shop(store)[Shop]
step Neighbours
  eng -> head: servers, 12,000
  head --> eng: approved
  head -> buy: the request
  buy <-> sup: three quotes
step A chain of buildings
  sup -> fin: authorise 100
  fin -> shop: may I charge?
  shop --> fin: approved
  note fin: 100 EUR on hold
step Around
  eng -> buy: quote: 11,400
  head -> fin: go ahead
  sup -> shop: an order
step Long
  eng -> head: a label of thirty-six characters, ok
  buy -> sup: twenty-four characters ok`,
)
/** Every shape on screen in a drawing: what is drawn of it, from its top down to the far edge of its shadow. */
const shapesOf = (body: string) =>
  body
    .split('<g class="token ')
    .slice(1)
    .map((token) => {
      // a shape is written as its kind draws it, in a group that makes it a little smaller
      const [, id, cy, ry, small, markup] =
        /data-actor="(\w+)"><ellipse class="shadow"[^>]* cy="([-\d.]+)"[^>]* ry="([\d.]+)"\/><g transform="scale\(([\d.]+)\)">(.*)/s.exec(
          token.split(/<path class="lead|<g class="pill/)[0],
        )!
      const [left, right, top] = bounds(markup).map((value) => value * Number(small))
      return { id, left, right, top, bottom: Number(cy) + Number(ry) }
    })

test('renderer: the label of a message lies over no shape, and stays by its route', () => {
  const placed = placeActors(dense)
  // a route is laid once, from the actor of the first message that uses it
  const ways = new Map<string, [number, number][]>()
  for (const { from, to } of dense.steps.flatMap((step) => step.messages)) {
    const key = [from, to].sort().join(' ')
    if (!ways.has(key))
      ways.set(
        key,
        route(placed, from, to).map((p) => iso(...p)),
      )
  }
  dense.steps.forEach((step, k) => {
    const { body } = drawStory(dense, { step: k, motion: false })
    const shapes = shapesOf(body)
    expect(shapes.length).toBeGreaterThan(1)
    const labels = pills(body).filter((label) => label.cls === 'message')
    expect(labels.map((label) => label.label)).toEqual(step.messages.map((m) => esc(m.label!)))
    labels.forEach((label, j) => {
      for (const shape of shapes) {
        const over =
          label.x - label.w / 2 < shape.right &&
          label.x + label.w / 2 > shape.left &&
          label.y - 11 < shape.bottom &&
          label.y + 11 > shape.top
        expect([label.label, shape.id, over]).toEqual([label.label, shape.id, false])
      }
      // from the box of the label to the nearest point of its route
      const way = ways.get([step.messages[j].from, step.messages[j].to].sort().join(' '))!
      let gap = Number.POSITIVE_INFINITY
      for (const [i, [x, y]] of way.slice(1).entries()) {
        for (let t = 0; t <= 1; t += 0.02) {
          const [px, py] = [way[i][0] + (x - way[i][0]) * t, way[i][1] + (y - way[i][1]) * t]
          const [dx, dy] = [Math.abs(px - label.x) - label.w / 2, Math.abs(py - label.y) - 11]
          gap = Math.min(gap, Math.hypot(Math.max(0, dx), Math.max(0, dy)))
        }
      }
      // A label that fits beside its route stays within four rows of it: over the tallest shape, the third of a
      // stack. One wider than the room between two actors goes over them: the writer was told to keep it short.
      if (label.label.length <= 16) expect([label.label, gap < 4 * 26]).toEqual([label.label, true])
    })
  })
})

test('renderer: a label makes room for every box that reaches where it looks, and only those can be in its way', () => {
  // The label of a message looks 48 steps of 4 to each side of its own place, 7 half rows under it and 47 over it. A
  // wall takes every place it looks at but those on one edge of that window, where it then goes: a box that ends just
  // past the place it found leaves it there, and one that reaches 0.01 into the window takes it, and the label goes
  const half = width('get') / 2
  const [right, left, top, bottom] = [192, -192, (-47 * 26) / 2, (7 * 26) / 2]
  const edges: [found: number[], wall: Box, past: Box, into: Box][] = [
    [
      [right, 0],
      [-1000, right - half - 3.5, -1000, 1000],
      [right + half + 3.5, 1000, -20, 20],
      [right + half + 3.5 - 0.01, 1000, -20, 20],
    ],
    [
      [left, 0],
      [left + half + 3.5, 1000, -1000, 1000],
      [-1000, left - half - 3.5, -20, 20],
      [-1000, left - half - 3.5 + 0.01, -20, 20],
    ],
    [
      [0, top],
      [-1000, 1000, top + 14.5, 1000],
      [-20, 20, -1000, top - 14.5],
      [-20, 20, -1000, top - 14.5 + 0.01],
    ],
    [
      [0, bottom],
      [-1000, 1000, -1000, bottom - 14.5],
      [-20, 20, bottom + 14.5, 1000],
      [-20, 20, bottom + 14.5 - 0.01, 1000],
    ],
  ]
  const place = (...shapes: Box[]) => {
    const { x, y } = settle([], { x: 0, y: 0, text: 'get', cls: 'message', a: 0, b: 1 }, shapes)
    return [x, y]
  }
  for (const [found, wall, past, into] of edges) {
    expect(place(wall)).toEqual(found)
    expect(place(wall, past)).toEqual(found)
    expect(place(wall, into)).not.toEqual(found)
  }
})

test('labels: a label with as good a place on either side of its route takes the same side wherever it stands', () => {
  // A route that goes straight down under the place of its label, as on a map, at every size a camera zooms through:
  // the label and the route are then somewhere else in the units of a label, and the two sides are as far as ever
  const sides = new Set<number>()
  for (let size = 0.5; size <= 1.2; size += 0.005) {
    const x = 390 / size
    const track: Box = [x - 2 / size, x + 2 / size, 0, 400 / size]
    const { dx } = settle([], { x, y: 200 / size, text: 'one of two pods', cls: 'message', a: 0, b: 1 }, [track])
    sides.add(Math.sign(dx!))
  }
  expect([...sides]).toEqual([-1])
})

test('renderer: a story is worked out once: every step drawn over it is the one drawn alone, and no route or name is found again', () => {
  const searched = spyOn(layout, 'route')
  const routes = new Set(dense.steps.flatMap((step) => step.messages.map((m) => [m.from, m.to].sort().join())))
  const whole = ({ viewBox, body, play, place, ways, feet }: ReturnType<typeof drawStory>) =>
    JSON.stringify({ viewBox, body, play, places: [place(1), place(1.7)], ways, feet: [...feet] })
  for (const asked of [
    { motion: true, endless: true, labels: 1.3 },
    { links: true, filmed: true },
  ]) {
    searched.mockClear()
    const ground = groundStory(dense, { ...asked, step: 0 })
    expect(searched.mock.calls.length).toBe(routes.size)
    for (const [step] of dense.steps.entries()) {
      for (const labels of [undefined, 1.3, 1.6]) {
        const view = { ...asked, step, labels }
        expect([step, labels, whole(ground(view))]).toEqual([step, labels, whole(drawStory(dense, view))])
      }
    }
    // each drawing alone searched every route again, and none of those drawn over the ground did
    expect(searched.mock.calls.length).toBe(routes.size * (1 + dense.steps.length * 3))
  }
  searched.mockRestore()
  // A canvas draws every step at the size it writes its labels, and places them again at another as its reader zooms:
  // the names are placed once for the frame, once for that size, and once for the size it zooms to
  const placing = spyOn(labelling, 'settle')
  const ground = groundStory(dense, { step: 0, labels: 1.3 })
  for (const [step] of dense.steps.entries()) ground({ step, labels: 1.3 })
  ground({ step: 1, labels: 1.3 }).place(1.45)
  for (const [step] of dense.steps.entries()) ground({ step, labels: 1.45 })
  expect(placing.mock.calls.filter(([, label]) => label.cls === 'name')).toHaveLength(3 * dense.actors.length)
  placing.mockRestore()
})

test('renderer: a floor says how large a canvas may write its labels: as large as no more names leave their shapes', () => {
  // The names of the last step, where everyone has come, at a size: how many stand over their shapes or beside them,
  // and no longer under them. Names and shapes are written in the same order, from the back
  const left = (told: Story, size: number) => {
    const { body } = drawStory(told, { step: told.steps.length - 1, labels: size })
    const names = pills(body).filter(({ cls }) => cls === 'name')
    return shapesOf(body).filter((shape, i) => {
      const { x, y, w, h } = names[i]
      return y + h / 2 <= shape.top || x + w / 2 <= shape.left || x - w / 2 >= shape.right
    }).length
  }
  // Placing an order: up to one and a half times as large every name is under its shape, and from 1.75 the names of
  // the API and of the queue, which their neighbours leave no room under, go up over their shapes, 78 units and more,
  // clear of them. The story in zones keeps every name by its shape at twice the size, the most a floor is written at
  const order = parseStory(samples.story)
  expect([1, 1.25, 1.5, 1.75, 2].map((size) => left(order, size))).toEqual([0, 0, 0, 2, 2])
  expect([drawStory(order).most, drawStory(parseStory(samples.zones)).most]).toEqual([1.5, 2])
  // one with a name that leaves its shape a little larger than the drawing has it is written at the drawing's size
  expect(drawStory(parseStory(samples.incident)).most).toBe(1)
  // It is worked out only when it is asked, which only a canvas does: a picture places its names once, at its own size
  const placing = spyOn(labelling, 'settle')
  const named = () => placing.mock.calls.filter(([, label]) => label.cls === 'name').length
  const drawing = drawStory(order)
  expect(named()).toBe(order.actors.length)
  // and asked, at the sizes it tries, from the largest down to the first that does: 2, 1.75 and 1.5, and once
  expect([drawing.most, drawing.most, named()]).toEqual([1.5, 1.5, order.actors.length * 4])
  placing.mockRestore()
})

test('renderer: labels of another size make room for the shapes and for each other, in the frame of labels of 1', () => {
  dense.steps.forEach((_, k) => {
    const plain = drawStory(dense, { step: k, motion: false })
    for (const size of [0.5, 1, 2]) {
      const { body, viewBox } = drawStory(dense, { step: k, motion: false, labels: size })
      // the size of a label is no part of what fits the drawing in its place
      expect([k, size, viewBox]).toEqual([k, size, plain.viewBox])
      const shapes = shapesOf(body)
      const labels = pills(body)
      expect(labels.map(({ cls, label }) => cls + label)).toEqual(
        pills(plain.body).map(({ cls, label }) => cls + label),
      )
      for (const [i, a] of labels.entries()) {
        expect([a.label, a.h]).toEqual([a.label, 22 * size])
        // a name and what a message says lie over no shape; a note is pinned to its actor, and may
        for (const shape of a.cls === 'note' ? [] : shapes) {
          const over =
            a.x - a.w / 2 < shape.right &&
            a.x + a.w / 2 > shape.left &&
            a.y - a.h / 2 < shape.bottom &&
            a.y + a.h / 2 > shape.top
          expect([size, a.label, shape.id, over]).toEqual([size, a.label, shape.id, false])
        }
        // and no label lies over another
        for (const [j, b] of labels.entries()) {
          const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2
          if (i !== j) expect([size, a.label, b.label, apart]).toEqual([size, a.label, b.label, true])
        }
      }
      // and a drawing says where its labels go at any other size: there, to the digit, where one drawn at that
      // size has them, in the order they are written. Before them, the line of each label of a message
      const written = Array.from(
        body.matchAll(/class="(?:lead" d="M0 0H1|pill \w+(?: [\w-]+)*)" style="([^"]+)"/g),
        ([, style]) => style,
      )
      expect(written).toHaveLength(labels.length + labels.filter(({ cls }) => cls === 'message').length)
      expect(plain.place(size).map(([style]) => style)).toEqual(written)
    }
  })
  // with no size asked for, a label is put by one attribute and no style: what a picture is made of
  expect(drawStory(dense).body).not.toContain('style=')
})

test('renderer: a label far from its route is tied to it by a line, which lies under every label', () => {
  // three messages on one route: the first label stands a row over its middle, beside the higher actor; the second
  // is piled on it, and the third stands on the other side
  const story = parseStory(
    'story x\na(service)[A]\nb(service)[B]\nstep s\n  a -> b: one\n  b --> a: two\n  a -> b: three',
  )
  const way = route(placeActors(story), 'a', 'b').map((p) => iso(...p))
  const middle = [(way[0][0] + way[1][0]) / 2, (way[0][1] + way[1][1]) / 2]
  /** Each line of a drawing: where it starts, and where it ends. One stretched to nothing ends where it starts. */
  const lines = (body: string) =>
    Array.from(
      body.matchAll(
        /<path class="lead" d="M0 0H1" (?:transform="translate\(([-\d.]+),([-\d.]+)\)|style="translate:([-\d.]+)px ([-\d.]+)px;scale:([\d.]+);transform:translate\(([-\d.]+)px,([-\d.]+)px\)) rotate\(([-\d.]+)(?:deg)?\) scale\(([\d.]+),1\)"\/>/g,
      ),
      ([, x, y, ownX, ownY, size = 1, dx = 0, dy = 0, turn, long]) => {
        const from = [Number(x ?? ownX) + Number(dx) * Number(size), Number(y ?? ownY) + Number(dy) * Number(size)]
        const reach = Number(long) * Number(size)
        const angle = (Number(turn) * Math.PI) / 180
        return { from, to: [from[0] + reach * Math.cos(angle), from[1] + reach * Math.sin(angle)], reach }
      },
    )

  // a picture has a line for a label that is far, and nothing for the one that stands by its route
  const { body } = drawStory(story, { motion: false })
  const [one, two, three] = pills(body).filter((label) => label.cls === 'message')
  expect(two).toMatchObject({ x: one.x, y: one.y - 26 })
  const drawn = lines(body)
  expect(drawn.map(({ from }) => from)).toEqual([
    [two.x, two.y],
    [three.x, three.y],
  ])
  for (const { to } of drawn) {
    expect(to[0]).toBeCloseTo(middle[0], 0)
    expect(to[1]).toBeCloseTo(middle[1], 0)
  }
  // over the routes and the shapes, under the words: a line crosses none
  expect(body.lastIndexOf('class="route')).toBeLessThan(body.indexOf('class="lead'))
  expect(body.lastIndexOf('class="lead')).toBeLessThan(body.indexOf('class="pill'))
  // a line is on screen from when its label comes, and the first label is there from the start, with no line
  const playing = drawStory(story).body
  const clock = (cls: string) =>
    Array.from(playing.matchAll(new RegExp(`(<animate [^>]+>)<(?:path|g) class="${cls}"`, 'g')), ([, timing]) => timing)
  expect(clock('lead')).toHaveLength(2)
  expect(clock('lead')).toEqual(clock('pill message (?:goes|returns) k-[a-z]+'))

  // In a player every label of a message has its line, for a zoom to stretch: the one of a label by its route is
  // stretched to nothing. Whatever the size of the labels, a line starts at its label and ends at the middle
  for (const size of [0.5, 1, 2]) {
    const sized = drawStory(story, { motion: false, labels: size }).body
    const said = pills(sized).filter((label) => label.cls === 'message')
    const tied = lines(sized)
    expect(tied).toHaveLength(3)
    // labels half as large all have the room by their route, now that a shape leaves more of it: larger ones do not
    expect([size, size < 1 || tied.some(({ reach }) => reach > 0)]).toEqual([size, true])
    tied.forEach(({ from, to, reach }, i) => {
      expect(from[0]).toBeCloseTo(said[i].x, 1)
      expect(from[1]).toBeCloseTo(said[i].y, 1)
      const gap = Math.hypot(
        Math.max(0, Math.abs(said[i].x - middle[0]) - said[i].w / 2),
        Math.max(0, Math.abs(said[i].y - middle[1]) - said[i].h / 2),
      )
      // far is a row and a half of labels as large as these are: a label right at that distance may be either, its
      // place being written to a tenth
      if (Math.abs(gap - 39 * size) > 0.6)
        expect([size, said[i].label, reach > 0]).toEqual([size, said[i].label, gap > 39 * size])
      if (reach) expect(Math.hypot(to[0] - middle[0], to[1] - middle[1])).toBeLessThan(0.5 * size + 0.2)
    })
  }
})

test('renderer: a shape is a little smaller than its kind draws it, over its contour, in the middle of its shadow', () => {
  const story = parseStory('story x\na(company)[A]\nb(chip)[B]\nc(cache)[C]\nstep s\n  a -> b: go\n  b -> c: on')
  const { body } = drawStory(story, { motion: false })
  const placed = placeActors(story)
  for (const actor of story.actors) {
    const [u, v] = placed.get(actor.id)!
    const kind = kindOf(actor.kind)
    const [, shadow, wide, small, under, over] = new RegExp(
      `data-actor="${actor.id}"><ellipse class="shadow" cx="([-\\d.]+)"[^>]* rx="([\\d.]+)"[^>]*/><g transform="scale\\(([\\d.]+)\\)"><g class="rim">(.*?)</g>(.*?)</g></g>`,
    ).exec(body)!
    // Nine tenths of its size, so there is air between two neighbours: it is drawn that much further from the
    // corner of the floor and all of it made smaller, which leaves it standing on the cell of its actor
    expect(small).toBe('0.9')
    const shape = kind.draw(u / 0.9, v / 0.9)
    // the shape itself is drawn last, whole: its marks, its lights
    expect(over).toBe(shape)
    // under it, every face of it once more and none of its marks: a mark is no edge of the shape, and one that
    // reaches past the faces, as the pins of a chip do, would be drawn as heavy as the contour
    expect(under).not.toMatch(/"(?:mark|ridge|gloss)"/)
    expect(under).toBe(shape.replace(/<(?:line|path|ellipse|circle) class="(?:mark|ridge|gloss)"[^>]*>/g, ''))
    // The shadow is the ground the shape stands on: its middle is the foot of the shape, to neither side of it,
    // and it is wider than the shape, so some of it shows all around
    expect(Number(shadow)).toBeCloseTo(iso(u, v)[0], 1)
    const [left, right] = bounds(shape).map((value) => value * 0.9)
    expect((left + right) / 2).toBeCloseTo(iso(u, v)[0], 0)
    expect(Number(wide) * 2).toBeGreaterThan(right - left)
  }
  // each of the three has marks to leave out: the windows of a tower, the pins of a chip, the ring of a cache
  expect(story.actors.map((actor) => kindOf(actor.kind).draw(0, 0).includes('"mark"'))).toEqual([true, true, true])
  // a picture that plays has the same two drawings of each shape
  expect(drawStory(story, { loop: true }).body.match(/<g class="rim">/g)).toHaveLength(3)
})

test('kinds: a slot, a groove, a key and a light are small faces of a shape, inside it, in a class of the theme', () => {
  // whether a point is in a face: a line from it to the right crosses the edges of the face an odd number of times. The
  // side of a box with round edges is no convex shape, the arcs of its top bending into it
  const inside = (face: number[][], [x, y]: number[]) =>
    face.filter(([ax, ay], i) => {
      const [bx, by] = face[(i + 1) % face.length]
      return ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)
    }).length %
      2 ===
    1
  // a corner is written to a tenth of a unit, and one on the edge of a face is in it: each is taken a little towards
  // the middle of its detail
  const within = (corners: number[][]) => {
    const middle = [0, 1].map((axis) => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length)
    return corners.map(([x, y]) => {
      const far = Math.hypot(middle[0] - x, middle[1] - y)
      return [x + ((middle[0] - x) * 0.3) / far, y + ((middle[1] - y) * 0.3) / far]
    })
  }
  // how many of each a kind has: dark ones, lights, screens
  const drawn = {
    service: [1, 1, 0],
    server: [3, 1, 0],
    fleet: [6, 3, 0],
    database: [2, 0, 0],
    queue: [3, 0, 0],
    laptop: [1, 0, 1],
    browser: [0, 3, 1],
    router: [0, 3, 0],
  }
  for (const [kind, parts] of Object.entries(drawn)) {
    const shape = kindOf(kind).draw(2, -1)
    const count = (name: string) => shape.match(new RegExp(`<(?:polygon|path) class="${name}"`, 'g'))?.length ?? 0
    expect([kind, count('bezel'), count('led'), count('display')]).toEqual([kind, ...parts])
    // none of them is a line any more, and the colour of each is the theme's to say
    expect(shape).not.toMatch(/"mark"|fill|stroke|style|#/)
    // each lies in a face of the shape: past it, the copy under the shape would draw it as heavy as the contour
    // a face with round edges is a path: its corners are the ends of its lines and of its arcs, less their radii
    const polygons = Array.from(
      shape.matchAll(/<(?:polygon|path) class="(\w+)" (?:points|d)="([^"]+)"/g),
      ([, name, points]) => ({
        name,
        corners: Array.from(points.replace(/A\S+/g, '').matchAll(/(-?[\d.]+),(-?[\d.]+)/g), ([, x, y]) => [+x, +y]),
      }),
    )
    const faces = polygons.filter(({ name }) => 'lrt'.includes(name))
    for (const { name, corners } of polygons) {
      if (['bezel', 'led', 'display'].includes(name)) {
        const found = faces.some((face) => within(corners).every((corner) => inside(face.corners, corner)))
        expect([kind, name, found]).toEqual([kind, name, true])
      }
    }
  }
  // a groove goes round a cylinder from one side to the other, no further, and stays under its top
  const database = kindOf('database').draw(0, 0)
  const [left, right, top] = bounds(database)
  for (const [groove] of database.matchAll(/<path class="bezel"[^>]*>/g)) {
    expect(bounds(groove).slice(0, 2)).toEqual([left, right])
    expect(bounds(groove)[2]).toBeGreaterThan(top + 20)
  }
})

test('renderer: a route turns along a curve, and its middle and what runs along it are on the curve', () => {
  const story = parseStory(
    'story x\na(server)\nb(server)\nc(server)\nd(server)\nstep s\n  b -> d: around the corner\n  a -> b: straight',
  )
  const placed = placeActors(story)
  const [start, corner, end] = route(placed, 'b', 'd').map((p) => iso(...p))
  const { body } = drawStory(story, { step: 0, labels: 1 })
  const ways = Array.from(body.matchAll(/<path class="route( now [\w -]+)?" d="M([^"]+)"/g), ([, now, d]) => ({
    now: Boolean(now),
    d,
    points: pointsOf(d),
  }))
  // The turn is a curve of the path, and no row of chords: a browser draws it round at any zoom. One turn, so one curve,
  // from a point of the first leg to one of the second, bent towards the corner the route turns at
  expect(ways[0].d.match(/Q/g)).toHaveLength(1)
  const [, bends] = /Q([-\d.,]+) /.exec(ways[0].d)!
  expect(bends).toBe(corner.map((value) => value.toFixed(1)).join(','))
  // two routes, each drawn faint, and twice more for the message that plays on it: as it grows, then whole
  expect(ways.map((way) => [way.now, way.points.length])).toEqual([
    [false, 11],
    [false, 2],
    [true, 11],
    [true, 11],
    [true, 2],
    [true, 2],
  ])
  const bent = ways[0].points
  // it starts and ends where the route does, and leaves the corner out
  expect(bent[0]).toEqual(start.map((value) => Number(value.toFixed(1))))
  expect(bent.at(-1)).toEqual(end.map((value) => Number(value.toFixed(1))))
  const from = (point: number[], other: number[]) => Math.hypot(point[0] - other[0], point[1] - other[1])
  const near = Math.min(...bent.map((point) => from(point, corner)))
  expect(near).toBeGreaterThan(5)
  expect(near).toBeLessThan(0.6 * UNIT)
  // It turns one way only, a little at each point: no point of it is a corner
  const turns = bent.slice(1, -1).map((point, i) => {
    const [a, b] = [bent[i], bent[i + 2]]
    const cross = (point[0] - a[0]) * (b[1] - point[1]) - (point[1] - a[1]) * (b[0] - point[0])
    return (Math.asin(cross / (from(a, point) * from(point, b))) * 180) / Math.PI
  })
  expect(Math.max(...turns.map(Math.abs))).toBeLessThan(25)
  expect(new Set(turns.filter((turn) => Math.abs(turn) > 0.5).map(Math.sign)).size).toBe(1)
  // what runs along it runs along the curve
  expect(body).toContain(`path="M${ways[0].d}"`)
  // and the label of its message has its own place 22 over a point of the curve, not over the corner: it stands
  // beside the line from there
  const [x, y] = /class="pill message goes k-sky" style="translate:([-\d.]+)px ([-\d.]+)px/
    .exec(body)!
    .slice(1)
    .map(Number)
  const off = Math.min(
    ...bent.slice(1).map((b, i) => {
      const a = bent[i]
      const along = Math.min(
        1,
        Math.max(0, ((x - a[0]) * (b[0] - a[0]) + (y + 22 - a[1]) * (b[1] - a[1])) / from(a, b) ** 2),
      )
      return from([x, y + 22], [a[0] + (b[0] - a[0]) * along, a[1] + (b[1] - a[1]) * along])
    }),
  )
  expect(off).toBeLessThan(0.2)
  // The tip of a route is one size, on its thin line and on a line that plays, which is twice as wide: it is there
  // from the start, and takes the colour of a message that lands without growing
  expect(body).toContain(
    '<marker id="tritone-tip" viewBox="0 0 10 10" refX="6" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10"',
  )
  expect(body).toContain(
    '<marker id="tritone-open" viewBox="0 0 10 10" refX="6" refY="5" markerUnits="userSpaceOnUse" markerWidth="10" markerHeight="10"',
  )
})

test('renderer: a name stays by its own shape, and makes room for the shape beside it', () => {
  // `b` stands a step higher than `a` and `c`, between the two: under it, its name is level with their shapes
  const drawn = (label: string, last = '\nc(service)[C]', labels?: number) => {
    const { body } = drawStory(parseStory(`story x\na(service)[A]\nb(user)[${label}]${last}`), { labels })
    // shapes are drawn from the back to the front, not in the order of the text
    const [a, b] = ['a', 'b'].map((id) => shapesOf(body).find((shape) => shape.id === id)!)
    return { a, b, name: pills(body).find((pill) => pill.label === label)! }
  }
  const [x, y] = iso(0, -CELL)
  const under = y + UNIT * 0.98 * 0.9 + 8
  // a short name is under its shape, right against it
  expect(drawn('Bo').name).toMatchObject({ x: Number(x.toFixed(1)), y: Number(under.toFixed(1)) })
  // One a little too wide for the room a neighbour leaves goes to the other side, no further than it needs, and
  // still stands under the middle of its shape
  const aside = drawn('Two on-call people', '')
  expect(aside.name.y).toBeCloseTo(under, 1)
  expect(aside.name.x - x).toBeCloseTo(4, 1)
  expect(aside.name.x - aside.name.w / 2).toBeGreaterThan(aside.a.right)
  // one wider than the room between two neighbours goes over its shape: no place under it is clear
  const over = drawn('Head of Engineering')
  expect(over.name.x).toBeCloseTo(x, 1)
  expect(over.name.y + 11).toBeLessThan(over.b.top)
  expect(over.b.top - (over.name.y + 11)).toBeLessThan(26)
  // and so does a short one in a canvas that shows its labels twice as large as the drawing has them
  const large = drawn('Orders API', undefined, 2)
  expect(drawn('Orders API', undefined, 1).name.y).toBeCloseTo(under, 1)
  expect(large.name.x).toBeCloseTo(x, 1)
  expect(large.name.y + 22).toBeLessThan(large.b.top)
})

test('renderer: the floor is one tile repeated, in the frame for a picture and far past it for a canvas', () => {
  const story = parseStory('story x\na(server)[A]\nb(database)[B] at 4,0')
  const { body, viewBox } = drawStory(story)
  const [x, y, width, height] = viewBox.split(' ').map(Number)
  // a tile is a quarter of a cell, laid so that a crossing of its lines is under the middle of every cell
  const [, left, tile] = /<pattern id="tritone-grid" x="([-\d.]+)" width="([\d.]+)"/.exec(body)!.map(Number)
  expect(left).toBeCloseTo(-tile / 2)
  expect((iso(4 * CELL, 0)[0] / tile) % 0.5).toBeCloseTo(0)
  // in a picture the floor is the frame, and fades towards its edges
  const [, fx, fy, fw, fh] = /<rect class="floor" x="([-\d.]+)" y="([-\d.]+)" width="([\d.]+)" height="([\d.]+)"/
    .exec(body)!
    .map(Number)
  expect([fx, fy, fw, fh].map(Math.round)).toEqual([x, y, width, height])
  expect(body).toContain('fill="url(#tritone-grid)" mask="url(#tritone-fade-mask)"')
  // a canvas shows more than the frame: the floor goes on, and nothing fades it
  const endless = drawStory(story, { endless: true })
  expect(endless.viewBox).toBe(viewBox)
  expect(Number(/<rect class="floor" x="[-\d.]+" y="[-\d.]+" width="([\d.]+)"/.exec(endless.body)![1])).toBeGreaterThan(
    width * 20,
  )
  expect(endless.body).not.toContain('mask="url(#tritone-fade-mask)"')
})

test('renderer: one step at a time, text escaped, actors appear when first used', () => {
  const story = parseStory(text)
  const first = drawStory(story, { step: 0 }).body
  expect(first).toContain('get &#38; miss')
  expect(first).toContain('The &#34;main&#34; DB')
  expect(first).not.toContain('<through>')
  expect(first.match(/class="pkt /g)).toHaveLength(3)
  expect(first).toContain('fill="freeze"')
  expect(first).not.toContain('repeatCount')
  // `you` takes part in no step, so it is always there; a step-two label is not drawn in step one
  expect(first).toContain('>You<')
  expect(first).not.toContain('>get<')
  expect(drawStory(story, { step: 1 }).body).toContain('>get<')
  expect(drawStory(story, { step: 99 }).body).toContain('>get<') // clamped to the last step
})

// A story of `count` actors and two flows that share one, every actor in one of them: the first flow passes a message
// along the first half of the actors, one step each, and the second along the rest, from the last of the first
const flowing = (count: number) => {
  const ids = Array.from({ length: count }, (_, i) => `a${i}`)
  const half = Math.ceil(count / 2)
  const steps = (from: number, to: number) =>
    ids
      .slice(from + 1, to)
      .map((id, i) => `step ${ids[from + i]} to ${id}\n  ${ids[from + i]} -> ${id}: on`)
      .join('\n')
  return `story x\n${ids.map((id) => `${id}(server)`).join('\n')}\nflow First\n${steps(0, half)}\nflow Second\n${steps(half - 1, count)}`
}
const actorsOf = (body: string) => Array.from(body.matchAll(/data-actor="(\w+)"/g), ([, id]) => id)

test('renderer: a flow of a story of up to WHOLE actors plays as a story of its own, on the floor of the story', () => {
  const own = parseStory(flowing(WHOLE))
  const second = own.flows![1].first
  // the first step of the second flow is the first step of a story: the two who take part in it, one of them in the
  // first flow too, their names, and the route between them, as the first step of a story draws them
  const { body } = drawStory(own, { step: second })
  expect(actorsOf(body).sort()).toEqual(['a10', 'a9'])
  expect(body.match(/<g class="pill name"/g)).toHaveLength(2)
  expect(body.match(/<path class="route"/g)).toHaveLength(1)
  // nothing is dimmed and nobody has a ring, as in any story
  expect(body).not.toContain('opacity="0.2"')
  expect(body).not.toContain('class="ring"')
  // its second step is what the second step of a story would be, and the last step of the first flow has all of it
  expect(actorsOf(drawStory(own, { step: second + 1 }).body).sort()).toEqual(['a10', 'a11', 'a9'])
  expect(actorsOf(drawStory(own, { step: second - 1 }).body)).toHaveLength(10)
  // as a step plays, settled, with labels of another size, under Motion: the same stage
  for (const view of [{ motion: false }, { labels: 1.6 }, { filmed: true }])
    expect(actorsOf(drawStory(own, { ...view, step: second }).body).sort()).toEqual(['a10', 'a9'])
  // Where everybody stands is the story's, and a picture that loops plays every flow as one walk, as the same story
  // with no flow does: it does not clear the stage between two flows
  const none = parseStory(flowing(WHOLE).replace(/\nflow \w+/g, ''))
  expect(none.flows).toBeUndefined()
  for (const view of [{ loop: true }, { loop: true, motion: false }])
    expect(drawStory(own, view).body).toBe(drawStory(none, view).body)
  // and with every link everyone is there, every route, as in any story
  const wired = drawStory(own, { step: second, links: true }).body
  expect(actorsOf(wired)).toHaveLength(WHOLE)
  expect(wired.match(/<path class="route"/g)).toHaveLength(WHOLE - 1)
  // a flow that names nobody of another, a story of zones: an actor or a zone comes with the first step of its flow
  // that it takes part in, a zone with its first actor
  const zoned = parseStory(
    'story x\nzone z[Z]\n  a(server)\n  b(server)\nend\nc(server)\nflow One\nstep A\n  a -> b: hi\nflow Two\nstep B\n  note c: hi\nstep C\n  c -> b: hi',
  )
  expect(zonesOf(drawStory(zoned, { step: 0 }).body)).toEqual([['z'], ['z']])
  expect(zonesOf(drawStory(zoned, { step: 1 }).body)).toEqual([[], []])
  expect(actorsOf(drawStory(zoned, { step: 1 }).body)).toEqual(['c'])
  expect(zonesOf(drawStory(zoned, { step: 2 }).body)).toEqual([['z'], ['z']])
  expect(actorsOf(drawStory(zoned, { step: 2 }).body).sort()).toEqual(['b', 'c'])
})

test('renderer: a story with flows past WHOLE actors is a map: the whole of it in every flow, and the flow stands out', () => {
  const map = parseStory(flowing(WHOLE + 1))
  const second = map.flows![1].first
  const dimmed = (body: string) =>
    Array.from(body.matchAll(/<g opacity="0.2"><g class="token[^"]*" data-actor="(\w+)"/g), ([, id]) => id)
  // at the first step of the second flow: everyone, every plate and every route, and who has not taken part in this
  // flow yet dimmed with its name, the routes it has not used too. The two who take part stand in a ring
  const { body } = drawStory(map, { step: second })
  expect(actorsOf(body)).toHaveLength(WHOLE + 1)
  expect(dimmed(body).sort()).toEqual(
    actorsOf(body)
      .filter((id) => !['a10', 'a11'].includes(id))
      .sort(),
  )
  expect(body.match(/<g opacity="0.2"><g class="pill name"/g)).toHaveLength(WHOLE - 1)
  expect(body.match(/<path class="route"/g)).toHaveLength(WHOLE)
  expect(body.match(/<g opacity="0.2"><path class="route"/g)).toHaveLength(WHOLE - 1)
  const rings = Array.from(body.matchAll(/<ellipse class="ring" cx="([-\d.]+)" cy="([-\d.]+)"/g), ([, x, y]) => [
    +x,
    +y,
  ])
  expect(rings).toEqual(
    ['a10', 'a11'].map((id) =>
      drawStory(map, { step: second })
        .feet.get(id)!
        .map((v, i) => +(v + 2 * i).toFixed(1)),
    ),
  )
  expect(body).toContain('<style>\n.tritone-story-scene .ring{')
  // its next step: the first three of the flow are lit, and the ring is around the two of the step
  const next = drawStory(map, { step: second + 1 }).body
  expect(dimmed(next)).toHaveLength(WHOLE + 1 - 3)
  expect(next.match(/<ellipse class="ring"/g)).toHaveLength(2)
  // the frame is the same at every step, and so is where everybody stands
  expect(drawStory(map, { step: 0 }).viewBox).toBe(drawStory(map, { step: second }).viewBox)
  // A picture that loops has everyone from its first frame, each lit from the second it first takes part, as one
  // walk: nothing is dim at its end
  const loop = drawStory(map, { loop: true }).body
  expect(actorsOf(loop)).toHaveLength(WHOLE + 1)
  expect(loop).not.toContain('<g opacity="0.2">')
  // the actors that take part after the first step, their names, and the routes they use
  expect(loop.match(/values="0.2;0.2;1;1"/g)).toHaveLength((WHOLE - 1) * 3)
  // with every link nobody is dimmed, and every route is there in the ink
  const wired = drawStory(map, { step: second, links: true }).body
  expect(wired).not.toContain('opacity="0.2"')
  expect(actorsOf(wired)).toHaveLength(WHOLE + 1)
  expect(wired.match(/<path class="route"/g)).toHaveLength(WHOLE)
  // and a story of as many actors with no flow plays as it always did, with nobody dimmed and no ring
  const none = drawStory(parseStory(flowing(WHOLE + 1).replace(/\nflow \w+/g, '')), { step: second }).body
  expect(actorsOf(none)).toHaveLength(12)
  expect(none).not.toContain('opacity="0.2"')
  expect(none).not.toContain('class="ring"')
})

test('renderer: reduced motion draws the settled step, the loop plays them all for ever', () => {
  const story = parseStory(text)
  const still = drawStory(story, { step: 0, motion: false }).body
  expect(still).not.toContain('<animate')
  expect(still).toContain('get &#38; miss')
  const loop = renderStory(story, { loop: true })
  expect(loop).toContain('repeatCount="indefinite"')
  expect(loop).not.toContain('fill="freeze"')
  expect(loop).toContain('1/2 · First read')
  expect(loop).toContain('2/2 · Second read')
  expect(loop.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true)
  expect(loop).not.toContain('<script')
  expect(renderStory(story, { loop: true })).toBe(loop)
})

test('renderer: an image that is never played shows every actor, and brings its own paper', async () => {
  const late = parseStory(
    'story x\na(server)[A]\nb(database)[B]\nc(queue)[C]\nstep One\n  note a: hi\nstep Two\n  a -> b: go\n  b -> c: on',
  )
  const image = renderStory(late, { loop: true, paper: true })
  // what a viewer with no animation draws: the markup as it is, less what starts unseen
  const still = image.replace(/<g opacity="0">.*?<\/g>(?=<g|<\/svg>)/g, '')
  for (const actor of ['a', 'b', 'c']) expect(still).toContain(`data-actor="${actor}"`)
  // one that is played still brings an actor in with the step that first names it: that is the language
  expect(image).toMatch(/<g><animate[^>]*\/><g class="token k-\w+" data-actor="b"/)
  expect(still).toContain('2/2 · Two') // the last step is the one it shows
  expect(still).not.toContain('1/2 · One')
  expect(image).toContain('<rect class="paper" x="')
  // in a player the paper is the player's, and every part of a step still starts unseen
  const step = renderStory(late, { step: 1 })
  expect(step).not.toContain('class="paper"')
  expect(step).not.toContain('<g><animate')
  // what `render` returns stands on its own, so it has its paper, unless the page it goes in says it has one
  const source = 'story x\na(server)[A]\nb(database)[B]\nstep One\n  a -> b: go'
  expect(await story.render(source, {})).toContain('class="paper"')
  expect(await story.render(source, { step: 0 })).toContain('class="paper"')
  expect(await story.render(source, { paper: false })).not.toContain('class="paper"')
})

test('renderer: a story with actors only is a still picture', () => {
  const body = drawStory(parseStory('story x\na(server)[A]\nb(database)[B]')).body
  expect(body).toContain('>A<')
  expect(body).not.toContain('class="pkt')
})

test('moving an actor: every actor keeps its cell, a taken cell refuses, and the text takes the places', () => {
  const story = parseStory(text)
  const cells = Object.fromEntries(moveActor(story, 'you', [0, 2])!)
  // the staircase gave app, cache and you their cells; writing only one down would shift the others
  expect(cells).toEqual({ app: [0, 0], cache: [0, -1], db: [2, 0], you: [0, 2] })
  expect(moveActor(story, 'you', [2, 0])).toBeUndefined()
  expect(moveActor(story, 'you', [1, -1])).toBeUndefined()

  const placed = arrange(text, cells)
  // a place is added or replaced; the label, the comments and every other line stay as they were
  expect(placed).toContain('app(service)[App] at 0,0\n')
  expect(placed).toContain('db[The "main" DB] at 2,0\n')
  expect(placed).toContain('you(laptop)[You] at 0,2\n')
  expect(placed).toContain('  app -> cache: get & miss   %% trailing comment')
  expect(arrange('story x\n  a(server)[A at 9,9] at 1,1  %% here', { a: [3, -4] })).toBe(
    'story x\n  a(server)[A at 9,9] at 3,-4  %% here',
  )
  // an empty cell is of an actor with no place of its own: its `at` is taken out, and the text is what it was
  expect(arrange(placed, { app: [], cache: [], db: [2, 0], you: [] })).toBe(text)
  expect(arrange('story x\n  a(server)[A at 9,9] at 3,-4  %% here', { a: [] })).toBe(
    'story x\n  a(server)[A at 9,9]  %% here',
  )
  // drawn again, the story is the one the pointer left
  expect(Object.fromEntries(placeActors(parseStory(placed)))).toEqual(
    Object.fromEntries(Object.entries(cells).map(([id, [col, row]]) => [id, [col * CELL, row * CELL]])),
  )
})

test('the floor under a point of the screen is the point that was drawn there', () => {
  const [u, v] = floorAt(...iso(3.1, -6.2))
  expect(u).toBeCloseTo(3.1)
  expect(v).toBeCloseTo(-6.2)
})

// the sign-in of the issue that asked for zones: two environments, one with a third inside it, and an actor in none
const zoned = `story Signing in to a protected page
subtitle The browser never talks to AWS: the web server does.

you(laptop)[Browser]

zone app[Web platform] in sky
  web(server)[Next.js]
  api(gateway)[Platform API]
end

zone aws[AWS · eu-west-1] in amber
  cognito(lock)[Amazon Cognito]
  zone private[Private subnet]
    hook(chip)[Post-auth Lambda]
  end
end

step Ask for the page
  you -> web: GET /dashboard
  web -> cognito: is this session valid?

step Cognito runs its hook
  cognito -> hook: post-authentication
  hook --> cognito: claims
  cognito --> web: a token
  say The hook runs in the private subnet. Nothing outside AWS can call it.
`

test('parser: a zone is a block, every actor declared in it lives in it, and one zone may be in another', () => {
  const { zones, actors } = parseStory(zoned)
  expect(zones).toEqual([
    { id: 'app', label: 'Web platform', tone: 'sky' },
    { id: 'aws', label: 'AWS · eu-west-1', tone: 'amber' },
    { id: 'private', label: 'Private subnet', in: 'aws' },
  ])
  // an actor lives in the zone opened last; one declared outside every zone has none
  expect(actors.map((actor) => actor.zone)).toEqual([undefined, 'app', 'app', 'aws', 'private'])
  // with no label a zone is named by its id
  expect(parseStory('story x\nzone edge\n  cdn(cloud)\nend').zones).toEqual([{ id: 'edge', label: 'edge' }])
})

test('parser: the mistakes of a zone name their line, and so does the one the layout finds', () => {
  const said = (source: string) => {
    try {
      parseStory(source)
    } catch (error) {
      return error instanceof TritoneError ? `${error.line}: ${error.message}` : String(error)
    }
  }
  const open = 'story x\nzone aws[AWS] in amber\n  lambda(chip)\n'
  expect(said('story x\na(server)\nend')).toBe('3: Tritone: line 3: "end" closes a zone, and none is open')
  // a line that starts with `zone` or `end` is that statement, written wrong: no actor has either word for an id
  for (const wrong of ['zone', 'zone aws [AWS]', 'zone aws in', 'zone aws icon a:b:c'])
    expect(said(`story x\n${wrong}`)).toBe(
      '2: Tritone: line 2: write a zone as: zone <id>[Label] icon <name> in <colour>',
    )
  expect(said(`${open}end aws`)).toBe(
    '4: Tritone: line 4: "end" closes the zone opened last: write it alone on its line',
  )
  expect(said(`${open}`)).toBe('2: Tritone: line 2: the zone "aws" is never closed. Close it with: end')
  expect(said(`${open}step one`)).toBe(
    '4: Tritone: line 4: close the zone "aws" before the first step: a step is not in a zone',
  )
  // a statement of a step opens one, and the zone is still open there too; the one named is the one end closes
  expect(said(`${open}zone vpc\n  db(database)\nsay hi`)).toContain('line 6: close the zone "vpc" before the first')
  expect(said(`${open}end\naws(server)`)).toBe('5: Tritone: line 5: "aws" is declared twice')
  expect(said(`${open}end\nzone lambda\nend`)).toContain('line 5: "lambda" is declared twice')
  expect(said(`${open}end\nlambda -> aws: hi`)).toBe(
    '5: Tritone: line 5: "lambda" is in the zone "aws": a message to a zone comes from outside it',
  )
  expect(said(`${open}end\nnote aws: hi`)).toContain('line 5: "aws" is a zone: a note is pinned on an actor')
  expect(said(`${open}end\npop aws: 🎉`)).toContain('line 5: "aws" is a zone: what springs up stands over an actor')
  expect(said('story x\nzone aws in red\nend')).toContain('line 2: "red" is not a colour. Write one of: sky,')
  // Found by the layout, said on the line that declares the one to move: an actor placed on a zone it is not in,
  // and a zone whose actors take its plate onto another one
  const placed = 'story x\nzone aws\n  a(server) at 0,0\n  b(server) at 2,0\nend\n'
  expect(said(`${placed}cache(cache) at 1,0`)).toBe(
    '6: Tritone: line 6: "cache" stands on the zone "aws", which it is not in. Move it with at, or declare it in the zone',
  )
  expect(said(`${placed}zone app\n  c(server) at 1,-2\n  d(server) at 1,2\nend`)).toBe(
    '6: Tritone: line 6: the zone "app" lies on the zone "aws", which it is not in. Move its actors with at, or open it in the zone',
  )
  // and the places the layout chooses itself break nothing
  expect(said(zoned)).toBeUndefined()
})

/**
 * Whether the zones of a story hold where its actors stand: every actor of a zone stands on its plate, and no
 * other actor does; and two plates are one inside the other, or apart with floor between them. Read from the
 * rectangles the layout gives, not from `misplaced`, which says the same thing for the parser.
 */
const keeps = (told: Story) => {
  const placed = placeActors(told)
  const rects = plates(told, placed)
  const zones = new Map(told.zones.map((zone) => [zone.id, zone]))
  const inside = (outer: string, zone?: string): boolean =>
    !!zone && (zone === outer || inside(outer, zones.get(zone)!.in))
  const wrong: string[] = []
  for (const zone of told.zones) {
    const [c0, r0, c1, r1] = rects.get(zone.id)!
    for (const actor of told.actors) {
      const [col, row] = placed.get(actor.id)!.map((value) => Math.round(value / CELL))
      // one of the zone well inside its edge, any other off it, not even on the edge
      const member = inside(zone.id, actor.zone)
      const on = member
        ? col > c0 && col < c1 && row > r0 && row < r1
        : col >= c0 && col <= c1 && row >= r0 && row <= r1
      if (on !== member) wrong.push(`${actor.id} ${on ? 'on' : 'off'} ${zone.id}`)
    }
    for (const other of told.zones) {
      if (other === zone) continue
      const [d0, s0, d1, s1] = rects.get(other.id)!
      // one in the other is inside it, with floor of the outer one all around; otherwise the two are apart
      const held = inside(other.id, zone.id) ? c0 > d0 && r0 > s0 && c1 < d1 && r1 < s1 : true
      const apart = inside(other.id, zone.id) || inside(zone.id, other.id) || c1 < d0 || d1 < c0 || r1 < s0 || s1 < r0
      if (!held || !apart) wrong.push(`${zone.id} on ${other.id}`)
    }
  }
  return wrong
}

test('layout: zones on a row, zones in zones, and floors of every shape keep their plates', () => {
  // a row of zones, one of them in a staircase of its own: each plate around its actors, none on another
  const row = parseStory(
    'story x\nzone a\n  a0(server)\n  a1(server)\nend\nzone b\n  b0(server)\nend\nfree(user)\nzone c\n  c0(server)\n  c1(server)\nend\nzone d\n  d0(server)\nend',
  )
  expect(keeps(row)).toEqual([])
  // three deep, and the sign-in of two zones with one inside the second
  const deep = parseStory(
    'story x\nzone a\n  zone b\n    zone c\n      c0(server)\n    end\n    b0(server)\n  end\n  a0(server)\nend',
  )
  expect(keeps(deep)).toEqual([])
  expect(keeps(parseStory(zoned))).toEqual([])
  // And 40 floors, each from the one before it with no randomness in the test: up to 14 actors, zones opened and
  // closed among them, up to three deep, none of them with `at`
  let seed = 11
  const next = (below: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % below
  }
  let deepest = 0
  for (let floor = 0; floor < 40; floor++) {
    const lines: string[] = []
    let depth = 0
    for (let i = 0, count = 3 + next(12); i < count; i++) {
      const roll = next(6)
      if (roll === 0 && depth) lines.push(`${'  '.repeat(--depth)}end`)
      else if (roll < 3 && depth < 3) lines.push(`${'  '.repeat(depth++)}zone z${i}`)
      deepest = Math.max(deepest, depth)
      lines.push(`${'  '.repeat(depth)}a${i}(server)`)
    }
    while (depth) lines.push(`${'  '.repeat(--depth)}end`)
    const told = parseStory(`story x\n${lines.join('\n')}`)
    expect([floor, keeps(told)]).toEqual([floor, []])
    // what the layout keeps, `misplaced` finds kept, and the same text is the same picture
    expect([floor, misplaced(told, placeActors(told))]).toEqual([floor, undefined])
    expect(renderStory(told)).toBe(renderStory(parseStory(`story x\n${lines.join('\n')}`)))
  }
  expect(deepest).toBe(3)
})

test('layout: a story with no zone stands where it stood, and a zone leaves floor where it opens or closes', () => {
  // with no zone, the staircase it always was
  const plain = parseStory('story x\na(server)\nb(server)\nc(server)')
  const zonedToo = parseStory('story x\na(server)\nzone z\n  b(server)\nend\nc(server)')
  const cells = (told: Story) => [...placeActors(told).values()].map(([u, v]) => [u / CELL, v / CELL].map(Math.round))
  expect(cells(plain)).toEqual([
    [0, 0],
    [0, -1],
    [1, -1],
  ])
  // A step is left empty on each side of the zone: on screen an actor stands one step further from the corner of a
  // plate than from a neighbour, so its shadow is clear of it
  expect(cells(zonedToo)).toEqual([
    [0, 0],
    [1, -1],
    [2, -2],
  ])
  // a plate reaches half a cell past its actors, and past a plate in it: first column and row, then last ones
  expect(Object.fromEntries(plates(parseStory(zoned), placeActors(parseStory(zoned))))).toEqual({
    app: [0.5, -2.5, 1.5, -0.5],
    private: [2.5, 0.5, 3.5, 1.5],
    aws: [1.5, 0, 4, 2.5],
  })
})

test('moving an actor in a zone: it stays on its plate or the cell is refused, and the text takes the places', () => {
  const told = parseStory(zoned)
  const at = (id: string) =>
    placeActors(told)
      .get(id)!
      .map((value) => Math.round(value / CELL))
  const [col, row] = at('web')
  // onto a cell of the plate of the other zone: refused
  expect(moveActor(told, 'web', at('cognito').map((value, i) => value + [1, 0][i]) as [number, number])).toBeUndefined()
  // the browser, in no zone, onto a cell of the plate of AWS that nobody stands on: refused
  expect(moveActor(told, 'you', [2, 1])).toBeUndefined()
  // A cell of its own plate, or one that takes the plate along with it onto open floor, is a place: every actor is
  // given its cell, and the story told with them stands there
  const cells = moveActor(told, 'web', [col - 1, row])!
  expect(cells.get('web')).toEqual([col - 1, row])
  const moved = arrange(zoned, Object.fromEntries(cells))
  // the line of an actor in a zone keeps its indentation; the lines of zone and end are as they were
  expect(moved).toContain(`\n  web(server)[Next.js] at ${col - 1},${row}\n`)
  expect(moved.split('\n').filter((line) => /^\s*(zone|end)\b/.test(line))).toEqual(
    zoned.split('\n').filter((line) => /^\s*(zone|end)\b/.test(line)),
  )
  expect(Object.fromEntries(placeActors(parseStory(moved)))).toEqual(
    Object.fromEntries([...cells].map(([id, [c, r]]) => [id, [c * CELL, r * CELL]])),
  )
  // and with no place of their own the actors give the text back to the byte
  expect(arrange(moved, Object.fromEntries(told.actors.map((actor) => [actor.id, []])))).toBe(zoned)
  expect(arrange(zoned, Object.fromEntries(told.actors.map((actor) => [actor.id, []])))).toBe(zoned)
})

test('renderer: a zone is a plate under the routes and the shapes, with its title over them', () => {
  const told = parseStory(zoned)
  // the second step, where the three are on the stage: see the test after the next
  for (const view of [{ step: 1 }, { step: 1, motion: false }, { loop: true }, { step: 1, labels: 1.6 }]) {
    const { body, viewBox } = drawStory(told, view)
    // an outer plate before the ones in it, all of them on the floor and before every route and every shape, each
    // saying which zone it is
    const plates = Array.from(
      body.matchAll(/<path class="plate( k-\w+)?" data-zone="([\w-]+)" d="M([^"]+)Z"\/>/g),
      ([, tone, zone, d]) => ({ tone, zone, corners: d.split('L').map((point) => point.split(',').map(Number)) }),
    )
    // a picture that loops has each size a plate takes, one after the other: see the test after the next
    expect(plates.map(({ tone, zone }) => `${zone}${tone ?? ''}`)).toEqual(
      view.loop ? ['app k-sky', 'aws k-amber', 'aws k-amber', 'private'] : ['app k-sky', 'aws k-amber', 'private'],
    )
    expect(body.indexOf('class="floor"')).toBeLessThan(body.indexOf('class="plate'))
    expect(body.lastIndexOf('class="plate')).toBeLessThan(body.indexOf('class="route'))
    expect(body.lastIndexOf('class="plate')).toBeLessThan(body.indexOf('class="token'))
    // The title of each zone is a label, written after every route, on a patch in the colour of its zone. At the
    // drawing's own size it stands under the corner of its plate nearest the eye, or a row under it where the name of
    // an actor stands at that corner, and the frame holds it and every plate; larger, as a canvas may write it, it
    // makes room for the names
    const titles = pills(body).filter((label) => label.cls === 'zone')
    expect(titles.map((title) => title.label)).toEqual(
      view.loop
        ? ['Web platform', 'AWS · eu-west-1', 'AWS · eu-west-1', 'Private subnet']
        : ['Web platform', 'AWS · eu-west-1', 'Private subnet'],
    )
    expect(body.lastIndexOf('class="route')).toBeLessThan(body.indexOf('class="pill zone'))
    expect(body).toContain('<rect class="k-amber" ')
    const [x, y, w, h] = viewBox.split(' ').map(Number)
    for (const [i, { corners }] of view.labels || view.loop ? [] : plates.entries()) {
      const [front, title] = [corners[2], titles[i]]
      const down = Number((title.y - front[1] - 15).toFixed(1))
      expect([i, title.x, down === 0 || down === 26]).toEqual([i, front[0], true])
      const inside = corners.every(([cx, cy]) => cx > x && cx < x + w && cy > y && cy < y + h)
      expect([i, inside, title.y + title.h / 2 < y + h, title.x + title.w / 2 < x + w]).toEqual([i, true, true, true])
    }
    // and no label lies over another, titles and names among them, in a step: a loop shows the steps one by one
    const labels = view.loop ? [] : pills(body)
    for (const [i, a] of labels.entries()) {
      for (const b of labels.slice(i + 1)) {
        const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= (a.h + b.h) / 2
        expect([a.label, b.label, apart]).toEqual([a.label, b.label, true])
      }
    }
  }
  // the rules of the plates come with the zones, and a story with none is drawn as it was before them
  expect(renderStory(told)).toContain('.plate{')
  const plain = renderStory(parseStory('story x\na(server)\nb(server)\nstep s\n  a -> b: go'))
  expect(plain).not.toContain('plate')
  expect(plain).not.toContain('zone')
})

test('renderer: a zone with no name, as a box of Mermaid may be, has its plate and no title, on the floor and flat', () => {
  // a zone of the language is named with its id at least: a story read from Mermaid may have one with no name
  const told = parseStory(zoned)
  told.zones.find((zone) => zone.id === 'app')!.label = ''
  for (const seen of [isometric, flat(tools)]) {
    for (const view of [{ loop: true }, { step: 1, motion: false }]) {
      const svg = renderStory(told, view, seen.draw(told, view))
      const plates = Array.from(svg.matchAll(/class="plate[^"]*" data-zone="([\w-]+)"/g), ([, id]) => id)
      // (on a map the title of a zone in a zone says so, `inner`, for a canvas to leave it out from far)
      const titles = Array.from(svg.matchAll(/<g class="pill zone(?: inner)?" data-zone="([\w-]+)"/g), ([, id]) => id)
      // on the floor a picture that loops has each size a plate takes, and its title by each
      const grows = seen === isometric && 'loop' in view
      expect([plates, titles]).toEqual([
        grows ? ['app', 'aws', 'aws', 'private'] : ['app', 'aws', 'private'],
        grows ? ['aws', 'aws', 'private'] : ['aws', 'private'],
      ])
    }
  }
})

/** The zones whose plate a drawing shows, then those whose title it shows, each in the order it is written. */
const zonesOf = (body: string) => [
  Array.from(body.matchAll(/<path class="plate[^"]*" data-zone="([\w-]+)"/g), ([, id]) => id),
  Array.from(body.matchAll(/<g class="pill zone" data-zone="([\w-]+)"/g), ([, id]) => id),
]

test('renderer: a zone comes on the stage with the first of its actors, its own or those of a zone in it, and stays', () => {
  const told = parseStory(zoned)
  // The Lambda of the private subnet takes part from the second step. At the first nothing stands on its plate, which
  // is not drawn, and neither is its title: as a step plays, settled, with labels of another size, under Motion
  for (const view of [{}, { motion: false }, { labels: 1.6 }, { filmed: true }]) {
    expect(zonesOf(drawStory(told, { ...view, step: 0 }).body)).toEqual([
      ['app', 'aws'],
      ['app', 'aws'],
    ])
    expect(zonesOf(drawStory(told, { ...view, step: 1 }).body)).toEqual([
      ['app', 'aws', 'private'],
      ['app', 'aws', 'private'],
    ])
    // and the frame is the same at both steps
    expect(drawStory(told, { ...view, step: 0 }).viewBox).toBe(drawStory(told, { ...view, step: 1 }).viewBox)
  }
  // A picture that loops shows its plate and its title from the Lambda's second, as it shows the Lambda, and keeps the
  // three to its end: they are there before any animation. The other two zones are there from its first frame
  const loop = drawStory(told, { loop: true }).body
  const fades = [
    '<path class="plate" data-zone="private"',
    '<g class="pill zone" data-zone="private"',
    '<g class="token k-\\w+" data-actor="hook"',
  ].map((part) => new RegExp(`<g><animate attributeName="opacity" ([^>]*)/>${part}`).exec(loop)?.[1])
  expect(fades[2]).toContain('values="0;0;1;1;1;1"')
  expect(fades).toEqual([fades[2], fades[2], fades[2]])
  // each of them as large as who stands on it: the plate of AWS around Cognito until the Lambda comes, which is gone
  // before the last frame, then the whole one, which stays, and its title by each
  expect(loop).toMatch(
    /<rect class="floor"[^>]*\/><path class="plate k-sky" data-zone="app"[^>]*\/><g opacity="0"><animate [^>]*\/><path class="plate k-amber" data-zone="aws" d="([^"]+)"\/><\/g><g><animate [^>]*\/><path class="plate k-amber" data-zone="aws" d="(?!\1")/,
  )
  expect(zonesOf(loop)).toEqual([
    ['app', 'aws', 'aws', 'private'],
    ['app', 'aws', 'aws', 'private'],
  ])
  // A step has each plate once, as large as that step has it: the plate of AWS is a cell around Cognito at the first
  // step and holds the private subnet from the second, with its title under the corner it then has. With every link
  // everyone is on the stage, and every plate is whole from the first step
  const sized = (view: Parameters<typeof drawStory>[1]) =>
    Object.fromEntries(
      Array.from(drawStory(told, view).body.matchAll(/data-zone="([\w-]+)" d="M([^"]+)Z"/g), ([, id, d]) => [id, d]),
    )
  const [early, late, linked] = [sized({ step: 0 }), sized({ step: 1 }), sized({ step: 0, links: true })]
  expect([early.app === late.app, early.aws === late.aws, linked.aws === late.aws]).toEqual([true, false, true])
  const span = (d: string) => Math.max(...d.split('L').map((point) => Number(point.split(',')[1])))
  expect(span(early.aws)).toBeLessThan(span(late.aws))
  // a zone whose actors all take part in the first step is in the first drawing, and from the first frame of a loop
  const first = parseStory(
    'story x\nzone z[Z]\n  a(server)\n  b(server)\nend\nstep One\n  a -> b: hi\nstep Two\n  b --> a: ok',
  )
  expect(zonesOf(drawStory(first, { step: 0 }).body)).toEqual([['z'], ['z']])
  const still = drawStory(first, { loop: true }).body
  expect(still).toMatch(/<rect class="floor"[^>]*\/><path class="plate" data-zone="z"/)
  expect(still).toContain('</g><g class="pill zone" data-zone="z"')
  // So is one with an actor that takes part in no step, which is there from the start too: the other actor of the
  // first zone comes at the second step, and the only one of the second never
  const idle = parseStory(
    'story x\na(server)\nzone y[Y]\n  b(server)\n  c(server)\nend\nzone z[Z]\n  d(server)\nend\nstep One\n  note a: hi\nstep Two\n  a -> c: hi',
  )
  expect(zonesOf(drawStory(idle, { step: 0 }).body)).toEqual([
    ['y', 'z'],
    ['y', 'z'],
  ])
  // Zones in zones. An outer zone comes with the first actor it holds, in a zone in it or not, and a zone in it comes
  // with its own: Outer comes at the first step with c, Inner at the second with b. Around holds only Inside, and comes
  // with it at the second step, with d
  const nested = parseStory(`story x
a(server)
zone outer[Outer]
  zone inner[Inner]
    b(server)
  end
  c(server)
end
zone around[Around]
  zone inside[Inside]
    d(server)
  end
end
step One
  a -> c: hi
step Two
  c -> b: on
  and a -> d: on`)
  expect(zonesOf(drawStory(nested, { step: 0 }).body)).toEqual([['outer'], ['outer']])
  expect(zonesOf(drawStory(nested, { step: 1 }).body)).toEqual([
    ['outer', 'inner', 'around', 'inside'],
    ['outer', 'inner', 'around', 'inside'],
  ])
})

test('renderer: the title of a zone that has not come takes no room from the labels of a step, as its actors take none', () => {
  // c stands between a and b, alone in its zone, and comes at the second step. At the first the route of a and b goes
  // around its cell, and the label of that route stands where the title of the zone stands from the second step on
  const told = parseStory(
    'story x\na(server)\nzone z[Private subnet]\n  c(chip)\nend\nb(server)\nstep One\n  a -> b: a long label here\nstep Two\n  b -> c: on',
  )
  for (const labels of [1.2, 1.6, 2]) {
    const moved = (links: boolean) =>
      /<g class="pill message goes k-sky" style="[^"]*;transform:translate\(([-\d.]+)px,([-\d.]+)px\)"/
        .exec(drawStory(told, { step: 0, labels, links }).body)
        ?.slice(1)
    // It stands over the turn of its route, between its two legs, the nearest place beside its line: it went no
    // further for a title that is not on the stage
    expect([labels, moved(false)]).toEqual([labels, ['0.0', '-39.0']])
    // With every link the zone is on the stage from the first step, and its title is where the label stood: the label
    // makes room for it
    expect([labels, moved(true)]).toEqual([labels, ['0.0', '52.0']])
  }
})

test('renderer: the title of a zone in another keeps the corner of its plate, and the title of the outer zone makes room', () => {
  // crm stands at the corner of services nearest the eye, so the two titles meet there; content is at the far end
  const told = parseStory(`story Two titles at one corner
zone services[Integrated services] in coral
  zone content[Content and search]
    courses(book)[Course catalogue] at 0,0
    search(service)[Search] at 0,1
  end
  zone crm[Billing, CRM and analysis]
    sources(cloud)[Public sources] at 7,0
    mail(mail)[Mail] at 8,0
    leads(service)[Leads] at 9,0
    hooks(service)[Webhooks] at 7,1
    charts(chart)[Charts] at 8,1
    analytics(server)[Analytics] at 9,1
  end
end
step A lead is written
  mail -> leads: a new contact`)
  // at the drawing's own size, and twice as large, as a canvas on a phone writes them
  for (const size of [1, 2]) {
    const { body } = drawStory(told, { labels: size })
    const corners = new Map(
      Array.from(body.matchAll(/<path class="plate[^"]*" data-zone="([\w-]+)" d="M([^"]+)Z"\/>/g), ([, zone, d]) => [
        zone,
        d.split('L')[2].split(',').map(Number),
      ]),
    )
    const titles = new Map(
      pills(body)
        .filter(({ cls }) => cls === 'zone')
        .map((title, i) => [told.zones[i].id, title]),
    )
    // how far each title went from its own place, under the corner of its plate, in units of the drawing
    const [inner, outer] = ['crm', 'services'].map((zone) => {
      const [[x, y], title] = [corners.get(zone)!, titles.get(zone)!]
      return { x: title.x - x, y: title.y - (y + 15 * size), title }
    })
    // The inner title stands under its corner, at most half a row lower, where a name it meets leaves it; before, at
    // twice the size, it was sent 148 units of a label to the side. The outer one is the one that made room: under it
    expect([size, inner.x]).toEqual([size, 0])
    expect(inner.y).toBeGreaterThanOrEqual(0)
    expect(inner.y).toBeLessThanOrEqual(13 * size)
    expect(outer.x).toBeCloseTo(0, 1)
    expect(inner.title.y + inner.title.h / 2).toBeLessThanOrEqual(outer.title.y - outer.title.h / 2)
    // at the drawing's own size no title moves, as before
    if (size === 1) expect([inner.y, outer.y]).toEqual([0, 0])
  }
})

test('camera: a shot holds who takes part, and no plate or title of a zone that is not theirs', () => {
  const told = parseStory(
    'story x\na(server)\nb(server)\nzone far[Far away]\n  c(server) at 6,6\nend\nstep s\n  a -> b: hi',
  )
  const { play, body } = drawStory(told, { step: 0, filmed: true })
  const title = pills(body).find((label) => label.cls === 'zone')!
  const [x, y, w, h] = play.group
  expect(title.x > x && title.x < x + w && title.y > y && title.y < y + h).toBe(false)
  expect(play.group).toEqual(
    drawStory(parseStory('story x\na(server)\nb(server)\nstep s\n  a -> b: hi'), { step: 0, filmed: true }).play.group,
  )
})

// The icons a page found, as `findIcons` hands them to the renderer, by the name a story writes: one drawn in lines,
// in `currentColor`, and two marks in colours of their own, whose gradients are both called `a` in their pack. The
// second uses a shape of its own by its id, `b`
const found = (id: string, body: string): [string, FoundIcon] => [
  id.split(':')[1],
  { id, body, width: 24, height: 24, left: 0, top: 0 },
]
const icons = new Map([
  found('test:globe', '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor"/>'),
  found(
    'test:prism',
    '<defs><linearGradient id="a"><stop stop-color="#8b5cf6"/></linearGradient></defs><path fill="url(#a)" d="M12 2 22 22H2z"/>',
  ),
  found(
    'test:dawn',
    '<defs><linearGradient id="a"><stop stop-color="#f59e0b"/></linearGradient><circle id="b" cx="12" cy="12" r="10"/></defs><use href="#b" fill="url(#a)"/>',
  ),
])

test('parser: an actor and a zone name an icon before `in` and `at`, and arrange leaves the clause where it is', () => {
  const source = `story x
zone aws[AWS · eu-west-1] icon aws in amber
  fn(aws-lambda)[Resize function]
  files(storage)[Uploads] icon aws-s3
end
zone edge icon lucide:cloud
  cdn(cloud)
end
db(database)[Orders DB] icon postgres in sky at 9,1
web[Web] icon lucide:globe at 9,3`
  const told = parseStory(source)
  expect(told.zones).toEqual([
    { id: 'aws', label: 'AWS · eu-west-1', icon: 'aws', tone: 'amber' },
    { id: 'edge', label: 'edge', icon: 'lucide:cloud' },
  ])
  expect(told.actors).toEqual([
    { id: 'fn', kind: 'aws-lambda', label: 'Resize function', zone: 'aws' },
    { id: 'files', kind: 'storage', label: 'Uploads', icon: 'aws-s3', zone: 'aws' },
    { id: 'cdn', kind: 'cloud', label: 'cdn', zone: 'edge' },
    { id: 'db', kind: 'database', label: 'Orders DB', icon: 'postgres', tone: 'sky', at: [9, 1] },
    { id: 'web', kind: 'service', label: 'Web', icon: 'lucide:globe', at: [9, 3] },
  ])
  // what may be drawn as an icon: every clause, and a kind no kind has the name of
  expect(iconNames(told)).toEqual(['aws-lambda', 'aws-s3', 'postgres', 'lucide:globe', 'aws', 'lucide:cloud'])
  // a place is written after the clause, or taken out, and the lines of the zones stay as they are
  const placed = arrange(source, { db: [9, 2], web: [], files: [3, 3] })
  expect(placed).toContain('\n  files(storage)[Uploads] icon aws-s3 at 3,3\n')
  expect(placed).toContain('\ndb(database)[Orders DB] icon postgres in sky at 9,2\nweb[Web] icon lucide:globe')
  expect(placed.split('\n').filter((line) => /^\s*(zone|end)\b/.test(line))).toEqual(
    source.split('\n').filter((line) => /^\s*(zone|end)\b/.test(line)),
  )
  expect(arrange(placed, { db: [9, 1], web: [9, 3], files: [] })).toBe(source)
  // A name is written as an id is, or as `pack:name`, and the clause comes before the colour: written another way it
  // is no clause, and the line says so
  for (const line of ['a(server) icon', 'a(server) icon <b>', 'a(server) icon a:b:c', 'a(server) in sky icon x']) {
    expect(() => parseStory(`story x\n${line}`)).toThrow(`line 2: cannot read "${line}"`)
  }
})

test('renderer: an icon is a badge on the shape of a kind, and stands on a card where the kind is its name', () => {
  const told = parseStory('story x\na(server)[A] icon globe\nb(prism)[B]\nc(dawn)[C] icon globe')
  const { body } = drawStory(told, { icons })
  const tokens = body.split('<g class="token ').slice(1)
  const [a, b, c] = ['a', 'b', 'c'].map((id) => tokens.find((token) => token.includes(`data-actor="${id}"`))!)
  // A badge is a round plate at the upper right of the shape, after the shape and apart from it, with the icon over
  // it: the paper under one drawn in lines, a plate light in both themes under a mark
  const badge =
    /<g class="badge"><circle class="back( own)?" cx="[-\d.]+" cy="[-\d.]+" r="12"\/><use class="icon" href="#tritone-icon-test:globe" x="[-\d.]+" y="[-\d.]+" width="16.0" height="16.0"\/><\/g><\/g>/
  expect(a).toMatch(badge)
  expect(badge.exec(a)![1]).toBeUndefined()
  expect(c).toMatch(badge)
  // A kind that is the name of an icon is a plinth, with a card on it that faces the reader: a part of the shape,
  // drawn under it once more as its contour. The icon is on the card, after the shape. A mark has a light card
  for (const [token, name] of [
    [b, 'prism'],
    [c, 'dawn'],
  ]) {
    expect(token).toStartWith('k-sky"')
    expect(token.match(/<polygon class="back own" points="[^"]+"\/>/g)).toHaveLength(2)
    expect(token).toMatch(
      new RegExp(
        `<polygon class="back own" [^>]+/></g><use class="icon" href="#tritone-icon-test:${name}" [^>]+ width="27.0" height="27.0"/>`,
      ),
    )
  }
  // with no pack that has the name, the kind is a service, as it was
  expect(drawStory(parseStory('story x\nb(prism)[B]')).body).toBe(drawStory(parseStory('story x\nb(service)[B]')).body)
})

test('renderer: the box of a shape that wears an icon is the box of the shape, and the badge stands inside it', () => {
  const written = (clause: string) =>
    `story x\na(server)[A]${clause}\nb(database)[B]${clause}\nc(user)[Some long name]${clause}\nstep s\n  a -> b: go\n  b -> c: on\n  note c: here`
  const plain = drawStory(parseStory(written('')), { step: 0 })
  for (const labels of [undefined, 1.6]) {
    const worn = drawStory(parseStory(written(' icon prism')), { step: 0, icons, labels })
    const bare = labels ? drawStory(parseStory(written('')), { step: 0, labels }) : plain
    // every label, the frame and what a camera is told are those of the story with no icon
    expect([labels, pills(worn.body)]).toEqual([labels, pills(bare.body)])
    expect([worn.viewBox, worn.play]).toEqual([bare.viewBox, bare.play])
  }
  // and the plate of each badge is inside the box a label keeps clear of: its upper right corner
  const { body } = drawStory(parseStory(written(' icon globe')), { step: 0, icons })
  for (const shape of shapesOf(plain.body)) {
    const [cx, cy] = new RegExp(`data-actor="${shape.id}">.*?<circle class="back" cx="([-\\d.]+)" cy="([-\\d.]+)"`)
      .exec(body)!
      .slice(1)
      .map(Number)
    expect([shape.id, cx + 12, cy - 12]).toEqual([
      shape.id,
      Number(shape.right.toFixed(1)),
      Number(shape.top.toFixed(1)),
    ])
  }
})

test('renderer: each icon is written once, with ids of its own, and nothing of its name but through esc', async () => {
  const told = parseStory(
    'story x\nzone z[Zone] icon globe\n  a(server) icon globe\n  b(database) icon globe\nend\nc(prism)[C] icon globe\nd(dawn)[D]',
  )
  const { body } = drawStory(told, { icons })
  // In the <defs> of the drawing, which end before its floor (a mark may have <defs> of its own): once for three
  // actors and a zone that wear it, and used from there
  const defs = body.slice(0, body.indexOf('</defs><rect class="floor"'))
  expect(defs.match(/<symbol /g)).toHaveLength(3)
  expect(defs).toContain(
    '<symbol id="tritone-icon-test:globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor"/></symbol>',
  )
  expect(body.match(/href="#tritone-icon-test:globe"/g)).toHaveLength(4)
  expect(body.slice(defs.length)).not.toContain('<symbol')
  // The gradients of the two marks are both `a` in their pack: in the drawing each is named after its icon, and
  // each mark is painted with its own
  for (const name of ['prism', 'dawn']) {
    expect(defs).toContain(`<linearGradient id="tritone-icon-test:${name}:a">`)
    expect(defs).toContain(`fill="url(#tritone-icon-test:${name}:a)"`)
  }
  // and a reference by `href` is renamed as one by `url()` is
  expect(defs).toContain('<circle id="tritone-icon-test:dawn:b" ')
  expect(defs).toContain('<use href="#tritone-icon-test:dawn:b" ')
  expect(defs).not.toMatch(/"[ab]"|#[ab][")]/)
  // a pack the page registered under a prefix with odd characters in it is still written through esc
  const odd = new Map([found('a"><b:globe', '<path/>')])
  const escaped = drawStory(parseStory('story x\na(server) icon globe'), { icons: odd }).body
  expect(escaped).toContain(`<symbol id="tritone-icon-${esc('a"><b')}:globe"`)
  expect(escaped).toContain(`href="#tritone-icon-${esc('a"><b')}:globe"`)
  expect(escaped).not.toContain('"><b')
  // A name a stranger writes is only looked up: one that every object has as a property names no icon and no kind,
  // and the story is the one with a service
  for (const name of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    const hostile = parseStory(`story x\na(${name})[A] icon ${name}`)
    const icons = await findIcons(iconNames(hostile))
    expect([name, icons.size]).toEqual([name, 0])
    expect(renderStory(hostile, { icons })).toBe(renderStory(parseStory('story x\na(service)[A]')))
  }
})

test('renderer: the icon of a zone stands before the words of its title, in its box, and a name nobody has is the title alone', () => {
  const titled = (clause: string) => `story x\nzone aws[AWS · eu-west-1]${clause} in amber\n  a(server)[A]\nend`
  const { body } = drawStory(parseStory(titled(' icon prism')), { icons })
  const [title] = pills(body).filter((label) => label.cls === 'zone')
  // as wide as its words, its icon as tall as they are, and a gap of 5 between the two
  expect(title).toMatchObject({ label: 'AWS · eu-west-1', w: Number((15 * 7.3 + 22 + 12 + 5).toFixed(1)) })
  // The icon is the first thing in the box, upright, the words moved over by the room it takes. A mark has a plate
  // of its own under it, 2 wider all around: the patch of a title is dark in the light theme
  expect(body).toMatch(
    /<g class="pill zone" [^>]+><rect class="drop" [^>]+\/><rect class="k-amber" x="(-[\d.]+)" [^>]+\/><rect class="back own" x="([-\d.]+)" y="-8.5" width="16.0" height="16" rx="3"\/><use class="icon" href="#tritone-icon-test:prism" x="([-\d.]+)" y="-6.5" width="12.0" height="12.0"\/><text y="4" x="8.5">AWS · eu-west-1<\/text><\/g>/,
  )
  const [left, plate, icon] =
    /<rect class="k-amber" x="(-[\d.]+)".*?<rect class="back own" x="([-\d.]+)".*? x="([-\d.]+)"/
      .exec(body)!
      .slice(1)
      .map(Number)
  expect([plate - left, icon - left]).toEqual([9, 11])
  // one drawn in lines has none: it takes the colour of the words
  const lined = drawStory(parseStory(titled(' icon globe')), { icons }).body
  expect(lined).toContain('<use class="icon" href="#tritone-icon-test:globe"')
  expect(lined).not.toContain('class="back')
  // the same text whose icon no pack has is the title of a zone with none, to the byte
  expect(renderStory(parseStory(titled(' icon nobody')), { icons: new Map() })).toBe(
    renderStory(parseStory(titled(''))),
  )
  expect(renderStory(parseStory(titled(''))).match(/icon|<symbol|<use/)).toBeNull()
})

test('renderer: a story with no icon is drawn as it was before there were icons', () => {
  for (const told of [parseStory(text), parseStory(zoned), dense]) {
    expect(iconNames(told)).toEqual([])
    // nothing of an icon is in it, nor the rules of icons, and a page that found none changes nothing
    const drawn = renderStory(told, { loop: true, paper: true })
    expect(drawn.match(/icon|<symbol|<use|class="back/)).toBeNull()
    expect(renderStory(told, { loop: true, paper: true, icons: new Map() })).toBe(drawn)
  }
  // and the rules of icons come with an icon
  expect(renderStory(parseStory('story x\na(server) icon globe'), { icons })).toContain('.back{')
})

// The story of the issue that asked for a message to a zone: a release goes to the whole of production, and production
// answers. Nobody in it takes part in that step, and the web app comes with the step that names it
const release = `story Shipping a release

dev(laptop)[Developer]
ci(service)[CI]

zone prod[Production] in amber
  web(server)[Web app]
  db(database)[Orders DB]
end

step Push
  dev -> ci: git push

step Deploy
  ci -> prod: deploy v2
  prod --> ci: live
  say The release goes to the whole environment: every service in it is replaced.

step Check
  ci -> web: GET /health
  web --> ci: 200
`

test('parser: one end of a message may be a zone, the other an actor outside it, and every other way is a mistake', () => {
  const said = (source: string) => {
    try {
      parseStory(source)
    } catch (error) {
      return error instanceof TritoneError ? `${error.line}: ${error.message}` : String(error)
    }
  }
  // the two directions, and `and`, `if` and `else` before either, as before any message
  expect(parseStory(release).steps[1].messages).toEqual([
    { from: 'ci', to: 'prod', kind: 'goes', label: 'deploy v2' },
    { from: 'prod', to: 'ci', kind: 'returns', label: 'live' },
  ])
  const more = `${release}step More\n  ci -> web: a\n  and ci -> prod: b\n  if prod --> dev: c\n  else dev <-> prod: d`
  expect(parseStory(more).steps[3].messages).toEqual([
    { from: 'ci', to: 'web', kind: 'goes', label: 'a' },
    { from: 'ci', to: 'prod', kind: 'goes', label: 'b', with: true },
    { from: 'prod', to: 'dev', kind: 'yes', label: 'c' },
    { from: 'dev', to: 'prod', kind: 'no', label: 'd', with: true },
  ])
  // An actor of a zone around it is outside it: Cognito, in AWS, writes to the private subnet in AWS, and the subnet
  // answers it. The Lambda in the subnet is in AWS too, at any depth, and a message between the two is a mistake, either
  // way. So is one between two zones, and a note on a zone. The lines are added to the last step of the sign-in
  expect(said(`${zoned}  cognito -> private: rotate the keys\n  private --> cognito: rotated`)).toBeUndefined()
  expect(said(`${zoned}  hook -> aws: hi`)).toBe(
    '27: Tritone: line 27: "hook" is in the zone "aws": a message to a zone comes from outside it',
  )
  expect(said(`${zoned}  aws --> hook: hi`)).toBe(
    '27: Tritone: line 27: "hook" is in the zone "aws": a message from a zone goes outside it',
  )
  expect(said(`${zoned}  aws -> app: hi`)).toBe(
    '27: Tritone: line 27: "aws" and "app" are two zones: one end of a message is an actor',
  )
  expect(said(`${zoned}  note aws: hi`)).toBe('27: Tritone: line 27: "aws" is a zone: a note is pinned on an actor')
  // a zone with nobody in it, at any depth, has no plate for a message to end on
  expect(said('story x\na(server)\nzone empty\n  zone none\n  end\nend\nstep s\n  a -> empty: hi')).toBe(
    '8: Tritone: line 8: the zone "empty" holds no actor, so it has no plate for the message: declare an actor in it',
  )
})

/**
 * What is wrong with the route between an actor and a zone, each way, where the actors of `placed` stand and the
 * zones have the plates of `rects`. Its end on the zone has to be on an edge of the plate, and on a corner only when
 * an actor stands right outside every other point of the edges, half a cell from it; no point of it before that end
 * may be on the plate, under it or on its edge; no third actor may be less than half a cell from it; and the same
 * floor has to give the same route. The ends on a corner are counted in `corners`.
 */
function aimed(placed: Map<string, Floor>, rects: Map<string, number[]>, actor: string, zone: string, corners = [0]) {
  const wrong: string[] = []
  const [c0, r0, c1, r1] = rects.get(zone)!.map((side) => side * CELL)
  const near = (a: number, b: number) => Math.abs(a - b) < 1e-9
  // the points half a cell outside each point of an edge, but its corners
  const outside: Floor[] = []
  for (let k = 1; r0 + (k * CELL) / 2 < r1 - 1e-9; k++) {
    outside.push([c0 - CELL / 2, r0 + (k * CELL) / 2], [c1 + CELL / 2, r0 + (k * CELL) / 2])
  }
  for (let k = 1; c0 + (k * CELL) / 2 < c1 - 1e-9; k++) {
    outside.push([c0 + (k * CELL) / 2, r0 - CELL / 2], [c0 + (k * CELL) / 2, r1 + CELL / 2])
  }
  const walled = outside.every(([pu, pv]) => [...placed.values()].some(([au, av]) => near(au, pu) && near(av, pv)))
  for (const [from, to] of [
    [actor, zone],
    [zone, actor],
  ]) {
    const way = route(placed, from, to, rects)
    if (JSON.stringify(way) !== JSON.stringify(route(placed, from, to, rects))) wrong.push(`${from} ${to}: twice`)
    // from the actor to the zone, whichever sends
    const ordered = from === zone ? [...way].reverse() : way
    const [u, v] = ordered.at(-1)!
    const across = (near(u, c0) || near(u, c1)) && v > r0 + 1e-9 && v < r1 - 1e-9
    const along = (near(v, r0) || near(v, r1)) && u > c0 + 1e-9 && u < c1 - 1e-9
    const corner = (near(u, c0) || near(u, c1)) && (near(v, r0) || near(v, r1))
    if (corner) corners[0]++
    if (!across && !along && !(corner && walled))
      wrong.push(`${from} ${to}: ends at ${[u, v].map((value) => value / CELL)}`)
    // every point of it, a twentieth of a stretch at a time, but its end
    const points = ordered.slice(1).flatMap((q, i) =>
      Array.from({ length: 20 }, (_, k): Floor => {
        const p = ordered[i]
        return [p[0] + ((q[0] - p[0]) * k) / 20, p[1] + ((q[1] - p[1]) * k) / 20]
      }),
    )
    if (points.some(([pu, pv]) => pu > c0 - 1e-9 && pu < c1 + 1e-9 && pv > r0 - 1e-9 && pv < r1 + 1e-9))
      wrong.push(`${from} ${to}: under the plate`)
    for (const [id, [au, av]] of placed) {
      if (id === actor) continue
      const gap = Math.min(...[...points, ordered.at(-1)!].map(([pu, pv]) => Math.hypot(pu - au, pv - av)))
      if (gap < CELL / 2 - 1e-9) wrong.push(`${from} ${to}: over ${id}`)
    }
  }
  return wrong
}

test('layout: a route to a zone ends on the edge of its plate, never under it, and passes over no actor, in both views', () => {
  // The release: CI to production, in both views. The sign-in, where an actor of AWS writes to the subnet in it. And
  // a zone around one actor with a neighbour beside each of its four edges, which only a corner is left of
  const walled =
    'story x\nn(server) at 1,0\nw(server) at 0,1\ne(server) at 2,1\ns(server) at 1,2\nfar(server) at 3,3\nzone z\n  x(server) at 1,1\nend'
  const corners = [0]
  for (const [text, actor, zone] of [
    [release, 'ci', 'prod'],
    [release, 'dev', 'prod'],
    [zoned, 'cognito', 'private'],
    [zoned, 'you', 'private'],
    [walled, 'far', 'z'],
  ]) {
    const told = parseStory(text)
    for (const placed of [placeActors(told), placeFlat(told, tools)]) {
      expect([zone, actor, aimed(placed, plates(told, placed), actor, zone, corners)]).toEqual([zone, actor, []])
    }
  }
  // the walled zone, each way and in both views, and nothing else
  expect(corners).toEqual([4])
  // And 30 floors, each from the one before it with no randomness in the test: up to 14 actors, zones opened and
  // closed among them, up to three deep, and a route from every actor outside a zone to it and back, on the floor
  // and flat
  let seed = 29
  const next = (below: number) => {
    seed = (seed * 16807) % 2147483647
    return seed % below
  }
  let routes = 0
  for (let floor = 0; floor < 30; floor++) {
    const lines: string[] = []
    let depth = 0
    for (let i = 0, count = 3 + next(12); i < count; i++) {
      const roll = next(6)
      if (roll === 0 && depth) lines.push(`${'  '.repeat(--depth)}end`)
      else if (roll < 3 && depth < 3) lines.push(`${'  '.repeat(depth++)}zone z${i}`)
      lines.push(`${'  '.repeat(depth)}a${i}(server)`)
    }
    while (depth) lines.push(`${'  '.repeat(--depth)}end`)
    const told = parseStory(`story x\n${lines.join('\n')}`)
    const zones = new Map(told.zones.map((zone) => [zone.id, zone.in]))
    const inside = (zone: string, at?: string): boolean =>
      at !== undefined && (at === zone || inside(zone, zones.get(at)))
    for (const placed of [placeActors(told), placeFlat(told, tools)]) {
      const rects = plates(told, placed)
      for (const zone of rects.keys()) {
        for (const actor of told.actors.filter((each) => !inside(zone, each.zone))) {
          expect([floor, zone, actor.id, aimed(placed, rects, actor.id, zone, corners)]).toEqual([
            floor,
            zone,
            actor.id,
            [],
          ])
          routes++
        }
      }
    }
  }
  // (none of them walls a plate in: only the zone above is reached at a corner)
  expect([routes > 300, corners[0]]).toEqual([true, 4])
})

test('renderer: a zone comes with the first message to it, empty, with its title, and the zones around it with it', () => {
  // The subnet holds one actor, which takes part at the third step. A message from outside goes to the subnet at the
  // second: the subnet comes then, and AWS around it, with nobody on them yet
  const told = parseStory(`story x
a(server)
zone aws[AWS]
  zone vpc[VPC]
    x(server)
  end
end
step One
  note a: hi
step Two
  a -> vpc: hello
step Three
  x --> a: hi`)
  expect(zonesOf(drawStory(told, { step: 0 }).body)).toEqual([[], []])
  const second = drawStory(told, { step: 1 }).body
  expect(zonesOf(second)).toEqual([
    ['aws', 'vpc'],
    ['aws', 'vpc'],
  ])
  expect([second.includes('data-actor="x"'), drawStory(told, { step: 2 }).body.includes('data-actor="x"')]).toEqual([
    false,
    true,
  ])
  // in a picture that loops the two come at the second of the message, and the subnet's actor at the third step
  const loop = drawStory(told, { loop: true }).body
  const from = (part: string) =>
    new RegExp(
      `<g><animate attributeName="opacity" [^>]*values="0;0;1;1;1;1" keyTimes="0;([\\d.]+);[^>]*/>${part}`,
    ).exec(loop)?.[1]
  const [aws, vpc, x] = [
    '<path class="plate" data-zone="aws"',
    '<path class="plate" data-zone="vpc"',
    '<g class="token k-\\w+" data-actor="x"',
  ].map(from)
  expect([aws, Number(aws) < Number(x)]).toEqual([vpc, true])
})

test('renderer: the plate a message goes to or leaves answers it, its edge and its title stronger, on the clock', () => {
  const told = parseStory(release)
  const plateOf = (body: string) => /<path class="plate k-amber" data-zone="prod" d="([^"]+)"\/>/.exec(body)![1]
  // The second step: the release lands on the edge of production 1.3 seconds in, halfway through the step, and the
  // answer leaves it then. The edge of the plate is drawn again, in a class of its own, from then to the end of the step
  const { body } = drawStory(told, { step: 1 })
  const edges = [...body.matchAll(/keyTimes="0;([\d.]+);[^"]*"\/><path class="edge" d="([^"]+)"\/>/g)]
  expect(edges.map(([, at, d]) => [at, d])).toEqual([['0.5000', plateOf(body)]])
  // and the title has a patch of ink over its own, as wide, from the same second, under its words
  const title = /<g class="pill zone" data-zone="prod" [^>]+>(.*?)<\/g><text y="4">Production<\/text><\/g>/.exec(body)
  expect(title?.[1]).toMatch(
    /^<rect class="drop" (x="[-\d.]+" width="[\d.]+") [^>]+\/><rect class="k-amber" \1 [^>]+\/><g opacity="0"><animate [^>]*keyTimes="0;0\.5000;[^>]+\/><rect class="on" \1 height="22" rx="11" y="-11"\/>$/,
  )
  // A step drawn as it ends, for a reader who asked for less motion, shows the plate that answered and moves nothing
  const calm = drawStory(told, { step: 1, motion: false }).body
  expect([calm.includes('<animate'), calm.match(/class="edge"|class="on"/g)]).toEqual([
    false,
    ['class="edge"', 'class="on"'],
  ])
  // Nothing answers at a step with no message to a zone. A message that leaves the zone as its step starts makes it
  // answer from the first second, the whole step, which needs no animation
  for (const step of [0, 2]) expect(drawStory(told, { step }).body).not.toMatch(/class="(edge|on)"/)
  const first = drawStory(parseStory(`${release}step Again\n  prod --> dev: done`), { step: 3 }).body
  expect(first).toMatch(/data-zone="prod" d="([^"]+)"\/><path class="edge" d="\1"\/>/)
  // A picture that loops shows it at the second step only. Its rules come with a message to a zone: the sign-in has
  // zones and none, and is drawn as it was
  const loop = renderStory(told, { loop: true })
  expect([loop.match(/class="edge"/g)?.length, loop.match(/class="on"/g)?.length]).toEqual([1, 1])
  expect(loop).toContain('.edge{')
  expect(renderStory(parseStory(zoned), { loop: true })).not.toMatch(/edge|class="on"|\.on\{/)
})

test('renderer: a zone answers the last message of a step as its line becomes whole', async () => {
  const text = `story A
a[A]
zone z[Z] in coral
  c[C]
end
a -> z: to a zone`
  for (const source of [text, `${text}\nand c -> a: same round`, samples.release]) {
    const told = parseStory(source)
    const step = source === samples.release ? 3 : 0
    for (const filmed of [false, true]) {
      const { body } = drawStory(told, { step, filmed })
      const at = [...body.matchAll(/keyTimes="0;([\d.]+);[^"]*"\/><(?:path class="edge"|rect class="on")/g)]
      const lines = [...body.matchAll(/keyTimes="0;([\d.]+);[^"]*"\/><path class="route now [\w -]+" d="[^"]+"\/>/g)]
      const landing = lines.at(-1)![1]
      if (!filmed && step === 0) expect(landing).toBe('0.9900')
      expect(at.map((match) => match[1])).toEqual([landing, landing])
    }
    const calm = drawStory(told, { step, motion: false }).body
    for (const still of [calm, await story.render(source, { step })]) {
      expect(still).not.toContain('<animate')
      expect(still.match(/class="edge"|class="on"/g)).toEqual(['class="edge"', 'class="on"'])
    }
  }
})

test('camera: a message to a zone ends on the point of its edge, and the step ends on the whole plate with its title', () => {
  const told = parseStory(release)
  const placed = placeActors(told)
  const { play, body } = drawStory(told, { step: 1, filmed: true })
  const holds = ([x, y, width, height]: number[], [px, py]: number[]) =>
    px > x && px < x + width && py > y && py < y + height
  // The release, from the foot of CI along its route to the point of the edge where it ends, with no foot after it,
  // then the answer from that point back to CI
  const [there, back] = play.hops.map((round) => round[0])
  expect(there[0]).toEqual(iso(...placed.get('ci')!))
  expect(back).toEqual([...there].reverse())
  const [u, v] = floorAt(...(there.at(-1) as [number, number]))
  // here the near edge on the left, the one CI faces
  const [c0, , c1, r1] = plates(told, placed)
    .get('prod')!
    .map((side) => side * CELL)
  expect([Math.abs(v - r1) < 1e-6, u > c0 && u < c1]).toEqual([true, true])
  // While the release is on its way the shot holds CI and that point of the edge, which is all of the zone a message
  // to it plays on: the plate may be far larger than a shot, and its far corner is not in this one. The answer
  // starts from the same point and is held the same way, so the camera hardly moves between the two
  const lands = shot(play, play.wait + play.hop / 2)
  expect([holds(lands, there[0]), holds(lands, there.at(-1)!)]).toEqual([true, true])
  const far = /<path class="plate k-amber" data-zone="prod" d="M([^"L]+)L/.exec(body)![1].split(',').map(Number)
  expect(holds(lands, far)).toBe(false)
  const answers = shot(play, play.wait + play.hop * 1.5)
  expect([holds(answers, there[0]), holds(answers, there.at(-1)!)]).toEqual([true, true])
  expect(Math.abs(answers[0] - lands[0])).toBeLessThan(40)
  // and the last shot holds CI and the whole plate of production, every corner of it, with its title
  const last = shot(play, 99)
  const plate = /<path class="plate k-amber" data-zone="prod" d="M([^"]+)Z"\/>/.exec(body)![1].split('L')
  const corners = plate.map((point) => point.split(',').map(Number))
  const title = pills(body).find((label) => label.cls === 'zone')!
  expect([
    ...corners.map((corner) => holds(last, corner)),
    holds(last, [title.x - title.w / 2, title.y + 11]),
    holds(last, [title.x + title.w / 2, title.y + 11]),
    holds(last, iso(...placed.get('ci')!)),
  ]).toEqual([true, true, true, true, true, true, true])
  // nothing new is needed on the clock: the step waits and plays as one between two actors
  expect([play.wait, play.hop]).toEqual([0.8, 1.3 * 1.5])
})

test('renderer: no label of a step lies over the end of its route on the edge of a plate, tip and dot included', () => {
  const told = parseStory(release)
  const views = [
    ['floor', placeActors, drawStory, iso],
    ['flat', (story: Story) => placeFlat(story, tools), flat(tools).draw, flat(tools).of().at],
  ] as const
  for (const [name, place, draw, at] of views) {
    // the end of the release on the edge of production, where the drawing of each view puts it
    const placed = place(told)
    const { routes } = paths(told.steps, [0, 0, 0], placed, plates(told, placed))
    const { path, from } = routes.get(pair(told.steps[1].messages[0]))!
    const [x, y] = at(...(from === 'prod' ? path[0] : path[path.length - 1]))
    // At the second step, at the drawing's own size and at every size a canvas gives its labels, up to twice it: the
    // tip of a line that plays reaches 6 units back from its end and 5 to each side, and the dot that lands 6.25 from
    // its middle, so no box of a label comes within 10 of the end
    for (const labels of [undefined, 1.2, 1.4, 1.6, 1.8, 2]) {
      const over = pills(draw(told, { step: 1, labels }).body).filter(
        (label) => Math.abs(label.x - x) < label.w / 2 + 10 && Math.abs(label.y - y) < label.h / 2 + 10,
      )
      expect([name, labels, over.map((label) => label.label)]).toEqual([name, labels, []])
    }
  }
})

// A hub with a spoke on every side and one more past each of two spokes: the routes to the two far ones leave the hub
// along the lines the near ones stand on, around them, and come back to those lines.
const HUB = `story Wires
hub(server)[Hub] at 2,2
n(server)[North] at 2,1
s(server)[South] at 2,3
e(server)[East] at 3,2
w(server)[West] at 1,2
far(server)[Far east] at 5,2
low(server)[Far south] at 2,5
zone z[A zone]
  in1(server)[Inside] at 5,4
  in2(server)[Beside] at 6,4
end
step Out
  hub -> n: a
  hub -> s: b
  hub -> e: c
  hub -> w: d
step Further
  hub -> far: e
  hub -> low: f
  far -> in1: g
  low -> in2: h
  e -> in2: i
`

/** The straight stretches of a route, each as the axis it keeps its place on, that place, and where it starts and ends. */
const stretches = (path: number[][]) =>
  path.slice(1).flatMap((q, i) => {
    const p = path[i]
    const axis = Math.abs(p[0] - q[0]) < 1e-9 ? 0 : Math.abs(p[1] - q[1]) < 1e-9 ? 1 : -1
    if (axis < 0 || Math.abs(p[1 - axis] - q[1 - axis]) < 0.3) return []
    return [{ axis, lane: p[axis], lo: Math.min(p[1 - axis], q[1 - axis]), hi: Math.max(p[1 - axis], q[1 - axis]) }]
  })
type Stretch = ReturnType<typeof stretches>[number]
/** Whether two stretches run along the same line, or nearer each other than two routes side by side, for a while. */
const together = (a: Stretch, b: Stretch) =>
  a.axis === b.axis && Math.abs(a.lane - b.lane) < 0.2 && a.lo < b.hi - 0.1 && b.lo < a.hi - 0.1

test('routes: two that would run along one line stand side by side, off the edges of the plates, and one alone stays on its line', () => {
  const told = parseStory(HUB)
  const placed = placeActors(told)
  const rects = plates(told, placed)
  const pairs = [...new Set(told.steps.flatMap((step) => step.messages.map(pair)))].map((key) => key.split('\u0000'))
  // searched alone, some of them share a line of the floor for a while
  const alone = pairs.map(([a, b]) => stretches(route(placed, a, b, rects)))
  const shared = (all: Stretch[][]) =>
    all.flatMap((one, i) => all.slice(i + 1).flatMap((other) => one.filter((a) => other.some((b) => together(a, b)))))
  expect(shared(alone).length).toBeGreaterThan(0)
  // Drawn, no two of them do: two that leave one side of the same actor are side by side, each a line of its own a
  // reader follows from one end to the other. None runs along the edge of a plate
  const { starts } = tools.clock(told, { step: 0 })
  const { routes } = paths(told.steps, starts, placed, rects)
  const drawn = [...routes.values()].map(({ path }) => stretches(path))
  expect(drawn.every((one) => one.length > 0)).toBe(true)
  const names = [...routes.keys()].map((key) => key.split('\u0000').join(' '))
  const trunks = (all: Stretch[][]) =>
    all.flatMap((one, i) =>
      all.flatMap((other, j) =>
        j > i && one.some((a) => other.some((b) => together(a, b))) ? [`${names[i]} + ${names[j]}`] : [],
      ),
    )
  expect(trunks(drawn)).toEqual([])
  // More than a side has room for are one line out of it for as long as they go the same way, a trunk: told that one
  // route fits a side, as a map for a wide screen is told none does, the drawing keeps the two that leave the hub
  // downwards on one line, and the two that come to it from the right
  const crowded = paths(told.steps, starts, placed, rects, { fan: 1 }).routes
  expect(trunks([...crowded.values()].map(({ path }) => stretches(path)))).toEqual([
    'hub s + hub low',
    'e hub + far hub',
  ])
  const edges: Stretch[] = [...rects.values()].flatMap(([c0, r0, c1, r1]) => [
    ...[c0, c1].map((lane) => ({ axis: 0, lane: lane * CELL, lo: r0 * CELL, hi: r1 * CELL })),
    ...[r0, r1].map((lane) => ({ axis: 1, lane: lane * CELL, lo: c0 * CELL, hi: c1 * CELL })),
  ])
  expect(drawn.flatMap((one) => one.filter((a) => edges.some((edge) => together(a, edge))))).toEqual([])
  // two side by side are 0.33 of a unit of the floor apart, around the line they shared: 12 on the drawing, across
  // the way they run
  const gaps = drawn.flatMap((one, i) =>
    drawn
      .slice(i + 1)
      .flatMap((other) =>
        one.flatMap((a) =>
          other
            .filter(
              (b) => a.axis === b.axis && a.lo < b.hi - 0.1 && b.lo < a.hi - 0.1 && Math.abs(a.lane - b.lane) < 0.5,
            )
            .map((b) => Number(Math.abs(a.lane - b.lane).toFixed(4))),
        ),
      ),
  )
  expect(gaps.length).toBeGreaterThan(0)
  expect([...new Set(gaps)].every((gap) => Math.abs(gap / 0.33 - Math.round(gap / 0.33)) < 1e-3)).toBe(true)
  // a story in which no route shares a line is drawn as it was: each route is the one searched for it
  const plain = parseStory(text)
  const spots = placeActors(plain)
  const found = paths(plain.steps, tools.clock(plain, { step: 0 }).starts, spots, plates(plain, spots)).routes
  for (const [key, { path }] of found) {
    const [a, b] = key.split('\u0000')
    const [first, last] = [path[0], path[path.length - 1]]
    const searched = [route(spots, a, b), route(spots, b, a)]
    expect(searched.some((way) => String(way[0]) === String(first) && String(way.at(-1)) === String(last))).toBe(true)
  }
})

test('renderer: a view that asks for every link has everyone on the stage and every route in the ink, at any step', () => {
  const told = parseStory(HUB)
  const actors = told.actors.length
  const count = (markup: string, what: RegExp) => markup.match(what)?.length ?? 0
  // the first step as the story reaches it: the hub and its four spokes, and their four routes
  const first = renderStory(told, { step: 0, motion: false })
  expect([count(first, /data-actor=/g), count(first, /<path class="route"/g)]).toEqual([5, 4])
  expect(first).not.toContain('links')
  // and with every link: all nine of them, and the nine routes of the story, on the first step and on the last
  for (const step of [0, 1]) {
    const whole = renderStory(told, { step, motion: false, links: true })
    expect([step, count(whole, /data-actor=/g), count(whole, /<path class="route"/g)]).toEqual([step, actors, 9])
    expect(whole).toContain('<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene links"')
    expect(whole).toContain('.tritone-story-scene.links :is(.route:not(.now),.tip){opacity:.6}')
    // the zone is there with its title, and the step still plays its own messages over them
    expect([count(whole, /<path class="plate/g), count(whole, /<path class="route now/g)]).toEqual([
      1,
      told.steps[step].messages.length,
    ])
  }
  // flat, nobody is dimmed and no route is, where the story as it goes dims all it has not reached
  const map = flat(tools)
  const dim = (links: boolean) => count(map.draw(told, { step: 0, motion: false, links }).body, /<g opacity="0\.2">/g)
  expect([dim(false) > 0, dim(true)]).toEqual([true, 0])
})

test('marker: words between two `==` have the stroke of a marker in a label and a note, and a story with none is as it was', () => {
  const text = (label: string, note = 'held') =>
    `story x\na(server)[A]\nb(server)[B]\nstep one\na -> b: ${label}\nnote b: ${note}`
  const parsed = parseStory(text('POST ==/orders== 201', '==3-D Secure== asked'))
  // the model has the words without the signs, and where the marked ones are
  expect(parsed.steps[0].messages[0]).toMatchObject({ label: 'POST /orders 201', marks: [[5, 12]] })
  expect(parsed.steps[0].notes[0]).toEqual({ actor: 'b', text: '3-D Secure asked', marks: [[0, 10]] })
  expect(Object.keys(parseStory(text('POST /orders 201')).steps[0].messages[0])).not.toContain('marks')
  const view = { step: 0 }
  for (const seen of [isometric, flat(tools)]) {
    const svg = renderStory(parsed, view, seen.draw(parsed, view))
    expect(svg).not.toContain('==')
    // A box under each run, as wide as its letters at 7.2 each and 2 more to each side, counted from the middle of
    // the label, whose words are written as long as that
    expect(svg).toContain(
      '<rect class="hl" x="-23.6" y="-8" width="54.4" height="16" rx="3"/><text y="4" textLength="115.2">POST /orders 201</text>',
    )
    expect(svg).toContain(
      '<rect class="hl" x="-59.6" y="-8" width="76.0" height="16" rx="3"/><text y="4" textLength="115.2">3-D Secure asked</text>',
    )
    expect(svg).toContain('.pill rect.hl')
    // with nothing marked the drawing has no box, no length and no rule of them
    const bare = parseStory(text('POST /orders 201'))
    expect(renderStory(bare, view, seen.draw(bare, view))).not.toMatch(/class="hl"|textLength|rect\.hl/)
  }
  // a label that is cut inside its marked words has its stroke to the cut, and one cut before them has none
  const cut = (label: string) => renderStory(parseStory(text(label)), { step: 0 }).match(/<rect class="hl"[^>]*>/g)
  expect(cut(`${'a'.repeat(30)} ==${'b'.repeat(20)}==`)).toEqual([
    '<rect class="hl" x="91.6" y="-8" width="40.0" height="16" rx="3"/>',
  ])
  expect(cut(`${'a'.repeat(40)} ==b==`)).toBeNull()
})

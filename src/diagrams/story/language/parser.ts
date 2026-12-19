import { TritoneError } from '../../../shared/error'
import { marked } from '../../../shared/marks'
import { misplaced, placeActors } from '../layout'
import { type MessageKind, type Step, type Story, TONES } from '../types'

export { TritoneError }

// db(database)[Orders DB] icon postgres in coral at 2,-1. An icon is named as an id is, or as `pack:name`
const ACTOR =
  /^([\w-]+)(?:\(([\w-]+)\))?(?:\[(.+)\])?(?:\s+icon\s+([\w-]+(?::[\w-]+)?))?(?:\s+in\s+([\w-]+))?(?:\s+at\s+(-?\d+)\s*,\s*(-?\d+))?$/
// web -> api as order: GET /orders, and before it `and`, `if` or `else`. `s`, as on every regex of a line that ends in
// `.+$` or `.*$`: a line may still hold a \r, a \u2028 or a \u2029, where a `.` without it stops, and the regex would
// then try every way to share the spaces before it, for seconds on a long line
// Stop the sender at the first whole arrow: `a-->b` is a return from `a`, `a- -> b` goes from `a-`.
const MESSAGE = /^(?:(and|if|else)\s+)?([\w-]+?)\s*(<->|-->>?|->>?)\s*([\w-]+)(?:\s+as\s+([\w-]+))?(?:\s*:\s*(.+))?$/s
// brief[A brief] in lilac, after the word legend: an id, but `if` and `else`, which name an arrow
const ENTRY = /^(?!(?:if|else)(?![\w-]))([\w-]+)(?:\[(.+)\])?(?:\s+in\s+([\w-]+))?$/
// The four colours of custom entries, in the order they are assigned when a writer leaves the colour out.
const FREE = ['sky', 'amber', 'lilac', 'sand']
// zone aws[AWS · eu-west-1] icon aws in amber, after the word
const ZONE = /^([\w-]+)(?:\[(.+)\])?(?:\s+icon\s+([\w-]+(?::[\w-]+)?))?(?:\s+in\s+([\w-]+))?$/
// The statements, each the word its line starts with: the switch of `parseStory` is typed with them, and reads no other
const STATEMENTS = [
  'story',
  'subtitle',
  'legend',
  'flow',
  'step',
  'zone',
  'end',
  'say',
  'idea',
  'note',
  'pop',
  'set',
] as const
// and the words before a message. A message starts with an id, so none of them names an actor or a zone: `idea -> deal`
// would be an idea
export const WORDS: string[] = [...STATEMENTS, 'and', 'if', 'else']
const ARROWS: Record<string, MessageKind> = {
  '->': 'goes',
  '->>': 'goes',
  '-->': 'returns',
  '-->>': 'returns',
  '<->': 'both',
}

// the arrows as a writer is told them: `->>` and `-->>` are `->` and `-->`, as in Mermaid
const SIGNS = Object.keys(ARROWS).filter((arrow) => !arrow.endsWith('>>'))
// What stands between two names where an arrow would, `web => api`: a run of the signs arrows are drawn with. A dash
// alone with no space before it is part of an id, `web-api`
const BETWEEN = /^(?:(?:and|if|else)\s+)?[\w-]*\w(\s*)([-=~<>|\u2190-\u21ff]+)\s*\w/

const unquote = (text: string) => text.replace(/^"(.*)"$/, '$1')

/**
 * What is wrong with a line that is no statement, no message and no actor, where the line shows it, and how to write
 * what it was meant to be: an arrow the language does not have, a word that goes before a message, a statement with a
 * capital, a message with a part missing, an actor with no kind or with its clauses in another order. A line that
 * shows none of them is told the three things a line may be.
 */
function unread(line: string, word: string): string {
  const [, gap, sign] = BETWEEN.exec(line) ?? []
  if (sign && (sign !== '-' || gap) && !ARROWS[sign])
    return `"${sign}" is not an arrow. Write one of: ${SIGNS.join(', ')}`
  if (/^(and|if|else)$/.test(word)) return `"${word}" comes before a message: ${word} <actor> -> <actor>: <label>`
  if (word === 'story') return 'a story is named once, on its first line'
  const lower = word.toLowerCase()
  if (WORDS.includes(lower)) return `"${word}" is written in lower case: ${lower}${line.slice(word.length)}`
  if (line.includes('->')) return `cannot read "${line}". Write a message as: <actor> -> <actor>: <label>`
  // an id alone, or with a clause, which the rule of an actor reads: what it lacks is what makes it one
  const [, id] = ACTOR.exec(line) ?? []
  if (id) return `"${id}" needs a kind or a label to be an actor, like ${id}(server)[Label]`
  if (/[([]/.test(line))
    return `cannot read "${line}". Write an actor as: <id>(<kind>)[Label] icon <name> in <colour> at <col>,<row>`
  return `cannot read "${line}". A line is an actor, like api(server)[API], a message, like web -> api: label, or a statement, like say <text>`
}

/**
 * The same text with each actor of `cells` standing on its cell: its `at col,row` is written, or written again.
 * An actor whose cell is empty, `[]`, has no place of its own: its `at` is taken out, and the layout places it.
 * Every other character stays, comments and indentation included. This is how a position chosen with the pointer
 * goes back into the text, and how the text gets back the places it had.
 */
export function arrange(text: string, cells: Record<string, [col: number, row: number] | [] | undefined>): string {
  return text
    .split('\n')
    .map((raw) => {
      const end = /(^|\s)%%/.exec(raw)?.index ?? raw.length
      const code = raw.slice(0, end).trimEnd()
      const actor = ACTOR.exec(code.trim())
      const cell = actor && (actor[2] || actor[3]) ? cells[actor[1]] : undefined
      if (!cell) return raw
      // the line before its `at col,row`, up to its last character that is not a space: `\s+at`, looked for from every
      // space of a long label, went over the rest of its spaces each time
      const bare = /^(.*\S)\s+at\s+-?\d+\s*,\s*-?\d+$/s.exec(code)?.[1] ?? code
      return `${bare}${cell.length ? ` at ${cell[0]},${cell[1]}` : ''}${raw.slice(code.length)}`
    })
    .join('\n')
}

/**
 * The `story` language: one statement per line, `%%` starts a comment. A zone is a block, from its `zone` to its
 * `end`, and the zones that are open are all the nesting it needs.
 * The grammar, with examples, is in docs/language.md.
 */
export function parseStory(text: string): Story {
  const story: Story = { title: '', actors: [], zones: [], steps: [] }
  const ids = new Map<string, number>() // every actor and every zone, and the line it is declared on
  const cells = new Map<string, string>() // the actor each written cell belongs to
  const open: string[] = [] // the zones opened and not closed yet, the innermost last
  let started = false
  let step: Step | undefined
  let opened = 0 // the line the first step is opened on
  let walked = 0 // the line of the flow its steps are in, the last one written
  // a flow with no step says so on its own line: read as the next flow starts, and at the end of the text
  const walks = () => {
    const flow = story.flows?.at(-1)
    if (flow && flow.first === story.steps.length)
      throw new TritoneError(walked, `the flow "${flow.title}" has no step: write its steps after it`)
  }

  text.split('\n').forEach((raw, index) => {
    const n = index + 1
    const line = raw.slice(0, /(^|\s)%%/.exec(raw)?.index).trim()
    if (!line) return
    const fail = (reason: string): never => {
      throw new TritoneError(n, reason)
    }
    const zoned = (id: string) => story.zones.some((zone) => zone.id === id)
    // whether what is in `zone`, the innermost zone it is in, is in `outer` too
    const within = (outer: string, zone?: string): boolean =>
      zone !== undefined && (zone === outer || within(outer, story.zones.find((each) => each.id === zone)!.in))
    // `what` says what a statement needs, for a writer who named a zone where only an actor goes
    const known = (id: string, what?: string) => {
      if (what && zoned(id)) fail(`"${id}" is a zone: ${what}`)
      return ids.has(id) || fail(`"${id}" is not declared. Declare it first, like ${id}(server)[Label]`)
    }
    // statements that belong to a step open an untitled one when the text has no `step` line yet
    const current = () => {
      if (open.length) fail(`close the zone "${open.at(-1)}" before the first step: a step is not in a zone`)
      if (!step) {
        step = { title: '', messages: [], say: [], notes: [], pops: [], set: [] }
        story.steps.push(step)
        opened ||= n
      }
      return step
    }

    const [, word, rest = ''] = /^(\S+)\s*(.*)$/s.exec(line)!
    if (!started) {
      if (word !== 'story') fail('a story starts with: story <title>')
      story.title = unquote(rest)
      started = true
      return
    }
    // `idea -> deal` is a message from an actor no id can name, which the statement would take for its text, as when
    // only the line its error named was given another id. `legend ->` names an arrow
    if (word !== 'legend' && WORDS.includes(word) && /^(?:<->|--?>)/.test(rest))
      fail(`"${word}" is a word of the language, not an actor: a message starts with the id of the actor it comes from`)
    switch (word as (typeof STATEMENTS)[number]) {
      case 'subtitle': {
        // the story's before its first flow, and after a flow and before its first step that flow's
        const flow = story.flows?.at(-1)
        if (flow && story.steps.length > flow.first)
          fail('a subtitle says what the story or a flow is: write it right after the story or the flow')
        if (flow) flow.subtitle = unquote(rest)
        else story.subtitle = unquote(rest)
        return
      }
      case 'flow': {
        if (open.length) fail(`close the zone "${open.at(-1)}" before the flow: a flow is not in a zone`)
        const title = unquote(rest)
        if (!title) fail('a flow needs a title: flow <title>')
        // With one flow, every step is in a flow: a step written before the first is a mistake, on its own line
        if (!story.flows && story.steps.length)
          throw new TritoneError(opened, 'this story has flows, and this step is in none: write a flow before it')
        walks()
        story.flows ??= []
        story.flows.push({ title, first: story.steps.length })
        walked = n
        step = undefined
        return
      }
      case 'step': {
        // Whoever shows a step numbers it, so a title that starts with its own number would say it twice:
        // `step 2. Save`, `step 2) Save`, `step 2: Save`, `step 2 - Save` and `step Step 2: Save` are all "Save".
        // A number that is part of the title stays: `2.5x faster`, `2-phase commit`, `3 replicas answer`. The number
        // is the place of the step in the story, or in its flow, which a writer may number from 1
        const places = [story.steps.length + 1, story.steps.length + 1 - (story.flows?.at(-1)?.first ?? 0)]
        const own = new RegExp(`^(?:step\\s+)?(?:${places.join('|')})(?:[.):]|\\s+[-\u2013\u2014])\\s+`, 'i')
        step = undefined
        current().title = unquote(rest).replace(own, '')
        return
      }
      case 'zone': {
        const [, id, label = id, icon, tone] =
          ZONE.exec(rest) ?? fail('write a zone as: zone <id>[Label] icon <name> in <colour>')
        if (WORDS.includes(id))
          fail(`"${id}" is a word of the language and cannot name a zone. Give the zone another id, like ${id}1`)
        if (ids.has(id)) fail(`"${id}" is declared twice`)
        if (tone && !TONES.includes(tone)) fail(`"${tone}" is not a colour. Write one of: ${TONES.join(', ')}`)
        ids.set(id, n)
        story.zones.push({
          id,
          label,
          ...(icon && { icon }),
          ...(tone && { tone }),
          ...(open.length > 0 && { in: open.at(-1) }),
        })
        open.push(id)
        return
      }
      case 'end':
        if (rest) fail('"end" closes the zone opened last: write it alone on its line')
        if (!open.pop()) fail('"end" closes a zone, and none is open')
        return
      case 'say':
        if (!rest) fail('say needs a text: say <text>')
        current().say.push(rest)
        return
      case 'idea':
        if (!rest) fail('idea needs a text: idea <text>')
        current().idea = rest
        return
      case 'note': {
        const note = /^([\w-]+)\s*:\s*(.+)$/s.exec(rest) ?? fail('write a note as: note <actor>: <text>')
        known(note[1], 'a note is pinned on an actor')
        const [text, marks] = marked(note[2])
        current().notes.push({ actor: note[1], text, ...(marks.length && { marks }) })
        return
      }
      case 'pop': {
        const pop = /^([\w-]+)\s*:\s*(.+)$/s.exec(rest) ?? fail('write what springs up as: pop <actor>: <emoji>')
        known(pop[1], 'what springs up stands over an actor')
        current().pops.push({ actor: pop[1], text: pop[2], after: current().messages.length })
        return
      }
      case 'set': {
        // the name is what comes before the first =, less its spaces: `(.+?)\s*=` tried every way to share them out
        const set = /^(.[^=]*)=\s*(.+)$/s.exec(rest) ?? fail('write a metric as: set <name> = <value>')
        current().set.push({ metric: unquote(set[1].trimEnd()), value: unquote(set[2]) })
        return
      }
    }

    // `legend -> request`, `legend if approved`: the words the legend says of an arrow, in this story. `legend
    // brief[A brief] in lilac`: an entry of the story's own, a kind of thing that travels. Read before a message, which
    // would take it for one from an actor called legend, and before an actor: nothing is called legend
    const legend = /^legend(?=\s|$|<->|--?>)\s*(.*)$/s.exec(line)
    if (legend) {
      const arrow = /^(<->|-->>?|->>?|if(?=\s)|else(?=\s))\s*(.+)$/s.exec(legend[1])
      const entry = arrow ? undefined : ENTRY.exec(legend[1])
      if (!arrow && !entry)
        fail('write an entry of the legend as: legend <id>[Label] in <colour>, or legend -> <words>')
      if (open.length) fail(`close the zone "${open.at(-1)}" before the legend: it holds for the whole story`)
      if (story.steps.length) fail('the legend is said before the first step: it holds for the whole story')
      if (arrow) {
        const kind = ARROWS[arrow[1]] ?? (arrow[1] === 'if' ? 'yes' : 'no')
        story.legend ??= {}
        // `->>` and `-->>` are the arrows `->` and `-->`, as in a message
        if (story.legend[kind]) fail(`the legend names "${arrow[1].replace(/>>$/, '>')}" twice`)
        story.legend[kind] = arrow[2]
        return
      }
      const [, id, label = id, tone] = entry!
      story.entries ??= []
      const entries = story.entries
      if (entries.some((each) => each.id === id)) fail(`"${id}" is in the legend twice`)
      if (entries.length === FREE.length) fail('the legend has room for four names of its own')
      if (tone) {
        if (!FREE.includes(tone)) fail(`"${tone}" is not a legend colour. Write one of: ${FREE.join(', ')}`)
        const taken = entries.find((each) => each.tone === tone)
        if (taken) fail(`"${tone}" is the colour of "${taken.id}" already`)
      }
      // one with no colour of its own is given one once every entry is read: see the end
      entries.push({ id, label, tone })
      return
    }

    const message = MESSAGE.exec(line)
    if (message) {
      const [, how, from, arrow, to, carries, label] = message
      known(from)
      known(to)
      if (from === to) fail('a message needs two different actors')
      // the entry a message carries: one of the legend, and not on a way out of a condition, which has a sign of its own
      if (carries && (how === 'if' || how === 'else'))
        fail('a way out of a condition has its own look: write it without "as"')
      if (carries && !story.entries?.some((entry) => entry.id === carries))
        fail(`"${carries}" is not in the legend. Declare it first, like: legend ${carries}[Label]`)
      const said = current().messages
      // One end may be a zone, whose edge the message ends on or leaves, and the other is then an actor outside it:
      // nothing drawn from inside a plate to its own edge reads as arriving. One in a zone around it is outside it
      const zone = [to, from].find(zoned)
      if (zone) {
        const other = zone === to ? from : to
        if (zoned(other)) fail(`"${from}" and "${to}" are two zones: one end of a message is an actor`)
        if (within(zone, story.actors.find((actor) => actor.id === other)!.zone))
          fail(
            `"${other}" is in the zone "${zone}": a message ${zone === to ? 'to a zone comes from' : 'from a zone goes'} outside it`,
          )
        if (!story.actors.some((actor) => within(zone, actor.zone)))
          fail(`the zone "${zone}" holds no actor, so it has no plate for the message: declare an actor in it`)
      }
      // `and` and `else` play with the message before them: there has to be one, and for `else` an `if` among them
      if (how === 'and' && !said.length)
        fail('"and" plays a message together with the one before it: write that one first')
      if (how === 'else' && !said.some((m) => m.kind === 'yes'))
        fail('"else" is the other way out of an "if": write the "if" first, in the same step')
      const kind = how === 'if' ? 'yes' : how === 'else' ? 'no' : ARROWS[arrow]
      // the words of the label that are marked, `==like this==`: the label is kept without the signs
      const [plain, marks] = marked(label ?? '')
      said.push({
        from,
        to,
        kind,
        label: label && plain,
        ...(marks.length && { marks }),
        ...((how === 'and' || how === 'else') && { with: true }),
        ...(carries && { carries }),
      })
      return
    }
    const actor = ACTOR.exec(line)
    if (actor && (actor[2] || actor[3])) {
      const [, id, kind = 'service', label = id, icon, tone, col, row] = actor
      if (WORDS.includes(id))
        fail(`"${id}" is a word of the language and cannot name an actor. Give the actor another id, like ${id}1`)
      if (ids.has(id)) fail(`"${id}" is declared twice`)
      if (tone && !TONES.includes(tone)) fail(`"${tone}" is not a colour. Write one of: ${TONES.join(', ')}`)
      const at: [number, number] | undefined = col === undefined ? undefined : [Number(col), Number(row)]
      if (at) {
        const other = cells.get(String(at))
        if (other) fail(`"${id}" stands on the cell of "${other}". Give it a cell of its own with at`)
        cells.set(String(at), id)
      }
      ids.set(id, n)
      story.actors.push({
        id,
        kind,
        label,
        ...(icon && { icon }),
        ...(tone && { tone }),
        // before `at`, which a player gives an actor it moves: told back as text, the story is the same one
        ...(open.length > 0 && { zone: open.at(-1) }),
        ...(at && { at }),
      })
      return
    }
    fail(unread(line, word))
  })

  if (!started) throw new TritoneError(1, 'a story starts with: story <title>')
  walks()
  // An entry of the legend with no colour of its own takes the first that no entry has, once all of them are read: one
  // written with `in` keeps its own, on whichever line it is said
  for (const entry of story.entries ?? [])
    entry.tone ??= FREE.find((tone) => !story.entries!.some((each) => each.tone === tone))!
  const unclosed = open.at(-1)
  if (unclosed) throw new TritoneError(ids.get(unclosed)!, `the zone "${unclosed}" is never closed. Close it with: end`)
  // The layout finds what the text cannot show: an actor placed with `at` on a zone it is not in, or a zone whose
  // actors take its plate onto another. The mistake is on the line that declares what has to move
  const [wrong, zone] = misplaced(story, placeActors(story)) ?? []
  if (wrong)
    throw new TritoneError(
      ids.get(wrong)!,
      story.zones.some((each) => each.id === wrong)
        ? `the zone "${wrong}" lies on the zone "${zone}", which it is not in. Move its actors with at, or open it in the zone`
        : `"${wrong}" stands on the zone "${zone}", which it is not in. Move it with at, or declare it in the zone`,
    )
  return story
}

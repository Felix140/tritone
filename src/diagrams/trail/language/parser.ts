import type { Milestone, Trail } from '../types'

/**
 * What the parser of a trail is handed by the page that fetched it: the mistake of a text with its line, which is the
 * one a story throws, and the colours of the theme. Imported, they would be cut out of `tritone` into a file of their
 * own, which every page of stories would fetch: see `Tools` of a story.
 */
export interface Handed {
  TritoneError: new (line: number, reason: string) => Error
  TONES: string[]
}

// research(book)[Research] icon aws:s3 in sky, after the word milestone. The kind is read after the title too, as
// `research[Research](book)`: a milestone is said by its name first
const MILESTONE =
  /^([\w-]+)(?:\(([\w-]+)\))?(?:\[(.+)\])?(?:\(([\w-]+)\))?(?:\s+icon\s+([\w-]+(?::[\w-]+)?))?(?:\s+in\s+([\w-]+))?$/
// build[Build] in lilac, after the word phase
const PHASE = /^([\w-]+)(?:\[(.+)\])?(?:\s+in\s+([\w-]+))?$/

// The statements, each the word its line starts with: the switch of `parseTrail` is typed with them, and reads no other
const STATEMENTS = [
  'subtitle',
  'start',
  'goal',
  'phase',
  'end',
  'milestone',
  '-',
  'tag',
  'by',
  'owner',
  'risk',
  'say',
  'set',
  'now',
] as const

const unquote = (text: string) => text.replace(/^"(.*)"$/, '$1')

/**
 * The `trail` language: one statement per line, `%%` starts a comment. A milestone is declared once, and what follows
 * it is said of it, until the next milestone, `phase`, `end` or `goal`: the indentation is for the reader. A phase is
 * a block, from its `phase` to its `end`, and no phase is in another.
 * The grammar, with examples, is in docs/trail.md.
 */
export function parseTrail(text: string, { TritoneError, TONES }: Handed): Trail {
  const trail: Trail = { title: '', milestones: [], phases: [] }
  const ids = new Map<string, number>() // every milestone and every phase, and the line it is declared on
  let started = false
  let open: string | undefined // the phase that is opened and not closed yet
  let at: Milestone | undefined // the milestone what is written is said of

  text.split('\n').forEach((raw, index) => {
    const n = index + 1
    const line = raw.slice(0, /(^|\s)%%/.exec(raw)?.index).trim()
    if (!line) return
    const fail = (reason: string): never => {
      throw new TritoneError(n, reason)
    }
    // `s`: a line may still hold a \r, a \u2028 or a \u2029, where a `.` without it stops
    const [, word, rest = ''] = /^(-|\S+)\s*(.*)$/s.exec(line)!
    if (!started) {
      if (word !== 'trail') fail('a trail starts with: trail <title>')
      trail.title = unquote(rest)
      started = true
      return
    }
    const said = (what: string) => rest || fail(`${word} needs a text: ${word} <${what}>`)
    const named = (id: string, tone?: string) => {
      if (ids.has(id)) fail(`"${id}" is declared twice`)
      if (tone && !TONES.includes(tone)) fail(`"${tone}" is not a colour. Write one of: ${TONES.join(', ')}`)
      ids.set(id, n)
    }
    // what is said of a milestone needs one: the last that was written, in the phase that is open
    const of = () => at ?? fail(`"${word}" says something of a milestone: write a milestone before it`)
    switch (word as (typeof STATEMENTS)[number]) {
      case 'subtitle':
        trail.subtitle = unquote(rest)
        return
      case 'start':
        if (trail.start !== undefined) fail('the trail has a start already')
        trail.start = unquote(said('where the way starts'))
        return
      case 'goal':
        if (trail.goal !== undefined) fail('the trail has a goal already: a trail goes to one')
        trail.goal = unquote(said('where the way ends'))
        at = undefined
        return
      case 'phase': {
        const [, id, label = id, tone] = PHASE.exec(rest) ?? fail('write a phase as: phase <id>[Title] in <colour>')
        if (open) fail(`close the phase "${open}" before the next one: a phase is not in a phase`)
        named(id, tone)
        trail.phases.push({ id, label, ...(tone && { tone }) })
        open = id
        at = undefined
        return
      }
      case 'end':
        if (rest) fail('"end" closes the phase that is open: write it alone on its line')
        if (!open) fail('"end" closes a phase, and none is open')
        open = undefined
        at = undefined
        return
      case 'milestone': {
        const [, id, kind, title = id, after, icon, tone] =
          MILESTONE.exec(rest) ?? fail('write a milestone as: milestone <id>[Title](kind) icon <name> in <colour>')
        if (kind && after) fail(`"${id}" has two kinds: write one, like ${id}[${title}](${kind})`)
        named(id, tone)
        at = {
          id,
          title,
          ...((kind ?? after) && { kind: kind ?? after }),
          ...(icon && { icon }),
          ...(tone && { tone }),
          items: [],
          tags: [],
          risks: [],
          set: [],
          say: [],
          ...(open && { phase: open }),
        }
        trail.milestones.push(at)
        return
      }
      case '-':
        of().items.push(said('what it takes'))
        return
      case 'tag':
        of().tags.push(said('a word or two'))
        return
      case 'by':
        if (of().by !== undefined) fail(`"${of().id}" is due once: it is already by ${of().by}`)
        of().by = said('when it is due')
        return
      case 'owner':
        if (of().owner !== undefined) fail(`"${of().id}" has an owner already: ${of().owner}`)
        of().owner = said('who carries it')
        return
      case 'risk':
        of().risks.push(said('what could stop it'))
        return
      case 'say':
        of().say.push(said('text'))
        return
      case 'set': {
        // the name is what comes before the first =, less its spaces, as in a story
        const set = /^(.[^=]*)=\s*(.+)$/s.exec(rest) ?? fail('write a metric as: set <name> = <value>')
        of().set.push({ metric: unquote(set[1].trimEnd()), value: unquote(set[2]) })
        return
      }
      case 'now': {
        if (rest) fail('"now" says where the team is: write it alone on its line, under its milestone')
        const here = trail.milestones.indexOf(of())
        if (trail.now !== undefined)
          fail(`the team is at one milestone, and it is already at "${trail.milestones[trail.now].id}"`)
        trail.now = here
        return
      }
    }
    // what the line shows of its mistake: a statement with a capital, a message of a story, and else what a line may be
    const lower = word.toLowerCase() as (typeof STATEMENTS)[number]
    if (lower !== word && STATEMENTS.includes(lower))
      fail(`"${word}" is written in lower case: ${lower}${line.slice(word.length)}`)
    if (/<->|--?>/.test(line))
      fail(`cannot read "${line}". A trail has no messages: its milestones follow one another as they are written`)
    fail(`cannot read "${line}". A line of a trail starts with one of: ${STATEMENTS.join(', ')}`)
  })

  if (!started) throw new TritoneError(1, 'a trail starts with: trail <title>')
  if (open) throw new TritoneError(ids.get(open)!, `the phase "${open}" is never closed. Close it with: end`)
  return trail
}

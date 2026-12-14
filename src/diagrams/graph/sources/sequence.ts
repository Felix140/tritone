import { type Step, type Story, TONES } from '../../story/types'
import { decodeEntities, decodeMermaidCodes } from './entities'

/**
 * The part of Mermaid's sequence db this source reads. `getMessages()` is everything the text says in the order it
 * says it, a record each: a message, a note, where a block opens, turns to its next part and closes, and what only
 * its own drawing shows. `LINETYPE` names what each record is.
 */
interface SequenceDb {
  getActorKeys(): string[]
  getActors(): Map<string, { description?: string; type?: string }>
  getBoxes(): { name?: string; actorKeys: string[] }[]
  getMessages(): { from?: string; to?: string; message?: unknown; type?: number }[]
  getDiagramTitle?(): string | undefined
  LINETYPE: Record<string, number>
}

// What a participant is drawn as, by the type Mermaid gives it: the kind of actor nearest to its sign there. Any
// other, a `participant`, a `control` and an `entity` among them, is a service
const KINDS: Record<string, string> = {
  actor: 'user',
  database: 'database',
  queue: 'queue',
  collections: 'fleet',
  boundary: 'gateway',
}
// The blocks of a sequence diagram, by the record that opens one or turns it to its next part, each with the word a
// step in it is said with. A `rect` is a colour behind its messages, and says nothing
const BLOCKS: Record<string, string> = {
  LOOP_START: 'Loop',
  ALT_START: 'If',
  ALT_ELSE: 'Otherwise',
  OPT_START: 'Optional',
  PAR_START: 'In parallel',
  PAR_OVER_START: 'In parallel',
  PAR_AND: 'In parallel',
  CRITICAL_START: 'Critical',
  CRITICAL_OPTION: 'Option',
  BREAK_START: 'Break',
}
const TURNS = ['ALT_ELSE', 'PAR_AND', 'CRITICAL_OPTION']
/** What a step says of a block it is in: its word, and what the text says of the block after it. */
const said = (word = '', text: string) => (word && text ? `${word}: ${text}` : word)
/**
 * A text on one line, as Mermaid shows it: it writes the text of a sequence diagram as it is, every sign of it, and
 * breaks its line at a `<br>`, which is a space here, since a label of Tritone is one line. `Map<String, Int>` and
 * `retries < 3, timeout > 5s` stay whole. An entity code is the character it names, `#9829;` a `♥`, as in Mermaid's
 * drawing: it is read before the spaces are gathered, so `#10;` is a space.
 */
const unbroken = (text?: string) =>
  decodeMermaidCodes((text ?? '').replace(/<\/?br\s*\/?>/gi, ' '))
    .replace(/\s+/g, ' ')
    .trim()
/**
 * The name of a box or the title, the two texts Mermaid hands sanitized, `a &lt; b`, as it does a label of a
 * flowchart, on one line and as they were written: `decodeEntities` reads them before the entity codes are read, so
 * `#amp;lt;` is `&lt;` and not `<`.
 */
const written = (text?: string) =>
  decodeMermaidCodes(decodeEntities((text ?? '').replace(/<\/?br\s*\/?>/gi, ' ')))
    .replace(/\s+/g, ' ')
    .trim()

/**
 * A sequence diagram as a story, which plays it a message at a time: what Mermaid draws as arrows down a page is
 * here one step after the other.
 *
 * - A participant is an actor, with its id and its name, in the kind of `KINDS` for its type. A `box` is a zone,
 *   in a colour of `TONES` in turn, as the groups of a graph drawn flat: the five that are no grey. The actors of
 *   a zone are declared together, so those of a box come at the place of its first.
 * - A message is a step, named with its text, and the message of that step: a solid line goes, a dotted one comes
 *   back, and one with a tip at both ends goes both ways. A half arrow written the other way round, with its tip at
 *   its first participant, goes from the second to the first. What a participant sends itself has no route to run
 *   along: its step has no message, and its text is a note on that participant.
 * - A note is pinned on its participant, the first of two it is `over`, and said beside the scene after the name
 *   of who it is on, since a label on the floor is cut where it is long. It is of the step of the message before it.
 *   At the start, and where a block opens, turns or closes, it is of the message after it; where none comes before
 *   the block turns or closes, or the text ends, it has a step of its own, with no message.
 * - A block (`loop`, `alt`, `opt`, `par`, `critical`, `break`) is not drawn: its messages are steps in the order
 *   written, and each says the blocks it is in beside the scene, the outermost first, as `Loop: every minute`.
 * - Activations, `autonumber`, `create` and `destroy`, links and the colour of a `rect` or of a box are of Mermaid's
 *   own drawing: a step is numbered by its player, and an actor comes on the floor with the first step it plays in.
 * - An actor moved stands on the cell `places` gives it, the first two numbers of its place in `flat`: a cell is the
 *   same on the floor and flat, so both views read the one line.
 */
export function fromSequence(db: unknown, places: Map<string, number[]>): Story {
  const sequence = db as SequenceDb
  const named = new Map(Object.entries(sequence.LINETYPE).map(([name, type]) => [type, name]))
  const boxes = sequence.getBoxes()
  const boxOf = new Map(boxes.flatMap((box, i) => box.actorKeys.map((key) => [key, i] as const)))
  const keys = sequence.getActorKeys()
  // Stories share one namespace for actors and zones, and a box has a name and no id: it is given one no actor has
  const taken = new Set(keys)
  const zones = boxes.map((box, i) => {
    let id = `box ${i + 1}`
    while (taken.has(id)) id = `:${id}`
    taken.add(id)
    return { id, label: written(box.name), tone: TONES[i % 5] }
  })

  const actors = sequence.getActors()
  const name = (id: string) => unbroken(actors.get(id)?.description) || id
  const steps: Step[] = []
  const open: string[] = [] // what is said of each block that is open, the innermost last
  let waiting: [on: string, to: string, text: string][] = [] // the notes of the step that comes next
  let settled = false // whether a note is of the step before it
  const pin = (step: Step, [on, to, text]: (typeof waiting)[number]) => {
    step.notes.push({ actor: on, text })
    step.say.push(`${name(on)}${to === on ? '' : ` and ${name(to)}`}: ${text}`)
  }
  const step = (title: string) => {
    const next: Step = { title, messages: [], say: open.filter(Boolean), notes: [], pops: [], set: [] }
    for (const note of waiting) pin(next, note)
    steps.push(next)
    waiting = []
    settled = true
    return next
  }
  // Where a block opens, turns or closes, and at the end: the notes no message came after have a step of their own,
  // which says the blocks they were written in, and the next note is of the message after it
  const part = () => {
    if (waiting.length) step('')
    settled = false
  }
  for (const { from, to, message, type } of sequence.getMessages()) {
    const kind = named.get(type ?? -1) ?? ''
    const text = typeof message === 'string' ? unbroken(message) : ''
    if (kind === 'NOTE') {
      if (from === undefined || !text) continue
      if (settled) pin(steps.at(-1)!, [from, to ?? from, text])
      else waiting.push([from, to ?? from, text])
    } else if (from !== undefined && to !== undefined) {
      const [sender, receiver] = kind.includes('REVERSE') ? [to, from] : [from, to]
      const next = step(text)
      if (sender !== receiver)
        next.messages.push({
          from: sender,
          to: receiver,
          kind: kind.startsWith('BIDIRECTIONAL') ? 'both' : kind.includes('DOTTED') ? 'returns' : 'goes',
          label: text || undefined,
        })
      else if (text) next.notes.push({ actor: sender, text })
    } else if (kind.endsWith('_START') && kind !== 'ACTIVE_START') {
      part()
      // a block of a later Mermaid opens and closes as any does, and says nothing
      open.push(said(BLOCKS[kind], kind === 'RECT_START' ? '' : text))
    } else if (TURNS.includes(kind)) {
      part()
      open[open.length - 1] = said(BLOCKS[kind], text)
    } else if (kind.endsWith('_END') && kind !== 'ACTIVE_END') {
      part()
      open.pop()
    }
  }
  part()

  return {
    title: written(sequence.getDiagramTitle?.()),
    actors: [...new Set(keys.flatMap((key) => boxes[boxOf.get(key) ?? -1]?.actorKeys ?? [key]))].map((id) => {
      const [col, row] = places.get(id) ?? []
      return {
        id,
        kind: KINDS[actors.get(id)?.type ?? ''] ?? 'service',
        label: name(id),
        ...(boxOf.has(id) && { zone: zones[boxOf.get(id)!].id }),
        // last: a player that moves an actor gives it this, and knows the story again by its text when it comes back
        ...(Number.isSafeInteger(col) && Number.isSafeInteger(row) && { at: [col, row] as [number, number] }),
      }
    }),
    zones,
    steps,
  }
}

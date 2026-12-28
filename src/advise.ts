import { isStory } from './diagrams/story/language/detect'
import { parseStory } from './diagrams/story/language/parser'
import { letter } from './diagrams/story/types'
import { isTrail } from './diagrams/trail/language/detect'
import { marked } from './shared/marks'

/**
 * How much one story holds. Up to `BEST` actors and steps read best; past `MOST` a reader loses the story, and
 * `advise` says so: the shapes of more actors are too small to read on a phone, more steps lose the thread, and
 * a step that says more than `MOST.characters` is a page of text beside a drawing. Steps are counted in each flow of a
 * story that has flows. Drawn flat, a story of more actors than that is a map for a wide screen, which holds up to
 * `MOST.map` of them. The same numbers are in docs/language.md, docs/choosing.md and the description of the MCP server,
 * and tests hold them to these. So is `WHOLE`, handed on from the story beside them: from how many actors a story with
 * flows shows its whole map on the floor in every flow. A trail holds as many milestones as a story holds steps, each
 * a step of its player, and a card up to `MOST.items` items: more, and it is taller than the room its station has.
 */
export const BEST = { actors: 8, steps: 7 }
export const MOST = { actors: 12, steps: 12, characters: 280, map: 40, items: 4 }
export { WHOLE } from './diagrams/story/types'

/**
 * What would make a story easier to follow, one sentence each, and nothing when it reads well. Advice is not a
 * mistake: the story is drawn all the same, and whoever wrote it, a person in the editor or a model that called a
 * tool, decides what to do with it. It names a step by its number and a flow by its letter, and never quotes the story,
 * so it holds no word of the text it is about. Too many actors are said three ways: as a map, when no step plays
 * anything between them; as several stories on one floor, when a step starts with nobody the step before it in its flow
 * used; and as one story with too many in it otherwise. Too many steps are counted in each flow of a story that has
 * flows, which a reader follows one at a time, and in the whole story otherwise. A story asked for with the `model` it
 * is drawn in, `flat`, is told of too many actors as a map is: what it is read on, and how many it holds. A story with
 * a mistake throws it, as `render` does. A trail is told of too many milestones, and of a milestone with too many
 * items, by its number, and one with a mistake throws nothing. A text that is neither, such as Mermaid, gets no advice.
 */
export function advise(text: string, model?: string): string[] {
  if (isTrail(text)) {
    // counted on the lines, with no parser: a trail with a mistake is advised all the same, and a page of stories,
    // whose player reads `BEST` here, fetches nothing of a trail
    const milestones: number[] = []
    for (const line of text.split('\n').map((line) => line.trim())) {
      if (/^milestone\s/.test(line)) milestones.push(0)
      else if (line.startsWith('-') && milestones.length) milestones[milestones.length - 1]++
    }
    const long = milestones.flatMap((items, i) => (items > MOST.items ? [i + 1] : []))
    return [
      ...(milestones.length > MOST.steps
        ? [
            `${milestones.length} milestones: past ${MOST.steps} a reader loses the way. Keep the ones that decide it, up to ${BEST.steps}, or tell each phase as a trail of its own.`,
          ]
        : []),
      ...(long.length
        ? [
            `${long.length === 1 ? `Milestone ${long[0]} has` : `Milestones ${long.slice(0, -1).join(', ')} and ${long.at(-1)} have`} more than ${MOST.items} items: a card reads at a glance with up to ${MOST.items}. Keep what decides it, and leave the rest to the text around the trail.`,
          ]
        : []),
    ]
  }
  if (!isStory(text)) return []
  const { actors, steps, flows = [] } = parseStory(text)
  const advice: string[] = []
  // the flow of each step, where the story has flows
  const flowOf = steps.map((_, i) => flows.filter((flow) => flow.first <= i).length)
  // who each step brings on stage: who sends, who gets, who has a note or something that springs up. A step that
  // only narrates brings nobody
  const casts = steps.flatMap((step, i) => {
    const on = new Set([
      ...step.messages.flatMap((message) => [message.from, message.to]),
      ...[...step.notes, ...step.pops].map((mark) => mark.actor),
    ])
    return on.size ? [{ on, flow: flowOf[i] }] : []
  })
  const cast = Math.max(0, ...casts.map(({ on }) => on.size))
  // A step that shares no actor with the one before it in its flow starts another subject: one walk, however long, has
  // none. The first step of a flow starts where it likes
  const apart = casts.some(
    ({ on, flow }, at) =>
      at > 0 && casts[at - 1].flow === flow && ![...on].some((actor) => casts[at - 1].on.has(actor)),
  )
  if (actors.length > MOST.actors)
    advice.push(
      model === 'flat'
        ? actors.length > MOST.map
          ? `${actors.length} actors: drawn flat, a map holds up to ${MOST.map} on a wide screen. Draw what the system is made of as a graph, Mermaid text in a model, and tell each flow as a story of its own.`
          : `${actors.length} actors: drawn flat, a map of more than ${MOST.actors} is for a wide screen, where it holds up to ${MOST.map}. On a phone its names are too small to read: follow it there with Motion, or zoom into it.`
        : !cast
          ? `${actors.length} actors: past ${MOST.actors} their shapes and names are too small to read on a phone. A map of that many parts reads better as a graph, Mermaid text in a model, or as a few maps of up to ${BEST.actors}.`
          : apart && cast <= BEST.actors
            ? `${actors.length} actors, and no step uses more than ${cast} of them: these are several stories on one floor, and on a phone their shapes and labels are too small to read. Tell each flow as a story of its own, with only the actors it uses, or, to show that they share the map, as a flow of this story.`
            : `${actors.length} actors: past ${MOST.actors} their shapes and labels are too small to read on a phone. Keep the ones the reader needs, up to ${BEST.actors}, or tell the story as several stories.`,
    )

  // a reader follows one flow at a time: the steps of each flow are counted where the story has flows
  const walks = flows.length
    ? flows.map((flow, f) => (flows[f + 1]?.first ?? steps.length) - flow.first)
    : [steps.length]
  const over = walks.flatMap((count, f) => (count > MOST.steps ? [letter(f)] : []))
  const most = Math.max(...walks)
  if (over.length && !flows.length)
    advice.push(
      `${steps.length} steps: past ${MOST.steps} a reader loses the thread. Split the story where its subject changes, up to ${BEST.steps} steps each: into stories of their own, or into flows of this one.`,
    )
  else if (over.length)
    advice.push(
      `${over.length === 1 ? `Flow ${over[0]} has ${most} steps` : `Flows ${over.slice(0, -1).join(', ')} and ${over.at(-1)} have more than ${MOST.steps} steps, up to ${most} in flow ${letter(walks.indexOf(most))}`}: past ${MOST.steps} a reader loses the thread. Split ${over.length === 1 ? 'it' : 'each'} where its subject changes, into flows of up to ${BEST.steps} steps.`,
    )

  // what a step says beside its drawing: its narration and its idea, which share one column of the player, without
  // the `==` of marked words, which the player does not show. Each line is read for them on its own, as the player
  // reads it
  const said = steps.map((step) =>
    [...step.say, step.idea ?? ''].reduce((sum, words) => sum + marked(words)[0].length, 0),
  )
  const long = said.flatMap((characters, index) => (characters > MOST.characters ? [index + 1] : []))
  if (long.length) {
    const most = Math.max(...said)
    const where =
      long.length === 1
        ? `Step ${long[0]} says ${most} characters`
        : `${long.length === said.length ? 'Every step says' : `Steps ${long.slice(0, -1).join(', ')} and ${long.at(-1)} say`} more than ${MOST.characters} characters, up to ${most} in step ${said.indexOf(most) + 1}`
    advice.push(
      `${where}: with the drawing on screen a reader takes in about ${MOST.characters}, a sentence or two. Keep what ${long.length === 1 ? 'it' : 'each step'} shows, and leave the rest to the text around the story.`,
    )
  }
  return advice
}

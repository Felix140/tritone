import type { Actor, Step, Story } from '../story/types'
import type { Trail } from './types'

/** A step is a station, in reading order: the first is where the way starts, where nothing walks yet, and each one
 * after it walks from the station before to its own. The story player owns navigation and the clock, and is
 * handed no metric: what a milestone sets is on its card. It shows no narration of a trail either: what is said of a
 * milestone is on its card, and the words of a step are what a screen reader is told. The ribbon projection places the stations.
 * A station springs up when the walk has landed there, which is a `pop` of the step: the clock keeps the step on for
 * it, and under Motion the station comes part by part in that time (see `ribbon`). */
export function storyOf(trail: Trail): { story: Story; opens: number } {
  const tones = new Map(trail.phases.map((phase) => [phase.id, phase.tone]))
  const actors: Actor[] = [{ id: ':start', kind: 'home', label: trail.start ?? 'Start' }]
  const start = { title: 'Start', say: trail.start ? [trail.start] : [], set: [], messages: [], notes: [], pops: [] }
  const steps: Step[] = [start]
  function station(actor: Actor, title: string, say: string[]) {
    const from = actors[actors.length - 1].id
    actors.push(actor)
    const pops = [{ actor: actor.id, text: title, after: 1 }]
    steps.push({ title, say, set: [], messages: [{ from, to: actor.id, kind: 'goes' }], notes: [], pops })
  }
  for (const m of trail.milestones) {
    station(
      {
        id: m.id,
        kind: m.kind ?? m.icon ?? 'check',
        label: m.title,
        icon: m.kind ? m.icon : undefined,
        tone: m.tone ?? tones.get(m.phase ?? ''),
        zone: m.phase,
      },
      m.title,
      m.say,
    )
  }
  if (trail.goal !== undefined) station({ id: ':goal', kind: 'flag', label: trail.goal }, 'Goal', [trail.goal])
  return {
    story: { title: trail.title, subtitle: trail.subtitle, actors, zones: trail.phases, steps, road: true },
    // the step of the milestone the team is at, or the start
    opens: (trail.now ?? -1) + 1,
  }
}

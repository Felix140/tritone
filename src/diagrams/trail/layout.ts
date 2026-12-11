import type { Actor, Step, Story } from '../story/types'
import type { Trail } from './types'

/** One step walks from the preceding station to a milestone. The story player owns navigation,
 * narration, metrics and the clock. The ribbon projection places the stations in reading order.
 * A station springs up when the walk has landed there, which is a `pop` of the step: the clock keeps the step on for
 * it, and under Motion the station comes part by part in that time (see `ribbon`). */
export function storyOf(trail: Trail): { story: Story; opens: number } {
  const tones = new Map(trail.phases.map((phase) => [phase.id, phase.tone]))
  const actors: Actor[] = [{ id: ':start', kind: 'home', label: trail.start ?? 'Start' }]
  const steps: Step[] = []
  function station(actor: Actor, title: string, say: string[], set: Step['set']) {
    const from = actors[actors.length - 1].id
    actors.push(actor)
    const pops = [{ actor: actor.id, text: title, after: 1 }]
    steps.push({ title, say, set, messages: [{ from, to: actor.id, kind: 'goes' }], notes: [], pops })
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
      m.set,
    )
  }
  if (trail.goal !== undefined) station({ id: ':goal', kind: 'flag', label: trail.goal }, 'Goal', [trail.goal], [])
  return {
    story: { title: trail.title, subtitle: trail.subtitle, actors, zones: trail.phases, steps, road: true },
    opens: trail.now ?? 0,
  }
}

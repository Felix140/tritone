import type { Diagram } from '../../shared/diagram'
import { findIcons } from '../../shared/icons'
import { filmStory, iconNames, mountStory, renderStory, TritoneError, tools } from '../story'
import { TONES } from '../story/types'
import { isTrail } from './language/detect'

/**
 * The trail of a text as the story it is drawn as, with the step it opens on: on the floor, or flat when its model is
 * `flat`, where its path connects rows or a column. The parser, the layout and the drawing of a trail are fetched the
 * first time a text is one, so a page of stories never asks for them, and are handed what they share with the page.
 */
const told = async (text: string, model?: string) => {
  const { readTrail } = await import('./pipeline')
  return readTrail(text, model === 'flat', { TritoneError, TONES }, tools)
}

/**
 * `trail`: the way to a goal, milestone by milestone. A road from where a team is to where it wants to be, a station
 * for each milestone with its card beside it, and a step for each station: the start, then one that walks to each. It is drawn as a story (see `storyOf` in
 * layout.ts), with the clock, camera and player of stories and the trail projection for its floor and flat chart.
 */
export const trail: Diagram = {
  id: 'trail',
  detect: isTrail,
  render: async (text, { step, paper = true, model, links }) => {
    const { story, projection } = await told(text, model)
    const icons = await findIcons(iconNames(story))
    const view = step === undefined ? { loop: true, paper, icons, links } : { step, motion: false, paper, icons, links }
    return renderStory(story, view, projection.draw(story, view))
  },
  // the player opens on the milestone the team is at, or on the start, unless the page asks for a step
  mount: async (element, text, options, current) => {
    const { story, opens, projection } = await told(text, options.model)
    const icons = await findIcons(iconNames(story))
    if (current && !current()) return
    return mountStory(element, story, { ...options, step: options.step ?? opens }, icons, projection)
  },
  // What a film says of a milestone its writer gave no words is what it takes, the lines of its card: whoever makes
  // the film writes them large, one at a time, where a card is small in a frame. The words of a step are drawn
  // nowhere on a trail, so the drawing is the same
  film: async (text, options) => {
    const { story, trail: read, projection } = await told(text, options.model)
    const steps = story.steps.map((step, k) =>
      step.say.length ? step : { ...step, say: read.milestones[k - 1]?.items ?? [] },
    )
    return filmStory({ ...story, steps }, projection, options)
  },
}

import type { Diagram } from '../../shared/diagram'
import { findIcons } from '../../shared/icons'
import { iconNames, mountStory, renderStory, seen, TritoneError } from '../story'
import { TONES } from '../story/types'
import { isTrail } from './language/detect'

/**
 * The trail of a text as the story it is drawn as, with the step it opens on: on the floor, or flat when its model is
 * `flat`, where its road sways down the drawing. The parser and the layout of a trail are fetched the
 * first time a text is one, so a page of stories never asks for them, and are handed what they share with the page.
 */
export const told = async (text: string, model?: string) => {
  const { parseTrail, storyOf } = await import('./pipeline')
  return storyOf(parseTrail(text, { TritoneError, TONES }), model === 'flat')
}

/**
 * `trail`: the way to a goal, milestone by milestone. A road from where a team is to where it wants to be, a station
 * for each milestone with its card beside it, and a step that walks to each. It is drawn as a story (see `storyOf` in
 * layout.ts), with the drawings and the player of stories, so it plays, loops as a picture and is seen flat as one is.
 */
export const trail: Diagram = {
  id: 'trail',
  detect: isTrail,
  render: async (text, { step, paper = true, model, links }) => {
    const { story } = await told(text, model)
    const [icons, projection] = await Promise.all([findIcons(iconNames(story)), seen(model)])
    const view = step === undefined ? { loop: true, paper, icons, links } : { step, motion: false, paper, icons, links }
    return renderStory(story, view, projection.draw(story, view))
  },
  // the player opens on the milestone the team is at, unless the page asks for a step
  mount: async (element, text, options) => {
    const { story, opens } = await told(text, options.model)
    const [icons, projection] = await Promise.all([findIcons(iconNames(story)), seen(options.model)])
    return mountStory(element, story, { ...options, step: options.step ?? opens }, icons, projection)
  },
}

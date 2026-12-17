import type { Diagram } from '../../shared/diagram'
import { findIcons } from '../../shared/icons'
import { isStory } from './language/detect'
import { arrange, parseStory, TritoneError } from './language/parser'
import { mountStory } from './mount/player'
import { iconNames, isometric, renderStory } from './render/renderer'
import { tools } from './render/tools'

/**
 * How a story is seen: on the floor, or flat when its model is `flat`. The flat view is fetched the first time a story
 * is asked for flat, so a page of stories on the floor never asks for it, and it is handed the tools of this page,
 * which it shares with the floor. Any other model is the floor, with no error.
 */
export const seen = async (model?: string, reserve = false) =>
  model === 'flat' ? (await import('./flat/render')).flat(tools, reserve) : isometric

/**
 * `story`: Tritone's own language. Actors on an isometric floor, or on the same floor seen from above as a flat map,
 * and steps that play messages between them. The icons a story names are found once, before its first drawing: the
 * player draws every step with them, and waits for none.
 */
export const story: Diagram = {
  id: 'story',
  detect: isStory,
  // a picture that stands on its own brings its paper: every step in a loop, or with a `step` that one, settled
  render: async (text, { step, paper = true, model, links }) => {
    const told = parseStory(text)
    const [icons, projection] = await Promise.all([findIcons(iconNames(told)), seen(model)])
    const view = step === undefined ? { loop: true, paper, icons, links } : { step, motion: false, paper, icons, links }
    return renderStory(told, view, projection.draw(told, view))
  },
  mount: async (element, text, options, current) => {
    const told = parseStory(text)
    const [icons, projection] = await Promise.all([findIcons(iconNames(told)), seen(options.model)])
    if (current && !current()) return
    return mountStory(element, told, options, icons, projection)
  },
  arrange: (text, moved) => arrange(text, moved.at as Record<string, [number, number] | [] | undefined>),
}

// What the graph draws its model `flat` with, the flat map of stories: how a story is seen, its picture and its player.
// A trail is drawn with them too, and takes the icons a story names and the mistake of a text with its line.
// Another diagram reaches the story here, and takes nothing else of it but its words, `types.ts`: see package.test.ts
export { iconNames, mountStory, renderStory, TritoneError }

export { tools }
export type { Projection, Route, StoryView } from './render/renderer'
export type { Tools } from './render/tools'

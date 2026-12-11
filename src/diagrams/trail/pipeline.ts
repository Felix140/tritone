import type { Tools } from '../story'
import { type Handed, parseTrail } from './language/parser'
import { storyOf } from './layout'
import { ribbon } from './render'

/** Fetched only for a trail. The page and the image endpoint supply their own copy of the story tools. */
export function readTrail(text: string, flat: boolean, parser: Handed, tools: Tools) {
  const trail = parseTrail(text, parser)
  return { ...storyOf(trail), projection: ribbon(trail, flat, tools) }
}

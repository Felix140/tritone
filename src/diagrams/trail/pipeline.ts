// What stands between the text of a trail and the story it is drawn as: one piece, fetched by `index.ts` the first
// time a text is read as a trail. A page of stories never asks for it.
export { parseTrail } from './language/parser'
export { storyOf } from './layout'

/**
 * True for the text of a story: the first line that is not a comment starts with the keyword. A file of its own,
 * so the highlighter and the image endpoint can ask without carrying the parser, the renderer or the player.
 */
export const isStory = (text: string) => /^\s*story\b/.test(text.replace(/^\s*%%.*$/gm, ''))

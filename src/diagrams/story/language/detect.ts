/**
 * True for the text of a story: the first line that is not blank or a comment starts with the keyword. A file of its
 * own, so the highlighter and the image endpoint can ask without carrying the parser, the renderer or the player.
 * Read a line at a time: a regex with `^\s*` and the flag `m` went over every blank line after each, for seconds.
 */
export const isStory = (text: string) => {
  const first = text
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith('%%'))
  return /^story\b/.test(first ?? '')
}

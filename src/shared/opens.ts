/**
 * True for a text whose first line that is not blank or a comment starts with `word`: how a text in a language of
 * Tritone's own says which diagram it is, `story` or `trail`. A file of its own, so the highlighter and the image
 * endpoint can ask without carrying a parser, a renderer or a player. Read a line at a time: a regex with `^\s*` and
 * the flag `m` went over every blank line after each, for seconds.
 */
export const opens = (text: string, word: string) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .find((line) => line && !line.startsWith('%%'))
    ?.split(/[^\w]/, 1)[0] === word

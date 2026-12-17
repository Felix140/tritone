/**
 * A mistake in the text, with the line it is on, which a page can mark: of a story, of a trail, and of the place of
 * a node a reader moved in a Mermaid text.
 */
export class TritoneError extends Error {
  constructor(
    public line: number,
    reason: string,
  ) {
    super(`Tritone: line ${line}: ${reason}`)
  }
}

/**
 * What a text that is not a story is told where no Mermaid can read it. `graph` says it before it fetches
 * anything, and the image endpoint says it of every such text: an image is drawn with no Mermaid at hand. A file
 * of its own, so the endpoint carries these two lines and nothing else of a graph.
 */
export const unread = (text: string) =>
  text.trim()
    ? 'Tritone: this text is not a story, so it is read as Mermaid, and Mermaid is not loaded. Load it first, or pass it to initialize().'
    : 'Tritone: there is nothing to draw, the text is empty'

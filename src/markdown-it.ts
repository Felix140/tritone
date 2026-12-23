import { encode } from './shared/address'
import { esc } from './shared/escape'

export type MarkdownOptions =
  | {
      /** Address of a hosted Tritone site, with no trailing slash: where `embed.html` and `svg/` live. */
      host: string
      /** `iframe`: the interactive player. `image`: the self-playing SVG, for renderers that strip iframes. */
      as?: 'iframe' | 'image'
      /**
       * The height of the iframe, in pixels, at any width. With none it is as wide as its place and 16 by 10, so it
       * grows with its page, and 560 pixels tall at least.
       */
      height?: number
    }
  /** `element`: the text itself in a `<pre class="tritone">`, for a page that loads Tritone and calls `run()`. */
  | { as: 'element' }

/** The slice of a markdown-it instance this plugin touches: Tritone does not depend on markdown-it. */
interface MarkdownIt {
  // `undefined` is said beside the `?`, as markdown-it says it: `exactOptionalPropertyTypes` tells the two apart
  renderer: { rules: { fence?: Rules['fence'] | undefined } }
}

interface Rules {
  // a method, not a property: under `strict` the parameters of a method may fit either way, so the rule of a real
  // markdown-it, whose tokens hold more than these two fields, still fits
  fence(tokens: { info: string; content: string }[], index: number, ...rest: never[]): string
}

/**
 * markdown-it plugin: a fenced block tagged `tritone` becomes the diagram. A word after the tag is the model a
 * block of Mermaid text is drawn in: ` ```tritone city `. For a story or a trail, `flat` selects the map or the chart.
 *
 *     md.use(tritone, { host: 'https://diagrams.example.com' })
 *     md.use(tritone, { as: 'element' }) // no hosted site: the page itself loads Tritone and calls `run()`
 */
export default function tritoneMarkdown(md: MarkdownIt, options: MarkdownOptions) {
  const fence = md.renderer.rules.fence
  md.renderer.rules.fence = (tokens, index, ...rest) => {
    const token = tokens[index]
    const [tag, model] = token.info.trim().split(/\s+/)
    if (tag !== 'tritone') return fence ? fence(tokens, index, ...rest) : ''
    // what a block holds is written by whoever wrote the Markdown: escaped, it cannot end the element it is in
    if (options.as === 'element') {
      return `<pre class="tritone"${model ? ` data-model="${esc(model)}"` : ''}>${esc(token.content)}</pre>\n`
    }
    // the encoded source is URL-safe base64, and `host` comes from the site's own configuration. The model is
    // written by whoever wrote the Markdown: percent-encoded, it cannot end the attribute it is in
    const source = encode(token.content)
    // A frame and a picture are named after what they show, so two of one page are told apart: the title of the
    // story or of the trail, on its first line that is not blank or a comment, without the quotes it may be written
    // in, as the parsers read it. Read a line at a time, as `opens` is. Mermaid text is never read here: it keeps
    // the name of any diagram, as a story with no title does, or with one of spaces alone, which names nothing
    const first = token.content
      .split('\n')
      .map((line) => line.replace(/(^|\s)%%.*/s, '').trim())
      .find(Boolean)
    const title = first?.match(/^(?:story|trail)\s+(.*)$/s)?.[1].replace(/^"(.*)"$/, '$1')
    const name = esc(title?.trim() || 'Tritone diagram')
    return options.as === 'image'
      ? `<p><img src="${options.host}/svg/${source}.svg${model === 'flat' ? '?model=flat' : ''}" alt="${name}" loading="lazy"></p>\n`
      : // a page that says a height keeps a frame that tall: only the frame of a page that says none grows
        `<iframe src="${options.host}/embed.html${model ? `?model=${encodeURIComponent(model)}` : ''}#${source}" title="${name}" loading="lazy" style="border:0;width:100%;${options.height == null ? 'aspect-ratio:16/10;min-height:560px' : `height:${Number(options.height)}px`}"></iframe>\n`
  }
}

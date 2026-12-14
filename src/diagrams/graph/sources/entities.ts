/**
 * Decode HTML entities left by DOMPurify after tags are stripped from Mermaid text.
 * `&amp;` runs last so `&amp;lt;` decodes to `&lt;` instead of `<`.
 */
export const decodeEntities = (text: string): string =>
  text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')

const NAMED_CODES: Record<string, string> = {
  quot: '"',
  amp: '&',
  lt: '<',
  gt: '>',
  apos: "'",
  nbsp: ' ',
  infin: '∞',
}

const isXmlChar = (cp: number) =>
  cp === 0x9 ||
  cp === 0xa ||
  cp === 0xd ||
  (cp >= 0x20 && cp <= 0xd7ff) ||
  (cp >= 0xe000 && cp <= 0xfffd) ||
  (cp >= 0x10000 && cp <= 0x10ffff)

/**
 * Decode Mermaid's internal entity-code placeholders (`ﬂ°°<digits>¶ß` and `ﬂ°<name>¶ß`).
 * Call after `decodeEntities` so `#amp;lt;` becomes `&lt;` rather than `<`.
 * Code points disallowed in XML 1.0/SVG and unknown names stay in their original `#...;` form.
 */
export const decodeMermaidCodes = (text: string): string =>
  text
    .replace(/ﬂ°°(\+?\d+)¶ß/g, (_, digits: string) => {
      const cp = Number(digits)
      return isXmlChar(cp) ? String.fromCodePoint(cp) : `#${digits};`
    })
    .replace(/ﬂ°(\w+)¶ß/g, (_, name: string) =>
      Object.hasOwn(NAMED_CODES, name) ? NAMED_CODES[name] : `#${name};`,
    )

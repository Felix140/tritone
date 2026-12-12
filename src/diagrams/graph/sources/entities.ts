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

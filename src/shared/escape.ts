/**
 * Text from a diagram, ready for markup: `&`, `<`, `>` and `"` are written as numbers, so a label, a note or a title
 * cannot end the element or the attribute it is put in. Everything a diagram says passes here on its way to markup:
 * in the renderers, the players, the highlighter and the Markdown plugin. SECURITY.md says why.
 */
export const esc = (text: string) => text.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)

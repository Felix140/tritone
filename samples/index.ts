/**
 * The samples of the package: the stories its tests draw, each one a text that showed a mistake once, and four Mermaid
 * texts a model is tried on. Each is a file of this folder, `<name>.tritone` or `<name>.mmd`, read as it is written, so
 * a test and a page read the same text.
 */
import { readdirSync, readFileSync } from 'node:fs'

const read = (extension: string): Record<string, string> =>
  Object.fromEntries(
    readdirSync(import.meta.dir)
      .filter((file) => file.endsWith(extension))
      .sort()
      .map((file) => [file.slice(0, -extension.length), readFileSync(`${import.meta.dir}/${file}`, 'utf8')]),
  )

/** The stories, by the name of their file: `story` is the order of the README, `flows` the shop of two flows. */
export const stories = read('.tritone')
/**
 * The Mermaid texts: `cycle`, a flowchart that comes back on itself; `nested`, groups in groups, three deep;
 * `architecture`, with names that fill a line; `sankey`, with amounts from 6 to 46.
 */
export const graphs = read('.mmd')

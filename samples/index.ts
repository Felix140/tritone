/**
 * The samples of the package: the stories its tests draw, each one a text that showed a mistake once, two trails, four
 * Mermaid texts a model is tried on, and one that is played as a story. Each is a file of this folder,
 * `<name>.tritone` or `<name>.mmd`, read as it is written, so a test and a page read the same text.
 */
import { readdirSync, readFileSync } from 'node:fs'

const read = (extension: string): Record<string, string> =>
  Object.fromEntries(
    readdirSync(import.meta.dir)
      .filter((file) => file.endsWith(extension))
      .sort()
      .map((file) => [file.slice(0, -extension.length), readFileSync(`${import.meta.dir}/${file}`, 'utf8')]),
  )

// a text in a language of Tritone's own says which it is with its first word
const own = (word: string) =>
  Object.fromEntries(Object.entries(read('.tritone')).filter(([, text]) => text.startsWith(`${word} `)))

/** The stories, by the name of their file: `story` is the order of the README, `flows` the shop of two flows. */
export const stories = own('story')
/**
 * The trails: `trail`, the launch of a paid plan in three phases, with the team at its third milestone, and `roadmap`,
 * as much as a trail holds: twelve milestones in four phases, each with its tags, what it takes, a risk, its metrics,
 * who carries it and what is said of it, with words marked all along.
 */
export const trails = own('trail')
/**
 * The Mermaid texts: `cycle`, a flowchart that comes back on itself; `nested`, groups in groups, three deep;
 * `architecture`, with names that fill a line; `sankey`, with amounts from 6 to 46; and `sequence`, a sequence diagram
 * with what one may hold: an actor, a database in a box, a note, a branch and a message to oneself.
 */
export const graphs = read('.mmd')

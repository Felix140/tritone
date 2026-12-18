import { TritoneError } from '../../../shared/error'

/**
 * Notes for the node panel, written as `%% @nodeId: text`. Mermaid skips `%%` comment lines, so a source with
 * notes is still a valid Mermaid diagram. Several lines for one node are joined, one paragraph each. The id runs
 * to the first colon and may hold spaces: the id of a sankey node is its name. A line that is the place of one of
 * `nodes`, `%% @A:B at 1,0,0 in planes`, is no note: its colon is in the name of the node it moves, and it says
 * nothing of `A`. With nodes `A` and `A: B`, `%% @A: B at 1,0,0 in planes` reads both ways, and is the place.
 */
export function parseNotes(text: string, nodes: Set<string>): Map<string, string> {
  const notes = new Map<string, string>()
  // a line at a time, which a \r ends too, as it does for Mermaid, and the spaces trimmed after: a lazy id or note
  // beside `[ \t]*` tried every way to share out a run of spaces, for seconds on a long line
  for (const line of text.split(/\r\n?|\n/)) {
    const [, name = '', said = ''] = /^[ \t]*%%[ \t]*@([^:]+):(.*)/s.exec(line) ?? []
    const [id, note] = [name.trimEnd(), said.trim()]
    // a line that is no place names no node: not even one named '', which a sankey has when a name is spaces alone
    const [, moved] = PLACE.exec(line) ?? []
    if (!note || (moved !== undefined && nodes.has(moved.trimEnd()))) continue
    const before = notes.get(id)
    notes.set(id, before ? `${before}\n${note}` : note)
  }
  return notes
}

// `%% @api at 1.5,-2,0 in planes`: how far a node was taken from where a model put it. The id is all that comes before
// ` at x,y,z in model`, less its spaces: a lazy id before `[ \t]+at` tried every way to share out a run of them. A
// number is digits and dots, a minus before them, and after them an exponent as JavaScript writes one, `1e-7`: so
// every number `writePlaces` writes is read back, and what `Number` makes of `1..5`, which has that form too, is
// checked before it is a place. The name of the model is words of letters from a to z and A to Z, digits, `_` and
// `-`, with a dot between two of them, `row.v2`: `checkModelName` holds a model to it. The `\s*` at the end takes
// the end of a line, which `writePlaces` keeps with it
const PLACE =
  /^[ \t]*%%[ \t]*@(.+)[ \t]at[ \t]+(-?[\d.]+(?:e[+-]?\d+)?)[ \t]*,[ \t]*(-?[\d.]+(?:e[+-]?\d+)?)[ \t]*,[ \t]*(-?[\d.]+(?:e[+-]?\d+)?)[ \t]+in[ \t]+([\w-]+(?:\.[\w-]+)*)\s*$/
// How far a node may be taken along each axis: in scene units, and in cells on the map of `flat`, where a place is a
// cell. A scene is tens of units wide; a number near the largest there is would make the frame of its drawing infinite
const FAR = 1e6

/**
 * What is wrong with `at`, the place of `id` in `model`, written as `written`: nothing when each of its three is a
 * number within `FAR` of 0. NaN, of `1..5`, Infinity and `null`, which JSON makes of NaN, are not.
 */
const wrong = (id: string, model: string, at: number[], written = at.map(String).join(',')) =>
  at.every((value) => typeof value === 'number' && Math.abs(value) <= FAR)
    ? ''
    : `the position of "${id}" in ${model} needs three numbers from -${FAR} to ${FAR}, as ${model === 'flat' ? '3,2,0' : '1.5,-2,0'}, not ${written}`

/**
 * Refuses the name of a model that a line of its places could not say whole: a node moved in it would never be read
 * back, and its line never written again. Registering a model and writing its places ask the same.
 */
export function checkModelName(model: string) {
  if (PLACE.exec(`%% @a at 0,0,0 in ${model}`)?.[5] !== model)
    throw new Error(
      `Tritone: "${model}" is no name for a model: write letters from a to z and A to Z, digits, "_" and "-", with dots between them, as row.v2`,
    )
}

/**
 * The nodes a reader moved, written as `%% @nodeId at x,y,z in model`: how far each went from the place the model
 * gave it, in scene units. A place belongs to one model, because another model puts the node somewhere else. A line
 * of `model` that names one of `nodes` and whose numbers are not numbers, `1..5`, is a mistake of the text, said with
 * its line. A line of another model is not read, nor one of no node whose numbers are not numbers: it is the words of
 * a note, `%% @api: Upgraded at 2.1.0, 2.1.1, 2.2.0 in stages`.
 */
export function parsePlaces(
  text: string,
  model: string,
  nodes: Set<string>,
): Map<string, [x: number, y: number, z: number]> {
  const places = new Map<string, [number, number, number]>()
  // a line at a time, which a \r ends too, as it does for Mermaid and for `parseNotes`: the line of a mistake is theirs
  for (const [i, line] of text.split(/\r\n?|\n/).entries()) {
    const [, name, x, y, z, of] = PLACE.exec(line) ?? []
    if (of !== model) continue
    const [id, at]: [string, [number, number, number]] = [name.trimEnd(), [Number(x), Number(y), Number(z)]]
    const mistake = wrong(id, model, at, `${x},${y},${z}`)
    if (!mistake) places.set(id, at)
    else if (nodes.has(id)) throw new TritoneError(i + 1, mistake)
  }
  return places
}

/**
 * The cells of the nodes still in the diagram. A sequence diagram has always ignored a fractional cell
 * and the height of a place. Neither it nor a map can put two actors on the same cell.
 */
export function flatCells(ids: string[], places: Map<string, number[]>, sequence = false) {
  const cells = new Map<string, string>()
  const saved = new Map<string, [number, number]>()
  for (const id of ids) {
    const at = places.get(id)
    if (!at) continue
    const [col, row] = at
    const whole = [col, row].every(Number.isSafeInteger)
    if (sequence && !whole) continue
    if (!whole || (!sequence && at[2] !== 0))
      throw new Error(`Tritone: the flat position of "${id}" needs a whole column and row and a zero height`)
    const cell = `${col},${row}`
    if (cells.has(cell))
      throw new Error(`Tritone: "${id}" and "${cells.get(cell)}" both have flat cell ${cell}. Move one to a free cell.`)
    cells.set(cell, id)
    saved.set(id, [col, row])
  }
  return saved
}

/**
 * The same text with `places` as the nodes moved in `model`: the lines of its nodes in that model are written again,
 * at the end, and a node back where the model put it has none. Everything else stays: the places of other models,
 * and a line that names none of its nodes, the words of a note or the place of a node since taken out of the graph.
 * What stays loses the whitespace at its very end and ends in LF, as each new line does: the lines before keep their
 * own ends, a CRLF too.
 * On the flat map a place is the cell a node stands on, two numbers and a third, 0, as a place has three: every cell
 * is one, 0,0 too, and a node with none of its own, `[]`, has no line. A place that is not numbers, `NaN`, is an
 * error, and so is a model no line can name: its line would be read by nobody, and never written again.
 */
export function writePlaces(text: string, places: Record<string, number[] | undefined>, model: string): string {
  checkModelName(model)
  // a line at a time with its own end, a \n, a \r\n or a \r alone, which the text keeps
  const kept = text.split(/(?<=\r(?!\n)|\n)/).filter((line) => {
    const [, name = '', , , , of] = PLACE.exec(line) ?? []
    return of !== model || !Object.hasOwn(places, name.trimEnd())
  })
  const lines = Object.entries(places).flatMap(([id, at = []]) => {
    if (!(model === 'flat' ? at.length : at.some((value) => value !== 0))) return []
    const written = [...at, 0, 0].slice(0, 3)
    const mistake = wrong(id, model, written)
    if (mistake) throw new Error(`Tritone: ${mistake}`)
    return [`  %% @${id} at ${written.join(',')} in ${model}`]
  })
  return `${[kept.join('').trimEnd(), ...lines].join('\n')}\n`
}

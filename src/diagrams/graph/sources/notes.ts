/**
 * Notes for the node panel, written as `%% @nodeId: text`. Mermaid skips `%%` comment lines, so a source with
 * notes is still a valid Mermaid diagram. Several lines for one node are joined, one paragraph each. The id runs
 * to the first colon and may hold spaces: the id of a sankey node is its name.
 */
export function parseNotes(text: string): Map<string, string> {
  const notes = new Map<string, string>()
  for (const [, id, note] of text.matchAll(/^[ \t]*%%[ \t]*@([^:\n]+?)[ \t]*:[ \t]*(.+?)[ \t]*$/gm)) {
    const before = notes.get(id)
    notes.set(id, before ? `${before}\n${note}` : note)
  }
  return notes
}

// `%% @api at 1.5,-2,0 in planes`: how far a node was taken from where a model put it
const PLACE =
  /^[ \t]*%%[ \t]*@(.+?)[ \t]+at[ \t]+(-?[\d.]+)[ \t]*,[ \t]*(-?[\d.]+)[ \t]*,[ \t]*(-?[\d.]+)[ \t]+in[ \t]+([\w-]+)[ \t]*$/

/**
 * The nodes a reader moved, written as `%% @nodeId at x,y,z in model`: how far each went from the place the model
 * gave it, in scene units. A place belongs to one model, because another model puts the node somewhere else.
 */
export function parsePlaces(text: string, model: string): Map<string, [x: number, y: number, z: number]> {
  const places = new Map<string, [number, number, number]>()
  for (const line of text.split('\n')) {
    const [, id, x, y, z, of] = PLACE.exec(line) ?? []
    if (of === model) places.set(id, [Number(x), Number(y), Number(z)])
  }
  return places
}

/**
 * The same text with `places` as the nodes moved in `model`: its lines for that model are written again, at the
 * end, and a node back where the model put it has none. Everything else stays, the places of other models too.
 * On the flat map a place is the cell a node stands on, two numbers and a third, 0, as a place has three: every cell
 * is one, 0,0 too, and a node with none of its own, `[]`, has no line.
 */
export function writePlaces(text: string, places: Record<string, number[] | undefined>, model: string): string {
  const kept = text.split('\n').filter((line) => PLACE.exec(line)?.[5] !== model)
  const lines = Object.entries(places).flatMap(([id, at = []]) =>
    (model === 'flat' ? at.length : at.some((value) => value))
      ? [`  %% @${id} at ${[...at, 0].slice(0, 3).join(',')} in ${model}`]
      : [],
  )
  return `${[kept.join('\n').trimEnd(), ...lines].join('\n')}\n`
}

import { type Message, type Story, TONES } from '../story/types'
import type { Graph } from './types'

/**
 * A graph as the flat map of stories, which the model `flat` draws: a story of one step, with no page and no clock.
 *
 * - A node is an actor with its id, its name and its icon: with one its picture is the icon, and with none the shape of
 *   `service`. It stands in the group it stands in directly, as an actor stands in the innermost zone it is declared in.
 * - A group is a zone, in the one it is in, and in a colour of `TONES`, in turn: the five that are no grey. An
 *   outermost group has the colour `tone` gives it in the other models, so it has the same place among them in every
 *   model. A group in a group takes the next in turn, and never the colour of the group around it: a system drawn
 *   inside one cloud is not one colour.
 * - Every edge is a message of the one step, which plays with the one before it, so they all run at once, and carries
 *   no label: a hundred labels at once are no map, and the side of the player says them for the node that is picked. An
 *   edge from a node to itself has no route to run along, and is left out.
 * - A message has the colour of the group its sender stands in directly, which is the colour of that group's plate,
 *   and coral from a node in no group: the arrow and the stream along it say where it comes from. An edge the text
 *   says goes both ways, `<-->`, is two messages, one each way, as two edges written one each way are: two arrows
 *   side by side. The way back never has the colour of the way there: where its own would be the same, between two
 *   nodes of one group, it is mint, or coral beside mint. Two edges the same way are one message.
 * - A node moved on the map stands on the cell `places` gives it: the first two numbers of its place in `flat`, as
 *   `parsePlaces` reads them.
 *
 * The map has no title, as a graph has none: the player then writes no head.
 */
export function mapOf(graph: Graph, places: Map<string, number[]>): Story {
  const edges = graph.edges.filter((edge) => edge.from !== edge.to)
  const cells = new Map<string, string>()
  for (const { id } of graph.nodes) {
    const at = places.get(id)
    if (!at) continue
    const [col, row] = at
    if (![col, row].every(Number.isSafeInteger) || at[2] !== 0)
      throw new Error(`Tritone: the flat position of "${id}" needs a whole column and row and a zero height`)
    const cell = `${col},${row}`
    if (cells.has(cell))
      throw new Error(`Tritone: "${id}" and "${cells.get(cell)}" both have flat cell ${cell}. Move one to a free cell.`)
    cells.set(cell, id)
  }
  // Stories share one namespace for actors and zones. A sankey names each group after its source node.
  // Keep the node IDs for picking and saved positions, and give each plate a distinct ID.
  const taken = new Set(graph.nodes.map(({ id }) => id))
  const zone = new Map<string, string>()
  for (const { id } of [...graph.groups, ...(graph.inner ?? [])]) {
    let name = id
    while (taken.has(name)) name = `:${name}`
    taken.add(name)
    zone.set(id, name)
  }
  const tones = new Map(graph.groups.map(({ id }, i) => [id, TONES[i % 5]]))
  for (const { id, in: outer } of graph.inner ?? []) {
    const next = TONES[tones.size % 5]
    tones.set(id, next !== tones.get(outer!) ? next : TONES[(tones.size + 1) % 5])
  }
  const group = new Map(graph.nodes.map((node) => [node.id, node.in ?? node.group]))
  const links = new Map<string, Message>()
  for (const edge of edges) {
    for (const [from, to] of edge.both
      ? [
          [edge.from, edge.to],
          [edge.to, edge.from],
        ]
      : [[edge.from, edge.to]]) {
      if (links.has(`${from}\u0000${to}`)) continue
      const own = tones.get(group.get(from) ?? '') ?? 'coral'
      const tone = own !== links.get(`${to}\u0000${from}`)?.tone ? own : own === 'mint' ? 'coral' : 'mint'
      links.set(`${from}\u0000${to}`, { from, to, kind: 'goes', tone, with: links.size > 0 })
    }
  }
  return {
    title: '',
    actors: graph.nodes.map((node) => ({
      id: node.id,
      kind: 'service',
      label: node.label,
      icon: node.icon,
      zone: zone.get(node.in ?? node.group ?? ''),
      // last: a player that moves an actor gives it this, and knows the story again by its text when it comes back
      at: places.get(node.id)?.slice(0, 2) as [col: number, row: number] | undefined,
    })),
    zones: [
      ...graph.groups.map(({ id, label, icon }) => ({ id: zone.get(id)!, label, icon, tone: tones.get(id) })),
      ...(graph.inner ?? []).map(({ id, label, icon, in: outer }) => ({
        id: zone.get(id)!,
        label,
        icon,
        tone: tones.get(id),
        in: zone.get(outer!),
      })),
    ],
    steps: [
      {
        title: '',
        messages: [...links.values()],
        say: [],
        notes: [],
        pops: [],
        set: [],
      },
    ],
  }
}

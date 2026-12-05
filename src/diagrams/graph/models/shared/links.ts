import type { Graph } from '../../types'

/** How many edges touch each node. Self-loops and edges to unknown nodes do not count. */
export function countLinks(graph: Graph): Map<string, number> {
  const links = new Map(graph.nodes.map((n) => [n.id, 0]))
  for (const e of graph.edges) {
    if (e.from === e.to || !links.has(e.from) || !links.has(e.to)) continue
    links.set(e.from, links.get(e.from)! + 1)
    links.set(e.to, links.get(e.to)! + 1)
  }
  return links
}

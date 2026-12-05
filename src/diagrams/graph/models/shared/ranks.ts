import type { Graph } from '../../types'

/**
 * The rank of each node: 0 for a node nothing points at, and otherwise one more than the highest rank among the
 * nodes that point at it. So a node where two branches meet comes after the longer of them, and no rank is
 * skipped. Nodes that reach each other, round a cycle, have no order: they share a rank.
 */
export function ranks(graph: Graph): Map<string, number> {
  const out = new Map<string, string[]>(graph.nodes.map((n) => [n.id, []]))
  const into = new Map<string, string[]>(graph.nodes.map((n) => [n.id, []]))
  for (const e of graph.edges) {
    if (e.from === e.to || !out.has(e.from) || !out.has(e.to)) continue
    out.get(e.from)!.push(e.to)
    into.get(e.to)!.push(e.from)
  }

  // shortcut: a search from every node is quadratic, Tarjan's algorithm when graphs have thousands of nodes
  const reach = new Map<string, Set<string>>()
  for (const { id } of graph.nodes) {
    const seen = new Set<string>()
    const queue = [...out.get(id)!]
    for (const next of queue) {
      if (seen.has(next)) continue
      seen.add(next)
      queue.push(...out.get(next)!)
    }
    reach.set(id, seen)
  }

  const rank = new Map<string, number>()
  const of = (id: string): number => {
    if (!rank.has(id)) {
      // the node and what shares a cycle with it are ranked together, after everything that leads into them
      const knot = graph.nodes
        .map((n) => n.id)
        .filter((other) => other === id || (reach.get(id)!.has(other) && reach.get(other)!.has(id)))
      const before = knot.flatMap((member) => into.get(member)!).filter((from) => !knot.includes(from))
      const after = Math.max(0, ...before.map((from) => of(from) + 1))
      for (const member of knot) rank.set(member, after)
    }
    return rank.get(id)!
  }
  for (const { id } of graph.nodes) of(id)
  return rank
}

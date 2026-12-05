import type { Model } from '../types'
import { cone, TOP } from './shared/cone'

/**
 * Cone tree of what no path can avoid: a node hangs under its immediate dominator, the nearest node that every
 * way to it from the entries goes through. The entries are the nodes nothing points at. The edges are drawn as
 * they are, so a node can hang under one it has no edge from.
 */
export const dominators: Model = (graph) => {
  const out = new Map<string, string[]>(graph.nodes.map((n) => [n.id, []]))
  const pointedAt = new Set<string>()
  for (const e of graph.edges) {
    if (e.from === e.to || !out.has(e.from) || !out.has(e.to)) continue
    out.get(e.from)!.push(e.to)
    pointedAt.add(e.to)
  }

  const entries = graph.nodes.map((n) => n.id).filter((id) => !pointedAt.has(id))
  // what the entries still reach when one node is taken out
  const reach = (without?: string) => {
    const seen = new Set<string>()
    const queue = [...entries]
    for (const id of queue) {
      if (id === without || seen.has(id)) continue
      seen.add(id)
      queue.push(...out.get(id)!)
    }
    return seen
  }
  for (const { id } of graph.nodes) if (!reach().has(id)) entries.push(id) // what only a cycle reaches

  // shortcut: a search for every node is quadratic, the Lengauer-Tarjan algorithm when graphs have thousands of nodes
  const above = new Map<string, string[]>(graph.nodes.map((n) => [n.id, []])) // the nodes no way to a node avoids
  for (const { id } of graph.nodes) {
    const left = reach(id)
    for (const n of graph.nodes) if (n.id !== id && !left.has(n.id)) above.get(n.id)!.push(id)
  }

  const children = new Map<string, string[]>([[TOP, []]])
  for (const { id } of graph.nodes) children.set(id, [])
  for (const { id } of graph.nodes) {
    const over = above.get(id)!
    // the nodes above one node are a chain, each under the one before: the nearest has all the others above it
    children.get(over.find((d) => above.get(d)!.length === over.length - 1) ?? TOP)!.push(id)
  }

  return cone(graph, children)
}

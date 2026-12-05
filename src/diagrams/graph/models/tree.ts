import type { Model } from '../types'
import { cone, TOP } from './shared/cone'

/**
 * Cone tree of what reaches what: a node hangs under the first node that reaches it. The tree is the breadth-first
 * one grown from the nodes nothing points at; the remaining edges are drawn across it.
 */
export const tree: Model = (graph) => {
  const out = new Map<string, string[]>(graph.nodes.map((n) => [n.id, []]))
  const pointedAt = new Set<string>()
  for (const e of graph.edges) {
    if (e.from === e.to || !out.has(e.from) || !out.has(e.to)) continue
    out.get(e.from)!.push(e.to)
    pointedAt.add(e.to)
  }

  // being in `children` also means "already in the tree"
  const children = new Map<string, string[]>([[TOP, []]])
  const grow = (root: string) => {
    children.get(TOP)!.push(root)
    children.set(root, [])
    const queue = [root]
    for (const id of queue) {
      for (const next of out.get(id)!) {
        if (children.has(next)) continue
        children.set(next, [])
        children.get(id)!.push(next)
        queue.push(next)
      }
    }
  }
  for (const { id } of graph.nodes) if (!pointedAt.has(id)) grow(id)
  for (const { id } of graph.nodes) if (!children.has(id)) grow(id) // what only a cycle reaches

  return cone(graph, children)
}

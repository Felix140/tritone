import type { Graph, GraphEdge } from '../../types'

/** What an edge carries: its `value`, and 1 when the text gives none. A negative amount carries nothing. */
export const worth = (edge: GraphEdge) => Math.max(0, edge.value ?? 1)

const count = (amount: number) => amount.toLocaleString('en-US', { maximumFractionDigits: 2 })
const share = (part: number, whole: number) => `${Number(((part / whole) * 100).toFixed(1))}%`

/**
 * The amount of each node, `of`: the larger of what its edges bring and what they take away. The whole is what
 * enters the diagram, the amounts of the nodes nothing flows into. `node` and `link` are what the panel says.
 */
export function amounts(graph: Graph) {
  const into = new Map(graph.nodes.map((n) => [n.id, 0]))
  const out = new Map(into)
  for (const e of graph.edges) {
    if (e.from === e.to || !into.has(e.from) || !into.has(e.to)) continue
    out.set(e.from, out.get(e.from)! + worth(e))
    into.set(e.to, into.get(e.to)! + worth(e))
  }
  const of = new Map(graph.nodes.map((n) => [n.id, Math.max(into.get(n.id)!, out.get(n.id)!)]))
  const sources = graph.nodes.filter((n) => !into.get(n.id) && of.get(n.id))
  const whole = sources.reduce((sum, n) => sum + of.get(n.id)!, 0)
  return {
    of,
    /** `2,000 · 20% of Revenue`: the amount of a node, and its share of the whole. */
    node(id: string) {
      const amount = of.get(id) ?? 0
      // the one node everything comes from is the whole: it has no share to tell
      if (!whole || (sources.length === 1 && sources[0].id === id)) return count(amount)
      return `${count(amount)} · ${share(amount, whole)} of ${sources.length === 1 ? sources[0].label : 'the total'}`
    },
    /** `2,000 · 28.6% of Operations`: the amount of an edge, and its share of the node it leaves. */
    link(edge: GraphEdge) {
      const from = of.get(edge.from)
      const name = graph.nodes.find((n) => n.id === edge.from)?.label
      return from ? `${count(worth(edge))} · ${share(worth(edge), from)} of ${name}` : count(worth(edge))
    },
  }
}

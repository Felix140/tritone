import type { Graph, GraphGroup } from '../types'
import { decodeEntities, decodeMermaidCodes } from './entities'
import { standing } from './standing'

/** The part of Mermaid's flowchart db this source reads: `getData()` is what Mermaid hands to its own layouts. */
interface FlowDb {
  getData(): {
    nodes: { id: string; label?: string; parentId?: string; isGroup?: boolean; icon?: string }[]
    edges: { start?: string; end?: string; label?: string; arrowTypeStart?: string }[]
  }
}

// flowchart labels may carry HTML (`<br/>`) and markdown markers: the 3D labels are plain text
const plain = (label?: string) =>
  decodeMermaidCodes(decodeEntities((label ?? '').replace(/<[^>]*>/g, ' ')))
    .replace(/\s+/g, ' ')
    .trim()

export function fromFlowchart(db: unknown): Pick<Graph, 'nodes' | 'groups' | 'inner' | 'edges'> {
  const data = (db as FlowDb).getData()
  const stand = standing(new Map(data.nodes.map((n) => [n.id, n.parentId])))
  // the icon of `user@{ icon: "lucide:user" }`, kept only where it is written, so a text with none is the graph it was
  const nodes = data.nodes
    .filter((n) => !n.isGroup)
    .map((n) => ({
      id: n.id,
      label: plain(n.label) || n.id,
      ...stand(n.parentId),
      ...(n.icon ? { icon: n.icon } : {}),
    }))
  const ids = new Set(nodes.map((n) => n.id))
  // Mermaid lists subgraphs last-closed first. Reversed, they come in the order they closed: subgraphs side by side
  // in the order written, and one in another before it. `within` puts each after the one it is in, as it was written
  const closed = data.nodes.filter((n) => n.isGroup).reverse()
  const group = (g: (typeof closed)[number]) => ({ id: g.id, label: plain(g.label) || g.id })
  const within = (id: string): GraphGroup[] =>
    closed.filter((g) => g.parentId === id).flatMap((g) => [{ ...group(g), in: id }, ...within(g.id)])
  const outer = closed.filter((g) => !g.parentId)
  const inner = outer.flatMap((g) => within(g.id))
  return {
    nodes,
    groups: outer.map(group),
    ...(inner.length ? { inner } : {}),
    // an edge that ends on a subgraph has no block to land on: dropped. One with a tip at its start too, `<-->`, goes
    // both ways: Mermaid says `none` of the start of every other
    edges: data.edges
      .filter((e) => ids.has(e.start ?? '') && ids.has(e.end ?? ''))
      .map((e) => ({
        from: e.start!,
        to: e.end!,
        label: plain(e.label) || undefined,
        ...((e.arrowTypeStart ?? 'none') === 'none' ? {} : { both: true as const }),
      })),
  }
}

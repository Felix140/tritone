import type { Graph } from '../types'
import { decodeEntities } from './entities'

/** The part of Mermaid's sankey db this source reads: `getGraph()` is what Mermaid hands to its own layout. */
interface SankeyDb {
  getGraph(): { nodes: { id: string }[]; links: { source: string; target: string; value: number }[] }
}

/**
 * A sankey node has no id apart from its name: the name is both id and label. The text has no groups either, and
 * a group is what gives a node its colour, so each name an amount leaves starts one, and a name where an amount
 * ends joins the group of the name that sends it the most: a split and what it splits into share a colour.
 */
export function fromSankey(db: unknown): Pick<Graph, 'nodes' | 'groups' | 'edges'> {
  const raw = (db as SankeyDb).getGraph()
  const nodes = raw.nodes.map((n) => ({ ...n, id: decodeEntities(n.id) }))
  const links = raw.links.map((l) => ({
    ...l,
    source: decodeEntities(l.source),
    target: decodeEntities(l.target),
  }))
  const splits = new Set(links.map((l) => l.source))
  const group = (id: string) =>
    splits.has(id) ? id : links.filter((l) => l.target === id).sort((a, b) => b.value - a.value)[0]?.source
  return {
    nodes: nodes.map((n) => ({ id: n.id, label: n.id, group: group(n.id) })),
    groups: nodes.filter((n) => splits.has(n.id)).map((n) => ({ id: n.id, label: n.id })),
    edges: links.map((l) => ({ from: l.source, to: l.target, value: l.value })),
  }
}

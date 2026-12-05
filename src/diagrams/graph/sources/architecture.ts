import type { Graph } from '../types'
import { standing } from './standing'

/** The part of Mermaid's `architecture-beta` db this source reads. */
interface ArchitectureDb {
  getServices(): { id: string; title?: string; in?: string; icon?: string }[]
  getGroups(): { id: string; title?: string; in?: string; icon?: string }[]
  getEdges(): { lhsId: string; rhsId: string; lhsInto?: boolean; rhsInto?: boolean; title?: string }[]
}

// The name in the parentheses, `logos:aws-lambda` or one of Mermaid's own with no pack, `database`: kept only where
// it is written, so a text with none is the graph it was
const icon = ({ icon }: { icon?: string }) => (icon ? { icon } : {})

export function fromArchitecture(db: unknown): Pick<Graph, 'nodes' | 'groups' | 'inner' | 'edges'> {
  const arch = db as ArchitectureDb
  const groups = arch.getGroups()
  const stand = standing(new Map(groups.map((g) => [g.id, g.in])))
  const nodes = arch.getServices().map((s) => ({ id: s.id, label: s.title ?? s.id, ...stand(s.in), ...icon(s) }))
  const ids = new Set(nodes.map((n) => n.id))
  // Mermaid refuses a group written before the one it is in: in the order written, each comes after that one
  const inner = groups.filter((g) => g.in).map((g) => ({ id: g.id, label: g.title ?? g.id, in: g.in, ...icon(g) }))
  return {
    nodes,
    groups: groups.filter((g) => !g.in).map((g) => ({ id: g.id, label: g.title ?? g.id, ...icon(g) })),
    ...(inner.length ? { inner } : {}),
    // junctions are not services: an edge through one has no block to land on and is dropped
    edges: arch
      .getEdges()
      .filter((e) => ids.has(e.lhsId) && ids.has(e.rhsId))
      // `a:R <-- L:b` points at the left-hand service; every other form reads left to right, and `<-->` goes both ways
      .map((e) =>
        e.lhsInto && !e.rhsInto
          ? { from: e.rhsId, to: e.lhsId, label: e.title }
          : { from: e.lhsId, to: e.rhsId, label: e.title, ...(e.lhsInto && e.rhsInto ? { both: true as const } : {}) },
      ),
  }
}

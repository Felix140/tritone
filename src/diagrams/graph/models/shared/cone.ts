import type { Graph, Item, Scene, Vec3 } from '../../types'
import { surface } from './surface'

const DROP = 2.6 // height between a node and its children
const LEAF = 1.25 // radius of the room a childless node takes: wide enough for its label
export const TOP = '\u0000' // a root above the roots: no Mermaid id can be this

/**
 * Places a cone tree: every node hangs its children on a circle below itself, so a hierarchy reads top to bottom
 * from any side. `children` says what hangs under each node, and under `TOP` for the roots: the model decides it.
 * The links are the edges of the graph, along the tree or across it.
 */
export function cone(graph: Graph, children: Map<string, string[]>): Scene {
  const ring = new Map<string, number>() // radius of the circle a node's children sit on
  const room = new Map<string, number>() // radius of a whole subtree, seen from above
  const measure = (id: string): number => {
    const kids = children.get(id)!.map(measure)
    const widest = Math.max(0, ...kids)
    // a circle long enough for every child's room, with a margin for the chords being shorter than the arcs
    const fit = (kids.reduce((sum, r) => sum + r, 0) / Math.PI) * 1.2
    ring.set(id, kids.length < 2 ? 0 : Math.max(fit, widest))
    room.set(id, kids.length ? ring.get(id)! + widest : LEAF)
    return room.get(id)!
  }
  measure(TOP)

  const at = new Map<string, Vec3>()
  const place = (id: string, x: number, y: number, z: number, facing: number) => {
    at.set(id, [x, y, z])
    const kids = children.get(id)!
    const total = kids.reduce((sum, kid) => sum + room.get(kid)!, 0)
    let angle = facing
    for (const kid of kids) {
      const half = (room.get(kid)! / total) * Math.PI // each child gets a share of the circle as wide as its room
      angle += half
      place(kid, x + Math.cos(angle) * ring.get(id)!, y + Math.sin(angle) * ring.get(id)!, z - DROP, angle)
      angle += half
    }
  }
  place(TOP, 0, 0, DROP, 0)
  at.delete(TOP)
  // the roots are at height 0 and everything hangs below: lift it so the middle of the tree is at the origin
  const lift = -Math.min(0, ...[...at.values()].map((p) => p[2])) / 2
  for (const p of at.values()) p[2] += lift

  const radius = (id: string) => 0.34 + 0.08 * Math.sqrt(children.get(id)!.length)
  const items: Item[] = graph.nodes.map((n) => ({
    kind: 'ball',
    layer: 0,
    at: at.get(n.id)!,
    r: radius(n.id),
    node: n.id,
  }))
  graph.edges.forEach((e, edge) => {
    const a = at.get(e.from)
    const b = at.get(e.to)
    if (!a || !b || a === b) return
    items.push({ kind: 'link', layer: 0, path: [surface(a, b, radius(e.from)), surface(b, a, radius(e.to))], edge })
  })

  return { items, camera: { yaw: 30, pitch: 28 }, yawRange: [-Infinity, Infinity], pitchRange: [0, 50], fog: true }
}

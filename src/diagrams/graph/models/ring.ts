import type { Item, Model, Vec3 } from '../types'
import { countLinks } from './shared/links'
import { surface } from './shared/surface'

const STEP = 2 // distance between neighbours along the ring
const BREAK = 1.2 // extra distance where the group changes
const SLAB = 0.16 // table thickness

/**
 * Chord diagram on a table: the nodes stand in a circle, group by group, and every edge is an arc over the table.
 * Low arcs along the rim stay inside a group; the tall ones across the middle are what couples the groups.
 */
export const ring: Model = (graph) => {
  const seats = [...graph.groups.map((g) => g.id), undefined].flatMap((group) =>
    graph.nodes.filter((n) => n.group === group),
  )
  const groupEnds = (i: number) => seats[i].group !== seats[(i + 1) % seats.length].group
  const around = seats.length * STEP + seats.filter((_, i) => groupEnds(i)).length * BREAK
  const reach = Math.max(around / (2 * Math.PI), 1.6)

  const links = countLinks(graph)
  const radius = (id: string) => 0.36 + 0.08 * Math.sqrt(links.get(id)!)

  const table = reach + 1.2
  const items: Item[] = []
  if (seats.length) {
    items.push({ kind: 'slab', layer: 0, at: [-table, -table, -SLAB], size: [table * 2, table * 2, SLAB], group: '' })
  }
  const at = new Map<string, Vec3>()
  let along = 0
  seats.forEach((node, i) => {
    const angle = (along / around) * 2 * Math.PI
    // the ball rests on the table
    at.set(node.id, [Math.cos(angle) * reach, Math.sin(angle) * reach, radius(node.id)])
    items.push({ kind: 'ball', layer: 1, at: at.get(node.id)!, r: radius(node.id), node: node.id })
    along += STEP + (groupEnds(i) ? BREAK : 0)
  })

  graph.edges.forEach((e, edge) => {
    const a = at.get(e.from)
    const b = at.get(e.to)
    if (!a || !b || a === b) return
    // the longer the chord, the higher the arc and the nearer its top to the middle of the table
    const span = Math.hypot(b[0] - a[0], b[1] - a[1])
    const over: Vec3 = [((a[0] + b[0]) / 2) * 0.6, ((a[1] + b[1]) / 2) * 0.6, 0.6 + 0.55 * span]
    const path = [surface(a, over, radius(e.from)), over, surface(b, over, radius(e.to))]
    items.push({ kind: 'link', layer: 1, path, edge })
  })

  return { items, camera: { yaw: 25, pitch: 32 }, yawRange: [-Infinity, Infinity], pitchRange: [12, 60], fog: true }
}

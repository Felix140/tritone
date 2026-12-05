import type { Item, Model, Vec3 } from '../types'
import { surface } from './shared/surface'

const REST = 2.4 // length an edge settles at

const gapBetween = (a: Vec3, b: Vec3) => Math.max(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), 0.01)

/**
 * Node-link graph in space: balls pushed apart, pulled together by their edges, with nodes of one group drawn
 * a little closer so groups read as clusters. No randomness: the same text always gives the same picture.
 */
export const nodes: Model = (graph) => {
  const count = graph.nodes.length
  // start spread over a sphere on a golden-angle spiral, its axis along x: chains come out wide, not tall
  const at: Vec3[] = graph.nodes.map((_, i) => {
    const z = count > 1 ? (2 * i) / (count - 1) - 1 : 0
    const spread = REST * Math.cbrt(count)
    const ring = Math.sqrt(1 - z * z) * spread
    return [z * spread, Math.cos(i * 2.4) * ring, Math.sin(i * 2.4) * ring]
  })

  const index = new Map(graph.nodes.map((n, i) => [n.id, i]))
  const degree = graph.nodes.map(() => 0)
  const springs: { a: number; b: number; edge: number }[] = []
  graph.edges.forEach((e, edge) => {
    const a = index.get(e.from)
    const b = index.get(e.to)
    if (a === undefined || b === undefined || a === b) return
    springs.push({ a, b, edge })
    degree[a] += 1
    degree[b] += 1
  })

  // Fruchterman–Reingold in three dimensions, cooling down so it settles
  for (let step = 0, heat = REST; step < 300; step++, heat *= 0.985) {
    const move: Vec3[] = at.map((p) => [-p[0] * 0.06, -p[1] * 0.06, -p[2] * 0.06]) // pull to the centre
    const force = (a: number, b: number, strength: (gap: number) => number) => {
      const gap = gapBetween(at[a], at[b])
      const f = strength(gap) / gap
      for (let k = 0; k < 3; k++) {
        move[a][k] += (at[a][k] - at[b][k]) * f
        move[b][k] -= (at[a][k] - at[b][k]) * f
      }
    }
    for (let a = 0; a < count; a++) {
      for (let b = a + 1; b < count; b++) {
        force(a, b, (gap) => (REST * REST) / gap)
        const group = graph.nodes[a].group
        if (group && group === graph.nodes[b].group) force(a, b, (gap) => (-0.15 * gap * gap) / REST)
      }
    }
    for (const { a, b } of springs) force(a, b, (gap) => (-gap * gap) / REST)
    at.forEach((p, i) => {
      const size = Math.max(Math.hypot(...move[i]), 0.01)
      for (let k = 0; k < 3; k++) p[k] += (move[i][k] * Math.min(size, heat)) / size
    })
  }

  const radius = degree.map((links) => 0.36 + 0.08 * Math.sqrt(links))
  const items: Item[] = graph.nodes.map((node, i) => ({
    kind: 'ball',
    layer: 0,
    at: at[i],
    r: radius[i],
    node: node.id,
  }))
  for (const { a, b, edge } of springs) {
    const path = [surface(at[a], at[b], radius[a]), surface(at[b], at[a], radius[b])]
    items.push({ kind: 'link', layer: 0, path, edge })
  }

  return { items, camera: { yaw: 30, pitch: 18 }, yawRange: [-Infinity, Infinity], pitchRange: [-50, 50], fog: true }
}

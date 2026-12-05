import type { Item, Model, Vec3 } from '../types'
import { arc } from './shared/arc'
import { ranks } from './shared/ranks'

const CELL = [2.8, 2.3] as const // room a block takes on its step: along the flow, and across it
const BOX: Vec3 = [2.1, 1.5, 0.42]
const WIDE = 6 // blocks side by side on a step before it gets a second row
const RISE = 0.9 // how far a step is below the one before it
const SLAB = 0.16 // step thickness

/**
 * A flight of steps worked out from the edges, with no group asked for: a node stands one step below the last of
 * the nodes that point at it. Every edge runs downhill, an edge that skips a step is a longer arc, and the step
 * where two branches meet again is the one after the longer branch. The nodes of a cycle share a step.
 */
export const stages: Model = (graph) => {
  const rank = ranks(graph)
  let length = 0
  const steps = Array.from({ length: Math.max(-1, ...rank.values()) + 1 }, (_, i) => {
    const nodes = graph.nodes.filter((n) => rank.get(n.id) === i)
    const across = Math.min(nodes.length, WIDE)
    const step = { nodes, across, x: length, w: Math.ceil(nodes.length / across) * CELL[0], d: across * CELL[1] }
    length += step.w
    return step
  })

  const items: Item[] = []
  const roofs = new Map<string, Vec3>()
  steps.forEach((step, i) => {
    const z = (steps.length - 1 - i) * RISE
    const corner: Vec3 = [step.x - length / 2, -step.d / 2, z - SLAB]
    items.push({ kind: 'slab', layer: 0, at: corner, size: [step.w, step.d, SLAB], group: '' })
    step.nodes.forEach((node, n) => {
      const x = corner[0] + (Math.floor(n / step.across) + 0.5) * CELL[0]
      const y = corner[1] + ((n % step.across) + 0.5) * CELL[1]
      roofs.set(node.id, [x, y, z + BOX[2]])
      items.push({ kind: 'box', layer: 1, at: [x - BOX[0] / 2, y - BOX[1] / 2, z], size: BOX, node: node.id })
    })
  })

  graph.edges.forEach((edge, index) => {
    const a = roofs.get(edge.from)
    const b = roofs.get(edge.to)
    if (a && b && a !== b) items.push({ kind: 'link', layer: 2, path: arc(a, b), edge: index })
  })

  return { items, camera: { yaw: 45, pitch: 30 }, yawRange: [25, 65], pitchRange: [30, 30], fog: false }
}

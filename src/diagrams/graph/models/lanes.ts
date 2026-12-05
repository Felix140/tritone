import type { Item, Model, Vec3 } from '../types'
import { arc } from './shared/arc'
import { ranks } from './shared/ranks'

const CELL = [2.8, 2.3] as const // room a block takes: along its lane, and across it
const BOX: Vec3 = [2.1, 1.5, 0.42]
const GAP = 1.3 // between lanes: room for the title lying in front of each one
const SLAB = 0.16 // lane thickness

/**
 * Swimlanes on one floor: a lane per group, in the order the groups are written, and along it each node as far
 * as its step in the flow. A link that stays in its lane is a low arc along it; one that crosses to another lane
 * is where the work changes hands. Nodes with no group get a lane of their own, last.
 */
export const lanes: Model = (graph) => {
  const rank = ranks(graph)
  const length = (Math.max(0, ...rank.values()) + 1) * CELL[0]
  let depth = 0
  const strips = [...graph.groups, { id: '' }]
    .map((group) => ({ group: group.id, nodes: graph.nodes.filter((n) => (n.group ?? '') === group.id) }))
    .filter((lane) => lane.nodes.length)
    .map((lane) => {
      // nodes of one lane at the same step stand side by side across it: a lane is as deep as its fullest step
      const steps = lane.nodes.map((n) => rank.get(n.id)!)
      const rows = Math.max(...steps.map((step) => steps.filter((other) => other === step).length))
      const strip = { ...lane, steps, y: depth, d: rows * CELL[1] }
      depth += strip.d + GAP
      return strip
    })
  depth -= GAP

  const items: Item[] = []
  const roofs = new Map<string, Vec3>()
  for (const strip of strips) {
    const corner: Vec3 = [-length / 2, strip.y - depth / 2, -SLAB]
    items.push({ kind: 'slab', layer: 0, at: corner, size: [length, strip.d, SLAB], group: strip.group })
    strip.nodes.forEach((node, n) => {
      const row = strip.steps.slice(0, n).filter((step) => step === strip.steps[n]).length
      const x = corner[0] + (strip.steps[n] + 0.5) * CELL[0]
      const y = corner[1] + (row + 0.5) * CELL[1]
      roofs.set(node.id, [x, y, BOX[2]])
      items.push({ kind: 'box', layer: 1, at: [x - BOX[0] / 2, y - BOX[1] / 2, 0], size: BOX, node: node.id })
    })
  }

  graph.edges.forEach((edge, index) => {
    const a = roofs.get(edge.from)
    const b = roofs.get(edge.to)
    if (a && b && a !== b) items.push({ kind: 'link', layer: 2, path: arc(a, b), edge: index })
  })

  // seen more from the side than a square floor is: the lanes run across the picture, and the flow reads left to right
  return { items, camera: { yaw: 25, pitch: 30 }, yawRange: [5, 65], pitchRange: [30, 30], fog: false }
}

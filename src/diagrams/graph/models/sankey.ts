import type { Item, Model, Vec3 } from '../types'
import { amounts, worth } from './shared/amounts'
import { ranks } from './shared/ranks'

const COLUMN = 4.4 // from one column to the next: room for a band to bend
const BLOCK = [0.6, 0.42] as const // a block along the flow, and its height: its length across the flow is its amount
const SPAN = 7 // how long the blocks of the fullest column are together
const GAP = 0.9 // between two blocks of a column: room for their labels
const LEAST = 0.3 // no block is shorter, so that one with almost nothing can still be selected
const SLAB = 0.16 // floor thickness
const MARGIN = 0.8 // floor left free around the blocks

/**
 * A sankey lying on one floor: where an amount goes. The nodes stand in columns in the order of the flow, each a
 * block as long as its amount, and each edge is a band on the floor as wide as its own, from the side of one block
 * to the side of the next. An edge with no amount counts 1, so a flowchart shows how many links pass each node.
 */
export const sankey: Model = (graph) => {
  const rank = ranks(graph)
  const { of } = amounts(graph)
  const columns = Array.from({ length: Math.max(-1, ...rank.values()) + 1 }, (_, i) =>
    graph.nodes.filter((n) => rank.get(n.id) === i),
  )
  // one scale for the whole picture: the fullest column decides how long an amount of 1 is
  const fullest = Math.max(0, ...columns.map((column) => column.reduce((sum, n) => sum + of.get(n.id)!, 0)))
  const unit = SPAN / (fullest || 1)

  const items: Item[] = []
  // where a block is, and how much of the side its bands leave from and of the side they reach is taken
  const blocks = new Map<string, { x: number; y: number; middle: number; out: number; into: number }>()
  let depth = 0
  columns.forEach((written, i) => {
    // a block stands across from where its amount comes from, so the bands between two columns cross as little as
    // they can: a column is in the order of the middle of what feeds each node from the columns before it, and
    // nodes fed from the same place stay in the order written
    const pull = new Map(
      written.map((node) => {
        let [sum, weight] = [0, 0]
        for (const edge of graph.edges) {
          const from = blocks.get(edge.from)
          if (edge.to !== node.id || !from) continue
          sum += worth(edge) * from.middle
          weight += worth(edge)
        }
        // rounded: two nodes fed by one block must come out equal, whatever their amounts did to the last digit
        return [node.id, weight ? Math.round((sum / weight) * 1e6) : 0]
      }),
    )
    const column = [...written].sort((p, q) => pull.get(p.id)! - pull.get(q.id)!)
    const lengths = column.map((n) => Math.max(of.get(n.id)! * unit, LEAST))
    const total = lengths.reduce((sum, length) => sum + length, 0) + GAP * (column.length - 1)
    depth = Math.max(depth, total)
    const x = (i - (columns.length - 1) / 2) * COLUMN
    let y = -total / 2
    column.forEach((node, n) => {
      blocks.set(node.id, { x, y, middle: y + lengths[n] / 2, out: 0, into: 0 })
      const size: Vec3 = [BLOCK[0], lengths[n], BLOCK[1]]
      items.push({ kind: 'box', layer: 2, at: [x - BLOCK[0] / 2, y, 0], size, node: node.id })
      y += lengths[n] + GAP
    })
  })
  // one floor under all of it, so a block moved by hand slides on it. An empty graph has nothing to stand on one
  const length = (columns.length - 1) * COLUMN + BLOCK[0] + MARGIN * 2
  if (blocks.size) {
    items.unshift({
      kind: 'slab',
      layer: 0,
      at: [-length / 2, -depth / 2 - MARGIN, -SLAB],
      size: [length, depth + MARGIN * 2, SLAB],
      group: '',
    })
  }

  const bands = graph.edges.flatMap((edge, index) => {
    const [a, b] = [blocks.get(edge.from), blocks.get(edge.to)]
    return a && b && a !== b ? [{ index, a, b, wide: worth(edge) * unit, from: 0, to: 0 }] : []
  })
  // on a side of a block the bands lie in the order of their other ends, so they cross as little as they can
  for (const band of [...bands].sort((p, q) => p.b.y - q.b.y)) {
    band.from = band.a.y + band.a.out + band.wide / 2
    band.a.out += band.wide
  }
  for (const band of [...bands].sort((p, q) => p.a.y - q.a.y)) {
    band.to = band.b.y + band.b.into + band.wide / 2
    band.b.into += band.wide
  }
  for (const { index, a, b, wide, from, to } of bands) {
    const [x0, x1] = [a.x + BLOCK[0] / 2, b.x - BLOCK[0] / 2]
    // leaves and arrives square to the blocks; two blocks of one column, round a cycle, still get a loop to read
    const bend = Math.max((x1 - x0) / 2, 1.2)
    const path: Vec3[] = [
      [x0, from, 0],
      [x0 + bend, from, 0],
      [x1 - bend, to, 0],
      [x1, to, 0],
    ]
    items.push({ kind: 'link', layer: 1, path, edge: index, width: [0, wide, 0] })
  }

  // seen more from the side than a square floor is, as in `lanes`: the flow reads left to right
  return { items, camera: { yaw: 25, pitch: 30 }, yawRange: [5, 65], pitchRange: [30, 30], fog: false }
}

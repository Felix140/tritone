import type { GraphNode, Item, Model, Vec3 } from '../types'

const CELL = [2.8, 2.3] as const // grid pitch on a plane
const BOX: Vec3 = [2.1, 1.5, 0.42]
const BORDER = 0.3 // free strip around the grid
const SLAB = 0.16 // plane thickness
const TILE = 0.06 // tile thickness: thinner than a plane, and sunk into it, so that its top is the plane's
const INSET = 0.1 // what a tile leaves of its cells, so that two tiles side by side do not touch

/**
 * Rectangles of cells, each `[wide, deep]`, placed on a grid as wide as one of all their cells would be, a little
 * wider than deep: in the order given, each at the first place free for it, row by row from the back. Rectangles of
 * one cell fill that grid row by row. Gives the cell of each one's back left corner, and how many columns and rows
 * the grid has.
 */
function grid(sizes: [number, number][]) {
  const cells = sizes.reduce((sum, [wide, deep]) => sum + wide * deep, 0)
  const width = sizes.reduce((sum, [wide]) => sum + wide, 0)
  const cols = Math.max(...sizes.map(([wide]) => wide), Math.min(width, Math.ceil(Math.sqrt(cells * 1.5))))
  const taken = new Set<number>()
  let rows = 0
  const at = sizes.map(([wide, deep]) => {
    // the cells of the rectangle with its back left corner at the `start`th cell of the grid, row by row
    const over = (start: number) =>
      Array.from({ length: wide * deep }, (_, k) => start + (k % wide) + Math.floor(k / wide) * cols)
    let start = 0
    while (start % cols > cols - wide || over(start).some((cell) => taken.has(cell))) start++
    for (const cell of over(start)) taken.add(cell)
    rows = Math.max(rows, Math.floor(start / cols) + deep)
    return [start % cols, Math.floor(start / cols)]
  })
  return { cols, rows, at }
}

/** Centre of a block's base, and the plane it stands on (0 is the lowest). */
interface Spot {
  x: number
  y: number
  z: number
  level: number
}

/** A point on the roof of `a`, pulled towards `b`, so arcs do not all leave from under the label. */
function towards(a: Spot, b: Spot): Vec3 {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const k = Math.min(1, 0.62 / Math.max(Math.abs(dx) / (BOX[0] / 2), Math.abs(dy) / (BOX[1] / 2), 1e-6))
  return [a.x + dx * k, a.y + dy * k, a.z + BOX[2]]
}

/**
 * Stacked planes: one plane per group, the first one written on top, blocks on a grid. Edges inside a plane arc
 * over it; edges between planes drop through the gap. Nodes with no group share a plane above all the others.
 * A group in a group is a tile on the plane of the outermost one, under its blocks, with its name in its first
 * cell. A group further in is one with the tile of the group it is in.
 */
export const planes: Model = (graph) => {
  const inner = new Map(graph.inner?.map((group) => [group.id, group.in]))
  // the tile a node stands on: of the inner groups it is in, the one in its outermost group
  const tile = (node: GraphNode) => {
    let id = node.in
    while (id && inner.has(inner.get(id)!)) id = inner.get(id)
    return id
  }
  let z = 0
  let below = 0
  const levels = [{ id: '' }, ...graph.groups]
    .map((group) => ({ group: group.id, nodes: graph.nodes.filter((n) => (n.group ?? '') === group.id) }))
    .filter((level) => level.nodes.length)
    .reverse()
    .map((level, i) => {
      // A node takes a cell, and the nodes of a tile a rectangle of them that no other block stands in: its first
      // cell is the name's, the others are its nodes', in the order written
      const units: { tile?: string; nodes: GraphNode[] }[] = []
      for (const node of level.nodes) {
        const id = tile(node)
        const unit = id && units.find((other) => other.tile === id)
        if (unit) unit.nodes.push(node)
        else units.push({ tile: id, nodes: [node] })
      }
      const inside = units.map((unit) => grid(Array(unit.nodes.length + (unit.tile ? 1 : 0)).fill([1, 1])))
      const plan = grid(inside.map(({ cols, rows }) => [cols, rows]))
      const w = plan.cols * CELL[0] + BORDER * 2
      const d = plan.rows * CELL[1] + BORDER * 2
      // high enough over the plane below that its blocks stay in view from the default angle
      if (i) z += (below + w + d) * 0.17 + BOX[2] + 1
      below = w + d
      return { ...level, units, inside, plan, w, d, z }
    })

  const items: Item[] = []
  const spots = new Map<string, Spot>()
  levels.forEach((level, i) => {
    const corner: Vec3 = [-level.w / 2, -level.d / 2, level.z - SLAB]
    items.push({ kind: 'slab', layer: i * 10, at: corner, size: [level.w, level.d, SLAB], group: level.group })
    level.units.forEach((unit, u) => {
      const [ux, uy] = level.plan.at[u]
      const { cols, rows, at } = level.inside[u]
      if (unit.tile) {
        // sunk into the plane, its top as high as the plane's: its blocks stand on both, and both reach under one moved
        const [x, y] = [corner[0] + BORDER + ux * CELL[0] + INSET, corner[1] + BORDER + uy * CELL[1] + INSET]
        const size: Vec3 = [cols * CELL[0] - INSET * 2, rows * CELL[1] - INSET * 2, TILE]
        items.push({ kind: 'slab', layer: i * 10 + 0.5, at: [x, y, level.z - TILE], size, group: unit.tile })
      }
      unit.nodes.forEach((node, n) => {
        const [cx, cy] = at[unit.tile ? n + 1 : n]
        const x = corner[0] + BORDER + (ux + cx + 0.5) * CELL[0]
        const y = corner[1] + BORDER + (uy + cy + 0.5) * CELL[1]
        spots.set(node.id, { x, y, z: level.z, level: i })
        const box: Vec3 = [x - BOX[0] / 2, y - BOX[1] / 2, level.z]
        items.push({ kind: 'box', layer: i * 10 + 1, at: box, size: BOX, node: node.id })
      })
    })
  })

  graph.edges.forEach((edge, index) => {
    const a = spots.get(edge.from)
    const b = spots.get(edge.to)
    if (!a || !b || a === b) return
    if (a.level === b.level) {
      const from = towards(a, b)
      const to = towards(b, a)
      const lift = 0.3 + 0.12 * Math.hypot(to[0] - from[0], to[1] - from[1])
      const over: Vec3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, from[2] + lift]
      items.push({ kind: 'link', layer: a.level * 10 + 2, path: [from, over, to], edge: index })
      return
    }
    // leaves the underside of the upper plane and lands on the roof of the lower block, off its centre label
    const [up, down] = a.level > b.level ? [a, b] : [b, a]
    const top: Vec3 = [up.x, up.y, up.z - SLAB]
    const roof: Vec3 = [down.x - BOX[0] * 0.3, down.y - BOX[1] * 0.3, down.z + BOX[2]]
    const bend = (top[2] - roof[2]) / 2
    const path: Vec3[] = [top, [top[0], top[1], top[2] - bend], [roof[0], roof[1], roof[2] + bend], roof]
    // drawn just before the upper plane, so that plane and its blocks cover the top of the drop
    items.push({ kind: 'link', layer: up.level * 10 - 1, path: up === a ? path : path.reverse(), edge: index })
  })

  return { items, camera: { yaw: 45, pitch: 30 }, yawRange: [25, 65], pitchRange: [30, 30], fog: false }
}

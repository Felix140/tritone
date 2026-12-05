import type { Item, Model, Vec3 } from '../types'
import { arc } from './shared/arc'

const CELL = [2.8, 2.3] as const // room a block takes at the head of its lane: along the lane, and across it
const BOX: Vec3 = [2.1, 1.5, 0.42]
const WIDE = 3 // blocks side by side at the head of a lane before it gets a second line
const SIDE = 1.3 // footprint of a bar
const RISE = 0.55 // height of a bar for each link it counts
const TALL = 6 // the tallest a bar gets: with more links than fit, every bar is scaled down
const GAP = 1.3 // in front of a lane: room for the title lying there
const STREET = 0.6 // between the blocks of a lane and its first cell
const TILE = 0.5 // depth of the tile that names a column, in front of the last lane
const EDGE = 0.15 // room a tile leaves on each side
const SLAB = 0.16 // floor thickness
// shortcut: a letter of a title is taken to be this wide, the scene's monospace; measure it if the font changes
const LETTER = 0.3

/**
 * A dependency matrix on one floor. Each group is a lane, in the order the groups are written, with its nodes at
 * the head of it, and each group is a column across the lanes, named by a tile in front of the last one. The cell
 * where a lane meets a column holds a bar as tall as the number of links from the group of the lane to the group
 * of the column, in the colour of the group they reach. The diagonal counts the links inside a group. Nodes with
 * no group get a lane and a column of their own, last.
 */
export const matrix: Model = (graph) => {
  const groups = [...graph.groups, { id: '', label: 'No group' }]
    .map((group) => ({ ...group, nodes: graph.nodes.filter((n) => (n.group ?? '') === group.id) }))
    .filter((group) => group.nodes.length)
  const of = new Map(graph.nodes.map((n) => [n.id, n.group ?? '']))
  // a link the scene draws: both ends are nodes, and they are not the same one
  const counted = (from: string, to: string) =>
    graph.edges.flatMap((e, i) => (e.from !== e.to && of.get(e.from) === from && of.get(e.to) === to ? [i] : []))

  const across = Math.min(WIDE, Math.max(0, ...groups.map((g) => g.nodes.length)))
  const head = across * CELL[0]
  // the titles of the columns lie in one line, so a column is no narrower than the longest of them
  const pitch = Math.max(CELL[1], LETTER * Math.max(0, ...graph.groups.map((g) => g.label.length)) + 0.5)
  const length = head + STREET + groups.length * pitch
  let depth = 0
  const lanes = groups.map((group) => {
    const lane = { ...group, y: depth, d: Math.ceil(group.nodes.length / across) * CELL[1] }
    depth += lane.d + GAP
    return lane
  })
  depth -= GAP
  const back = -(depth + GAP + TILE) / 2
  const most = Math.max(1, ...lanes.flatMap((from) => lanes.map((to) => counted(from.id, to.id).length)))
  const rise = Math.min(RISE, TALL / most)

  const items: Item[] = []
  const roofs = new Map<string, Vec3>()
  lanes.forEach((group, i) => {
    const corner: Vec3 = [-length / 2, back + group.y, -SLAB]
    items.push({ kind: 'slab', layer: 0, at: corner, size: [length, group.d, SLAB], group: group.id })
    group.nodes.forEach((node, n) => {
      const x = corner[0] + ((n % across) + 0.5) * CELL[0]
      const y = corner[1] + (Math.floor(n / across) + 0.5) * CELL[1]
      roofs.set(node.id, [x, y, BOX[2]])
      items.push({ kind: 'box', layer: 1, at: [x - BOX[0] / 2, y - BOX[1] / 2, 0], size: BOX, node: node.id })
    })

    // the column of the same group: its tile, and a bar in each lane that has links to it
    const x = corner[0] + head + STREET + i * pitch
    const tile: Vec3 = [x + EDGE, back + depth + GAP, -SLAB]
    items.push({ kind: 'slab', layer: 0, at: tile, size: [pitch - EDGE * 2, TILE, SLAB], group: group.id })
    for (const from of lanes) {
      const edges = counted(from.id, group.id)
      if (!edges.length) continue
      const at: Vec3 = [x + (pitch - SIDE) / 2, back + from.y + (from.d - SIDE) / 2, 0]
      const label = from === group ? `Inside ${group.label}` : `${from.label} to ${group.label}`
      items.push({ kind: 'bar', layer: 1, at, size: [SIDE, SIDE, rise * edges.length], group: group.id, edges, label })
    }
  })

  graph.edges.forEach((edge, index) => {
    const a = roofs.get(edge.from)
    const b = roofs.get(edge.to)
    if (a && b && a !== b) items.push({ kind: 'link', layer: 2, path: arc(a, b), edge: index })
  })

  return { items, camera: { yaw: 45, pitch: 30 }, yawRange: [25, 65], pitchRange: [30, 30], fog: false }
}

import type { Item, Model, Vec3 } from '../types'
import { arc } from './shared/arc'
import { countLinks } from './shared/links'

const CELL = 2.3 // plot pitch inside a district
const SIDE = 1.5 // footprint of a building
const BORDER = 0.3 // free strip around the plots
const STREET = 1.3 // between districts: room for the title lying in front of each one
const SLAB = 0.16 // district thickness

/**
 * A city on one floor: a district per group, a building per node, as tall as the number of its links. The hubs of
 * the system are the towers. Districts fill rows from the back, in the order the groups are written; nodes with
 * no group get a district of their own, last.
 */
export const city: Model = (graph) => {
  const links = countLinks(graph)

  const districts = [...graph.groups, { id: '' }]
    .map((group) => ({ group: group.id, nodes: graph.nodes.filter((n) => (n.group ?? '') === group.id) }))
    .filter((district) => district.nodes.length)
    .map((district) => {
      const cols = Math.ceil(Math.sqrt(district.nodes.length))
      const w = cols * CELL + BORDER * 2
      const d = Math.ceil(district.nodes.length / cols) * CELL + BORDER * 2
      return { ...district, cols, w, d, x: 0, y: 0 }
    })
  // shelf packing: a row is filled up to a width that keeps the whole city roughly square
  const width = Math.sqrt(districts.reduce((area, d) => area + (d.w + STREET) * (d.d + STREET), 0)) * 1.3
  let x = 0
  let y = 0
  let shelf = 0
  let right = 0
  for (const district of districts) {
    if (x > 0 && x + district.w > width) {
      x = 0
      y += shelf + STREET
      shelf = 0
    }
    district.x = x
    district.y = y
    x += district.w + STREET
    shelf = Math.max(shelf, district.d)
    right = Math.max(right, district.x + district.w)
  }

  const items: Item[] = []
  const roofs = new Map<string, Vec3>()
  for (const district of districts) {
    const corner: Vec3 = [district.x - right / 2, district.y - (y + shelf) / 2, -SLAB]
    items.push({ kind: 'slab', layer: 0, at: corner, size: [district.w, district.d, SLAB], group: district.group })
    district.nodes.forEach((node, n) => {
      const px = corner[0] + BORDER + ((n % district.cols) + 0.5) * CELL
      const py = corner[1] + BORDER + (Math.floor(n / district.cols) + 0.5) * CELL
      const height = 0.35 + 0.45 * links.get(node.id)!
      roofs.set(node.id, [px, py, height])
      const at: Vec3 = [px - SIDE / 2, py - SIDE / 2, 0]
      items.push({ kind: 'box', layer: 1, at, size: [SIDE, SIDE, height], node: node.id })
    })
  }

  graph.edges.forEach((edge, index) => {
    const a = roofs.get(edge.from)
    const b = roofs.get(edge.to)
    if (a && b && a !== b) items.push({ kind: 'link', layer: 2, path: arc(a, b), edge: index })
  })

  return { items, camera: { yaw: 45, pitch: 30 }, yawRange: [25, 65], pitchRange: [30, 30], fog: false }
}

import { surface } from './models/shared/surface'
import type { Graph, Item, Scene, Vec3 } from './types'

const MARGIN = 0.3 // what a floor keeps free around the nodes that stand on it
const NONE: Vec3 = [0, 0, 0]

const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]

/**
 * The scene a model made, with the nodes of `offsets` taken somewhere else by the reader: each offset is how far
 * its node went, in scene units. It works on what any model returns, so a model does not have to know that nodes
 * can be moved. A link follows its two ends, and the middle of an arc follows both. A link that ends on a ball
 * still ends on its surface. A floor reaches under every node that stood on it. A bar stays where it is: it stands
 * for links, not for a node.
 */
export function shift(graph: Graph, scene: Scene, offsets: Map<string, Vec3>): Scene {
  if (!offsets.size) return scene
  const by = (id: string) => offsets.get(id) ?? NONE
  const moved = scene.items.map(
    (item): Item => (item.kind === 'box' || item.kind === 'ball' ? { ...item, at: add(item.at, by(item.node)) } : item),
  )
  const nodes = new Map(
    moved.flatMap((item) => (item.kind === 'box' || item.kind === 'ball' ? [[item.node, item]] : [])),
  )

  const items = moved.map((item): Item => {
    if (item.kind === 'link') {
      const edge = graph.edges[item.edge]
      const [from, to] = [by(edge.from), by(edge.to)]
      if (from === NONE && to === NONE) return item
      const last = item.path.length - 1
      const both: Vec3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2]
      const path = item.path.map((point, i) => add(point, i * 2 < last ? from : i * 2 > last ? to : both))
      // a straight link between two balls points from centre to centre; a curved one leaves towards its next point
      const [a, b] = [nodes.get(edge.from), nodes.get(edge.to)]
      const straight = last === 1 && a?.kind === 'ball' && b?.kind === 'ball'
      if (a?.kind === 'ball') path[0] = surface(a.at, straight ? b.at : path[1], a.r)
      if (b?.kind === 'ball') path[last] = surface(b.at, straight ? a.at : path[last - 1], b.r)
      return { ...item, path }
    }
    if (item.kind !== 'slab') return item
    const [left, front, right, back] = [item.at[0], item.at[1], item.at[0] + item.size[0], item.at[1] + item.size[1]]
    const top = item.at[2] + item.size[2]
    let [x0, y0, x1, y1] = [left, front, right, back]
    scene.items.forEach((before, i) => {
      if ((before.kind !== 'box' && before.kind !== 'ball') || !offsets.has(before.node)) return
      // half its width and depth, its middle and its underside, where the model put it
      const [w, d] = before.kind === 'box' ? [before.size[0] / 2, before.size[1] / 2] : [before.r, before.r]
      const [cx, cy] = before.kind === 'box' ? [before.at[0] + w, before.at[1] + d] : before.at
      const under = before.kind === 'box' ? before.at[2] : before.at[2] - before.r
      if (Math.abs(under - top) > 0.01 || cx < left || cx > right || cy < front || cy > back) return
      const after = moved[i] as typeof before
      const [nx, ny] = [cx + after.at[0] - before.at[0], cy + after.at[1] - before.at[1]]
      x0 = Math.min(x0, nx - w - MARGIN)
      y0 = Math.min(y0, ny - d - MARGIN)
      x1 = Math.max(x1, nx + w + MARGIN)
      y1 = Math.max(y1, ny + d + MARGIN)
    })
    return { ...item, at: [x0, y0, item.at[2]], size: [x1 - x0, y1 - y0, item.size[2]] }
  })
  return { ...scene, items }
}

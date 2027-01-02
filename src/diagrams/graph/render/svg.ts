import { esc } from '../../../shared/escape'
import { type FoundIcon, own, symbols, use } from '../../../shared/icons'
import type { Camera, Graph, Scene, Vec3 } from '../types'
import { projector, UNIT } from './project'
import { iconCss, sceneCss, tileCss } from './styles'

export interface View {
  camera: Camera
  /**
   * What is selected: the id of a node, or the place of a bar among the items of the scene. The links of the node,
   * or the ones the bar counts, light up, and everything they do not touch fades.
   */
  selected?: string | number
  /** Packets moving along the links. Pass false for reduced motion. */
  motion?: boolean
  /**
   * How many times as large as the drawing has them its labels are written: a player whose reader zooms gives it,
   * to keep a label a size on the screen. The labels then make room for each other, and one with no room is left
   * out. A picture gives none, and keeps every label where it is.
   */
  labels?: number
  /**
   * The icons the graph names, by the name as it is written, found in the packs of the page before the graph is
   * drawn: the renderer asks nobody for them. A name that is not here is drawn as if it had not been written.
   */
  icons?: Map<string, FoundIcon>
}

/**
 * Colour class of a group: five hues in turn, grey for nodes with no group. A group in a group has the colour of
 * the outermost one.
 */
export function tone(graph: Graph, group?: string): string {
  const inner = graph.inner?.find((g) => g.id === group)
  if (inner) return tone(graph, inner.in)
  const i = graph.groups.findIndex((g) => g.id === group)
  return i < 0 ? 'gx' : `g${i % 5}`
}

// the letters a label is cut to, its ellipsis among them: as many as a picture writes, and the fewest a roof is cut to
const MOST = 22
const LEAST = 7
const clip = (label: string, most = MOST) => (label.length > most ? `${label.slice(0, most - 1)}…` : label)
const xy = ([x, y]: Vec3) => `${x.toFixed(1)},${y.toFixed(1)}`

// weights of a Bézier curve's control points at its halfway point, by number of points
const HALF: Record<number, number[]> = { 2: [0.5, 0.5], 3: [0.25, 0.5, 0.25], 4: [0.125, 0.375, 0.375, 0.125] }
const halfway = (path: Vec3[]) =>
  [0, 1, 2].map((k) => path.reduce((sum, p, i) => sum + p[k] * HALF[path.length][i], 0)) as Vec3

// SVG path command for a link of 2, 3 or 4 points, and the curve from the first of them through the others
const CURVE: Record<number, string> = { 2: 'L', 3: 'Q', 4: 'C' }
const curve = (pts: Vec3[]) => `${CURVE[pts.length]}${pts.slice(1).map(xy).join(' ')}`

const arrow = (id: string, size: number) =>
  `<marker id="${id}" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="${size}" markerHeight="${size}" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0,0L8,4L0,8z"/></marker>`
// left open for the icons of a drawing, which closes them
const DEFS = `<defs>${arrow('tritone-arrow', 7)}${arrow('tritone-arrow-on', 9)}<radialGradient id="tritone-shine" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>`

/** A viewBox that holds the scene at every allowed rotation, so the picture does not resize while it turns. */
function frame(scene: Scene): string {
  // each point as its distance from the z axis, its height, and the radius of what is drawn around it
  const points: [reach: number, z: number, pad: number][] = []
  for (const item of scene.items) {
    if (item.kind === 'link') {
      const half = Math.hypot(...(item.width ?? [0])) / 2 // a band reaches half its width past its path
      for (const [x, y, z] of item.path) points.push([Math.hypot(x, y), z, half])
    } else if (item.kind === 'ball') points.push([Math.hypot(item.at[0], item.at[1]), item.at[2], item.r])
    else {
      const far = item.kind === 'slab' ? 1.2 : 0 // room for the title lying in front of a slab
      for (const dx of [0, item.size[0]]) {
        for (const dy of [0, item.size[1] + far]) {
          for (const dz of [0, item.size[2]]) {
            points.push([Math.hypot(item.at[0] + dx, item.at[1] + dy), item.at[2] + dz, 0])
          }
        }
      }
    }
  }
  // a turn about z sweeps a point over a circle: at each pitch it reaches this far up and down the screen
  const [steepest, flattest] = scene.pitchRange
  let side = 0
  let up = 0
  let down = 0
  for (let step = 0; step <= 8; step++) {
    const pitch = ((steepest + ((flattest - steepest) * step) / 8) * Math.PI) / 180
    for (const [reach, z, pad] of points) {
      side = Math.max(side, reach + pad)
      up = Math.max(up, reach * Math.abs(Math.sin(pitch)) + z * Math.cos(pitch) + pad)
      down = Math.max(down, reach * Math.abs(Math.sin(pitch)) - z * Math.cos(pitch) + pad)
    }
  }
  const pad = 48 // labels hang past the shapes
  return [-side * UNIT - pad, -up * UNIT - pad, side * 2 * UNIT + pad * 2, (up + down) * UNIT + pad * 2]
    .map((v) => v.toFixed(0))
    .join(' ')
}

/**
 * The scene as SVG markup: `body` goes inside an `<svg viewBox>`. Pure: same input, same string.
 *
 * `label` writes the labels again for another size of theirs: the last thing in `body`, when the view gave a
 * size. A player asks at every size its reader zooms through, and draws nothing else again.
 */
export function drawScene(
  graph: Graph,
  scene: Scene,
  view: View,
): { viewBox: string; body: string; label: (size?: number) => string } {
  const { point, faces } = projector(view.camera)
  const nodes = new Map(graph.nodes.map((n) => [n.id, n]))
  const icons = view.icons ?? new Map<string, FoundIcon>()
  const sel = view.selected
  const bar = typeof sel === 'number' ? scene.items[sel] : undefined
  // the links that light up: the ones a selected bar counts, or the ones that touch a selected node
  const lit = new Set(
    bar?.kind === 'bar' ? bar.edges : graph.edges.flatMap((e, i) => (e.from === sel || e.to === sel ? [i] : [])),
  )
  const linked = new Set([...lit].flatMap((i) => [graph.edges[i].from, graph.edges[i].to]))
  const state = (id: string) => (sel === undefined ? '' : id === sel ? ' is-sel' : linked.has(id) ? '' : ' is-dim')

  const drawn = scene.items
    .map((item, index) => {
      const centre: Vec3 =
        item.kind === 'link'
          ? halfway(item.path)
          : item.kind === 'ball'
            ? item.at
            : [item.at[0] + item.size[0] / 2, item.at[1] + item.size[1] / 2, item.at[2]]
      return { item, index, depth: point(centre)[2] }
    })
    .sort((a, b) => a.item.layer - b.item.layer || a.depth - b.depth)
  const far = Math.min(...drawn.map((d) => d.depth))
  const span = Math.max(...drawn.map((d) => d.depth)) - far || 1
  const fog = (depth: number) =>
    scene.fog ? ` style="--fog:${(0.55 + (0.45 * (depth - far)) / span).toFixed(2)}"` : ''

  // the three faces of a box that are turned towards the eye
  const box = ([x, y, z]: Vec3, [w, d, h]: Vec3) => {
    const face = (cls: string, corners: Vec3[]) =>
      `<polygon class="${cls}" points="${corners.map((c) => xy(point(c))).join(' ')}"/>`
    const fy = faces([0, 1, 0]) ? y + d : y
    const fx = faces([1, 0, 0]) ? x + w : x
    const fz = faces([0, 0, 1]) ? z + h : z
    return (
      face('l', [
        [x, fy, z],
        [x + w, fy, z],
        [x + w, fy, z + h],
        [x, fy, z + h],
      ]) +
      face('r', [
        [fx, y, z],
        [fx, y + d, z],
        [fx, y + d, z + h],
        [fx, y, z + h],
      ]) +
      face('t', [
        [x, y, fz],
        [x + w, y, fz],
        [x + w, y + d, fz],
        [x, y + d, fz],
      ])
    )
  }
  // text lying on the floor: its x and y axes are the projected x and y axes of the scene
  const ex = point([1, 0, 0])
  const ey = point([0, 1, 0])
  const lying = [ex[0], ex[1], ey[0], ey[1]].map((v) => (v / UNIT).toFixed(4)).join(',')

  // each icon the drawing shows, once, in its <defs>
  let body = `${DEFS}${symbols(icons)}</defs>`
  // every label: its class past `lbl`, the point it is centred on, the radius of the ball it hangs under or 0 for
  // one that lies on a roof or a tile, what follows its place in its tag, its words, how many letters they are, the
  // icon that stands before them, and for the name of a node on a roof how wide the roof is where the name lies
  const said: [
    cls: string,
    x: number,
    y: number,
    hang: number,
    rest: string,
    words: string,
    long: number,
    icon?: FoundIcon,
    roof?: number,
  ][] = []
  for (const { item, index, depth } of drawn) {
    if (item.kind === 'slab') {
      const top = item.at[2] + item.size[2]
      // the floor of a group in another is a tile, with its name a label a unit in from its back left corner,
      // where the model leaves it room: see `planes`
      const tile = graph.inner?.find((g) => g.id === item.group)
      if (tile) {
        const [x, y] = point([item.at[0] + 1, item.at[1] + 1, top])
        const [cls, words] = [` tile ${tone(graph, item.group)}`, clip(tile.label)]
        said.push([cls, x, y, 0, '', words, words.length, icons.get(tile.icon ?? '')])
      }
      const title = graph.groups.find((g) => g.id === item.group)
      const flat = `matrix(${lying},${xy(point([item.at[0] + 0.2, item.at[1] + item.size[1] + 0.75, top]))})`
      // The icon of a group lies on its floor before the words of its title, as they do: as tall as they are, from a
      // little over their capitals, and 6 before them. A mark is on its plate, which reaches 2 past it
      const icon = icons.get(title?.icon ?? '')
      const tall = UNIT * 0.44
      const wide = icon ? (tall * icon.width) / icon.height : 0
      const before = icon
        ? `<g transform="${flat}">${own(icon) && `<rect class="back own" x="-2" y="${(-0.85 * tall - 2).toFixed(1)}" width="${(wide + 4).toFixed(1)}" height="${(tall + 4).toFixed(1)}" rx="3"/>`}${use(icon, 0, -0.85 * tall, wide, tall)}</g>`
        : ''
      const text = title
        ? `${before}<text class="floor" font-size="${tall}"${icon ? ` x="${(wide + 6).toFixed(1)}"` : ''} transform="${flat}">${esc(title.label)}</text>`
        : ''
      body += `<g class="slab${tile ? ' tile' : ''} ${tone(graph, item.group)}">${box(item.at, item.size)}${text}</g>`
    } else if (item.kind === 'link') {
      const edge = graph.edges[item.edge]
      const on = lit.has(item.edge)
      const cls = sel === undefined ? 'idle' : on ? 'on' : 'off'
      const pts = item.path.map(point)
      const d = `M${xy(pts[0])}${curve(pts)}`
      if (item.width) {
        // a band is filled between its path moved half its width one way and the other: the projection is linear,
        // so each side is a curve of the same kind. It has no arrowhead: its packets say which way it goes
        const { width } = item
        const side = (way: number) => item.path.map((p) => point(p.map((v, k) => v + (way * width[k]) / 2) as Vec3))
        const [near, far] = [side(1), side(-1).reverse()]
        const hue = tone(graph, nodes.get(edge.from)?.group)
        body += `<path class="band ${cls} ${hue}" d="M${xy(near[0])}${curve(near)}L${xy(far[0])}${curve(far)}Z"${fog(depth)}/>`
      } else {
        body += `<path class="edge ${cls}" d="${d}" marker-end="url(#tritone-arrow${on ? '-on' : ''})"${fog(depth)}/>`
      }
      if (view.motion !== false && cls !== 'off') {
        const dur = on ? 1.8 : 3.4
        // a negative begin spreads the packets along the link from the first frame
        for (let k = 0; k < (on ? 2 : 1); k++) {
          const begin = ((k * dur) / 2 + (item.edge % 7) * 0.41).toFixed(2)
          body += `<circle class="pkt ${cls}" r="${on ? 3.4 : 2.3}"><animateMotion dur="${dur}s" begin="-${begin}s" repeatCount="indefinite" path="${d}"/></circle>`
        }
      }
      if (on && edge.label) {
        const [x, y] = point(halfway(item.path))
        said.push([' edge-lbl', x, y, 0, '', clip(edge.label), clip(edge.label).length])
      }
    } else if (item.kind === 'bar') {
      // a button like a node, which fades when none of the links it counts is lit
      const fade = index === sel ? ' is-sel' : sel === undefined || item.edges.some((e) => lit.has(e)) ? '' : ' is-dim'
      const name = `${esc(item.label)}: ${item.edges.length} ${item.edges.length === 1 ? 'link' : 'links'}`
      const [x, y] = point([item.at[0] + item.size[0] / 2, item.at[1] + item.size[1] / 2, item.at[2] + item.size[2]])
      body += `<g class="node bar ${tone(graph, item.group)}${fade}" data-bar="${index}" tabindex="0" role="button" aria-pressed="${index === sel}" aria-label="${name}"${fog(depth)}><title>${name}</title>${box(item.at, item.size)}</g>`
      said.push([fade, x, y, 0, fog(depth), `${item.edges.length}`, 2])
    } else {
      const node = nodes.get(item.node)
      if (!node) continue
      let shape: string
      let x: number
      let y: number
      let hang = 0
      let roof = 0
      if (item.kind === 'box') {
        shape = box(item.at, item.size)
        ;[x, y] = point([item.at[0] + item.size[0] / 2, item.at[1] + item.size[1] / 2, item.at[2] + item.size[2]])
        // The line across the roof through its middle, where the name lies: as long at any pitch, and never shorter
        // than the shorter side of the roof. A roof whose shorter side holds no name a picture could cut, as a post
        // of `sankey`, is none a name is cut to: it lies across it
        const [w, d] = item.size
        if (Math.min(w, d) * UNIT >= LEAST * 8.1 + 4) {
          roof = (w * d * UNIT * UNIT) / Math.max(w * Math.abs(ey[0]), d * Math.abs(ex[0]))
        }
      } else {
        ;[x, y] = point(item.at)
        const circle = `cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(item.r * UNIT).toFixed(1)}"`
        shape = `<circle class="t" ${circle}/><circle class="shine" ${circle} fill="url(#tritone-shine)"/>`
        hang = item.r * UNIT
      }
      body += `<g class="node ${tone(graph, node.group)}${state(node.id)}" data-id="${esc(node.id)}" tabindex="0" role="button" aria-pressed="${node.id === sel}" aria-label="${esc(node.label)}"${fog(depth)}><title>${esc(node.label)}</title>${shape}</g>`
      const words = clip(node.label)
      said.push([state(node.id), x, y, hang, fog(depth), words, words.length, icons.get(node.icon ?? ''), roof])
    }
  }
  /**
   * The labels, each `size` times as large as the drawing has it, in a group that says so to the stylesheet. A
   * label is centred on the roof of its box or on its tile, or hangs under its ball. They are taken from the
   * nearest shape to the farthest, which is from the last one back, and each stays at its place when no label
   * taken before it lies there. One in the way has two more places, both against its own shape: a row over the
   * roof and a row under it, or over the ball and a row further under it. With none of the three free it is left
   * out, for a zoom to bring back: a label further from its shape than that reads as another one's. What a reader
   * selected comes first, then what it is linked to and the labels of those links, and these are written even
   * where another one lies. The name of a tile is taken as a node's is, and a selection does not put it first.
   * With no size every label is written where it is, as a picture has them.
   *
   * The name of a node on a roof is no wider than the roof at the size asked for: it is cut to the letters the roof
   * holds, and left out when it is longer than they are and they are fewer than six and the ellipsis. Its icon is
   * left out before that, where the roof holds the name without it. What a reader selected and what it is linked to
   * keep the letters of a picture.
   *
   * An icon is the first thing of its label: upright, as tall as the words and 5 before them, on a plate that reaches
   * 2 past it, and the words move over by the room it takes. It is a part of the box the label makes room with, so
   * it is the size of the words, it never lies over another label, and it is left out with them.
   */
  const label = (size = 0) => {
    const row = 17 * size
    const first = (cls: string) =>
      sel === undefined || cls === ' is-dim' || cls.startsWith(' tile') ? 0 : cls === ' is-sel' ? 2 : 1
    const taken: number[][] = []
    // a sort keeps the order of what it finds equal
    const texts = (size ? [...said].reverse().sort((a, b) => first(b[0]) - first(a[0])) : said)
      .map(([cls, x, y, hang, rest, words, all, worn, roof]) => {
        const beside = worn ? (13.5 * worn.width) / worn.height + 5 : 0
        // the letters the roof holds at this size, with that much room taken before them
        const holds = (room: number) => (size && roof && !first(cls) ? Math.floor((roof / size - 4 - room) / 8.1) : all)
        const least = Math.min(all, LEAST)
        // a roof too narrow for a name and its icon keeps the name
        const icon = holds(beside) < least ? undefined : worn
        const room = icon ? beside : 0
        const fit = holds(room)
        if (fit < least) return ''
        const long = Math.min(all, fit)
        const half = ((long * 8.1 + 4 + room) * size) / 2
        const off = hang && hang + 13 * (size || 1)
        const free = (at: number) =>
          !taken.some(([tx, ty, wide]) => Math.abs(tx - x) < wide + half && Math.abs(ty - at) < row)
        const at = [y + off, y - off - (hang ? 0 : row), y + off + row].find(free) ?? (first(cls) ? y + off : undefined)
        if (at === undefined) return ''
        taken.push([x, at, half])
        const s = size || 1 // a picture has its labels at the size of the drawing
        const text = `<text class="lbl${cls}" x="${(x + (room * s) / 2).toFixed(1)}" y="${at.toFixed(1)}"${rest}>${esc(fit < all ? clip(words, fit) : words)}</text>`
        if (!icon) return text
        const [left, top, wide, tall] = [x - ((long * 8.1 + room) * s) / 2, at - 6.75 * s, (room - 5) * s, 13.5 * s]
        const plate = `<rect class="back${own(icon)}" x="${(left - 2 * s).toFixed(1)}" y="${(top - 2 * s).toFixed(1)}" width="${(wide + 4 * s).toFixed(1)}" height="${(tall + 4 * s).toFixed(1)}" rx="${(3 * s).toFixed(1)}"/>`
        return `<g class="badge${cls}"${rest}>${plate}${use(icon, left, top, wide, tall)}</g>${text}`
      })
      .join('')
    return size ? `<g style="--m:${size.toFixed(3)}">${texts}</g>` : texts
  }
  return { viewBox: frame(scene), body: body + label(view.labels), label }
}

/** A complete, self-styled `<svg>`: what `tritone.render()` returns. */
export function renderSvg(graph: Graph, scene: Scene, view: View, drawing = drawScene(graph, scene, view)): string {
  const { viewBox, body } = drawing
  const about = `3D diagram: ${graph.nodes.length} nodes, ${graph.edges.length} links`
  // the rules of the tiles come with the tiles, and those of icons with icons: a drawing with neither is what it was
  // before there were any
  const tiles = scene.items.some((item) => item.kind === 'slab' && graph.inner?.some((g) => g.id === item.group))
  return `<svg xmlns="http://www.w3.org/2000/svg" class="tritone-scene" viewBox="${viewBox}" role="group" aria-label="${about}"><style>${sceneCss}${tiles ? tileCss : ''}${view.icons?.size ? iconCss : ''}</style>${body}</svg>`
}

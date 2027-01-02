import { expect, test } from 'bun:test'
import { type FoundIcon, findIcons } from '../../../shared/icons'
import { city } from '../models/city'
import { dominators } from '../models/dominators'
import { lanes } from '../models/lanes'
import { matrix } from '../models/matrix'
import { nodes } from '../models/nodes'
import { planes } from '../models/planes'
import { ring } from '../models/ring'
import { sankey } from '../models/sankey'
import { stages } from '../models/stages'
import { tree } from '../models/tree'
import type { Graph, Scene } from '../types'
import { projector } from './project'
import { drawScene, renderSvg } from './svg'

const graph: Graph = {
  type: 'flowchart-v2',
  groups: [{ id: 'g', label: 'Group <1>' }],
  nodes: [
    { id: 'a', label: 'A & "B"', group: 'g' },
    { id: 'b', label: 'B', group: 'g' },
    { id: 'c', label: 'A label far too long to fit on a block' },
  ],
  edges: [{ from: 'a', to: 'b', label: 'calls' }],
}

test('projector: the default view matches a 30° isometric, nearer points have a larger depth', () => {
  const { point, faces } = projector({ yaw: 0, pitch: 30 })
  const [x, y] = point([1, 0, 1])
  expect(x).toBeCloseTo(46)
  expect(y).toBeCloseTo(-46 * Math.cos(Math.PI / 6))
  expect(point([0, 1, 0])[2]).toBeGreaterThan(point([0, -1, 0])[2])
  expect(faces([0, 0, 1])).toBe(true)
  expect(faces([0, -1, 0])).toBe(false)
})

test('every node is a labelled button, and text from the diagram is escaped', () => {
  const scene = planes(graph)
  const svg = renderSvg(graph, scene, { camera: scene.camera })
  expect(svg.match(/role="button"/g)).toHaveLength(3)
  expect(svg).toContain('aria-label="A &#38; &#34;B&#34;"')
  expect(svg).toContain('Group &#60;1&#62;')
  expect(svg).not.toContain('<1>')
  expect(svg).toContain('A label far too long …')
})

test('selecting a node lights its links, names them and fades the rest', () => {
  const scene = planes(graph)
  const { body } = drawScene(graph, scene, { camera: scene.camera, selected: 'a' })
  expect(body).toContain('class="node g0 is-sel" data-id="a"')
  expect(body).toContain('class="node gx is-dim" data-id="c"')
  expect(body).toContain('class="edge on"')
  expect(body).toContain('>calls</text>')
  expect(drawScene(graph, scene, { camera: scene.camera }).body).not.toContain('>calls</text>')
})

test('a bar is a button named after its links, and selecting it lights them and fades the rest', () => {
  const scene = matrix(graph)
  const at = scene.items.findIndex((item) => item.kind === 'bar')
  const idle = drawScene(graph, scene, { camera: scene.camera }).body
  // the two nodes of the group, the node with none, and the bar of the one link inside the group
  expect(idle.match(/role="button"/g)).toHaveLength(4)
  const bar = `data-bar="${at}" tabindex="0" role="button"`
  expect(idle).toContain(
    `class="node bar g0" ${bar} aria-pressed="false" aria-label="Inside Group &#60;1&#62;: 1 link"`,
  )
  expect(idle).toContain('<title>Inside Group &#60;1&#62;: 1 link</title>')
  expect(idle).toMatch(/<text class="lbl"[^>]*>1<\/text>/)

  const picked = drawScene(graph, scene, { camera: scene.camera, selected: at }).body
  expect(picked).toContain(`class="node bar g0 is-sel" ${bar} aria-pressed="true"`)
  expect(picked).toContain('class="edge on"')
  expect(picked).toContain('>calls</text>')
  expect(picked).toContain('class="node g0" data-id="a"')
  expect(picked).toContain('class="node gx is-dim" data-id="c"')
  // a node none of its links touches fades it in turn
  expect(drawScene(graph, scene, { camera: scene.camera, selected: 'c' }).body).toContain('class="node bar g0 is-dim"')
  expect(drawScene(graph, scene, { camera: scene.camera, selected: 'a' }).body).toContain('class="node bar g0"')
})

test('the frame does not change while the scene turns, and motion can be switched off', () => {
  for (const scene of [planes, nodes, city, tree, ring, stages, lanes, dominators, sankey, matrix].map((model) =>
    model(graph),
  )) {
    const at = (yaw: number) => drawScene(graph, scene, { camera: { ...scene.camera, yaw } })
    expect(at(25).viewBox).toBe(at(65).viewBox)
    expect(at(25).body).not.toBe(at(65).body)
    expect(at(25).body).toContain('<animateMotion')
    expect(drawScene(graph, scene, { camera: scene.camera, motion: false }).body).not.toContain('<animateMotion')
  }
})

test('a link with a width is a band: filled between its two sides, in the hue of its source, with no arrowhead', () => {
  const band: Scene = {
    ...planes(graph),
    items: [
      {
        kind: 'link',
        layer: 0,
        path: [
          [0, 0, 0],
          [2, 0, 0],
        ],
        edge: 0,
        width: [0, 1, 0],
      },
    ],
  }
  // seen from straight above, x runs to the right and y down the screen: 2 long, 1 wide, at 46 pixels a unit
  const { body, viewBox } = drawScene(graph, band, { camera: { yaw: 0, pitch: 90 } })
  expect(body).toContain('<path class="band idle g0" d="M0.0,23.0L92.0,23.0L92.0,-23.0L0.0,-23.0Z"/>')
  expect(body).not.toContain('marker-end')
  expect(body).toContain('path="M0.0,0.0L92.0,0.0"') // its packets run along its middle
  // the frame holds the band, not only its middle: half a unit more on each side, and the room for labels
  expect(viewBox.split(' ')[0]).toBe(String(-(2 + 0.5) * 46 - 48))
  expect(drawScene(graph, band, { camera: band.camera, selected: 'a' }).body).toContain('class="band on g0"')
})

/** Every label of a drawing: its class past `lbl`, its words, and the box it is written in at `size`. */
const labelsOf = (body: string, size = 1) =>
  Array.from(
    body.matchAll(/<text class="lbl( [\w -]+)?" x="([-\d.]+)" y="([-\d.]+)"[^>]*>([^<]*)<\/text>/g),
    ([, cls = '', x, y, words]) => ({ cls, words, x: Number(x), y: Number(y), w: (words.length * 8.1 + 4) * size }),
  )

test('with no size asked for, every label is where a picture has it, and nothing says a size', () => {
  const scene = nodes(graph)
  const drawing = drawScene(graph, scene, { camera: scene.camera })
  expect(drawing.body).not.toContain('--m')
  expect(labelsOf(drawing.body)).toHaveLength(3)
  // the labels are the last thing of the drawing, and `label` writes them again as they are
  expect(drawing.body.endsWith(drawing.label())).toBe(true)
  // a ball of the drawing's own size has its name 13 units under it
  const ball = scene.items.find((item) => item.kind === 'ball' && item.node === 'b')
  const [, y] = projector(scene.camera).point(ball?.kind === 'ball' ? ball.at : [0, 0, 0])
  const name = labelsOf(drawing.body).find((label) => label.words === 'B')!
  expect(name.y).toBeCloseTo(y + (ball?.kind === 'ball' ? ball.r : 0) * 46 + 13, 1)
})

// four blocks in a row, half a unit apart, each with a name five times as wide as the room it has
const crowd: Graph = {
  type: 'flowchart-v2',
  groups: [],
  nodes: ['Orders service', 'Billing service', 'Search service', 'Ledger service'].map((label, i) => ({
    id: `n${i}`,
    label,
  })),
  edges: [
    { from: 'n0', to: 'n3', label: 'pays' },
    { from: 'n0', to: 'n2' },
    { from: 'n0', to: 'n1' },
  ],
}
const row: Scene = {
  ...planes(crowd),
  items: [
    {
      kind: 'link',
      layer: 0,
      path: [
        [0.2, 0.2, 0],
        [1.7, 0.2, 0],
      ],
      edge: 0,
    },
    ...crowd.nodes.map((node, i) => ({
      kind: 'box' as const,
      layer: 1,
      at: [i / 2, 0, 0] as [number, number, number],
      size: [0.4, 0.4, 0.4] as [number, number, number],
      node: node.id,
    })),
  ],
}

test('labels of a size make room for each other: against their own shape, or left out', () => {
  // seen from straight above the row runs to the right, 23 units a block, and a name is 117 wide: all on one line
  const above = { yaw: 0, pitch: 90 }
  const { body, label } = drawScene(crowd, row, { camera: above, labels: 1 })
  // the drawing ends with the labels, in a group that says their size to the stylesheet
  expect(body.endsWith(label(1))).toBe(true)
  expect(label(1)).toStartWith('<g style="--m:1.000"><text class="lbl"')
  const roof = labelsOf(drawScene(crowd, row, { camera: above }).body)[0].y
  const places = (labels: string) => labelsOf(labels).map((each) => [each.words, Math.round(each.y - roof)])
  // Taken from the last block written to the first: the last has its roof, the one before it the row over its own,
  // the next the row under, and the first has no place left. A row is 17 units
  expect(places(label(1))).toEqual([
    ['Ledger service', 0],
    ['Search service', -17],
    ['Billing service', 17],
  ])
  expect(labelsOf(label(1)).map((each) => each.x)).toEqual([78.2, 55.2, 32.2])
  // labels twice as large have rows twice as high, and the same three are written
  expect(places(label(2)).map(([, y]) => y)).toEqual([0, -34, 34])
  // at a sixth of their size all four have room on their own roofs
  expect(places(label(1 / 6)).map(([, y]) => y)).toEqual([0, 0, 0, 0])
  // a drawing made at a size has the labels `label` gives for it
  expect(drawScene(crowd, row, { camera: above, labels: 2 }).body.endsWith(label(2))).toBe(true)

  // What is selected comes first and has its own roof. What it is linked to follows, and then the label of a link:
  // these are written whatever lies there. The third block and the label of the link find no row free, and are
  // on their own places all the same
  const picked = drawScene(crowd, row, { camera: above, labels: 1, selected: 'n0' })
  expect(labelsOf(picked.body).map((each) => [each.words, each.cls, Math.round(each.y - roof)])).toEqual([
    ['Orders service', ' is-sel', 0],
    ['Ledger service', '', -17],
    ['Search service', '', 17],
    ['Billing service', '', 0],
    ['pays', ' edge-lbl', 0],
  ])
  // and with another block selected, one that is linked to nothing here but the first, the rest are left out
  const other = drawScene(crowd, row, { camera: above, labels: 1, selected: 'n3' })
  expect(labelsOf(other.body).map((each) => [each.words, each.cls, Math.round(each.y - roof)])).toEqual([
    ['Ledger service', ' is-sel', 0],
    ['Orders service', '', -17],
    ['pays', ' edge-lbl', 17],
  ])
})

test('no two labels of a size lie over each other, in any model, and each is against its own shape', () => {
  const many: Graph = {
    type: 'flowchart-v2',
    groups: [
      { id: 'g0', label: 'One' },
      { id: 'g1', label: 'Two' },
    ],
    // each name is another from its first letters on: a name cut to its roof is still its own
    nodes: Array.from({ length: 17 }, (_, i) => ({ id: `n${i}`, label: `N${i} is a node`, group: `g${i % 2}` })),
    edges: Array.from({ length: 24 }, (_, i) => ({ from: `n${i % 17}`, to: `n${(i * 7 + 3) % 17}`, value: i + 1 })),
  }
  for (const model of [planes, nodes, city, tree, ring, stages, lanes, dominators, sankey, matrix]) {
    const scene = model(many)
    const whole = labelsOf(drawScene(many, scene, { camera: scene.camera }).body)
    // every node of these four is a block with a roof a name is cut to: `matrix` has bars too, and their numbers
    // the radius of the ball each name hangs under, in the units of the drawing; a name on a roof has none
    const hangs = new Map(
      scene.items.flatMap((item) =>
        item.kind === 'ball' ? [[many.nodes.find((node) => node.id === item.node)!.label, item.r * 46] as const] : [],
      ),
    )
    const roofs = [planes, city, stages, lanes].includes(model)
    for (const size of [0.5, 1, 2, 4]) {
      const written = labelsOf(drawScene(many, scene, { camera: scene.camera, labels: size }).body, size)
      // a roof has room for no name twice as large as the drawing has it, and every name is left out
      expect([model.name, size, written.length > 0]).toEqual([model.name, size, !(roofs && size > 1)])
      // at half their size, more than seven in ten as many labels are written as at their own size
      if (size === 0.5) expect(written.length).toBeGreaterThan(whole.length * 0.7)
      for (const [i, a] of written.entries()) {
        for (const b of written.slice(i + 1)) {
          const apart = Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || Math.abs(a.y - b.y) >= 17 * size
          expect([model.name, size, a.words, b.words, apart]).toEqual([model.name, size, a.words, b.words, true])
        }
        // On its roof where a picture has it, or one row over or under that. Under its ball, 13 units of its own
        // size from it, or over the ball, or one row further under
        const own = whole.find((each) => each.words.startsWith(a.words.replace('…', '')) && each.x === a.x)!
        const hang = hangs.get(a.words) ?? 0
        const centre = own.y - (hang && hang + 13)
        const off = hang && hang + 13 * size
        const places = [centre + off, centre - off - (hang ? 0 : 17 * size), centre + off + 17 * size]
        expect([model.name, size, a.words, places.some((y) => Math.abs(y - a.y) < 0.11)]).toEqual([
          model.name,
          size,
          a.words,
          true,
        ])
      }
    }
  }
})

/** Every block of a drawing: its whole name, and how wide its roof is where the name lies, through its middle. */
const roofsOf = (body: string) =>
  Array.from(
    body.matchAll(
      /<g class="node[^"]*" data-id="[^"]*"[^>]*aria-label="([^"]*)"[^>]*><title>([^<]*)<\/title><polygon[^>]*\/><polygon[^>]*\/><polygon class="t" points="([^"]+)"\/><\/g>/g,
    ),
    ([, name, title, points]) => {
      const corners = points.split(' ').map((corner) => corner.split(',').map(Number))
      const y = corners.reduce((sum, corner) => sum + corner[1], 0) / 4
      // where each side of the roof crosses the row of the name
      const across = corners.flatMap(([ax, ay], i) => {
        const [bx, by] = corners[(i + 1) % 4]
        return ay !== by && (ay - y) * (by - y) <= 0 ? [ax + ((bx - ax) * (y - ay)) / (by - ay)] : []
      })
      return { name, title, wide: Math.max(...across) - Math.min(...across) }
    },
  )

test('the name of a node is no wider than its roof at any size: cut to it, or left out', () => {
  // four blocks with names of 30 letters, and a fifth whose name is short
  const long: Graph = {
    type: 'flowchart-v2',
    groups: [],
    nodes: [
      'Orders service for every store',
      'Billing service for each buyer',
      'Search service for the catalog',
      'Ledger service for the finance',
      'Cache',
    ].map((label, i) => ({ id: `n${i}`, label })),
    edges: [{ from: 'n0', to: 'n1', value: 2 }],
  }
  const scene = planes(long)
  // a picture is given no size, and cuts a name at 22 letters as it did
  const picture = labelsOf(drawScene(long, scene, { camera: scene.camera }).body).map((label) => label.words)
  expect(picture).toContain('Orders service for ev…')
  expect(picture).toContain('Cache')
  // as the model opens, and turned as far as it turns either way
  for (const yaw of [scene.camera.yaw, ...scene.yawRange]) {
    const camera = { ...scene.camera, yaw }
    for (const size of [0.5, 1, 1.5, 2, 4]) {
      const { body } = drawScene(long, scene, { camera, labels: size })
      const roofs = roofsOf(body)
      expect(roofs).toHaveLength(5)
      const written = labelsOf(body, size)
      for (const label of written) {
        const roof = roofs.find((each) => each.name.startsWith(label.words.replace('…', '')))!
        // its letters and the room about them, on the line of the roof they lie on: the drawing writes to a tenth
        expect([yaw, size, label.words, label.w <= roof.wide + 0.3]).toEqual([yaw, size, label.words, true])
        // a name that is cut has six letters and the ellipsis at least
        if (label.words.endsWith('…')) expect(label.words.length).toBeGreaterThanOrEqual(7)
      }
      // the whole name is what the block says to a pointer that rests on it and to a screen reader
      for (const { name, title } of roofs)
        expect([name, long.nodes.some((node) => node.label === name)]).toEqual([title, true])
    }
  }
  const words = (size: number, selected?: string) =>
    labelsOf(drawScene(long, scene, { camera: scene.camera, labels: size, selected }).body).map((label) => label.words)
  // Seen as the model opens, a roof is 97.6 units across. At half their size the names are the ones of a picture; at
  // their own size a roof holds 11 letters, half as large again 7, and twice as large the short name alone
  expect(words(0.5).sort()).toEqual([...picture].sort())
  expect(words(1).sort()).toEqual(['Billing se…', 'Cache', 'Ledger ser…', 'Orders ser…', 'Search ser…'])
  expect(words(1.5).sort()).toEqual(['Billin…', 'Cache', 'Ledger…', 'Orders…', 'Search…'])
  expect(words(2)).toEqual(['Cache'])
  expect(words(4)).toEqual([])
  // What a reader selected and what it is linked to keep the letters of a picture, whatever their roofs hold
  expect(words(2, 'n0')).toEqual(['Orders service for ev…', 'Billing service for e…', 'Cache'])
  // A name and its icon are cut to the roof together, the icon 13.5 units and 5 before the words: at their own size
  // a roof holds 9 letters beside it. Half as large again it holds 5, and 7 with no icon: the name is kept, and the
  // icon is left out until a zoom gives the roof room for both
  const worn: Graph = { ...long, nodes: long.nodes.map((node) => ({ ...node, icon: 'globe' })) }
  const wearing = (size: number) =>
    boxesOf(drawScene(worn, scene, { camera: scene.camera, labels: size, icons }).body, size)
      .map((each) => [each.words, each.icon] as const)
      .sort()
  expect(wearing(1)).toEqual([
    ['Billing …', true],
    ['Cache', true],
    ['Ledger s…', true],
    ['Orders s…', true],
    ['Search s…', true],
  ])
  expect(wearing(1.5)).toEqual([
    ['Billin…', false],
    ['Cache', true],
    ['Ledger…', false],
    ['Orders…', false],
    ['Search…', false],
  ])
  expect(wearing(2)).toEqual([['Cache', false]])
  // A ball has its name under it, and a post of `sankey` has a roof no name lies on: neither is cut, at any size
  for (const model of [nodes, sankey]) {
    const other = model(long)
    for (const size of [0.25, 4]) {
      const names = labelsOf(drawScene(long, other, { camera: other.camera, labels: size }).body)
      const whole = names.every((label) => picture.includes(label.words))
      expect([model.name, size, names.length > 0, whole]).toEqual([model.name, size, true, true])
    }
  }
})

test('a tile has the colour of its outermost group, and its name is an escaped label a unit in from its corner', () => {
  const nested: Graph = {
    type: 'flowchart-v2',
    groups: [{ id: 'g', label: 'Group' }],
    inner: [{ id: 't', label: 'VPC <1> & "B"', in: 'g' }],
    nodes: [
      { id: 'a', label: 'A', group: 'g', in: 't' },
      { id: 'b', label: 'B', group: 'g' },
    ],
    edges: [{ from: 'a', to: 'b' }],
  }
  const scene = planes(nested)
  const svg = renderSvg(nested, scene, { camera: scene.camera })
  expect(svg).toContain('<g class="slab tile g0">')
  expect(svg).not.toContain('<1>')
  // a label, not text lying on the floor as the name of a plane is
  expect(svg.match(/class="floor"/g)).toHaveLength(1)
  const [name] = labelsOf(svg).filter((label) => label.cls === ' tile g0')
  expect(name.words).toBe('VPC &#60;1&#62; &#38; &#34;B&#34;')
  const tile = scene.items.find((item) => item.kind === 'slab' && item.group === 't') as Extract<
    Scene['items'][number],
    { kind: 'slab' }
  >
  const [x, y] = projector(scene.camera).point([tile.at[0] + 1, tile.at[1] + 1, tile.at[2] + tile.size[2]])
  expect([name.x, name.y]).toEqual([Number(x.toFixed(1)), Number(y.toFixed(1))])
  // a node of the tile has the colour of its outermost group, and a selection leaves the name of the tile as it is
  expect(svg).toContain('class="node g0" data-id="a"')
  const picked = drawScene(nested, scene, { camera: scene.camera, selected: 'b', labels: 1 }).body
  expect(labelsOf(picked).find((label) => label.words.startsWith('VPC'))?.cls).toBe(' tile g0')

  // the rules of a tile come with a tile: a drawing with none, in `planes` or in a model that draws none, has none
  expect(svg).toContain('.slab.tile')
  for (const drawn of [
    renderSvg(graph, planes(graph), { camera: scene.camera }),
    renderSvg(nested, city(nested), { camera: scene.camera }),
  ]) {
    expect(drawn).not.toContain('tile')
  }
})

// The icons a page found, as `findIcons` hands them to the renderer, by the name a text gives: one drawn in lines,
// in `currentColor`, and a mark in colours of its own, twice as wide as it is tall
const found = (id: string, body: string, width = 24): [string, FoundIcon] => [
  id.split(':')[1],
  { id, body, width, height: 24, left: 0, top: 0 },
]
const icons = new Map([
  found('test:globe', '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor"/>'),
  found('test:prism', '<path fill="#8b5cf6" d="M24 2 46 22H2z"/>', 48),
])
// two numbers of a drawing, each written to a tenth
const near = (a: number, b: number) => Math.abs(a - b) <= 0.11

/**
 * Every label of a drawing at `size`, with the icon before its words when it has one: its words, its row, and the
 * box it makes room with, from the left of its icon or of its words to the right of its words.
 */
const boxesOf = (body: string, size = 1) =>
  Array.from(
    body.matchAll(
      /(<g class="badge[^"]*"[^>]*><rect [^>]*\/><use class="icon" href="[^"]+" x="([-\d.]+)"[^>]*\/><\/g>)?<text class="lbl[^"]*" x="([-\d.]+)" y="([-\d.]+)"[^>]*>([^<]*)<\/text>/g,
    ),
    ([, badge, icon, x, y, words]) => ({
      words,
      icon: Boolean(badge),
      y: Number(y),
      left: badge ? Number(icon) - 2 * size : Number(x) - ((words.length * 8.1 + 4) * size) / 2,
      right: Number(x) + ((words.length * 8.1 + 4) * size) / 2,
    }),
  )
/** Whether no two of `written` lie over each other, each as `boxesOf` has it, its icon and all. */
const apart = (written: ReturnType<typeof boxesOf>, size: number) =>
  written.flatMap((a, i) =>
    written
      .slice(i + 1)
      .filter((b) => a.left < b.right - 0.2 && b.left < a.right - 0.2 && Math.abs(a.y - b.y) < 17 * size - 0.2)
      .map((b) => [a.words, b.words]),
  )

test('a node and a tile wear the icon their text gives them before their label, as tall as its words', () => {
  const worn: Graph = {
    type: 'architecture',
    groups: [{ id: 'g', label: 'AWS', icon: 'globe' }],
    inner: [{ id: 't', label: 'VPC', in: 'g', icon: 'prism' }],
    nodes: [
      { id: 'a', label: 'Lines', group: 'g', icon: 'globe' },
      { id: 'b', label: 'Mark', group: 'g', in: 't', icon: 'prism' },
      { id: 'c', label: 'Plain', group: 'g' },
      { id: 'd', label: 'Nobody', group: 'g', icon: 'nobody' },
    ],
    edges: [{ from: 'a', to: 'b' }],
  }
  const scene = planes(worn)
  const { body } = drawScene(worn, scene, { camera: scene.camera, icons })
  // the same graph drawn by a page that has no pack: each label where it is, as a picture has them
  const plain = drawScene(worn, scene, { camera: scene.camera }).body
  const at = (words: string) => labelsOf(plain).find((label) => label.words === words)!
  // An icon drawn in lines is on a plate the colour of the roof that reaches 2 past it, 13.5 tall as the words are,
  // and 5 before them: the words move over by half the room it takes, and the label is centred where it was
  const [plateX, plateY, iconX, iconY, textX, textY] = body
    .match(
      /<g class="badge"><rect class="back" x="([-\d.]+)" y="([-\d.]+)" width="17.5" height="17.5" rx="3.0"\/><use class="icon" href="#tritone-icon-test:globe" x="([-\d.]+)" y="([-\d.]+)" width="13.5" height="13.5"\/><\/g><text class="lbl" x="([-\d.]+)" y="([-\d.]+)">Lines<\/text>/,
    )!
    .slice(1)
    .map(Number)
  const { x, y } = at('Lines')
  expect([near(textX, x + 18.5 / 2), textY]).toEqual([true, y])
  expect([near(iconX, x - (5 * 8.1 + 18.5) / 2), near(iconY, y - 6.75)]).toEqual([true, true])
  expect([near(plateX, iconX - 2), near(plateY, iconY - 2)]).toEqual([true, true])
  // A mark keeps its own colours, on a plate light in both themes, in the box it gives: twice as wide as it is tall
  expect(body).toMatch(
    /<g class="badge"><rect class="back own" [^>]+\/><use class="icon" href="#tritone-icon-test:prism" x="[-\d.]+" y="[-\d.]+" width="27.0" height="13.5"\/><\/g><text class="lbl" [^>]+>Mark<\/text>/,
  )
  // the name of a tile wears the icon of its group as a node does, in the colour of the tile, and a node with none,
  // or with a name no pack has, is the label it was
  expect(body).toMatch(
    /<g class="badge tile g0"><rect class="back own" [^>]+\/><use [^>]+\/><\/g><text class="lbl tile g0" /,
  )
  for (const words of ['Plain', 'Nobody']) {
    const { x, y } = at(words)
    expect(body).toContain(`<text class="lbl" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${words}</text>`)
  }
  expect(body).not.toContain('nobody')
  // The icon of a group lies on its floor before the words of its title, as they lie, as tall as they are, and the
  // words move over by its width and a gap. One drawn in lines has no plate there: no roof is under it
  expect(body).toMatch(
    /<g transform="(matrix\([^)]+\))"><use class="icon" href="#tritone-icon-test:globe" x="0.0" y="-17.2" width="20.2" height="20.2"\/><\/g><text class="floor" font-size="20.24" x="26.2" transform="\1">AWS<\/text>/,
  )
  // and a selection fades the icon of a label with its words
  const picked = drawScene(worn, scene, { camera: scene.camera, icons, selected: 'c' }).body
  expect(picked).toMatch(
    /<g class="badge is-dim"><rect class="back" [^>]+\/><use [^>]+\/><\/g><text class="lbl is-dim" /,
  )
})

test('each icon is written once, and a label of a size makes room for its icon and takes it when it is left out', () => {
  const worn: Graph = { ...crowd, nodes: crowd.nodes.map((node) => ({ ...node, icon: 'globe' })) }
  const above = { yaw: 0, pitch: 90 }
  const { body, label } = drawScene(worn, row, { camera: above, icons: new Map([['globe', icons.get('globe')!]]) })
  // In the <defs> of the drawing, before its first shape: once, for the four nodes that wear it
  const defs = body.slice(0, body.indexOf('</defs>'))
  expect(defs.match(/<symbol /g)).toHaveLength(1)
  expect(defs).toContain(
    '<symbol id="tritone-icon-test:globe" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor"/></symbol>',
  )
  expect(body.slice(defs.length)).not.toContain('<symbol')
  expect(body.match(/href="#tritone-icon-test:globe"/g)).toHaveLength(4)
  // At 0.18 of their size the four names have room on their own roofs. Each is wider with its icon: two of them go to
  // the row over theirs
  const rows = (labels: string) => boxesOf(labels, 0.18).map((each) => Math.round((each.y - 9.2) / 3.06))
  expect(rows(drawScene(crowd, row, { camera: above }).label(0.18))).toEqual([0, 0, 0, 0])
  expect(rows(label(0.18))).toEqual([0, -1, 0, -1])
  // At any size no two lie over each other, icons and all. Every label written has its icon, and one left out takes
  // it along: from as close as this, the first name has no place left
  for (const size of [0.18, 1, 2]) {
    const written = boxesOf(label(size), size)
    expect(apart(written, size)).toEqual([])
    expect([written.every((each) => each.icon), label(size).match(/<use /g)?.length]).toEqual([true, written.length])
  }
  expect(boxesOf(label(1), 1).map((each) => each.words)).toEqual([
    'Ledger service',
    'Search service',
    'Billing service',
  ])
})

test('in every model the label of a node with an icon is where it was, and none lies over another', () => {
  const many: Graph = {
    type: 'flowchart-v2',
    groups: [
      { id: 'g0', label: 'One', icon: 'globe' },
      { id: 'g1', label: 'Two' },
    ],
    nodes: Array.from({ length: 17 }, (_, i) => ({
      id: `n${i}`,
      label: `N${i} is a node`,
      group: `g${i % 2}`,
      icon: i % 3 ? 'globe' : 'prism',
    })),
    edges: Array.from({ length: 24 }, (_, i) => ({ from: `n${i % 17}`, to: `n${(i * 7 + 3) % 17}`, value: i + 1 })),
  }
  for (const model of [planes, nodes, city, tree, ring, stages, lanes, dominators, sankey, matrix]) {
    const scene = model(many)
    // the middle of each label where a picture with no icon has it
    const whole = labelsOf(drawScene(many, scene, { camera: scene.camera }).body)
    for (const size of [0, 0.5, 1, 2]) {
      const written = boxesOf(drawScene(many, scene, { camera: scene.camera, labels: size, icons }).body, size || 1)
      // every name of a node has its icon; the number on a bar of `matrix` has none. Twice as large as the drawing
      // has it, a name and its icon have no room on a roof, and both are left out
      const named = written.filter((each) => each.words.startsWith('N'))
      const none = [planes, city, stages, lanes, matrix].includes(model) && size > 1
      expect([model.name, size, named.length > 0, named.every((each) => each.icon)]).toEqual([
        model.name,
        size,
        !none,
        true,
      ])
      if (size) expect([model.name, size, apart(written, size)]).toEqual([model.name, size, []])
      // its words and its icon together are centred where the label with no icon is
      for (const each of written) {
        const centred = whole.some(
          (label) => label.words.startsWith(each.words.replace('…', '')) && near(label.x, (each.left + each.right) / 2),
        )
        expect([model.name, size, each.words, centred]).toEqual([model.name, size, each.words, true])
      }
    }
  }
})

test('a graph with no icon, or whose icons no pack has, is drawn as it was before there were icons', async () => {
  // names a stranger may write, which no pack of the page has: none of them reaches the drawing
  const named: Graph = {
    ...graph,
    groups: [{ id: 'g', label: 'Group <1>', icon: 'nobody' }],
    nodes: graph.nodes.map((node, i) => ({ ...node, icon: ['"><script>', '__proto__', 'test:nobody'][i] })),
  }
  const none = await findIcons(['nobody', '"><script>', '__proto__', 'test:nobody'])
  expect(none.size).toBe(0)
  for (const model of [planes, nodes, city, tree, ring, stages, lanes, dominators, sankey, matrix]) {
    const scene = model(graph)
    const drawn = renderSvg(graph, scene, { camera: scene.camera })
    // nothing of an icon is in it, nor the rules of icons, and a page that found none changes nothing
    expect([model.name, drawn.match(/icon|badge|<symbol|<use|class="back/)]).toEqual([model.name, null])
    expect(renderSvg(graph, scene, { camera: scene.camera, icons: new Map() })).toBe(drawn)
    expect(renderSvg(named, scene, { camera: scene.camera, icons: none })).toBe(drawn)
    for (const size of [0.5, 1]) {
      const view = { camera: scene.camera, labels: size, selected: 'a' }
      expect(drawScene(named, scene, { ...view, icons: none }).body).toBe(drawScene(graph, scene, view).body)
    }
  }
  // and the rules of icons come with an icon
  const worn: Graph = { ...graph, nodes: [{ id: 'a', label: 'A', icon: 'globe' }] }
  expect(renderSvg(worn, planes(worn), { camera: planes(worn).camera, icons })).toContain('.badge{')
})

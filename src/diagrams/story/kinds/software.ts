import { iso, UNIT } from '../render/project'
import type { Kind } from '../types'
import { ball, box, ellipse, mark, n, plate, ring, tube } from './shapes'

/** Software: what a system is made of. */
export const software: Record<string, Kind> = {
  // a cube, with a slot in one side and a light on the other
  service: {
    tone: 'sky',
    top: 0.85,
    draw: (u, v) =>
      box(u, v, 1.15, 1.15, 0.85) +
      plate('bezel', [u + 0.575, v - 0.4, 0.5], [u + 0.575, v + 0.4, 0.66]) +
      plate('led', [u - 0.42, v + 0.575, 0.52], [u - 0.26, v + 0.575, 0.64]),
  },
  // a rack: three bays in one side, a light on the other
  server: {
    tone: 'sky',
    top: 1.3,
    draw: (u, v) =>
      box(u, v, 1, 1, 1.3) +
      [0.28, 0.6, 0.92].map((z) => plate('bezel', [u + 0.5, v - 0.34, z], [u + 0.5, v + 0.34, z + 0.18])).join('') +
      plate('led', [u - 0.36, v + 0.5, 1], [u - 0.22, v + 0.5, 1.12]),
  },
  // three racks alike, the one behind first
  fleet: {
    tone: 'sky',
    top: 0.9,
    draw: (u, v) =>
      [
        [-0.3, -0.34],
        [0.36, -0.04],
        [-0.12, 0.38],
      ]
        .map(
          ([du, dv]) =>
            box(u + du, v + dv, 0.56, 0.56, 0.88, 0, 0.1) +
            [0.34, 0.58]
              .map((z) => plate('bezel', [u + du + 0.28, v + dv - 0.17, z], [u + du + 0.28, v + dv + 0.17, z + 0.12]))
              .join('') +
            plate('led', [u + du - 0.18, v + dv + 0.28, 0.62], [u + du - 0.08, v + dv + 0.28, 0.72]),
        )
        .join(''),
  },
  // a block with a bolt on it: it runs when it is called
  function: {
    tone: 'amber',
    top: 0.7,
    draw: (u, v) => {
      const [x, y] = iso(u, v, 0.7)
      return (
        box(u, v, 1.05, 1.05, 0.7) +
        `<path class="rod" d="M${n(x + 5)},${n(y - 12)}L${n(x - 8)},${n(y + 1)}L${n(x + 8)},${n(y - 1)}L${n(x - 5)},${n(y + 12)}"/>`
      )
    },
  },
  // a shipping container: the ribs of its side, and where its doors meet
  container: {
    tone: 'sky',
    top: 0.75,
    draw: (u, v) =>
      box(u, v, 1.6, 0.76, 0.75, 0, 0.06) +
      [-0.52, -0.26, 0, 0.26, 0.52].map((du) => mark([u + du, v + 0.38, 0.1], [u + du, v + 0.38, 0.65])).join('') +
      mark([u + 0.8, v, 0.08], [u + 0.8, v, 0.67]),
  },
  database: {
    tone: 'lilac',
    top: 0.95,
    draw: (u, v) => tube(u, v, 0.56, 0.95) + ring(u, v, 0.56, 0.27, 0.08) + ring(u, v, 0.56, 0.6, 0.08),
  },
  cache: { tone: 'mint', top: 0.45, draw: (u, v) => tube(u, v, 0.62, 0.45) + ring(u, v, 0.62, 0.22) },
  // three trays, one over the other, each with its slot
  queue: {
    tone: 'coral',
    top: 0.82,
    draw: (u, v) =>
      [0, 0.31, 0.62]
        .map(
          (z) =>
            box(u, v, 1.15, 1.15, 0.2, z) +
            plate('bezel', [u + 0.575, v - 0.4, z + 0.06], [u + 0.575, v + 0.4, z + 0.14]),
        )
        .join(''),
  },
  // a belt, and the three arrows of what runs along it
  stream: {
    tone: 'coral',
    top: 0.36,
    draw: (u, v) =>
      box(u, v, 1.7, 0.72, 0.36) +
      [-0.5, -0.02, 0.46]
        .map((du) => {
          const at = (a: number, b: number) =>
            iso(u + du + a, v + b, 0.36)
              .map(n)
              .join(',')
          return `<path class="rod" d="M${at(-0.1, -0.2)}L${at(0.1, 0)}L${at(-0.1, 0.2)}"/>`
        })
        .join(''),
  },
  // a bucket: wider at its mouth than at its foot, and open
  storage: { tone: 'lilac', top: 0.85, draw: (u, v) => tube(u, v, 0.4, 0.85, 0, 0.6) + ellipse(u, v, 0.46, 0.85) },
  // a gate: two posts and the beam across them
  gateway: {
    tone: 'sky',
    top: 1.25,
    draw: (u, v) =>
      box(u - 0.46, v, 0.3, 0.9, 0.95) + box(u + 0.46, v, 0.3, 0.9, 0.95) + box(u, v, 1.22, 0.9, 0.3, 0.95),
  },
  // a low block, and on its top the one way in that parts into three
  balancer: {
    tone: 'mint',
    top: 0.6,
    draw: (u, v) => {
      const at = (du: number, dv: number) =>
        iso(u + du, v + dv, 0.6)
          .map(n)
          .join(',')
      return (
        box(u, v, 1.25, 1.25, 0.6) +
        `<path class="rod" d="M${at(-0.42, 0)}L${at(0.4, 0)}M${at(0.4, -0.38)}L${at(0.1, -0.38)}L${at(-0.08, 0)}L${at(0.1, 0.38)}L${at(0.4, 0.38)}"/>`
      )
    },
  },
  // a wall of bricks: its courses, and the joints of each, one course off the next
  firewall: {
    tone: 'coral',
    top: 1.1,
    draw: (u, v) =>
      box(u, v, 1.45, 0.4, 1.1) +
      [0.275, 0.55, 0.825].map((z) => mark([u - 0.58, v + 0.2, z], [u + 0.58, v + 0.2, z])).join('') +
      [0, 1, 2, 3]
        .map((row) =>
          (row % 2 ? [-0.24, 0.24] : [-0.48, 0, 0.48])
            .map((du) => mark([u + du, v + 0.2, row * 0.275 + 0.04], [u + du, v + 0.2, row * 0.275 + 0.235]))
            .join(''),
        )
        .join(''),
  },
  cloud: {
    tone: 'mint',
    top: 1.4,
    draw: (u, v) => {
      const [x, y] = iso(u, v, 0.8)
      const r = 0.56 * UNIT
      return (
        tube(u, v, 0.34, 0.12) +
        ball(u, v, 0.56, 0.8) +
        `<ellipse class="mark" cx="${n(x)}" cy="${n(y)}" rx="${n(r * 0.42)}" ry="${n(r)}"/>` +
        `<ellipse class="mark" cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(r * 0.34)}"/>`
      )
    },
  },
  // the head of a robot: two lit eyes, a mouth, an antenna
  ai: {
    tone: 'lilac',
    top: 1.5,
    draw: (u, v) =>
      tube(u, v, 0.3, 0.16) +
      box(u, v, 1.05, 0.9, 0.78, 0.16) +
      [-0.24, 0.24]
        .map((du) => {
          const [x, y] = iso(u + du, v + 0.45, 0.62)
          return `<circle class="led" cx="${n(x)}" cy="${n(y)}" r="3.4"/>`
        })
        .join('') +
      mark([u - 0.2, v + 0.45, 0.36], [u + 0.2, v + 0.45, 0.36]) +
      mark([u, v, 0.94], [u, v, 1.26], 'rod') +
      ball(u, v, 0.09, 1.32),
  },
  // a chip on its pins: the ones behind it are drawn first
  chip: {
    tone: 'mint',
    top: 0.42,
    draw: (u, v) =>
      [-0.36, -0.12, 0.12, 0.36]
        .map(
          (d) =>
            mark([u - 0.84, v + d, 0.06], [u + 0.84, v + d, 0.06]) +
            mark([u + d, v - 0.84, 0.06], [u + d, v + 0.84, 0.06]),
        )
        .join('') +
      box(u, v, 1.2, 1.2, 0.2) +
      box(u, v, 0.62, 0.62, 0.1, 0.2),
  },
  // a padlock: its body, the shackle over it, the keyhole
  lock: {
    tone: 'amber',
    top: 1.25,
    draw: (u, v) => {
      const [a, b, c, d, e] = [
        [u - 0.26, 0.7],
        [u - 0.26, 0.98],
        [u, 1.4],
        [u + 0.26, 0.98],
        [u + 0.26, 0.7],
      ].map(([du, z]) => iso(du, v, z).map(n).join(','))
      const [x, y] = iso(u, v + 0.28, 0.4)
      return (
        box(u, v, 0.95, 0.56, 0.72) +
        `<path class="rod" d="M${a}L${b}Q${c} ${d}L${e}"/>` +
        `<circle class="mark" cx="${n(x)}" cy="${n(y)}" r="3.2"/>` +
        mark([u, v + 0.28, 0.34], [u, v + 0.28, 0.2])
      )
    },
  },
}

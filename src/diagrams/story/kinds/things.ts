import { iso } from '../render/project'
import type { Kind } from '../types'
import { ball, box, mark, n, ring, tube } from './shapes'

/** Things that are sent, kept or counted: when the thing itself has a part in the story. */
export const things: Record<string, Kind> = {
  // two piles of coins
  money: {
    tone: 'amber',
    top: 0.95, // the pile behind is the taller one, and stands higher on the screen
    draw: (u, v) =>
      tube(u - 0.28, v - 0.24, 0.36, 0.7) +
      [0.14, 0.28, 0.42, 0.56].map((z) => ring(u - 0.28, v - 0.24, 0.36, z)).join('') +
      tube(u + 0.3, v + 0.26, 0.36, 0.42) +
      [0.14, 0.28].map((z) => ring(u + 0.3, v + 0.26, 0.36, z)).join(''),
  },
  // a sheet on its edge, and the lines written on it
  document: {
    tone: 'sand',
    top: 1.2,
    draw: (u, v) =>
      box(u, v, 0.88, 0.07, 1.18) +
      [0.94, 0.76, 0.58, 0.4]
        .map((z, i) => mark([u - 0.28, v + 0.035, z], [u + (i === 3 ? 0.02 : 0.28), v + 0.035, z]))
        .join(''),
  },
  // an envelope on its edge, with its flap
  mail: {
    tone: 'coral',
    top: 0.9,
    draw: (u, v) =>
      box(u, v, 1.3, 0.1, 0.86) +
      mark([u - 0.65, v + 0.05, 0.86], [u, v + 0.05, 0.42]) +
      mark([u + 0.65, v + 0.05, 0.86], [u, v + 0.05, 0.42]),
  },
  // a parcel, taped across its top and down the side that looks at the eye
  package: {
    tone: 'sand',
    top: 0.8,
    draw: (u, v) =>
      box(u, v, 1.05, 1.05, 0.8) +
      mark([u, v - 0.525, 0.8], [u, v + 0.525, 0.8]) +
      mark([u, v + 0.525, 0.8], [u, v + 0.525, 0.5]),
  },
  // a lorry: its load, its cab, and the two wheels on the side that looks at the eye
  truck: {
    tone: 'sky',
    top: 1,
    draw: (u, v) =>
      box(u - 0.24, v, 1.05, 0.8, 0.8, 0.16) +
      box(u + 0.58, v, 0.5, 0.8, 0.52, 0.16) +
      [-0.48, 0.52]
        .map((du) => {
          const [x, y] = iso(u + du, v + 0.4, 0.15)
          return `<circle class="r" cx="${n(x)}" cy="${n(y)}" r="6.5"/>`
        })
        .join(''),
  },
  // a dial on a stand, and its two hands
  clock: {
    tone: 'coral',
    top: 1.4,
    draw: (u, v) => {
      const [x, y] = iso(u, v, 0.8)
      return (
        tube(u, v, 0.34, 0.12) +
        ball(u, v, 0.56, 0.8) +
        `<path class="mark" d="M${n(x)},${n(y - 15)}L${n(x)},${n(y)}L${n(x + 11)},${n(y + 5)}"/>`
      )
    },
  },
  // three bars that rise, the one behind first
  chart: {
    tone: 'mint',
    top: 1.35,
    draw: (u, v) =>
      box(u, v, 1.3, 1.3, 0.08) +
      [1.25, 0.82, 0.44].map((h, i) => box(u, v - 0.4 + i * 0.4, 0.62, 0.26, h, 0.08)).join(''),
  },
}

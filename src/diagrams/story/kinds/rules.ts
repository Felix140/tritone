import { iso } from '../render/project'
import type { Kind } from '../types'
import { box, face, mark, n, tube } from './shapes'

/** What a text is made of: the rules, the decisions, the goals and the risks of a contract, a law or a plan. */
export const rules: Record<string, Kind> = {
  // an open book lying on its cover: two blocks of pages, and the lines written on each
  book: {
    tone: 'lilac',
    top: 0.3,
    draw: (u, v) =>
      box(u, v, 1.5, 1.06, 0.06) +
      [-0.36, 0.36]
        .map(
          (du) =>
            box(u + du, v, 0.68, 0.96, 0.16, 0.06) +
            [-0.24, 0, 0.24].map((dv) => mark([u + du - 0.2, v + dv, 0.22], [u + du + 0.2, v + dv, 0.22])).join(''),
        )
        .join(''),
  },
  // a box that is ticked, lying flat
  check: {
    tone: 'mint',
    top: 0.3,
    draw: (u, v) => {
      const [x, y] = iso(u, v, 0.24)
      return (
        box(u, v, 1.15, 1.15, 0.24) +
        `<path class="rod" d="M${n(x - 13)},${n(y)}L${n(x - 4)},${n(y + 7)}L${n(x + 14)},${n(y - 8)}"/>`
      )
    },
  },
  // a flag on its pole
  flag: {
    tone: 'coral',
    top: 1.5,
    draw: (u, v) =>
      tube(u, v, 0.3, 0.1) +
      mark([u, v, 0.1], [u, v, 1.5], 'rod') +
      face('t', [
        [u, v, 1.5],
        [u + 0.85, v, 1.22],
        [u, v, 0.94],
      ]),
  },
  // a warning sign on its edge: a triangle, and the mark on it
  warning: {
    tone: 'amber',
    top: 1.25,
    draw: (u, v) =>
      face('r', [
        [u + 0.66, v - 0.05, 0],
        [u + 0.66, v + 0.05, 0],
        [u, v + 0.05, 1.22],
        [u, v - 0.05, 1.22],
      ]) +
      face('l', [
        [u - 0.66, v + 0.05, 0],
        [u + 0.66, v + 0.05, 0],
        [u, v + 0.05, 1.22],
      ]) +
      mark([u, v + 0.05, 0.82], [u, v + 0.05, 0.46], 'rod') +
      mark([u, v + 0.05, 0.22], [u, v + 0.05, 0.21], 'rod'),
  },
}

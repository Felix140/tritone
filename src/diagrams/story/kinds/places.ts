import type { Kind } from '../types'
import { box, face, mark, roof, tube } from './shapes'

/** Organisations and places: the parties of a story that is not about software. */
export const places: Record<string, Kind> = {
  // an office tower, set back above its base, with its rows of windows
  company: {
    tone: 'sky',
    top: 1.75,
    draw: (u, v) =>
      box(u, v, 1.2, 1.2, 0.7) +
      box(u, v, 0.84, 0.84, 1.05, 0.7) +
      [0.98, 1.24, 1.5]
        .map(
          (z) =>
            mark([u + 0.42, v - 0.28, z], [u + 0.42, v + 0.28, z]) +
            mark([u - 0.28, v + 0.42, z], [u + 0.28, v + 0.42, z]),
        )
        .join('') +
      mark([u + 0.6, v - 0.4, 0.36], [u + 0.6, v + 0.4, 0.36]) +
      mark([u - 0.4, v + 0.6, 0.36], [u + 0.4, v + 0.6, 0.36]),
  },
  // a temple front: steps, a wall behind four columns, a beam and a gable over them
  bank: {
    tone: 'sand',
    top: 1.4,
    draw: (u, v) =>
      box(u, v, 1.45, 1.15, 0.14) +
      box(u, v - 0.14, 1.2, 0.6, 0.62, 0.14) +
      [-0.48, -0.16, 0.16, 0.48].map((du) => tube(u + du, v + 0.36, 0.09, 0.62, 0.14)).join('') +
      box(u, v, 1.45, 1.15, 0.14, 0.76) +
      roof(u, v, 1.45, 1.15, 0.4, 0.9),
  },
  // a shop under its awning
  store: {
    tone: 'coral',
    top: 0.9,
    draw: (u, v) =>
      box(u, v, 1.25, 1, 0.82) +
      face('t', [
        [u - 0.62, v + 0.5, 0.66],
        [u + 0.62, v + 0.5, 0.66],
        [u + 0.62, v + 0.86, 0.44],
        [u - 0.62, v + 0.86, 0.44],
      ]) +
      [-0.31, 0, 0.31].map((du) => mark([u + du, v + 0.5, 0.66], [u + du, v + 0.86, 0.44])).join(''),
  },
  // a hall and its two chimneys
  factory: {
    tone: 'sand',
    top: 1.4,
    draw: (u, v) =>
      box(u, v, 1.4, 1.05, 0.6) +
      tube(u - 0.42, v - 0.2, 0.15, 0.8, 0.6, 0.11) +
      tube(u - 0.02, v - 0.2, 0.15, 0.55, 0.6, 0.11) +
      [-0.4, 0, 0.4].map((du) => mark([u + du - 0.12, v + 0.525, 0.34], [u + du + 0.12, v + 0.525, 0.34])).join(''),
  },
  home: {
    tone: 'amber',
    top: 1.15,
    draw: (u, v) =>
      box(u, v, 1, 1, 0.6) +
      roof(u, v, 1.16, 1.16, 0.5, 0.6) +
      mark([u - 0.12, v + 0.5, 0], [u - 0.12, v + 0.5, 0.36]) +
      mark([u - 0.12, v + 0.5, 0.36], [u + 0.12, v + 0.5, 0.36]) +
      mark([u + 0.12, v + 0.5, 0.36], [u + 0.12, v + 0.5, 0]),
  },
}

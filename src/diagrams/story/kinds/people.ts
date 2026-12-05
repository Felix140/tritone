import type { Kind } from '../types'
import { ball, box, figure, mark, plate } from './shapes'

// where each figure of a crowd stands on its slab, and its colour: three rows of three, no two neighbours alike
const CROWD: [number, number, string][] = [
  [-0.5, -0.5, 'lilac'],
  [0, -0.5, 'sky'],
  [-0.5, 0, 'coral'],
  [0.5, -0.5, 'amber'],
  [0, 0, 'mint'],
  [-0.5, 0.5, 'sky'],
  [0.5, 0, 'lilac'],
  [0, 0.5, 'amber'],
  [0.5, 0.5, 'coral'],
]

/** Devices and people: who starts a story, and where they sit. */
export const people: Record<string, Kind> = {
  // -- devices ----------------------------------------------------------------------------------------------
  laptop: {
    tone: 'sand',
    top: 1,
    draw: (u, v) =>
      box(u, v, 1.4, 1.05, 0.1) +
      // its keys
      plate('bezel', [u - 0.56, v - 0.3, 0.1], [u + 0.56, v + 0.16, 0.1]) +
      `<g class="bezel">${box(u, v - 0.48, 1.4, 0.09, 0.9, 0.1)}</g>` +
      // the lit display, inset in the face of the lid that looks at the eye
      plate('display', [u - 0.58, v - 0.435, 0.2], [u + 0.58, v - 0.435, 0.9]),
  },
  phone: {
    tone: 'sand',
    top: 1.2,
    draw: (u, v) =>
      `<g class="bezel">${box(u, v, 0.68, 0.12, 1.2)}</g>${plate('display', [u - 0.27, v + 0.06, 0.14], [u + 0.27, v + 0.06, 1.06])}`,
  },
  // a window: its bar with three lights, and the page under it
  browser: {
    tone: 'sand',
    top: 1.1,
    draw: (u, v) =>
      `<g class="bezel">${box(u, v, 1.4, 0.12, 1.1)}</g>` +
      plate('display', [u - 0.62, v + 0.06, 0.08], [u + 0.62, v + 0.06, 0.8]) +
      [-0.56, -0.42, -0.28]
        .map((du) => plate('led', [u + du, v + 0.06, 0.88], [u + du + 0.08, v + 0.06, 0.98]))
        .join(''),
  },
  // a flat box with its lights, and the two antennas that stand on it
  router: {
    tone: 'sand',
    top: 1.1,
    draw: (u, v) =>
      box(u, v, 1.35, 0.95, 0.26) +
      [-0.42, -0.24, -0.06]
        .map((du) => plate('led', [u + du, v + 0.475, 0.09], [u + du + 0.1, v + 0.475, 0.17]))
        .join('') +
      [-0.42, 0.42]
        .map(
          (du) => mark([u + du, v - 0.28, 0.26], [u + du, v - 0.28, 0.98], 'rod') + ball(u + du, v - 0.28, 0.08, 1.02),
        )
        .join(''),
  },
  // -- people -----------------------------------------------------------------------------------------------
  user: { tone: 'amber', top: 1.3, draw: figure },
  // three figures, the one behind first
  team: {
    tone: 'amber',
    top: 1.15,
    draw: (u, v) =>
      figure(u - 0.26, v - 0.32, 0.78) + figure(u + 0.36, v - 0.02, 0.78) + figure(u - 0.1, v + 0.36, 0.78),
  },
  // a slab, and on it nine figures, each in a colour of the theme: the ones behind first
  crowd: {
    tone: 'sand',
    top: 0.78,
    draw: (u, v) =>
      box(u, v, 1.7, 1.7, 0.12, 0, 0.3) +
      CROWD.map(([du, dv, tone]) => `<g class="k-${tone}">${figure(u + du, v + dv, 0.5, 0.12)}</g>`).join(''),
  },
}

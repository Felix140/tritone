import { COS, iso, UNIT } from '../render/project'

/** A number as the markup of a shape writes it: one decimal. */
export const n = (value: number) => value.toFixed(1)

/** One flat face of a shape, through points in space, in a face class: `t`, `l` or `r`. */
export const face = (name: string, corners: [number, number, number][]) =>
  `<polygon class="${name}" points="${corners
    .map((c) =>
      iso(...c)
        .map(n)
        .join(','),
    )
    .join(' ')}"/>`

/** How round the upright edges of a box are, in floor units: a box too thin for it is rounded by a third of its side. */
const ROUND = 0.16
/** How far from the contour a ridge stops, in degrees round a corner: it would cut into the contour where it met it. */
const SHY = 20

/**
 * A point of the ellipse a floor circle of radius `r` around (u, v, z) is on the screen, as a path writes it: `turn`
 * degrees round from its right end, by the bottom first.
 */
const round = (u: number, v: number, z: number, r: number, turn: number) => {
  const [x, y] = iso(u, v, z)
  const angle = (turn * Math.PI) / 180
  return `${n(x + r * COS * Math.SQRT2 * UNIT * Math.cos(angle))},${n(y + (r * UNIT * Math.sin(angle)) / Math.SQRT2)}`
}

/**
 * A box centred on floor point (u, v), `w` wide along u, `d` deep along v, `h` tall from `z`: its three visible faces,
 * and the ridge where they meet, a light line and no edge. Its upright edges are round, `soft` floor units of it: a
 * circle of the floor is an ellipse on the screen, so each corner is an arc of one. With `soft` 0, and for a sheet too
 * thin to be rounded, its faces are flat ones with corners.
 */
export function box(u: number, v: number, w: number, d: number, h: number, z = 0, soft = ROUND): string {
  const [u0, u1, v0, v1, z1] = [u - w / 2, u + w / 2, v - d / 2, v + d / 2, z + h]
  const r = Math.min(soft, w / 3, d / 3)
  if (r * UNIT < 2) {
    const [left, front, right] = [iso(u0, v1, z1), iso(u1, v1, z1), iso(u1, v0, z1)].map((p) => p.map(n).join(','))
    return (
      face('l', [
        [u0, v1, z],
        [u1, v1, z],
        [u1, v1, z1],
        [u0, v1, z1],
      ]) +
      face('r', [
        [u1, v0, z],
        [u1, v1, z],
        [u1, v1, z1],
        [u1, v0, z1],
      ]) +
      face('t', [
        [u0, v0, z1],
        [u1, v0, z1],
        [u1, v1, z1],
        [u0, v1, z1],
      ]) +
      `<path class="ridge" d="M${left}L${front}L${right}M${front}L${iso(u1, v1, z).map(n).join(',')}"/>`
    )
  }
  // the four corners, each the middle of its arc: the left one, the one in front, the right one, the one behind. The
  // arc of the last is written in two, with its highest point between them: the top of the box, which `bounds` reads
  const [L, F, R, B] = [
    [u0 + r, v1 - r],
    [u1 - r, v1 - r],
    [u1 - r, v0 + r],
    [u0 + r, v0 + r],
  ].map(
    ([cu, cv]) =>
      (turn: number, height = z1) =>
        round(cu, cv, height, r, turn),
  )
  const radii = `A${n(r * COS * Math.SQRT2 * UNIT)},${n((r * UNIT) / Math.SQRT2)} 0 0 `
  // an arc to a point: the way the hands of a clock go on the screen, or the other way
  const [on, back] = [(to: string) => `${radii}1 ${to}`, (to: string) => `${radii}0 ${to}`]
  return (
    `<path class="l" d="M${L(180)}${back(L(135))}L${F(135)}${back(F(90))}L${F(90, z)}${on(F(135, z))}L${L(135, z)}${on(L(180, z))}Z"/>` +
    `<path class="r" d="M${F(90)}${back(F(45))}L${R(45)}${back(R(0))}L${R(0, z)}${on(R(45, z))}L${F(45, z)}${on(F(90, z))}Z"/>` +
    `<path class="t" d="M${R(-45)}${on(R(45))}L${F(45)}${on(F(135))}L${L(135)}${on(L(225))}L${B(225)}${on(B(270))}${on(B(315))}Z"/>` +
    `<path class="ridge" d="M${L(180 - SHY)}${back(L(135))}L${F(135)}${back(F(45))}L${R(45)}${back(R(SHY))}M${F(90)}L${F(90, z + 0.07)}"/>`
  )
}

/** A gable roof over a box centred on (u, v), `w` by `d`: its ridge runs along v, `h` above the eaves at height `z`. */
export function roof(u: number, v: number, w: number, d: number, h: number, z: number): string {
  const [u0, u1, v0, v1, z1] = [u - w / 2, u + w / 2, v - d / 2, v + d / 2, z + h]
  return (
    face('t', [
      [u0, v1, z],
      [u0, v0, z],
      [u, v0, z1],
      [u, v1, z1],
    ]) +
    face('r', [
      [u1, v1, z],
      [u1, v0, z],
      [u, v0, z1],
      [u, v1, z1],
    ]) +
    face('l', [
      [u0, v1, z],
      [u1, v1, z],
      [u, v1, z1],
    ])
  )
}

/**
 * An upright cylinder centred on (u, v), radius `r`, `h` tall from `z`. A floor circle projects to an ellipse.
 * With `top` it tapers: `r` is the radius of its foot, `top` of its upper end. The front of its upper end is a ridge,
 * as on a box, and one wide and tall enough has a gloss down its side, where the light falls on it.
 */
export function tube(u: number, v: number, r: number, h: number, z = 0, top = r): string {
  const [x, low] = iso(u, v, z)
  const high = iso(u, v, z + h)[1]
  const [foot, rx] = [r * COS * Math.SQRT2 * UNIT, top * COS * Math.SQRT2 * UNIT]
  const [under, over] = [
    `A${n(foot)},${n((r * UNIT) / Math.SQRT2)} 0 0 `,
    `A${n(rx)},${n((top * UNIT) / Math.SQRT2)} 0 0 `,
  ]
  const gloss =
    r >= 0.3 && h >= 0.25
      ? `<path class="gloss" d="M${round(u, v, z + h, top, 162)}${over}0 ${round(u, v, z + h, top, 132)}L${round(u, v, z, r, 132)}${under}1 ${round(u, v, z, r, 162)}Z"/>`
      : ''
  return (
    `<path class="r" d="M${n(x - rx)},${n(high)}L${n(x - foot)},${n(low)}${under}0 ${n(x + foot)},${n(low)}L${n(x + rx)},${n(high)}Z"/>` +
    gloss +
    `<ellipse class="t" cx="${n(x)}" cy="${n(high)}" rx="${n(rx)}" ry="${n((top * UNIT) / Math.SQRT2)}"/>` +
    `<path class="ridge" d="M${round(u, v, z + h, top, 180 - SHY)}${over}0 ${round(u, v, z + h, top, SHY)}"/>`
  )
}

/** A sphere of radius `r` centred `z` above (u, v). */
export function ball(u: number, v: number, r: number, z: number): string {
  const [x, y] = iso(u, v, z)
  const at = `cx="${n(x)}" cy="${n(y)}" r="${n(r * UNIT)}"`
  return `<circle class="t" ${at}/><circle class="shine" ${at}/>`
}

/**
 * A line between two points in space: slots, windows, the small marks that tell one shape from another. As a
 * `rod` it is thick: an antenna, a handle.
 */
export const mark = (a: [number, number, number], b: [number, number, number], name = 'mark') =>
  `<line class="${name}" x1="${n(iso(...a)[0])}" y1="${n(iso(...a)[1])}" x2="${n(iso(...b)[0])}" y2="${n(iso(...b)[1])}"/>`

/**
 * A flat rectangle set in a face of a shape, from one corner to the opposite one: a slot or a port in `bezel`,
 * a screen in `display`, a light in `led`. The two corners have one coordinate in common, which says the face.
 */
export const plate = (name: string, [a, b, c]: number[], [d, e, f]: number[]) =>
  face(
    name,
    a === d
      ? [
          [a, b, c],
          [a, e, c],
          [a, e, f],
          [a, b, f],
        ]
      : [
          [a, b, c],
          [d, b, c],
          [d, e, f],
          [a, e, f],
        ],
  )

/**
 * The box a shape is drawn in, on the screen: its left, its right, its top and its bottom. It is read from the markup of the
 * shape, where the helpers above write every corner of a face as `x,y`, every circle as its centre and its radii,
 * and every line as its two ends: a kind says how it is drawn and nothing more. Markup written another way (a
 * `rect`, a transform) gives no box, or a wrong one.
 */
export function bounds(markup: string): [left: number, right: number, top: number, bottom: number] {
  const [xs, ys, lows]: number[][] = [[], [], []]
  // the two radii of an arc are written as a point is, and are none
  const points = markup
    .replace(/A\S+/g, '')
    .matchAll(/(-?[\d.]+)(?:,|" c?y\d?=")(-?[\d.]+)(?:" rx?="([\d.]+)(?:" ry="([\d.]+))?)?/g)
  for (const [, x, y, rx = 0, ry = rx] of points) {
    xs.push(+x - +rx, +x + +rx)
    ys.push(+y - +ry)
    lows.push(+y + +ry)
  }
  return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...lows)]
}

/**
 * The contour of a shape: the shape once more, which a drawing writes under it with a heavy line, less its marks, its
 * line of light and its gloss, which are no edge of it. A shape is elements one after the other, as the helpers above
 * write them, and each is kept whole or left out whole.
 */
export const contour = (shape: string) =>
  `<g class="rim">${shape
    .split(/(?=<)/)
    .filter((part) => !/^<[^>]+"(?:mark|ridge|gloss)"/.test(part))
    .join('')}</g>`

/** A figure: a body and a head. `k` is its size, 1 for one that stands alone, and `z` the height of what it stands on. */
export const figure = (u: number, v: number, k = 1, z = 0) =>
  tube(u, v, 0.36 * k, 0.62 * k, z) + ball(u, v, 0.3 * k, z + 0.98 * k)

/** The front half of a cylinder's ring at height `z`. With `h` it is a band that tall, dark as a slot is: a groove. */
export function ring(u: number, v: number, r: number, z: number, h = 0): string {
  const [x, y] = iso(u, v, z)
  const rx = r * COS * Math.SQRT2 * UNIT
  const [left, right, radii] = [n(x - rx), n(x + rx), `A${n(rx)},${n((r * UNIT) / Math.SQRT2)} 0 0 `]
  const arc = `M${left},${n(y)}${radii}0 ${right},${n(y)}`
  return h
    ? `<path class="bezel" d="${arc}L${right},${n(y - h * UNIT)}${radii}1 ${left},${n(y - h * UNIT)}Z"/>`
    : `<path class="mark" d="${arc}"/>`
}

/** A whole ring at height `z`: the mouth of a shape that is open. */
export const ellipse = (u: number, v: number, r: number, z: number) => {
  const [x, y] = iso(u, v, z)
  return `<ellipse class="mark" cx="${n(x)}" cy="${n(y)}" rx="${n(r * COS * Math.SQRT2 * UNIT)}" ry="${n((r * UNIT) / Math.SQRT2)}"/>`
}

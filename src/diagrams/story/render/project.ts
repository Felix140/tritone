/** Pixels per floor unit. */
export const UNIT = 42
/** How far across the screen a step along the floor goes: the axes of the floor are 30 degrees off level. */
export const COS = Math.cos(Math.PI / 6)

/** Fixed isometric view: floor point (u, v) at height z → screen x, y. */
export const iso = (u: number, v: number, z = 0): [number, number] => [(u - v) * COS * UNIT, ((u + v) / 2 - z) * UNIT]

/** The floor point under screen point (x, y): the other way round from `iso`, at height 0. */
export const floorAt = (x: number, y: number): [number, number] => [
  (x / COS + 2 * y) / (2 * UNIT),
  (2 * y - x / COS) / (2 * UNIT),
]

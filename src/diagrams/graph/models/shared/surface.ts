import type { Vec3 } from '../../types'

/** The point of a ball centred on `from`, of radius `r`, that faces `to`: a link ends there, not inside the ball. */
export function surface(from: Vec3, to: Vec3, r: number): Vec3 {
  const gap = Math.max(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]), 0.01)
  return [
    from[0] + ((to[0] - from[0]) * r) / gap,
    from[1] + ((to[1] - from[1]) * r) / gap,
    from[2] + ((to[2] - from[2]) * r) / gap,
  ]
}

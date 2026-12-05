import type { Camera, Vec3 } from '../types'

/** Pixels per scene unit. */
export const UNIT = 46

/**
 * Orthographic camera. `point` gives screen x, screen y (downwards) and depth, where a larger depth is nearer the
 * eye. `faces` tells whether a surface with that outward normal is turned towards the eye. The projection is
 * linear, so a Bézier curve can be projected by projecting its control points.
 */
export function projector({ yaw, pitch }: Camera) {
  const ca = Math.cos((yaw * Math.PI) / 180)
  const sa = Math.sin((yaw * Math.PI) / 180)
  const cp = Math.cos((pitch * Math.PI) / 180)
  const sp = Math.sin((pitch * Math.PI) / 180)
  const depth = ([x, y, z]: Vec3) => (x * sa + y * ca) * cp + z * sp
  return {
    point: ([x, y, z]: Vec3): Vec3 => [
      (x * ca - y * sa) * UNIT,
      ((x * sa + y * ca) * sp - z * cp) * UNIT,
      depth([x, y, z]),
    ],
    faces: (normal: Vec3) => depth(normal) > 0,
  }
}

/**
 * The way back from the screen: how far a point of the scene has to go to move by (`dx`, `dy`) on screen, in scene
 * units. On a floor it keeps its height and slides; with no floor it moves in the plane of the screen. A floor
 * seen almost from its edge gives no grip to a pointer, so there too the point moves in the plane of the screen.
 */
export function unproject({ yaw, pitch }: Camera, dx: number, dy: number, floor: boolean): Vec3 {
  const ca = Math.cos((yaw * Math.PI) / 180)
  const sa = Math.sin((yaw * Math.PI) / 180)
  const cp = Math.cos((pitch * Math.PI) / 180)
  const sp = Math.sin((pitch * Math.PI) / 180)
  if (floor && Math.abs(sp) > 0.1) return [dx * ca + (dy / sp) * sa, (dy / sp) * ca - dx * sa, 0]
  return [dx * ca + dy * sa * sp, dy * ca * sp - dx * sa, -dy * cp]
}

import type { Vec3 } from '../../types'

/**
 * The path of a link between two roofs. It starts and ends a little way across each roof, towards the other one,
 * clear of the label, and it rises over the higher of the two: the longer the way, the higher.
 */
export function arc(a: Vec3, b: Vec3): Vec3[] {
  const span = Math.hypot(b[0] - a[0], b[1] - a[1])
  const lean = (p: Vec3, q: Vec3): Vec3 => [
    p[0] + ((q[0] - p[0]) / span) * 0.5,
    p[1] + ((q[1] - p[1]) / span) * 0.5,
    p[2],
  ]
  const over: Vec3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.max(a[2], b[2]) + 0.5 + 0.15 * span]
  return [lean(a, b), over, lean(b, a)]
}

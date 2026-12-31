/** Somebody has been at the two edges of the cut with his teeth: where across the strip each bite is, how wide, and how deep in radians. So the gap is no seat and no doorway, and where it stands on the ground it has no ruler's edge. */
const BITES = [[[-0.215, 0.113, 0.1], [0.004, 0.107, 0.155], [0.217, 0.111, 0.12]], [[-0.166, 0.163, 0.16], [0.16, 0.166, 0.13]]] as const
export const bitten = (end: number, z: number): number =>
  BITES[end]!.reduce((most, [at, wide, deep]) => Math.max(most, deep * Math.sqrt(Math.max(0, 1 - ((z - at) / wide) ** 2))), 0)
/** As far as that goes in along the strip, it goes three quarters as far down the face of the cut. */
export const brink = (end: number, z: number): number => 0.996 - 0.75 * bitten(end, z)

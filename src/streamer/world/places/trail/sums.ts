/** The same angle between half a turn to the left and half a turn to the right. */
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
export const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)
/** 0 to 1 while x goes from 0 to 1, level at both ends. */
export const smooth = (x: number): number => {
  const u = clamp(x)
  return u * u * (3 - 2 * u)
}
/** A part of the way there, each tick. */
export const dampen = (x: number, to: number, part: number): number => x + (to - x) * part

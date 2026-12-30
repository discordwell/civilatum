export const TAU = 2 * Math.PI
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function ease(t: number) {
  const u = clamp(t)
  return u * u * (3 - 2 * u)
}
/** The height at x of a line through points [x, y]. Before and after its ends it goes on level. */
export function along(line: readonly (readonly [number, number])[], x: number) {
  // The first point that is not before x: the island is waited for while a hundred thousand of these are asked.
  let i = 1
  for (let end = line.length; i < end; ) {
    const mid = (i + end) >> 1
    if (x > line[mid][0]) i = mid + 1
    else end = mid
  }
  if (i >= line.length) return line[line.length - 1][1]
  const [a, lo] = line[i - 1], [b, hi] = line[i]
  return b === a ? hi : mix(lo, hi, clamp((x - a) / (b - a)))
}
/** The same angle, from -pi to pi. */
export const wrap = (a: number) => a - TAU * Math.round(a / TAU)

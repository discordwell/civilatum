export const TAU = 2 * Math.PI
export const clamp = (x: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export function ease(t: number) {
  const u = clamp(t)
  return u * u * (3 - 2 * u)
}
/** The height at x of a line through points [x, y]. Before and after its ends it goes on level. */
export function along(line: readonly (readonly [number, number])[], x: number) {
  for (let i = 1; i < line.length; i++) {
    const [b, hi] = line[i]
    if (x > b) continue
    const [a, lo] = line[i - 1]
    return b === a ? hi : mix(lo, hi, clamp((x - a) / (b - a)))
  }
  return line[line.length - 1][1]
}
/** The same angle, from -pi to pi. */
export const wrap = (a: number) => a - TAU * Math.round(a / TAU)

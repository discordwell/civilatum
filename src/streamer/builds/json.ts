// What is saved as JSON.
export const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** The same with every number cut to a whole number of `per`ths. */
export function shorter(v: unknown, per: number): unknown {
  if (typeof v === 'number') return Math.round(v * per) / per
  if (Array.isArray(v)) return v.map((x) => shorter(x, per))
  return isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shorter(x, per)])) : v
}

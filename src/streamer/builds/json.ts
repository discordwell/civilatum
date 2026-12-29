// What is saved as JSON.
export const isObj = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x)

/** The same with every number cut to a whole number of `per`ths. */
export function shorter(v: unknown, per: number): unknown {
  if (typeof v === 'number') return Math.round(v * per) / per
  if (Array.isArray(v)) return v.map((x) => shorter(x, per))
  return isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, shorter(x, per)])) : v
}

/**
 * Every field `fresh` has that `saved` lacks, at any depth of the records both hold, filled in from `fresh`: what has been added since begins as
 * new. Two of different kinds have nothing to do with each other.
 */
export function fillLacking(saved: unknown, fresh: unknown): void {
  if (!isObj(saved) || !isObj(fresh) || (saved.kind !== undefined && saved.kind !== fresh.kind)) return
  for (const [k, v] of Object.entries(fresh)) {
    if (saved[k] === undefined) saved[k] = structuredClone(v)
    else fillLacking(saved[k], v)
  }
}

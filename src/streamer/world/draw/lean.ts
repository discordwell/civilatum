// What is far away has no round edges and no nails: corners that lie closer together than one could tell there become one, and the triangles that are left do for it.

/** Which way a corner looks. */
export type Ways = (i: number, axis: number) => number
/** Of the grid's width: so far out of its own surface a corner may go where it is asked which way it looks; and how far two may look apart (the cosine) that become one. */
const OUT = 0.3, APART = -0.1
/** Where a corner goes that is not needed any more: to the first one that came near it. With `ways` only along its own surface, and never to one that looks the other way: else the two sides of a board, or the inside and the outside of a
 * milk can, had become one sheet with holes in it. */
function gathered(n: number, at: (i: number, axis: number) => number, grid: number, kind: (i: number) => number, ways?: Ways, holds?: Uint8Array): Uint32Array {
  const goes = new Uint32Array(n)
  for (let i = 0; i < n; i++) goes[i] = i
  const size = 1 << Math.ceil(Math.log2(Math.max(16, n * 2))), slots = new Int32Array(size), cells = new Int32Array(n * 4)
  // Twice, the second time half a step further: two that lay on either side of a line become one then.
  for (const step of [0, 0.5]) {
    slots.fill(-1)
    for (let i = 0; i < n; i++) {
      const to = goes[i]!
      if (holds?.[i]) continue
      // Whoever has gone to another goes where that one goes, who came before him.
      if (to !== i) {
        goes[i] = goes[to]!
        continue
      }
      const x = Math.floor(at(i, 0) / grid + step), y = Math.floor(at(i, 1) / grid + step), z = Math.floor(at(i, 2) / grid + step), k = kind(i)
      let slot = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(k, 1640531527)) & (size - 1)
      for (; slots[slot]! >= 0; slot = (slot + 1) & (size - 1)) {
        const c = slots[slot]! * 4
        if (cells[c] !== x || cells[c + 1] !== y || cells[c + 2] !== z || cells[c + 3] !== k) continue
        if (ways && !alike(ways, at, i, slots[slot]!, grid * OUT)) continue
        goes[i] = slots[slot]!
        break
      }
      if (goes[i] !== i) continue
      slots[slot] = i
      const c = i * 4
      cells[c] = x
      cells[c + 1] = y
      cells[c + 2] = z
      cells[c + 3] = k
    }
  }
  return goes
}
/** Whether one may stand for the other. */
function alike(ways: Ways, at: Ways, i: number, j: number, out: number): boolean {
  const x = at(i, 0) - at(j, 0), y = at(i, 1) - at(j, 1), z = at(i, 2) - at(j, 2), a = ways(i, 0), b = ways(i, 1), c = ways(i, 2), d = ways(j, 0), e = ways(j, 1), f = ways(j, 2)
  return a * d + b * e + c * f > APART && Math.abs(a * x + b * y + c * z) < out && Math.abs(d * x + e * y + f * z) < out
}
/** Of corners in triangles, three after the other, those on an edge that only one triangle has: there a tile of something large ends, and the next one goes on. Each tile is made leaner by itself, so whatever moved there left a hole between the two: black pieces stood in the old snow on weak machines
 * (two art directors, 2027-01-01). `of_`: only of triangles of which it says so. Corners count as one that lie in one place. */
export function borders(n: number, at: Ways, of_: (triangle: number) => boolean): Uint8Array {
  const out = new Uint8Array(n), places = new Map<string, number>(), place = new Int32Array(n), edges = new Map<number, number>()
  const edge = (i: number, j: number): number => Math.min(place[i]!, place[j]!) * n + Math.max(place[i]!, place[j]!)
  for (let t = 0; t < n; t += 3) {
    if (!of_(t / 3)) continue
    for (let i = t; i < t + 3; i++) { const k = `${Math.round(at(i, 0) * 500)},${Math.round(at(i, 1) * 500)},${Math.round(at(i, 2) * 500)}`, had = places.get(k); place[i] = had ?? places.size; if (had === undefined) places.set(k, places.size) }
    for (const [i, j] of [[t, t + 1], [t + 1, t + 2], [t + 2, t]] as const) { const e = edge(i, j); edges.set(e, (edges.get(e) ?? 0) + 1) }
  }
  const ends = new Set<number>()
  for (let t = 0; t < n; t += 3) if (of_(t / 3)) for (const [i, j] of [[t, t + 1], [t + 1, t + 2], [t + 2, t]] as const) if (edges.get(edge(i, j)) === 1) ends.add(place[i]!).add(place[j]!)
  for (let t = 0; t < n; t += 3) if (of_(t / 3)) for (let i = t; i < t + 3; i++) out[i] = +ends.has(place[i]!)
  return out
}
/** So many times the grid long, a thing that is thinner than the grid is still seen: a pole, a wire, a leg. */
const LONG = 6

/**
 * The triangles that are left of `ix` (three corners each) when corners closer together than `grid` become one. For each of them three numbers: at which of the old corners its own lie now.
 * `whose` says which triangle of `ix` it was. `kind`: whoever differs in it never becomes one. `ways`: see `gathered`. The first `thick` of them have a surface; the others are too thin for the grid and were left as they are.
 * `holds`: these stay where they are (`borders`).
 */
export function lean(n: number, at: (i: number, axis: number) => number, ix: ArrayLike<number>, grid: number, kind: (i: number) => number = () => 0, ways?: Ways, holds?: Uint8Array): { lies: Uint32Array; whose: Uint32Array; thick: number } {
  const goes = gathered(n, at, grid, kind, ways, holds), all = ix.length / 3
  const lies = new Uint32Array(ix.length), whose = new Uint32Array(all), thin: number[] = []
  let left = 0
  const put = (t: number, a: number, b: number, c: number): void => {
    lies[left * 3] = a
    lies[left * 3 + 1] = b
    lies[left * 3 + 2] = c
    whose[left++] = t
  }
  const apart = (i: number, j: number): number => (at(i, 0) - at(j, 0)) ** 2 + (at(i, 1) - at(j, 1)) ** 2 + (at(i, 2) - at(j, 2)) ** 2
  for (let t = 0; t < all; t++) {
    const a = goes[ix[t * 3]!]!, b = goes[ix[t * 3 + 1]!]!, c = goes[ix[t * 3 + 2]!]!
    if (a !== b && b !== c && a !== c) put(t, a, b, c)
    else if (Math.max(apart(a, b), apart(b, c)) > (LONG * grid) ** 2) thin.push(t)
  }
  const thick = left
  if (thin.length) {
    // The edge of a box was round, and now it is where two of its sides meet. But a pole has no sides left to meet: it stays as it was.
    const edges = new Set<number>()
    const edge = (a: number, b: number): number => Math.min(a, b) * n + Math.max(a, b)
    for (let i = 0; i < left * 3; i += 3) edges.add(edge(lies[i]!, lies[i + 1]!)).add(edge(lies[i + 1]!, lies[i + 2]!)).add(edge(lies[i + 2]!, lies[i]!))
    for (const t of thin) {
      const [i, j, k] = [ix[t * 3]!, ix[t * 3 + 1]!, ix[t * 3 + 2]!]
      if (!edges.has(goes[i] === goes[j] ? edge(goes[j]!, goes[k]!) : edge(goes[i]!, goes[j]!))) put(t, i, j, k)
    }
  }
  return { lies: lies.slice(0, left * 3), whose: whose.slice(0, left), thick }
}

/**
 * Of what is too thin (`lean`) only every so many-th: blades of hay, withies, straw, a bunch of stalks; and each that is left is so many times as broad, so that from far away it is as much as before. What hangs together is one, and of a
 * few (a pole, a rope, a wire) all stay. `at`: where corner `i` lies, and `put` says where it lies now. How many triangles of `whose` are left; those come first.
 */
export function sparse({ lies, whose, thick }: { lies: Uint32Array; whose: Uint32Array; thick: number }, every: number, at: (i: number, axis: number) => number, put: (triangle: number, corner: number, x: number, y: number, z: number) => void): number {
  const all = whose.length, touches = (s: number, t: number): boolean => {
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const a = lies[s * 3 + i]!, b = lies[t * 3 + j]!; if (at(a, 0) === at(b, 0) && at(a, 1) === at(b, 1) && at(a, 2) === at(b, 2)) return true }
    return false
  }
  const begins: number[] = []
  for (let t = thick; t < all; t++) if (t === thick || !(touches(t, t - 1) || (t - 2 >= begins.at(-1)! && touches(t, t - 2)))) begins.push(t)
  if (begins.length < FEW) {
    for (let t = thick; t < all; t++) for (let c = 0; c < 3; c++) { const i = lies[t * 3 + c]!; put(t, c, at(i, 0), at(i, 1), at(i, 2)) }
    return all
  }
  let left = thick
  for (let b = 0; b < begins.length; b += every) {
    const from = begins[b]!, to = begins[b + 1] ?? all, o = lies[from * 3]!, [ox, oy, oz] = [at(o, 0), at(o, 1), at(o, 2)]
    // Its line: from its first corner to the one that is farthest from that.
    let [far, ux, uy, uz] = [0, 0, 0, 0]
    for (let k = from * 3; k < to * 3; k++) {
      const i = lies[k]!, x = at(i, 0) - ox, y = at(i, 1) - oy, z = at(i, 2) - oz, d = x * x + y * y + z * z
      if (d > far) [far, ux, uy, uz] = [d, x, y, z]
    }
    const l = Math.sqrt(far) || 1
    ux /= l; uy /= l; uz /= l
    for (let t = from; t < to; t++, left++) {
      whose[left] = whose[t]!
      for (let c = 0; c < 3; c++) {
        const i = lies[t * 3 + c]!, x = at(i, 0) - ox, y = at(i, 1) - oy, z = at(i, 2) - oz, on = x * ux + y * uy + z * uz, k = every - 1
        lies[left * 3 + c] = i
        put(left, c, ox + x + (x - ux * on) * k, oy + y + (y - uy * on) * k, oz + z + (z - uz * on) * k)
      }
    }
  }
  return left
}
/** Fewer thin things than these stay as they are. */
const FEW = 24

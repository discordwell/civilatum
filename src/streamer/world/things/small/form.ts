import { add, atIn, clamp, cross, dirIn, dot, FLOATS, len, mix3, mul, Sink, sub, unit, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { INK, measure, onBoard, write, type Hand } from '../../signs/hand'
import { fill, inset, type P2 } from '../../places/plate/shape'
import { STUFF } from '../../types'

// Small things are looked at from near by. So they are not put together from boxes and pipes but shaped like one piece: first the form, points with triangles between them, which can be
// bent, dented and joined; then the paint, which knows for each point which way it looks and how deep it lies. The normals are worked out at the very end, from what the form has become.

export type { P2 }
/** Points, and three of them for each triangle, to the left round as one looks at it from outside. */
export interface Form { at: V3[]; tris: number[] }

export const TAU = Math.PI * 2
/** How finely: a round of `n` near by is one of a third from far away. */
export const about = (far: boolean, n: number, least = 5): number => (far ? Math.max(least, Math.round(n * 0.34)) : n)

/** A net of points: `f(u, v)` from 0 to 1 each. `round` closes it along u, `tube` along v. Seen from outside, v goes to the left of u. */
export function net(nu: number, nv: number, f: (u: number, v: number) => V3, { round = false, tube = false } = {}): Form {
  const at: V3[] = [], tris: number[] = []
  const [cu, cv] = [round ? nu : nu + 1, tube ? nv : nv + 1]
  for (let j = 0; j < cv; j++) for (let i = 0; i < cu; i++) at.push(f(i / nu, j / nv))
  const p = (i: number, j: number) => (j % cv) * cu + (i % cu)
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) tris.push(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i, j + 1))
  return { at, tris }
}

/** Turned on a lathe about y: `rows` are [height, radius], from the foot up the outside, over the rim and down inside again. A radius of 0 closes it. */
export function turnedOn(rows: readonly (readonly [y: number, r: number])[], n: number): Form {
  return net(n, rows.length - 1, (u, v) => {
    const [y, r] = rows[Math.round(v * (rows.length - 1))]!
    return [Math.sin(u * TAU) * r, y, Math.cos(u * TAU) * r]
  }, { round: true })
}

export interface Drawn {
  /** The end joins the beginning. */
  loop?: boolean
  /** Which way the section's second axis goes at first. */
  up?: V3
  /** The section's size, and how far it has turned about the line, at u from 0 to 1. */
  size?: (u: number) => number | readonly [number, number]
  twist?: (u: number) => number
  /** Its ends stay open. */
  open?: boolean
}
/** A section drawn along a line, as wire is, or toothpaste. The section runs to the left round. */
export function drawnAlong(line: readonly V3[], section: readonly P2[], { loop = false, up = [0, 1, 0], size = () => 1, twist = () => 0, open = false }: Drawn = {}): Form {
  const n = line.length, m = section.length, at: V3[] = [], tris: number[] = []
  const way = line.map((_, i) => unit(sub(line[loop ? (i + 1) % n : Math.min(i + 1, n - 1)]!, line[loop ? (i + n - 1) % n : Math.max(i - 1, 0)]!)))
  let y = up
  for (let i = 0; i < n; i++) {
    const t = way[i]!
    y = add(y, t, -dot(y, t))
    if (len(y) < 1e-4) y = Math.abs(t[1]) < 0.9 ? add([0, 1, 0], t, -t[1]) : add([1, 0, 0], t, -t[0])
    y = unit(y)
    const x = cross(y, t), u = i / (loop ? n : n - 1), k = size(u), [kx, ky] = typeof k === 'number' ? [k, k] : k, a = twist(u), [c, s] = [Math.cos(a), Math.sin(a)]
    for (const [px, py] of section) {
      const [qx, qy] = [px * kx, py * ky]
      at.push(add(add(line[i]!, x, qx * c - qy * s), y, qx * s + qy * c))
    }
  }
  const p = (i: number, j: number) => (i % n) * m + (j % m)
  for (let i = 0; i < (loop ? n : n - 1); i++) for (let j = 0; j < m; j++) tris.push(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i, j), p(i + 1, j + 1), p(i + 1, j))
  if (!loop && !open) for (const end of [0, n - 1]) {
    const mid = at.push(line[end]!) - 1
    for (let j = 0; j < m; j++) tris.push(mid, ...(end ? [p(end, j), p(end, j + 1)] : [p(end, j + 1), p(end, j)]))
  }
  return { at, tris }
}

/** Sections. */
export const ring = (r: number, n: number, flat = 1): P2[] => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * r * flat] as const)
/** A rectangle with round corners, `w` and `h` half its sides, `n` steps to a corner, 0 for none. */
export const rounded = (w: number, h: number, r: number, n = 3): P2[] => [0, 1, 2, 3].flatMap((k) => Array.from({ length: n + 1 }, (_, i) => {
  const a = (k + (n ? i / n : 0.5)) * TAU / 4, [sx, sy] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][k]!
  return [sx! * (w - r) + Math.cos(a) * r, sy! * (h - r) + Math.sin(a) * r] as const
}))

export interface Lamina { thick: number; /** The radius its edges are rounded with, in front and behind. */ soft?: number; steps?: number; holes?: readonly (readonly P2[])[]; /** Its faces have points this near to each other: only then can they be bent or bossed. */ fine?: number }
/** Cut out of a sheet, as it lies on a table: the outline is x and -z, seen from above; its middle is at y = 0. */
export function lamina(outline: readonly P2[], { thick, soft = 0, steps = 2, holes = [], fine = 0 }: Lamina): Form {
  const at: V3[] = [], tris: number[] = [], h = thick / 2, e = Math.min(soft, h * 0.999)
  const area = (p: readonly P2[]) => p.reduce((a, [x, y], i) => a + x * p[(i + 1) % p.length]![1] - y * p[(i + 1) % p.length]![0], 0)
  const left = (p: readonly P2[]) => (area(p) > 0 ? [...p] : [...p].reverse())
  const loops = [left(outline), ...holes.map(left)]
  // From the front's flat over the edge to the back's: how far in, how high.
  const rows = e ? [...Array.from({ length: steps + 1 }, (_, i) => [e * (1 - Math.sin(i / steps * TAU / 4)), h - e + e * Math.cos(i / steps * TAU / 4)] as const),
    ...Array.from({ length: steps + 1 }, (_, i) => [e * (1 - Math.cos(i / steps * TAU / 4)), e - h - e * Math.sin(i / steps * TAU / 4)] as const)] : [[0, h], [0, -h]] as const
  const inner: P2[][] = []
  loops.forEach((loop, k) => {
    const n = loop.length, from = at.length
    for (const [d, y] of rows) for (const [x, z] of d ? inset(loop, k ? -d : d) : loop) at.push([x, y, -z])
    inner.push(e ? inset(loop, k ? -e : e) : loop)
    for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [from + j * n + i, from + j * n + (i + 1) % n, from + (j + 1) * n + (i + 1) % n, from + (j + 1) * n + i]
      tris.push(...(k ? [a, b, c, a, c, d] : [a, c, b, a, d, c]))
    }
  })
  const flat = fill(inner[0]!, inner.slice(1))
  for (const side of [1, -1]) for (let i = 0; i < flat.length; i += 3) for (const j of side > 0 ? [0, 1, 2] : [0, 2, 1]) tris.push(at.push([flat[i + j]![0], h * side, -flat[i + j]![1]]) - 1)
  const form = { at, tris }
  return fine ? finer(welded(form), fine) : form
}

export interface Pit { at: P2; r: number; deep: number; n?: number; rows?: number }
/** A face at height `y`, seen from above as `lamina` is, with round hollows in it: the face, and the hollows by themselves, for they have another colour. */
export function pitted(outline: readonly P2[], y: number, pits: readonly Pit[]): readonly [face: Form, hollows: Form] {
  const rims = pits.map(({ at: [x, z], r, n = 10 }) => Array.from({ length: n }, (_, i): P2 => [x + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r]))
  const flat = fill(outline, rims).map(([x, z]): V3 => [x, y, -z])
  return [{ at: flat, tris: flat.map((_, i) => i) }, joined(...pits.map(({ at: [x, z], r, deep, n = 10, rows = 3 }) => net(n, rows, (u, v) => {
    const k = Math.cos(v * TAU / 4) * r
    return [x + Math.cos(u * TAU) * k, y - Math.sin(v * TAU / 4) * deep, -z - Math.sin(u * TAU) * k]
  }, { round: true })))]
}

/** A tenth of a millimetre of his world is one place. */
const key = (p: V3): number => ((Math.round(p[0] * 1e4) + 65536) * 131072 + Math.round(p[1] * 1e4) + 65536) * 131072 + Math.round(p[2] * 1e4) + 65536
/** What lies in one place becomes one point. */
export function welded({ at, tris }: Form): Form {
  const known = new Map<number, number>(), out: V3[] = [], to = new Int32Array(at.length), left: number[] = []
  for (let i = 0; i < at.length; i++) {
    const k = key(at[i]!)
    let v = known.get(k)
    if (v === undefined) known.set(k, (v = out.push(at[i]!) - 1))
    to[i] = v
  }
  for (let i = 0; i < tris.length; i += 3) {
    const a = to[tris[i]!]!, b = to[tris[i + 1]!]!, c = to[tris[i + 2]!]!
    if (a !== b && b !== c && a !== c) left.push(a, b, c)
  }
  return { at: out, tris: left }
}
/** Every side longer than `most` is halved, again and again. Weld it first, or it tears. */
export function finer(form: Form, most: number): Form {
  let { tris } = form
  const at = [...form.at]
  for (let round = 0; round < 6; round++) {
    const mids = new Map<string, number>(), next: number[] = []
    const mid = (a: number, b: number): number => {
      if (len(sub(at[a]!, at[b]!)) <= most) return -1
      const k = a < b ? `${a},${b}` : `${b},${a}`
      if (!mids.has(k)) mids.set(k, at.push(mix3(at[a]!, at[b]!, 0.5)) - 1)
      return mids.get(k)!
    }
    for (let i = 0; i < tris.length; i += 3) {
      let v = [tris[i]!, tris[i + 1]!, tris[i + 2]!], m = [mid(v[0]!, v[1]!), mid(v[1]!, v[2]!), mid(v[2]!, v[0]!)]
      const cuts = m.filter((k) => k >= 0).length
      if (!cuts) next.push(...v)
      else if (cuts === 3) next.push(v[0]!, m[0]!, m[2]!, m[0]!, v[1]!, m[1]!, m[2]!, m[1]!, v[2]!, m[0]!, m[1]!, m[2]!)
      else {
        // Turned so that the first side is cut and the last is not.
        while (!(m[0]! >= 0 && m[2]! < 0)) [v, m] = [[v[1]!, v[2]!, v[0]!], [m[1]!, m[2]!, m[0]!]]
        if (cuts === 1) next.push(v[0]!, m[0]!, v[2]!, m[0]!, v[1]!, v[2]!)
        else next.push(v[0]!, m[0]!, v[2]!, m[0]!, m[1]!, v[2]!, m[0]!, v[1]!, m[1]!)
      }
    }
    if (!mids.size) break
    tris = next
  }
  return { at, tris }
}
export const joined = (...forms: readonly Form[]): Form => {
  const at: V3[] = [], tris: number[] = []
  for (const f of forms) {
    const n = at.length
    for (const p of f.at) at.push(p)
    for (const i of f.tris) tris.push(i + n)
  }
  return { at, tris }
}
/** A box with round corners along a line of [x, size], open at its last end, with walls: a cap, a plug. */
export function hollow(rows: readonly (readonly [x: number, size: number])[], w: number, h: number, r: number, wall: number, n: number): Form {
  const last = rows.length - 1, m = 4 * (n + 1), [end] = rows[last]!
  const all = [[rows[0]![0], 0, 0], ...rows.map(([x, k]) => [x, k, 0]), [end + wall * 0.25, 1, -wall * 0.35], [end, 1, -wall], [rows[0]![0] + wall, 1, -wall], [rows[0]![0] + wall, 0, 0]] as const
  return net(m, all.length - 1, (u, v) => {
    const [x, k, inward] = all[Math.round(v * (all.length - 1))]!, [y, z] = k ? rounded(w * k + inward, h * k + inward, Math.max(0.002, r + inward), n)[Math.round(u * m) % m]! : [0, 0]
    return [x, z, -y]
  }, { round: true })
}
/** Every point somewhere else: a bend, a dent, a wobble of the hand. The light follows by itself. */
export const moved = (f: Form, to: (p: V3) => V3): Form => ({ at: f.at.map(to), tris: f.tris })
export const placed = (f: Form, g: Frame, k = 1): Form => moved(f, (p) => atIn(g, mul(p, k)))
/** Its outside in: for what is seen from within, and for whatever came out dark. */
export const turnedOut = ({ at, tris }: Form): Form => ({ at, tris: tris.map((_, i) => tris[i % 3 ? i + (i % 3 === 1 ? 1 : -1) : i]!) })

const hash = (x: number, y: number, z: number): number => {
  let h = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(z | 0, 0x5f356495)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296
}
/** Some number from 0 to 1, always the same for the same two. */
export const any = (i: number, k = 0): number => hash(i, k, 7)
/** Soft blots from 0 to 1, about `size` metres large. */
export function blot(p: V3, size: number, seed = 0): number {
  const x = p[0] / size + seed * 17.3, y = p[1] / size + seed * 5.1, z = p[2] / size - seed * 9.7, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z)
  let u = x - i, v = y - j, w = z - k
  u *= u * (3 - 2 * u)
  v *= v * (3 - 2 * v)
  w *= w * (3 - 2 * w)
  const along = (b: number, c: number) => hash(i, j + b, k + c) * (1 - u) + hash(i + 1, j + b, k + c) * u
  return (along(0, 0) * (1 - v) + along(1, 0) * v) * (1 - w) + (along(0, 1) * (1 - v) + along(1, 1) * v) * w
}

/** From far away nothing is worn: a coarse form is nothing but edges, and `worn` would rub all of it pale. small() says when. */
let coarse = false
export function fromFar(draw: () => void): void {
  coarse = true
  try {
    draw()
  } finally {
    coarse = false
  }
}
/** `deep` is above 0 in a hollow or a fold (0.3 is a sharp one) and below 0 on an edge that sticks out. */
export type Paint = RGB | ((p: V3, n: V3, deep: number) => RGB)
export const tone = (c: RGB, k: number): RGB => [clamp(c[0] * k), clamp(c[1] * k), clamp(c[2] * k)]
export interface Wear { /** What shows where it is rubbed off, and how much of that there is. */ under?: RGB; rubbed?: number; /** What has collected in its folds. */ dirt?: RGB; dirty?: number; /** Dust on what looks up. */ dust?: number; blots?: number; size?: number; seed?: number }
/** A colour that has been used for years: blotchy, dark in the folds, rubbed on the edges, a little dust on top. */
export function worn(c: RGB, { under = tone(c, 1.35), rubbed = 1, dirt = [0.2, 0.15, 0.13], dirty = 1, dust = 0.12, blots = 0.14, size = 0.22, seed = 0 }: Wear = {}): (p: V3, n: V3, deep: number) => RGB {
  return (p, n, deep) => {
    const b = blot(p, size, seed), fine = blot(p, size / 4, seed + 3)
    let q = tone(c, 1 + blots * (b - 0.5) * 2 + blots * 0.5 * (fine - 0.5))
    q = mix3(q, under, clamp((-deep * 4 - 0.25 + (fine - 0.5) * 0.7) * rubbed))
    q = mix3(q, dirt, clamp((deep * 4 + (b - 0.55) * 0.3) * 0.8 * dirty, 0, 0.85))
    return mix3(q, [0.8, 0.74, 0.62], dust * clamp(n[1]) * (0.4 + b))
  }
}

/** Light runs round where two faces meet at less than `soft` degrees, and breaks where they meet at more. */
export interface Skin { stuff?: number; soft?: number }
/** The form becomes corners: its normals from its faces, its colours from the paint. */
export function paint(s: Sink, form: Form, c: Paint, { stuff = 0, soft = 40 }: Skin = {}): void {
  const { at, tris } = welded(form), n = tris.length / 3, m = at.length
  // Each face's normal, as long as twice the face is large; and which faces meet in a point, in a row for each.
  const face = new Float64Array(n * 3), big = new Float64Array(n), first = new Int32Array(m + 1), own = new Float64Array(m * 3)
  for (let i = 0; i < n; i++) {
    const a = at[tris[i * 3]!]!, b = at[tris[i * 3 + 1]!]!, d = at[tris[i * 3 + 2]!]!
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2]
    face[i * 3] = uy * vz - uz * vy
    face[i * 3 + 1] = uz * vx - ux * vz
    face[i * 3 + 2] = ux * vy - uy * vx
    big[i] = Math.hypot(face[i * 3]!, face[i * 3 + 1]!, face[i * 3 + 2]!)
    for (let k = 0; k < 3; k++) {
      const v = tris[i * 3 + k]!
      first[v + 1]!++
      for (let q = 0; q < 3; q++) own[v * 3 + q]! += face[i * 3 + q]!
    }
  }
  for (let v = 0; v < m; v++) first[v + 1]! += first[v]!
  const near = new Int32Array(n * 3), next = first.slice()
  for (let i = 0; i < n * 3; i++) near[next[tris[i]!]!++] = (i / 3) | 0
  // How deep a point lies: where its neighbours are, seen along its own normal.
  const deep = new Float64Array(m), many = new Int32Array(m)
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) for (let j = 1; j < 3; j++) {
    const v = tris[i * 3 + k]!, p = at[v]!, q = at[tris[i * 3 + (k + j) % 3]!]!, dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2]
    const l = Math.hypot(dx, dy, dz) * Math.hypot(own[v * 3]!, own[v * 3 + 1]!, own[v * 3 + 2]!)
    many[v]!++
    if (l > 1e-14) deep[v]! += (dx * own[v * 3]! + dy * own[v * 3 + 1]! + dz * own[v * 3 + 2]!) / l
  }
  const most = Math.cos(soft / 360 * TAU)
  s.room(n * 3)
  for (let i = 0; i < n; i++) {
    const l = big[i]!
    if (l <= 1e-12) continue
    const fx = face[i * 3]!, fy = face[i * 3 + 1]!, fz = face[i * 3 + 2]!
    for (let k = 0; k < 3; k++) {
      const v = tris[i * 3 + k]!, p = at[v]!
      let x = 0, y = 0, z = 0
      for (let e = first[v]!; e < first[v + 1]!; e++) {
        const j = near[e]! * 3, gx = face[j]!, gy = face[j + 1]!, gz = face[j + 2]!
        if (gx * fx + gy * fy + gz * fz < most * l * big[near[e]!]!) continue
        x += gx
        y += gy
        z += gz
      }
      const r = Math.hypot(x, y, z), normal: V3 = r > 1e-12 ? [x / r, y / r, z / r] : [fx / l, fy / l, fz / l]
      s.corner(p[0], p[1], p[2], normal[0], normal[1], normal[2], typeof c === 'function' ? c(p, normal, coarse ? 0 : deep[v]! / Math.max(1, many[v]!)) : c, stuff)
    }
  }
}

/** Where a point of the page comes to lie on a thing: [x to the right as one reads, y up]. */
export type Page = (x: number, y: number) => Frame
/** The page wound round something turned on a lathe: its middle at `yaw`, 0 looks along +z. */
export const roundIt = (r: (y: number) => number, foot: number, yaw = 0): Page => (x, y) => {
  const k = r(foot + y), a = yaw + x / k, slope = (r(foot + y + 0.005) - r(foot + y - 0.005)) / 0.01, l = Math.hypot(1, slope)
  const out: V3 = [Math.sin(a) / l, -slope / l, Math.cos(a) / l], across: V3 = [Math.cos(a), 0, -Math.sin(a)]
  return { o: [Math.sin(a) * k, foot + y, Math.cos(a) * k], x: across, y: cross(out, across), z: out }
}
export interface Print extends Hand { /** Metres above the surface. */ lift?: number; /** Cut into pieces no longer than this, so that it can fade or follow a tight bend. */ fine?: number; /** Its colour from point to point. What has worn off fades here to the colour below it: with pieces cut out of a letter it is splinters, or another letter. */ shade?: Paint }
/** Writing on anything, in the hand that has written everything on the island. */
export function printed(s: Sink, page: Page, text: string, { lift = 0.004, fine = 0, shade, ...hand }: Print): void {
  const part = new Sink(), flat: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
  // A colour that is given from point to point may be a light one, and what takes no light shines in the shade.
  // It is written on a page of its own and comes from there onto the thing: so the thing has to be told that it is a board.
  const { w, h } = measure(text, hand), on_ = onBoard(s, page(0, 0), { w, h }, true, hand.colour ?? INK, true)
  write(part, flat, text, { middle: true, ...(shade ? { stuff: STUFF.matt } : on_ && !on_.dark ? { stuff: STUFF.chalked } : {}), ...hand, ...(on_ && { colour: on_.colour }) })
  const c: RGB = [part.data[6]!, part.data[7]!, part.data[8]!], stuff = part.data[9]!, at: V3[] = []
  for (let i = 0; i < part.n; i += FLOATS) at.push([part.data[i]!, part.data[i + 1]!, 0])
  const flatly: Form = { at, tris: at.map((_, i) => i) }, { at: points, tris } = fine ? finer(welded(flatly), fine) : flatly
  const on = points.map(([x, y]) => page(x, y))
  s.room(tris.length)
  for (let i = 0; i < tris.length; i += 3) {
    const three = [on[tris[i]!]!, on[tris[i + 1]!]!, on[tris[i + 2]!]!]
    for (const f of three) s.corner(...add(f.o, f.z, lift), ...f.z, typeof shade === 'function' ? shade(f.o, f.z, 0) : shade ?? c, stuff)
  }
}
/** What one sees of small writing from far away: for each letter a short dark stroke, two triangles. */
export function scribbled(s: Sink, page: Page, text: string, { high, colour, lift = 0.006, stuff = STUFF.flat }: { high: number; colour: RGB; lift?: number; stuff?: number }): void {
  text.split('\n').forEach((line, row, all) => {
    const step = high * 0.72
    for (let i = 0; i < line.length; i++) {
      if (line[i] === ' ') continue
      const x = (i - (line.length - 1) / 2) * step, y = ((all.length - 1) / 2 - row) * high * 1.62, tall = high * (/[A-Zbdfhklt0-9]/.test(line[i]!) ? 0.5 : 0.36), w = step * 0.3
      const f = page(x, y), at = (a: number, b: number): V3 => add(add(add(f.o, f.x, a), f.y, b), f.z, lift)
      s.quad(at(-w, -high * 0.36), at(w, -high * 0.36), at(w, tall), at(-w, tall), f.z, colour, stuff)
    }
  })
}
/** A plane as a page. */
export const onPlane = (f: Frame): Page => (x, y) => ({ ...f, o: atIn(f, [x, y, 0]) })
export { dirIn }

/** A line through the points, round in every one of them. */
export function smoothLine(points: readonly V3[], n: number, loop = false): V3[] {
  const m = points.length, at = (i: number): V3 => points[loop ? (i + m) % m : clamp(i, 0, m - 1)]!, spans = loop ? m : m - 1
  return Array.from({ length: loop ? n : n + 1 }, (_, k) => {
    const t = (k / n) * spans, i = Math.min(Math.floor(t), spans - 1), u = t - i, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    return [0, 1, 2].map((q) => 0.5 * (2 * b[q]! + (c[q]! - a[q]!) * u + (2 * a[q]! - 5 * b[q]! + 4 * c[q]! - d[q]!) * u * u + (3 * b[q]! - a[q]! - 3 * c[q]! + d[q]!) * u * u * u)) as unknown as V3
  })
}

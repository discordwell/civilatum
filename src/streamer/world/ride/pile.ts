import type { Ground } from '../types'

// Things that lie on each other and fly apart. They come in as numbers, in flat arrays, all of one tick, and leave the
// same way: nothing in here is remembered. A thing is a ball, a box, or a post: round when it rolls, a box to its neighbours.

export const BALL = 0, BOX = 1, POST = 2
/** Room for so many things; whoever puts in more gets back numbers that are none. */
export const MOST = 200
const CONTACTS = 1400
/** Per thing: where, its axes (x, y, z after each other), how it moves and turns, half its sides, and 1 / mass and 1 / how hard it is to turn. */
export const P = new Float64Array(MOST * 3), R = new Float64Array(MOST * 9), V = new Float64Array(MOST * 3), W = new Float64Array(MOST * 3), H = new Float64Array(MOST * 3)
export const light = new Float64Array(MOST), spins = new Float64Array(MOST), shape = new Uint8Array(MOST), gives = new Float64Array(MOST), reach = new Float64Array(MOST)
/** The hardest knock of this tick, m/s. */
export const knock = new Float64Array(MOST)
/** 1: something of these moves that is not one of them: a car, the cheese, a duck. */
export const drives = new Uint8Array(MOST)

const A = new Int16Array(CONTACTS), B = new Int16Array(CONTACTS)
const N = new Float64Array(CONTACTS * 3), T = new Float64Array(CONTACTS * 3), U = new Float64Array(CONTACTS * 3)
const RA = new Float64Array(CONTACTS * 3), RB = new Float64Array(CONTACTS * 3)
const mn = new Float64Array(CONTACTS), mt = new Float64Array(CONTACTS), mu = new Float64Array(CONTACTS)
const deep = new Float64Array(CONTACTS), back = new Float64Array(CONTACTS), rub = new Float64Array(CONTACTS)
const jn = new Float64Array(CONTACTS), jt = new Float64Array(CONTACTS), ju = new Float64Array(CONTACTS)
const high = new Float64Array(CONTACTS)
let count = 0
export const contacts = () => count
export const clear = () => { count = 0 }

const cross2 = (rx: number, ry: number, rz: number, x: number, y: number, z: number) => {
  const a = ry * z - rz * y, b = rz * x - rx * z, c = rx * y - ry * x
  return a * a + b * b + c * c
}
const weight = (a: number, b: number, k: number, x: number, y: number, z: number) => {
  let m = light[a] + spins[a] * cross2(RA[k], RA[k + 1], RA[k + 2], x, y, z)
  if (b >= 0) m += light[b] + spins[b] * cross2(RB[k], RB[k + 1], RB[k + 2], x, y, z)
  return m > 0 ? 1 / m : 0
}
const slip = (c: number, d: Float64Array) => {
  const k = c * 3, a = A[c] * 3, b = B[c] * 3
  const x = d[k], y = d[k + 1], z = d[k + 2]
  let v = (V[a] + W[a + 1] * RA[k + 2] - W[a + 2] * RA[k + 1]) * x + (V[a + 1] + W[a + 2] * RA[k] - W[a] * RA[k + 2]) * y + (V[a + 2] + W[a] * RA[k + 1] - W[a + 1] * RA[k]) * z
  if (b >= 0)
    v -= (V[b] + W[b + 1] * RB[k + 2] - W[b + 2] * RB[k + 1]) * x + (V[b + 1] + W[b + 2] * RB[k] - W[b] * RB[k + 2]) * y + (V[b + 2] + W[b] * RB[k + 1] - W[b + 1] * RB[k]) * z
  return v
}
const pushes = (c: number, d: Float64Array, j: number, heavyB = 1) => {
  const k = c * 3, ai = A[c], bi = B[c], a = ai * 3, b = bi * 3
  const x = d[k] * j, y = d[k + 1] * j, z = d[k + 2] * j
  let m = light[ai], i = spins[ai]
  V[a] += x * m
  V[a + 1] += y * m
  V[a + 2] += z * m
  if (i) {
    W[a] += (RA[k + 1] * z - RA[k + 2] * y) * i
    W[a + 1] += (RA[k + 2] * x - RA[k] * z) * i
    W[a + 2] += (RA[k] * y - RA[k + 1] * x) * i
  }
  if (bi < 0) return
  m = light[bi] * heavyB
  i = spins[bi] * heavyB
  V[b] -= x * m
  V[b + 1] -= y * m
  V[b + 2] -= z * m
  if (i) {
    W[b] -= (RB[k + 1] * z - RB[k + 2] * y) * i
    W[b + 1] -= (RB[k + 2] * x - RB[k] * z) * i
    W[b + 2] -= (RB[k] * y - RB[k + 1] * x) * i
  }
}

/** `a` is pushed out along n, away from `b` (-1: something that does not give), at the point (x, y, z). */
export function touch(a: number, b: number, x: number, y: number, z: number, nx: number, ny: number, nz: number, d: number, rubs = 0.6, bounce = -1) {
  if (count >= CONTACTS) return
  const c = count++, k = c * 3, i = a * 3, j = b * 3
  A[c] = a
  B[c] = b
  N[k] = nx
  N[k + 1] = ny
  N[k + 2] = nz
  RA[k] = x - P[i]
  RA[k + 1] = y - P[i + 1]
  RA[k + 2] = z - P[i + 2]
  if (b >= 0) {
    RB[k] = x - P[j]
    RB[k + 1] = y - P[j + 1]
    RB[k + 2] = z - P[j + 2]
  }
  // Two ways to slip, square to n.
  const flat = Math.abs(nx) > 0.7
  const l = 1 / Math.sqrt(flat ? nx * nx + ny * ny : ny * ny + nz * nz)
  const tx = flat ? -ny * l : 0, ty = flat ? nx * l : nz * l, tz = flat ? 0 : -ny * l
  T[k] = tx
  T[k + 1] = ty
  T[k + 2] = tz
  const ux = ny * tz - nz * ty, uy = nz * tx - nx * tz, uz = nx * ty - ny * tx
  U[k] = ux
  U[k + 1] = uy
  U[k + 2] = uz
  mn[c] = weight(a, b, k, nx, ny, nz)
  mt[c] = weight(a, b, k, tx, ty, tz)
  mu[c] = weight(a, b, k, ux, uy, uz)
  deep[c] = d
  // A car's nose is smooth.
  rub[c] = b >= 0 && drives[b] ? 0.15 : rubs
  jn[c] = jt[c] = ju[c] = 0
  const v = -slip(c, N)
  back[c] = v > 1.4 ? v * (bounce >= 0 ? bounce : b >= 0 ? Math.max(gives[a], gives[b]) : gives[a]) : 0
  if (v > knock[a]) knock[a] = v
  if (b >= 0 && v > knock[b]) knock[b] = v
}

/** Against the ground under it: a plane through (x, y, z). */
export function lands(a: number, g: Ground, x: number, z: number) {
  const [nx, ny, nz] = g.n
  const i = a * 3, r = a * 9
  const above = (px: number, py: number, pz: number) => (px - x) * nx + (py - g.y) * ny + (pz - z) * nz
  const mid = above(P[i], P[i + 1], P[i + 2])
  if (mid > reach[a]) return
  const ice = g.floor === 'ice' ? 0.05 : 0.7
  if (shape[a] === BALL) {
    const d = H[i] - mid
    if (d > 0) touch(a, -1, P[i] - nx * H[i], P[i + 1] - ny * H[i], P[i + 2] - nz * H[i], nx, ny, nz, d, ice)
    return
  }
  const at = (u: number, v: number, w: number) => {
    const px = P[i] + R[r] * u + R[r + 3] * v + R[r + 6] * w, py = P[i + 1] + R[r + 1] * u + R[r + 4] * v + R[r + 7] * w, pz = P[i + 2] + R[r + 2] * u + R[r + 5] * v + R[r + 8] * w
    const d = -above(px, py, pz)
    if (d > -0.01) touch(a, -1, px, py, pz, nx, ny, nz, d, ice)
  }
  const hx = H[i], hy = H[i + 1], hz = H[i + 2]
  if (shape[a] === BOX) {
    for (let c = 0; c < 8; c++) at(c & 1 ? hx : -hx, c & 2 ? hy : -hy, c & 4 ? hz : -hz)
    return
  }
  // A round post: where each rim comes lowest; standing, on four points of it.
  const down = R[r + 3] * nx + R[r + 4] * ny + R[r + 5] * nz
  const u = R[r] * nx + R[r + 1] * ny + R[r + 2] * nz, w = R[r + 6] * nx + R[r + 7] * ny + R[r + 8] * nz
  const l = Math.sqrt(u * u + w * w)
  for (const v of [-hy, hy]) {
    if (l < 0.35 && v * down < 0) for (const [p, q] of FOUR) at(p * hx, v, q * hx)
    else if (l >= 0.35) at((-u / l) * hx, v, (-w / l) * hx)
  }
}
const FOUR = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const

/** Two of them: true when they touch. With `look` nothing is written down. */
export function meet(a: number, b: number, look = false, skin = 0): boolean {
  const i = a * 3, j = b * 3
  const dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], dz = P[i + 2] - P[j + 2]
  const far = reach[a] + reach[b] + skin
  if (dx * dx + dy * dy + dz * dz > far * far) return false
  if (shape[a] === BALL && shape[b] === BALL) {
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6
    const d = H[i] + H[j] - l
    if (d < -skin) return false
    if (!look) touch(a, b, P[j] + (dx / l) * H[j], P[j + 1] + (dy / l) * H[j], P[j + 2] + (dz / l) * H[j], dx / l, dy / l, dz / l, d)
    return true
  }
  if (shape[a] === BALL) return ballOnBox(a, b, 1, look, skin)
  if (shape[b] === BALL) return ballOnBox(b, a, -1, look, skin)
  return boxes(a, b, dx, dy, dz, look, skin)
}

function ballOnBox(a: number, b: number, sign: number, look: boolean, skin: number): boolean {
  const i = a * 3, j = b * 3, r = b * 9
  const dx = P[i] - P[j], dy = P[i + 1] - P[j + 1], dz = P[i + 2] - P[j + 2]
  let inside = true, best = Infinity, face = 0
  for (let k = 0; k < 3; k++) {
    const p = R[r + k * 3] * dx + R[r + k * 3 + 1] * dy + R[r + k * 3 + 2] * dz, h = H[j + k]
    L[k] = p
    Q[k] = p > h ? h : p < -h ? -h : p
    if (Q[k] !== p) inside = false
    if (h - Math.abs(p) < best) {
      best = h - Math.abs(p)
      face = k
    }
  }
  let d: number
  if (inside) {
    for (let k = 0; k < 3; k++) O[k] = k === face ? Math.sign(L[k]) || 1 : 0
    d = H[i] + best
  } else {
    const l = Math.sqrt((L[0] - Q[0]) ** 2 + (L[1] - Q[1]) ** 2 + (L[2] - Q[2]) ** 2)
    for (let k = 0; k < 3; k++) O[k] = (L[k] - Q[k]) / l
    d = H[i] - l
  }
  if (d < -skin) return false
  if (look) return true
  const out = (k: number, v: Float64Array) => R[r + k] * v[0] + R[r + 3 + k] * v[1] + R[r + 6 + k] * v[2]
  const nx = out(0, O) * sign, ny = out(1, O) * sign, nz = out(2, O) * sign
  if (sign > 0) touch(a, b, P[j] + out(0, Q), P[j + 1] + out(1, Q), P[j + 2] + out(2, Q), nx, ny, nz, d)
  else touch(b, a, P[j] + out(0, Q), P[j + 1] + out(1, Q), P[j + 2] + out(2, Q), nx, ny, nz, d)
  return true
}
const L = new Float64Array(3), Q = new Float64Array(3), O = new Float64Array(3)

function boxes(a: number, b: number, dx: number, dy: number, dz: number, look: boolean, skin: number): boolean {
  const i = a * 3, j = b * 3, ra = a * 9, rb = b * 9
  // The side through which they overlap least.
  let least = Infinity, axis = -1, sign = 1
  for (let k = 0; k < 6; k++) {
    const r = k < 3 ? rb + k * 3 : ra + (k - 3) * 3
    const x = R[r], y = R[r + 1], z = R[r + 2]
    const along = dx * x + dy * y + dz * z
    const o = k < 3 ? ra : rb, h = k < 3 ? i : j
    const other = H[h] * Math.abs(R[o] * x + R[o + 1] * y + R[o + 2] * z) + H[h + 1] * Math.abs(R[o + 3] * x + R[o + 4] * y + R[o + 5] * z) +
      H[h + 2] * Math.abs(R[o + 6] * x + R[o + 7] * y + R[o + 8] * z)
    const d = other + (k < 3 ? H[j + k] : H[i + k - 3]) - Math.abs(along)
    if (d < -skin) return false
    // Of two as good as each other always the first, so that it does not flicker between them.
    if (d < least - (k === 3 ? 0.01 : 0.002)) {
      least = d
      axis = k
      sign = along < 0 ? -1 : 1
    }
  }
  if (look) return true
  // The corners of one that are in the other's side, then the other way round.
  const [own, r0, rest, s0] = axis < 3 ? [b, rb, a, sign] : [a, ra, b, -sign]
  const face = axis % 3, f = r0 + face * 3
  const ox = R[f] * s0, oy = R[f + 1] * s0, oz = R[f + 2] * s0
  let nx = axis < 3 ? ox : -ox, ny = axis < 3 ? oy : -oy, nz = axis < 3 ? oz : -oz
  if (drives[b] && Math.abs(ny) < 0.5) {
    // What drives into things has a prow: they go up and to their own side, and are not pushed along in front of it.
    const off = (dx * R[rb + 6] + dy * R[rb + 7] + dz * R[rb + 8]) / H[j + 2]
    const aside = Math.max(-1, Math.min(1, off || 0.1)) * 0.75
    nx += R[rb + 6] * aside
    ny += 0.4
    nz += R[rb + 8] * aside
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz)
    nx /= l
    ny /= l
    nz /= l
  }
  const oi = own * 3
  const top = P[oi] * ox + P[oi + 1] * oy + P[oi + 2] * oz + H[oi + face]
  const u = (face + 1) % 3, v = (face + 2) % 3
  let n = 0, lowest = Infinity, lx = 0, ly = 0, lz = 0
  for (let c = 0; c < 8; c++) {
    corner(rest, c)
    const d = top - (C[0] * ox + C[1] * oy + C[2] * oz)
    if (-d < lowest) {
      lowest = -d
      lx = C[0]
      ly = C[1]
      lz = C[2]
    }
    if (d < -0.005 || !under(own, u, 0.01) || !under(own, v, 0.01)) continue
    touch(a, b, C[0], C[1], C[2], nx, ny, nz, d)
    n++
  }
  if (n < 4) for (let c = 0; c < 8; c++) {
    if ((c >> face & 1) !== (s0 > 0 ? 1 : 0)) continue
    corner(own, c)
    if (!under(rest, 0, -0.01) || !under(rest, 1, 0.005) || !under(rest, 2, -0.01)) continue
    touch(a, b, C[0], C[1], C[2], nx, ny, nz, Math.min(least, 0.2))
    n++
  }
  // Edge across edge: the corner that is deepest, moved back over the side it is over.
  if (n) return true
  for (let k = 0; k < 3; k++) {
    const q = r0 + k * 3
    const p = (lx - P[oi]) * R[q] + (ly - P[oi + 1]) * R[q + 1] + (lz - P[oi + 2]) * R[q + 2]
    L[k] = Math.max(-H[oi + k], Math.min(H[oi + k], p))
  }
  const on = (k: number) => P[oi + k] + R[r0 + k] * L[0] + R[r0 + 3 + k] * L[1] + R[r0 + 6 + k] * L[2]
  touch(a, b, on(0), on(1), on(2), nx, ny, nz, least)
  return true
}
const C = new Float64Array(3)
function corner(a: number, c: number) {
  const i = a * 3, r = a * 9
  const x = c & 1 ? H[i] : -H[i], y = c & 2 ? H[i + 1] : -H[i + 1], z = c & 4 ? H[i + 2] : -H[i + 2]
  for (let k = 0; k < 3; k++) C[k] = P[i + k] + R[r + k] * x + R[r + 3 + k] * y + R[r + 6 + k] * z
}
/** The corner in hand is between the sides `k` of this one. */
function under(a: number, k: number, more: number) {
  const i = a * 3, r = a * 9 + k * 3
  const p = (C[0] - P[i]) * R[r] + (C[1] - P[i + 1]) * R[r + 1] + (C[2] - P[i + 2]) * R[r + 2]
  return Math.abs(p) <= H[i + k] + more
}

/** All of them push each other until nobody sinks in; then `move` puts them where they have gone, and what the pushing gave too much is taken back. */
export function settle(dt: number, move: () => void) {
  // From the ground up: what stands on something can lean on it.
  for (let c = 0; c < count; c++) high[c] = RA[c * 3 + 1] + P[A[c] * 3 + 1]
  const order = Array.from({ length: count }, (_, i) => i).sort((p, q) => high[p] - high[q])
  const round = (soft: boolean, firm: boolean) => {
    for (const c of order) {
      const v = slip(c, N)
      const d = deep[c]
      const want = soft && d > 0.006 ? Math.min(3, ((d - 0.006) * 0.25) / dt) : d < 0 ? d / dt : 0
      // Last of all the lower one stands like a rock.
      const b = B[c], rock = firm && b >= 0 && !drives[b] && Math.abs(N[c * 3 + 1]) > 0.7
      let m = mn[c], up = 0
      if (rock) {
        up = N[c * 3 + 1]
        if (up > 0) m = weight(A[c], -1, c * 3, N[c * 3], N[c * 3 + 1], N[c * 3 + 2])
      }
      let j = (want - v) * m
      const was = jn[c]
      jn[c] = was + j > 0 ? was + j : 0
      j = jn[c] - was
      if (j) pushes(c, N, j, rock && up > 0 ? 0 : 1)
      const most = rub[c] * jn[c]
      let t = jt[c]
      jt[c] = Math.max(-most, Math.min(most, t - slip(c, T) * mt[c]))
      if (jt[c] !== t) pushes(c, T, jt[c] - t)
      t = ju[c]
      ju[c] = Math.max(-most, Math.min(most, t - slip(c, U) * mu[c]))
      if (ju[c] !== t) pushes(c, U, ju[c] - t)
    }
  }
  for (let i = 0; i < 6; i++) round(true, i > 3)
  move()
  for (let i = 0; i < 2; i++) round(false, true)
  for (const c of order) if (back[c] && jn[c] > 0) {
    const j = Math.max(0, (back[c] - slip(c, N)) * mn[c])
    pushes(c, N, j)
  }
}

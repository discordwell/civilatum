import { clamp, hills, mix, rise } from '../../../land/noise'
import { heightAt } from '../../../solid'
import type { Land, Stream, V3 } from '../../../types'
import { along, inPond, LONG, middle, POND, POOL, speed, type Brook } from '../../stream'
import { leaps } from './leaps'
import { SAYS } from './says'
import { drops, mists } from './spray'
import { races } from './races'
import { STONES, type Stone } from './stones'

// How the brook runs. Worked out once, from its bed and from the stones in it, as pictures from above that the painter reads (draw/alp/brook.ts): which way the water goes at each point and how fast, where foam is made and where that has got to
// by the time it is gone, and which waves stand behind a stone and under a step. So it goes round a stone because the stone is there.

const [X, Z, FAR_X, FAR_Z] = [158, -316, 302, 104]
/** A point of the pictures, and one of the coarse net the current is worked out on: metres. */
const FINE = 0.3, ROUGH = 0.6
/** The skin's own net. */
const NET = 0.75, TILE = 24
const G = 14.5

const byte = (v: number): number => (v < 0 ? 0 : v > 255 ? 255 : v)
/** Farther than this from its middle nobody here wants to know anything. */
const MOST = 24
/** The pond is one of its pools, in which nothing goes anywhere. */
const still = (d: number): Brook => ({ d, aside: d, y: POND.y, even: POND.y, wide: POND.r + 0.4, deep: 30, i: 8, run: 1, x: 0, z: 1 })
const at = (x: number, z: number): Brook => Math.abs(x - POND.x) < 11 && Math.abs(z - POND.z) < 11 ? still(inPond(x, z)) : along(z < POOL.z - POOL.r - 0.2 ? 0 : 1, x, z, MOST)

/** Which stones are near a square of 6 m. */
function sorted(): (x: number, z: number) => readonly Stone[] {
  const all = new Map<number, Stone[]>(), key = (x: number, z: number): number => Math.floor(x / 6) * 4096 + Math.floor(z / 6)
  for (const s of STONES) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const k = key(s.x + i * 6, s.z + j * 6)
    if (all.has(k)) all.get(k)!.push(s)
    else all.set(k, [s])
  }
  return (x, z) => all.get(key(x, z)) ?? []
}

/** What each metre of the two lines knows: how steeply it goes down there, how fast, how far it is since the last step, and how long the waves are that stand there. */
const metres = ([0, 1] as const).map((run) => {
  const n = LONG[run] + 1, steep = new Float32Array(n), since = new Float32Array(n).fill(99), wave = new Float32Array(n)
  for (let k = 0; k < n; k++) {
    steep[k] = Math.max(0, middle(run, k - 1.2).y - middle(run, k + 1.2).y) / 2.4
    for (let d = 1; d < 14 && since[k] === 99 && k - d - 1.2 > 0; d++) if (middle(run, k - d - 1.2).y - middle(run, k - d + 1.2).y > 1) since[k] = d
    const m = middle(run, k), v = speed({ d: 0, aside: 0, y: m.y, even: 0, wide: m.wide, deep: m.deep, i: k, run, x: 0, z: 1 })
    wave[k] = clamp((2 * Math.PI * Math.min(4, v + 2) ** 2) / G, 1.2, 4.2)
  }
  return { n, steep, since, wave }
})
const of = (list: Float32Array, i: number): number => { const k = Math.max(0, Math.min(list.length - 2, Math.floor(i))); return mix(list[k]!, list[k + 1]!, clamp(i - k)) }
/** How far it goes down there, within two and a half metres. */
const falls = (b: Brook): number => of(metres[b.run]!.steep, b.i) * 2.4

/** The height of its skin with everything that stands in it: tongues between the stones of a step, waves that stand behind them, a cushion before each stone and a hollow behind it. */
function skin(b: Brook, near: readonly Stone[], x: number, z: number): number {
  const { steep: slopes, since: far_, wave } = metres[b.run]!, steep = of(slopes, b.i), since = of(far_, b.i)
  let y = b.y
  if (steep > 0.05) y += hills(x / 1.5, z / 1.5, 31) * Math.min(0.55, steep * 0.8) + hills(x / 0.7, z / 0.7, 33) * Math.min(0.22, steep * 0.32)
  // Under a step the water stands in waves, each as long as it is fast, lower and lower.
  if (since < 14 && b.run) y += 0.24 * Math.exp(-since / 4.2) * Math.cos((since / of(wave, b.i)) * 2 * Math.PI + 1.3 + b.aside * 0.55 + hills(x / 2, z / 2, 34) * 1.4) * (1 - clamp(b.d / b.wide) ** 3)
  let quick = -1
  for (const s of near) {
    const dx = x - s.x, dz = z - s.z, dd = dx * dx + dz * dz
    if (dd > (7 + s.r) ** 2) continue
    const far = Math.sqrt(dd) - s.r * 0.85
    if (far < -0.6) continue
    if (quick < 0) quick = clamp((speed(b) + steep * 1.5) / 3.2)
    const go = dx * b.x + dz * b.z, side = Math.abs(dx * b.z - dz * b.x)
    // Before it a cushion, and at both its shoulders the arms of a wave that go down the brook with it.
    if (go < 0) y += 0.17 * quick * Math.exp(-far * 1.7)
    const arm = side - s.r * 0.8 - go * 0.42
    if (go > -s.r) y += quick * 0.13 * Math.exp(-Math.abs(arm) * 1.5) * Math.exp(-Math.max(0, go) / 4.5) * Math.cos(arm * 4.2)
    if (go > 0 && side < s.r) y -= quick * 0.1 * Math.exp(-far * 1.3)
  }
  return y
}

/** Says when it has been at it for three milliseconds and ought to let go. */
function breath(): () => boolean {
  let since = performance.now()
  return () => { const now = performance.now(), so = now - since > 3; if (so) since = now; return so }
}

export function* made(land: Land): Generator<void, Stream> {
  const tired = breath()
  const stones = sorted()
  // ---- the current, on the coarse net: a stream that has to get past every stone on one side of it or the other
  const [w, h] = [Math.ceil((FAR_X - X) / ROUGH), Math.ceil((FAR_Z - Z) / ROUGH)], n = w * h
  const way = new Float32Array(n), kind = new Uint8Array(n), much = new Float32Array(n), [vx, vz] = [new Float32Array(n), new Float32Array(n)], source = new Float32Array(n)
  const wet: number[] = []
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const [x, z] = [X + i * ROUGH, Z + j * ROUGH], b = at(x, z), k = j * w + i
      if (b.d > b.wide + 3) continue
      way[k] = clamp(0.5 + (0.5 * b.aside) / b.wide)
      const near = stones(x, z), on = near.find((s) => Math.hypot(x - s.x, z - s.z) < s.r * 0.86)
      if (b.d > b.wide) kind[k] = 1
      else if (on) {
        kind[k] = 2
        const m = at(on.x, on.z)
        way[k] = clamp(0.5 + (0.5 * m.aside) / m.wide)
      } else {
        kind[k] = 3
        wet.push(k)
      }
    }
    if (tired()) yield
  }
  for (let turn = 0; turn < 90; turn++) {
    for (const k of wet) way[k] = way[k]! + 1.6 * ((way[k - 1]! + way[k + 1]! + way[k - w]! + way[k + w]!) / 4 - way[k]!)
    if (tired()) yield
  }
  for (const k of wet) {
    if (!(k & 31) && tired()) yield
    const [x, z] = [X + (k % w) * ROUGH, Z + Math.floor(k / w) * ROUGH], b = at(x, z), fall = falls(b), quick = speed({ ...b, d: b.d * 0.5 }) * 2 * b.wide
    let [a, c] = [((way[k + w]! - way[k - w]!) / (2 * ROUGH)) * -quick, ((way[k + 1]! - way[k - 1]!) / (2 * ROUGH)) * quick]
    // It has to go down the brook on the whole; which of the two signs that is the banks know.
    if (a * b.x + c * b.z < 0) [a, c] = [-a, -c]
    let calm = 0
    for (const s of stones(x, z)) {
      const dx = x - s.x, dz = z - s.z, go = dx * b.x + dz * b.z, side = dx * b.z - dz * b.x
      // Behind a stone it turns round, in two whorls.
      if (go > 0 && go < s.r * 4 && Math.abs(side) < s.r * 1.15) {
        const q = (1 - go / (s.r * 4)) * (1 - (side / (s.r * 1.15)) ** 2)
        calm = Math.max(calm, q)
        source[k] = Math.max(source[k]!, q * clamp(speed(b) / 5) * 0.55)
      }
    }
    // In the round pool the fall drives it round.
    const px = x - POOL.x, pz = z - (POOL.z - 9.8), r = Math.hypot(px, pz)
    if (b.run && Math.hypot(x - POOL.x, z - POOL.z) < POOL.r + 1) {
      const out = Math.exp(-r / 7) * 3.4, round = (px > 0 ? 1 : -1) * 0.9 * Math.exp(-((r - 11) ** 2) / 18)
      a += (px / (r + 0.5)) * out - (pz / (r + 0.5)) * round
      c += (pz / (r + 0.5)) * out + (px / (r + 0.5)) * round
      source[k] = Math.max(source[k]!, 1.35 * Math.exp(-((r / 3.4) ** 2)))
    }
    const v = Math.hypot(a, c), most = 7.2, less = (v > most ? most / v : 1) * (1 - calm * 0.86)
    const whirl = calm * 0.7
    vx[k] = a * less + whirl * hills(x / 1.3, z / 1.3, 41)
    vz[k] = c * less + whirl * hills(x / 1.3 + 40, z / 1.3, 42)
    // Over the edge of a step it goes clear as glass, and breaks only on its way down and where it comes to lie.
    const above = falls({ ...b, i: Math.max(0, b.i - 1.7) }), under = falls({ ...b, i: Math.max(0, b.i - 3.4) })
    source[k] = Math.max(source[k]!, clamp((Math.max(above, under * 0.9) - 0.35) * 0.95) * 1.12)
    much[k] = clamp(fall * 0.8) + calm * 0.3
  }
  yield
  // ---- the foam: made where it falls and behind the stones, and carried along until it is gone
  let foam = new Float32Array(n), next = new Float32Array(n)
  const dt = 0.22
  for (let turn = 0; turn < 64; turn++) {
    for (const k of wet) {
      const i = clamp((k % w) - (vx[k]! * dt) / ROUGH, 1, w - 2.01), j = clamp(Math.floor(k / w) - (vz[k]! * dt) / ROUGH, 1, h - 2.01), p = Math.floor(j) * w + Math.floor(i), u = i % 1, v = j % 1
      const was = mix(mix(foam[p]!, foam[p + 1]!, u), mix(foam[p + w]!, foam[p + w + 1]!, u), v)
      next[k] = Math.min(1.3, was * 0.925 + source[k]! * 0.24)
    }
    ;[foam, next] = [next, foam]
    if (tired()) yield
  }
  // ---- the pictures
  const [wide, high] = [Math.ceil((FAR_X - X) / FINE), Math.ceil((FAR_Z - Z) / FINE)], runs = new Uint8Array(wide * high * 4).fill(128), lies = new Uint8Array(wide * high * 4).fill(128), tall = new Float32Array(wide * high)
  const soft = (f: Float32Array, x: number, z: number): number => {
    const i = clamp(x / ROUGH, 0, w - 1.01), j = clamp(z / ROUGH, 0, h - 1.01), p = Math.floor(j) * w + Math.floor(i), u = i % 1, v = j % 1
    return mix(mix(f[p]!, f[p + 1]!, u), mix(f[p + w]!, f[p + w + 1]!, u), v)
  }
  const here: number[] = []
  for (let j = 0; j < high; j++) {
    for (let i = 0; i < wide; i++) {
      const k = j * wide + i, [x, z] = [X + i * FINE, Z + j * FINE], b = at(x, z)
      runs[k * 4 + 2] = runs[k * 4 + 3] = lies[k * 4 + 2] = 0
      lies[k * 4 + 3] = 255
      if (b.d > b.wide + 2.4) continue
      here.push(k)
      tall[k] = skin(b, stones(x, z), x, z) - b.y
      runs[k * 4] = byte(128 + SAYS.fast * soft(vx, x - X, z - Z))
      runs[k * 4 + 1] = byte(128 + SAYS.fast * soft(vz, x - X, z - Z))
      runs[k * 4 + 2] = byte(200 * soft(foam, x - X, z - Z))
      runs[k * 4 + 3] = byte(255 * soft(much, x - X, z - Z))
      lies[k * 4 + 2] = byte(SAYS.deep * (b.y - heightAt(land, x, z)))
      lies[k * 4 + 3] = byte(255 * rise(b.wide - 3.5, b.wide + 1, b.d))
    }
    if (tired()) yield
  }
  for (const k of here) {
    if (!(k & 1023) && tired()) yield
    const [i, j] = [k % wide, Math.floor(k / wide)]
    if (i < 1 || j < 1 || i > wide - 2 || j > high - 2) continue
    lies[k * 4] = byte(128 + (SAYS.steep * (tall[k + 1]! - tall[k - 1]!)) / (2 * FINE))
    lies[k * 4 + 1] = byte(128 + (SAYS.steep * (tall[k + wide]! - tall[k - wide]!)) / (2 * FINE))
  }
  yield
  // ---- what is wet beside it
  const [pw, ph] = [Math.ceil((FAR_X - X) / 0.8), Math.ceil((FAR_Z - Z) / 0.8)], wets = new Float32Array(pw * ph * 4)
  for (let j = 0; j < ph; j++) {
    for (let i = 0; i < pw; i++) {
      const [x, z] = [X + ((i + 0.5) / pw) * (FAR_X - X), Z + ((j + 0.5) / ph) * (FAR_Z - Z)], b = at(x, z), k = (j * pw + i) * 4
      if (b.d > b.wide + 6) continue
      const [cx, cz] = [clamp((x - X) / ROUGH, 0, w - 1), clamp((z - Z) / ROUGH, 0, h - 1)], c = Math.floor(cz) * w + Math.floor(cx), rough = clamp(much[c]! + 0.6 * foam[c]!)
      // Under the fall all of the wall is wet, as high as its spray goes.
      const fall = b.run ? Math.exp(-((Math.hypot(x - POOL.x, z - (POOL.z - 13)) / 9) ** 2)) : 0
      wets[k] = b.y
      wets[k + 1] = (0.32 + rough * 1.15 + fall * 9) * (1 - rise(b.wide + 0.6, b.wide + 3.4 + fall * 6, b.d))
      wets[k + 2] = b.d < b.wide + 1.5 ? 0.35 + 0.65 * clamp(speed(b) / 3) : 0
    }
    if (tired()) yield
  }
  // ---- its skin
  const nets: Stream['nets'][number][] = [], side = Math.round(TILE / NET)
  for (let bz = Z; bz < FAR_Z; bz += TILE) for (let bx = X; bx < FAR_X; bx += TILE) {
    const c = [0, 0.25, 0.5, 0.75, 1].flatMap((u) => [0, 0.25, 0.5, 0.75, 1].map((v) => at(bx + u * TILE, bz + v * TILE))).some((b) => b.d < b.wide + 7)
    if (!c) continue
    const points: number[] = [], numbers = new Int32Array((side + 1) ** 2).fill(-1), low: [number, number, number] = [Infinity, Infinity, Infinity], top: [number, number, number] = [-Infinity, -Infinity, -Infinity]
    for (let j = 0; j <= side; j++) for (let i = 0; i <= side; i++) {
      const [x, z] = [bx + i * NET, bz + j * NET], b = at(x, z)
      // Where the land ends its skin ends, a hand further out: from there it goes through the air (leaps.ts).
      if (b.d > b.wide + 2.2 || b.i <= 0.02 || (!b.run && b.i >= LONG[0] - 0.02) || (z > 80 && !(heightAt(land, x, z) > b.y - 4.6))) continue
      const y = skin(b, stones(x, z), x, z), e = 0.4, fall = falls(b)
      numbers[j * (side + 1) + i] = points.length / 6
      points.push(x, y, z, clamp((at(x + e, z).y - at(x - e, z).y) / (2 * e), -2, 2), clamp((at(x, z + e).y - at(x, z - e).y) / (2 * e), -2, 2), clamp((fall - 0.3) * 0.8))
      for (const [a, v] of [x, y, z].entries()) [low[a], top[a]] = [Math.min(low[a]!, v), Math.max(top[a]!, v)]
    }
    const lists = [1, 2].map((s) => {
      const out: number[] = []
      for (let j = 0; j + s <= side; j += s) for (let i = 0; i + s <= side; i += s) {
        const [a, b, c, d] = [[i, j], [i + s, j], [i + s, j + s], [i, j + s]].map(([p, q]) => numbers[q! * (side + 1) + p!]!) as [number, number, number, number]
        const has = [a, b, c, d].filter((v) => v >= 0)
        if (has.length === 4) out.push(a, d, c, a, c, b)
        else if (has.length === 3) out.push(...has)
      }
      return Uint16Array.from(out)
    })
    if (lists[0]!.length) nets.push({ low, high: top, points: Float32Array.from(points), near: lists[0]!, far: lists[1]! })
    yield
  }
  return { map: { x: X, z: Z, cell: FINE, wide, high, runs, lies }, wets: { wide: pw, high: ph, data: wets }, nets, races: races(), leaps: leaps(land), drops: drops(), mists: mists() }
}
export type Made = Stream
export const BOX: readonly [V3, V3] = [[X, 0, Z], [FAR_X, 110, FAR_Z]]

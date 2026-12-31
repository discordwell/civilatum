// Which floor lies where, finer than the land itself. The land knows it every two metres; where two floors meet, the map is
// asked again in between, so that a road has the edge that was meant and not one of steps.
import { hex, type RGB } from '../../deadwatch/ending/mesh'
import { groundAt } from '../land/where'
import { frays } from './frays'
import { FLOORS } from '../solid/floors'
import { breath } from './gpu'
import { STUFF, type Floor, type World } from '../types'

export { FLOORS }

/** What each is drawn with, and its colour when nobody gives it one. */
export const SOIL: Readonly<Record<Floor, readonly [stuff: number, tint: RGB]>> = {
  plate: [STUFF.studs, hex(0xaeb9c6)], grass: [STUFF.grass, hex(0x86cf4b)], dirt: [STUFF.dirt, hex(0xd9a066)], sand: [STUFF.sand, hex(0xf7dc9a)],
  mud: [STUFF.dirt, hex(0x8a5a44)], road: [STUFF.road, hex(0x6f7391)], stone: [STUFF.stone, hex(0xb9b4bd)], wood: [STUFF.wood, hex(0xe0954f)],
  metal: [STUFF.metal, hex(0x9ab0c9)], card: [STUFF.card, hex(0xbd9166)], paper: [STUFF.paper, hex(0xf7f1e3)], cloth: [STUFF.cloth, hex(0xe8697a)],
  rubber: [STUFF.road, hex(0x3f4260)], ice: [STUFF.glass, hex(0xc5ecfa)], glass: [STUFF.glass, hex(0xbfe6ee)],
  wet: [STUFF.sand, hex(0xd9b877)], cloud: [STUFF.matt, hex(0xffffff)],
}

/** Added to the number of a floor that has its colour while the place round it is still a plan (Road.kept). */
export const EARLY = 32

/** Points of this for one step of the land. */
export const FINER = 4

export interface Paintwork {
  wide: number
  /** Four numbers a point: its colour, and its floor, with EARLY on it or not. */
  floors: Uint8Array
  /** Two: how much of the point's square is its own floor, of 254 (255 where no other is anywhere near), and which floor has the rest. */
  share: Uint8Array
}

export function* paintwork(w: World): Generator<void, Paintwork, void> {
  const { land, map } = w
  const { side, cell, half } = land
  const due = breath()
  const wide = (side - 1) * FINER + 1
  const out = new Uint8Array(wide * wide * 4)
  const step = cell / FINER
  const byte = (v: number) => Math.min(255, Math.max(0, v * 255 + 0.5))
  const ends = frays(w)
  const floorOf = (k: number): number => land.floor[k]! + (land.kept?.[k] ? EARLY : 0)
  /** As whoever built the land asked: the place first, then the island. `u` and `v` count in points of this. */
  const ask = (u: number, v: number): { floor: number; tint?: RGB } => {
    const [x, z] = [u * step - half, v * step - half]
    const [a, b] = [Math.min(side - 1.001, u / FINER), Math.min(side - 1.001, v / FINER)]
    const [i, j] = [Math.floor(a), Math.floor(b)], k = j * side + i
    const y = (land.y[k]! * (1 - a + i) + land.y[k + 1]! * (a - i)) * (1 - b + j) + (land.y[k + side]! * (1 - a + i) + land.y[k + side + 1]! * (a - i)) * (b - j)
    // Roads are laid by land/build.ts, not by the map's paint: their edge is where the metres to it pass through 0.
    if (land.road) {
      const between = (of: Float32Array): number =>
        (of[k]! * (1 - a + i) + of[k + 1]! * (a - i)) * (1 - b + j) + (of[k + side]! * (1 - a + i) + of[k + side + 1]! * (a - i)) * (b - j)
      if (between(land.road) + ends.at(x, z) < 0) {
        const lowest = (of: ArrayLike<number>, list: number[]): number => list.reduce((q, r) => (of[r]! < of[q]! ? r : q))
        const around = [k, k + 1, k + side, k + side + 1]
        // Two roads: on which side of the edge of the earlier ones? Then the floor is that of a corner which is on the same side.
        const { road, seam } = land
        const later = seam ? between(seam) >= 0 : false
        const same = seam ? around.filter((r) => road[r]! < 0 && seam[r]! >= 0 === later) : []
        const at = lowest(road, same.length ? same : around)
        return { floor: floorOf(at), tint: [land.tint[at * 3]!, land.tint[at * 3 + 1]!, land.tint[at * 3 + 2]!] }
      }
    }
    const steep = Math.hypot(land.y[k + 1]! - land.y[k]!, land.y[k + side]! - land.y[k]!) / cell
    const { floor, tint } = groundAt(map, x, z, y, steep)
    return { floor: FLOORS.indexOf(floor), tint }
  }
  // Nearly two million points, and somebody waits for his first picture: each row is a function of its own, for a loop within a generator is never made fast, and nothing is made
  // anew for a point.
  const all = new Uint8Array(side * side)
  for (let k = 0; k < all.length; k++) all[k] = floorOf(k)
  const { tint } = land, last = side - 1
  /** An edge may bulge into the next square without touching a corner of it. */
  const evenAt = (i: number, j: number, mine: number): boolean => {
    for (let q = -1; q < 3; q++) {
      const row = Math.min(last, Math.max(0, j + q)) * side
      for (let p = -1; p < 3; p++) if (all[row + Math.min(last, Math.max(0, i + p))] !== mine) return false
    }
    return true
  }
  const fill = (j: number): void => {
    const down = Math.min(j + 1, last) * side
    for (let i = 0; i < side; i++) {
      const right = Math.min(i + 1, last)
      const c0 = j * side + i, c1 = j * side + right, c2 = down + i, c3 = down + right
      const mine = all[c0]!
      const ends_ = ends.near(i * cell - half, j * cell - half, cell * 2), even = !ends_ && evenAt(i, j, mine)
      for (let v = 0; v < (j < last ? FINER : 1); v++) for (let u = 0; u < (i < last ? FINER : 1); u++) {
        const o = ((j * FINER + v) * wide + i * FINER + u) * 4
        let floor = mine
        let own: RGB | undefined
        if (!even && (u || v || ends_)) {
          const p = ask(i * FINER + u, j * FINER + v)
          floor = p.floor
          own = p.tint
        }
        let sum = 0, r = 0, g = 0, b = 0
        // Its colour is that of the corners which are the same floor, so that no green runs into the road.
        if (!own) for (let n = 0; n < 4; n++) {
          const k = n === 0 ? c0 : n === 1 ? c1 : n === 2 ? c2 : c3
          if (all[k] !== floor) continue
          const s = (n === 0 ? (1 - u / FINER) * (1 - v / FINER) : n === 1 ? (u / FINER) * (1 - v / FINER) : n === 2 ? (1 - u / FINER) * (v / FINER) : (u * v) / FINER / FINER) + 1e-4
          sum += s
          r += tint[k * 3]! * s
          g += tint[k * 3 + 1]! * s
          b += tint[k * 3 + 2]! * s
        }
        if (!own && !sum) own = SOIL[FLOORS[floor % EARLY]!][1]
        out[o] = byte(own ? own[0] : r / sum)
        out[o + 1] = byte(own ? own[1] : g / sum)
        out[o + 2] = byte(own ? own[2] : b / sum)
        out[o + 3] = floor
      }
    }
  }
  for (let j = 0; j < side; j++) {
    fill(j)
    if (due()) yield
  }
  // Between two points with different floors the edge is looked for, to an eighth of the way: a point it comes nearer to
  // than half is only partly its own floor. So a road that runs a little aslant has no steps.
  const share = new Uint8Array(wide * wide * 2).fill(255)
  const less = (k: number, own: number, other: number) => {
    const s = Math.round(own * 254)
    if (s >= share[k * 2]!) return
    share[k * 2] = s
    share[k * 2 + 1] = other
  }
  const edge = (i: number, j: number, di: number, dj: number): void => {
    const k = j * wide + i, l = k + di + dj * wide
    const a = out[k * 4 + 3]!, b = out[l * 4 + 3]!
    if (a === b) return
    let [lo, hi] = [0, 1]
    for (let n = 0; n < 3; n++) {
      const mid = (lo + hi) / 2
      if (ask(i + di * mid, j + dj * mid).floor === a) lo = mid
      else hi = mid
    }
    const at = (lo + hi) / 2
    less(k, Math.min(1, 0.5 + at), b)
    less(l, Math.min(1, 1.5 - at), a)
  }
  const edges = (j: number): void => {
    for (let i = 0; i < wide; i++) {
      if (i + 1 < wide) edge(i, j, 1, 0)
      if (j + 1 < wide) edge(i, j, 0, 1)
    }
  }
  for (let j = 0; j < wide; j++) {
    edges(j)
    if (due()) yield
  }
  // Next to such a point the shader has to look closer too.
  const near = share.slice()
  const round = (j: number): void => {
    for (let i = 1; i < wide - 1; i++) {
      const k = j * wide + i
      if (near[k * 2] === 255) continue
      for (let q = -wide; q <= wide; q += wide) for (let p = -1; p <= 1; p++) if (share[(k + q + p) * 2] === 255) share[(k + q + p) * 2] = 254
    }
  }
  for (let j = 1; j < wide - 1; j++) {
    round(j)
    if (due()) yield
  }
  return { wide, floors: out, share }
}

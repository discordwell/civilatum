import { add, cross, dice, hex, turned, unit, type Sink, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { block, sides } from '../../../roll/props/kit'
import { heap, type Lying } from '../../isle/bits'
import { smalls } from '../../things/small'
import { STUFF, type Prop, type Site } from '../../types'
import { at, tinted } from './bake'
import { campfire } from './fire'
import { down, onStreet } from './ground'
import { barrel } from './river'

// What a street has on it when somebody has lived there: ruts, hooves, straw, and what people leave standing.

const edgeOf = hex(0xcd9a63), mud = hex(0xb58757), damp = hex(0xad7c52), straw = [0xffd467, 0xf2b545, 0xffe08a].map(hex)

const plainly = new Map<string, Prop>()

/** Something flat on the ground: its corners round a middle, a hair above the land. */
type Lay = (x: number, z: number, up?: number) => V3
function blot(s: Sink, on: Lay, x: number, z: number, r: number, c: RGB, seed: number, long = 1, yaw = 0, n = 11, up = 0.012): void {
  const [k, q] = [Math.cos(yaw), Math.sin(yaw)]
  const P = (i: number): V3 => {
    const a = (i / n) * Math.PI * 2, w = r * (0.72 + 0.5 * dice(seed * 7 + (i % n)))
    const [u, v] = [Math.cos(a) * w * long, Math.sin(a) * w]
    return on(x + u * k + v * q, z - u * q + v * k, up)
  }
  const mid = on(x, z, up)
  s.room(n * 3)
  for (let i = 0; i < n; i++) for (const p of [mid, P(i + 1), P(i)]) s.corner(p[0], p[1], p[2], 0, 1, 0, c, STUFF.dirt)
}
/** Where something has dried: round, without a corner. */
function stain(s: Sink, on: Lay, x: number, z: number, r: number, c: RGB, seed: number): void {
  const n = 22, P = (i: number): V3 => {
    const a = (i / n) * Math.PI * 2, w = r * (1 + 0.2 * Math.sin(a * 2 + seed) + 0.1 * Math.sin(a * 3 + seed * 2.3) + 0.05 * Math.sin(a * 5 + seed))
    return on(x + Math.cos(a) * w * 1.3, z + Math.sin(a) * w, 0.006)
  }
  const mid = on(x, z, 0.006)
  s.room(n * 3)
  for (let i = 0; i < n; i++) for (const p of [mid, P(i + 1), P(i)]) s.corner(p[0], p[1], p[2], 0, 1, 0, c, STUFF.dirt)
}
/** A rut: `wide` across, along points of the street. */
function rut(s: Sink, on: Lay, line: readonly (readonly [u: number, v: number])[], wide: number, seed: number): void {
  const all: { x: number; z: number; yaw: number; w: number }[] = []
  // Round, as wheels go, and not from point to point.
  const via = (i: number, q: 0 | 1, t: number): number => {
    const [o, a, b, c] = [line[Math.max(0, i - 2)]![q], line[i - 1]![q], line[i]![q], line[Math.min(line.length - 1, i + 1)]![q]]
    return a + 0.5 * t * (b - o + t * (2 * o - 5 * a + 4 * b - c + t * (3 * (a - b) + c - o)))
  }
  for (let i = 1; i < line.length; i++) for (let k = 0; k < 10; k++) {
    const t = k / 10
    const p = down(via(i, 0, t), via(i, 1, t) + (dice(seed + i * 10 + k) - 0.5) * 0.05)
    all.push({ ...p, w: wide * (0.85 + 0.25 * dice(seed * 3 + i * 10 + k)) * (k + i === 1 ? 0.1 : 1) })
  }
  const edge = (i: number, k: number, up: number): V3 => { const p = all[i]!, n = Math.sin(p.yaw), c = Math.cos(p.yaw); return on(p.x + n * p.w * k, p.z + c * p.w * k, up) }
  // Where the ground is hard it is only a mark, where it is soft a groove.
  for (let i = 1; i < all.length; i++) for (const [k, up, c] of [[1.3, 0.014, edgeOf], [0.75, 0.022, mud]] as const)
    s.quad(edge(i - 1, -k, up), edge(i - 1, k, up), edge(i, k, up), edge(i, -k, up), [0, 1, 0], tinted(c, 0.96 + dice(seed + i * 0.5) * 0.07), STUFF.dirt)
}
/** Half a moon, as an ox leaves it, two halves to a foot. */
function hoof(s: Sink, on: Lay, x: number, z: number, yaw: number, seed: number): void {
  for (const k of sides) blot(s, on, x + Math.sin(yaw) * k * 0.11, z + Math.cos(yaw) * k * 0.11, 0.095, damp, seed + k, 1.7, yaw + k * 0.16, 7, 0.024)
}

export function* dress(site: Site): Generator<void, void, void> {
  const on: Lay = (x, z, up = 0) => [x, (site.land(x, z) || 0) + up, z]
  site.draw((s) => {
    // The wagons came in by the folder and went out by both sheds.
    for (const side of [-1.15, 1.15]) {
      rut(s, on, [[8, 1.6 + side], [14, 1.9 + side], [22, 0.5 + side], [30, -3.8 + side], [35, -5.1 + side]], 0.2, side + 3)
      rut(s, on, [[7, -0.6 + side], [14, 0.4 + side], [25, 2.6 + side], [35, 5.1 + side]], 0.17, side + 9)
      rut(s, on, [[9, 7 + side * 0.9], [15, 4.6 + side * 0.9], [23, 3.4 + side * 0.9]], 0.14, side + 17)
    }
    // And on over the prairie to the footbridge, and the other way round the hill.
    const trail = (side: number): (readonly [number, number])[] => ([[-205, 93.4], [-210, 96.2], [-214.4, 97.1], [-219, 96.4], [-223.4, 94.4], [-228, 90.8], [-232, 86.6]] as const).map(([x, z]) => { const p = onStreet(x, z); return [p.u, p.v + side] as const })
    for (const side of [-1.15, 1.15]) rut(s, on, trail(side), 0.18, side + 31)
    for (let i = 0; i < 46; i++) {
      if (dice(i * 1.7) > 0.72) continue
      const p = down(3 + i * 0.7, -1.2 + Math.sin(i * 0.35) * 1.4 + (i % 2) * 0.62 + dice(i) * 0.2)
      hoof(s, on, p.x, p.z, p.yaw, i)
    }
    // No earth is one colour: here it was wet, there it has dried white, and small stones have been trodden into it everywhere.
    const over = (n: number, seed: number, put: (x: number, z: number, i: number) => void): void => {
      for (let i = 0; i < n; i++) {
        const u = dice(seed + i * 1.13) * 78 + 5, v = (dice(seed + i * 2.71 + 0.4) * 2 - 1) * (u > 46 ? 2.2 : 7.4)
        // Beyond the gate the trail bends to the bridge.
        const p = u > 46 ? (([[x, z], [q, r]]: readonly (readonly [number, number])[], t: number) => ({ x: x! + (q! - x!) * t + v * 0.35, z: z! + (r! - z!) * t + v }))(u < 58 ? [[-205, 93.4], [-214.4, 97.1]] : u < 70 ? [[-214.4, 97.1], [-223.4, 94.4]] : [[-223.4, 94.4], [-231.4, 87.4]], (u - (u < 58 ? 46 : u < 70 ? 58 : 70)) / (u < 70 ? 12 : 13)) : down(u, v)
        put(p.x, p.z, i)
      }
    }
    over(34, 3, (x, z, i) => stain(s, on, x, z, 0.7 + dice(i + 0.2) * 1.4, i % 2 ? hex(0xd39a62) : hex(0xdca56d), i))
    over(420, 11, (x, z, i) => {
      const r = 0.04 + dice(i + 0.6) ** 3 * 0.13, [c, n] = [Math.cos(i) * r, Math.sin(i) * r], k = 0.6 + dice(i) * 0.5
      s.quad(on(x + c, z + n, 0.03), on(x - n * k, z + c * k, 0.03), on(x - c, z - n, 0.03), on(x + n * k, z - c * k, 0.03), [0, 1, 0], [hex(0xf0c290), hex(0xa06a45), hex(0xc9905c), hex(0x8c6248)][i % 4]!, STUFF.dirt)
    })
    // And where the sun has baked it, it has burst.
    over(26, 23, (x, z, i) => {
      for (let k = 0; k < 3; k++) {
        let [a, px, pz] = [i * 1.7 + k * 2.1, x, z]
        for (let j = 0; j < 4; j++) {
          const long = 0.28 + dice(i + k * 3 + j) * 0.3, w = 0.022 * (1 - j / 4.6), [qx, qz] = [px + Math.cos(a) * long, pz + Math.sin(a) * long], [c, n] = [Math.cos(a) * w, Math.sin(a) * w]
          s.quad(on(px - n, pz + c, 0.018), on(px + n, pz - c, 0.018), on(qx + n * 0.8, qz - c * 0.8, 0.018), on(qx - n * 0.8, qz + c * 0.8, 0.018), [0, 1, 0], hex(0x8f5f41), STUFF.dirt)
          ;[px, pz] = [qx, qz]
          a += (dice(i * 3 + k + j * 7) - 0.5) * 1.7
        }
      }
    })
    // Somebody has emptied something in front of the saloon, more than once.
    for (const [u, v, r] of [[18.4, 5.2, 1.1], [20.6, 4.1, 0.6], [17.2, 3.9, 0.4], [21.5, 5.6, 0.5], [6.3, 5.8, 0.7]] as const) { const p = down(u, v); blot(s, on, p.x, p.z, r, mud, u, 1.4, p.yaw, 13, 0.016) }
  }, { flat: true, floor: 'dirt', seen: 130 })
  yield
  // Straw, where wagons are unpacked and along the walls, where the wind has left it.
  site.draw((s) => {
    for (let i = 0; i < 260; i++) {
      const near = dice(i * 3.1), [u, v] = near < 0.4 ? [31 + dice(i) * 5, -8 + dice(i + 0.4) * 17] : near < 0.75 ? [2 + dice(i) * 30, 6.2 + dice(i + 0.4) * 1.8] : [5 + dice(i) * 28, -7.6 + dice(i + 0.4) * 2]
      const p = down(u, v), a = dice(i + 0.7) * 6.28, long = 0.16 + dice(i + 0.9) * 0.3
      const [c, n] = [Math.cos(a), Math.sin(a)], o = on(p.x, p.z, 0.03 + dice(i + 0.2) * 0.03)
      const [x, z]: V3[] = [[c * long, 0.02, n * long], [-n * 0.016, 0, c * 0.016]]
      s.quad(add(add(o, x!), z!), add(add(o, x!), z!, -1), add(add(o, x!, -1), z!, -1), add(add(o, x!, -1), z!), unit(cross(z!, x!)), straw[i % 3]!, STUFF.matt)
    }
  }, { flat: true, seen: 70 })

  yield
  /** What stands about for ever and is not looked at from near is as plain as it may be. */
  const plain = (name: string): Prop => plainly.get(name) ?? (plainly.set(name, { ...smalls[name]!, id: `plain ${name}`, draw: smalls[name]!.far! }), plainly.get(name)!)
  // A rail to tie an ox to: a pencil on two batteries.
  const rail = (u: number, v: number): void => {
    const p = down(u, v), y = site.land(p.x, p.z), [c, n] = [Math.cos(p.yaw), -Math.sin(p.yaw)]
    for (const k of [-1.15, 1.1]) site.put(plain('battery'), p.x + c * k, p.z + n * k, { yaw: k })
    site.put(plain('pencil'), p.x, p.z, { yaw: p.yaw + 0.03, y: y + 0.83, abs: true })
  }
  rail(18.6, 6.1)
  rail(9.4, -8.4)
  // Rain, for days when there is some; and a drink that has bees in it.
  const cans: readonly (readonly [string, number, number, number])[] = [['can', 24.4, 8.5, 2.2], ['crushedCan', 32.9, -8.7, 0.7]]
  for (const [name, u, v, yaw] of cans) { const p = down(u, v); site.put(plain(name), p.x, p.z, { yaw }) }
  // Barrels by the porch and before the bank, and a crate nobody has come for.
  site.draw((s) => {
    for (const [u, v] of [[33.6, 9.2], [34.4, 10.6], [1.9, 8.8]] as const) { const p = down(u, v); barrel(s, turned([p.x, site.land(p.x, p.z), p.z], u)) }
    for (const [u, v, y, k, turn] of [[22.9, -9.3, 0, 0.75, 0.2], [22.7, -9.4, 1.5, 0.5, 0.7]] as const) {
      const p = down(u, v), f = turned([p.x, site.land(p.x, p.z) + y + k, p.z], p.yaw + turn)
      for (let i = 0; i < 4; i++) for (const d of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) block(s, at(at(f, [0, 0, 0], d), [k, -k + (i + 0.5) * k / 2, 0]), [0.035, k / 4 - 0.02, k], tinted(hex(0xd2a06a), 0.86 + dice(i * 3 + d) * 0.24), 0.02, STUFF.wood)
      for (const x of sides) for (const z of sides) block(s, at(f, [x * k, 0, z * k]), [0.07, k + 0.03, 0.07], tinted(hex(0xc08a54), 0.9), 0.02, STUFF.wood)
      block(s, at(f, [0, k * 0.55, 0]), [k * 0.94, 0.04, k * 0.94], damp, 0.01)
    }
  }, { solid: true, floor: 'wood', seen: 200 })

  yield
  // And what fell out of pockets, each heap for a reason.
  const lies = (u: number, v: number, all: readonly Lying[]): void => { const p = down(u, v); heap(site, p.x, p.z, all) }
  // Before the bank: a withdrawal.
  lies(9.5, 7, [['coin', 0, 0], ['coin', 0.6, 0.4], ['coin', -0.5, 0.7], ['coin', 1.3, -0.3], ['noteFix', -1.6, 0.2]])
  // Before the saloon: a game that somebody did not like.
  lies(16.4, 4.6, [['die', 0, 0], ['die', 0.5, 0.6], ['coin', -0.7, 0.2], ['cracker', -1, -0.9], ['ringPull', 1.4, -0.4]])
  // Before the hotel: a shirt has lost its buttons in a hurry.
  lies(28.8, 5.6, [['buttonRed', 0, 0], ['buttonBlue', 0.9, 0.5], ['buttonBlue', -0.6, 1], ['clothesPeg', 1.7, -0.6]])
  // At the undertaker's: nails for lids, and no lid.
  lies(22.4, -5.4, [['screw', 0, 0], ['screw', 0.7, 0.3], ['screw', 0.2, -0.6], ['match', -1, 0.5], ['burntMatch', -0.6, -0.8]])
  // On the quay somebody has waited for a ship.
  lies(14.2, -7.4, [['cerealRing', 0, 0], ['cerealRing', 0.5, 0.5], ['cheeseCrumb', -0.7, 0.4], ['penLid', 1.4, -0.4], ['burntMatch', -1.2, -0.6]])
  // Beside the wind wheel somebody has camped, and has had his supper.
  campfire(site, -213.6, 102.6)
  heap(site, -211.4, 102.4, [['cracker', 0, 0], ['cheeseCrumb', 0.7, 0.5], ['cheeseCrumb', -0.5, 0.6], ['ringPull', -1, -0.4]])
  // A wagon has lost something at the bend, and nobody has gone back for it.
  heap(site, -229.6, 94.6, [['nut', 0, 0], ['screw', 0.7, 0.4], ['elasticBand', -0.9, 0.7], ['noteFix', 1.3, -0.8]])
  // Beyond the gate one throws away what one does not need in the west: homework, and the keys nobody uses.
  heap(site, -206.6, 104.6, [['keyEsc', 0, 0], ['pencilStub', 1.2, 0.9], ['rubber', -1, 0.6], ['noteWhy', -0.2, -1.3], ['paperClip', 1.7, -0.5]])
}

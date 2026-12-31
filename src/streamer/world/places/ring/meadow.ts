import { clamp } from '../../../deadwatch/ending/mesh'
import { folderOf } from '../../isle/cursor/state'
import { diceOf } from '../../land/noise'
import { mown } from '../runner/clear'
import type { Actor, Many, Prop, Site, State } from '../../types'
import { BONSAI } from './bonsai'
import { trodden } from './country'
import { buttercup, clock, clover, cornflower, daisy, poppy, straw, tall } from './flowers'
import { GARDEN } from './garden'
import { along, LONG, whereOn } from './road'

// The meadow watches him. Whatever grows here turns its face after him, each a little late in its own way; it holds still while he wobbles, ducks when he falls, throws itself up when he has caught
// himself, lies down where he rolls, and at night it hangs its head. And where the arrow's folder shoots up out of the ground (isle/cursor/chase.ts) all of it is blown flat round that, and stays
// down until it is over: one wants to see how that ends.

/** `at`: where he was just now, a little earlier, and earlier still: each flower looks at one of them. */
interface MeadowMe { at: [x: number, z: number][]; y: number; tick: number; night: number; /** The tick of the last fall, and of the last time he caught himself. */ fell: number; saved: number; held: number
  /** Blown flat round there, since that tick, so far, 0 to 1. */ flat?: { x: number; z: number; tick: number; much: number } | null }
/** So much of the way to him the three of them go in a tick. */
const LAGS = [0.16, 0.055, 0.028] as const
/** Metres within which they look at him: all of it, and not at all. */
const LOOK = [26, 52] as const
const AWAY = 135
/** Metres round the folder in which it lies flat, how far it takes to end, how many metres a tick the gust runs, and in how many ticks it stands again. */
const GUST = { r: 25, ends: 5, runs: 0.9, up: 70 }

interface Plant { x: number; y: number; z: number; yaw: number; size: number; own: number; blade: boolean }
const PROPS: readonly Prop[] = [daisy, poppy, cornflower, buttercup, clover, clock, tall, straw]
const [DAISY, POPPY, CORN, BUTTER, CLOVER, CLOCK, TALL, STRAW] = [0, 1, 2, 3, 4, 5, 6, 7]

/** Along the ring from here to there: what grows, and the more often it is named the more. */
const SORTS: readonly (readonly [to: number, sorts: readonly number[]])[] = [
  [112, [DAISY, DAISY, POPPY, POPPY, CORN, BUTTER, TALL, TALL, TALL]], [250, [POPPY, POPPY, DAISY, STRAW, STRAW, STRAW, STRAW]], [430, [CLOCK, CORN, CLOCK, STRAW, STRAW, STRAW]],
  [600, [CLOVER, CLOVER, DAISY, DAISY, TALL, TALL]], [715, [CORN, CLOVER, DAISY, TALL, TALL, TALL]], [860, [BUTTER, BUTTER, BUTTER, DAISY, TALL, TALL]],
  [960, [CLOCK, POPPY, DAISY, TALL, TALL]], [Infinity, [DAISY, DAISY, POPPY, CORN, BUTTER, TALL, TALL, TALL]],
]
/** Kept free: what stands there already, and what somebody has to see. */
const FREE: readonly (readonly [x: number, z: number, r: number])[] = [
  [0, 181, 12], [-161, 82, 12], [-142, -112, 12], [0, -181, 12], [142, -112, 12], [161, 82, 12], [3, 163, 8], [-168, 25, 8], [-82, -156, 12], [32, -180, 12], [86, -153, 9], [170, 18, 14],
  [138, 111, 6], [97, 158, 6], [62, 150, 8], [38, 186, 12],
  // Both feet of the rainbow, its note, and the sprinkler.
  [-14, 139, 5.5], [-20, 137, 4], [-86, 137.5, 5], [-94, 139, 4], [-15.4, 133, 3], [-49, 131.5, 4],
  [BONSAI.x, BONSAI.z, 6.5],
  // Where the eye goes that follows him onto the rainbow, and off it.
  [-12.5, 153, 5.5], [-97, 141, 8], [-88, 134, 5],
  // And the spectacles and the mug, which somebody has to find (isle/bits/).
  [-52, 151, 4.5], [74, 146, 3], [40, 146, 3],
  ...GARDEN,
]
/** Between the eye with which Big Cheese's own page begins and the last letter of its title (cheese/film.ts): flowers had made CHEES of it. */
const before = (x: number, z: number): boolean => {
  const { s, side } = whereOn(x, z), at = s > LONG / 2 ? s - LONG : s
  return at > -14 && at < 36 && side > -7 && side < 3.5 + (at + 9) * 0.35
}
/** Drifts: metres along the ring, how far to the right of its middle, how long and how deep, how many. Beside the road, and a gap to look through before the next one. */
const DRIFTS: readonly (readonly [s: number, side: number, long: number, deep: number, n: number])[] = [
  [18, 11, 9, 4, 34], [28, -10, 9, 3.5, 30], [58, 11, 12, 4, 40], [100, 10, 9, 5, 34], [112, -10, 7, 3, 20], [150, 10, 10, 4, 34], [176, 10, 7, 4, 22], [216, 13, 6, 3, 14], [262, 10, 12, 4.5, 44], [276, -10, 9, 4, 30],
  [318, 11, 9, 4, 30], [334, -10, 9, 4, 28], [362, 10, 8, 4, 26], [408, 10, 11, 4.5, 38], [418, -10, 8, 4, 24], [486, 10, 11, 4, 36], [508, -10, 9, 4, 30], [562, 10, 11, 4.5, 40], [596, -10, 7, 3.5, 22],
  [618, 10, 9, 4, 28], [664, 10, 9, 4, 28], [672, -10, 7, 4, 18], [722, 10, 9, 4, 30], [736, -10, 9, 4, 30], [768, 10, 12, 4.5, 44], [788, -10, 9, 4, 30], [806, 10, 7, 3.5, 22], [866, -10, 8, 4, 26],
  [872, 10, 8, 4, 24], [908, 10, 7, 3.5, 20], [946, 10, 10, 4.5, 36], [958, -10, 8, 4, 26], [1000, -10, 9, 4, 30], [1006, 11, 7, 4, 20], [1046, 11, 9, 4, 32], [1062, -9.5, 5, 3, 12],
  // Farther back, in the gaps between them.
  [66, -9.5, 8, 2.5, 22], [84, 12, 8, 4, 28], [236, 11, 8, 4, 26], [290, 16, 10, 5, 30], [300, -11, 8, 4, 26], [348, 14, 9, 4, 26], [390, 13, 9, 4, 26], [548, -10, 7, 3, 20], [576, 15, 10, 5, 32], [642, 13, 9, 5, 30], [648, -11, 8, 4, 24],
  [704, 13, 8, 4, 26], [752, 16, 9, 5, 28], [834, 14, 8, 4, 24], [854, 11, 8, 4, 24], [886, 13, 8, 4, 26], [894, -10.5, 7, 3.5, 20], [922, 12, 9, 4, 28], [930, -11, 8, 4, 26], [972, 12, 8, 4, 26], [974, -10.5, 8, 3.5, 24], [1022, 12, 6, 3, 16],
  [374, -10, 7, 3, 20], [856, -12.5, 8, 4, 28], [1050, -12, 8, 3.5, 24],
]

/** Meadows away from the ring road, where the lawn would be bald: middle, half how wide and how deep, how many, and what. */
const FIELDS: readonly (readonly [x: number, z: number, rx: number, rz: number, n: number, sorts: readonly number[]])[] = [
  // Round the sprinkler, where there is water: whoever comes over the rainbow has all of them under him.
  [-30, 143, 9, 6, 44, [DAISY, DAISY, POPPY, CORN, TALL]], [-51, 146, 10, 6, 52, [POPPY, POPPY, DAISY, TALL]], [-39, 122, 11, 6, 52, [DAISY, DAISY, BUTTER, CORN, TALL]], [-64, 121, 11, 7, 50, [CORN, POPPY, DAISY, TALL]],
  [-78, 126, 7, 5, 26, [BUTTER, DAISY, TALL]],
  // And behind it, where the eye looks that goes with him.
  [-52, 109, 14, 7, 64, [DAISY, POPPY, POPPY, CORN, TALL]], [-73, 111, 9, 7, 44, [BUTTER, DAISY, TALL]], [-33, 108, 9, 5, 38, [CORN, DAISY, BUTTER, TALL]],
  // On both sides of the road to the mountain.
  [-20, 113, 7, 6, 34, [BUTTER, DAISY, TALL]], [5, 143, 5, 8, 34, [DAISY, POPPY, TALL]], [12, 118, 7, 8, 38, [BUTTER, CLOVER, TALL]],
  [47, 128, 12, 7, 52, [POPPY, DAISY, DAISY, TALL, TALL]], [82, 122, 13, 8, 52, [CORN, DAISY, TALL, TALL]], [44, 108, 10, 5, 30, [CLOVER, BUTTER, TALL]],
  [-124, 44, 13, 12, 60, [STRAW, STRAW, POPPY, DAISY]], [-130, 4, 12, 11, 50, [STRAW, STRAW, CLOCK, CORN]], [-118, -72, 11, 9, 44, [STRAW, CLOCK, CORN]], [-78, -128, 13, 8, 46, [TALL, CLOVER, DAISY]],
  [-32, -140, 16, 9, 58, [TALL, CLOVER, CLOVER, DAISY]], [30, -138, 16, 9, 54, [TALL, CLOVER, DAISY]], [92, -122, 11, 8, 40, [TALL, CORN, CLOVER]], [128, -70, 11, 10, 48, [BUTTER, BUTTER, TALL, TALL]],
  [140, -22, 10, 13, 56, [BUTTER, DAISY, TALL, TALL]], [138, 32, 10, 13, 52, [TALL, TALL, CLOCK, POPPY]], [112, 82, 10, 9, 44, [POPPY, DAISY, TALL, TALL]],
]
/** Where all of it stands, by its kind. */
function* sown(site: Site): Generator<void, Plant[][], void> {
  const out: Plant[][] = PROPS.map(() => []), dice = diceOf('ring meadow')
  // By the square metre: whoever is sown asks his neighbours only.
  const there = new Map<number, Plant[]>(), cell = (x: number, z: number): number => (Math.floor(x) + 400) * 1000 + Math.floor(z) + 400
  const crowded = (x: number, z: number, blade: boolean): boolean => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of there.get(cell(x + i, z + j)) ?? []) if (Math.hypot(o.x - x, o.z - z) < (blade || o.blade ? 0.55 : 0.95)) return true
    return false
  }
  const bell = (): number => (dice() + dice() + dice()) * (2 / 3) - 1
  // A drift is mostly of one sort, with another one in it.
  // No two alike: some are of one sort alone, some stand high over the road and some are a carpet.
  const sow = (n: number, sorts: readonly number[], where: () => { x: number; z: number; yaw: number }): void => {
    const one = dice() < 0.4, grows = [0.62, 0.8, 1, 1.12, 1.42][Math.floor(dice() * 5)]!, most = sorts[Math.floor(dice() * sorts.length)]!, some = one ? most : sorts[Math.floor(dice() * sorts.length)]!
    for (let i = 0, tries = 0; i < n && tries < n * 6; tries++) {
      const p = where(), roll = dice(), k = roll < (one ? 0.86 : 0.4) ? most : roll < 0.62 ? some : sorts[Math.floor(dice() * sorts.length)]!, blade = k >= TALL
      if (crowded(p.x, p.z, blade) || site.road(p.x, p.z) < 1 || before(p.x, p.z) || FREE.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r) || trodden(p.x, p.z) || mown(p.x, p.z, 1)) continue
      const plant: Plant = { x: p.x, y: site.land(p.x, p.z) - 0.04, z: p.z, yaw: p.yaw + (dice() - 0.5) * 1.6, size: ((blade ? 0.75 : 0.72) + dice() * 0.45) * grows, own: dice(), blade }
      const at = cell(p.x, p.z)
      there.set(at, [...(there.get(at) ?? []), plant])
      out[k]!.push(plant)
      i++
    }
  }
  for (const [s, side, long, deep, n] of DRIFTS) {
    sow(n, SORTS.find(([to]) => s <= to)![1], () => {
      const p = along(s + bell() * long, side + bell() * deep * Math.sign(side))
      return { ...p, yaw: p.yaw + Math.sign(side) * (Math.PI / 2) }
    })
    yield
  }
  // Out there they look towards the sea, where the sun stands.
  for (const [x, z, rx, rz, n, sorts] of FIELDS) {
    sow(n, sorts, () => ({ x: x + bell() * rx, z: z + bell() * rz, yaw: Math.atan2(-z, x) }))
    yield
  }
  return out
}

export function* meadow(site: Site): Generator<void, void, void> {
  const beds = yield* sown(site), frames = beds.map((b) => new Float32Array(b.length * 12)), names = beds.map((b) => new Int32Array(b.length))
  /** What he was last asked for: eight hundred flowers sway every other tick, and nobody sees the difference. */
  let shown: { by: MeadowMe; tick: number; out: Many[] } | null = null
  const me: Actor<MeadowMe> = {
    id: 'meadow', at: [0, 5, 0], wakes: 400, seen: 400,
    begin: () => ({ at: LAGS.map(() => [0, 0]), y: 0, tick: 0, night: 0, fell: -1e6, saved: -1e6, held: 0 }),
    step(m, s: State) {
      const at = s.fall ? s.fall.him.at : s.ride.at
      m.at = m.at.map(([x, z], i) => {
        const far = Math.hypot(at[0] - x, at[2] - z) > 60, k = far ? 1 : LAGS[i]!
        return [x + (at[0] - x) * k, z + (at[2] - z) * k]
      })
      m.y = at[1]
      m.tick = s.tick
      m.night = s.night ?? 0
      const danger = s.ride.kind === 'wheel' && !s.fall ? s.ride.danger : 0
      m.held += (danger - m.held) * 0.2
      const folder = folderOf(s)
      // Its middle is a little before the folder: there he stands, and beside that whoever looks.
      if (folder) {
        const [x, z] = [folder.at[0] + Math.cos(folder.yaw) * 6, folder.at[2] - Math.sin(folder.yaw) * 6]
        m.flat = m.flat?.x === x && m.flat.z === z ? { ...m.flat, much: 1 } : { x, z, tick: s.tick, much: 1 }
      } else if (m.flat) m.flat = m.flat.much > 0 ? { ...m.flat, much: m.flat.much - 1 / GUST.up } : null
      for (const { kind, tick } of s.moments) if (tick === s.tick) {
        if (kind === 'fall') m.fell = tick
        if (kind === 'save') m.saved = tick
      }
    },
    draw() {},
    copies(m) {
      const since = shown?.by === m ? m.tick - shown.tick : -1
      if (shown && (since === 0 || since === 1)) return shown.out
      const t = m.tick / 60, [now, , old] = m.at as [[number, number], [number, number], [number, number]], out: Many[] = []
      const gust = 1 - 0.75 * m.held, glad = m.tick - m.saved, sad = clamp(1 - (m.tick - m.fell) / 110) * clamp((m.tick - m.fell) / 8)
      for (const [k, bed] of beds.entries()) {
        const d = frames[k]!, who = names[k]!
        let n = 0
        for (const [j, p] of bed.entries()) {
          const dx = p.x - now[0], dz = p.z - now[1], far = Math.sqrt(dx * dx + dz * dz)
          if (far > AWAY) continue
          // Away from the line he has just come along.
          const lx = now[0] - old[0], lz = now[1] - old[1], l2 = lx * lx + lz * lz, u = l2 > 0.01 ? clamp(((p.x - old[0]) * lx + (p.z - old[1]) * lz) / l2) : 1
          let ox = p.x - old[0] - lx * u, oz = p.z - old[1] - lz * u
          const off = Math.sqrt(ox * ox + oz * oz) || 1, down = m.y < p.y + 2.5 ? clamp((2.3 - off) / 1.5) * (0.25 + 0.75 * u) : 0
          ox /= off
          oz /= off
          let yaw = p.yaw, bend = 0
          if (!p.blade) {
            const [ex, ez] = m.at[Math.floor(p.own * 3)]!, sees = clamp((LOOK[1] - far) / (LOOK[1] - LOOK[0])) * (1 - m.night) * (0.35 + 0.65 * clamp((far - 1.2) / 2))
            const want = Math.atan2(p.z - ez, ex - p.x), turn = Math.atan2(Math.sin(want - p.yaw), Math.cos(want - p.yaw))
            yaw += turn * sees * sees * (3 - 2 * sees)
            // They lean towards him to see better, hang their heads at night, and cannot look when he falls.
            bend = 0.1 * sees + 0.5 * m.night + 0.55 * sad * sees
          }
          const c = Math.cos(yaw), n_ = Math.sin(yaw)
          // The wind, one wave after the other over all of it.
          const wave = Math.sin(t * 1.5 - p.x * 0.11 - p.z * 0.07 + p.own * 1.2), sway = (0.05 + 0.045 * wave + 0.02 * Math.sin(t * 3.1 + p.own * 40)) * gust
          let yx = 0.84 * sway + c * bend + ox * down * 1.5, yz = 0.54 * sway - n_ * bend + oz * down * 1.5, yy = 1, lies = 0
          if (m.flat) {
            const fx = p.x - m.flat.x, fz = p.z - m.flat.z, r = Math.sqrt(fx * fx + fz * fz) || 1, since = (m.tick - m.flat.tick) * GUST.runs - r
            // The gust runs outwards; and they get up again one after the other.
            lies = clamp((GUST.r + GUST.ends - r) / GUST.ends) * clamp(since / 6) * clamp(m.flat.much * 2 - p.own)
            lies *= lies * (3 - 2 * lies)
            const tears = lies * (3.4 + 0.25 * Math.sin(t * 9 + p.own * 30))
            yx += (fx / r) * tears
            yz += (fz / r) * tears
          }
          const l = 1 / Math.sqrt(yx * yx + yz * yz + yy * yy)
          yx *= l; yy *= l; yz *= l
          // It stands on its stem: its face goes round that.
          const a = c * yx - n_ * yz
          let xx = c - yx * a, xy = -yy * a, xz = -n_ - yz * a
          const e = 1 / Math.sqrt(xx * xx + xy * xy + xz * xz)
          xx *= e; xy *= e; xz *= e
          const hop = glad < 40 && far < LOOK[1] ? Math.max(0, Math.sin(clamp((glad - p.own * 14) / 24) * Math.PI)) * 0.22 : 0
          const w = p.size * (1 - hop * 0.3 - 0.4 * lies), h = p.size * (1 + hop * (1 - lies) - 0.14 * sad * +!p.blade - 0.4 * lies)
          // Only those near him are in the list: without a name the one that was out of his way was another one with every step (a stranger among the poppies, 2026-12-31).
          who[n] = j
          const i = n++ * 12
          d[i] = p.x; d[i + 1] = p.y - 0.3 * lies; d[i + 2] = p.z
          d[i + 3] = xx * w; d[i + 4] = xy * w; d[i + 5] = xz * w
          d[i + 6] = yx * h; d[i + 7] = yy * h; d[i + 8] = yz * h
          d[i + 9] = (xy * yz - xz * yy) * w; d[i + 10] = (xz * yx - xx * yz) * w; d[i + 11] = (xx * yy - xy * yx) * w
        }
        if (n) out.push({ prop: PROPS[k]!, at: d, n, who })
      }
      shown = { by: m, tick: m.tick, out: out.map((o) => ({ ...o, same: true })) }
      return out
    },
  }
  site.actor(me)
}

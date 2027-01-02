import { add, atIn, clamp, cross, dice, dot, FLOATS, mul, Sink, stamp, sub, turned, unit, within, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import { figure, show } from '../cast/craft/figure'
import { fleshed } from '../cast/craft/flesh'
import { wisp } from '../isle/pocket/smoke'
import { hatOf, LANDS } from '../hero/hats'
import { towerOf } from '../isle/tower'
import { lastSaid, say } from '../ride/moments'
import type { Actor, Cone, HatSpot, Site, State } from '../types'
import { nothing, type Sown } from './flora/sown'
import './hats/index'
import { living } from './hats/live'
import { blade, hilly, leafy } from './hats/make'
import { lightAt } from './hours'

// Where the hats of the alp lie: each where it would lie, by itself, half in the moss, in a ray of the sun. Nothing turns there, nothing hangs in the air, no star, no arrow. One finds it because it shines a little from within when one comes near. He rolls over it, and it is on his head as if he had
// always had it: a leaf turns over, a note sounds (each a step higher than the last: noise/moments.ts).
//
//   { hat: 'husk', at: [-233, -27], yaw: 0.2, tips: [0.05, -0.55] }      a line of LIE: it has tipped over, and its chestnut looks at the path
//
// A place that is built may want its own somewhere else: change its line in LIE.

export interface Lies {
  hat: string
  at: readonly [x: number, z: number]
  /** On something and not on the land: how high that is there. Only who stands up there gets it. */
  y?: number
  /** Which way it is turned, and how it has tipped over: nodding, and to the side. On the land yaw 0 looks at the path, for from there one sees it: with its chestnut, its mouth, its door. */
  yaw?: number
  tips?: readonly [pitch: number, roll: number]
  /** So far in the moss, or over it, in metres. */
  deep?: number
  /** The leaf beside it: of an oak, a birch, or none where none could have come. */
  leaf?: 'dry' | 'green' | null
}
/** All eighteen, and who left them there. */
export const LIE: readonly Lies[] = [
  // The yard: she had been mending on the bench. Out of a full basket a strawberry falls. Somebody has eaten his bread on the balcony and gone when it began to rain.
  // (What lies on the yard's path he wears on most of the ride: something red, which one knows at the size of a stamp. The walnut had been brown on a brown mouse: the lead, 2027-01-01.)
  { hat: 'thimble', at: [-20.4, 54.3], y: 29.46, yaw: 0.8, tips: [0.06, 1.69], deep: 0.01, leaf: null },
  { hat: 'strawberry', at: [39, 97], yaw: 2.2, tips: [0.62, 0.25], deep: 0.05, leaf: 'green' },
  { hat: 'gruyere', at: [12.6, 52], y: 46.05, yaw: 0.9, tips: [0, 1.57], deep: 0, leaf: null },
  // The ridge, out over the clouds: a jackdaw has carried it up, and then it was too large for her nest.
  { hat: 'felt', at: [0, 60.6], y: 89.6, yaw: 2.5, tips: [0.06, 0.1], deep: 0.01, leaf: null },
  // The edge: they had sat here with a bottle, and looked.
  { hat: 'cork', at: [6.5, 192.5], yaw: 0.25, tips: [1.56, 0.1], deep: 0.06, leaf: 'green' },
  { hat: 'daisies', at: [1, 149], yaw: 0, tips: [0.1, -0.16], deep: 0, leaf: null },
  // The garden; the walnuts are from the winter.
  { hat: 'tulip', at: [94.5, 141], yaw: 0.4, tips: [0.7, -0.75], deep: 0.05, leaf: 'green' },
  { hat: 'walnut', at: [131, 167], yaw: 0.3, tips: [0.16, -0.12], deep: 0.06, leaf: 'dry' },
  { hat: 'peapod', at: [191, 153], yaw: 0.28, tips: [0.1, 0], deep: 0.05, leaf: 'green' },
  { hat: 'snail', at: [229, 67], yaw: 1.47, tips: [0.1, -0.12], deep: 0.05, leaf: 'green' },
  // Along the brook, and up to the rocks.
  { hat: 'bluebell', at: [172.5, -59], yaw: 0.2, tips: [0.25, -0.3], deep: 0.02, leaf: 'green' },
  { hat: 'pinecone', at: [141, -305.5], yaw: 0.25, tips: [1.3, 0.1], deep: 0.08, leaf: 'dry' },
  // The high meadow: the calf had it round her neck in the evening, and not in the morning. The clock stands as it has grown.
  { hat: 'cowbell', at: [-55, -195], yaw: -0.45, tips: [0.1, 1.22], deep: 0.05, leaf: 'green' },
  { hat: 'clock', at: [-24, -185], yaw: 0, tips: [0.05, 0.06], deep: 0.05, leaf: 'green' },
  // Where the wood begins.
  { hat: 'agaric', at: [-161.5, -177], yaw: 0.4, tips: [0.1, -0.12], deep: 0.12, leaf: 'dry' },
  { hat: 'acorn', at: [-203, -139], yaw: 0.5, tips: [0.3, 0.4], deep: 0.03, leaf: 'dry' },
  // Under the tree, and by the hens.
  { hat: 'husk', at: [-233, -27], yaw: 0.2, tips: [0.05, -0.55], deep: 0.05, leaf: 'dry' },
  { hat: 'egg', at: [-153.5, 159], yaw: 0.4, tips: [0.2, 2.75], deep: 0.05, leaf: 'dry' },
]
/** What grows there: next to nothing under its cushion of moss, and round that short grass that lets one see it from the path, for the high would swallow it. */
export const CLEAR: readonly Sown[] = LIE.filter((l) => l.y === undefined).flatMap(({ at: [x, z] }): Sown[] => [{ at: [x, z], size: 6.2, soft: 2.6, grass: 0.36, thick: 0.4, flowers: 0.05, damp: 0.1 }, nothing(x, z, 1.35)])

/** From so near it begins to shine, and is at its brightest where he could touch it. */
const NEAR = 13, WARM: V3 = [2.1, 1.5, 0.78], SEEN = 120
interface Me { /** Since when what lay here is his, and what that was. */ took: number; what: string; /** How brightly it shines from within, 0 to 1. */ glows: number }
/** One leaf, a hand long for him. It lies beside it, and when the hat goes it turns over. */
const leafOf = (id: string, paints: { a: number; b: number }) => figure({
  id: `alp leaf ${id}`, cell: 0.05, reach: 0.8, easy: 1, bones: { leaf: [0, 0, 0] }, paints: { ...paints, stalk: 0x7a5c36 },
  skins: [
    { stuff: 'greens', paint: ['a', 'b'], worn: 0.05, patch: (p) => 1.3 - 1.2 * Math.abs(p[0]) - 0.5 * Math.abs(Math.sin(p[0] * 9 + 4 * Math.abs(p[2]))), seam: (p) => Math.min(Math.abs(p[2]), 0.012 + Math.abs(Math.sin((p[0] - Math.abs(p[2]) * 0.8) * 17)) * 0.05),
      warp: ([x, y, z]) => [x, y + 0.22 * z * z + 0.05 * Math.sin(x * 5) + (id === 'dry' ? 0.03 * Math.sin(x * 23 + z * 9) : 0), z * (id === 'dry' ? 1 + 0.24 * Math.sin(x * 25) : 1)], line: { ...blade([[-0.45, 0, 0], [-0.1, 0.05, 0], [0.25, 0.06, 0], [0.6, 0.0, 0]], 0, 0.27, leafy, 0.008, 22, 6) } },
    { stuff: 'greens', paint: 'stalk', worn: 1, line: { path: (t) => [-0.42 - 0.24 * t, 0.02 + 0.05 * t * t, 0.03 * t], r: 0.014, steps: 4, sides: 5 } },
  ],
})
const LEAVES = { dry: leafOf('dry', { a: 0xa8692f, b: 0x7a4620 }), green: leafOf('green', { a: 0x7ea23c, b: 0xb7b04a }) }
/** A cushion of star moss, as broad as he is high: a soft heap, and on it hundreds of small stars that let the sun through. */
const HEAP = 0.3, heap = (r: number, a: number): number => HEAP * Math.max(0, 1 - (r / (1.25 + 0.16 * Math.sin(a * 3 + 1) + 0.07 * Math.sin(a * 7))) ** 2) ** 0.8 + 0.035 * hilly(3 * r * Math.cos(a), 0, 3 * r * Math.sin(a), 4)
const STARS = Array.from({ length: 340 }, (_, i) => { const r = 1.24 * Math.sqrt((i + 0.5) / 340), a = i * 2.39996 + 0.4 * dice(i); return { r, a, n: i } })
const MOSS = figure({
  id: 'alp moss', cell: 0.08, reach: 1.5, easy: 1, bones: { heap: [0, 0, 0] }, paints: { deep: 0x3f5a1c, green: 0x7fa02e, lime: 0xb4c456 },
  skins: [
    { stuff: 'greens', paint: ['deep', 'green'], worn: 1, patch: (p) => 1.1 - 2.2 * p[1], warp: ([x, , z]) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); return [x, heap(r, a) - 0.05, z] }, lathe: { at: [0, 0, 0], axis: [0, 1, 0], sides: 30, rows: [[0, 1.42], [0.1, 1.2], [0.2, 0.95], [0.3, 0.65], [0.4, 0.35], [0.5, 0]] } },
    ...[0, 1].map((half) => ({
      stuff: 'greens', paint: ['green', 'lime'], worn: 0.1, patch: (p: V3) => 0.75 + 0.8 * hilly(p[0] * 3, 1, p[2] * 3), near: half as 1,
      folds: { faces: STARS.filter(({ n }) => n % 2 === half).flatMap(({ r, a, n }) => { const o: V3 = [r * Math.cos(a), heap(r, a) - 0.04, r * Math.sin(a)], high = 0.1 + 0.07 * dice(n + 3); return [0, 1, 2, 3, 4].map((k): readonly [V3, V3, V3] => { const b = (k / 5) * 6.283 + n, c = Math.cos(b), q = Math.sin(b), w = 0.016, l = 0.055 + 0.03 * dice(n * 5 + k); return [[o[0] - q * w, o[1], o[2] + c * w], [o[0] + q * w, o[1], o[2] - c * w], [o[0] + c * l, o[1] + high, o[2] + q * l]] }) }) },
    } as const)),
  ],
})
/** Ticks in which it turns. */
const TURNS = 46

const parts = new Map<string, Sink>()
/** One of its kind as it lies there; and brighter by so much, in few steps, so that none has to be drawn anew in every picture. */
function partOf(hat: string, bright = 0): Sink {
  const step = Math.round(bright * 6), key = `${hat} ${step}`
  let p = parts.get(key)
  if (!p) {
    parts.set(key, (p = new Sink()))
    hatOf(hat).draw(p, 0, step ? { blaze: 1 + 0.13 * (step / 6) } : {})
  }
  return p
}

export function lost(site: Site, l: Lies): void {
  const [x, z] = l.at, y = l.y ?? site.land(x, z), at: V3 = [x, y, z], [pitch, roll] = l.tips ?? [0, 0], n = dice(x + z * 3)
  const spot: HatSpot = { hat: l.hat, at, climb: l.y !== undefined }
  site.hat(spot)
  const moss = l.y === undefined, slopes = (dx: number, dz: number): number => (moss ? (site.land(x - dx, z - dz) - site.land(x + dx, z + dz)) / 2.4 : 0)
  // It and its cushion lie as the land does.
  const up = unit([slopes(1.2, 0), 1, slopes(0, 1.2)]), east = unit(add([1, 0, 0], up, -up[0])), bed: Frame = { o: at, x: east, y: up, z: cross(east, up) }, 
    nearer = (dx: number, dz: number): number => site.road(x - dx, z - dz) - site.road(x + dx, z + dz), faces = moss ? -Math.atan2(nearer(0, 1.5), nearer(1.5, 0)) : 0, lies = within(bed, turned([0, 0, 0], faces + (l.yaw ?? 0), pitch, roll))
  const sets = new Map<string, Frame>()
  /** It lies on whatever of it is lowest as it is tipped over: found when somebody first sees it. What he has laid down here himself stands there, a little askew. */
  const frame = (id: string): Frame => {
    let set = sets.get(id)
    if (set) return set
    const own = id === l.hat ? lies : within(bed, turned([0, 0, 0], faces + n * 4, 0.1, -0.14)), s = fleshed(partOf(id), 0)
    let low = Infinity
    for (let i = 0; i < s.n; i += FLOATS) low = Math.min(low, dot(up, add(add(mul(own.x, s.data[i]!), own.y, s.data[i + 1]!), own.z, s.data[i + 2]!)))
    sets.set(id, (set = { ...own, o: add(at, up, -low - (l.deep ?? 0.04) + (moss ? HEAP - 0.03 : 0)) }))
    return set
  }
  /** What lies here now. */
  const here = (m: Me, s: State): string | null => s.laid?.[l.hat]?.hat ?? (m.took || s.found.includes(l.hat) ? null : l.hat)
  const side = (moss ? 1.25 : 0.7) + 0.25 * n, a = n * 6.28, lx = x + Math.cos(a) * side, lz = z + Math.sin(a) * side, leafAt: V3 = [lx, l.y ?? site.land(lx, lz), lz]
  const me: Actor<Me> = {
    id: `alp.hat.${l.hat}`, at, wakes: 140, seen: SEEN,
    begin: () => ({ took: 0, what: l.hat, glows: 0 }),
    lure: (m, s) => (m.took || s.found.includes(l.hat) ? null : at),
    step(m, s) {
      // He may have had it for days: then nobody has seen him take it now.
      const now = lastSaid(s, 'hat')
      if (now && now.tick !== m.took && s.tick - now.tick < 3 && Math.hypot(now.at[0] - at[0], now.at[1] - at[1], now.at[2] - at[2]) < 0.01) {
        Object.assign(m, { took: now.tick, what: now.what!, glows: 1 } satisfies Partial<Me>)
        say(s, 'turns', 1, at, 0.7)
      }
      const him = s.fall?.him.at ?? s.ride.at, far = Math.hypot(him[0] - at[0], him[1] - at[1], him[2] - at[2])
      m.glows += ((here(m, s) && !s.laid?.[l.hat]?.near ? clamp((NEAR - far) / (NEAR - 3)) : 0) - m.glows) * 0.06
    },
    // The ray of sun it lies in: by day a little more of it than round about; when he is near all the more, and by night only then.
    lights(m, s) {
      if (!here(m, s)) return []
      const day = 1 - (s.night ?? 0), k = 0.08 * day + 0.34 * m.glows
      return [{ at, r: 1.25, high: 4.2, hue: mul(WARM, k), air: 0, rises: true } satisfies Cone]
    },
    draw(m, sink, s, shot) {
      const since = m.took > 0 ? s.tick - m.took : -1, lie = here(m, s), laid = s.laid?.[l.hat], comes = laid ? clamp((s.tick - laid.tick) / LANDS) : 1
      if (moss) show(sink, MOSS, { heap: within(bed, turned([0, 0, 0], n * 6)) })
      if (l.leaf) {
        // It turns over once, as if somebody had breathed on it, and lies on its other side.
        const u = since < 0 ? +s.found.includes(l.hat) : clamp((since - 3) / TURNS), over = u * u * (3 - 2 * u), g = turned(add(leafAt, [0.5 * over * Math.cos(a), 0.035 + 0.55 * Math.sin(Math.PI * u), 0.5 * over * Math.sin(a)]), n * 9 + 0.5 * over, 0.1, 0.06 + Math.PI * over)
        if (Math.hypot(at[0] - shot.at[0], at[2] - shot.at[2]) < 60) show(sink, LEAVES[l.leaf], { leaf: g })
      }
      if (since >= 0 && since < LANDS) flies(sink, s, m.what, frame(m.what), since / LANDS, false)
      if (!lie) return
      if (comes < 1) return flies(sink, s, lie, frame(lie), 1 - comes, true)
      const breath = m.glows * (0.8 + 0.2 * Math.sin(s.tick * 0.07)), f = frame(lie)
      stamp(sink, partOf(lie, breath), f)
      sunray(s, atIn(f, [0, hatOf(lie).tall * 0.5, 0]), n)
    },
  }
  site.actor(me)
}
/** Two strokes of light with dust in them, as they fall through leaves: from the sun, wherever that stands, to the thing. */
function sunray(s: State, to: V3, n: number): void {
  const hour = (s.game as { hour?: number } | undefined)?.hour ?? 0, light = lightAt(hour).light, day = 1 - (s.night ?? 0)
  if (day < 0.1 || !light?.sun) return
  const sun = unit(light.sun as V3), up: V3 = unit(add(sun, [0, 0.35, 0])), t = s.tick / 60
  for (let i = 0; i < 3; i++) {
    const long = 2.3 + 0.8 * dice(n * 9 + i), off = turned([0, 0, 0], n * 6 + i * 2.1), o = add(add(to, up, long * 0.86), off.x, 0.28 * (i - 1) + 0.05 * Math.sin(t * 0.5 + i))
    wisp(o, mul(up, long), 0.2 + 0.1 * i, [1, 0.88, 0.62], 0.085 * day * (0.75 + 0.25 * Math.sin(t * 0.8 + i * 2 + n * 5)))
  }
}
/** From where it lay up onto the others: it turns once, and slows down before it sits. And `down`, the other way round, from under them. */
function flies(sink: Sink, s: State, hat: string, from: Frame, u: number, down: boolean): void {
  const all = towerOf(s), top = (down ? all[0] : all[s.hats.indexOf(hat)]) ?? all.at(-1)!, k = u * u * (3 - 2 * u), o: V3 = add(add(from.o, sub(top.o, from.o), k), [0, 1, 0], (down ? 0.5 : 1.5) * 4 * u * (1 - u))
  // Down it slips out to one side of him, and not through his face.
  const aside = down ? Math.sin(Math.PI * u) * 1.5 : 0, f = within({ ...top, o: add(o, top.z, aside) }, turned([0, 0, 0], (1 - k) * 5.2, (1 - k) * 0.5, (1 - k) * -0.4))
  stamp(sink, partOf(hat, 1 - k), f)
}

/** All of it: for the place that is everywhere (places/index.ts). */
export function hats(site: Site): void {
  site.actor(living)
  for (const l of LIE) lost(site, l)
}

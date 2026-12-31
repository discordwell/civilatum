import type { State, V3, World } from '../../types'
import { clamp, rise } from '../../land/noise'
import { heightAt } from '../../solid'
import { chance } from '../band'
import type { Hearing } from '../ear'
import type { Held, Mixer } from '../mixer'
import { bed, type AlpBed } from './beds'
import { clank } from './bells'
import { voice, VOICES, type AlpVoice } from './cast'
import { countryAt, gustAt, placed, side, waterAt, type Country, type Placed } from './where'

// The air of the alp: what one hears there when nobody plays. Some of it goes on for ever (beds.ts), the wind above all, which is the one that goes through the grass; and now and then somebody says something from where he is (CALLERS). Everything comes from its own side, and
// nothing by the clock but the mill.

/** Seconds a bed takes to come and to go. */
const SOFT = 0.35
/** What of the day belongs to whom, by the hour (alp/hours.ts). */
const HOURS = { warm: (h: number) => rise(0.12, 0.33, h) * (1 - rise(0.62, 0.74, h)), day: (h: number) => 1 - rise(0.6, 0.7, h), night: (h: number) => rise(0.68, 0.84, h), dawn: (h: number) => 1 - rise(0.08, 0.2, h) }

interface Call { who: AlpVoice | 'clank'; /** Seconds after the first. */ after: number; take: number; gain?: number; rate?: number; /** Where it is by the time it is over: whoever flies past. */ off?: V3 }
/** Somebody who says something now and then. As soon as he is there himself (`own`: the id of an actor), he says it himself, and this one is silent. */
interface Caller {
  id: string
  every: readonly [least: number, most: number]
  own?: RegExp
  /** How much one hears of him now, 0 to 1: the hour, the country. */
  now(h: number, c: Country, me: V3): number
  at(me: V3, dice: (n: number) => number, w: World): V3
  says(dice: (n: number) => number): Call[]
  echo?: number
  far?: number
}
const near = (a: V3, x: number, z: number, r: number): number => 1 - rise(r * 0.6, r, Math.hypot(a[0] - x, a[2] - z))
const row = (n: number, one: (i: number) => Call): Call[] => Array.from({ length: n }, (_, i) => one(i))
/** Where a bell hangs there is what it hangs on: the pipe of the trough, the hives, the wheel of the mill, the hens' roof (alp/bells.ts). Until somebody has hung it: about here. */
const HANGS: Readonly<Record<string, V3>> = { yard: [-34, 30, 78], hives: [-150, 56, 4], mill: [213, 58, -57], hens: [-150, 52, 92], greg: [4, 88, -208] }
const hangs = (w: World, id: string): V3 => w.actors.find((a) => a.id === `bell.${id}`)?.at ?? HANGS[id]!
const round = (me: V3, a: number, r: number, up: number): V3 => [me[0] + Math.cos(a) * r, me[1] + up, me[2] + Math.sin(a) * r]

const CALLERS: readonly Caller[] = [
  // Two of them, so high that one never finds them. She sings for half a minute, and the next breath is another song.
  ...([[-30, 150, -170, 0], [90, 95, 60, 7]] as const).map(([x, y, z, n]): Caller => ({
    id: `lark.${n}`, own: /lark/, every: [7, 24], now: (h, c) => HOURS.day(h) * c.larks, far: 1.1,
    at: (_me, d) => [x + 50 * (d(1) - 0.5), y, z + 50 * (d(2) - 0.5)],
    says: (d) => { let [after, take] = [0, Math.floor(d(3) * 18)]; return row(34 + Math.floor(d(4) * 40), (i) => { if (d(10 + i) < 0.55) take = Math.floor(d(90 + i) * 18); const c: Call = { who: 'lark', after, take, gain: 0.6 + 0.4 * d(200 + i), rate: 0.94 + 0.12 * d(300 + i) }; after += voice('lark', take).length / 44100 + 0.02 + (d(400 + i) < 0.06 ? 0.35 : 0.05 * d(500 + i)); return c }) },
  })),
  { id: 'cuckoo', own: /cuckoo/, every: [34, 80], now: (h, c) => HOURS.day(h) * Math.max(0.35, c.spruces), echo: 0.5, at: () => [-262, 118, -296], says: (d) => row(3 + Math.floor(4 * d(3)), (i) => ({ who: 'cuckoo', after: 1.18 * i, take: 0, rate: 1 - 0.002 * i })) },
  // Other people's cows, on another alp: she lifts her head, and another one does.
  { id: 'cows', every: [11, 32], now: (h) => 0.9 - 0.6 * HOURS.night(h), far: 1, echo: 0.25, at: (me, d) => round(me, 0.6 + 5 * d(1), 190, -40), says: (d) => { let after = 0; const n = Math.floor(d(5) * 5); return row(3 + Math.floor(6 * d(3)), (i) => { const c: Call = { who: 'clank', after, take: d(10 + i) < 0.7 ? n : (n + 2) % 5, gain: 0.9 * (0.5 + 0.5 * d(20 + i)) }; after += 0.28 + 1.1 * d(30 + i) ** 2; return c }) } },
  { id: 'cock', own: /cock/, every: [26, 60], now: (h, _c, me) => Math.max(HOURS.dawn(h), HOURS.day(h) * near(me, -152, 100, 110)), echo: 0.4, at: (_, _d, w) => hangs(w, 'hens'), says: (d) => row(1, () => ({ who: 'cock', after: 0, take: Math.floor(d(3) * 2) })) },
  { id: 'hens', own: /hen/, every: [1.2, 4.5], now: (h, _c, me) => HOURS.day(h) * near(me, -152, 100, 150), at: (_, d) => [-152 + 60 * (d(1) - 0.5), 26, 104 + 40 * (d(2) - 0.5)], says: (d) => (d(3) < 0.25 ? row(1, () => ({ who: 'croons', after: 0, take: Math.floor(d(4) * 3), gain: 1.5 })) : d(3) < 0.36 ? row(1, () => ({ who: 'bucks', after: 0, take: Math.floor(d(4) * 3), gain: 1.4 })) : row(2 + Math.floor(6 * d(5)), (i) => ({ who: 'cluck', after: 0.21 * i + 0.06 * d(6 + i), take: Math.floor(d(9 + i) * 6), gain: 1.15 }))) },
  { id: 'swallows', own: /swallow/, every: [3, 11], now: (h, _c, me) => HOURS.day(h) * near(me, 0, 0, 150), at: (_, d) => { const a = 6.28 * d(1); return [62 * Math.cos(a), 58 + 16 * d(2), 62 * Math.sin(a)] }, says: (d) => row(1, () => ({ who: 'swallow', after: 0, take: Math.floor(d(3) * 4), off: [40 * (d(4) - 0.5), 0, 40 * (d(5) - 0.5)] })) },
  { id: 'jackdaws', own: /jackdaw/, every: [24, 70], now: (h, c) => HOURS.day(h) * Math.max(0.5, c.room), echo: 0.5, at: (me, d) => round(me, 6.28 * d(1), 55 + 50 * d(2), 34), says: (d) => row(1 + Math.floor(3 * d(3)), (i) => ({ who: 'jackdaw', after: 0.55 * i + 0.3 * d(5 + i), take: Math.floor(d(9 + i) * 4), gain: 0.8 })) },
  // She knows where she is going, and he is not on the way there.
  { id: 'bee', every: [3, 12], now: (h, c) => HOURS.warm(Math.max(h, 0.2)) * c.bees, at: (me, d) => round(me, 6.28 * d(1), 7 + 4 * d(2), 1.5), says: (d) => row(1, () => ({ who: 'bee', after: 0, take: Math.floor(d(3) * 4), off: [20 * (d(4) - 0.5), 0, 20 * (d(5) - 0.5)] })) },
  { id: 'fly', every: [8, 26], now: (h, _c, me) => HOURS.warm(Math.max(h, 0.2)) * Math.max(near(me, 0, 80, 80), near(me, -152, 100, 80), near(me, -14, -206, 50)), at: (me, d) => round(me, 6.28 * d(1), 6, 2), says: (d) => row(1, () => ({ who: 'fly', after: 0, take: Math.floor(d(3) * 3), off: [16 * (d(4) - 0.5), 0, 16 * (d(5) - 0.5)] })) },
  // It is so quiet in there that he can be heard from one end to the other.
  { id: 'woodpecker', own: /woodpecker/, every: [9, 27], now: (h, c) => HOURS.day(h) * Math.max(0.25, c.spruces), echo: 0.35, at: (_, d) => [-214 + 90 * (d(1) - 0.5), 140, -236 + 90 * (d(2) - 0.5)], says: (d) => { const take = Math.floor(d(3) * 3); return row(1 + Math.floor(2 * d(4)), (i) => ({ who: 'woodpecker', after: 2.6 * i, take, gain: i ? 0.55 : 0.7 })) } },
  { id: 'tits', own: /\btit/, every: [2, 8], now: (h, c) => HOURS.day(h) * c.spruces, echo: 0.2, at: (me, d) => round(me, 6.28 * d(1), 26 + 40 * d(2), 45), says: (d) => row(1 + Math.floor(2 * d(3)), (i) => ({ who: 'tit', after: 2.1 * i, take: Math.floor(d(4) * 4), gain: 1.6, rate: 0.98 + 0.04 * d(5) })) },
  { id: 'cone', every: [14, 40], now: (_h, c) => c.spruces, at: (me, d) => round(me, 6.28 * d(1), 14 + 24 * d(2), 0), says: (d) => row(3, (i) => ({ who: 'apple', after: [0, 0.62, 0.95][i]!, take: i, gain: [0.35, 1, 0.4][i]! * (0.6 + 0.4 * d(3)), rate: [1.9, 1.35, 1.6][i]! })) },
  { id: 'owl', own: /owl/, every: [12, 30], now: (h, c) => HOURS.night(h) * (0.6 + 0.4 * c.spruces), echo: 0.45, at: (_, d) => (d(1) < 0.5 ? [-188, 74, -24] : [-196, 150, -190]), says: (d) => row(1, () => ({ who: 'owl', after: 0, take: 0, rate: 0.98 + 0.04 * d(3) })) },
  { id: 'frogs', own: /frog/, every: [2, 9], now: (h, _c, me) => rise(0.6, 0.8, h) * near(me, 183, -235, 110), at: (_, d) => [174 + 18 * d(1), 77, -232 + 14 * d(2)], says: (d) => row(1 + Math.floor(3 * d(3)), (i) => ({ who: 'frog', after: 0.9 * i + 0.3 * d(4 + i), take: Math.floor(d(8 + i) * 3), gain: 0.8, rate: 0.94 + 0.14 * d(5) })) },
  { id: 'marmots', own: /marmot/, every: [18, 45], now: (h, _c, me) => HOURS.day(h) * near(me, 132, -304, 190), echo: 0.8, at: (_, d) => [100 + 70 * d(1), 108, -320 + 40 * d(2)], says: (d) => row(d(3) < 0.6 ? 1 : 4, (i) => ({ who: 'marmot', after: 0.42 * i, take: i % 3 })) },
  { id: 'grasshopper', own: /grasshopper/, every: [4, 14], now: (h, c) => HOURS.warm(h) * c.crickets, at: (me, d) => round(me, 6.28 * d(1), 4 + 6 * d(2), 0), says: (d) => row(1, () => ({ who: 'grasshopper', after: 0, take: Math.floor(d(3) * 3), gain: 0.7 })) },
]
/** The ox, who does what he does all day: a breath in and out, and between them he chews (seconds). */
const OX = { breath: 6.4, chew: 1.12, own: /greg|\box\b/ } as const
/** The hammer of the mill comes down when the wheel has gone so far round: ticks. */
const MILL = 96

export function alpAir(mx: Mixer) {
  interface On { voice: Held; low?: BiquadFilterNode }
  const on = new Map<string, On>()
  const next = new Map<string, number>()
  /** What is due soon: the voices of whoever is in the middle of saying something. */
  let due: { at: V3; t: number; call: Call; far: number; echo: number }[] = []
  let looked = -1
  let c: Country = countryNone
  let [water, cool, hum, lone] = [null as ReturnType<typeof waterAt> | null, 0, 0, new Set<string>()]
  let quiet = 1
  let ox = 0
  let milled = 0

  /** Noise that comes from one place is one voice and a filter; what is all round is in each ear another part of the same loop. */
  const put = (key: string, id: AlpBed, k: number, t: number, how: { pan?: number; low?: number; wide?: boolean; tau?: number } = {}): void => {
    let v = on.get(key)
    if (!v) {
      const w = k > 0.012 ? bed(id) : null
      if (!w || w.length < 2) return
      const { ctx } = mx
      let low: BiquadFilterNode | undefined
      v = { voice: mx.hold(w, t, 'air', (src) => {
        if (how.wide) return src
        low = ctx.createBiquadFilter()
        low.frequency.value = how.low ?? 20000
        return src.connect(low)
      }, 1.5, how.wide) }
      v.low = low
      on.set(key, v)
    }
    v.voice.gain(k > 0.012 ? k : 0, t, how.tau ?? SOFT)
    if (how.pan !== undefined) v.voice.pan(how.pan, t)
    if (how.low !== undefined) v.low?.frequency.setTargetAtTime(Math.min(20000, how.low), t, 0.2)
    if (k <= 0.012 && v.voice.level === 0) v.voice.end(t + 1.5), on.delete(key)
  }

  const say = (x: (typeof due)[number], here: (at: V3, far: number) => Placed): void => {
    const { call, at } = x, w = call.who === 'clank' ? clank(call.take) : voice(call.who, call.take), p = here(at, x.far)
    const to = call.off ? here([at[0] + call.off[0], at[1] + call.off[1], at[2] + call.off[2]], x.far).pan : undefined
    mx.play(w, x.t + p.late, { kind: 'air', gain: (call.gain ?? 1) * p.gain * (1 - 0.7 * hum), rate: call.rate, pan: p.pan, pans: to, low: hum ? Math.min(p.low ?? 20000, 1800) : p.low, send: Math.min(0.9, 0.15 + p.far / 160) * (0.4 + 0.6 * c.spruces), echo: x.echo, weight: 0.3 * p.gain })
  }

  return {
    /** How cool it is where he is, 0 to 1: he is in a shadow that is large. */
    get cool() { return cool },
    /** Once a picture. `roof`: how much of one he has over him. */
    breathe(s: State, w: World, look: Hearing, roof: number, t: number, dt: number) {
      const me = s.fall ? s.fall.him.at : s.ride.at, h = look.hour?.at ?? 0, here = placed(s, look.eye), sec = s.tick / 60, v = Math.abs(s.ride.v)
      const anew = looked < 0 || s.tick - looked >= 6 || s.tick < looked
      if (anew) {
        looked = s.tick
        c = countryAt(w, me, heightAt(w.land, me[0], me[2]) || 0)
        water = waterAt(here, me)
        lone = new Set(CALLERS.filter((x) => x.own && w.actors.some((a) => x.own!.test(a.id))).map((x) => x.id))
        if (w.actors.some((a) => OX.own.test(a.id) && !a.id.startsWith('bell.'))) lone.add('ox')
        // In the shadow of something as large as a house: the sun is behind it.
        const sun = look.hour?.light.sun
        const dark = sun && h < 0.68 ? !!w.solid.ray([me[0], me[1] + 4, me[2]], [me[0] + sun[0] * 130, me[1] + 4 + sun[1] * 130, me[2] + sun[2] * 130]) : false
        cool += ((dark && c.spruces < 0.5 ? 1 : 0) - cool) * 0.2
      }
      hum += (roof - hum) * Math.min(1, dt * 4)
      const outside = 1 - 0.82 * hum, still = 1 - 0.35 * cool

      // ---- the wind, which one hears coming: to his left and to his right, and a little up the way it comes from
      const right = look.eye ? here([me[0] + 9, me[1], me[2]], 0).pan : 0, front = look.eye ? here([me[0], me[1], me[2] + 9], 0).pan : 0, l = Math.hypot(right, front) || 1, [rx, rz] = [(right / l) * 11, (front / l) * 11]
      const calm = 1 - 0.78 * HOURS.night(h)
      for (const [key, k] of [['left', -1], ['right', 1]] as const) {
        const g = gustAt(me[0] - 6 + rx * k, me[2] - 4 + rz * k, sec)
        put(`grass.${key}`, 'grass', outside * still * calm * c.grass * (0.13 + 1.05 * g ** 1.2), t, { pan: 0.8 * k, low: 3300 + 7500 * g - 1500 * cool, tau: 0.22 })
      }
      const gust = gustAt(me[0], me[2], sec)
      put('wind', 'wind', outside * still * calm * c.wind * (0.4 + 0.75 * gust), t, { wide: true })
      put('room', 'room', outside * c.room * (0.7 + 0.4 * gust), t, { wide: true, tau: 0.8 })
      put('spruces', 'spruces', outside * c.spruces * (0.5 + 0.6 * gustAt(me[0] - 20, me[2] - 13, sec * 0.7)), t, { wide: true, tau: 0.8 })

      // ---- water
      const damp = 1 - 0.55 * c.spruces
      if (water) {
        const loud = 1 + 0.25 * HOURS.night(h)
        for (const [id, k] of [['step', 0.7], ['pool', 1.25], ['fall', 1]] as const) put(id, id, k * outside * damp * loud * Math.min(1.5, water[id].gain), t, { pan: water[id].pan, low: water[id].low })
      }
      const trough = here(hangs(w, 'yard'), 0)
      put('trickle', 'trickle', outside * trough.gain * 1.1, t, { pan: trough.pan, low: trough.low ?? 20000 })

      // ---- whoever sings in the grass: they stop where somebody comes, and begin again when he has been quiet for a while
      const bothers = clamp(v / 5) * 0.65
      quiet += (1 - bothers - quiet) * Math.min(1, dt * (1 - bothers < quiet ? 2.2 : 0.35))
      put('crickets', 'crickets', outside * c.crickets * HOURS.warm(h) * quiet * (1 - 0.5 * cool), t, { wide: true, tau: 0.5 })
      put('night', 'night', outside * Math.max(0.25, c.crickets) * HOURS.night(h) * quiet, t, { wide: true, tau: 0.5 })
      const hives = here(hangs(w, 'hives'), 0.05)
      put('hives', 'hives', outside * HOURS.day(h) * hives.gain * (0.55 + 0.45 * HOURS.warm(Math.max(h, 0.2))), t, { pan: hives.pan, low: hives.low ?? 20000 })

      // ---- and now and then somebody says something
      for (const [n, x] of CALLERS.entries()) {
        const left = (next.get(x.id) ?? x.every[0] * 0.3 + (x.every[1] - x.every[0]) * chance(s.seed * 13 + n, 71)) - dt
        next.set(x.id, left)
        if (left > 0) continue
        const dice = (i: number) => chance(s.tick * 31 + n * 977, 100 + i), much = lone.has(x.id) ? 0 : x.now(h, c, me)
        const says = much > 0.06 ? x.says(dice) : []
        next.set(x.id, x.every[0] + (x.every[1] - x.every[0]) * dice(0) + (says.at(-1)?.after ?? 0))
        const at = x.at(me, dice, w)
        for (const call of says) due.push({ at, t: t + call.after, call: { ...call, gain: (call.gain ?? 1) * much }, far: x.far ?? (call.who === 'clank' ? 0.6 : VOICES[call.who].far), echo: x.echo ?? 0 })
      }
      // Greg.
      ox += dt
      const greg = lone.has('ox') ? 0 : near(me, HANGS.greg![0], HANGS.greg![2], 75)
      if (greg > 0.02 && ox > OX.chew) {
        const n = Math.floor(sec / OX.breath), is = sec % OX.breath < 1.2 ? 'breathes' : 'chews'
        ox = is === 'breathes' ? -1.4 : 0
        due.push({ at: [HANGS.greg![0] + 18, HANGS.greg![1] - 6, HANGS.greg![2]], t, call: { who: is, after: 0, take: Math.floor(chance(n, 3) * 9), gain: is === 'breathes' ? 0.8 : 0.8 }, far: VOICES[is].far, echo: 0 })
      }
      // The mill.
      const mill = near(me, HANGS.mill![0], HANGS.mill![2], 120)
      if (Math.floor(s.tick / MILL) !== milled) (milled = Math.floor(s.tick / MILL)), mill > 0.02 && due.push({ at: hangs(w, 'mill'), t, call: { who: 'stamp', after: 0, take: milled % 3, gain: mill }, far: VOICES.stamp.far, echo: 0 })
      const soon = t + 0.06
      if (due.length) {
        for (const x of due) if (x.t <= soon) say(x, here)
        due = due.filter((x) => x.t > soon)
      }
      mx.turn([side(s, look.eye, 262), side(s, look.eye, 145)], t)
    },
    hush(t: number) {
      for (const v of on.values()) v.voice.end(t)
      on.clear()
      due = []
      looked = -1
    },
  }
}
const countryNone: Country = { grass: 0, wind: 0, room: 0, spruces: 0, crickets: 0, bees: 0, larks: 0 }

import { edge } from '../../alp/height'
import { rise } from '../../land/noise'
import type { Moment, State } from '../../types'
import { RATE } from '../dsp'
import { chance } from '../band'
import type { Mixer } from '../mixer'
import type { Heard, Memory } from '../moments'
import { FAR, sound, type SoundId } from '../sounds'
import { squeak } from '../words'
import { alpAir } from './air'
import { bed, BED_IDS } from './beds'
import { bell, clank, great, HEAVES } from './bells'
import { voice, VOICE_IDS, VOICES, type AlpVoice } from './cast'
import { ALP_FLOORS, type AlpFloor } from './floors'
import type { Placed } from './where'

// What the ear does on the alp and nowhere else (../ear.ts): its air, its bells, and the mountains that answer.

export { alpBand } from './band'
export { groundUnder } from './ground'
export { placed } from './where'
export const ALP_FLOOR_IDS = Object.keys(ALP_FLOORS) as AlpFloor[]

type Part = readonly [who: AlpVoice | SoundId, gain?: number, rate?: number, after?: number]
/** What the places and whoever lives there say, by their own words, and what one hears then: voices of cast.ts, or anything with a name on the island (../sounds.ts). A word that is itself a voice needs no line; unheard.check.ts finds those that nobody hears. */
const WORDS: Readonly<Record<string, readonly Part[]>> = {
  // ---- the hens (folk/hens.ts, folk/chicks.ts): they ask with one eye and with the other, and they are heavy
  'hen-wonders': [['cluck', 0.9], ['cluck', 0.7, 1.05, 0.31]], 'hen-shrieks': [['bucks', 1.1, 1.14], ['flight', 0.8, 1.2, 0.25]], 'hen-chases': [['bucks', 1.2], ['flight', 0.7, 1.3, 0.4], ['cluck', 0.9, 1.15, 1.7]], 'hen-has-him': [['cluck', 1.2, 0.8], ['croons', 1.3, 0.9, 0.35]],
  'hen-runs': [['cluck', 0.8, 1.2], ['cluck', 0.7, 1.26, 0.2]], 'hen-steps': [['apple', 0.3, 0.7]], 'hen-stamps': [['apple', 1, 0.6], ['sack', 0.4, 0.6]], 'hen-pecks': [['plank', 0.5, 0.75], ['apple', 0.7, 0.8, 0.01]], 'hen-scratches': [['leaves', 0.7, 1.7], ['leaves', 0.6, 1.9, 0.2]],
  // The chase through their yard (places/hens/flock.ts): what begins it, every step of it, and who sticks in the hole.
  cackle: [['bucks', 1.3], ['bucks', 1, 1.12, 0.9]], stomp: [['apple', 1, 0.55], ['stamp', 0.5, 0.8]], peck: [['plank', 0.6, 0.75], ['apple', 0.8, 0.75, 0.01]], jam: [['bucks', 1.2, 1.2], ['plank', 0.9, 0.5], ['flight', 1, 1.4, 0.1]], away: [['croons', 1.1, 0.95], ['cluck', 0.8, 1, 1.1]],
  straw: [['leaves', 0.8, 1]], bowl: [['churn', 0.8, 1.7]], grain: [['tock', 0.4, 1.4], ['leaves', 0.3, 1.9]], egg: [['tock', 0.7, 0.7], ['plop', 0.3, 0.9]], eggbreak: [['glass', 0.2, 0.9], ['crump', 0.4, 1.9], ['gulp', 0.5, 0.9, 0.06]],
  'cock-crows': [['cock']], crow: [['cock']], 'chick-peeps': [['chick']], 'chick-falls': [['chick', 1.1, 1.25], ['leaves', 0.3, 2, 0.03], ['chick', 0.8, 0.9, 0.2]],
  // ---- the cat, who does nothing, and Greg, who does it slowly
  'cat-purrs': [['purrs']], 'cat-eye': [['mrr']], 'cat-ear': [['flap', 0.1, 2.4]], swallows: [['gulp', 0.5, 0.55]], swish: [['whoosh', 0.7, 0.6], ['apple', 0.5, 0.75, 0.32]], 'warm-back': [['groans', 0.7]], moo: [['groans', 1.2, 1.1]],
  // ---- the small ones
  'frog-hops': [['frog', 0.5, 1.2], ['flap', 0.3, 1.8, 0.03]], 'frog-lands': [['plop', 0.6, 0.8], ['frog', 0.8, 1, 0.45]], ouch: [['snuffles', 1.2, 1.3], ['oof', 0.3, 1.7]], 'marmot-whistles': [['marmot'], ['marmot', 0.8, 0.99, 0.34]], whistle: [['marmot'], ['marmot', 0.8, 0.99, 0.34], ['marmot', 0.7, 1.01, 0.66]],
  // He himself, before his toes the world ends (ride/onward.ts): a breath in, the cheese creaks, and then he swallows.
  'bells-rattle': [['can', 0.35, 1.5], ['can', 0.3, 1.8, 0.06], ['can', 0.25, 1.35, 0.13]],
  peers: [['gasp', 0.8, 1.15], ['creak', 0.45, 1.4, 0.06], ['gulp', 0.5, 1.1, 0.95]],
  'jackdaw-wings': [['flight', 1.2], ['jackdaw', 0.9, 1, 0.5]], 'jackdaw-sets-down': [['flight', 0.7, 1.3], ['apple', 0.5, 0.9], ['jackdaw', 0.8, 0.94, 0.9]], nestlings: [['swallow', 1.3, 1.25], ['swallow', 1.1, 1.38, 0.12]], schnarr: [['grasshopper', 1.3]], noses: [['snuffles']], trout: [['water', 0.25, 1.5]], ants: [['leaves', 0.3, 2.6]],
  // ---- meadow: a dandelion clock is one breath and a hundred parachutes; forty of them are a storm of light; and one takes him along
  puffs: [['parachutes'], ['leaves', 0.35, 1.3, 0.02]], clocks: [['parachutes', 1.4, 0.7], ['parachutes', 1.2, 0.84, 0.3], ['parachutes', 1.2, 1, 0.7], ['gust', 0.6, 1.4]], lofted: [['flight', 0.6, 0.8], ['gust', 0.9, 0.9], ['whee', 0.45, 1.1, 0.3]], silk: [['flap', 0.35, 1.6]], hayed: [['leaves', 0.7, 0.8]], rake: [['plank', 0.9, 0.7], ['spring', 0.3, 0.7, 0.02]],
  // ---- tree
  'swing-on': [['creak', 0.7, 0.55], ['plank', 0.5, 0.7]], 'swing-off': [['gust', 0.8, 1.5], ['creak', 0.4, 0.8]], 'swing-end': [['creak', 0.6, 0.48]], 'twig-bends': [['creak', 0.6, 0.8], ['leaves', 0.8]], 'twig-throws': [['whoosh', 1.2, 0.9], ['leaves', 1.4, 0.9], ['apple', 0.7, 1, 0.7]], basket: [['leaves', 0.8, 0.8], ['creak', 0.5, 1.2, 0.05]],
  pours: [['apple', 1.2, 0.95], ['apple', 1, 1.05, 0.09], ['apple', 1.1, 0.9, 0.17], ['apple', 0.9, 1.1, 0.31], ['apple', 0.8, 1, 0.5], ['apple', 0.6, 1.08, 0.78]],
  // ---- the cellar: how he sleeps, what wakes him, and that he calls his cheese (games/alp/wake.ts)
  'bed-breath': [['snore', 0.3, 1.9]], 'bed-pops': [['plop', 0.45, 2.3]], 'bed-calls': [['peep', 0.9, 1.05], ['peep', 0.9, 1.4, 0.17]], 'bed-yawns': [['gasp', 0.45, 0.85], ['sigh', 0.7, 1.35, 0.4]],
  // ---- yard and hut
  opens: [['hinge', 1.1]], canRoll: [['churn', 0.2, 0.8]], hoist: [['churn', 0.4, 1.4], ['creak', 0.8, 0.6, 0.05]], leaf: [['leaves', 0.6, 1.2]], fling: [['gust', 0.7, 1.6], ['water', 0.7, 1.1]], rises: [['water', 0.6, 0.8]], home: [['relieved', 0.8]],
  // ---- the round: roots under the wheel, each a little higher than the last; the gate, and its stone on a chain; a tin mug on a nail; a mole; and what an ox has left
  'alp-root0': [['stamp', 1, 1.25], ['sack', 0.3, 0.8]], 'alp-root1': [['stamp', 1, 1.48], ['sack', 0.3, 0.9]], 'alp-root2': [['stamp', 1, 1.86], ['sack', 0.25, 1]],
  'alp-gate-opens': [['hinge', 0.7, 1.35]], 'alp-gate-shuts': [['hinge', 0.4, 1.7], ['plank', 1.1, 0.6, 0.5], ['churn', 0.2, 2.2, 0.52], ['plank', 0.5, 0.66, 0.72], ['plank', 0.25, 0.7, 0.88]], 'alp-mug': [['churn', 0.4, 3.1], ['can', 0.4, 1.5]], 'alp-heaves': [['crump', 0.35, 0.7], ['snuffles', 0.8, 1, 0.3]], 'alp-pat': [['sack', 0.8, 0.6], ['gulp', 0.5, 0.8, 0.02]],
  // ---- wood and rocks
  web: [['thread', 1.6], ['thread', 1.2, 0.75, 0.06]], dew: [['icicle', 0.6, 1.5], ['icicle', 0.5, 1.7, 0.07], ['icicle', 0.5, 1.3, 0.16], ['icicle', 0.4, 1.9, 0.24]], mushroom: [['sack', 0.9, 1.3], ['plop', 0.7, 0.55, 0.01]], larch: [['creak', 0.9, 0.5], ['leaves', 0.7, 0.9]], lets: [['whoosh', 1.2, 0.9], ['leaves', 1, 1]],
  'hum:wire': [['wire']], hum: [['bee', 0.7]], hums: [['wire', 1.1]], leap: [['whoosh', 1.3, 0.8]],
  // ---- garden, and what lies about there; the hives when somebody squeaks beside them; hats that have something to say (alp/hats/live.ts)
  canOut: [['churn', 0.7, 0.9], ['whoosh', 0.8, 1.2, 0.03]], leafThrows: [['flap', 1, 0.7], ['leaves', 1, 0.8, 0.02], ['whoosh', 0.8, 1.1, 0.06]], caw: [['caws', 1.1]], drips: [['drip', 0.5], ['drip', 0.35, 1.3, 0.1]], rustle: [['leaves', 0.5, 1.2]],
  honey: [['plop', 0.5, 0.6], ['creak', 0.15, 0.4, 0.05]], bees: [['bee', 2, 1.15], ['bee', 1.8, 1.22, 0.12], ['bee', 1.7, 1.1, 0.3]], dingle: [['icicle', 0.5, 0.6], ['churn', 0.12, 2.6]], tinkles: [['icicle', 0.3, 1.3], ['icicle', 0.24, 1.6, 0.07]], spores: [['parachutes', 0.3, 0.8]],
  peas: [['tk', 0.35, 0.8], ['plop', 0.2, 2.1, 0.05], ['plop', 0.16, 2.4, 0.11]], turns: [['leaves', 0.35, 1.8]],
  // ---- the evening: a lamp far off is one small bell; somebody is home, and there is no fanfare and nobody claps
  lamp: [], great: [], won: [], out: [], 'lift-lost': [],
}
/** Small bells, struck softly, by their number in the chord: seconds after the moment, how loud. */
const CHIMES: Readonly<Record<string, readonly (readonly [note: number, after: number, gain: number])[]>> = {
  lamp: [[7, 0, 0.4]], 'lift-home': [[3, 0.1, 0.8], [5, 0.24, 0.75], [6, 0.38, 0.7], [8, 0.52, 0.65]],
}
/** What a moment sounds like that only the alp knows; null: the island knows it too, or nobody. */
export function alpHeard(m: Moment, mem: Memory): Heard[] | null {
  const parts: readonly Part[] | undefined = WORDS[`${m.kind}:${m.what}`] ?? WORDS[m.kind] ?? (m.kind in VOICES ? [[m.kind as AlpVoice]] : undefined), chimes = CHIMES[m.kind]
  // She has one word for each breath, and in each of them something else, for as long as it takes.
  if (m.kind === 'lark') {
    const out: Heard[] = [], dice = (i: number): number => chance(m.tick * 7 + i, 77)
    for (let after = 0.25 * dice(0), i = 1, n = Math.floor(18 * dice(1)); after < 1.25; i++) { if (dice(10 + i) < 0.5) n = Math.floor(18 * dice(20 + i)); const w = voice('lark', n); out.push({ w, kind: 'knock', gain: 0.6 + 0.4 * dice(30 + i), rate: 0.95 + 0.1 * dice(40 + i), after, far: VOICES.lark.far, send: 0.15, weight: 0.5 }); after += w.length / RATE + 0.02 + (dice(50 + i) < 0.15 ? 0.45 : 0.07 * dice(60 + i)) }
    return out
  }
  if (!parts && !chimes) return null
  const k = 0.5 + 0.5 * Math.min(1, m.power || 1), take = mem.take++, weight = 0.8 + 0.4 * m.weight
  const said = (parts ?? []).flatMap(([who, gain = 1, rate, after], i): Heard[] => {
    // Two of the same in one word are never the same.
    const own = who in VOICES ? VOICES[who as AlpVoice] : null, w = own ? voice(who as AlpVoice, take + i * 5) : sound(who, take + i, m.power || 1), far = own?.far ?? FAR[who] ?? 0
    return w ? [{ w, kind: 'knock', gain: gain * k, rate, after, far, echo: far > 0.4 ? 0.35 : 0, send: 0.12, weight }] : []
  })
  return [...said, ...(chimes ?? []).map(([n, after, gain]): Heard => ({ w: bell(n, true), kind: 'bell', gain, after, far: 0.6, send: 0.5, echo: 0.4, weight })), ...(m.kind === 'lift-home' ? [{ w: squeak('happy', take), kind: 'mouth' as const, gain: 0.8, after: 0.85, weight: 2 }] : [])]
}

/** Who sleeps when the sun is down, whatever his actor says: the hour (alp/hours.ts) from which on he is not heard. */
const ASLEEP: Readonly<Record<string, number>> = { lark: 0.64, nestlings: 0.7, 'cock-crows': 0.74, crow: 0.74 }
/** Who says it in two words is one all the same; and seconds somebody has to be silent afterwards. Two cocks stand on one ridge (places/index.ts, places/hens/cock.ts), and one of them is enough. */
const ONE: Readonly<Record<string, readonly [who: string, rest: number]>> = { 'cock-crows': ['cock', 13], crow: ['cock', 13] }
/** How loud a bell is: rung by him; by itself, when the great one has rung and all of them answer; struck by the wind. */
const RUNG: Readonly<Record<string, number>> = { bell: 0.62, 'bell-answers': 0.42, 'bell-wind': 0.55, 'bell-small': 0.16 }
/** How loud the place stands beside the band: one is to hear where one is also while they play. */
const AIR = 1.3
/** For so many seconds after the great bell the wind holds its breath, and so long it takes to come back. */
const HUSHED = { sec: 3.2, back: 2.4 } as const

export function alpEar(mx: Mixer) {
  /** Until when each is still at the last thing he said, on the audio clock: a gate that is pushed says four times in a second that it opens, and that had been four hinges at once (heard on 2027-01-01). */
  const busy = new Map<string, number>()
  /** What the wind has struck last, and how often without a pause; the great one, when it rang last; and whether everything has been cut off since the last picture. */
  let wind: { id: string | undefined; tick: number; n: number } = { id: undefined, tick: -9999, n: 0 }
  let last: { tick: number; p: Placed } | null = null
  let cut = false
  mx.buses.air.gain.value = AIR
  return {
    air: alpAir(mx),
    /** A word of the alp, once at a time (alpHeard); null: the island knows it, or nobody. */
    heard(m: Moment, mem: Memory, hour: number, t: number): Heard[] | null {
      const [who, rest] = ONE[m.kind] ?? [`${m.kind}:${m.what}`, 0], all = (hour > (ASLEEP[m.kind] ?? 2) || t < (busy.get(who) ?? 0)) && (m.kind in WORDS || m.kind in VOICES) ? [] : alpHeard(m, mem)
      if (all?.length) busy.set(who, t + rest + 0.7 * Math.max(...all.map((h) => (h.after ?? 0) + h.w.length / RATE / (h.rate ?? 1))))
      return all
    },
    RUNG,
    /** `say(s, 'bell', weight, at, note, id)`, as alp/bells.ts does it. True: it was the great one. */
    ring(m: Moment, p: Placed, t: number): boolean {
      // The wind does not keep time. Whoever stands there hears the next bell twice, and then only now and then, and softer.
      if (m.kind === 'bell-wind') {
        wind = wind.id === m.what && m.tick - wind.tick < 1200 ? { id: m.what, tick: m.tick, n: wind.n + 1 } : { id: m.what, tick: m.tick, n: 0 }
        if (wind.n > 1 && chance(m.tick, 61) > 0.22) return false
      }
      // The wind only leans on the great one: far off, and nothing stops for that.
      const big = m.what === 'great', all = big && m.kind === 'bell', w = big ? great() : bell(m.power, m.kind === 'bell-wind' || m.kind === 'bell-small')
      mx.play(w, t + p.late, { kind: 'bell', gain: (all ? 0.95 : big ? 0.14 : RUNG[m.kind]! * (wind.n > 1 && m.kind === 'bell-wind' ? 0.6 : 1)) * p.gain, pan: 0.7 * p.pan, low: p.low, send: 0.3 + Math.min(0.5, p.far / 200), echo: all ? 0.75 : 0.9, weight: (all ? 9 : 1) + m.weight })
      if (all) {
        last = { tick: m.tick, p }
        mx.buses.air.gain.setTargetAtTime(0.05 * AIR, t + p.late, 0.09)
        mx.buses.air.gain.setTargetAtTime(AIR, t + p.late + HUSHED.sec, HUSHED.back)
      }
      return all
    },
    /** After a pause the great one goes on where it was: it had been over, and one had pressed P for a moment in the middle of it. */
    again(tick: number, t: number): void {
      const gone = last ? (tick - last.tick) / 60 - last.p.late : 99
      if (cut && last && gone > HEAVES && gone < 19) mx.play(great(), t, { kind: 'bell', gain: 0.95 * last.p.gain, pan: 0.7 * last.p.pan, low: last.p.low, send: 0.4, weight: 12, from: gone })
      cut = false
    },
    /** How much of what he calls comes back to him: all of it over the abyss, and among the rocks some. */
    answers(s: State): number {
      const [x, , z] = s.ride.at
      return Math.max(1 - rise(6, 26, edge(x, z)), s.place === 'rocks' ? 0.6 : 0.1)
    },
    hush(t: number): void {
      cut = true
      busy.clear()
      this.air.hush(t)
    },
  }
}

/** All of it, what is wanted first first, for whoever makes it beforehand: what he rolls on and hears as he comes out of the door, and the first bell. */
export function* alpPantry(): Generator<() => void> {
  for (const id of ['trickle', 'wind', 'grass'] as const) yield () => void bed(id)
  yield () => void bell(0)
  for (const id of ['cock', 'hinge', 'lark'] as const) yield () => { for (let n = 0; n < VOICES[id].takes; n++) voice(id, n) }
  for (const id of BED_IDS) yield () => void bed(id)
  for (let n = 0; n < 12; n++) yield () => void bell(n)
  for (let n = 0; n < 5; n++) yield () => void clank(n)
  for (const id of VOICE_IDS) yield () => { for (let n = 0; n < VOICES[id].takes; n++) voice(id, n) }
  for (let n = 0; n < 12; n++) yield () => void bell(n, true)
  yield () => void great()
}

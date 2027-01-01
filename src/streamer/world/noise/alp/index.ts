import { edge } from '../../alp/height'
import { rise } from '../../land/noise'
import type { Moment, State } from '../../types'
import type { Mixer } from '../mixer'
import type { Heard, Memory } from '../moments'
import { alpAir } from './air'
import { bed, BED_IDS } from './beds'
import { bell, clank, great, hum } from './bells'
import { voice, VOICE_IDS, VOICES, type AlpVoice } from './cast'
import { ALP_FLOORS, type AlpFloor } from './floors'
import type { Placed } from './where'
import { squeak } from '../words'

// What the ear does on the alp and nowhere else (../ear.ts): its air, its bells, and the mountains that answer.

export { alpBand } from './band'
export { groundUnder } from './ground'
export { placed } from './where'
export const ALP_FLOOR_IDS = Object.keys(ALP_FLOORS) as AlpFloor[]

type Part = readonly [who: AlpVoice, gain?: number, rate?: number, after?: number]
/** Words of the places and of who lives there that are more than one voice, or another one (../kinds.ts has those of the island, and they hold here too). A voice of cast.ts needs no line. */
const WORDS: Readonly<Record<string, readonly Part[]>> = {
  // A dandelion clock: one breath, and a hundred parachutes.
  puffs: [['parachutes'], ['leaves', 0.35, 1.3, 0.02]],
  // Who lives there and is of his own size (alp/folk/settle.ts, flyers.ts).
  'marmot-whistles': [['marmot']], 'frog-hops': [['frog', 0.8]], nestlings: [['swallow', 0.6, 1.35], ['swallow', 0.5, 1.5, 0.13]], ouch: [['snuffles', 0.8, 1.2]],
}
const rung = (n: number, gain: number, more: Partial<Heard> = {}, soft = false): Heard => ({ w: bell(n, soft), kind: 'knock', gain, far: 1, send: 0.5, weight: 2, ...more })
/** What the game itself says (games/alp/): the wind strikes the next bell, eleven answer the great one, somebody is home, the wire hums, a lantern goes on. The mountains give a bell back by themselves (`ring`, below). */
const OF_THE_GAME: Readonly<Record<string, (m: Moment, take: number) => Heard[]>> = {
  'bell-wind': (m) => [rung(m.power, 0.62, {}, true)],
  'bell-answers': (m) => [rung(m.power, 0.7)],
  // No fanfare, nobody claps: the chord goes up, softly, and he is glad.
  'lift-home': (_m, take) => [...[4, 6, 7, 9].map((n, i) => rung(n, 0.34 - i * 0.03, { after: 0.1 + i * 0.13, far: 0, send: 0.35 }, true)), { w: squeak('happy', take), kind: 'mouth', gain: 0.8, after: 0.75 }],
  hums: (m) => [{ w: hum(), kind: 'knock', gain: 0.55 + 0.3 * m.power, far: 0.35, send: 0.4, weight: 1 }],
  lamp: () => [rung(8, 0.16, { send: 0.8 }, true)],
  'bell-echo': () => [], great: () => [], won: () => [], out: () => [], 'lift-lost': () => [],
}
/** What a moment sounds like that only the alp knows; null: the island knows it too, or nobody. */
export function alpHeard(m: Moment, mem: Memory): Heard[] | null {
  const game = OF_THE_GAME[m.kind]
  if (game) return game(m, mem.take++)
  const parts: readonly Part[] | undefined = WORDS[m.kind] ?? (m.kind in VOICES ? [[m.kind as AlpVoice]] : m.what && m.kind === 'sound' && m.what in VOICES ? [[m.what as AlpVoice]] : undefined)
  if (!parts) return null
  const k = 0.55 + 0.45 * Math.min(1, m.power || 1), take = mem.take++
  return parts.map(([who, gain = 1, rate, after]): Heard => ({ w: voice(who, take), kind: 'knock', gain: gain * k, rate, after, far: VOICES[who].far, echo: VOICES[who].far > 0.4 ? 0.35 : 0, send: 0.12, weight: 0.8 + 0.4 * m.weight }))
}

/** How loud a bell is: struck by the wind, rung by another one, rung by him (the weight of its moment). */
const RUNG = [0.3, 0.3, 0.36, 0.62] as const
/** For so many seconds after the great bell the wind holds its breath, and so long it takes to come back. */
const HUSHED = { sec: 3.2, back: 2.4 } as const

export function alpEar(mx: Mixer) {
  return {
    air: alpAir(mx),
    /** `say(s, 'bell', weight, at, note, id)`, as alp/bells.ts does it. True: it was the great one. */
    ring(m: Moment, p: Placed, t: number): boolean {
      const all = m.what === 'great', w = all ? great() : bell(m.power, m.weight < 2)
      mx.play(w, t + p.late, { kind: 'bell', gain: (all ? 0.95 : RUNG[Math.min(3, m.weight)]!) * p.gain, pan: 0.7 * p.pan, low: p.low, send: 0.3 + Math.min(0.5, p.far / 200), echo: all ? 0.75 : 0.9, weight: (all ? 9 : 1) + m.weight })
      if (all) {
        mx.buses.air.gain.setTargetAtTime(0.05, t, 0.09)
        mx.buses.air.gain.setTargetAtTime(1, t + HUSHED.sec, HUSHED.back)
      }
      return all
    },
    /** How much of what he calls comes back to him: all of it over the abyss, and among the rocks some. */
    answers(s: State): number {
      const [x, , z] = s.ride.at
      return Math.max(1 - rise(6, 26, edge(x, z)), s.place === 'rocks' ? 0.6 : 0.1)
    },
    hush(t: number): void {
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

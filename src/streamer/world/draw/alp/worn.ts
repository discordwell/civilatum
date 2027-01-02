import { smooth } from '../../../deadwatch/ending/mesh'
import { snowOn } from '../../hero/snowed'
import { waterAt } from '../../ride/water'
import type { State, Wheel, World } from '../../types'

// What sticks to him on the alp: he is wet when he has been in the brook, dusty from the path, there is sawdust on him where somebody has sawn, and snow by the rocks. A little of each, and it goes again.

export interface Worn { wet: number; dust: number; chips: number; snow: number; /** On his cheese, and on nothing else: how much rime there is, and how far that has thawed to drops. */ rime: number; drops: number; /** Place by place round it what has packed there, and how wet the wax is (hero/snowed.ts, `packed`); null: neither. */ crust: Uint32Array | null }
/** Where snow lies, or sawdust: only the place itself knows. `rocks` and `wood` say it here: `lies('snow', x, z, 14)`. */
const lying: { what: 'chips' | 'snow'; x: number; z: number; r: number }[] = []
export const lies = (what: 'chips' | 'snow', x: number, z: number, r: number): void => void lying.push({ what, x, z, r })
/** Seconds until all of it is on him, and until all of it is gone. */
const SOON = { wet: [0.35, 45], dust: [40, 30], chips: [5, 25], snow: [4, 22] } as const
/** How much rime there is, and how far it has thawed, by how much snow the ride says is on his wheel: with half of it the wax is white wherever rime finds hold, and out in the grass it is drops after three seconds and gone after six, with the last of the snow (an art director, 2027-01-02: for a quarter of a minute his cheese had been salami).
 * (Asked of the ride and not counted here: whoever looks at him only in the middle of it, as a film does, finds as much.) */
const rimeOn = (r: Wheel | null): Pick<Worn, 'rime' | 'drops'> => {
  const part = Math.min(1, r?.snow ?? 0), rime = smooth(part * 2)
  return { rime, drops: r?.floor === 'snow' ? 0 : rime * smooth((1 - part) * 2) }
}
/** Seconds in which the one goes over into the other, for a knock has a good part of the snow off at once. */
const GOES_OVER = 0.6
/** The most there ever is. */
const MOST: Record<keyof typeof SOON, number> = { wet: 1, dust: 0.55, chips: 0.7, snow: 0.75 }
const DT = 1 / 60

const has = new WeakMap<State, Worn & { tick: number }>()
/** As it is at this tick: it goes on from the last picture of the same run, and a new run begins clean. */
export function worn(w: World, s: State): Worn {
  let it = has.get(s)
  if (!it || s.tick < it.tick) has.set(s, (it = { wet: 0, dust: 0, chips: 0, snow: 0, ...rimeOn(s.ride.kind === 'wheel' ? s.ride : null), crust: null, tick: s.tick }))
  it.crust = snowOn(s)?.packed ?? null
  const past = Math.min(s.tick - it.tick, 600) * DT
  if (!past) return it
  it.tick = s.tick
  const { ride, fall } = s, him = fall?.him.at ?? ride.at, wheel = ride.kind === 'wheel' ? ride : null
  const goes = !!wheel && !wheel.air, fast = Math.min(1, Math.abs(ride.v) / 6), floor = wheel?.floor, down = !!fall && s.tick > fall.still - 20
  const level = waterAt(w, him[0], him[2], him[1]), swims = !!fall?.wet || (wheel?.wet ?? 0) > 0.1 || (level !== null && him[1] < level)
  const in_ = (what: 'chips' | 'snow'): number =>
    !swims && (goes || down) && lying.some((l) => l.what === what && Math.hypot(him[0] - l.x, him[2] - l.z) < l.r) ? (down ? 1 : fast) : 0
  const of = {
    wet: +swims,
    dust: swims || it.wet > 0.4 ? 0 : (floor === 'dirt' || floor === 'sand') && (goes || down) ? (down ? 1 : fast) : 0,
    chips: in_('chips'), snow: in_('snow'),
  }
  for (const k of ['wet', 'dust', 'chips', 'snow'] as const) {
    const to = of[k] * MOST[k], [on, off] = SOON[k]
    // Water takes everything else with it.
    const gone = k !== 'wet' && swims ? 0.6 : off
    it[k] = to > it[k] ? Math.min(to, it[k] + past / on) : Math.max(to, it[k] - past / gone)
  }
  for (const [k, to] of Object.entries(rimeOn(wheel)) as ['rime' | 'drops', number][]) it[k] += Math.max(-past / GOES_OVER, Math.min(past / GOES_OVER, to - it[k]))
  return it
}

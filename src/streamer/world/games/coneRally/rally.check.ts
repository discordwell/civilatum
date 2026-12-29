// tsx src/streamer/world/games/coneRally/rally.check.ts [cup] [seed]: drives a whole race on the autopilot and prints how it went.
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State, World } from '../../types'
import { coneRally as game } from '.'
import { wrap } from '../../../roll/math'
import { pointAt } from './course'
import { trackFor } from './cups'
import { fieldOf } from './field'
import type { Rally } from './state'

const cup = Number(process.argv[2] ?? 1) - 1, seed = Number(process.argv[3] ?? 1)
const w: World = buildNow(game.maps!(cup))
const t = trackFor(w)

/** Somebody who holds W and presses A or D all the way, a fifth of a second late. */
const late: Input[] = []
const beginner = (r: Rally, s: State): Input => {
  const { yaw, at } = s.ride, to = pointAt(t, r.s + Math.max(9, s.ride.v * 0.8)), off = wrap(Math.atan2(at[2] - to[2], to[0] - at[0]) - yaw)
  late.push({ drive: 1, lean: Math.abs(off) > 0.13 ? -Math.sign(off) : 0 })
  return late.length > 12 ? late.shift()! : { drive: 1 }
}

for (const [name, who] of [['autopilot', game.bot], ['beginner', beginner], ['W alone', (): Input => ({ drive: 1 })]] as const) {
  const s = create(w, { seed, ride: game.ride, at: w.map.start })
  const r = (s.game = game.begin(s, w, cup)) as Rally
  const lines: string[] = []
  let hops = 0, was = false, lap = 0, all = 0, slowest = 0, falls = 0, fell = false
  const place: number[] = []
  while (!r.done && r.t < 60 * 260) {
    const from = performance.now()
    step(w, s, game.input!(r, s, w, who(r, s, w)))
    game.step(r, s, w, {})
    const took = performance.now() - from
    all += took
    if (r.t > 100) slowest = Math.max(slowest, took)
    if (s.fall && !fell) {
      falls++
      lines.push(`thrown at ${r.s.toFixed(0)}`)
    }
    fell = !!s.fall
    if (r.hop && !was) {
      hops++
      lines.push(`${r.back} at ${r.s.toFixed(0)}`)
    }
    was = !!r.hop
    if (r.t % 120 === 0) place.push(r.place)
    if (r.laps !== lap) {
      lap = r.laps
      lines.push(`lap ${lap} at ${(r.time / 60).toFixed(1)}`)
    }
    if (process.argv[4] && r.t % 60 === 0) console.log((r.t / 60).toFixed(0).padStart(4), `him ${r.gone.toFixed(0)} v ${s.ride.v.toFixed(1)} y ${s.ride.at[1].toFixed(1)} ${s.ride.air}`,
      ...fieldOf(s).ducks.map((d) => `${d.who[0]} ${d.gone.toFixed(0)}/${d.off.toFixed(1)}/${d.car.v.toFixed(0)}${d.near ? '' : '-'}`))
  }
  const end = fieldOf(s).ducks.map((d) => `${d.who} ${(d.gone / t.long).toFixed(2)} laps`)
  console.log(`${name}: ${lines.join(', ')}; ${falls} thrown out, ${hops} set back, place ${r.place}; ${(all / r.t).toFixed(3)} ms a tick, the slowest ${slowest.toFixed(1)}`)
  console.log(`  places ${place.join('')}  ${end.join(', ')}  knocked over ${s.loose.length}`)
}

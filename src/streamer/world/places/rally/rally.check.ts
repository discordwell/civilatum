// tsx src/streamer/world/places/rally/rally.check.ts [laps]: drives the race car round the track, at full speed and with a careful
// foot, and says how long a lap takes, how far it strays from the middle, how the great jump goes, and where it hits something.
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import type { Car, World } from '../../types'
import { buildNow } from '../../land/build'
import { rallyPlace } from './index'
import { LAP, trackAt, trackNear } from './line'

// The track alone, as the game has it: without the ducks who live there.
const island = MAPS.island
const w: World = buildNow({ ...island, places: island.places.map((p) => (p.id === 'rally' ? rallyPlace({ race: true }) : p)) })
const laps = Number(process.argv[2] ?? 3)

/** `foot` 1 never lifts it; less slows down for a bend. */
function race(name: string, foot: number, side = 0) {
  const s = create(w, { seed: 1, ride: 'racer', at: trackAt(-16, side) })
  let [t, far, worst, worstAt, lap, from, air, best] = [0, 0, 0, 0, 0, 0, 0, 0]
  let before = trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1]).s
  const said: string[] = []
  const flights: string[] = []
  const times: number[] = []
  while (lap < laps && t < 60 * 90 * laps) {
    const c = s.ride as Car
    const here = trackNear(c.at[0], c.at[2], c.at[1])
    let gone = here.s - before
    if (gone < -LAP / 2) gone += LAP
    if (gone > LAP / 2) gone -= LAP
    if (Math.abs(gone) < 40) far += gone
    before = here.s
    if (Math.abs(here.side) > worst && !c.air) [worst, worstAt] = [Math.abs(here.side), here.s]
    const ahead = trackAt(here.s + 7 + c.v * 0.42, side * 0.8).at
    const turn = Math.atan2(c.at[2] - ahead[2], ahead[0] - c.at[0]) - c.yaw
    const off = Math.atan2(Math.sin(turn), Math.cos(turn))
    const sharp = Math.abs(Math.atan2(Math.sin(trackAt(here.s + 24).yaw - c.yaw), Math.cos(trackAt(here.s + 24).yaw - c.yaw)))
    const drive = sharp > 0.5 && c.v > 10 + 20 * foot ? 0 : 1
    step(w, s, { drive, lean: off > 0.05 ? -1 : off < -0.05 ? 1 : 0 })
    if (c.air > 20) {
      air = c.air
      best = Math.max(best, c.at[1] - (w.solid.under(c.at[0], c.at[1] + 0.5, c.at[2])?.y ?? 0))
    } else if (air > 45) {
      flights.push(`${(air / 60).toFixed(1)} s, ${best.toFixed(0)} m up, down at s ${here.s.toFixed(0)}`)
      air = best = 0
    }
    for (const m of s.moments) if (m.tick === s.tick && ['bump', 'thrown', 'roof', 'splash'].includes(m.kind)) said.push(`${m.kind} ${m.power.toFixed(1)} at ${here.s.toFixed(0)}`)
    if (far >= 16 + (lap + 1) * LAP) {
      lap++
      times.push((t - from) / 60)
      from = t
    }
    t++
  }
  console.log(`${name}: laps ${times.map((x) => x.toFixed(1)).join(', ')} s; at most ${worst.toFixed(1)} m from the middle, at s ${worstAt.toFixed(0)}`)
  console.log(`  in the air: ${flights.join(' | ')}`)
  console.log(`  ${said.length} knocks: ${said.slice(0, 14).join(', ')}`)
}
race('a beginner, W all the way', 1)
race('with a careful foot', 0.5)
race('on the left', 0.8, -4)
race('on the right', 0.8, 4)

// tsx src/streamer/world/alp/places/meadow/meadow.check.ts [bell|slide|storm|flight] [tries] [v]: do three pairs of hands get what the high meadow has? The bell over Greg's back, from the hill; the plank, the ridge and the hay down onto the round; the storm of clocks from one end to the other; and the flight
// down into the haycock, for whoever holds Space in it. How many of the tries got there, how long that took, and how often it threw them; whoever falls begins anew where he is. `W`: nothing but W. `v` says how each ended.
import { buildNow } from '../../../land/build'
import { create, step } from '../../../ride'
import { person, type Who } from '../../../ride/people'
import type { Input, State } from '../../../types'
import { BELLS, type BellMe } from '../../bells'
import { AGAIN, meadowOf } from '../../flora/clocks'
import { alp } from '../../map'
import { roads, THROUGH } from './ground'
import { CHUTE, COCK, PLANK, RACKS } from './plan'
import { gladeOf, stormOf } from './storm'

type Points = readonly (readonly [number, number])[]
interface Ride { from: string; by: Points; there(s: State): boolean; secs: number; also?(s: State): Input }
const w = buildNow(alp), flat = (p: readonly (readonly number[])[]): Points => p.map((q) => [q[0]!, q.at(-1)!])
const crest = w.ways['meadow.back']!.points.slice(1)
const [high] = RACKS, ridge = [-1, -0.4, 0.2, 0.8].map((k): readonly [number, number] => [high!.at[0] + Math.cos(high!.yaw) * high!.long * k, high!.at[1] - Math.sin(high!.yaw) * high!.long * k])
const burst = (s: State): number => gladeOf(w).filter(([x, z]) => meadowOf(s)?.bursts.some((b) => b.x === x && b.z === z && s.tick - b.tick < AGAIN)).length
const RIDES: Readonly<Record<string, Ride>> = {
  bell: { from: 'meadow.hill', by: [...flat(roads.find((r) => r.id === 'meadow.spur')!.points).slice(1), ...flat(crest).filter((_, i) => i % 3 === 1), flat(crest).at(-1)!], secs: 60, there: (s) => !!(s.cast[`${BELLS}greg`] as BellMe | undefined)?.rang },
  slide: { from: 'meadow.plank', by: [PLANK.from, ...ridge, ...flat(CHUTE).slice(2), [84, -188]], secs: 45, there: (s) => s.ride.at[0] > 76 && s.ride.at[1] < 76 && s.moments.some((m) => m.kind === 'off' && m.what === 'meadow.hay') },
  storm: { from: 'meadow.clocks', by: THROUGH, secs: 40, there: (s) => burst(s) >= gladeOf(w).length - 1 },
  flight: { from: 'meadow.clocks', by: THROUGH, secs: 60, also: (s) => ({ jump: (stormOf(s)?.since ?? -1e6) > 0 && s.tick - stormOf(s)!.since > 90 && s.tick - stormOf(s)!.since < 170 }), there: (s) => s.moments.some((m) => m.kind === 'silk') && !s.held && s.ride.air === 0 && Math.hypot(s.ride.at[0] - COCK[0], s.ride.at[2] - COCK[1]) < 16 },
}
/** With W alone one begins on the spur itself: on the hill the plank has him. */
const STRAIGHT: Readonly<Record<string, string>> = { bell: 'meadow.back' }
const [only = '', many = '12', loud = ''] = process.argv.slice(2)
console.log(`${gladeOf(w).length} clocks in the clearing`)
for (const [id, ride] of Object.entries(RIDES)) {
  if (only && only !== 'v' && only !== id) continue
  const cells = (['W', 'beginner', 'average', 'good'] as const).map((who) => {
    const got: number[] = []
    let falls = 0, tries = who === 'W' ? 1 : Number(many) || 12
    for (let seed = 1; seed <= tries; seed++) {
      const s = create(w, { at: w.spots[(who === 'W' && STRAIGHT[id]) || ride.from]!, ride: 'wheel', seed: seed * 7 }), hands = who === 'W' ? (): Input => ({ drive: 1 }) : person(who as Who, seed, { points: ride.by, leaps: [], loop: false })
      s.game = { hour: 0, bells: [] }
      while (s.tick < ride.secs * 60 && !ride.there(s)) {
        step(w, s, { ...hands(s), ...ride.also?.(s) })
        if (s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')) falls++
      }
      if (ride.there(s)) got.push(s.tick / 60)
      if (loud || only === 'v') console.log(`   ${id} ${who} ${seed}: ${ride.there(s) ? 'there' : 'not'} at ${s.ride.at.map((v) => v.toFixed(0)).join(' ')} after ${(s.tick / 60).toFixed(0)} s, ${falls} falls so far, clocks ${burst(s)}`)
    }
    const mid = got.sort((a, b) => a - b)[Math.floor(got.length / 2)]
    return `${who} ${got.length}/${tries}${mid ? ` in ${mid.toFixed(0)} s` : ''}, ${falls} falls`
  })
  console.log(`${id.padEnd(8)}${cells.join(' | ')}`)
}

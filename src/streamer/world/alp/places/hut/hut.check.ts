// tsx src/streamer/world/alp/places/hut/hut.check.ts [tries] [way] [LOUD=1]: three pairs of hands (isle/lines/hands.ts) go from the yard to the bell on the ridge by both ways, down the gutter into the barrel, over the line to the apple tree; and somebody who holds nothing but W.
// How often each of them gets there, in how many seconds, and where they come off.
import { create, step } from '../../../ride'
import { hand, HANDS, type Goal, type Hand } from '../../../isle/lines/hands'
import { buildNow } from '../../../land/build'
import { MAPS } from '../../../maps'
import type { State, V3 } from '../../../types'
import { BALCONY, COTE, DECK, GATE, LANES, LEANS, LINE, PILE, ROUND, TRUNK } from './plan'
import { WASH } from './balcony'

const w = buildNow(MAPS.alp!)
const tries = Number(process.argv[2] ?? 10), only = process.argv[3]
const Y = BALCONY.y, ridge: V3[] = [[0, DECK.y, TRUNK.north + 3], ...ROUND, [0, TRUNK.y, 24], [0, TRUNK.y, 40], [0, TRUNK.y, COTE.z + 1]]
const wood: V3[] = [[-54, 22.4, 47.8], [LANES.wall, 23, PILE.south - 5], [LANES.wall, 30, 20], [LANES.wall, 34, 1], [LANES.out, 38, 12], [LANES.out, 44, 36], [LANES.out, Y, 46], [-43, Y, 51]]
/** Points one after the other: he is at one when he is so near it. `end`: there he wants to be. */
interface Way { from: string; by: readonly V3[]; end(s: State): boolean; most?: number; /** Whoever holds only W gets there too. */ gate?: true }
const rang = (s: State): boolean => ((s.cast['bell.hut'] as { rang: number } | undefined)?.rang ?? 0) > 0
const WAYS: Record<string, Way> = {
  'through the wood to the bell': { from: 'hut.pile', by: [...wood, [-20, Y, 53.5], [0, Y, 54], [20, Y, 51.5], [36, Y, 50.6], GATE[0], GATE[1], [45.6, 71, 57], [32, 75, 17], [18, 81, -21.8], [3.4, DECK.y, -45.5], [0.4, DECK.y, -49], ...ridge], end: rang, most: 240 },
  'through the wood into the barrel': { from: 'hut.pile', by: [...wood, [-20, Y, 53.5], [0, Y, 54], [20, Y, 51.5], [36, Y, 50.6], GATE[0], GATE[1], [45.6, 71, 57], [32, 75, 17], [18, 81, -21.8], [3, DECK.y, -45.5], [1.6, DECK.y, -49]], end: (s) => s.held === 'hut.barrel', most: 240, gate: true },
  'over the wedge to the bell': { from: 'hut.gate', by: [[0, 77, -116], [0, 85, -90], [0, 88, -66], [0, DECK.y, -54], ...ridge], end: rang, most: 120 },
  'down the gutter into the barrel': { from: 'hut.ridge', by: [[1.5, DECK.y, -50.6], [5, DECK.y, -49.6]], end: (s) => s.held === 'hut.barrel', most: 60 },
  'out of the barrel and up again': { from: 'hut.hoist', by: [[45.6, 23, 66], [45.6, 71, 57], [32, 75, 17], [18, 81, -21.8], [3.4, DECK.y, -45.5], [1.5, DECK.y, -49]], end: (s) => s.rail?.id === 'hut.run', most: 90, gate: true },
  'along the rail and over the line': { from: 'hut.balcony', by: [[-20, Y, 53.5], [0, Y, 54], [20, Y, 51.5], [34, Y, 50.6], [38.4, Y, 52.4], LEANS[0], LEANS[1], [-12, BALCONY.rail, BALCONY.front], [-30, BALCONY.rail, BALCONY.front], LINE[0]], end: (s) => s.rail?.id === WASH && s.rail.along > 70, most: 120 },
}
for (const [name, { from, by, end, most = 90, gate }] of Object.entries(WAYS)) {
  if (only && !name.includes(only)) continue
  const row: string[] = []
  for (const who of [...Object.keys(HANDS), ...(gate ? ['W alone'] : [])] as (Hand | 'W alone')[]) {
    const times: number[] = [], falls: string[] = []
    const n = who === 'W alone' ? 2 : tries
    for (let seed = 1; seed <= n; seed++) {
      const spot = w.spots[from]!, s = create(w, { seed, ride: 'wheel', at: spot })
      Object.assign(s.ride, { v: 3 })
      s.saves = who === 'beginner' ? 0 : 99
      let i = 0, best = 0
      const goal = (st: State): Goal | null => {
        const at = st.ride.at
        // The nearest of those that are still to come, but none that he has not been near. (Beside the trunk on the ridge is near enough: who had come off it went round such a point for two minutes.)
        while (i < by.length - 1 && Math.hypot(by[i]![0] - at[0], by[i]![2] - at[2]) < (by[i]![1] === TRUNK.y ? 3.4 : i > by.length - 4 ? 1.6 : 2.6) && Math.abs(by[i]![1] - at[1]) < 5) i++
        return { to: by[i]!, most: Math.abs(by[i]![1] - DECK.y) < 0.5 ? 5.5 : 7 }
      }
      const me = who === 'W alone' ? () => ({ drive: 1 }) : hand(who, seed, goal)
      for (; s.tick < most * 60 && !end(s);) {
        const was = !!s.fall
        step(w, s, me(s))
        best = Math.max(best, i)
        if (s.fall && !was) {
          falls.push(s.ride.at.map((v) => v.toFixed(0)).join(' '))
          if (process.env.LOUD) console.log(`  ${who} ${seed} at ${(s.tick / 60).toFixed(1)} s: ${s.fall.kind} ${s.ride.at.map((v) => v.toFixed(1)).join(' ')} on the way to ${by[i]!.map((v) => v.toFixed(0)).join(' ')}`)
          // Whoever has fallen begins this way anew.
          break
        }
      }
      if (end(s)) times.push(s.tick / 60)
      else if (!s.fall && process.env.LOUD) console.log(`  ${who} ${seed} is at ${s.ride.at.map((v) => v.toFixed(1)).join(' ')} after ${most} s, ${s.rail?.id ?? s.held ?? ''}`)
    }
    row.push(`${who} ${times.length}/${n}${times.length ? ` in ${(times.reduce((a, b) => a + b, 0) / times.length).toFixed(0)} s` : ''}`)
  }
  console.log(`${name}: ${row.join(' · ')}`)
}

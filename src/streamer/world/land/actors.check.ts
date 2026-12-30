// tsx src/streamer/world/land/actors.check.ts [spot,spot...] [rows]: what drawing everybody who moves costs of our own time, one after the other, in milliseconds a picture.
// The autopilot rolls 20 s from each spot; every half second everybody in sight is drawn a few times and the best time counts, so a busy machine does not matter much.
// `as played`: what `live` really takes, picture after picture, where most of them keep their drawing for a while (kept.ts).
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { shotOf, viewOf } from '../draw/eye'
import { MAPS } from '../maps'
import { create, eyeOf, step } from '../ride'
import { pilot } from './pilot'
import { buildNow } from './build'
import { himself, live } from './stage'

const w = buildNow(MAPS.island)
const names = (process.argv[2] || 'start,ring.gate-plate,ring.bell,ring.hill,ring.party,ring.cartons,trail.gate,exit.gate,coast.gate,flips.gate,rally.gate,heap.gate,heap.terrace').split(',')
const rows = Number(process.argv[3] ?? 7)
const sink = new Sink()
const all = new Map<string, { ms: number; most: number; corners: number; pictures: number }>()
let pictures = 0
for (const spot of names) {
  const s = create(w, { seed: 1, ride: 'wheel', at: w.spots[spot]! })
  const auto = pilot()
  const here = new Map<string, number>()
  let n = 0, him = 0, most = 0
  const played: number[] = []
  for (let i = 1; i <= 1200; i++) {
    step(w, s, auto(w, s))
    const eye = eyeOf(w, s, 1054 / 593)
    const shot = shotOf(eye, viewOf(eye, 1054 / 593), 1054, 593)
    const t = performance.now()
    live(sink, w, s, shot)
    played.push(performance.now() - t)
    if (i % 30) continue
    const cost = (f: () => void): [number, number] => {
      let best = Infinity
      for (let k = 0; k < 4; k++) { sink.clear(); const t = performance.now(); f(); best = Math.min(best, performance.now() - t) }
      return [best, sink.n / FLOATS]
    }
    let sum = 0
    for (const a of w.actors) {
      const me = s.cast[a.id]
      if (me === undefined || Math.hypot(a.at[0] - shot.at[0], a.at[2] - shot.at[2]) >= (a.seen ?? a.wakes ?? 120) + 60) continue
      const [ms, corners] = cost(() => a.draw(me, sink, s, shot, w))
      sum += ms
      here.set(a.id, (here.get(a.id) ?? 0) + ms)
      const e = all.get(a.id) ?? { ms: 0, most: 0, corners: 0, pictures: 0 }
      Object.assign(e, { ms: e.ms + ms, most: Math.max(e.most, ms), corners: Math.max(e.corners, corners), pictures: e.pictures + 1 })
      all.set(a.id, e)
    }
    const [mine] = cost(() => himself(sink, w, s, shot))
    him += mine; n++; pictures++; most = Math.max(most, sum + mine)
  }
  const list = [...here].sort((a, b) => b[1] - a[1])
  const sum = list.reduce((t, [, ms]) => t + ms, 0)
  played.sort((a, b) => a - b)
  const as = `as played ${played[600]!.toFixed(2)}, one in twenty over ${played[1140]!.toFixed(2)}`
  console.log(`${spot.padEnd(18)} ${as}; all drawn ${((sum + him) / n).toFixed(2)} ms, at most ${most.toFixed(2)}; he ${(him / n).toFixed(2)}; ${list.slice(0, rows).map(([id, ms]) => `${id} ${(ms / n).toFixed(2)}`).join(', ')}`)
}
console.log('\neverybody by what he costs over the whole tour')
for (const [id, e] of [...all].sort((a, b) => b[1].ms - a[1].ms).slice(0, 24)) console.log(`${id.padEnd(26)} ${(e.ms / pictures).toFixed(3)} ms a picture, ${(e.ms / e.pictures).toFixed(2)} when he is there, at most ${e.most.toFixed(2)}, ${Math.round(e.corners / 3)} triangles`)

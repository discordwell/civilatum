// tsx src/streamer/world/land/asleep.check.ts [map]: an actor is drawn from farther off (`seen`) than it is awake (`wakes`), so its picture goes on by the clock while its state stands
// still. Somebody rolls over all that each of them draws and leaves; is it still as large half an hour later? A sheet of paper on the Heap that lay open grew over the whole sky (2026-12-29).
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { MAPS } from '../maps'
import { create, step } from '../ride'
import type { Eye, V3 } from '../types'
import { buildNow } from './build'
import { lens } from './lens'

/** Ticks after he has left. */
const LATER = [60, 600, 3000, 3700, 4500, 7300, 11000, 36000, 108000]
/** What an actor draws, in squares so wide; he rolls over so many of them at most. */
const SQUARE = 5, VISITS = 14

for (const [name, map] of Object.entries(MAPS)) {
  if (process.argv[2] && process.argv[2] !== name) continue
  const w = buildNow(map)
  let [grew, met] = [0, 0]
  for (const a of w.actors) {
    // Drawn only while it is awake: there it cannot happen.
    if ((a.seen ?? a.wakes ?? 120) <= (a.wakes ?? 120)) continue
    met++
    const s = create(w, { seed: 3, ride: 'wheel' })
    const drawn = (tick: number): Sink => {
      const sink = new Sink()
      const eye: Eye = { at: [a.at[0] + 60, a.at[1] + 20, a.at[2]], aim: a.at, up: [0, 1, 0], wide: 0.9 }
      if (s.cast[a.id] !== undefined) a.draw(s.cast[a.id], sink, { ...s, tick }, lens(eye, 1054, 593))
      return sink
    }
    const points = (sink: Sink): V3[] => Array.from({ length: sink.n / FLOATS }, (_, i) => [sink.data[i * FLOATS]!, sink.data[i * FLOATS + 1]!, sink.data[i * FLOATS + 2]!])
    // Near it, so that it is awake and has begun.
    Object.assign(s.ride, { at: [a.at[0], a.at[1], a.at[2]] })
    step(w, s, { drive: 0, lean: 0 })
    const squares = new Map<string, V3>()
    for (const p of points(drawn(s.tick))) squares.set(`${Math.round(p[0] / SQUARE)} ${Math.round(p[2] / SQUARE)}`, p)
    const all = [...squares.values()]
    for (let i = 0; i < all.length; i += Math.max(1, all.length / VISITS)) {
      const p = all[Math.floor(i)]!, yaw = i * 2.4
      const [x, z] = [p[0] - Math.cos(yaw) * 5, p[2] + Math.sin(yaw) * 5]
      s.fall = null
      Object.assign(s.ride, { at: [x, w.solid.under(x, p[1] + 4, z)?.y ?? p[1], z], yaw, v: 6 })
      for (let n = 0; n < 100; n++) step(w, s, { drive: 1, lean: 0 })
    }
    if (s.cast[a.id] === undefined) continue
    const reach = (tick: number): number => points(drawn(tick)).reduce((far, p) => {
      const d = Math.hypot(p[0] - a.at[0], p[1] - a.at[1], p[2] - a.at[2])
      return Number.isNaN(d) ? Infinity : Math.max(far, d)
    }, 0)
    const now = Math.max(reach(s.tick), reach(s.tick + 30))
    const bad = LATER.map((t) => [t, reach(s.tick + t)] as const).find(([, far]) => far > now * 1.5 + 25)
    if (bad) {
      grew++
      console.log(`${name} ${a.id}: ${now.toFixed(0)} m now, ${bad[1].toFixed(0)} m after ${bad[0] / 60} s (awake within ${a.wakes ?? 120}, seen within ${a.seen ?? 120})`)
    }
  }
  console.log(`${name}: ${met} of ${w.actors.length} actors are drawn while they sleep, ${grew} of them grow`)
}

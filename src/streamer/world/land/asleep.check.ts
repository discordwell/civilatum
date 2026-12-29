// tsx src/streamer/world/land/asleep.check.ts [map]: an actor is drawn from farther off (`seen`) than it is awake (`wakes`), so its picture goes on by the clock while its state stands
// still. Somebody meets each of them for ten seconds and leaves; is it still as large half an hour later? A sheet of paper on the Heap that lay open grew over the whole sky (2026-12-29).
import { FLOATS, Sink } from '../../deadwatch/ending/mesh'
import { MAPS } from '../maps'
import { create, step } from '../ride'
import type { Eye, V3 } from '../types'
import { buildNow } from './build'
import { lens } from './lens'

const LATER = [60, 600, 3000, 3700, 4500, 7300, 11000, 36000, 108000]

for (const [name, map] of Object.entries(MAPS)) {
  if (process.argv[2] && process.argv[2] !== name) continue
  const w = buildNow(map)
  let grew = 0
  for (const a of w.actors) {
    // Drawn only while it is awake: there it cannot happen.
    if ((a.seen ?? a.wakes ?? 120) <= (a.wakes ?? 120)) continue
    const s = create(w, { seed: 3, ride: 'wheel' })
    const go = (keys: object, n: number): void => { for (let i = 0; i < n; i++) step(w, s, { drive: 1, lean: 0, ...keys }) }
    for (const side of [0, 2, 4]) {
      const [x, z] = [a.at[0] + Math.cos(side) * 9, a.at[2] - Math.sin(side) * 9]
      const at: V3 = [x, w.solid.under(x, a.at[1] + 6, z)?.y ?? a.at[1], z]
      Object.assign(s.ride, { at, yaw: side + Math.PI, v: 6 })
      s.fall = null
      go({}, 60)
      go({ jump: side === 2 }, 2)
      go({ lean: side === 4 ? 1 : 0 }, 140)
    }
    const me = s.cast[a.id]
    if (me === undefined) continue
    const reach = (tick: number): number => {
      const sink = new Sink()
      const eye: Eye = { at: [a.at[0] + 60, a.at[1] + 20, a.at[2]], aim: a.at, up: [0, 1, 0], wide: 0.9 }
      a.draw(me, sink, { ...s, tick }, lens(eye, 1054, 593))
      let far = 0
      for (let i = 0; i < sink.n; i += FLOATS) far = Math.max(far, Math.hypot(sink.data[i]! - a.at[0], sink.data[i + 1]! - a.at[1], sink.data[i + 2]! - a.at[2]) || (Number.isNaN(sink.data[i]!) ? Infinity : 0))
      return far
    }
    const now = Math.max(reach(s.tick), reach(s.tick + 30))
    for (const t of LATER) {
      let far: number
      try { far = reach(s.tick + t) } catch (e) { far = NaN; console.log(name, a.id, 'throws after', t / 60, 's:', String(e).slice(0, 90)) }
      if (!(far < now * 1.5 + 25)) { grew++; console.log(`${name} ${a.id}: ${now.toFixed(0)} m now, ${far.toFixed(0)} m after ${t / 60} s (awake within ${a.wakes ?? 120}, seen within ${a.seen ?? a.wakes ?? 120})`); break }
    }
  }
  console.log(name, w.actors.length, 'actors,', grew, 'grow')
}

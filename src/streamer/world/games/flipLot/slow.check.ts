// tsx src/streamer/world/games/flipLot/slow.check.ts: which picture of the first 18 seconds takes long, and in whose drawing.
import { Sink } from '../../../deadwatch/ending/mesh'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { live } from '../../land/stage'
import { create, eyeOf, step } from '../../ride'
import { rules as game } from './rules'
const w = buildNow(game.map), s = create(w, { ride: 'stunt', seed: 1 })
s.game = game.begin(s, w, 0)
const r = s.game as any, sink = new Sink()
const rows: [number, string, number, number][] = []
for (const a of w.actors) { const d = a.draw; (a as any).draw = (...x: any[]) => { const t = performance.now(); (d as any)(...x); rows.push([s.tick, a.id, performance.now() - t, r.t]) } }
for (let f = 0; f < 60 * 18; f++) {
  if (f === 60) game.key!(r, 'w', s, w)
  const t0 = performance.now()
  const k = game.input!(r, s, w, { drive: 1 })
  if (!game.holds!(r, s)) step(w, s, k)
  game.step(r, s, w, k)
  const t1 = performance.now()
  const eye = game.eye!(r, s, w, eyeOf(w, s))!
  const shot = lens(eye, 1054, 593)
  live(sink, w, s, shot, (k2: any, s2: any, h: any) => { const t = performance.now(); game.draw!(r, k2, s2, w, h); rows.push([s.tick, 'game.draw', performance.now() - t, r.t]) })
  const t2 = performance.now()
  rows.push([s.tick, 'rules', t1 - t0, r.t], [s.tick, 'all drawing', t2 - t1, r.t])
}
for (const who of [...new Set(rows.map((x) => x[1]))]) {
  const mine = rows.filter((x) => x[1] === who).sort((a, b) => b[2] - a[2])
  const mean = mine.reduce((n, x) => n + x[2], 0) / mine.length
  if (mine[0]![2] > 3 || mean > 0.3) console.log(`${who.padEnd(16)} mean ${mean.toFixed(2)} ms, worst ${mine.slice(0, 5).map((x) => `${x[2].toFixed(1)} at ${x[0]}`).join(', ')}`)
}

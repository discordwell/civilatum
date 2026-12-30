// node node_modules/tsx/dist/cli.mjs src/streamer/world/film/scenes.check.ts [id,id] [cut]: what is great in each of the ten, and the cut the film makes of it.
import { dot, sub, unit } from '../../deadwatch/ending/mesh'
import { GAMES } from '../games'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create, step } from '../ride/engine'
import { greats } from './best'
import { cutFilm } from './cut'
import { forget, remember, tape } from './memory'
import { SCENES, spotOf } from './scenes'
import { at3 } from './track'
import type { V3 } from '../types'

const game = await GAMES.bigCheese!()
const w = buildNow(game.map)
for (const scene of SCENES) {
  if (process.argv[2] && !process.argv[2].split(',').includes(scene.id)) continue
  forget()
  const s = create(w, { ride: 'wheel', seed: 3, at: spotOf(w, scene), found: scene.hats })
  s.game = game.begin(s, w, 0)
  const keys = scene.keys()
  const path: string[] = []
  for (let i = 0; i < scene.long * 60; i++) {
    const k = keys(s, w, i), input = game.input?.(s.game, s, w, k) ?? k
    step(w, s, input)
    game.step(s.game, s, w, input)
    remember(w, game, s, k)
    if (i % 60 === 0) path.push(s.ride.at.map(Math.round).join(',') + (s.fall ? `(${s.fall.kind})` : s.rail ? `[${s.rail.id}]` : ''))
  }
  const t = tape()!
  console.log(`\n== ${scene.id}: ${path.join(' ')}`)
  for (const g of greats(t, t.from, t.to)) console.log('  ', g.what, g.name ?? '', `${((g.at - t.from) / 60).toFixed(1)} s, worth ${g.worth.toFixed(1)}`, g.metres ? `${g.metres.toFixed(1)} m` : '')
  const from = performance.now()
  const work = cutFilm(t, Number(process.argv[3] ?? 0))
  let got = work.next(), long = 0
  while (!got.done) {
    const a = performance.now()
    got = work.next()
    long = Math.max(long, performance.now() - a)
  }
  const f = got.value
  console.log(`   film about ${f.great.what} ${f.great.name ?? ''}: ${((f.track.to - f.track.from) / 60).toFixed(1)} s of the run, ${(f.ticks.length / 60).toFixed(1)} s of film; ${f.track.true ? 'exactly' : 'NOT EXACT'}; made in ${(performance.now() - from).toFixed(0)} ms, longest piece ${long.toFixed(0)}`)
  for (const x of f.shots) {
    // How quietly it turns: degrees a tick at most, and the hardest jerk; and where he is in the picture at its worst, 1 its edge.
    let [turn, jerk, edge, last, was] = [0, 0, 0, null as V3 | null, 0]
    for (let k = x.a; k < x.b; k++) {
      const e = x.eye(k, 16 / 9), way = unit(sub(e.aim, e.at))
      const now = last ? (Math.acos(Math.min(1, dot(last, way))) * 180) / Math.PI : 0
      if (k > x.a + 1) jerk = Math.max(jerk, Math.abs(now - was))
      turn = Math.max(turn, now)
      ;[last, was] = [way, now]
      const p = lens(e, 1600, 900).see(at3(f.track.him, k))
      edge = Math.max(edge, p ? Math.max(Math.abs(p.x / 800 - 1), Math.abs(p.y / 450 - 1)) : 9)
    }
    console.log(`     ${x.kind} ${x.side} ${(x.a / 60).toFixed(1)}-${(x.b / 60).toFixed(1)} ${x.score.toFixed(2)}  turns ${turn.toFixed(2)}, jerks ${jerk.toFixed(2)}, he is at ${edge.toFixed(2)}${jerk > 0.6 ? '  JERK' : ''}${edge > 1 ? '  OUT' : ''}`)
  }
}

// node node_modules/tsx/dist/cli.mjs src/streamer/world/film/scenes.check.ts [id]: what is great in each of the ten, and the cut the film makes of it.
import { GAMES } from '../games'
import { buildNow } from '../land/build'
import { create, step } from '../ride/engine'
import { greats } from './best'
import { cutFilm } from './cut'
import { forget, remember, tape } from './memory'
import { SCENES, spotOf } from './scenes'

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
  const work = cutFilm(t)
  let got = work.next(), long = 0
  while (!got.done) {
    const a = performance.now()
    got = work.next()
    long = Math.max(long, performance.now() - a)
  }
  const f = got.value
  console.log(`   film about ${f.great.what} ${f.great.name ?? ''}: ${((f.track.to - f.track.from) / 60).toFixed(1)} s of the run, ${(f.ticks.length / 60).toFixed(1)} s of film; ${f.track.true ? 'exactly' : 'NOT EXACT'}; made in ${(performance.now() - from).toFixed(0)} ms, longest piece ${long.toFixed(0)}`)
  for (const x of f.shots) console.log(`     ${x.kind} ${x.side} ${(x.a / 60).toFixed(1)}-${(x.b / 60).toFixed(1)} ${x.score.toFixed(2)}`)
}

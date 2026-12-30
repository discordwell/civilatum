import { FLOATS, Sink, stamp } from '../../deadwatch/ending/mesh'
import { GAMES } from '../games'
import { buildNow } from '../land/build'
import { create, step } from '../ride/engine'
import type { Frame, V3 } from '../types'
import { between, cast, still } from './crowns'
import { cutFilm } from './cut'
import { remember, tape } from './memory'
import { SCENES, spotOf } from './scenes'
import { at3 } from './track'
const game = await GAMES.bigCheese!()
const w = buildNow(game.map)
const film = (id: string, n: number) => {
  const scene = SCENES.find((x) => x.id === id)!
  const s = create(w, { ride: 'wheel', seed: 3, at: spotOf(w, scene), found: scene.hats })
  s.game = game.begin(s, w, 0)
  const keys = scene.keys()
  for (let i = 0; i < scene.long * 60; i++) {
    const k = keys(s, w, i), input = game.input?.(s.game, s, w, k) ?? k
    step(w, s, input)
    game.step(s.game, s, w, input)
    remember(w, game, s, k)
  }
  const g = cutFilm(tape()!, n)
  for (;;) { const x = g.next(); if (x.done) return x.value }
}
const c = film('cannon', 0)
console.log('sun', w.map.weather.sun, 'card', c.card.at, 'he', c.track.last.ride.at, c.track.last.place, w.map.places.map((p) => `${p.id} ${p.light?.sun ?? ''}`).join(' | '))
const f = film('beetle', 1)
for (const t of [40, 120, 180]) {
  const e = f.shots[0]!.eye(t, 1.78), him = at3(f.track.him, t)
  const sink = new Sink()
  console.log(t, e.at, him, 'still', still(w, e.at, him), 'cast', between(cast(w, f.track.first, e, sink), e.at, him))
  for (const { prop, at, n } of w.copies) {
    const part = new Sink(); prop.draw(part)
    for (let i = 0; i < n; i++) {
      const q = at.subarray(i * 12, i * 12 + 12)
      if (Math.hypot(q[0]! - e.at[0], q[2]! - e.at[2]) > 25) continue
      sink.clear()
      const v = (k: number) => [q[k]!, q[k + 1]!, q[k + 2]!] as V3
      stamp(sink, part, { o: v(0), x: v(3), y: v(6), z: v(9) } as Frame)
      const hits = between(sink, e.at, him)
      if (hits) console.log('  ', prop.id, hits, 'solid', String(prop.solid).slice(0, 30), v(0), part.n / FLOATS)
    }
  }
  for (const [i, l] of w.loose.entries()) if (Math.hypot(l.at[0] - e.at[0], l.at[2] - e.at[2]) < 4) console.log('   loose', i, l.kind.id, l.at)
}

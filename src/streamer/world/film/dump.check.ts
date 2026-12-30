import { add, cross, sub, unit, Sink, stamp } from '../../deadwatch/ending/mesh'
import { GAMES } from '../games'
import { buildNow } from '../land/build'
import { create, step } from '../ride/engine'
import type { Frame, V3 } from '../types'
import { between, cast, still } from './crowns'
import { cutFilm } from './cut'
import { remember, tape } from './memory'
import { SCENES, spotOf } from './scenes'
import { at3 } from './track'
import { eachLoose } from '../ride/loose'
import { lens } from '../land/lens'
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
const f = film('beetle', 1)
for (const t of [40, 120]) {
  const e = f.shots[0]!.eye(t, 1.78), st = f.track.stands[t / 40]!
  const shot = lens(e, 1920, 1080)
  const z = unit(sub(e.aim, e.at)), x = unit(cross(z, e.up)), y = cross(x, z), k = Math.tan(e.wide / 2)
  const ends: V3[] = []
  for (let i = -4; i <= 4; i++) for (let j = -2; j <= 2; j++) ends.push(add(e.at, add(add(z, x, (i / 4) * 0.95 * k * 1.78), y, (j / 2) * 0.95 * k), 8))
  const covers = (s: { data: Float32Array; n: number }) => ends.filter((q) => between(s, e.at, q)).length
  const tell = (name: string, s: Sink) => { const n = covers(s); if (n > 3) console.log(t, name, n, 'of', ends.length) }
  const eachK = new Sink()
  for (const a of w.actors) { const me = st.cast[a.id]; if (me === undefined) continue; eachK.clear(); a.draw(me as never, eachK, st, shot); tell(`actor ${a.id}`, eachK)
    for (const { prop, at, n } of a.copies?.(me as never) ?? []) { const part = new Sink(); prop.draw(part); eachK.clear(); for (let i = 0; i < n; i++) { const q = at.subarray(i * 12, i * 12 + 12); const v = (k: number) => [q[k]!, q[k + 1]!, q[k + 2]!] as V3; stamp(eachK, part, { o: v(0), x: v(3), y: v(6), z: v(9) }) } tell(`many ${a.id} ${prop.id}`, eachK) } }
  for (const b of w.blocks) tell(`block ${b.place} ${b.low.map(Math.round)}`, { data: b.data, n: b.data.length } as Sink)
  for (const { prop, at, n } of w.copies) { const part = new Sink(); prop.draw(part)
    for (let i = 0; i < n; i++) { const q = at.subarray(i * 12, i * 12 + 12); if (Math.hypot(q[0]! - e.at[0], q[2]! - e.at[2]) > 60) continue
      const v = (k: number) => [q[k]!, q[k + 1]!, q[k + 2]!] as V3; eachK.clear(); stamp(eachK, part, { o: v(0), x: v(3), y: v(6), z: v(9) } as Frame); tell(`copy ${prop.id} ${v(0).map((n) => n.toFixed(1))} solid ${String(prop.solid).slice(0, 30)}`, eachK) } }
  eachLoose(w, st, (kind, fr, i) => { if (Math.hypot(fr.o[0] - e.at[0], fr.o[2] - e.at[2]) > 60) return; const part = new Sink(); kind.draw(part); eachK.clear(); stamp(eachK, part, fr); tell(`loose ${kind.id} ${i}`, eachK) })
}

import { expect, it } from 'vitest'
import { dot, FLOATS, len, mix3, Sink, sub, unit } from '../../../deadwatch/ending/mesh'
import { fleshed, found } from '../../cast/craft/flesh'
import { game } from '../../games/alp'
import { hero, type HeroFrames } from '../../hero'
import { cheeseOf, framesOf } from '../../hero/bones'
import { domeOf } from '../../hero/dome'
import { relative } from '../../hero/frame'
import { meOf, riders } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import type { State, V3 } from '../../types'
import { alpHats } from '../hats/index'
import { drawn, laid, piled, WHO } from './piled'

const w = buildNow(game.map), his = new Sink(), one = new Sink()
const begins = (): State => { const s = create(w, { ride: 'wheel', seed: 3, at: w.spots['meadow.view']! }); for (let t = 0; t < 5; t++) step(w, s, { drive: 1 }); return s }
const draws = (s: State, frames: HeroFrames = {}): V3 => { his.clear(); return hero(his, s, w, lens(eyeOf(w, s, 1.7), 1600, 900), frames) }

// Under the snail one had seen the hill behind her, and a brown disc hovered over the sleeping dormouse (two art directors, 2027-01-01).
it.each(['snail', 'dormouse', 'frog', 'hedgehog', 'marmot'])('the %s touches his helmet, and who lies on it does so along the middle of him', (who) => {
  const s = begins()
  Object.assign(meOf(s, who)!, { does: 'rides', since: s.tick - 900, nth: 0, up: 0, rode: s.tick - 900 })
  for (let t = 1; t <= 120; t++) {
    step(w, s, { drive: s.ride.v < 5 ? 1 : 0 })
    const frames: HeroFrames = {}, top = draws(s, frames)
    one.clear()
    riders(one, w, s, lens(eyeOf(w, s, 1.7), 1600, 900), top, frames)
    if (t % 40) continue
    const { bones: b } = found(one.data, 0)!, ahead = unit([b[0]!, b[4]!, b[8]!]), foot: V3 = [b[3]!, b[7]!, b[11]!], shell = domeOf(frames.lid!), skin = fleshed(one, 'outline')
    // How far the lowest of him is over the shell, in metres, a hand's breadth at a time from behind to the front.
    const over = new Map<number, number>()
    for (let i = 0; i < skin.n; i += FLOATS) {
      const p: V3 = [skin.data[i]!, skin.data[i + 1]!, skin.data[i + 2]!], off = sub(p, shell.o), out = Math.hypot(...[shell.x, shell.y, shell.z].map((a) => dot(off, a) / dot(a, a))), along = Math.round(dot(sub(p, foot), ahead) * 10)
      if (dot(off, shell.y) > 0) over.set(along, Math.min(over.get(along) ?? 9, (1 - 1 / out) * len(off)))
    }
    expect(Math.min(...over.values()), 'the nearest of him').toBeLessThan(0.03)
    if (who === 'snail' || who === 'dormouse') for (const at of [-3, 0, 3]) expect(over.get(at), `${at} tenths of a metre before his middle`).toBeLessThan(0.05)
  }
})

// The hat had hung on his back as soon as somebody sat up there, and where two of them did the one stood in the air over the other (two art directors, 2027-01-02).
it.each(WHO)('the %s sits on whatever hat he has on', (who) => {
  for (const { id } of alpHats) {
    const d = drawn(w, piled(w, [id], [who], 30)), { gap, on } = laid(d.him, d.each.get(who)!, { ...d.frames.lid!, y: d.frames.seat!.y })
    expect(gap, `over the ${id}`).toBeLessThan(0.03)
    expect(on, `on the ${id}`).toBeGreaterThan(0)
  }
})
it('the frog sits on the house of the snail and keeps off her eyes', () => {
  for (const ticks of [30, 75, 140]) {
    const s = piled(w, ['felt'], ['snail', 'frog'], ticks), d = drawn(w, s), frog = d.each.get('frog')!, one = new Sink()
    expect(laid(d.each.get('snail')!, frog, d.frames.lid!).gap).toBeLessThan(0.03)
    riders(one, { ...w, actors: w.actors.filter((a) => a.id === 'snail') }, s, lens(eyeOf(w, s, 1.7), 1600, 900), draws(s), d.frames)
    const { it: her, bones } = found(one.data, 0)!
    for (const eye of ['eyeR', 'eyeL']) {
      const b = her.names.indexOf(eye) * 12, at: V3 = [bones[b + 3]!, bones[b + 7]!, bones[b + 11]!]
      let near = Infinity
      for (let i = 0; i < frog.n; i += FLOATS) near = Math.min(near, len(sub([frog.data[i]!, frog.data[i + 1]!, frog.data[i + 2]!], at)))
      expect(near, `tick ${ticks}, ${eye}`).toBeGreaterThan(0.1)
    }
  }
})
// By night it had hung askew in the air before his helmet.
it('however he rides, his hat tips no more than twelve degrees against his helmet, and touches it all round', () => {
  const s = piled(w, ['felt'], [], 5)
  for (let t = 0; t < 420; t++) {
    step(w, s, { drive: t % 120 < 70 ? 1 : -1, lean: t % 90 > 60 ? 1 : t % 90 > 40 ? -1 : 0, jump: t % 200 === 100 })
    const frames: HeroFrames = {}
    draws(s, frames)
    if (s.fall) continue
    const { lid, seat } = frames, tips = Math.acos(Math.min(1, dot(unit(lid!.y), unit(seat!.y)))) * 180 / Math.PI
    expect(tips, `tick ${t}`).toBeLessThan(12.1)
    if (t % 20) continue
    // How far the lowest of it is over the shell, in each third of the way round.
    const shell = domeOf(lid!), skin = fleshed(his, 'outline'), over = [9, 9, 9]
    for (let i = 0; i < skin.n; i += FLOATS) {
      const off = sub([skin.data[i]!, skin.data[i + 1]!, skin.data[i + 2]!], shell.o), [x, y, z] = [shell.x, shell.y, shell.z].map((a) => dot(off, a) / dot(a, a)) as [number, number, number], third = Math.floor(((Math.atan2(z, x) / Math.PI + 1) / 2) * 2.999), out = Math.hypot(x, y, z)
      if (y > 0.3 && out > 0.8) over[third] = Math.min(over[third]!, (1 - 1 / out) * len(off))
    }
    expect(Math.max(...over), `tick ${t}: ${over.map((v) => v.toFixed(3)).join(' ')}`).toBeLessThan(0.05)
  }
})

// Deep in a bend his hand had gone into the rind and come out of the cut again, a hand and half an arm by themselves (a stranger, 2027-01-01).
it('no hand of his and no arm goes through his cheese, however he leans', () => {
  for (const lean of [-1, 1]) {
    const s = begins()
    for (let t = 0; t < 600; t++) {
      step(w, s, { drive: 1, lean: t % 90 > 50 ? lean : 0 })
      draws(s)
      const f = framesOf(his), c = cheeseOf(his)
      if (!f || !c || s.fall || s.ride.air) continue
      for (const i of [0, 1]) for (const u of [0.5, 1]) {
        const [x, y, z] = relative(c, mix3(f[10 + 3 * i]!.o, f[5 + i]!.o, u)), R = len(c.y)
        expect(Math.min((1 - Math.hypot(x, y)) * R, (0.5 - Math.abs(z)) * R), `tick ${s.tick}, ${u === 1 ? 'hand' : 'forearm'} ${i}`).toBeLessThan(0.1)
      }
    }
  }
})

import { atIn, hex, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { at, block, ink, metal, sides, white } from '../../../roll/props/kit'
import { cheer } from '../../isle/finds'
import { whatFor } from '../../isle/whatfor'
import { say } from '../../ride'
import { CONE } from '../../ride/things'
import { INK, write } from '../../signs'
import { STUFF, type Actor, type RGB, type Shot, type Site, type State, type V3 } from '../../types'
import { along } from './road'

// YOUR SPEED, on the long way from the ox to Last Exit: it tells everybody how fast he is, and by hand somebody has written under it who holds
// the record. Before it a few cones stand in the middle of the road, for whoever goes too fast already.

const S = 334, SIDE = 10.2
/** It sees him so far away, and looks again every so many ticks; and so far before it is where it counts, for there one still has all of it in the picture. */
const SEES = 46, LOOKS = 8, COUNTS = 17
/** The ox who lies on this road has been past here once. */
const FIRST = 4
const HIGH = 4.1, half: V3 = [0.13, 1.55, 2.15]
const fast = hex(0x4dff8a), fair = hex(0xffd43a), slow = hex(0xff5a4a), dark = hex(0x1b1426), tape = hex(0xe9c68c)

interface Speed {
  /** What it shows, and since when it has shown something of its own: a squeak, a fall. */
  kmh: number | null
  word: { text: string; till: number } | null
  /** The most anybody has gone past it; and the tick of the last time that was more than ever. */
  best: number
  proud: number
  /** The best before this one was his own already, and no longer the ox's. */
  own?: boolean
  /** He has been counted, and is once more when he comes back. */
  counted: boolean
}

export function speed(site: Site): void {
  const p = along(S, SIDE)
  const f = turned([p.x, site.land(p.x, p.z) - 0.1, p.z], p.yaw)
  site.draw((s) => {
    for (const k of sides) block(s, at(f, [0, 1.6, k * 1.3]), [0.1, 1.6, 0.1], metal, 0.03, STUFF.metal)
    block(s, at(f, [0, HIGH, 0]), half, ink, 0.1)
    for (const k of sides) block(s, at(f, [k * 0.05, HIGH, 0]), [half[0], half[1] - 0.12, half[2] - 0.12], white, 0.05)
    for (const g of faces(f)) {
      write(s, { ...g, o: atIn(g, [0, 0.98, 0.2]) }, 'YOUR SPEED', { high: 0.52, wide: 3.7, lines: 1, middle: true, colour: INK, seed: 4 })
    }
    for (const k of sides) block(s, at(f, [k * 0.09, HIGH - 0.42, 0]), [half[0], 0.82, 1.8], dark, 0.05)
  }, { solid: true, floor: 'metal', seen: 260 })
  site.actor(board(f))
  for (let i = 0; i < 6; i++) {
    const c = along(268 + i * 3.4, (i % 2 ? 1 : -1) * 0.9)
    site.loose(CONE, c.x, c.z)
  }
}

/** For whoever comes along the ring, and for whoever comes the other way: x to the right as one reads, z out of it. */
const faces = (f: Frame): Frame[] => sides.map((k) => ({ o: atIn(f, [0, HIGH, 0]), x: [f.z[0] * k, f.z[1] * k, f.z[2] * k] as V3, y: f.y, z: [f.x[0] * -k, f.x[1] * -k, f.x[2] * -k] as V3 }))

const board = (f: Frame): Actor<Speed> => ({
  id: 'speed', at: f.o, wakes: 90, seen: 150,
  begin: () => ({ kmh: null, word: null, best: FIRST, proud: 0, counted: false }),
  step(me, s) {
    const r = s.ride
    const d: V3 = [r.at[0] - f.o[0], r.at[1] - f.o[1], r.at[2] - f.o[2]]
    const far = Math.hypot(d[0], d[2])
    if (me.word && s.tick > me.word.till) me.word = null
    if (far > SEES || s.held) return void Object.assign(me, { kmh: null, counted: false })
    if (s.moments.some((m) => m.tick === s.tick && m.kind === 'fall')) me.word = { text: 'ow', till: s.tick + 100 }
    if (s.tick % LOOKS === 0) me.kmh = s.fall ? me.kmh : Math.round(r.v * 3.6)
    if (me.counted || far > COUNTS || s.fall) return
    me.counted = true
    const kmh = Math.abs(Math.round(r.v * 3.6))
    if (kmh > me.best) {
      Object.assign(me, { own: me.best > FIRST, best: kmh, proud: s.tick })
      say(s, 'ding', 3, f.o, 0.8, 'speed')
    } else say(s, 'tonk', 2, f.o, 0.3, 'speed')
  },
  heard(me, s) { me.word = { text: '!!', till: s.tick + 60 } },
  draw(me, sink, s, shot) { shows(me, sink, f, s, shot) },
})

const colour = (kmh: number): RGB => (kmh >= 28 ? fast : kmh >= 14 ? fair : slow)
function shows(me: Speed, sink: Parameters<Actor['draw']>[1], f: Frame, s: State, shot: Shot): void {
  const far = Math.hypot(f.o[0] - shot.at[0], f.o[2] - shot.at[2])
  if (far > 110) return
  const proud = me.proud > 0 && s.tick - me.proud < 130
  // Proud of him it blinks.
  const text = me.word?.text ?? (me.kmh === null ? '--' : proud ? (s.tick % 24 < 15 ? `${me.best}` : '') : `${me.kmh}`)
  const tint = me.word || me.kmh === null ? fair : proud ? fast : colour(Math.abs(me.kmh))
  const by = me.best > FIRST ? 'mouse' : 'ox'
  for (const g of faces(f)) {
    if (text) write(sink, { ...g, o: atIn(g, [0, -0.42, 0.235]) }, text, { high: 1.15, wide: 3.2, lines: 1, middle: true, colour: tint, fat: 0.8, seed: 2, stuff: STUFF.glow })
    // A strip of cardboard, hung on under it.
    const strip = turned([0, 0, 0], 0, 0, 0.03)
    const h: Frame = { o: atIn(g, [-0.2, -1.95, 0.06]), x: atIn({ ...g, o: [0, 0, 0] }, strip.x), y: atIn({ ...g, o: [0, 0, 0] }, strip.y), z: g.z }
    block(sink, h, [1.45, 0.34, 0.04], tape, 0.02, STUFF.card)
    write(sink, { ...h, o: atIn(h, [0, 0, 0.05]) }, `best: ${me.best} (${by})`, { high: 0.42, wide: 2.6, lines: 1, middle: true, seed: 9 })
  }
  if (!me.proud) return
  cheer(sink, s, shot, (s.tick - me.proud) / 100, me.proud, 4, 30)
  whatFor(sink, s, shot, me.own ? `your best: ${me.best}` : 'faster than the ox', (s.tick - me.proud) / 100)
}

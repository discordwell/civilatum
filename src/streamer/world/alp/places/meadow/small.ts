import { add, clamp, cross, dice, lerp, mix3, smooth, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { ball } from '../../../../deadwatch/ending/mesh'
import { piece } from '../../../cast/paint'
import { say } from '../../../ride/moments'
import type { Actor, Site, State, World } from '../../../types'
import { ALP } from '../../stuff'
import { skin, stone } from '../hut/timber'
import { COCK, MOLE, RACKS } from './plan'
import { rakeOf } from './rake'
import { limb } from './tools'

// Whoever lives on the high meadow and is small: grasshoppers, a lark, and a mole of whom one never sees more than the nose.

// ---- grasshoppers: grey-brown as the hay they sit on, and in the air they open wings as red as a poppy and rattle

const BROWN: RGB = [0.4, 0.34, 0.2], PALE: RGB = [0.58, 0.52, 0.33], OLIVE: RGB = [0.36, 0.38, 0.16], RED: RGB = [0.72, 0.13, 0.07], INK: RGB = [0.07, 0.06, 0.05]
function body(s: Sink, flies: boolean): void {
  limb(s, [[-1.02, 0.3, 0], [-0.6, 0.31, 0], [-0.1, 0.36, 0], [0.3, 0.42, 0]], (u) => 0.08 + 0.17 * Math.sin(0.25 + u * 1.5), (u) => (Math.floor(u * 9) % 2 ? BROWN : PALE), ALP.shell, 8)
  // The saddle over his neck, and his long face.
  limb(s, [[0.08, 0.47, 0], [0.34, 0.5, 0], [0.62, 0.48, 0]], (u) => 0.23 + 0.05 * Math.sin(u * 3), OLIVE, ALP.shell, 8)
  limb(s, [[0.55, 0.54, 0], [0.78, 0.47, 0], [0.84, 0.2, 0], [0.76, 0.1, 0]], (u) => 0.2 - 0.09 * u, PALE, ALP.shell, 7)
  for (const k of [-1, 1]) {
    ball(s, turned([0.76, 0.52, 0.16 * k], 0), [0.09, 0.115, 0.07], INK, ALP.eye, 7)
    limb(s, [[0.84, 0.58, 0.07 * k], [1.1, 0.86, 0.16 * k], [1.42, 0.98, 0.28 * k]], (u) => 0.024 - 0.012 * u, BROWN, ALP.horn, 4)
    const hip: V3 = [0.12, 0.36, 0.2 * k], knee: V3 = flies ? [-0.75, 0.42, 0.34 * k] : [-0.62, 0.98, 0.34 * k], foot: V3 = flies ? [-1.6, 0.2, 0.4 * k] : [-0.42, 0.02, 0.42 * k]
    limb(s, [hip, mix3(hip, knee, 0.4), knee], (u) => 0.05 + 0.13 * Math.sin((1 - u) * 2.5) ** 1.5, (u) => (u > 0.8 ? INK : OLIVE), ALP.shell, 6)
    limb(s, [knee, foot], (u) => 0.045 - 0.018 * u, RED, ALP.horn, 4)
    for (const [x, d] of [[0.2, -0.14], [0.5, 0.16]] as const) limb(s, [[x, 0.32, 0.17 * k], [x + d, 0.46, 0.42 * k], flies ? [x + d * 0.5, 0.24, 0.5 * k] : [x + d * 1.6, 0.01, 0.54 * k]], (u) => 0.045 - 0.022 * u, BROWN, ALP.horn, 4)
    // His cover, brown with a pale edge; and under it, when he flies, the red one.
    if (!flies) skin(s, [0, 0.35, 0.7, 1].map((u): V3[] => [[0.3 - u * 1.42, 0.62 - u * 0.12, 0.02 * k], [0.28 - u * 1.36, 0.5 - u * 0.1, (0.25 - 0.08 * u) * k], [0.3 - u * 1.3, 0.34, (0.26 - 0.1 * u) * k]]).map((r) => (k > 0 ? r : [...r].reverse())), (i, j) => mix3(BROWN, PALE, 0.5 * dice(i * 5 + j)) as RGB, ALP.leaf, false)
  }
}
const sits = piece((s: Sink) => body(s, false)), leaps = piece((s: Sink) => body(s, true))
/** Two pairs of wings, `up` how far: they are never still. */
function wings(s: Sink, f: Frame, up: number): void {
  for (const k of [-1, 1]) for (const [long, wide, back, c, edge] of [[1.55, 0.3, 0.12, BROWN, PALE], [1.35, 1.05, -0.3, RED, INK]] as const) {
    const rows = [0, 0.3, 0.6, 0.85, 1].map((u) => [0, 0.5, 1].map((v): V3 => {
      const w = u * long, h = Math.sin(up) * w + 0.06 * Math.sin(v * 9 + u * 4), x = 0.28 + back - v * wide * Math.sin(0.35 + u * 2.3) * 1.05
      return add(add(add(f.o, f.x, x), f.y, 0.52 + h), f.z, k * (0.1 + Math.cos(up) * w))
    }))
    skin(s, k > 0 ? rows : rows.map((r) => [...r].reverse()), (i) => (i > 2 ? edge : c), ALP.petal, false)
  }
}
interface Hop { from: V3; to: V3; yaw: number; tick: number; time: number }
interface HoppersMe { all: Hop[] }
function hoppers(site: Site): void {
  const [cx, cz] = COCK, on = (x: number, z: number, y = 0): V3 => [x, site.land(x, z) + y, z], [, near] = RACKS
  const seats: V3[] = [on(cx + 1.2, cz - 0.8, 4.6), on(33, -183, 0.6), on(50, -178.6, 1), on(63, -177.6, 1), on(77, -176.4, 1), [near!.at[0], site.land(...near!.at) + near!.high + 1.8, near!.at[1]], on(-3.5, -183, 0.6), on(-40, -181, 0.6), on(24, -190.5, 0.5), on(57, -222, 1), on(82, -210, 1)]
  site.actor<HoppersMe>({
    id: 'meadow.hoppers', at: on(24, -180), wakes: 120, seen: 90, sudden: true,
    begin: (roll) => ({ all: seats.map((at) => ({ from: at, to: at, yaw: roll() * 6.28, tick: -999, time: 1 })) }),
    step(me, s, w) {
      if (s.tick % 3) return
      const [x, y, z] = s.fall?.him.at ?? s.ride.at
      me.all.forEach((h, i) => {
        if (s.tick - h.tick < h.time * 60 + 50) return
        const dx = h.to[0] - x, dz = h.to[2] - z, d = Math.hypot(dx, dz)
        if (d > 5.5 + 0.35 * Math.abs(s.ride.v) || Math.abs(h.to[1] - y) > 9) return
        leapsAway(h, s, w, Math.atan2(-dz, dx) + (dice(s.tick + i) - 0.5) * 1.5, 9 + 8 * dice(s.tick * 1.3 + i))
      })
    },
    heard: () => {},
    draw(me, sink, s, shot) {
      for (const [i, h] of me.all.entries()) {
        // Nobody sees one from farther off than across the field.
        if (Math.hypot(h.to[0] - shot.at[0], h.to[2] - shot.at[2]) > 52) continue
        const t = (s.tick - h.tick) / 60 / h.time, f = turned(h.to, h.yaw)
        if (t >= 1) { sits(sink, { ...f, o: add(h.to, f.y, 0.03 * Math.sin(s.tick / 30 + i)) }, 0.92); continue }
        const o = mix3(h.from, h.to, t), high = Math.max(2.6, Math.hypot(h.to[0] - h.from[0], h.to[2] - h.from[2]) * 0.34), g = turned(add(o, [0, 1, 0], 4 * high * t * (1 - t)), h.yaw, 0, 0.7 * (1 - 2 * t))
        leaps(sink, g, 0.92)
        const open = smooth(t * 7) * smooth((1 - t) * 6)
        if (open > 0.1) wings(sink, { ...g, z: [g.z[0] * open, g.z[1] * open, g.z[2] * open] }, 0.25 + 0.75 * Math.sin(s.tick * 1.9 + i))
      }
    },
  })
}
function leapsAway(h: Hop, s: State, w: World, yaw: number, far: number): void {
  const x = h.to[0] + Math.cos(yaw) * far, z = h.to[2] - Math.sin(yaw) * far, y = w.solid.under(x, h.to[1] + 14, z)?.y
  if (y === undefined || !Number.isFinite(y)) return
  Object.assign(h, { from: h.to, to: [x, y + 0.1, z], yaw, tick: s.tick, time: 0.75 + far * 0.045 })
  say(s, 'schnarr', 1, h.from, 0.7)
}

// ---- the lark: so high that she is a dot that sings

interface LarkMe { sings: boolean; since: number; still: number; at: V3 }
const LARK: V3 = [-38, 126, -172]
const bird = piece((s: Sink) => {
  limb(s, [[-0.85, 0.02, 0], [-0.3, 0, 0], [0.35, 0.05, 0], [0.7, 0.16, 0], [0.95, 0.12, 0]], (u) => 0.05 + 0.27 * Math.sin(Math.min(1, u * 1.15) * 2.7), (u) => (u < 0.5 ? BROWN : PALE), ALP.feather, 10)
  limb(s, [[0.72, 0.36, 0], [0.5, 0.52, 0]], (u) => 0.09 * (1 - u) + 0.02, BROWN, ALP.feather, 6)
  limb(s, [[0.93, 0.13, 0], [1.16, 0.09, 0]], (u) => 0.06 * (1 - u) + 0.01, INK, ALP.horn, 6)
  skin(s, [[[-0.7, 0.05, -0.12], [-0.7, 0.05, 0.12]], [[-1.5, 0.02, -0.3], [-1.5, 0.02, 0.3]]] as V3[][], BROWN, ALP.feather, false)
})
function lark(site: Site): void {
  site.actor<LarkMe>({
    id: 'meadow.lark', at: [LARK[0], site.land(LARK[0], LARK[2]), LARK[2]], wakes: 190, seen: 240, sudden: true,
    begin: () => ({ sings: true, since: 0, still: 0, at: LARK }),
    step(me, s) {
      const t = s.tick / 60
      me.at = [LARK[0] + 15 * Math.sin(t * 0.11), LARK[1] + 3 * Math.sin(t * 0.23), LARK[2] + 12 * Math.cos(t * 0.083)]
      me.still = !s.fall && !s.held && !s.input.drive && Math.abs(s.ride.v) < 0.4 ? me.still + 1 : 0
      // He stands and looks up: she stops, and nobody sees where she has gone. He looks away: there she is again.
      if (me.still === 150 && !s.act) s.act = { kind: 'lookUp', tick: s.tick }
      if (me.still === 172) Object.assign(me, { sings: false, since: s.tick })
      if (me.still === 330 && s.act?.kind === 'lookUp') s.act = { kind: 'look', tick: s.tick }
      if (me.still === 400 && s.act?.kind === 'look') s.act = null
      if (me.still === 0 && s.act && s.tick - s.act.tick > 1 && ['lookUp', 'look'].includes(s.act.kind) && !me.sings) s.act = null
      if (!me.sings && (me.still > 420 || (!me.still && s.tick - me.since > 100))) {
        Object.assign(me, { sings: true, since: s.tick })
        if (me.still) me.still = -900
      }
      if (me.sings && s.tick % 84 === 0) say(s, 'lark', 1, me.at, 0.6)
    },
    draw(me, sink, s) {
      const gone = (s.tick - me.since) / 60, drop = me.sings ? 0 : gone * gone * 26 + gone * 4
      if (drop > me.at[1] - site.land(me.at[0], me.at[2])) return
      const up = me.sings ? Math.min(0, -34 + gone * 15) : 0, o = add(me.at, [0, 1, 0], up - drop), f = turned(o, 0.6 + s.tick * 0.004, 0, me.sings ? 0.35 : -1.2), beat = me.sings ? 0.2 + 0.85 * Math.sin(s.tick * 0.95) : 1.35
      bird(sink, f, 1.25)
      for (const k of [-1, 1]) skin(sink, [0, 0.5, 1].map((u) => { const w = 1.9 * u; return [0, 0.5, 1].map((v): V3 => add(add(add(o, f.x, 0.4 - v * (0.8 - 0.35 * u)), f.y, 0.12 + Math.sin(beat) * w), f.z, k * (0.15 + Math.cos(beat) * w))) }).map((r) => (k > 0 ? r : [...r].reverse())), (i) => (i ? BROWN : PALE), ALP.feather, false)
    },
  })
}

// ---- the mole

const EARTH: RGB = [0.27, 0.195, 0.13], PINK: RGB = [0.75, 0.42, 0.38], VELVET: RGB = [0.14, 0.125, 0.135]
const clod = piece((s: Sink) => stone(s, turned([0, 0, 0], 0), [1, 0.8, 0.9], (i) => mix3(EARTH, [0.36, 0.28, 0.19], 0.6 * dice(i)) as RGB, 3, { stuff: ALP.soil, fine: 9 }))
interface MoleMe { /** Which of his hills, since when, and whether he has gone down again before his time. */ on: number; since: number; down: number }
const T = { heaves: 1.5, out: 2.1, in: 6.6, away: 9 } as const
function mole(site: Site): void {
  const hills_ = MOLE.map(([x, z]): V3 => [x, site.land(x, z), z])
  for (const [n, o] of hills_.entries()) site.draw((s) => {
    const rows = [0, 0.3, 0.55, 0.78, 0.93].map((u, i) => Array.from({ length: 18 }, (_, j): V3 => { const a = -(j / 18) * Math.PI * 2, r = 2.5 * (1 - u) * (1 + 0.12 * Math.sin(a * 3 + n) + 0.08 * dice(i * 18 + j)), x = o[0] + Math.cos(a) * r, z = o[2] + Math.sin(a) * r; return [x, (i ? o[1] : site.land(x, z) - 0.15) + 1.35 * Math.sin(u * 1.5) + 0.1 * dice(i * 5 + j * 3), z] }))
    skin(s, rows, (i, j) => mix3(EARTH, [0.38, 0.3, 0.2], 0.7 * dice(i * 31 + j)) as RGB, ALP.soil)
    for (let i = 0; i < 46; i++) { const a = i * 2.4 + n, r = 0.7 + 2.5 * Math.sqrt(dice(i + n * 50)), x = o[0] + Math.cos(a) * r, z = o[2] + Math.sin(a) * r, k = 0.1 + 0.24 * dice(i * 3 + n) ** 2; clod(s, turned([x, Math.max(site.land(x, z), o[1] + 1.34 * Math.sin(Math.max(0, 1 - r / 2.5) * 1.5)) + k * 0.4, z], a, dice(i), dice(i + 9)), k) }
  }, { seen: 150, solid: true, floor: 'dirt' })
  site.actor<MoleMe>({
    id: 'meadow.mole', at: hills_[0]!, wakes: 70, seen: 80, hears: 40, sudden: true,
    begin: () => ({ on: 0, since: 0, down: 0 }),
    step(me, s) {
      const at = hills_[me.on]!, t = (s.tick - me.since) / 60, [x, , z] = s.ride.at, far = Math.hypot(at[0] - x, at[2] - z), rake = rakeOf(s)
      // While the rake comes round he looks out just where it will come down. That is all there is to timing.
      if (rake && rake.n % 2 === 0 && rake.goes === 'up' && (me.on !== 1 || me.down || t > T.in)) return void Object.assign(me, { on: 1, since: s.tick - T.heaves * 60, down: 0 })
      // Too near; or something very long has come down on his head.
      if (!me.down && t > T.heaves && (far < 6.5 || (rake?.goes === 'lies' && rake.a > 1 && rake.hit === s.tick - 1 && me.on === 1))) {
        me.down = s.tick
        say(s, 'noses', 1, at, 1)
      }
      if (t < T.away && !(me.down && s.tick - me.down > 150)) return
      Object.assign(me, { on: (me.on + 1 + (s.tick % 2)) % 3, since: s.tick, down: 0 })
    },
    heard: (me, s) => { me.down ||= s.tick },
    draw(me, sink, s) {
      const o = hills_[me.on]!, t = (s.tick - me.since) / 60, gone = me.down ? smooth((s.tick - me.down) / 7) : 0, up = smooth((t - T.heaves) / 0.35) * (1 - smooth((t - T.in) / 0.5)) * (1 - gone), heave = smooth(t / T.heaves) * (1 - smooth((t - T.in - 1) / 1.4)), top = o[1] + 1.32
      // What lies on top of him comes up, and rolls off.
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4, out = up > 0 || t > T.heaves ? smooth((t - T.heaves + 0.1) / 0.5) : 0, r = 0.12 + 0.3 * dice(i) + out * (0.55 + 0.5 * dice(i + 4)), k = 0.13 + 0.14 * dice(i + 8), shakes = heave * (1 - out) * 0.06 * Math.sin(s.tick * 0.7 + i * 2)
        clod(sink, turned([o[0] + Math.cos(a) * r + shakes, top + heave * (0.3 - 0.42 * out) - out * 0.12, o[2] + Math.sin(a) * r], a + out * 2, out * 3), k)
      }
      if (up < 0.02) return
      const [x, y, z] = s.ride.at, yaw = Math.atan2(o[2] - z, x - o[0]) + 0.5 * Math.sin(t * 2.1), sniff = 0.05 * Math.sin(s.tick * 0.55) * (Math.sin(t * 1.7) > -0.2 ? 1 : 0), base = turned([o[0], top - 0.75 + 0.95 * up, o[2]], yaw, 0, clamp((y - o[1]) * 0.05, -0.2, 0.3))
      const p = (a: number, b: number, c: number): V3 => add(add(add(base.o, base.x, a), base.y, b), base.z, c)
      limb(sink, [p(-0.25, -0.5, 0), p(-0.1, 0, 0), p(0.12, 0.42, 0), p(0.5, 0.7 + sniff, 0), p(0.78, 0.8 + sniff * 2, 0)], (u) => lerp(0.62, 0.15, u ** 0.8), VELVET, ALP.fur, 14)
      const tip = turned(p(0.86, 0.83 + sniff * 2, 0), yaw)
      ball(sink, tip, [0.2, 0.19, 0.24], PINK, ALP.skin, 14)
      for (const k of [-1, 1]) {
        ball(sink, { ...tip, o: add(add(add(tip.o, tip.x, 0.17), tip.z, 0.09 * k), tip.y, 0.02) }, [0.05, 0.055, 0.045], [0.12, 0.05, 0.05], ALP.eye, 8)
        for (let i = 0; i < 5; i++) { const w = p(0.5 + 0.05 * i, 0.66 + 0.05 * i + sniff, 0.12 * k), e = add(add(add(w, base.z, k * (0.65 + 0.15 * dice(i))), base.y, 0.28 - 0.14 * i), base.x, 0.2), side = unit(cross([k, 0.2, 0], base.y)); limb(sink, [w, mix3(w, e, 0.6), add(e, side, 0.03)], (u) => 0.014 - 0.01 * u, [0.6, 0.57, 0.52], ALP.wool, 4) }
      }
    },
  })
}

export function whoLivesHere(site: Site): void {
  hoppers(site)
  lark(site)
  mole(site)
}

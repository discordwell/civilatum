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

// Whoever lives on the high meadow and on no other: a lark, and a mole of whom one never sees more than the nose. The grasshoppers, the bees and the butterflies are everywhere (folk/meadow.ts).

const BROWN: RGB = [0.4, 0.34, 0.2], PALE: RGB = [0.58, 0.52, 0.33], INK: RGB = [0.07, 0.06, 0.05]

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
  lark(site)
  mole(site)
}

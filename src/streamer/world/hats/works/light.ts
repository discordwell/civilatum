import { add, mul, type V3 } from '../../../deadwatch/ending/mesh'
import { hop } from '../../isle/pocket/hop'
import { bottom, ways } from '../../isle/pocket/kind'
import { say } from '../../ride/moments'
import { DT, G } from '../../ride/tuning'
import { STUFF, type Actor, type RGB, type Sink, type Wheel, type World } from '../../types'
import { eases, type Work } from './work'

// Three that shine.

/** The lamp has a cord. Pulled, it is dark on the whole island, and light where he is; pulled again, it is day. */
export const lamp: Work = {
  id: 'lamp',
  rides(me, s) {
    eases(me, me.n > 0, 0.12, 0.12)
    // The night is everybody's: it is his only from the pull to the end of the way back.
    if (me.n || (s.night && me.tick)) s.night = Math.min(1, Math.max(0, (s.night ?? 0) + (me.n ? 0.05 : -0.05)))
  },
  squeaks(me, s) {
    me.n = me.n ? 0 : 1
    me.tick = s.tick
    say(s, me.n ? 'clickOn' : 'clickOff', 3, s.ride.at)
  },
  goes(me, s) {
    if (me.n) s.night = 0
  },
  draws(sink, me, s, _shot, top) {
    if (me.on < 0.05) return
    // Moths.
    for (let i = 0; i < 5; i++) {
      const t = s.tick / 60 * (1.6 + i * 0.23) + i * 2.1, r = 0.9 + 0.3 * Math.sin(t * 1.7)
      const o = add(top.o, [Math.cos(t * 2) * r, 0.1 + 0.4 * Math.sin(t * 2.6), Math.sin(t * 2) * r])
      const flap = 0.11 * Math.abs(Math.sin(s.tick * 0.8 + i)) + 0.02
      for (const k of [-1, 1]) sink.quad(o, add(o, [k * 0.13, flap, 0.09]), add(o, [k * 0.15, flap, -0.05]), add(o, [0, 0, -0.06]), [0, 1, 0], [1, 0.95, 0.8], STUFF.flat)
    }
  },
}
/** The light of what he carries over the ground: the lamp's all round him. Somebody has to stand on the map for it (Actor.shines). */
export const lampLight: Actor<0> = {
  id: 'hats.lamp', at: [0, 0, 0], wakes: 1e9, seen: 1, begin: () => 0, step() {}, draw() {},
  shines: (_me, s) => [...(s.top?.id === 'lamp' && s.top.on > 0.3 && s.ride.kind === 'wheel' ? [0, 2.1, 4.2].map((a) => {
    const yaw = s.ride.yaw + a
    return { at: add(s.ride.at, [0, 4.4, 0]), way: [Math.cos(yaw), -Math.sin(yaw)] as const, reach: a ? 13 : 30 }
  }) : []),
  // And a rocket over the ground behind him, as long as it burns.
  ...(s.gifts?.bangs ?? []).filter((b) => b.way && s.tick - b.tick < 14).slice(-1).map((b) => ({ at: add(b.at, [0, 1, 0]), way: [b.way![0], b.way![2]] as const, reach: 16 }))],
}

/** Where the ground is under a point near him. */
const down = (w: World, r: Wheel, x: number, z: number, up = 2): V3 | null => {
  const y = w.solid.under(x, r.at[1] + up, z)?.y
  return y === undefined || y < r.at[1] - 30 ? null : [x, y + 0.07, z]
}
/** He sees it coming: where the thunk will be, and the one after; and in the air, where he comes down. */
export const goggles: Work = {
  id: 'goggles',
  rides(me, _s, w, r) {
    eases(me, true)
    me.at = []
    const { ahead } = ways(r)
    if (r.v < 1.5 || r.whole) return
    if (r.air) {
      let [x, y, z, vy] = [r.at[0], r.at[1], r.at[2], r.vy]
      const { right } = ways(r)
      for (let i = 0; i < 40; i++) {
        const dt = 4 * DT
        vy -= G * dt
        ;[x, y, z] = [x + (ahead[0] * r.v + right[0] * r.side) * dt, y + vy * dt, z + (ahead[2] * r.v + right[2] * r.side) * dt]
        const ground = w.solid.under(x, y + 1.2, z)?.y
        if (ground !== undefined && ground >= y) return void me.at.push([x, ground + 0.07, z])
      }
      return
    }
    const turn = 2 * Math.PI * r.radius
    let d = bottom(r) * r.radius
    if (d < 0) d += turn
    for (const far of [d, d + turn, d + 2 * turn]) {
      const p = down(w, r, r.at[0] + ahead[0] * far, r.at[2] + ahead[2] * far)
      if (p) me.at.push(p)
    }
  },
  draws(sink, me, s) {
    const r = s.ride as Wheel
    const { ahead, right } = ways(r)
    me.at?.forEach((p, i) => {
      const near = i || r.air ? 0.45 : 1
      const beat = 0.75 + 0.25 * Math.sin(s.tick * 0.5)
      // A bar across, as long as the window is that counts, with corners round it: a sight.
      const c: RGB = mul([0.04, 1.25, 0.2], near * beat)
      const [l, wide] = [r.air ? 1.5 : 0.85, 1.5]
      const q = (a: number, b: number): V3 => add(add(p, ahead, a), right, b)
      if (!i && !r.air) sink.quad(q(-l * 0.4, -wide * 0.7), q(l * 0.4, -wide * 0.7), q(l * 0.4, wide * 0.7), q(-l * 0.4, wide * 0.7), [0, 1, 0], mul(c, 0.8), STUFF.glow)
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        sink.quad(q(a * l, b * wide), q(a * l, b * wide * 0.55), q(a * (l - 0.2), b * wide * 0.55), q(a * (l - 0.2), b * wide), [0, 1, 0], c, STUFF.glow)
        sink.quad(q(a * l, b * wide), q(a * l * 0.4, b * wide), q(a * l * 0.4, b * (wide - 0.2)), q(a * l, b * (wide - 0.2)), [0, 1, 0], c, STUFF.glow)
      }
    })
  },
}

/** On every thunk whatever lies about jumps, and spots of light go round him all the time. */
const SPOTS = 14
export const disco: Work = {
  id: 'disco',
  rides(me, s, w, r) {
    eases(me, true)
    const turns = Math.floor(r.turn / (2 * Math.PI))
    if (turns > me.n && me.n && !r.air) {
      hop(w, s, r.at, 16, 5.2)
      say(s, 'hopBeat', 1, r.at)
      me.tick = s.tick
    }
    me.n = turns
    me.at = []
    for (let i = 0; i < SPOTS; i++) {
      const a = i * 2.4 + s.tick * (i % 2 ? 0.021 : -0.016), far = 2.2 + ((i * 0.618) % 1) * 7.5 + Math.sin(s.tick * 0.03 + i)
      const p = down(w, r, r.at[0] + Math.cos(a) * far, r.at[2] + Math.sin(a) * far, 1.4)
      if (p) me.at.push(p)
    }
  },
  draws(sink, me, s) {
    const beat = Math.max(0, 1 - (s.tick - me.tick) / 14)
    me.at?.forEach((p, i) => blot(sink, p, 0.62 + 0.2 * Math.sin(i * 3) + 0.35 * beat, mul(TINTS[i % TINTS.length]!, 0.8 + 0.5 * beat)))
  },
}
const TINTS: readonly RGB[] = [[1.1, 0.03, 0.3], [0.03, 0.3, 1.3], [1.15, 0.5, 0.01], [0.03, 0.85, 0.16], [0.5, 0.05, 1.25]]
function blot(s: Sink, o: V3, r: number, c: RGB, n = 12): void {
  const p = (i: number): V3 => [o[0] + Math.cos((i / n) * 6.2832) * r, o[1], o[2] + Math.sin((i / n) * 6.2832) * r]
  for (let i = 0; i < n; i++) s.quad(o, p(i + 1), p(i), o, [0, 1, 0], c, STUFF.glow)
}

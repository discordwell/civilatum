import { mix, rise } from '../../../land/noise'
import { say } from '../../../ride/moments'
import { splash } from '../../../isle/pocket/smoke'
import { wrap } from '../../../ride/tuning'
import type { Body, Frame, Many, Site, State, V3 } from '../../../types'
import { dice } from '../../../../deadwatch/ending/mesh'
import { wheel } from './mill'
import { CHANNEL, FULL, MILL, onMill, onWheel, RIDGE, turnedBy, WHEEL } from './works'

// The ride of the brook: down the channel with the water, into a scoop of the wheel, up with it, and at the top over the eaves onto the roof, or with a leap wherever he likes, or down the other side.

const CHANNELS = 'brook.channel', MILLS = 'brook.wheel'
/** Slower than this the water does not let him go in there. */
const LEAST = 10.5
const { at: MID, axis, down, sole, half, r: FAR, scoops, turns } = WHEEL, PITCH = (Math.PI * 2) / scoops

/** `slot`: the scoop he sits in, as the angle it has when the wheel has not turned. */
interface Turns { tick: number; near: boolean; held: boolean; him: { since: number; slot: number; from: V3; yaw: number } | null; left: number }
/** Where whoever sits in a scoop stands, by how far round that is from the foot: on its lip as it comes out of the water, on its board where that lies level, and at the top on the wheel itself. */
function seat(a: number): V3 {
  const on = a < Math.PI / 2 ? mix(0.13, 0.015, rise(0.1, 1.5, a)) : mix(0.015, 0.16, rise(1.7, 2.8, a)), out = a < Math.PI / 2 ? mix(10.95, 10.2, rise(0.5, 1.55, a)) : mix(10.2, sole + 0.05, rise(1.6, 2.7, a))
  return onWheel(a + on, out)
}
const IN = -0.66, HOP = 2.62, OUT = 3.02
const yawOf = (d: V3): number => Math.atan2(-d[2], d[0])
/** He looks down the brook as he gets in, and to the roof as he gets up there. */
const [BELOW, ROOF] = [yawOf(down), yawOf([-axis[0] + 0.42 * down[0], 0, -axis[2] + 0.42 * down[2]])]

export function ride(site: Site): void {
  // It takes hold of him where he comes down to the water, and turns him round into the mouth of the first trunk.
  site.rail({ id: CHANNELS, kind: 'slide', points: [[163.2, 75.85, -231], [167.6, 75.6, -232.2], [170.8, 75.3, -229.8], ...CHANNEL.map(([x, y, z]): V3 => [x, y + 0.08, z])], reach: 3.8, speed: 0.4, wide: 0.6, floor: 'wood' })
  site.way({ id: 'brook.ridge', points: [onMill(0, RIDGE + 0.7, MILL.long + 1), onMill(0, RIDGE + 0.7, -MILL.long - 1)], pull: 1.8 })
  // From where the wheel sets him down W takes him up the roof in a bow, and along the ridge to the bell.
  site.way({ id: 'brook.roof', points: ([[14, -3.3], [10.5, -3.9], [7, -4.7], [4, -5.8], [1.7, -7.2], [0.4, -8.9], [0, -11], [0, -15]] as const).map(([x, z]) => onMill(x, RIDGE - x * MILL.steep + 0.7, z)), pull: 5.6 })
  site.actor<{ splashes: number }>({
    id: CHANNELS, at: CHANNEL[5]!, wakes: 200, seen: 200,
    begin: () => ({ splashes: 0 }),
    step(me, s) {
      if (s.rail?.id !== CHANNELS) return
      // The water takes him along, whether he likes it or not.
      s.rail.v = Math.max(s.rail.v, LEAST * Math.min(1, 0.35 + (s.tick - s.rail.since) / 50))
      if (s.tick - me.splashes > 16) {
        me.splashes = s.tick
        say(s, 'water', 1, s.ride.at, Math.min(1, s.rail.v / 13))
      }
    },
    draw(_me, _sink, s) { if (s.rail?.id === CHANNELS) spray(s, s.ride.at, s.ride.yaw, s.rail.v) },
  })
  site.actor<Turns>({
    id: MILLS, at: MID, wakes: 420, seen: 420,
    begin: () => ({ tick: 0, near: false, held: false, him: null, left: -999 }),
    step(me, s) {
      me.tick = s.tick
      const r = s.ride, now = turnedBy(s.tick)
      me.near = Math.hypot(r.at[0] - MID[0], r.at[2] - MID[2]) < 34
      // The mill's hammer, inside: it falls twice while the wheel goes round by one arm.
      if (s.tick % 94 === 0 && Math.hypot(r.at[0] - MID[0], r.at[2] - MID[2]) < 110) say(s, 'stamp', 0, onMill(0, 58, 0), 0.9)
      if (!me.him) {
        const off = s.moments.some((m) => m.kind === 'off' && m.what === CHANNELS && m.tick === s.tick)
        if (r.kind !== 'wheel' || s.held || s.fall || !off || Math.hypot(r.at[0] - CHANNEL.at(-1)![0], r.at[2] - CHANNEL.at(-1)![2]) > 3) return
        const slot = Math.ceil((IN - now) / PITCH) * PITCH
        me.him = { since: s.tick, slot, from: r.at, yaw: r.yaw }
        s.held = MILLS
        say(s, 'splash', 3, onWheel(IN, FAR), 0.9)
        return
      }
      if (s.held !== MILLS || r.kind !== 'wheel') return void (me.him = null)
      const { since, slot, from, yaw } = me.him, t = (s.tick - since) / 60, a = now + slot, to = seat(a), u = rise(0, 0.32, t), k = rise(0.9, 2.5, a), was = r.at
      r.at = [mix(from[0], to[0], u), mix(from[1], to[1], u) + 0.5 * Math.sin(u * Math.PI), mix(from[2], to[2], u)]
      const rolls = Math.sin(t * 2.3) * 0.05
      Object.assign(r, { yaw: wrap(yaw + wrap(BELOW - yaw) * u + wrap(ROOF - BELOW) * k), v: 0, side: 0, vy: 0, air: 0, up: [0, 1, 0], lean: r.lean * 0.9 + rolls * 0.1, leanV: 0, danger: 0, trouble: 0, crouch: s.input.jump ? Math.min(1, r.crouch + 0.06) : 0, wet: a < 0.35 ? 0.6 : Math.max(0, r.wet - 0.03), ring: undefined, help: 30 })
      r.turn += rolls * 0.06
      // Space lets go wherever he is; W at the top takes him over onto the roof; and who does neither rides on it, over the top and down.
      const leaps = !s.input.jump && me.held, goes = a > HOP && s.input.drive > 0
      me.held = s.input.jump
      if (!(leaps && a > 0.7) && !goes && a < OUT) return
      s.held = null
      me.him = null
      me.left = s.tick
      const flies = leaps || goes, fast = [(r.at[0] - was[0]) * 60, (r.at[2] - was[2]) * 60] as const
      Object.assign(r, { v: leaps ? 6 : goes ? 5.2 : 0, vy: leaps ? 8.5 : goes ? 4.6 : 0, air: flies ? 1 : 0, lean: 0, carried: flies && !goes ? [fast[0] * 0.5, fast[1] * 0.5] : null, help: 60 })
      if (flies) say(s, 'jump', 2, r.at, leaps ? 1 : 0.6)
    },
    copies: (me): Many[] => [{ prop: wheel, at: Float32Array.from(frame(turnedBy(me.tick))), n: 1 }],
    // The boards at the rim: he can stand on them, and run on the wheel as on a log.
    body: (me) => (me.near ? boards(turnedBy(me.tick)) : []),
    draw() {},
  })
}
const frame = (turn: number): number[] => { const [c, n] = [Math.cos(turn), Math.sin(turn)], z: V3 = [-down[0], 0, -down[2]]; return [...MID, ...axis, z[0] * n, c, z[2] * n, z[0] * c, -n, z[2] * c] }
function boards(turn: number): Body[] {
  const out: Body[] = []
  for (let i = 0; i < scoops; i++) {
    const a = turn + i * PITCH, b = a + PITCH / 2
    if (Math.cos(b) > 0.35) continue
    const at = onWheel(b, sole - 0.12), up: V3 = [down[0] * Math.sin(b), -Math.cos(b), down[2] * Math.sin(b)], go: V3 = [down[0] * Math.cos(b), Math.sin(b), down[2] * Math.cos(b)], v = turns * sole
    const f: Frame = { o: at, x: axis, y: up, z: go }
    out.push({ shape: 'box', f, half: [half, 0.2, PITCH * sole * 0.5], floor: 'wood', v: [go[0] * v, go[1] * v, go[2] * v] })
  }
  return out
}

/** What he throws up in the channel: a wall of it to both sides, and a tail. */
function spray(s: State, at: V3, yaw: number, v: number): void {
  const [ax, az] = [Math.cos(yaw), -Math.sin(yaw)], much = Math.min(1, v / 12)
  for (let i = 0; i < 44; i++) {
    const life = 0.36 + 0.24 * dice(i), born = s.tick / 60 / life + i * 0.618, u = born % 1, k = Math.floor(born) * 44 + i, t = u * life, side = i % 2 ? 1 : -1, [a, b, c] = [dice(k), dice(k + 1), dice(k + 2)]
    const out = side * (1.3 + 2.6 * a) * (0.5 + 0.6 * much), up = (2.6 + 3.4 * b) * (0.5 + 0.6 * much), back = -1.5 - 3 * c, p: V3 = [at[0] + ax * (0.5 + back * t) - az * (side * 0.55 + out * t), at[1] + FULL + up * t - 8.5 * t * t, at[2] + az * (0.5 + back * t) + ax * (side * 0.55 + out * t)]
    splash(p, [ax * back - az * out, up - 17 * t, az * back + ax * out], (0.07 + 0.26 * c * u) * (0.6 + 0.5 * much), 0.95 * (1 - u) ** 0.8, k % 97)
  }
}

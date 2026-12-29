import { atIn, box, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { at, line, puff } from '../../../../roll/props/kit'
import { STUFF } from '../../../types'
import { BRIDGE, drift, TINT, land, PLATE, SHEDS, SIGN, WATER } from '../course'
import { porch as building } from '../../../places/trail/things'
import type { Run } from '../run'
import { peg } from './peg'

// Those who are not on the wagon: the other four on the porch, whoever got to the West first, and the bridge that hangs in the way.

const GROUND: Frame = { o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }
const stand = (o: V3, yaw: number): Frame => at({ ...GROUND, o }, [0, 0, 0], yaw)
const toward = (from: V3, to: V3): number => Math.atan2(-(to[2] - from[2]), to[0] - from[0])

/** The storekeeper, and four who will come along next time. They hop as he comes by, and look after him. */
export function porch(s: Sink, r: Run, now: number, him: V3): void {
  if (Math.abs(him[0] - SHEDS.x) > 110) return
  const y = land(SHEDS.x, 1) + 0.72
  const near = Math.abs(him[0] - SHEDS.x) < 40
  for (let i = 0; i < 4; i++) {
    const o: V3 = [SHEDS.x + 2.6 - i * 1.75, y + (near ? Math.max(0, Math.sin(now / 5 + i * 1.7)) * 0.6 : 0), 1 + (i % 2 ? 0.55 : -0.55)]
    peg(s, stand(o, toward(o, him)), (4 + i + r.level * 4) % 8, { blink: (now + i * 41) % 170 < 6 })
  }
}

/** Nobody ever drowns here. Whoever fell in is there already, dry, beside the sign, and waits. */
export function first(s: Sink, r: Run, now: number, him: V3): void {
  r.pegs.filter((p) => p.where === 'west').forEach((p, i) => {
    const o: V3 = [SIGN.x + 1.5 - i * 1.7, PLATE.y + (r.now === 'west' ? Math.max(0, Math.sin(now / 6 + i * 2)) * 0.5 : 0), SIGN.z + 5 + i * 0.6]
    const f = stand(o, toward(o, him))
    peg(s, f, p.who)
    box(s, at(f, [0, 0.35, 0.85]), [0.38, 0.32, 0.16], TINT.brown)
    line(s, f, [-0.14, 0.72, 0.85], [0.14, 0.72, 0.85], 0.05, TINT.black, 4)
  })
}

/** Planks on two ropes from bank to bank, hung for as many oxen as he has. */
export function bridge(s: Sink, r: Run, now: number): void {
  if (!r.round.bridge || r.float.d < BRIDGE.d - 90 || r.float.d > BRIDGE.d + 60) return
  const high = WATER + (r.bridge?.high ?? BRIDGE.over + BRIDGE.each * Math.max(1, r.tower.length))
  const n = 26, wide = 19
  const p = (i: number, up: number, side: number): V3 => {
    const u = (i / n) * 2 - 1
    const q = drift.at(BRIDGE.d + side * 1.1, u * wide)
    return [q.x, high + up + 2.6 * u ** 4 + 0.12 * Math.sin(now / 40) * (1 - u * u), q.z]
  }
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [p(i + 0.08, 0, -1), p(i + 0.92, 0, -1), p(i + 0.92, 0, 1), p(i + 0.08, 0, 1)]
    const low = (v: V3): V3 => [v[0], v[1] - 0.2, v[2]]
    const tint = i % 2 ? TINT.brown : TINT.yellow
    s.quad(a, b, c, d, [0, 1, 0], tint, STUFF.flat)
    s.quad(low(a), low(d), low(c), low(b), [0, -1, 0], TINT.brown, STUFF.flat)
    s.quad(low(a), low(b), b, a, [0, 0, 1], tint, STUFF.flat)
    s.quad(low(c), low(d), d, c, [0, 0, -1], tint, STUFF.flat)
  }
  for (const side of [-1, 1]) for (let i = 0; i < n; i += 2) {
    line(s, GROUND, p(i, 1.5, side), p(i + 2, 1.5, side), 0.08, TINT.white, 4)
    if (i % 4 === 0) line(s, GROUND, p(i, 0, side), p(i, 1.5, side), 0.06, TINT.white, 4)
  }
  for (const i of [0, n]) for (const side of [-1, 1]) {
    const q = p(i, 1.8, side)
    line(s, GROUND, [q[0], land(q[0], q[2]) - 0.5, q[2]], q, 0.24, TINT.brown, 6)
  }
}

/** Where each of the four pulls, before the wagon and to its left: there one sees all of them past it. */
const HAUL = [[6.3, -3.2], [8, -1.5], [9.8, -3], [11.6, -1.1]] as const
/** Four on ropes, each of them pulling a little elsewhere. */
export function haul(s: Sink, r: Run, wagon: Frame, now: number, v: number): void {
  const hop = Math.min(1, Math.abs(v) / 5)
  r.pegs.filter((p) => p.where === 'roof').forEach((p, i) => {
    const [x, z] = HAUL[i]!
    const out = z + 0.4 * Math.sin(now / 37 + i * 2.2)
    const o = atIn(wagon, [x, 0, out])
    const f = at({ ...wagon, o: [o[0], land(o[0], o[2]) + Math.abs(Math.sin(now / 5 + i * 1.3)) * 0.55 * hop, o[2]] }, [0, 0, 0], 0.35 * Math.sin(now / 37 + i * 2.2 + 1), 0, -0.4 * hop)
    peg(s, f, p.who, { blink: (now + i * 37) % 160 < 6 })
    line(s, GROUND, atIn(f, [-0.2, 0.7, 0]), atIn(wagon, [4.2, 1.6, (i - 1.5) * 0.7]), 0.05, TINT.black, 4)
  })
}

/** What he carries when it is dark. */
export function lamp(s: Sink, f: Frame): void {
  puff(s, at(f, [0.1, 0.95, 0.72]), [0.34, 0.42, 0.34], TINT.yellow, 8, STUFF.glow)
  line(s, f, [0, 0.6, 0.3], [0.1, 0.75, 0.62], 0.05, TINT.black, 4)
}

/** stopEverySecond: the porch comes along beside you, with a man on it who sells pianos. */
export function shopBeside(s: Sink, f: Frame): void {
  const g = at(f, [0.5, 0, 7.6])
  building(s, { ...g, o: [g.o[0], land(g.o[0], g.o[2]), g.o[2]] })
  peg(s, at(g, [0.4, 0.72, -0.4], Math.PI / 2), 5)
}

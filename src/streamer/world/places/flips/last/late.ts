import { add, cross, hex, lerp, mix3, mul, smooth, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { line } from '../../../../roll/props/kit'
import { FACES } from '../../../hero/faces'
import { wears } from '../../../hero/worn'
import { beats, quiet, which, type Beat } from '../../../isle/beat'
import { say } from '../../../ride/moments'
import { regard } from '../../../ride/regard'
import { STUFF, type Actor, type Site, type State } from '../../../types'
import { cannon } from '../cannon'
import { CANNON, F } from '../plan'

// Whoever is shot over an island has a parachute, and it opens as soon as he is down. The next time he has taken something better along: a little umbrella out of somebody's drink, and the wind has it.

const ID = 'flips.cannon.last'
interface Late extends Beat { flew: boolean }
const theirs = (s: State): Late | undefined => s.cast[ID] as Late | undefined
/** Of the parachute, in ticks after he has touched the ground: out it comes, it is open, it is on him, it goes. */
const T = { out: 9, open: 25, on: 46, goes: 104, gone: 132 } as const
/** Of the umbrella: up, open, inside out, away. */
const U = { up: 7, open: 15, turns: 62, goes: 96, gone: 126 } as const
const RED = hex(0xe8402f), CREAM = hex(0xfff3da), STRING = hex(0xfff8e8)

const late: Actor<Late> = {
  id: ID, at: [CANNON.x, F, CANNON.z], wakes: 1200, seen: 1,
  begin: () => ({ ...quiet(), flew: false }),
  step(m, s) {
    const r = s.ride, flies = !!(s.cast[cannon.id] as { fly?: unknown } | undefined)?.fly
    if (flies) m.flew = true
    else if (m.flew && (s.fall || s.held || r.kind !== 'wheel')) m.flew = false
    else if (m.flew && !r.air) {
      m.flew = false
      if (!beats(m, s)) return
    }
    const t = s.tick - m.tick
    if (t > 200 || r.kind !== 'wheel') return
    const says = which(m, 2) === 0 ? ({ [T.out]: ['fwip', 2], [T.open - 4]: ['bloom', 2], [T.on]: ['canvas', 3], [T.goes]: ['leaf', 1] } as const) : ({ [U.up]: ['tk', 1], [U.open]: ['fwip', 2], [U.turns]: ['popOut', 2], [U.goes]: ['whee', 2] } as const)
    const now = (says as Record<number, readonly [string, number]>)[t]
    if (now) say(s, now[0], now[1], r.at, 1)
    if (t === (which(m, 2) === 0 ? T.goes + 6 : U.turns + 6) && !s.fall) regard(r)
  },
  draw() {},
}
export function setLate(site: Site): void {
  site.actor(late)
}

const since = (m: Late | undefined, s: State): number => (m && m.n > 0 && !s.fall && s.ride.kind === 'wheel' ? s.tick - m.tick : -1)
wears(ID, {
  pose(p, s) {
    const m = theirs(s), t = since(m, s)
    if (t < 0 || !m) return
    if (which(m, 2) === 0) { if (t > T.out && t < T.on) Object.assign(p, { gaze: [1, 6, 0], you: 0 }); if (t > T.goes && t < T.gone + 30) Object.assign(p, FACES.unsure) }
    else if (t > U.up && t < U.goes) {
      const k = smooth((t - U.up) / 8)
      p.hands = [p.hands[0], mix3(p.hands[1], [0.34, 0.5, 0.62], k)]
      Object.assign(p, t < U.turns ? FACES.proud : FACES.sad)
    }
  },
  draw(sink, s, { lid, body }) {
    const m = theirs(s), t = since(m, s)
    if (!m || t < 0) return
    const yaw = s.ride.yaw, ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
    if (which(m, 2) === 0) opens(sink, lid.o, body, ahead, s.ride.at[1], t)
    else drink(sink, add(add(body.o, ahead, 0.42), unit(body.z), 0.5), ahead, t)
  },
})

/** Twelve strips from its top to its hem: where they are is a line of points out and down. */
function dome(s: Sink, f: Frame, line_: readonly (readonly [r: number, y: number])[], tints: readonly RGB[], gores: number, scallop: number, stuff: number): void {
  const rows = line_.length - 1, at = (i: number, a: number): V3 => { const [r, y] = line_[i]!, k = i === rows ? scallop * Math.abs(Math.sin(a * gores * 0.5)) : 0; return add(add(add(f.o, f.x, Math.cos(a) * r), f.z, Math.sin(a) * r), f.y, y + k) }
  const n = gores * 4
  s.room(n * rows * 2)
  for (let j = 0; j < n; j++) for (let i = 0; i < rows; i++) {
    const [a, b] = [(j / n) * 6.28318, ((j + 1) / n) * 6.28318], [p, q, u, v] = [at(i, a), at(i, b), at(i + 1, b), at(i + 1, a)], nrm = unit(cross(add(q, u, -1), add(p, u, -1))), mid = (a + b) / 2, out = add(mul(f.x, Math.cos(mid)), f.z, Math.sin(mid)), up = nrm[0] * out[0] + nrm[1] * out[1] + nrm[2] * out[2] + nrm[1] * 0.4 < 0 ? mul(nrm, -1) : nrm
    s.quad(p, q, u, v, up, tints[(j >> 2) % tints.length]!, stuff)
  }
}
const profile = (r: number, high: number, flat: number, n = 6): [number, number][] => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (Math.PI / 2); return [Math.max(0.02, Math.sin(a) * r), high * (Math.cos(a) ** flat)] })

function opens(s: Sink, crown: V3, body: Frame, ahead: V3, floor: number, t: number): void {
  if (t < T.out || t > T.gone) return
  const up: V3 = [0, 1, 0], wobble = 0.12 * Math.sin(t * 0.3)
  if (t < T.on) {
    const open = smooth((t - T.out - 4) / (T.open - T.out - 5)), k = open * (1 + 0.18 * Math.exp(-Math.max(0, t - T.open) / 6) * Math.sin(t * 0.8)), high = t < T.open ? 2.3 * smooth((t - T.out) / 10) : lerp(2.3, 0.25, smooth((t - T.open) / (T.on - T.open)) ** 1.4)
    const o = add(add(crown, up, high), ahead, -0.5 + 0.4 * wobble), r = 0.25 + 1.95 * k, tall = 1.35 - 0.3 * k
    dome(s, turned(o, 0.3 + t * 0.01, wobble, 0.1), profile(r, tall, 0.8).map(([x, y]) => [x, y - tall * 0.4]), [RED, CREAM], 6, 0.22, STUFF.cloth)
    // To his shoulders from behind, round his head and not through it.
    if (k > 0.5) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + 0.3, side = unit([-ahead[2], 0, ahead[0]]), d = Math.cos(a) * side[0] + Math.sin(a) * side[2] < 0 ? -1 : 1, back = add(add(body.o, side, d * 0.66), ahead, -0.42); line(s, turned([0, 0, 0], 0), add(add(o, [Math.cos(a), 0, Math.sin(a)], r * 0.98), up, -tall * 0.4), add(back, up, 0.12), 0.02, STRING, 3) }
    return
  }
  // It lies over him: a hill with two ears. Then the wind takes it off him, back over whoever looks.
  const settles = smooth((t - T.on) / 7), u = smooth((t - T.goes) / (T.gone - T.goes)), rests = 1 + 0.03 * Math.sin(t * 0.5), low = crown[1] - floor - 0.5
  const f: Frame = { ...turned(add(add(crown, up, 0.34 + 2.6 * u), ahead, -0.05 - 6.5 * u * u), 0.3, 0.5 * u, -0.9 * u) }
  const hem = lerp(-1.1, -low, settles) * (1 - 0.6 * u), wide = lerp(2.2, 1.55, settles) * rests + 0.9 * u
  dome(s, f, [[0.02, 0.1], [0.3, 0.09], [0.56, -0.01], [0.77, -0.24], [0.86, -0.52], [0.92 + 0.4 * u, -0.85 * (1 - 0.5 * u)], [lerp(1.6, 1.12, settles), hem * 0.62], [wide, hem]], [RED, CREAM], 6, 0.2, STUFF.cloth)
}

const PAPERS = [0xff5d8f, 0xffc531, 0x35c4b5, 0xff5d8f, 0xf7f0dc, 0x8b5cf6].map(hex)
/** Paper on a toothpick, close over his right ear: any higher and the name of the place lies on it as he comes down (a stranger needed three pictures to see what it was, 2026-12-31). */
function drink(s: Sink, hand: V3, ahead: V3, t: number): void {
  if (t < U.up || t > U.gone) return
  const u = Math.max(0, (t - U.goes) / (U.gone - U.goes)), right: V3 = [-ahead[2], 0, ahead[0]], up = unit(add(add([0, 1, 0], ahead, 0.1 + 0.05 * Math.sin(t * 0.2)), right, 0.62 + 0.08 * Math.sin(t * 0.13))), rise = smooth((t - U.up) / 8), o = add(add(hand, [0, 1, 0], 5.5 * u * u), ahead, -5 * u * u)
  const tip = add(o, up, 0.3 + 1.02 * rise), open = smooth((t - U.open) / 6), turns = smooth((t - U.turns) / 5) * (1 + 0.25 * Math.exp(-Math.max(0, t - U.turns) / 5) * Math.sin(t))
  line(s, turned([0, 0, 0], 0), add(o, up, -0.35), add(tip, up, 0.22), 0.045, hex(0xf0cf98), 6, STUFF.wood)
  const r = 0.12 + 1.12 * open, y = lerp(-0.42, 0.6, turns), side = unit(cross(ahead, up)), g: Frame = { o: tip, x: cross(up, side), y: up, z: side }
  dome(s, turned2(g, t * 0.02 + u * 9), [[0.02, 0], [r * 0.34, y * 0.24], [r * 0.7, y * 0.6], [r, y]], PAPERS, 6, 0.08, STUFF.paper)
}
const turned2 = (f: Frame, a: number): Frame => ({ ...f, x: add(mul(f.x, Math.cos(a)), f.z, Math.sin(a)), z: add(mul(f.z, Math.cos(a)), f.x, -Math.sin(a)) })

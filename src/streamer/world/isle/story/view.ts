import { add, clamp, cross, dot, hex, lerp, mix3, mul, Sink, stamp, sub, unit, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { fill, inset, type P2 } from '../../places/plate/shape'
import { pointer } from '../../places/plate/pointer'
import { crownsOf } from '../../ride/crowns'
import { wrap } from '../../ride/tuning'
import { STUFF, type Eye, type Shot, type State, type World } from '../../types'
import { handAt, paneAt, SCRIPTS, type Key, type Pane } from './script'
import { storyOf, type Show } from './story'
import { partsOf, window, wordIn, type WindowLook } from './window'

// Where the window and the arrow are. It stands over the mountain, as wide as that is, and is turned to him wherever he goes: so it is measured by what one sees of it, in angles
// from the eye, and set down as far away as the mountain's foot, or nearer where something would stand before it.

const TITLE = 'Trash', SAYS = 'The trash cannot be emptied.'
/** How much wider than high; half of what it takes up of what one sees, at most, as the tangent of an angle; and how high over the ground its lower edge begins. */
const SHAPE = 2.5, WIDE = 0.44, LOW = 0.005
const tan = Math.tan

/** Half the angle one sees to the side, as a tangent. */
const aside = (e: Eye, shape: number): number => tan(e.wide / 2) * shape
/** Half as wide as it is, a metre from the eye. */
const half = (e: Eye, shape: number): number => Math.min(WIDE, aside(e, shape) * 0.62)

/** The mountain's own half width. */
const FOOT = 88
/** How far to the left of what the eye looks at the mountain is; and how far it may be for the window to be in the picture, all of it. */
const offOf = ({ at, aim }: Eye): number => wrap(Math.atan2(at[2], -at[0]) - Math.atan2(at[2] - aim[2], aim[0] - at[0]))
const roomOf = (eye: Eye, shape: number): number => Math.max(0.04, Math.atan(aside(eye, shape)) - Math.atan(half(eye, shape)) * 1.06)

interface Stands { f: Frame; look: WindowLook; k: number }
/** `text`: what it says now. */
function standsAt(show: Show, eye: Eye, shape: number): Stands {
  const { at } = eye, d = Math.hypot(at[0], at[2]) || 1
  // Where the mountain is only half in the picture it stands over that half of it.
  const off = offOf(eye), room = roomOf(eye, shape), by = off - clamp(off, -room, room), most = Math.asin(Math.min(1, FOOT / d)) * 0.5
  const [c, n] = [Math.cos(clamp(by, -most, most)), Math.sin(clamp(by, -most, most))], [x0, z0] = [-at[0] / d, -at[2] / d]
  const to: V3 = [x0 * c - z0 * n, 0, z0 * c + x0 * n]
  const h = half(eye, shape), far = show.far + 14, wide = 2 * h * far, high = wide / SHAPE
  // And where he looks down it stands lower, before the mountain and not over it.
  const pitch = Math.atan2(eye.aim[1] - at[1], Math.hypot(eye.aim[0] - at[0], eye.aim[2] - at[2])), over = LOW + high / far - tan(pitch + eye.wide * 0.47)
  const mid = LOW + high / far / 2 - clamp(over, 0, 0.12)
  const o = add(add(at, to, far), [0, 1, 0], far * mid)
  // It leans a little to whoever looks up at it.
  const z = unit([-to[0], -mid * 0.45, -to[2]]), x = unit(cross([0, 1, 0], z)), y = cross(z, x)
  return { f: { o, x, y, z }, look: { title: TITLE, text: [SAYS, show.text], buttons: ['OK'], wide, high, runs: show.how === 'end' }, k: far }
}
const inFrame = (f: Frame, u: number, v: number, w: number): V3 => add(add(add(f.o, f.x, u), f.y, v), f.z, w)

// ---- the arrow

let drawn: Sink | null = null
/** The arrow as it hangs before whoever looks, five metres high, its point in the origin, facing +x. */
const still = (): Sink => {
  if (!drawn) {
    drawn = new Sink()
    pointer(drawn, [0, 0, 0], { at: [19, 0, 0] })
    // As white as nothing else.
    for (let i = 0; i < drawn.n; i += 10) {
      for (let k = 6; k < 9; k++) drawn.data[i + k]! *= 1.14
      drawn.data[i + 9] = STUFF.screen
    }
  }
  return drawn
}
/** The middle of its body, from its point, and the way it points as it hangs: to the left and up. */
const BODY: P2 = [1.25, -2.35], POINTS = Math.atan2(2.35, -1.25)
const shadow: RGB = hex(0xcdbfae)
const LEAF: P2[] = ([[0, 0], [0, -16.6], [3.9, -12.9], [6.6, -19.2], [9.3, -18.1], [6.7, -11.95], [12, -11.95]] as const).map(([x, y]) => [(x * 5) / 19.2, (y * 5) / 19.2] as const)

/** A little larger than it is, and dark: so one sees it on white paper too. */
const RIM = inset(LEAF, -0.17), dark: RGB = hex(0x15131f)

/** Where a key has it, in the window's own metres from its middle: its point there. */
function goal(key: Key, panes: readonly Pane[], { f, look }: Stands, show: Show): { p: V3; far: boolean } {
  const n = key.pane ?? panes.length - 1, pane = panes[n]!, [du, dv] = [(pane.du ?? 0) * look.high, (pane.dv ?? 0) * look.high]
  const at = (u: number, v: number): { p: V3; far: boolean } => ({ p: inFrame(f, u + du, v + dv, look.high * 0.12 + n * look.high * 0.09), far: false })
  if (key.at === 'home') return { p: show.from, far: true }
  if (key.at === 'heap') return at(0, -look.high * 0.12)
  const parts = partsOf(look)
  if (key.at === 'OK' || key.at === 'x') return at(parts[key.at]!.u + parts[key.at]!.a * 0.5, parts[key.at]!.v - parts[key.at]!.b * 0.25)
  // Beside the button, where nothing is written.
  if (key.at === 'words') return at(parts.OK!.u - parts.OK!.a - look.high * 0.42, -look.high * 0.29)
  const w = wordIn(look, 1, key.at === 'name' ? '"mouse"' : show.text)
  return key.at === 'name' ? at(w.u + w.a * 0.2, w.v - w.b * 1.35) : at(w.u + w.a + look.high * 0.03, w.v - w.b * 0.3)
}

export function drawStory(sink: Sink, s: State, shot: Shot): void {
  const show = storyOf(s)?.show
  // Nor behind the title at the end of a film (film/card.ts), where nobody says anything.
  if (!show || s.tick < show.since || shot.talk === 0) return
  const script = SCRIPTS[show.how], t = (s.tick - show.since) / 60, shape = shot.w / shot.h
  const stands = standsAt(show, shot, shape), { f, look } = stands
  script.panes.forEach((p, n) => {
    const { open, pressed } = paneAt(p, t)
    if (open <= 0.01) return
    // It unfolds from a line, and folds back into one.
    const o = inFrame(f, (p.du ?? 0) * look.high, (p.dv ?? 0) * look.high, n * look.high * 0.09)
    window(sink, { o, x: mul(f.x, 0.7 + 0.3 * Math.min(1, open)), y: mul(f.y, Math.max(0.02, open)), z: f.z }, { ...look, pressed, thick: n > 0 })
  })
  hand(sink, s, shot, show, stands, t)
}

/** The arrow: on its way it is as large as it always is near him, and before the mountain as large as it would be on a desk. */
function hand(sink: Sink, s: State, shot: Shot, show: Show, stands: Stands, t: number): void {
  const script = SCRIPTS[show.how], { from, to, u, looks, press } = handAt(script, t), { look, f } = stands
  const large = (look.high * 0.52) / 5
  const a = from ? goal(from, script.panes, stands, show) : { p: show.from, far: true }, b = goal(to, script.panes, stands, show)
  const tip = mix3(a.p, b.p, u), size = lerp(a.far ? 1 : large, b.far ? 1 : large, u)
  if (to.at === 'home' && u > 0.995) return
  // Turned to whoever looks, about its middle: then its point is on him.
  const z = unit(sub(shot.at, tip)), x = unit(cross([0, 1, 0], z)), y = cross(z, x)
  const mid = add(add(tip, x, BODY[0] * size), y, BODY[1] * size)
  const him: V3 = [s.ride.at[0], s.ride.at[1] + 2.4, s.ride.at[2]]
  const ray = unit(sub(him, shot.at)), far = dot(sub(mid, shot.at), z) / (dot(ray, z) || -1e-3)
  const on = sub(add(shot.at, ray, far), mid)
  const turn = wrap(Math.atan2(dot(on, y), dot(on, x)) - POINTS) * looks
  const [c, n] = [Math.cos(turn), Math.sin(turn)]
  const right = add(mul(x, c), y, n), up = add(mul(y, c), x, -n)
  // While it looks it comes a little nearer, and holds still.
  const k = size * (1 - 0.14 * press) * (1 + 0.12 * looks)
  const point = add(add(mid, right, -BODY[0] * k), up, -BODY[1] * k)
  const flat = f.z, tris = fill(LEAF), laid = (tris: readonly P2[], c: RGB, a: number, b: number, w: number): void => {
    sink.room(tris.length)
    for (const [q, r] of tris) { const p = add(add(add(point, right, q * k + a), up, r * k + b), flat, w); sink.corner(...p, ...flat, c, STUFF.screen) }
  }
  if (!b.far && !a.far && paneAt(script.panes[to.pane ?? script.panes.length - 1]!, t).open > 0.9) {
    // Its shadow on the glass.
    laid(tris, shadow, size * 0.34, -size * 0.45, -look.high * 0.06)
  }
  laid(fill(RIM), dark, 0, 0, -0.35 * k)
  stamp(sink, still(), { o: point, x: z, y: up, z: mul(right, -1) }, k)
}

// ---- the eye

/** It turns its head so that he and the window are both in the picture: round him, so that he stays where he is in it. It lives beside the state, as his own eye does. */
interface Glance { tick: number; round: number; up: number }
const glances = new WeakMap<State, Glance>()
/** So far round him it goes, to either side of straight behind him. */
const MOST = 1.12
/** And the first time, when it has to be read. */
const FIRST = 1.3
/** Is the eye in the crown of a tree there, or right behind one? */
const inLeaves = (w: World, at: V3, on: V3): boolean => crownsOf(w).some(({ x, z }) => {
  const [dx, dz] = [on[0] - at[0], on[2] - at[2]], u = clamp(((x - at[0]) * dx + (z - at[2]) * dz) / (dx * dx + dz * dz || 1), 0, 0.55)
  return Math.hypot(at[0] + dx * u - x, at[2] + dz * u - z) < 5
})
export function storyEye(s: State, w: World, own: Eye, shape: number): Eye | null {
  const show = storyOf(s)?.show ?? null
  let g = glances.get(s)
  if (!g || s.tick < g.tick || s.tick - g.tick > 90) glances.set(s, (g = { tick: s.tick, round: 0, up: 0 }))
  const dt = (s.tick - g.tick) / 60
  g.tick = s.tick
  const t = show ? (s.tick - show.since) / 60 : 99
  const wants = show && !s.fall && !s.held && !s.rail && t < SCRIPTS[show.how].long - 0.9 ? turned(own, shape, s.ride.yaw, show.how === 'first' ? FIRST : MOST) : { round: 0, up: 0 }
  // In a second it is there; and somebody who is about to go over has his own eye.
  const calm = s.ride.kind === 'wheel' ? 1 - clamp((s.ride.danger - 0.35) * 3) : 1, k = 1 - Math.exp(-dt * 3.2)
  const on = own.on ?? s.ride.at
  // Where it would come into a tree it stays before it, until he is past.
  const { yaw, v } = s.ride, next = round(own, on, g.round + clamp(wants.round - g.round, -0.3, 0.3), g.up).at
  const goal = wants.round && [0, 0.5, 1].some((sec) => { const by: V3 = [Math.cos(yaw) * v * sec, 0, -Math.sin(yaw) * v * sec]; return inLeaves(w, add(next, by), add(on, by)) }) ? g.round * 0.2 : wants.round
  g.round += (goal * calm - g.round) * k
  g.up += (wants.up * calm - g.up) * k
  if (!show && Math.abs(g.round) < 0.004 && Math.abs(g.up) < 0.004) return null
  for (const part of [1, 0.6, 0.3]) {
    const eye = round(own, on, g.round * part, g.up)
    if (part < 0.5 || !w.solid.ray([on[0], on[1] + 0.6, on[2]], eye.at, false, true)) return eye
  }
  return own
}
/** How far round and up it has to look. */
function turned(own: Eye, shape: number, yaw: number, most: number): { round: number; up: number } {
  const [ax, ay, az] = sub(own.aim, own.at), flat = Math.hypot(ax, az) || 1
  const off = offOf(own), room = roomOf(own, shape), slides = Math.asin(Math.min(1, FOOT / Math.hypot(own.at[0], own.at[2]))) * 0.4
  const top = LOW + (2 * half(own, shape)) / SHAPE, up = Math.atan(top) - (Math.atan2(ay, flat) + own.wide * 0.47)
  const by = off - clamp(off, -room - slides, room * 0.5 + slides), now = wrap(Math.atan2(-az, ax) - yaw)
  // Not over his left shoulder and not over his right one: he has to see where he goes.
  return { round: Math.abs(by) < 0.01 ? 0 : clamp(now + by, Math.min(now, -most), Math.max(now, most)) - now, up: clamp(up, 0, 0.13) }
}
function round(own: Eye, on: V3, by: number, up: number): Eye {
  const [c, n] = [Math.cos(by), Math.sin(by)]
  const spin = (p: V3): V3 => { const [x, z] = [p[0] - on[0], p[2] - on[2]]; return [on[0] + x * c + z * n, p[1], on[2] + z * c - x * n] }
  const at = spin(own.at), aim = spin(own.aim), l = Math.hypot(aim[0] - at[0], aim[2] - at[2])
  return { ...own, at: [at[0], at[1] - up * 6, at[2]], aim: [aim[0], aim[1] - up * 6 + tan(up) * l, aim[2]], wide: own.wide * (1 + up * 0.7), up: spun(own.up, c, n) }
}
const spun = ([x, y, z]: V3, c: number, n: number): V3 => [x * c + z * n, y, z * c - x * n]

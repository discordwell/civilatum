import { add, clamp, cross, dot, hex, lerp, mix3, mul, Sink, smooth, stamp, sub, unit, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { fill, inset, type P2 } from '../../places/plate/shape'
import { pointer } from '../../places/plate/pointer'
import { wrap } from '../../ride/tuning'
import { STUFF, type Eye, type Hung, type Shot, type State, type World } from '../../types'
import { menu, ROWS, rowAt } from './menu'
import { looksPast, sideOf, standsAt, turned, type Stands, type Turn } from './place'
import { handAt, menuAt, paneAt, PRESSED, SCRIPTS, type Key, type Pane, type Script } from './script'
import { seesHim, storyOf, type Show } from './story'
import { partsOf, window, wordIn, type WindowLook } from './window'

// The window and the arrow, as they are seen from the eye: place.ts says where in the picture, script.ts what happens.

const TITLE = 'Trash', SAYS = 'The trash cannot be emptied.'

/** All of it at this moment: where it stands, what it looks like, and at which second of its script it is. */
interface Scene extends Stands { show: Show; script: Script; t: number; look: WindowLook; /** How much of it is to his left: then his hats are where the arrow would hang from its right end. */ left: number }
function sceneOf(s: State, eye: Eye, shape: number): Scene | null {
  const show = storyOf(s)?.show
  // Nor behind the title at the end of a film (film/card.ts), where nobody says anything.
  if (!show || s.tick < show.since || eye.talk === 0) return null
  const side = sideNow(s), stands = standsAt(s, eye, shape, side)
  return { ...stands, left: (1 - side) / 2, show, script: SCRIPTS[show.how], t: (s.tick - show.since) / 60, look: { title: TITLE, text: [SAYS, show.text], buttons: ['OK'], wide: stands.wide, high: stands.high, runs: show.how === 'end' } }
}
/** How far beside the first one another window stands, in metres; to his left there is less room for that. */
const beside = ({ left, high }: Scene, { du = 0 }: Pane): number => du * (1 - 0.62 * left) * high
/** So far to the right of its middle, up, and out of it to whoever looks, in metres. */
const on = ({ f }: Stands, u: number, v: number, w: number): V3 => add(add(add(f.o, f.x, u), f.y, v), f.z, w)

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
/** Before the window it is about half as high as that, as it would be on a desk. */
const LARGE = 0.52 / 5
/** A little larger than it is, and dark: so one sees it on white paper too. */
const RIM = inset(LEAF, -0.17), dark: RGB = hex(0x15131f)

/** Where the menu's upper left corner is, in parts of the window's height from its middle. */
const MENU: P2 = [-0.3, 0.36]
/** Where a key has it, in the window's own metres from its middle: its point there. */
function goal(key: Key, scene: Scene): { p: V3; far: boolean } {
  const { look, show, script: { panes } } = scene, { high } = look
  const n = key.pane ?? panes.length - 1, pane = panes[n]!
  const at = (u: number, v: number): { p: V3; far: boolean } => ({ p: on(scene, u + beside(scene, pane), v + (pane.dv ?? 0) * high, high * 0.12 + n * high * 0.09), far: false })
  if (key.at === 'home') return { p: show.from, far: true }
  if (key.at === 'heap') return at(0, -high * 0.12)
  if (key.at === 'menu') return at(MENU[0] * high, MENU[1] * high)
  if (key.at === 'gone') return at(look.wide / 2 - high * 0.55, high * 0.24)
  if (key.at === 'empty') { const [u, v] = rowAt(ROWS.length - 1); return at((MENU[0] + u) * high, (MENU[1] + v) * high) }
  const parts = partsOf(look)
  if (key.at === 'OK' || key.at === 'x') return at(parts[key.at]!.u + parts[key.at]!.a * 0.5, parts[key.at]!.v - parts[key.at]!.b * 0.25)
  // Beside the button, where nothing is written.
  if (key.at === 'words') return at(parts.OK!.u - parts.OK!.a - high * (0.42 + 0.5 * scene.left), -high * 0.29)
  const w = wordIn(look, 1, key.at === 'name' ? '"mouse"' : show.text)
  return key.at === 'name' ? at(w.u + w.a * 0.2, w.v - w.b * 1.35) : at(w.u + w.a + high * 0.03, w.v - w.b * 0.3)
}

/** Its point, how it lies, facing whoever looks, and its size; `mid` is the middle of its body. */
interface Hand { point: V3; right: V3; up: V3; z: V3; k: number; size: number; mid: V3; before: boolean }
function handOf(scene: Scene, s: State, eye: Eye): Hand | null {
  const { script, look, t } = scene, { from, to, u, looks, press } = handAt(script, t), large = look.high * LARGE
  if (to.at === 'home' && u > 0.995) return null
  const a = from ? goal(from, scene) : { p: scene.show.from, far: true }, b = goal(to, scene)
  // From where his hats are it draws back to look at him.
  const tip = add(mix3(a.p, b.p, u), scene.f.x, to.at === 'OK' ? -0.85 * look.high * looks * scene.left : 0), size = lerp(a.far ? 1 : large, b.far ? 1 : large, u)
  // Turned to whoever looks, about its middle: then its point is on him. And a little lower, or its tail would lie on his name.
  const z = unit(sub(eye.at, tip)), x = unit(cross([0, 1, 0], z)), y = cross(z, x)
  const mid = add(add(tip, x, BODY[0] * size), y, (BODY[1] - (to.at === 'name' ? 0.9 * looks : 0)) * size)
  const him: V3 = [s.ride.at[0], s.ride.at[1] + 2.4, s.ride.at[2]]
  const ray = unit(sub(him, eye.at)), far = dot(sub(mid, eye.at), z) / (dot(ray, z) || -1e-3)
  const there = sub(add(eye.at, ray, far), mid)
  const turn = wrap(Math.atan2(dot(there, y), dot(there, x)) - POINTS) * looks
  const [c, n] = [Math.cos(turn), Math.sin(turn)]
  const right = add(mul(x, c), y, n), up = add(mul(y, c), x, -n)
  // While it looks it comes a little nearer, and holds still.
  const k = size * (1 - 0.14 * press) * (1 + 0.12 * looks)
  return { point: add(add(mid, right, -BODY[0] * k), up, -BODY[1] * k), right, up, z, k, size, mid, before: !a.far && !b.far && paneAt(script.panes[to.pane ?? script.panes.length - 1]!, t).open > 0.9 }
}
function drawHand(sink: Sink, { f, look }: Scene, { point, right, up, z, k, size, before }: Hand): void {
  const laid = (tris: readonly P2[], c: RGB, a: number, b: number, w: number): void => {
    sink.room(tris.length)
    for (const [q, r] of tris) sink.corner(...add(add(add(point, right, q * k + a), up, r * k + b), f.z, w), ...f.z, c, STUFF.screen)
  }
  // Its shadow on the glass.
  if (before) laid(fill(LEAF), shadow, size * 0.34, -size * 0.45, -look.high * 0.06)
  laid(fill(RIM), dark, 0, 0, -0.35 * k)
  stamp(sink, still(), { o: point, x: z, y: up, z: mul(right, -1) }, k)
}

// ---- the picture

export function drawStory(sink: Sink, s: State, shot: Shot): void {
  const scene = sceneOf(s, shot, shot.w / shot.h)
  if (!scene) return
  const { f, look, script, t } = scene, { high } = look
  script.panes.forEach((p, n) => {
    const { open, pressed } = paneAt(p, t)
    if (open <= 0.01) return
    // It unfolds from a line, and folds back into one.
    const o = on(scene, beside(scene, p), (p.dv ?? 0) * high, n * high * 0.09)
    window(sink, { o, x: mul(f.x, 0.7 + 0.3 * Math.min(1, open)), y: mul(f.y, Math.max(0.02, open)), z: f.z }, { ...look, pressed, thick: script.panes.some((q, i) => i < n && paneAt(q, t).open > 0.01) })
  })
  const list = menuAt(script, t)
  if (list.open > 0.01) menu(sink, { ...f, o: on(scene, MENU[0] * high, MENU[1] * high, high * 0.03) }, high, list.open, list.on)
  const hand = handOf(scene, s, shot)
  if (hand) drawHand(sink, scene, hand)
}

/** Where in the picture the buttons of the window are that hangs before the others, in CSS pixels: from its left upper corner, for whoever has a mouse or a finger. None while it opens or folds. */
export function buttonsIn(s: State, shot: Shot): { name: string; x: number; y: number; w: number; h: number }[] {
  const scene = sceneOf(s, shot, shot.w / shot.h)
  if (!scene) return []
  const { look, script: { panes }, t } = scene, n = panes.map((p) => paneAt(p, t).open > 0.95).lastIndexOf(true), p = panes[n]
  if (!p || t > p.shuts - PRESSED) return []
  return Object.entries(partsOf(look)).flatMap(([name, { u, v, a, b }]) => {
    const at = [[-a, b], [a, b], [a, -b], [-a, -b]].map(([x, y]) => shot.see(on(scene, beside(scene, p) + u + x!, (p.dv ?? 0) * look.high + v + y!, n * look.high * 0.09)))
    if (at.some((q) => !q)) return []
    const [xs, ys] = [at.map((q) => q!.x), at.map((q) => q!.y)], [x, y] = [Math.min(...xs), Math.min(...ys)]
    return [{ name, x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }]
  })
}

/** What of the picture they take up, for the painter: nothing that is nearer than they are is drawn there, but whoever moves. */
export function hungOf(s: State, eye: Eye, shape: number): Hung | null {
  const scene = sceneOf(s, eye, shape)
  if (!scene) return null
  const { f, look, script, t, wide, high } = scene
  let [low, up, left, open] = [0, 0, 0, menuAt(script, t).open]
  for (const p of script.panes) {
    const now = Math.min(1, paneAt(p, t).open)
    if (now <= 0.01) continue
    open = Math.max(open, now)
    low = Math.min(low, p.dv ?? 0)
    up = Math.max(up, p.dv ?? 0)
    left = Math.min(left, beside(scene, p) / high)
  }
  const hand = handOf(scene, s, eye)
  const right = look.runs ? 3 : 0
  return {
    much: clamp(t / 0.5) * clamp((script.long - t) / 0.3),
    at: on(scene, ((left + right) / 2) * high, ((up + low) / 2) * high, 0), x: f.x, y: f.y,
    half: [wide / 2 + ((right - left) / 2) * high, (high / 2 + ((up - low) / 2) * high) * open],
    hand: hand && { at: hand.mid, r: hand.k * 3.1 },
  }
}

// ---- the eye

/** It turns its head so that he and the window are both in the picture: round him, so that he stays where he is in it. It lives beside the state, as his own eye does. `side`: on
 * which side of his hats the window stands, as long as it is there. */
interface Glance extends Turn { tick: number; side: 1 | -1; /** The same, on its way from one to the other. */ goes: number; since: number; /** How much of the way round nothing is in. */ free: number }
/** Seconds it looks ahead; and how fast the window goes from one side of him to the other. */
const SOON = 0.6, CROSS = 3.4
const glances = new WeakMap<State, Glance>()
export const sideNow = (s: State): number => { const g = glances.get(s); return g ? smooth((g.goes + 1) / 2) * 2 - 1 : 1 }
export function storyEye(s: State, w: World, own: Eye, shape: number): Eye | null {
  const show = storyOf(s)?.show ?? null
  let g = glances.get(s)
  if (!g || s.tick < g.tick || s.tick - g.tick > 90) glances.set(s, (g = { tick: s.tick, round: 0, up: 0, past: 0, side: 1, goes: 1, since: -1, free: 1 }))
  const dt = (s.tick - g.tick) / 60
  g.tick = s.tick
  if (show && g.since !== show.since) {
    g.since = show.since
    g.goes = g.side = sideOf(own)
  } else if (show) g.side = sideOf(own, g.side)
  g.goes += clamp(g.side - g.goes, -dt * CROSS, dt * CROSS)
  const t = show ? (s.tick - show.since) / 60 : 99
  const wants = show && !s.fall && !s.held && !s.rail && t < SCRIPTS[show.how].long - 0.9 ? turned(s, own, shape, g.side) : { round: 0, up: 0, past: 0 }
  // In a second it is there; and somebody who is about to go over has his own eye.
  const calm = s.ride.kind === 'wheel' ? 1 - clamp((s.ride.danger - 0.35) * 3) : 1, k = 1 - Math.exp(-dt * 3.2)
  for (const key of ['round', 'up', 'past'] as const) g[key] += (wants[key] * calm - g[key]) * k
  if (!show && Math.abs(g.round) + Math.abs(g.up) + Math.abs(g.past) < 0.008) return null
  const at = own.on ?? s.ride.at, past = looksPast(own, g.past)
  // Not behind anything, now and in a moment: there it goes only part of the way.
  const { yaw } = s.ride, go = s.fall || s.rail ? 0 : s.ride.v * SOON, by: V3 = [Math.cos(yaw) * go, 0.6, -Math.sin(yaw) * go]
  const sees = (part: number): boolean => { const to = round(past, at, g.round * part, g.up).at; return seesHim(w, [at[0], at[1] + 0.6, at[2]], to) && seesHim(w, add(at, by), add(to, [by[0], 0, by[2]])) }
  const free = [1, 0.6, 0.25].find((part) => part < 0.5 || sees(part))!
  g.free += (free - g.free) * (1 - Math.exp(-dt * (free < g.free ? 5 : 1.6)))
  return round(past, at, g.round * g.free, g.up)
}
function round(own: Eye, on: V3, by: number, up: number): Eye {
  const [c, n] = [Math.cos(by), Math.sin(by)]
  const spin = (p: V3): V3 => { const [x, z] = [p[0] - on[0], p[2] - on[2]]; return [on[0] + x * c + z * n, p[1], on[2] + z * c - x * n] }
  const at = spin(own.at), aim = spin(own.aim), l = Math.hypot(aim[0] - at[0], aim[2] - at[2])
  return { ...own, at: [at[0], at[1] - up * 6, at[2]], aim: [aim[0], aim[1] - up * 6 + Math.tan(up) * l, aim[2]], wide: own.wide * (1 + up * 0.7), up: spun(own.up, c, n) }
}
const spun = ([x, y, z]: V3, c: number, n: number): V3 => [x * c + z * n, y, z * c - x * n]

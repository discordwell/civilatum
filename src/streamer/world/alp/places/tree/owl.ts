import { atIn, hex, turned, WORLD, type Frame, type Sink } from '../../../../deadwatch/ending/mesh'
import { hash, hills, mix, rise } from '../../../land/noise'
import { say } from '../../../ride'
import { STUFF, type Actor, type Prop, type RGB, type Site } from '../../../types'
import { hung } from '../../hung'
import { ALP } from '../../stuff'
import { cord, flowing, lathe, skin } from '../yard/form'
import { beside, clamp, HOLE, HOLLOW, sub, type V3 } from './plan'

// A little owl, as they live in old apple trees: in the hole over the hollow, asleep, for it is day. She has a flat head and a very stern face. Whoever goes round the trunk under her goes past her three times, and her head goes with him; her eyes stay shut. If he
// squeaks one of them opens, and shuts again. At night both are open.

interface OwlMe { turn: number; /** How far each eye is open. */ one: number; two: number; heard: number; night: number; tick: number }
const BROWN: RGB = hex(0x74492c), PALE: RGB = hex(0xbd9062), WHITE: RGB = hex(0xdfc093)
const HOME = beside(HOLE.h - 2.02, HOLE.round, 1.4), LOOKS = -HOLE.round * (Math.PI / 180)

const owl: Actor<OwlMe> = {
  id: 'tree.owl', at: HOME, wakes: 70, seen: 90, hears: 26,
  begin: () => ({ turn: 0, one: 0, two: 0, heard: -1000, night: 0, tick: 0 }),
  heard(me, s) { if (s.tick - me.heard > 200) { me.heard = s.tick; say(s, 'owl', 2, HOME, 0.7, 'owl') } },
  step(me, s) {
    me.tick = s.tick
    me.night = s.night ?? 0
    const d = sub(s.fall ? s.fall.him.at : s.ride.at, HOME), far = Math.hypot(...d), side = Math.atan2(-d[2], d[0]) - LOOKS, a = Math.atan2(Math.sin(side), Math.cos(side))
    // As far round as it goes, and then with a jerk to the other side: there he comes again.
    const to = far < 22 ? clamp(a, -1.9, 1.9) : 0.25 * Math.sin(s.tick * 0.003)
    me.turn += clamp((to - me.turn) * 0.09, -0.14, 0.14)
    const t = s.tick - me.heard, awake = me.night > 0.5 ? 1 : 0
    me.one += ((t > 12 && t < 150 ? 1 : awake) - me.one) * 0.12
    me.two += (awake - me.two) * 0.05
  },
  // She lies on the card, in pieces, and is only set down here: her body, her head, and for each eye the one that is as far open as it is now.
  copies(me) {
    const k = 1 + 0.018 * Math.sin(me.tick * 0.035), f = turned(HOME, LOOKS), head = put(turned(add3(HOME, [0, 2.32 * k, 0]), LOOKS + me.turn, 0, 0)), open = [me.one, me.two].map((v) => Math.round(clamp(v) * (LIDS.length - 1)))
    return [{ prop: BODY, at: put({ o: f.o, x: mul3(f.x, k), y: mul3(f.y, k), z: mul3(f.z, k) }), n: 1 }, { prop: HEAD, at: head, n: 1 }, ...EYES.flatMap((lids, i) => lids.map((prop, n) => ({ prop, at: head, n: +(n === open[i]) })))]
  },
  draw() {},
}
const put = (f: Frame): Float32Array => Float32Array.of(...f.o, ...f.x, ...f.y, ...f.z)
/** How far a lid can be open. */
const LIDS = [0, 0.25, 0.5, 0.75, 1] as const
const piece = (id: string, draw: (s: Sink) => void): Prop => ({ id: `owl ${id}`, seen: 120, draw })
const BODY = piece('body', (s) => body(s, WORLD, 1)), HEAD = piece('head', (s) => face(s, WORLD)), EYES = [-1, 1].map((k) => LIDS.map((open) => piece(`eye ${k} ${open}`, (s) => eye(s, WORLD, k, open))))
const add3 = (p: V3, q: V3): V3 => [p[0] + q[0], p[1] + q[1], p[2] + q[2]]
const mixed = (p: RGB, q: RGB, u: number): RGB => [mix(p[0], q[0], u), mix(p[1], q[1], u), mix(p[2], q[2], u)]
/** Painted corner by corner: the painter's own feathers (ALP.feather) are for a wing, and made a log of her. Rows of them, each over the one below it, brown with pale drops; the breast pale with brown strokes. */
function body(s: Sink, f: Frame, k: number): void {
  skin(s, 52, 34, (u, v) => {
    const w = u * Math.PI * 2, h = v * 2.75 * k, r = 1.16 * Math.sin(Math.PI * (0.2 + 0.66 * v) ** 0.85) * k, step = 0.05 * (1 - ((v * 11 + (Math.floor((u === 1 ? 0 : u) * 26) % 2) * 0.5) % 1))
    return atIn(f, [Math.cos(w) * (r + step) * 0.92, h, Math.sin(w) * (r + step)])
  }, { c: (u, v) => { const front = 0.5 + 0.5 * Math.cos(u * Math.PI * 2), row = v * 11 + (Math.floor(u * 26) % 2) * 0.5, mid = 1 - Math.abs(((u * 26) % 1) - 0.5) * 2, drop = rise(0.35, 0.8, 1 - Math.abs((row % 1) - 0.45) * 2) * rise(0.15, 0.7, mid) * rise(0.2, 0.55, hash(Math.floor(u * 26), Math.floor(row))); return mixed(mixed(BROWN, WHITE, drop * 0.85), mixed(PALE, BROWN, 0.9 * drop * (1 - 0.6 * v * v) + 0.15), rise(0.55, 0.9, front)) }, stuff: STUFF.matt, flip: true })
}
function face(s: Sink, f: Frame): void {
  const p = (x: number, y: number, z: number): V3 => atIn(f, [x, y, z])
  // Broad and flat on top.
  skin(s, 36, 22, (u, v) => { const w = u * Math.PI * 2, b = v * Math.PI, c = -Math.cos(b), q = Math.sin(b), y = c > 0 ? c * 0.62 : c * 0.8; return p(Math.cos(w) * q * 0.98, 0.5 + y * 1.12, Math.sin(w) * q * 1.26) }, { c: (u, v) => { const front = Math.cos(u * Math.PI * 2), dot = rise(0.35, 0.6, hills(u * 26, v * 15, 4)); return front > 0.45 ? mixed(PALE, BROWN, 0.35 + 0.3 * hills(u * 30, v * 12, 5)) : mixed(BROWN, WHITE, dot * 0.7) }, stuff: STUFF.matt, flip: true })
  // The white brow that makes her look so strict.
  for (const k of [-1, 1]) skin(s, 10, 3, (u, v) => { const a = u, y = 0.98 + 0.1 * a - 0.15 * v - 0.16 * a * a; return p(0.93 - 0.26 * a * a + 0.1 * Math.sin(v * Math.PI), y, k * (0.04 + 0.86 * a)) }, { c: () => WHITE, stuff: STUFF.matt, flip: k > 0 })
  lathe(s, p(0.94, 0.46, 0), [f.x[0] * 0.55 - f.y[0], f.x[1] * 0.55 - f.y[1], f.x[2] * 0.55 - f.y[2]], [[-0.1, 0.02], [-0.02, 0.1], [0.1, 0.095], [0.24, 0.05], [0.3, 0.01]], hex(0x7d6238), ALP.horn, { segs: 10 })
}
/** One of her eyes, `k` on which side: rings of fine feathers round it, the eye itself, and the lid, which comes from above. */
function eye(s: Sink, f: Frame, k: number, open: number): void {
  const o = atIn(f, [0.78, 0.56, 0.47 * k]), n: V3 = [f.x[0] * 0.93 + f.z[0] * 0.34 * k, f.x[1] * 0.93 + f.z[1] * 0.34 * k, f.x[2] * 0.93 + f.z[2] * 0.34 * k]
  lathe(s, o, n, [[-0.1, 0.5], [0.05, 0.47], [0.11, 0.33], [0.08, 0.24]], (u, v) => mixed(WHITE, BROWN, 0.18 + 0.2 * Math.sin(u * 60) + 0.35 * v), STUFF.matt, { segs: 20 })
  if (open > 0) lathe(s, o, n, [[0.07, 0.25], [0.15, 0.2], [0.185, 0.13], [0.19, 0.125], [0.195, 0.01]], (_u, v) => (v < 0.7 ? hex(0xd9a81c) : [0.015, 0.012, 0.01]), ALP.eye, { segs: 18 })
  const lid = 1 - open
  if (lid) skin(s, 12, 6, (u, v) => { const a = (u - 0.5) * Math.PI, b = v * lid * 1.9 - 0.95, r = 0.262, y = -b * r, w = Math.sqrt(Math.max(0, r * r - y * y)); return add3(add3(o, mul3(n, 0.08 + 0.12 * Math.cos(a) * (w / r))), add3(mul3(f.y, y), mul3(f.z, Math.sin(a) * w))) }, { c: (_u, v) => mixed(mixed(PALE, BROWN, 0.3), hex(0x1a110c), rise(0.74, 0.9, v)), stuff: STUFF.matt, flip: true })
}
const mul3 = (p: V3, k: number): V3 => [p[0] * k, p[1] * k, p[2] * k]

/** Where that lantern hangs: how high over the floor of the hollow, which way from its middle, and how far. */
const LAMP = [6.3, 186, 1.2] as const
export function lives(site: Site): void {
  site.actor(owl)
  // Where the dormouse wants to be: in the hollow, on the moss.
  const home = beside(0, HOLLOW.round, 0.4)
  site.spot('dormouse.home', home[0], home[2], LOOKS)
  // It is soft in there: moss in cushions, and what somebody has carried in and eaten.
  site.draw((s) => {
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.5 + 0.52 * Math.sqrt(i) * 0.9, x = home[0] + Math.cos(a) * r, z = home[2] + Math.sin(a) * r, k = 0.75 + 0.35 * hash(i, 1); skin(s, 14, 7, (u, v) => { const w = u * Math.PI * 2, b = v * Math.PI * 0.5; return [x + Math.cos(w) * Math.sin(b) * k * (1 + 0.1 * Math.sin(w * 3 + i)), site.land(x, z) - 0.12 + Math.cos(b) * 0.42 * k, z + Math.sin(w) * Math.sin(b) * k] }, { c: (u, v) => mul3([0.27, 0.36, 0.12], 0.8 + 0.3 * hash(Math.floor(u * 14) + i, Math.floor(v * 7))), stuff: ALP.moss, flip: true }) }
    for (let i = 0; i < 4; i++) { const a = 1 + i * 1.3, x = home[0] + Math.cos(a) * 2, z = home[2] + Math.sin(a) * 1.7; lathe(s, [x, site.land(x, z) + 0.1, z], [Math.cos(a * 3), 0.5, Math.sin(a * 3)], [[-0.12, 0.02], [-0.08, 0.13], [0.04, 0.17], [0.14, 0.14], [0.12, 0.09], [0, 0.03]], hex(0x7a5836), ALP.shell, { segs: 12 }) }
  }, { seen: 60 })
  // Somebody has hung a lantern under the ceiling of the hollow, over whoever sleeps there: from dusk on its lips are warm and its back is dark, and one sees from the path that somebody is at home. Without it the dormouse was lemon yellow in a black hole, and nothing was there to say why (two art directors, 2027-01-02).
  const hook = beside(...LAMP), door = beside(0, HOLLOW.round, 3.2)
  site.draw((s) => cord(s, flowing([beside(LAMP[0] + 0.7, LAMP[1], LAMP[2] - 0.1), beside(LAMP[0] + 0.35, LAMP[1], LAMP[2] + 0.08), hook], 3), 0.07, [0.13, 0.12, 0.115], ALP.iron, 6), { seen: 60 })
  hung(site, { id: 'tree.lamp', at: hook, pool: [door[0], site.land(door[0], door[2]), door[2]], r: 7, wick: 0.7 })
  site.spot('hollow', ...((p: V3): [number, number] => [p[0], p[2]])(beside(0, HOLLOW.round, 11)), LOOKS + Math.PI)
}

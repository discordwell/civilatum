import { add, atIn, cross, dot, len, mix3, mul, sub, unit, within, WORLD } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import { clamp, ease, mix, wrap } from '../../roll/math'
import type { Pose } from '../../roll/pose'
import { cries } from '../signs/cry'
import { lastSaid } from '../ride/moments'
import type { Frame, Sink, State, V3 } from '../types'
import { ELBOW, elbow, shoulder, spat } from './arms'
import { bone, bounds, type Model } from './bones'
import { ago, slowly, still } from './springs'
import { headgear } from './gear'
import { handle } from './props'
import { cheat } from './cheat'
import { chance } from './faces'
import { gripOf, relative, scale, size } from './frame'

const sin = Math.sin, cos = Math.cos
/** How much longer a leg is than it has to be to get there. */
const KNEE = 1.07
/** On the alp his legs grow out of the lower quarter of his belly, one on either side, and not out of its middle: there, whenever he turned his chest to us, one came out of his armpit or from under his chin, and nobody knew which (an art director, 2027-01-01). `goes`: so far
 * his pelvis turns with his chest, and `most` radians from his feet; `reaches`: and for each measure that one foot is before the other, up to `far` (20 degrees): the hip goes with the foot. `long`: a leg, thigh and shin. `haunch`: how much thicker the thigh is (draw/fit.ts). */
const HIPS = { at: [0.03, -0.27, 0.27], goes: 0.4, most: 0.5, reaches: 0.42, far: 0.36, long: 0.56, haunch: 0.36 } as const
const sides = [-1, 1] as const
type Follow = typeof still

/** Axes on successive sections of a limb. The first one points along it. */
function section(o: V3, axis: V3, across: V3): Frame {
  const x = len(axis) > 0.0001 ? unit(axis) : WORLD.x
  const up = cross(across, x)
  const y = unit(len(up) > 0.001 ? up : cross(Math.abs(x[1]) > 0.9 ? WORLD.x : WORLD.y, x))
  return { o, x, y, z: cross(x, y) }
}

/** Shut at 1: once in every three seconds or so, never at the same distance, and now and then twice. */
function blink(tick: number): number {
  const cell = Math.floor(tick / 168), at = (cell + 0.12 + 0.72 * chance(cell)) * 168
  const lid = (from: number) => clamp(1.35 - Math.abs(tick - from - 4) * 0.33)
  return Math.max(lid(at), chance(cell + 0.5) < 0.3 ? lid(at + 15) : 0)
}

/** On the alp it is a blink of an eye and no shutter: so many ticks to shut (90 ms), to rest (35) and to open (140), and his right eye so much later (12). */
const BLINKS = { shuts: 5.4, rests: 2.1, opens: 8.4, later: 0.72 } as const
function blinks(tick: number): number {
  const cell = Math.floor(tick / 168), at = (cell + 0.12 + 0.72 * chance(cell)) * 168, { shuts, rests, opens } = BLINKS
  const lid = (from: number): number => { const t = tick - from; return t < shuts ? clamp(t / shuts) : clamp(1 - (t - shuts - rests) / opens) }
  return Math.max(lid(at), chance(cell + 0.5) < 0.3 ? lid(at + 19) : 0)
}

/** Which way his eyes go, as his head sees it: straight on, to a place, or to whoever looks at him; whoever stands before him he looks at anyhow, unless he has something else on his mind (`mine`). And they never quite rest: a small
 * jump now and then. */
function looks(head: Frame, p: Pose, tick: number, foot: Frame | undefined, viewer: V3 | undefined, glance: number): V3 {
  const hop = Math.floor(tick / 41 + 2 * chance(Math.floor(tick / 170)))
  let to: V3 = [1, 0.02 + glance * 3.4, 0]
  const far = clamp(len(p.gaze) / 2)
  if (foot && far) to = mix3(to, unit(relative(head, atIn(foot, p.gaze))), far)
  if (viewer) {
    const at = unit(relative(head, viewer)), before = clamp((at[0] - 0.42) / 0.3) * (1 - 0.6 * p.wide) * (1 - p.mine)
    to = mix3(unit(to), at, Math.max(p.you, before))
  }
  // Behind his own head there is nothing to be seen (and no shortest way to it, draw/mien.ts).
  const [x, y, z] = unit(to)
  return mul(unit([Math.max(x, 0.08), y + (chance(hop + 40) - 0.5) * 0.1, z + (chance(hop) - 0.5) * 0.16]), 6)
}

/** Open by less than this it is shut: a slit is no mouth but a splinter in his face (an art director, 2026-12-31). This much is a sixteenth of his head. But round a whistle or a breath his lips always have a small hole between them: pressed together so they were a V. */
const SLIT = 0.2
/** Seen from above, his muzzle hides his mouth: from so high on (the sine of the angle over his nose, as his head has it) it shuts, a small one first and a laugh last, and so much higher all of it; and his tooth goes in. It had hung beside his face as a torn flap (two art directors, 2027-01-01). */
const ABOVE = { small: 0.3, laugh: 0.5, over: 0.24 } as const
const above = (high: number, mouth: number): number => ease(clamp((high - mix(ABOVE.small, ABOVE.laugh, clamp((mouth - 0.35) / 0.3))) / ABOVE.over))

const opens = (mouth: number, pucker: number): number => (pucker > 0.55 ? Math.max(SLIT, mouth) : mouth < SLIT ? 0 : mouth)
/** From so high on over his nose, as the sine of that angle, his muzzle turns up to whoever looks, and that far over it by so many radians: his lips lie under it, and with his head bent down he had none (two art directors, 2027-01-02). */
const TURNS_UP = { from: 0.14, over: 0.36, most: 0.26 } as const

/** How far his mouth is open in this picture, and how much of it is out of sight because one looks down on him. eek! With all he has: as wide as it goes. */
function agape(head: Frame, p: Pose, s?: State, viewer?: V3): { open: number; hides: number; high: number } {
  const mouth = Math.max(p.mouth, 0.96 * (s ? cries(s) : 0)), high = s?.map === 'alp' && viewer ? unit(relative(head, viewer))[1] : 0, hides = above(high, mouth)
  return { open: opens(mouth * (1 - 0.9 * hides), p.pucker * (1 - hides)), hides, high }
}

export function portrait(m: Sink, head: Frame, lid: Frame, p: Pose, tick: number, kind: Model,
  motion = still, s?: State, red = 0, hide = false, glance = 0, bite = 0, foot?: Frame, viewer?: V3) {
  const box = s && headgear(s) === 'box'
  const bare = s && ['box', 'bare', 'cowboy'].includes(headgear(s))
  // (And his eyes shut tight when he squeaks.)
  const cry = s ? cries(s) : 0, alp = s?.map === 'alp', shutBy = (blink: number): number => Math.max(p.shut, (1 - Math.min(1, p.wide * (p.mine ? 3 : 1))) * blink, 0.94 * cry), shut = shutBy(alp ? blinks(tick) : blink(tick))
  const { open, hides, high } = agape(head, p, s, viewer)
  // (With something else on his mind than us he does not blink when he is frightened: half over he had looked sleepy.)
  // 0 head, 1 lid, 2 & 3 ears. Spare row of each matrix carries the expression.
  // Alone he is content; when he is frightened that is gone. Whatever else he feels the pose says (faces.ts).
  bone(m, head, kind, shut, p.wide, open, clamp(0.62 - p.wide * 1.1 + p.smile, -1.1, 1.2), [
    ...looks(head, p, tick, foot, viewer, glance), p.low, p.brow, p.arch, p.wry, p.pucker * (1 - hides), p.grit * (1 - hides), p.splay, motion.earL, motion.earR, alp ? shutBy(blinks(tick - BLINKS.later)) - shut : 0, alp ? 1 + hides : 0,
  ])
  const { far, side, down } = cheat(head, viewer)
  bone(m, lid, undefined, p.cheeks, red, far, side * (1 - hides))
  const ears = earsOf(head, p, tick, motion, s)
  for (const [i, d] of sides.entries()) {
    const ear = ears[i]!
    const f = hide ? scale(ear, 0) : ear
    if (d < 0) bone(m, f, undefined, box ? 2 : +!!bare, p.dizzy, tick, motion.whisker)
    else bone(m, f, undefined, down * (1 - hides) - TURNS_UP.most * ease((high - TURNS_UP.from) / TURNS_UP.over), motion.belly, +!!s?.gear?.goldPaws, bite)
  }
}

/** Where his ears are now: what he does with them, the wind, and how far each of them lags behind him. */
export function earsOf(head: Frame, p: Pose, tick: number, motion: Follow, s?: State): Frame[] {
  const wind = s && !s.foot && !s.fall ? clamp((Math.abs(s.ride.v) - 3) / 13) : 0
  return sides.map((d) => earOf(head, d, clamp(p.ears - wind * 0.75, -1.2, 1), p.droop, (d < 0 ? motion.earL : motion.earR) + Math.max(0, d * p.lop) * LOP + 0.05 * sin(tick * 0.13 + d) + twitch(tick, d), s ? makeWay(s) : 0))
}
/** With a hat on they lean aside by so much, in radians, or its brim and his ears are in each other (the alp only; two art directors, 2027-01-02: "both ears free"). They go as it comes down. */
const ASIDE = 0.38
function makeWay(s: State): number {
  if (s.map !== 'alp' || !s.hats.length || s.fall) return 0
  const came = s.hats.length === 1 && lastSaid(s, 'hat')
  return came ? ASIDE * ease((s.tick - came.tick - 16) / 8) : ASIDE
}

/** What `swing` turns an ear back by, for one radian (`earOf`). */
const LOP = 1 / 0.75

/** Every few seconds one of them flicks, by itself. */
function twitch(tick: number, d: number): number {
  const t = (tick + 90 * d + 37 * sin(tick * 0.004)) % 261
  return t > 0 && t < 16 ? 0.3 * sin(t * 1.15) * (1 - t / 16) : 0
}

/** Where an ear grows out of his head, seen from its middle. */
const ROOT = (d: number): V3 => [0, -0.3, -0.24 * d]
/** An ear turns on its root. Up in alarm at 1, flat back in the wind at -1, and hanging beside his cheek when he is sad; `swing` is how far it lags behind him, + backwards. */
function earOf(head: Frame, d: number, ears: number, droop: number, swing: number, aside: number): Frame {
  const up = Math.max(0, ears), back = Math.max(0, -ears), root: V3 = [-0.13 - 0.05 * back, 0.142 + 0.04 * up, d * (0.62 - 0.03 * up)]
  const f = local(head, root, -d * (0.44 - 0.2 * up + 0.62 * back + 0.35 * swing), d * (-0.12 - 0.26 * up + 0.2 * back + 1.75 * droop + aside), 0.2 * up + 0.5 * back + 0.75 * swing + 0.35 * droop)
  return { ...f, o: atIn(f, mul(ROOT(d), -1)) }
}

/** Where what he holds goes through his hand (draw/fit.ts). */
export const HELD = [0.07, -0.1] as const

/** `thigh`: how much thicker than an arm of wool it is where it begins. */
function joint(m: Sink, body: Frame, a: V3, b: V3, length: number, bend: V3, thigh = 0, mid = elbow(a, b, length, bend)) {
  const delta = sub(b, a), across = cross(delta, bend)
  bone(m, within(body, section(a, sub(mid, a), across)), undefined, thigh)
  bone(m, within(body, section(mid, delta, across)))
  bone(m, within(body, section(b, sub(b, mid), across)))
}

/** One leg on the alp, seen from his chest: from where to where, how long it is and which way its knee goes. His belly is as round below as a ball, and his pelvis is which way round it the two hips are; his knees go out to both sides and ahead. */
function legOf(p: Pose, body: Frame, ankle: V3, d: number): { hip: V3; to: V3; long: number; bend: V3 } {
  const pelvis = clamp(HIPS.goes * wrap(p.yaw - p.hips), -HIPS.most, HIPS.most) + clamp(HIPS.reaches * (p.feet[1][0] - p.feet[0][0]), -HIPS.far, HIPS.far) - wrap(p.yaw - p.hips)
  const round = ([x, y, z]: V3): V3 => [x * cos(pelvis) + z * sin(pelvis), y, z * cos(pelvis) - x * sin(pelvis)], hip = round([HIPS.at[0], HIPS.at[1], HIPS.at[2] * d]), to = relative(body, ankle)
  return { hip, to, long: Math.max(HIPS.long, KNEE * len(sub(to, hip))), bend: round([0.8, 0.3, 0.8 * d]) }
}
/** Where his knees are, in the world. */
export const kneesOf = (p: Pose, foot: Frame, body: Frame): V3[] => sides.map((d, i) => {
  const { hip, to, long, bend } = legOf(p, body, atIn(local(local(foot, WORLD.o, p.hips), p.feet[i]!, 0, 0, p.toes[i]), [-0.061, 0.012, 0]), d)
  return atIn(body, elbow(hip, to, long, bend))
})

/** Ticks after his hips: where it grows out of him, and at its tip. But never so far behind, in radians, that it comes before his face while the eye goes round him. */
const TAIL = { root: 3, tip: 10, most: 0.4, /** And so far it curls at the least, and sways, in radians. */ curls: 0.26, sways: 0.3 } as const

/** In order, palms, soles, sleeves and trousers. All starts and ends are in chest space. */
export function dressed(m: Sink, s: State, foot: Frame, body: Frame, head: Frame, p: Pose,
  side: number, motion: Follow, sign: number, viewer?: V3) {
  const act = s.act?.kind
  const drive = !s.foot && !s.fall && s.ride.kind === 'car'
  const holding = !act || ['look', 'lookUp', 'hat', 'wheelie', 'tip', 'breath', 'where', 'feet'].includes(act)
  const steers = drive && s.ride.kind === 'car' && s.ride.model !== 'wagon' && (!s.ride.bare || s.ride.bare.rim)
    && (holding || act === 'nothing' && s.ride.bare?.rim) ? s.ride.steer : null
  bone(m, body, undefined, p.coil, motion.lagX, motion.lagY, motion.lagZ)
  const hands: Pose['hands'] = [...p.hands], own = s.map === 'alp', gape = own ? agape(head, p, s, viewer).open : 0
  // From shoulder to hand, and nothing of it in his mouth.
  const arms = own ? sides.map((d, i) => spat(body, head, d, gape, [shoulder(d), elbow(shoulder(d), hands[i]!, p.arms, ELBOW(d)), hands[i]!])) : null
  if (arms) for (const i of [0, 1] as const) hands[i] = arms[i]![2]
  for (const d of sides) {
    const h = hands[d < 0 ? 0 : 1]
    const direction = sub(h, shoulder(d))
    const point = act === 'point' && len(direction) > 1.1
    const grab = act === 'climb' || act === 'reins' || act === 'cheer' || act === 'pull' || act === 'hang' ||
      s.ride.kind === 'wheel' && (s.ride.danger > 0.32 || !!s.hang)
    const grip = grab || point ? 1 : drive ? 0.78 : s.fall || act === 'paw' ? 0.53 : clamp(0.2 - 0.35 * Math.max(p.wide, p.splay) + 0.7 * Math.max(0, -p.splay), -0.3, 1)
    if (sign && d < 0) {
      const f = handle(body, p)
      const o = atIn(f, [-HELD[0], 0, HELD[1]])
      hands[0] = relative(body, o)
      bone(m, { o, x: f.x, y: mul(f.z, -1), z: f.y }, undefined, d, 1, 0, 1)
    } else if (steers !== null) {
      bone(m, { ...within(foot, gripOf(steers, d)), o: atIn(body, h) }, undefined, d, 1, 0, 1)
    } else {
      const wrist = section(h, direction, [0, -d, 0.36])
      bone(m, within(body, wrist), undefined, d, grip, +point)
    }
  }
  const hips = local(foot, WORLD.o, p.hips)
  const feet = p.feet.map((v, i) => {
    let lift = 0
    if (!s.foot && !s.fall && s.ride.kind === 'wheel' && !s.ride.air && s.act) {
      const r = s.ride.radius / (size * 1.25)
      const y = Math.sqrt(Math.max(0, r * r - v[0] * v[0])) - r
      if (Math.abs(v[2]) < r * 0.51) lift = Math.max(0, y + 0.067 - v[1])
    }
    return local(hips, add(v, WORLD.y, lift), 0, 0, p.toes[i])
  })
  // On the rind a sole is as round as that; in the air its toes hang down.
  const rind = !s.foot && !s.fall && s.ride.kind === 'wheel' && !s.ride.wet && !s.hang ? size * 1.25 / s.ride.radius : 0
  for (const [i, f] of feet.entries()) {
    const high = clamp((p.feet[i]![1] + (rind ? p.feet[i]![0] ** 2 * rind * 0.5 : 0) - 0.12) * 3), bears = (rind && p.bears?.[i]) || 0
    // What carries him is pressed flat, a tenth, and as much broader.
    bone(m, bears ? { ...f, x: mul(f.x, 1 + 0.05 * bears), y: mul(f.y, 1 - 0.1 * bears), z: mul(f.z, 1 + 0.07 * bears) } : f, undefined, rind * (1 - high), rind || s.fall ? 0.5 * high : 0, p.spreads?.[i] ?? 0, bears)
  }
  // (On the alp its upper end is round, like that of a thigh: thrown back it came out of his chest, and one looked into a tube that is cut off.)
  for (const [i, d] of sides.entries()) {
    if (arms) joint(m, body, arms[i]![0], hands[i]!, p.arms, ELBOW(d), 0.001, arms[i]![1])
    else joint(m, body, shoulder(d), hands[i]!, p.arms, steers === null ? ELBOW(d) : [-0.3, -1, d * 1.15])
  }
  for (const d of sides) {
    const ankle = atIn(feet[d < 0 ? 0 : 1]!, [-0.061, 0.012, 0])
    if (own) {
      const { hip, to, long, bend } = legOf(p, body, ankle, d)
      joint(m, body, hip, to, long, bend, HIPS.haunch)
      continue
    }
    const hip: V3 = [-0.07, -0.16, 0.22 * d], to = relative(body, ankle)
    joint(m, body, hip, to, 0.47, [1, 0.25, d * 0.54])
  }
  // The cord. A ring each fingertip's width, and a last one for the knot.
  let q = relative(foot, atIn(body, [-0.11, -0.2, 0]))
  // Seen from before it hung down between his legs, its root bare and pink (a stranger, 2027-01-02): there it goes up behind him, and hangs only for whoever stands behind. `before`: how much of his belly one sees.
  const before = own && viewer && s.ride.kind === 'wheel' && !s.fall && !s.hang ? clamp(2.5 * dot(unit(sub(viewer, body.o)), unit(body.x)) + 0.35) : 0, low = -0.2 + p.lift * 0.7 + motion.tail
  let a = slowly(m, s, 'tail up', mix(low, Math.max(low, 0.05), before), 0.16)
  const wheel = !s.foot && !s.fall && s.ride.kind === 'wheel' ? s.ride : null
  const lean = wheel?.lean ?? 0
  const rest = wheel ? 0.83 * clamp(1 - Math.abs(wheel.v) / 3) : 0
  // Turned right round it goes round with him; when he only looks round at you it hardly does, or it would come up before his face.
  let out = mix(clamp(p.yaw, -0.45, 0.45) * 0.35, p.yaw, ease((Math.abs(p.yaw) - 1.2) / 0.6)) + side * (0.53 + rest + 0.23 * p.lift) * (1 - clamp(Math.abs(lean) * 2.2)) - clamp(lean * 1.7 + p.side * 0.68, -1.1, 1.1) + motion.tailSide
  if (viewer) {
    // Whoever looks at him from behind sees it on the side his face is not on: `line` is the way straight at the eye. On the other it came up before his nose, or between his legs.
    const [vx, , vz] = unit(relative(foot, viewer)), [hx, , hz] = relative(foot, add(foot.o, head.x)), line = Math.atan2(vz, -vx)
    const face = Math.sign(hx * vz - hz * vx) || 1, edge = line - 0.62 * face
    out += (face > 0 ? Math.min(0, edge - out) : Math.max(0, edge - out)) * clamp(cos(line) * 2 + 0.3) * clamp(cos(out - line) * 2 + 0.6)
  }
  // It grows out of his back: turned round to us he had it before his mouth (2026-12-31).
  const chest = p.yaw + (out > p.yaw + Math.PI ? 2 * Math.PI : out < p.yaw - Math.PI ? -2 * Math.PI : 0)
  out = clamp(out, chest - 1.15, chest + 1.15)
  const yaw = slowly(m, s, 'tail', out, 0.15, true)
  // On the alp it ends each correction after his hips do, its tip last of all.
  const was = own && wheel ? ago(m, s, 'tail', yaw) : null, rose = was && ago(m, s, 'tail up', a), up = a
  let back: V3 = [-cos(yaw), 0, sin(yaw)]
  let across: V3 = [-sin(yaw), 0, -cos(yaw)]
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    if (was) {
      // And it is never straight: a slow wave goes out along it, to the side as well (an art director, 2027-01-02: "a stick").
      const late = TAIL.root + (TAIL.tip - TAIL.root) * t, then = yaw + clamp(was(late) - yaw, -TAIL.most, TAIL.most) + TAIL.sways * clamp(t * 2.2) * sin(s.tick / 34 - t * 4.4)
      back = [-cos(then), 0, sin(then)]
      across = [-sin(then), 0, -cos(then)]
    }
    a += 0.024 + (own ? Math.max(p.curl, TAIL.curls) : p.curl) * 0.43 * clamp((t - 0.36) * 4) + p.wag * t * sin(s.tick / 6 - t * 5) * 0.085
    const high = a + (rose ? clamp(rose(TAIL.root + (TAIL.tip - TAIL.root) * t) - up, -TAIL.most, TAIL.most) : 0), dir = add(mul(back, cos(high)), WORLD.y, sin(high))
    bone(m, within(foot, section(q, dir, across)))
    q = add(q, dir, 0.117)
  }
  bounds(m, head, 0.98, 0.99, 1.24)
  for (const h of hands) bounds(m, local(body, h), 0.21, 0.21, 0.21)
  for (const f of feet) bounds(m, f, 0.31, 0.12, 0.16)
}

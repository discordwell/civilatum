import { add, atIn, hex, len, mix3, mul, stamp, sub, turned, within, WORLD } from '../../deadwatch/ending/mesh'
import { cheese, spin } from '../../roll/cheese'
import { cube } from '../../roll/glitches'
import { local } from '../../roll/head'
import { clamp, ease, mix, wrap } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { between, pair, standing, toward, type Pose } from '../../roll/pose'
import { lathe } from '../../roll/props/kit'
import { T } from '../../roll/tuning'
import { told } from '../alp/now'
import { drawStuck, roundAt } from '../isle/pocket/draw'
import { bodyOf as poise, leanOf } from '../ride/body'
import { cocked, glint } from './glint'
import { SAID } from '../ride/moments'
import { lifted, rollsAt } from '../ride/rails'
import { leads, restOf } from '../ride/regard'
import { ringSeen } from '../ride/water'
import type { Frame, Shot, Sink, State, V3, Wheel, World } from '../types'
import { over } from './act'
import { apart, calmly, clears, holds, onRind, seen, shows, trails } from './arms'
import { balances, LOW, saved, slipped, topples } from './balance'
import { awaits, boarded, welcomes } from './boards'
import { posed } from './worn'
import { bird } from './bird'
import { bone, bounds, MIEN } from './bones'
import { shaking } from '../fx/alp'
import { bored, hums, recovers, shakesEars, type Idles } from './bored'
import { FACES } from './faces'
import { bearing, ground, part, relative, scale, size } from './frame'
import { age, lands, leaps } from './leaps'
import { inward } from './ledge'
import { levels } from './level'
import { eases, thinks, tips } from './mind'
import { mouse } from './mouse'
import { grown } from './splat'
import { afoot, cubeHigh, giant, GIANT, sign, tumbled } from './odd'
import { eachFrame, type HeroFrames } from './props'
import { gives, groundIn } from './rolls'
import { snowOn, standsIn } from './snowed'
import { carried, freesChin, paces, turnsOut } from './soles'
import { overShoulder, slowly, softly, turnsSlowly } from './springs'
import { spread, squash, stride } from './stride'
import { buoy } from './water'

/** Nobody has bitten it, and nobody has drawn the holes: a yellow cylinder. */
const blank = part(m => lathe(m, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] },
  [[-0.49, 0.98], [-0.47, 1], [0.47, 1], [0.49, 0.98]], hex(0xffcf33), 44))

// The free end leads the joint by a sixth of a radian. It folds against the tread and rebounds on the way out.
export function tabLift(turn: number, speed: number): number {
  const phase = wrap(turn + 0.17), after = phase * (Math.sign(speed) || 1)
  const fast = ease(Math.abs(speed) / 7)
  const out = (after - 0.61) / 0.22, back = (after - 1) / 0.2
  const spring = 0.54 * Math.exp(-out * out) - 0.16 * Math.exp(-back * back)
  return ease((Math.abs(phase) - 0.2) / 0.54) * (1 + fast * (spring + 0.12))
}

/** `on`: the ground it stands on, and how much it gives there (rolls.ts). */
export function drawWheel(m: Sink, s: State, hub: Frame, radius: number, on?: { at: V3; up: V3; give: number }) {
  // (What sticks to it is no cheese: that is painted round it, draw/alp/snowed.ts.)
  if (s.ride.kind === 'wheel') radius -= s.ride.snow ?? 0
  drawStuck(m, s, hub, radius)
  if (s.bugs.includes('cubeWheel')) return stamp(m, cube, hub, radius)
  const grey = s.style === 'grey' || (!s.style && (s.map === 'grey' || s.map.startsWith('mouseGame')))
  // (On the alp there is no other, whoever has put the scene together: in three clips he had ridden on red wax with a wedge out of it. user, 2027-01-01)
  const whole = s.ride.kind === 'wheel' && (s.ride.whole || s.map === 'alp')
  const f = scale(hub, radius)
  if (grey) return whole ? stamp(m, blank, hub, radius) : cheese(m, f, true)
  const tab = s.ride.kind === 'wheel' && whole && s.ride.tab ? s.ride : null
  if (on || tab) {
    const ground = on ? groundIn(f, on.at, on.up) : [0, 0, 0, 0] as const
    const wax = new Array<number>(MIEN).fill(0)
    wax[0] = on?.give ?? 0
    if (tab) {
      wax[1] = on ? tabLift(tab.turn, tab.v) : 1
      wax[4] = told(s).hour ?? 0
    }
    bone(m, f, whole ? 'whole' : 'wheel', ...ground, wax)
  } else bone(m, f, whole ? 'whole' : 'wheel')
  bounds(m, f, 1, 1, 0.51)
}

/** What his body does by itself (ride/body.ts), and that he looks at you (ride/regard.ts): after whatever one would look round for, and just so, a third of the time. His eyes first, to what comes next
 * and then to you; then his head, all the way, so that one sees both of them; the shoulders last, and hardly: his body rides on. */
function glances(p: Pose, s: State, r: Wheel, eye: number) {
  const { glee, look = 0, looks, fore } = poise(s), free = (1 - clamp(r.danger * 6)) * (1 - ease(r.crouch * 2)), turns = look * free
  p.roll -= fore * 0.34
  p.hands = [0, 1].map((i) => [p.hands[i]![0] - fore * 0.3, p.hands[i]![1], p.hands[i]![2]]) as unknown as Pose['hands']
  // Off the ground he has turned to you already, all of him (leaps.ts).
  if (!free || r.air) return
  const first = leads(r)
  if (first === 1) toward(p, free, { gaze: [7, 1.4, 5 * Math.sign(r.lean) * clamp(Math.abs(r.lean) * 6)], you: 0, wide: Math.max(p.wide, 0.12) })
  // Back to the road his eyes go first as well.
  if (first === 2 || looks) toward(p, free, { you: 1 })
  if (turns <= 0) return
  toward(p, ease(turns * 2.6), { ears: 0.45 })
  // Just saved, he has to breathe out first (balance.ts).
  toward(p, ease(turns * 1.7) * ease((age(s, 'save') - 52) / 14), glee > 0.12 ? FACES.glad : AT_YOU[restOf(r).nth % AT_YOU.length]!)
  toward(p, ease(turns * 1.7), { turn: eye * 0.52, nod: 0.08, cock: 0.12 * Math.sign(eye), lift: LOW })
  toward(p, ease(turns * 1.7 - 0.7), { yaw: eye * 0.4 })
}
/** What he has to say to you, each after what he was just about (`hums`): nice, isn't it; that was a fine one; watch this; and, are you still there? */
const AT_YOU = [{ ...FACES.calm, shut: 0.14, low: 0.36, smile: 0.5, arch: 0.4 }, FACES.glad, { ...FACES.proud, shut: 0.26, wry: 0.45 }, { ...FACES.calm, shut: 0.14, low: 0.3, smile: 0.36, wry: 0.6, arch: 0.55 }] as const

/** Something rings, honks or quacks near him: his ears go up before the rest of him knows, and his eyes go there. What he does himself he does not hear. */
function hears(p: Pose, s: State, foot: Frame) {
  let [u, at]: [number, V3 | null] = [0, null]
  for (let i = s.moments.length - 1; i >= 0 && s.tick - s.moments[i]!.tick < 44; i--) {
    const e = s.moments[i]!
    // A bell one hears from the other end of the alp.
    if (e.kind in SAID || (len(sub(e.at, foot.o)) > 22 && !e.kind.startsWith('bell-'))) continue
    // One noise after the other: the ears stay up.
    const k = between(s.tick - e.tick, 0, 44, 5)
    if (k > u) [u, at] = [k, e.at]
  }
  if (!at) return
  p.ears = Math.max(p.ears, mix(p.ears, 1, u))
  if (!p.wide) toward(p, 0.8 * u, { gaze: relative(foot, at), arch: 0.5, you: 0 })
}

/** On it again after he has come down from high up: did anybody see that? To one side, to the other; and then he looks at you (ride/fall.ts). */
function asks(p: Pose, s: State) {
  const t = age(s, 'up')
  if (t > 44) return
  toward(p, between(t, 1, 44, 6), { ...FACES.alarm, turn: 1.05 * Math.sin(t * 0.17), nod: 0.2, ears: 0.5, wide: 0.45, gaze: [2, 0.8, -4 * Math.sin(t * 0.17)] })
}

/** How he holds himself on top of the cheese, one thing over the other. What comes back: paws that have to be where they are, and what else his idea wants. */
function action(p: Pose, s: State, r: Wheel, w: World, eye: number, pitch: number, foot: Frame): Idles {
  const t = s.tick / 60, v = Math.abs(r.v), level = !!w.map.level
  // In a lift there is nothing to push against.
  const drive = level && lifted(w, s) ? 0 : s.input.drive
  const near = eye < 0 ? 1 : -1
  // Three quarters of his face, so that one sees what he feels while he watches the road; from there it is another 20 degrees to you, and his eyes (`glances`).
  Object.assign(p, { ...FACES.calm, yaw: eye * 0.27, turn: eye * (0.53 + 0.035 * Math.sin(t * 1.1) + 0.025 * Math.sin(t * 2.7)), gaze: [6, 0.8, 0] })
  const gait = level ? paces(p, s, r, t, drive < 0) : stride(p, s, r, t, drive < 0)
  const soles = [...p.feet] as Pose['feet'], toes = [...p.toes] as Pose['toes']
  p.cock += 0.05 * Math.sin(t * 1.7)
  p.nod += 0.05 * Math.sin(t * 1.3 + 1)
  if (level) eases(p, s, eye)
  else hums(p, t, eye, r.turn, restOf(r), clamp((v - 2) / 2) * (1 - ease((Math.abs(r.lean) - 0.05) / 0.12)) * (1 - clamp((v - 10) / 2)))
  const idles = v < 0.25 && !drive && !r.air ? bored(p, s, r, Math.min(poise(s).still ?? 0, Math.max(0, age(s, 'up') - 190)), poise(s).idea ?? 0, eye) : {}
  if (drive > 0) toward(p, ease((2.6 - r.v) / 2.2), { ...FACES.strain, yaw: eye * 0.24, turn: eye * 0.44, roll: -0.42, fore: 0.2, nod: 0.06, ears: -0.8, lift: 0.32 })
  if (drive < 0) toward(p, -drive * clamp(v), { ...FACES.strain,
    yaw: eye * 0.76, hips: -near * Math.PI, turn: eye * 0.12, roll: -0.42, fore: -0.16, nod: 0.02,
    hands: pair(0.5, 0.02, 0.86), ears: -0.4, lift: 0.4,
    // The road lies behind him, and that is where he looks.
    ...(level && { gaze: [-7, 0.6, 0], brow: -0.55, droop: 0 }),
  })
  // Fast, the wind has him: low, forward, everything on him blown back.
  if (!r.air) toward(p, 0.85 * ease((v - 8.6) / 6), { ...FACES.wind, roll: -0.58, up: 0.62, fore: 0.1, nod: 0.05, ears: -1, curl: 0.12, lift: -0.05, wag: 1, slip: 0.06, hands: pair(-0.52, -0.1, 0.84) })
  // There is the edge, and he comes too fast: everything on him goes back from it (ride/onward.ts).
  if (r.hurries) toward(p, ease(0.35 + r.hurries), { ...FACES.alarm, wide: 1, roll: 0.56, fore: -0.2, up: 0.5, nod: -0.06, ears: -1, hands: pair(0.74, 0.34, 0.86), splay: 1, curl: 0.05, lift: 0.9, gaze: [5, -1.5, 0], you: 0 })
  else if (!r.air && !s.fall && v > 0.8) {
    balances(p, s, r, eye, !level)
    if (level) tips(p, s, eye)
    topples(p, s, r, eye)
    // Half way over his mouth is no longer straight either.
    if (level) toward(p, ease((r.danger - 0.42) * 5), { wry: -0.85 * Math.sign(r.lean) })
  }
  const wire = s.rail && w.rails.find(a => a.id === s.rail?.id)?.kind === 'wire'
  if (wire) {
    toward(p, 1, { ...FACES.works, curl: 0.38, lift: 0.32, gaze: [3, 0, 0] })
    holds(p, 1, eye, { left: 0.24 + 0.3 * Math.sin(t * 5), right: 0.24 - 0.3 * Math.sin(t * 5), far: 1.25, back: 0 })
  }
  const wet = !s.carry?.deep && !(s.carry?.swims) && ((w.map.sea !== null && r.at[1] < w.map.sea) ||
    w.waters.some(a => a.y > r.at[1] && a.inside(r.at[0], r.at[2])))
  if (wet && !ringSeen(s, r)) {
    const paddle = t * 7 + 1.28
    toward(p, 1, { coil: 0.45, roll: -0.43, nod: 0.12, side: 0.12 * Math.sin(paddle),
      feet: pair(0.04, -0.26, 0.91), ears: -0.5, curl: 0.2, lift: -0.43 })
    for (const i of [0, 1] as const) {
      const d = 2 * i - 1
      p.hands[i] = [d * 0.77 * Math.cos(paddle), -0.71 + d * 0.67 * Math.sin(paddle), d * 0.94]
    }
  }
  // Space is down: small, wound up, teeth together, and his eyes on where he wants to go.
  toward(p, ease(r.crouch), { ...FACES.strain, roll: -0.5, up: 0.5, coil: 1, nod: 0.06, slip: 0, shell: -0.06,
    hands: pair(-0.18, -0.02, 0.8), feet: pair(0, 0.075, 0.37), ears: -1, curl: 0.13, lift: -0.21, gaze: [6, 2.4, 0], you: 0 })
  if (r.air) leaps(p, s, r, eye, pitch, level ? soonDown(w, r) : undefined)
  else {
    if (!wet && !r.ring && !idles.steps) {
      // Whatever the shoulders do, keep the weight-bearing foot on its mark.
      for (const i of [0, 1] as const) {
        if (r.danger && (i ? 1 : -1) * r.lean < 0) continue
        p.feet[i] = soles[i]
        p.toes[i] = toes[i]
      }
    }
    if (!s.fall && !level) saved(p, s, r, eye)
    if (!r.danger) {
      if (Math.min(age(s, 'pancake'), age(s, 'imprint'), age(s, 'through')) < 320) asks(p, s)
      else recovers(p, age(s, 'up'), eye, 1 - clamp(v * 2))
    }
    lands(p, s, level)
  }
  if (!r.air) hears(p, s, foot)
  glances(p, s, r, eye)
  if (level && !r.air && !idles.steps && !wet) thinks(p, s, r, eye, pitch, foot)
  if (level && !s.fall) awaits(p, s, r, foot)
  welcomes(p, s, r, eye)
  // Last of all: whatever is on his mind, his steps go through all of him.
  if (gait && !r.air && !r.hurries && !s.fall && !wet && !idles.steps) carried(p, gait, v, (1 - ease(r.danger * 7)) * (1 - ease(r.crouch * 2)) * ease((age(s, 'land') - 10) / 12))
  return idles
}

/** Past 35 degrees beside whoever looks, his head goes only a part of the way that his body goes: from there on his nose comes before his farther eye (an art director, 2026-12-31). And down to an eye that is
 * lower than he is he looks a little, or it sees his chin; and up to one that is higher, or his brim and his brows make a cross face of it. The more he carries on his head the less, for all of that leans with it. */
const ASIDE = 35 * Math.PI / 180, GOES = 0.35, MEETS = 0.45
function keepsHisFace(p: Pose, eye: number, pitch: number, hats: number) {
  const off = wrap(eye - p.yaw - p.turn), over = Math.abs(off) - ASIDE
  if (over > 0) p.turn += Math.sign(off) * over * (1 - GOES) * (1 - ease((Math.abs(off) - 2) / 0.8))
  p.nod += (MEETS * pitch) / (1 + 0.3 * hats)
}

/** How far into the gap he is that has come round to his feet, in radians: 0, it is somewhere else. */
const dipsAt = (turn: number): number => clamp(T.wedge - Math.abs(wrap(turn - Math.PI)), 0, T.wedge)

/** How far it is down from there, in metres, and in how many seconds he will have come down, in the air. */
const overGround = (w: World, r: Wheel): number => r.at[1] - (w.solid.under(r.at[0], r.at[1] + 0.5, r.at[2])?.y ?? -Infinity)
/** How hard it pulls him down meanwhile, in metres a second and second: something between his own jump, which is quicker down than up, and a plain fall. */
const PULL = 26
function soonDown(w: World, r: Wheel): number {
  // (Under the hut the land has a hole, and no height.)
  const over = overGround(w, r), high = over > 0 ? over : 0
  return (r.vy + Math.sqrt(r.vy * r.vy + 2 * PULL * Math.min(high, 200))) / PULL
}

/** On the alp the cheese leans over as something of eight kilos does: on the ridge of the roof it had swung from one side to the other and back in two tenths of a second (an art director, 2027-01-02: "over three tenths at least"). So quick (`softly`), and so much quicker when it is about to go over, for then one has to see it. The rules know nothing of it. */
const LEANS = { quick: 10, danger: 60 } as const
/** In the air he is over his cheese and upright, however it leans: carried along with its lean he swung metres out of the picture. Before he is down again he is back in its lean, and
 * where nobody can know that he is about to land, a moment after. */
function above(m: Sink, s: State, w: World, r: Wheel, road: Frame, hub: Frame, seat: Frame, tilt: number): Frame {
  const high = r.vy < 0 ? overGround(w, r) : 9
  const k = slowly(m, s, 'over', r.air ? ease((r.air - 1) / 8) * ease(high / 0.8) : 0, 0.24)
  if (!k) return seat
  const f = local(road, WORLD.o, 0, tilt * (1 - k))
  return { ...f, o: mix3(seat.o, add(hub.o, road.y, Math.hypot(...sub(seat.o, hub.o))), k) }
}

export function wheel(m: Sink, s: State, r: Wheel, w: World, shot: Shot, frames?: HeroFrames) {
  // With snow on it he stands on that and it rolls on that, as thick as it is there (and pressed in by a fiftieth under his weight).
  const tilt = w.map.level ? softly(m, s, 'lean', leanOf(r), LEANS.quick + LEANS.danger * r.danger) : leanOf(r)
  const all = r.radius, coat = snowOn(s), on = coat && standsIn(coat, r, all - (r.snow ?? 0), tilt)
  if (on) r = { ...r, radius: on.soles }
  if (w.map.level) {
    const aside = slowly(m, s, 'ledge', s.rail || r.wet ? 0 : inward(w, r), 0.03)
    if (aside) r = { ...r, at: [r.at[0] + Math.sin(r.yaw) * aside, r.at[1], r.at[2] + Math.cos(r.yaw) * aside] }
  }
  // So fast his feet have to go as it rolls under them, and not as fast as he is carried.
  if (w.map.level && s.rail) r = { ...r, v: rollsAt(w, s, r) }
  const road = ground(r.at, r.yaw, r.up)
  // Into the gap it sinks a little, and over what sticks in there it climbs.
  // On the alp there is none, and it is heavy: it gives where it stands (rolls.ts). On a wire, in the water and under a coat of snow it does not.
  const level = !!w.map.level, give = level && !s.rail && !r.wet && !r.snow && !r.air ? gives(s, r) : 0
  const rim = on ? on.ground * 0.98 : r.radius * (Math.cos(tilt) * roundAt(s, r) + Math.abs(Math.sin(tilt)) * 0.45 - give)
  const has = (bug: string) => s.bugs.includes(bug)
  const turn = has('cubeWheel') ? tumbled(r) : r.turn
  const hub = local(road, [0, has('cubeWheel') ? cubeHigh(r, turn) : rim, 0], 0, tilt)
  // Hard on the ground it gives, a quarter of its height, and swings back past round; and a little under whoever jumps on. On the alp it is a cheese of eight kilos: six parts of a hundred, and never more than nine.
  const dent = poise(s).dent + boarded(s, level), flat = 1 - (level ? 0.08 : 0.25) * dent, fat = 1 + 0.12 * dent
  if (dent) Object.assign(hub, { o: local(road, [0, (has('cubeWheel') ? cubeHigh(r, turn) : rim) * flat, 0], 0, tilt).o, x: mul(hub.x, fat), y: mul(hub.y, flat), z: mul(hub.z, fat) })
  const from = m.n
  // Kicked round under him it whirls about its own height, quickest in the middle.
  drawWheel(m, s, within(r.twirl != null || r.itch ? within(hub, turned([0, 0, 0], r.twirl != null ? 2 * Math.PI * ease(r.twirl) : r.itch ?? 0)) : hub, spin(turn)), all, give ? { at: r.at, up: road.y, give } : undefined)
  // Under a giant it has no air left in it.
  if (has('mouseGiant')) giant(m, from, r.at, spread, squash)
  const top = r.whole || s.gifts?.in ? 0 : dipsAt(turn)
  const up = has('cubeWheel') ? cubeHigh(r, turn) * (r.air ? 0.8 : 1) : r.radius * Math.cos(top * 0.68)
  const seat = local(dent ? { ...hub, x: mul(hub.x, 1 / fat), y: mul(hub.y, 1 / flat), z: mul(hub.z, 1 / fat) } : hub, [0, up * flat, 0])
  if (has('mouseGiant')) {
    const [x, y, z] = sub(seat.o, r.at)
    seat.o = add(r.at, [x * spread, y * squash, z * spread])
  }
  const foot = has('mouseWalks') ? afoot(s, r, w) : above(m, s, w, r, road, hub, seat, tilt)
  if (ringSeen(s, r)) buoy(m, road, r, s.tick)
  // His own upright: whoever looks at him looks from the same side, however far he leans.
  const upright = { ...road, o: foot.o }
  const eye = level ? overShoulder(m, s, bearing(upright, shot)) : bearing(upright, shot)
  // Stiff as it is, it stands on two wires: they bend whichever way he throws himself, and in the air it looks up.
  if (s.gear?.flamingo) return bird(m, r.body ? local(foot, [0, 0, 0], 0, r.body.over * 0.36, -r.body.fore * 0.3) : foot, {
    turn: eye * 0.33, nod: 0.07 * Math.sin(s.tick / 6) + 0.05 * Math.min(8, r.air), wobble: r.lean * -0.46 + 0.05 * Math.sin(s.tick / 3.1) * Math.min(1, Math.abs(r.v) / 8),
  })
  const p = standing()
  // How far up from his face whoever looks at him is; in a jump the eye stays down on the ground.
  const [x, y, z] = relative(upright, shot.at), pitch = clamp(Math.atan2(y - 1.1, Math.hypot(x, z)), -0.6, 0.5)
  const { planted, cap, star, steps } = action(p, s, r, w, eye, pitch, foot)
  if (!r.air && !steps) keepsHisFace(p, eye, pitch, s.hats.length)
  const shakes = shaking(s)
  if (shakes !== null && !r.air && !s.act) shakesEars(p, shakes, eye)
  if (has('mouseMissing')) return sign(m, s, foot)
  posed(p, s)
  // (Nearly over he throws himself round: that has a reason.)
  turnsSlowly(m, s, p, level && !r.air && !r.danger)
  levels(p, upright, foot)
  const mine = size * grown(s)
  const his = scale(foot, mine)
  if (level && !r.air && !steps) {
    turnsOut(p)
    freesChin(m, s, p, his, shot.at)
  }
  if (planted) p.hands = [0, 1].map((i) => mix3(p.hands[i]!, relative(bodyOf(his, p), atIn(his, planted.paws[i]!)), planted.u)) as Pose['hands']
  // First where they should be, then on their way there: neither lies before his face.
  const acts = !!s.act && !over(s.act, s.tick), free = !acts && !planted
  if (free && level) shows(m, s, p, his, shot.at)
  if (free) clears(p, his, shot.at)
  const goal = p.hands
  trails(m, s, his, p, acts ? 0 : 1 - (planted?.u ?? 0))
  if (free) clears(p, his, shot.at, goal)
  seen(m, his, p)
  if (s.lead) {
    // Round by the shorter way.
    for (const k of ['yaw', 'hips'] as const) p[k] = s.lead.pose[k] + wrap(p[k] - s.lead.pose[k])
    toward(p, s.lead.much, s.lead.pose)
  }
  const begins = m.n
  const lid = mouse(m, s, foot, p, r.danger ? -Math.sign(r.lean || 1) : Math.sign(eye) || -1, shot, frames, undefined, acts ? undefined : cap ?? slipped(s, r, eye), level && !planted ? (foot) => {
    if (!acts) {
      calmly(m, s, p)
      clears(p, foot, shot.at)
    }
    onRind(p, foot, r.air || r.ring ? null : { at: hub, radius: r.radius })
    if (!acts) apart(p, foot, shot.at)
  } : undefined)
  glint(m, lid, cocked(s), shot.at, undefined, s.map === 'alp')
  if (star && !acts) glint(m, { ...his, o: add(atIn(his, star.at), his.y, -0.1) }, star.since, shot.at, 0, s.map === 'alp')
  if (!has('mouseGiant')) return lid
  giant(m, begins, foot.o, GIANT)
  const larger = (f: Frame): Frame => ({ ...scale(f, GIANT), o: add(foot.o, sub(f.o, foot.o), GIANT) })
  if (frames) eachFrame(frames, larger)
  return larger(lid)
}

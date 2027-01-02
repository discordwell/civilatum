import { add, along, atIn, bend, cross, facing, len, mix3, sub, tube, turned, unit, WORLD } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import { clamp, ease, mix, TAU } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { between, pair, standing, toward, type Pose } from '../../roll/pose'
import { gold, red, tri, white } from '../../roll/props/kit'
import { T } from '../../roll/tuning'
import { cheeseOf, skidOf } from '../ride/skid'
import { capOn, falls } from '../ride/splat'
import type { Fall, Frame, Shot, Sink, State, V3 } from '../types'
import { clears } from './arms'
import type { Driver } from './car'
import { chance, FACES, turnsInto } from './faces'
import { bearing, relative, scale, size, squash, tumbling } from './frame'
import type { HeroFrames } from './props'
import { sideOf, under } from './hang'
import { mouse } from './mouse'
import { cap, dives, grown, lies } from './splat'
import { drawWheel } from './wheel'

function stars(m: Sink, lid: Frame, shot: Shot, t: number, amount: number) {
  if (amount <= 0) return
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3 + t * 8
    const o = add(lid.o, [0.69 * Math.cos(a), 0.24 + 0.11 * Math.cos(a * 2), 0.69 * Math.sin(a)])
    const plane = facing(o, sub(shot.at, o))
    const point = (j: number): V3 => {
      const r = (j % 2 ? 0.082 : 0.179) * amount
      const b = j * TAU / 10 - a
      return atIn(plane, [Math.sin(b) * r, Math.cos(b) * r, 0])
    }
    for (let j = 0; j < 10; j++) tri(m, o, point(j), point(j + 1), plane.z, j % 2 ? gold : white, 3)
  }
}

// Slide each paw onto the tread in the turning cheese's own frame. Stop at the
// cut edge if the bite is in the way, and let go if he is out of reach.
function grip(p: Pose, foot: Frame, cheese: Frame, radius: number, amount: number, whole = false) {
  const body = bodyOf(scale(foot, size), p)
  for (const i of [0, 1] as const) {
    const hand = atIn(body, p.hands[i])
    const [x, y, z] = relative(cheese, hand)
    const a = Math.atan2(x, -y)
    const edge = whole ? a : (Math.sign(a) || 1) * Math.max(T.wedge, Math.abs(a))
    const gripZ = clamp(z, -0.48 * radius, 0.48 * radius)
    const rim = atIn(cheese, [Math.sin(edge) * radius, -Math.cos(edge) * radius, gripZ])
    const near = ease((0.82 - len(sub(hand, rim))) / 0.41)
    p.hands[i] = mix3(p.hands[i], relative(body, rim), amount * near)
  }
}

/** Over towards where the ground looks, by so much. */
function leant(f: Frame, n: V3, much: number): Frame {
  if (much <= 0) return f
  const y = unit(mix3(f.y, n, much)), z = unit(cross(f.x, y))
  return { o: f.o, x: cross(y, z), y, z }
}

/** What he has to say about it, when he can see again: that was nothing; nobody has seen it, has he; ow; and that was a good one. */
const WELL = [FACES.proud, FACES.sheepish, FACES.phew, FACES.glad] as const
/** On the alp each kind of fall ends in its own way, and one knows it by his outline alone. Who has run into something sits up straight and salutes, as ever: that one stays as it is (an art director: the best joke of all 66, 2027-01-01). `near`: one of his paws, now this, now that; `k`: ticks since his helmet landed. */
const AFTER: Partial<Record<Fall['kind'], (near: 0 | 1, k: number) => Partial<Pose>>> = {
  // Tipped over: he meant to sit down. Leant back on one paw, one leg over the other, and its toes go up and down.
  tip: (near, k) => {
    const d = near ? 1 : -1, back: V3 = [-0.42, -0.2, -d * 0.88], knee: V3 = [0.52, -0.24, d * 0.36], under: V3 = [0.92, 0.12, -d * 0.12], over: V3 = [0.84, 0.46, d * 0.02]
    return { ...turnsInto(FACES.whistles, FACES.proud, ease((k - 32) / 7)), hands: near ? [back, knee] : [knee, back], feet: near ? [under, over] : [over, under], toes: near ? [1.2, 1 + 0.3 * Math.sin(k * 0.5)] : [1 + 0.3 * Math.sin(k * 0.5), 1.2], roll: 0.44, nod: -0.16, cock: d * 0.2, arms: 1.05, splay: 0, turn: d * 0.5 * (1 - ease((k - 30) / 6)), you: ease((k - 28) / 4) }
  },
  // Come down much too hard: and he stands it. Well, sits.
  squash: (_, k) => ({ ...FACES.joy, shut: 0.3, mouth: 0.8, hands: pair(-0.22, 0.92 + 0.05 * Math.sin(k * 0.9), 1.24), feet: pair(0.72, 0.24, 0.66), toes: [1.2, 1.2], spreads: [1, 1], roll: 0.1, nod: 0.16, arms: 1.2, splay: 1, shell: 0.06 * Math.abs(Math.sin(k * 0.45)) }),
  // From far up: he has had enough, and lies there like a star.
  drop: (near, k) => ({ ...FACES.phew, shut: 0.35, hands: pair(-0.05, 0.3 + 0.04 * Math.sin(k * 0.3), 1.3), feet: pair(0.72, 0.1, 0.62), toes: [1.1, 1.1], spreads: [1, 1], roll: 0.95, up: 0.44, nod: -0.62, cock: near ? 0.14 : -0.14, arms: 1.25, splay: 1 }),
  // Out of the water: both paws on his belly, and out it comes.
  splash: (_, k) => ({ ...turnsInto(FACES.huffs, FACES.blows, ease((k - 24) / 4)), cheeks: 1.7 * (1 - ease((k - 24) / 10)), hands: pair(0.5, -0.16, 0.24), roll: 0.28, nod: 0.3, arms: 1, splay: 0.2 }),
}
/** He sits there, his face to you, and has nothing on his head. Here it comes: dark. He feels for it with both hands, pushes it up, and there you are. For 0.6 s, and then he has a wheel to
 * fetch. Its beats are ticks since the helmet landed (`capOn`). */
function finds(p: Pose, s: State, f: Fall) {
  const k = s.tick - capOn(f), n = Math.floor(chance(f.tick) * WELL.length), near = chance(f.tick + 0.5) < 0.5 ? 1 : 0
  if (f.wet) return bobs(p, k, s.map === 'alp' ? (near ? 1 : -1) : 0)
  if (k < -10) return
  // He hears it before it is there.
  toward(p, between(k, -10, 1, 4), { ...FACES.alarm, nod: 0.42, turn: 0, cock: 0, dizzy: 0, ears: 0.8, gaze: [1, 7, 0] })
  if (k < 0) return
  const knock = Math.exp(-k / 3.4) * Math.cos(k * 0.62), pushes = ease((k - 12) / 6), rim = mix3([0.85, 0.57, 0.6], [0.62, 0.74, 0.76], pushes)
  // The brim lies on his nose.
  toward(p, 1, { ...FACES.unsure, turn: 0.16 * Math.sin(k * 0.5) * (1 - pushes), cock: 0.1 * Math.sin(k * 0.37), dizzy: 0, nod: 0.04, slip: mix(-0.5, 0.2, pushes), shell: mix(-0.03, 0.02, pushes), ears: mix(-0.6, 0.3, pushes), you: 1 })
  p.up -= 0.13 * knock
  p.coil += 0.3 * Math.max(0, knock)
  p.nod -= 0.2 * knock
  // Round his cheeks it is a long way there (`outside` in arms.ts).
  toward(p, ease((k - 4) / 6), { hands: pair(...rim), arms: 1.25, splay: 0.4 })
  // There you are.
  const sees = ease((k - 14) / 5), said = ease((k - 24) / 6)
  toward(p, sees, { ...turnsInto(FACES.alarm, WELL[n]!, said), arch: 0.5, shut: 0.12 * said, mouth: mix(0.1, WELL[n]!.mouth, said), cock: 0.16 * (near ? 1 : -1) * said, nod: 0.06 + 0.05 * Math.sin(k * 0.3), ears: mix(0.9, 0.4, said) })
  const own = s.map === 'alp' ? AFTER[f.kind] : undefined
  if (own) toward(p, ease((k - 13) / 7), own(near, k))
  // One hand stays up there; the other has had enough.
  else if (said) p.hands[near] = mix3(p.hands[near], [0.3, -0.3, near ? 0.66 : -0.66], said)
  // His eyes are at his wheel before he is.
  toward(p, ease((s.tick - f.up + 9) / 4), { you: 0, gaze: [5, 0.2, 0] })
}

/** In the water only the helmet looks out. Then two eyes, from under the brim, with his cheeks full: has anybody seen that? And under him comes his wheel. `d`, on the alp: with that paw he waves, it is nothing. */
function bobs(p: Pose, k: number, d: number) {
  if (k < 0) return
  const up = ease((k - 3) / 8), spits = ease((k - 16) / 5)
  toward(p, 1, { ...turnsInto({ ...FACES.alarm, mouth: 0, pucker: 0.8, cheeks: 1.4 }, FACES.sheepish, spits), dizzy: 0, turn: 0, cock: 0.08 * Math.sin(k * 0.3), nod: 0.1, slip: mix(-0.42, 0.1, up), shell: 0, ears: -0.2, droop: 0.5 * (1 - spits), you: 1, hands: pair(0.3, -0.05, 0.95) })
  const wave: V3 = [0.1, 1.05, d * (1.3 + 0.16 * Math.sin(k * 0.75))]
  if (d) p.hands[d > 0 ? 1 : 0] = mix3(p.hands[d > 0 ? 1 : 0], wave, ease((k - 12) / 7))
}
/** So far he comes up out of the water for that. */
const bobsUp = (s: State, f: Fall): number => (f.wet ? 0.36 * ease((s.tick - capOn(f) - 3) / 8) * (1 - ease((s.tick - f.up) / 8)) : 0)

/** The two centres and their angular motion belong to ride. His head, shoulders and
 * feet do the acting in between. Keep the last part relative to up/on even on a long drop. */
export function fall(m: Sink, s: State, f: Fall, shot: Shot, frames?: HeroFrames, driver?: Driver) {
  const thing = tumbling({ ...f.thing, ...cheeseOf(s, f) })
  const him = tumbling(f.him)
  // For the rules he was already over to the side when he let go; one has seen him over his cheese, and from there he is thrown, in a quarter of a second.
  const skid = f.kind === 'tip' && skidOf(s)
  if (skid) him.o = add(him.o, [skid.out[0], 0, skid.out[1]], ease((s.tick - f.tick) / 15) - 1)
  // He has hung there by one paw, and for a moment he goes on hanging so (hero/hang.ts).
  const hung = f.slipped && s.map === 'alp' ? sideOf(him.z, f.slipped.out) : 0
  if (hung) Object.assign(him, under(him, hung, f.slipped!.out, 1 - ease((s.tick - f.tick - 8) / 16)))
  const wheel = s.ride.kind === 'wheel'
  if (s.ride.kind === 'wheel') drawWheel(m, s, thing, s.ride.radius)
  // Each tick stays in the far future until the engine knows when it happens.
  const since = (tick: number) => s.tick - tick, tumbles = since(f.tick) - (f.face ?? 0)
  const u = clamp(since(f.up) / Math.max(1, f.on - f.up))
  const t = s.tick / 60
  const down = ease((since(f.still) + 5) / 7)
  const sit = ease((since(f.still) - (f.again ? 2 : 3)) / 6)
  const onFeet = ease((since(f.up) + 4) / 9)
  const heave = ease((since(f.heave) + 5) / 10)
  const hop = ease((since(f.on) + 18) / 9)
  const yaw = s.ride.yaw
  const road = turned(him.o, yaw)
  const eye = bearing(road, shot)
  // He sits with his front to his wheel, for the rules; what one sees of him turns to you.
  const you = wheel ? bearing(turned(him.o, Math.atan2(-him.x[2], him.x[0])), shot) : eye
  const p = standing()
  const kick = Math.sin(t * 28)
  // Arms and legs continue the somersault, helmet half a beat late.
  Object.assign(p, {
    yaw: -0.21, turn: -0.14, slip: -0.66, shell: -0.04, shut: 1, ears: -0.8, mouth: 0.48,
    hands: [[0.25 + kick * 0.42, 1.1, -1.11], [0.25 - kick * 0.42, 1.1, 1.11]],
    feet: [[0.11 + kick * 0.55, -0.45, -0.49], [0.11 - kick * 0.55, -0.45, 0.49]],
    lift: 1.44, curl: 0.15, wag: 1,
  })
  // But first he looks at whoever looks at him: eyes wide, clear of the brim. That is the third of a second everybody waits for.
  toward(p, 1 - ease((tumbles - 20) / 8), {
    yaw: eye * 0.48, turn: eye * 0.52, nod: 0.1, shut: 0, wide: 1, mouth: 0.37, slip: 0.06, shell: 0.1, ears: 1, cheeks: 0,
  })
  p.spreads = [0, 0]
  // The flop is in the pose, so the tail can still curl up.
  toward(p, down, {
    roll: -1.48, fore: -0.34, up: 0.38, nod: 0.49, yaw: 0, coil: 0.21, turn: 0.1,
    hands: pair(0.22, 0.36, 0.95), feet: pair(-1.05, 0.11, 0.47), toes: [-0.45, -0.45],
    curl: 0.62, lift: 0.73, wag: 0.18, shell: 0, slip: -0.43,
  })
  toward(p, sit, {
    yaw: you, hips: you, turn: 0.25 * Math.sin(t * 9), cock: Math.cos(t * 9) * 0.34,
    roll: 0.13, up: 0.51, fore: 0, coil: 0.17, nod: 0.1, shut: 0, dizzy: 1, mouth: 0.32, cheeks: 0, wide: 0,
    ears: -0.57, slip: 0.08, shell: 0.1, hands: pair(0.11, -0.31, 0.67),
    feet: pair(0.72, 0.22, 0.41), toes: [1.22, 1.22], curl: 0.93, lift: 0.42,
  })
  if (wheel) {
    finds(p, s, f)
    // His wheel lies between you and him: he looks over it.
    const [x, , z] = relative(him, thing.o), l = Math.hypot(x, z) || 1, hides = sit * clamp((x * Math.cos(you) - z * Math.sin(you)) / l * 3 - 1.4) * clamp(3.2 - l)
    toward(p, hides, { up: p.up + 0.5, feet: pair(0.06, 0.08, 0.3), toes: [0, 0], roll: -0.12 })
  }
  toward(p, onFeet, { spreads: [0, 0] })
  // All fours in diagonal pairs.
  const high = Math.cos(t * 28)
  toward(p, onFeet, {
    roll: -1.11, yaw: 0, hips: 0, turn: -0.17, cock: 0, fore: -0.29, up: 0.53 + 0.06 * Math.abs(kick),
    nod: 0.93, coil: 0, shut: 0.3, dizzy: 0, mouth: 0, slip: 0, ears: -0.9, shell: 0,
    hands: [[0.78, 0.47 - kick * 0.43, -0.38], [0.78, 0.47 + kick * 0.43, 0.38]],
    feet: [[-0.63 + kick * 0.47, 0.12 + Math.max(0, high) * 0.32, -0.32],
      [-0.63 - kick * 0.47, 0.12 + Math.max(0, -high) * 0.32, 0.32]],
    toes: [kick * 0.64, -kick * 0.64], curl: 0.25, lift: 0.32, wag: 0.87,
  })
  // The first tug comes to nothing (ride/heave.ts).
  const hoist = ease((since(f.heave) - 8) / 14)
  if (wheel) toward(p, heave, {
    roll: -0.56 + hoist * 0.86, nod: 0.46 - hoist * 0.28, fore: 0, up: 0.56 + hoist * 0.14,
    hands: pair(0.67 + hoist * 0.56, -0.1 + hoist * 1.27, 0.54), arms: 1.24, ears: -0.37,
    feet: pair(-0.15, 0.08, 0.37), toes: [0, 0], shut: 0.91, cheeks: 1, lift: -0.06, curl: 0.68,
  })
  toward(p, hop, {
    yaw: eye * 0.21, roll: 0.08, nod: 0.12, turn: eye * 0.19, up: 0.67, fore: 0, shut: 0,
    hands: pair(0.01, 0.84, 1.05), feet: pair(0.35, 0.4, 0.51), ears: 0.85, cheeks: 0, lift: -0.63, shell: 0.14,
  })
  toward(p, ease((since(f.on) + 7) / 7), standing())

  // A long way down, on his back.
  if (wheel && f.still > s.tick) dives(p, s, f, ease((him.x[1] - 0.45) / 0.4) || (f.slipped ? 1 : 0), hung)
  const landed = wheel ? lies(p, s, f, shot) : null

  // As he springs up he unfolds again. At touchdown his centre is a standing
  // mouse's half-height above the rim, just as it was at the start.
  // Lying and sitting it is lower than on his feet.
  let foot = landed?.foot ?? local(him, [0, -mix(0.64, 0.39, down * (1 - onFeet)) * (wheel ? mix(grown(s), 1, onFeet) : 1), 0])
  if (wheel && f.wet) foot = { ...foot, o: add(foot.o, WORLD.y, bobsUp(s, f)) }
  // He sits on the ground as it lies there, and not with one foot in it.
  if (wheel && !landed && f.hit) foot = leant(foot, f.hit.n, 0.8 * sit * (1 - onFeet))
  if (s.ride.kind === 'wheel' && heave > 0 && hop < 1) {
    grip(p, foot, thing, s.ride.radius, heave * (1 - hop), s.ride.whole)
  }
  // The car comes bounding after him (ride/thrown.ts); with the last bound he is up in his seat.
  if (driver) {
    const catchUp = ease((u - 0.7) / 0.29)
    const o = add(mix3(foot.o, driver.foot.o, catchUp), WORLD.y, 2.31 * Math.sin(Math.PI * catchUp))
    if (catchUp > 0) foot = { ...driver.foot, o }
    toward(p, ease((u - 0.05) / 0.2), {
      roll: 0.4, up: 0.57, nod: 0.13, yaw: eye * 0.44, turn: eye * 0.56, ears: 1, wide: 1, shut: 0,
      hands: pair(0.37, 1.07, 1.09), feet: pair(0.51, -0.3, 0.49), lift: -0.31,
    })
    toward(p, ease((u - 0.86) / 0.13), driver.p)
    // His seat belt holds him for six metres. Then it does not.
    const from = atIn(driver.foot, [-0.47, 0.28, 0])
    const to = atIn(foot, [0, 0.26, 0])
    if (len(sub(to, from)) < 6 && since(f.still) < 0) {
      const mid = add(mix3(from, to, 0.5), WORLD.y, 0.68)
      tube(m, along(bend(from, mid, to, 7, 1), () => 0.052, road.x, 0.42), { c: red, segs: 5, caps: false })
    }
  }
  const from = m.n
  // Through the roof, and nothing is left of him but the hole; his hats lie round it.
  if (landed?.gone) return local(landed.foot, [0, 1, 0])
  // The third of a second in which he looks at whoever looks at him.
  if (wheel && (tumbles < 26 || (s.tick > capOn(f) + 24 && !onFeet))) clears(p, scale(foot, size * grown(s)), shot.at)
  const lid = mouse(m, s, foot, p, Math.sign(eye) || -1, shot, frames, undefined, wheel ? cap(s, f) : undefined)
  if (landed?.press) squash(m, from, foot, landed.press)
  // His helmet is still up there, and lands on them.
  if (!wheel || f.wet || !falls(f)) stars(m, lid, shot, t, sit * (1 - onFeet))
  return lid
}

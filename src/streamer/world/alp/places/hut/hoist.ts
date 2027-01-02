import { add, clamp, dice, mix3, sub, turned, unit, type Frame, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { mouths } from '../../../isle/mouth'
import { say } from '../../../ride/moments'
import { lineOf, onLine } from '../../../ride/rails'
import { DT, wrap } from '../../../ride/tuning'
import type { Many, Prop, Rail, Site, State } from '../../../types'
import { ALP } from '../../stuff'
import { BALCONY, BOARDS, DECK, GATE, HOIST, roofAt, ROOF, RUN } from './plan'
import { between, each, flatOn, FRESH, GREY, hewn, HONEY, once, place, pole, ROCK, SILVER, skin, stone, twelve, WARM } from './timber'

// Whoever mends a roof wants his shingles up there. A tray on four ropes, a wheel at the end of a bent trunk, and at the other end of the rope a net full of stones: he rolls onto it, it weighs him, and up he goes. From there the boards of the roofers lead to the ridge.

const ID = 'hut.hoist', { x, z, low, high } = HOIST
const rail: Rail = { id: ID, kind: 'lift', reach: 1.7, speed: 0.5, push: 10.5, floor: 'wood',
  points: [[x, low + 0.06, z + 2.6], [x, low + 0.06, z + 1.2], [x, low + 0.1, z], [x, low + 2, z], [x, low + 12, z], [x, high - 12, z], [x, high - 2, z], [x, high + 0.1, z], [x, high + 0.1, z - 1.6], [x, high + 0.08, z - 5]] }
/** From the balcony, through its gate: for whoever stands up there it waits there. */
const HALF = 'hut.hoist.half', half = BALCONY.y + 0.05
const railHalf: Rail = { ...rail, id: HALF, points: [[44.4, half + 0.08, 61], [45.2, half + 0.08, 62.8], [x, half + 0.12, z], [x, half + 2, z], [x, high - 6, z], [x, high - 1.4, z], [x, high + 0.1, z], [x, high + 0.1, z - 1.6], [x, high + 0.08, z - 5]] }
/** Where the wheel of the rope hangs, and the net on its other side. */
const WHEEL: V3 = [x + 1.9, 84.6, z], NET = { x: x + 3.65 } as const
const ROPE: RGB = [0.56, 0.47, 0.33]
interface Me { y: number; v: number; on: boolean; roof: number; /** How far it swings, in radians. */ sway: number }

export function* hoist(site: Site): Generator<void, void, void> {
  site.rail(rail)
  site.rail(railHalf)
  site.actor<Me>({
    id: ID, at: [x, 46, z], wakes: 190, seen: 320,
    begin: () => ({ y: low, v: 0, on: false, roof: -999, sway: 0 }),
    step(me, s) {
      const on = s.rail?.id === ID || s.rail?.id === HALF, l = lineOf(s.rail?.id === HALF ? railHalf : rail)
      if (on) {
        const y = onLine(l, s.rail!.along).at[1] - 0.06, was = me.y
        if (!me.on) say(s, 'creak', 3, s.ride.at, 0.8)
        // It has to be down here for him: whoever comes before it is gets it out of the air, softly.
        me.y += clamp(y - me.y, -1.2, 1.2)
        me.v = (me.y - was) / DT
        // It sets out slowly, and slowly it arrives.
        const u = s.rail!.along / l.long
        s.rail!.v = Math.min(s.rail!.v, 2.2 + 42 * Math.min(u + 0.01, Math.max(0.05, 0.96 - u)))
        if (s.tick % 40 === 0) say(s, 'creak', 1, [x, me.y + 8, z], 0.3)
        if (u > 0.9) me.roof = s.tick
      } else {
        // Nobody on it: it goes by itself to where he could get on.
        const [px, py, pz] = s.ride.at, up = Math.hypot(px - x, pz - z) < 5 && py > high - 2, to = up ? me.y : py > BALCONY.y - 1 && py < BALCONY.y + 9 && pz > 46 && px > -52 ? half : low
        const was = me.y
        me.v += (clamp((to - me.y) * 1.6, -9, 9) - me.v) * 3 * DT
        me.y += me.v * DT
        if (Math.abs(me.y - to) < 0.05 && Math.abs(me.v) < 0.6) { if (Math.abs(was - to) > 1e-6 && !up) say(s, 'plonk', 1, [x, to, z], 0.5); me.y = to; me.v = 0 }
      }
      me.on = on
      down(me, s)
      // It swings a little, and more when it goes.
      me.sway = 0.012 * Math.sin(s.tick * 0.045) + 0.0016 * me.v * Math.sin(s.tick * 0.09)
      if (s.ride.at[1] > 68 && s.ride.at[0] > DECK.east + 0.6 && !s.fall && Math.hypot(...sub(s.ride.at, near(s.ride.at))) < 2.6) me.roof = s.tick
    },
    draw() {},
    copies: ({ y, sway }) => {
      const hook: V3 = [x, y - 0.2 + 8.4, z], [c, d] = [Math.cos(sway), Math.sin(sway)], net = low + 3.2 + (high - y) * 0.96, turn = -y / R, [e, f] = [Math.cos(turn), Math.sin(turn)]
      const one = (prop: Prop, at: number[], n = 1): Many => ({ prop, n, at: Float32Array.from(at) })
      return [one(TRAY, twelve(hook, [c, d, 0], [-d, c, 0], [0, 0, 1])), one(DISC, twelve(WHEEL, [e, f, 0], [-f, e, 0], [0, 0, 1])), one(NETFUL, twelve([NET.x, net, z], [1, 0, 0], [0, 1, 0], [0, 0, 1])),
        // The rope on both sides of the wheel is as long as it has to be.
        one(LENGTH, [...twelve([WHEEL[0] - R, WHEEL[1], z], [1, 0, 0], [0, 1, 0], [0, 0, 1], WHEEL[1] - hook[1]), ...twelve([WHEEL[0] + R, WHEEL[1], z], [1, 0, 0], [0, 1, 0], [0, 0, 1], WHEEL[1] - net - 3)], 2)]
    },
  })
  // From the barrel, from the yard and from the path along the hut he gets onto it.
  mouths(site, 'hut.hoist.mouth', [{ at: [x, low, z + 2.6], yaw: Math.PI / 2, seen: [x, low, z], deep: 20, run: 5, most: 5 }], (s) => Math.abs(((s.cast[ID] as Me | undefined)?.y ?? low) - low) < 3)
  mouths(site, 'hut.gate.mouth', [{ at: GATE[0], yaw: Math.atan2(GATE[0][2] - GATE[1][2], GATE[1][0] - GATE[0][0]), seen: [42.5, half, 52.5], deep: 13, run: 3, most: 4.6 }], (s) => s.input.lean <= 0.1)
  yield
  boom(site)
  yield
  boards(site)
}
/** Whoever has come up over the boards and does not turn to the left wants to go down again: on the few boards up there he is brought round into it. A mouth (isle/mouth.ts) had needed more room: of ten who held only W seven had rolled past. */
function down(me: Me, s: State): void {
  const r = s.ride, [x, y, z] = r.at
  if (r.kind !== 'wheel' || s.tick - me.roof > 200 || s.rail || s.fall || r.air || s.input.drive <= 0 || s.input.lean < -0.1 || Math.abs(y - DECK.y) > 0.5 || x < DECK.west || x > DECK.east || z > DECK.south + 1.5 || z < DECK.north) return
  const to = z > RUN[0]![2] + 1.8 ? [0.8, RUN[0]![2] - 0.4] as const : [RUN[1]![0], RUN[1]![2]] as const, turn = wrap(Math.atan2(z - to[1], to[0] - x) - r.yaw)
  r.yaw += clamp(turn, -0.055, 0.055)
  r.lean += (clamp(-turn * 0.4, -0.2, 0.2) - r.lean) * 0.08
  if (r.v > 4.4) r.v -= 0.16
}
/** The point of the boards that is nearest to him. */
function near(p: V3): V3 {
  let best = BOARDS[0]!, far = Infinity
  for (let i = 1; i < BOARDS.length; i++) {
    const [a, b] = [BOARDS[i - 1]!, BOARDS[i]!], d = sub(b, a), u = clamp(((p[0] - a[0]) * d[0] + (p[2] - a[2]) * d[2]) / (d[0] ** 2 + d[2] ** 2)), q = add(a, d, u), e = Math.hypot(p[0] - q[0], p[2] - q[2])
    if (e < far) [best, far] = [q, e]
  }
  return best
}
/** A rope from a to b, twisted; `sag` metres it hangs through. */
export function rope(s: Sink, a: V3, b: V3, r = 0.13, sag = 0, c: RGB = ROPE, steps = sag ? 8 : 2, sides = 5): void {
  const d = unit(sub(b, a)), side = unit(Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [-d[2], 0, d[0]]), up: V3 = [side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]]
  const rows = Array.from({ length: steps + 1 }, (_, i) => { const u = i / steps, p = mix3(a, b, u); return Array.from({ length: sides }, (_, j): V3 => { const t = (j / sides) * Math.PI * 2 + i * 0.7; return add(add([p[0], p[1] - sag * 4 * u * (1 - u), p[2]], side, Math.cos(t) * r), up, Math.sin(t) * r) }) })
  skin(s, rows, c, ALP.rope)
}
/** How large the wheel is on which the rope runs. */
const R = 1.75
const TRAY: Prop = { id: 'hut.tray', seen: 420, draw(s) {
  // From its hook down: the boards lie eight metres and a half below it.
  const p = (a: number, b: number, c: number): V3 => [a, b - 8.4, c]
  for (let i = 0; i < 5; i++) hewn(s, turned(p(-2.2 + i * 1.1, 0, 0), Math.PI / 2, 0, 0), { half: [2.5 + 0.12 * dice(i), 0.13, 0.52], c: each(i === 3 ? HONEY : SILVER, i + 4), seed: i + 4, e: 0.04, every: 5, stuff: ALP.board })
  for (const k of [1, -1]) hewn(s, turned(p(0, -0.3, k * 1.9), 0), { half: [2.9, 0.2, 0.22], c: GREY, seed: k + 3, every: 6, e: 0.05 })
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) rope(s, p(a * 2.75, -0.2, b * 1.9), [0, 0, 0], 0.11)
  // A bundle of new shingles lies on it: they have been waiting for a while.
  for (let i = 0; i < 5; i++) hewn(s, turned(p(1.75, 0.27 + i * 0.24, -0.2 + 0.2 * (dice(i) - 0.5)), Math.PI / 2 + 0.12 * (dice(i + 3) - 0.5)), { half: [2, 0.1, 0.62], c: each(FRESH, i, 0.2), seed: i + 9, e: 0.03, every: 5, stuff: ALP.shingle, ragged: 0.12 })
  rope(s, p(1.1, 0.75, 0.6), p(2.45, 0.75, 0.6), 0.1)
  rope(s, p(1.75, 1.45, -1.9), p(1.75, 1.45, 1.7), 0.07)
  // A line hangs from it to guide it by. (With that it is too long for the painter to take it for something that stands before him, and to leave it out: draw/way.ts.)
  rope(s, p(-2.5, -0.4, 1.9), p(-2.3, -9.6, 2.1), 0.09, 0, ROPE, 4)
} }
const DISC: Prop = { id: 'hut.wheel', seen: 420, draw(s) {
  const disc = (q: number, w: number): V3[] => Array.from({ length: 18 }, (_, j): V3 => { const a = -(j / 18) * Math.PI * 2; return [Math.cos(a) * q, Math.sin(a) * q, w] })
  skin(s, [disc(0.3, -0.3), disc(R + 0.35, -0.36), disc(R + 0.35, -0.2), disc(R - 0.12, -0.08), disc(R - 0.12, 0.08), disc(R + 0.35, 0.2), disc(R + 0.35, 0.36), disc(0.3, 0.3)], each(HONEY, 3), ALP.cut)
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; for (const k of [1, -1]) hewn(s, { o: [0, 0, k * 0.36], x: [Math.cos(a), Math.sin(a), 0], y: [-Math.sin(a), Math.cos(a), 0], z: [0, 0, 1] }, { half: [R, 0.12, 0.05], c: GREY, seed: i, every: 5, e: 0.02 }) }
} }
/** Four stones in a net of rope. */
const NETFUL: Prop = { id: 'hut.netful', seen: 420, draw(s) {
  for (const [i, [a, b, c, big]] of ([[0, 0.7, 0, 1.25], [0.8, 1.9, 0.3, 0.95], [-0.75, 2, -0.3, 1], [0.1, 2.7, 0.2, 0.75]] as const).entries()) stone(s, turned([a, b - 1.9, c], i * 2), [big, big * 0.8, big * 0.9], each(mix3(ROCK, WARM, dice(i)), i), i + 900, { fine: 10 })
  for (let i = 0; i < 7; i++) { const a = (i / 7) * Math.PI * 2, q = (h: number, w: number): V3 => [Math.cos(a) * w, h - 1.9, Math.sin(a) * w]; rope(s, q(5, 0.1), q(2, 1.75), 0.06, 0, ROPE, 1, 4); rope(s, q(2, 1.75), q(0.4, 1.3), 0.06, 0, ROPE, 1, 4); rope(s, q(0.4, 1.3), q(-0.4, 0.1), 0.06, 0, ROPE, 1, 4) }
} }
/** One metre of rope, downwards. */
const LENGTH: Prop = { id: 'hut.length', seen: 420, draw: (s) => rope(s, [0, 0, 0], [0, -1, 0], 0.15) }
/** The bent trunk it hangs from, made fast up there with ropes and stones; and the board from the ground onto the tray. */
function boom(site: Site): void {
  const foot: V3 = [x + 1.2, roofAt(x + 1.2) + 1.6, 30], tip: V3 = [WHEEL[0], WHEEL[1] + 0.6, z + 0.8], { f, half, yaw, roll } = between(foot, tip)
  once(site, 'boom', f.o, yaw, roll, (s) => pole(s, f, { half, r: [1, 0.62], c: SILVER, seed: 12, sides: 10, crook: 0.5, knots: 8 }), { seen: 900, floor: 'wood', solid: (s) => pole(s, f, { half, r: [1, 0.62], c: SILVER, seed: 12, sides: 6, crook: 0.5, knots: 0, every: 9 }) })
  const mid = place(f, [half * 0.05, 0, 0])
  site.draw((s) => {
    for (const k of [1, -1]) { const b = between([mid[0] + k * 4.6, roofAt(mid[0] + k * 4.6) + 0.4, mid[2] + 1], add(mid, [k * 0.3, -0.3, 0])); pole(s, b.f, { half: b.half, r: [0.55, 0.45], c: GREY, seed: k + 5, sides: 8, knots: 3, crook: 0.15 }) }
    for (const k of [1, -1]) rope(s, place(f, [half - 1.4, 0, 0]), [x + k * 13 - 6, roofAt(x + k * 13 - 6) + 1, 47], 0.12, 0.5)
    for (const [i, [a, b, big]] of ([[-1.6, 28.6, 1.8], [1.7, 29.6, 1.6], [0, 27, 2], [0.6, 32.6, 1.3]] as const).entries()) stone(s, flatOn([x + 1.2 + a, roofAt(x + 1.2 + a) + ROOF.lies + big * 0.4, b], unit([ROOF.fall, 1, 0]), i), [big, big * 0.7, big], each(mix3(ROCK, WARM, dice(i + 7)), i), i + 950)
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI, b = ((i + 1) / 10) * Math.PI; rope(s, [WHEEL[0] - Math.cos(a) * R, WHEEL[1] + Math.sin(a) * R, z], [WHEEL[0] - Math.cos(b) * R, WHEEL[1] + Math.sin(b) * R, z], 0.15, 0, ROPE, 1) }
    // The fork the wheel turns in.
    for (const k of [1, -1]) hewn(s, turned([WHEEL[0], WHEEL[1] + 0.25, z + k * 0.62], 0, 0, Math.PI / 2), { half: [1.5, 0.28, 0.12], c: GREY, seed: k + 8, e: 0.04 })
    pole(s, turned(WHEEL, Math.PI / 2), { half: 0.95, r: [0.2, 0.2], c: HONEY, seed: 3, sides: 7, knots: 0, crook: 0 })
  }, { seen: 700 })
  { const { f, half: h, yaw: w, roll: q } = between(GATE[0], GATE[1]), g: Frame = { ...f, o: add(f.o, f.y, -0.2) }
    once(site, 'gangway', g.o, w, q, (s) => { for (const k of [1, -1]) hewn(s, { ...g, o: place(g, [0.3 * k, 0, k * 0.78]) }, { half: [h + 0.8, 0.2, 0.75], c: each(k > 0 ? FRESH : SILVER, k + 3), seed: k + 44, stuff: ALP.board, e: 0.05, every: 3, ragged: 0.2 }) }, { seen: 500, floor: 'wood', solid: (s) => hewn(s, g, { half: [h + 0.8, 0.2, 1.55], c: SILVER, seed: 1, rough: 0, every: 99 }) }) }
  const y = site.land(x, z + 7), a: V3 = [x, y - 0.1, z + 7.4], b: V3 = [x, low + 0.02, z + 2.7], r = between(a, b), g: Frame = { ...r.f, o: add(r.f.o, r.f.y, -0.2) }
  once(site, 'step', g.o, r.yaw, r.roll, (s) => hewn(s, g, { half: [r.half + 0.2, 0.2, 1.8], c: SILVER, seed: 31, stuff: ALP.board, e: 0.06 }), { floor: 'wood', solid: true, seen: 300 })
  site.draw((s) => s.quad([x - 2.9, low, z - 2.6], [x + 2.9, low, z - 2.6], [x + 2.9, low, z + 2.7], [x - 2.9, low, z + 2.7], [0, 1, 0], SILVER, ALP.board), { solid: 'only', floor: 'wood' })
}
/** Boards from where it lets him out up over the shingles, level across, each propped up on its lower side; the last one goes up to where the roofers stand. */
function boards(site: Site): void {
  const land: V3 = [x, high, z - 2.6], all: readonly (readonly [V3, V3])[] = [[land, [x, BOARDS[0]![1], BOARDS[0]![2] - 1.5]], ...BOARDS.slice(1).map((b, i) => [BOARDS[i]!, b] as const)]
  for (const [i, [a, b]] of all.entries()) {
    const { f, half, yaw, roll } = between(a, b), g: Frame = { ...f, o: add(f.o, f.y, -0.2 - 0.03 * (i % 2)) }
    // Where one ends the next begins, on a slat, and never two joints side by side. (They had lain in one another for a step: a pale oblong on the timber, an art director, 2027-01-02.)
    for (const k of [0, 1.48, -1.48]) { const joint = (n: number): number => (n ? 1.1 * (dice(n * 7 + k) - 0.5) : 0), from = -half + joint(i) + (i ? 0.04 : -0.5), to = half + joint(i + 1 < all.length ? i + 1 : 0) + (i + 1 < all.length ? -0.04 : 0.6); once(site, 'walk', f.o, yaw, roll, (s) => hewn(s, { ...g, o: place(g, [(from + to) / 2, 0, k]) }, { half: [(to - from) / 2, 0.2, 0.73], c: each(i === 3 && k > 0 ? FRESH : SILVER, i * 2 + k), seed: i * 5 + k, stuff: ALP.board, e: 0.05, every: 3, ragged: 0.06 }), { seen: 700 }) }
    site.draw((s) => s.quad(place(f, [-half - 0.6, 0, -2.2]), place(f, [half + 0.6, 0, -2.2]), place(f, [half + 0.6, 0, 2.2]), place(f, [-half - 0.6, 0, 2.2]), f.y, SILVER, ALP.board), { solid: 'only', floor: 'wood' })
    // A lath along each side, so that neither a bundle nor a foot slips off it.
    if (i) for (const k of [1, -1]) once(site, 'lath', f.o, yaw, roll, (s) => hewn(s, { ...f, o: place(f, [0, 0.24, k * 2.08]) }, { half: [half - (i > 4 ? 2.4 : 0.2), 0.26, 0.12], c: each(GREY, i * 3 + k), seed: i * 3 + k, e: 0.05, rough: 0.03, bow: 0.05 }), { seen: 300, floor: 'wood', solid: (s) => { for (const q of [1, -1]) s.quad(place(f, [-half, -0.3, k * 2.08 + q * 0.12]), place(f, [half - (i > 4 ? 3 : 0), -0.3, k * 2.08 + q * 0.12]), place(f, [half - (i > 4 ? 3 : 0), 0.95, k * 2.08 + q * 0.12]), place(f, [-half, 0.95, k * 2.08 + q * 0.12]), [f.z[0] * q, f.z[1] * q, f.z[2] * q], GREY, ALP.board) } })
    if (i) site.draw((s) => {
      const n = Math.max(3, Math.round(half / 3.4))
      for (let j = 0; j < n; j++) {
        const p = place(g, [-half + 1 + (j * (half * 2 - 2)) / (n - 1), -0.2, 0])
        for (const k of [1.9, -1.9]) { const q: V3 = [p[0] + k * 0.95, p[1] - 0.05, p[2] + k * 0.34], h = q[1] - roofAt(q[0]) - 0.4; if (h > 0.3) hewn(s, turned([q[0], q[1] - h / 2, q[2]], 0, 0, Math.PI / 2), { half: [h / 2, 0.24, 0.24], c: each(GREY, j + k), seed: j, every: 9, e: 0.05 }) }
        hewn(s, turned([p[0], p[1] - 0.16, p[2]], yaw + Math.PI / 2), { half: [2.4, 0.16, 0.22], c: each(GREY, j + 7), seed: j + 2, every: 9, e: 0.04 })
      }
    }, { seen: 260 })
  }
  // (Under 6 both its ends would call whoever comes near, and whoever came over the wedge had been called away from the bell.)
  site.way({ id: 'hut.boards', pull: 6, points: [[x, high + 0.05, z - 3], ...BOARDS.map((p): V3 => add(p, [0, 0.03, 0])), [2.4, DECK.y + 0.02, -46.4]] })
}

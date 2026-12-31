import { add, clamp, mix3, mul, unit, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard } from '../../cast/craft/alive'
import { bow, figure, show } from '../../cast/craft/figure'
import { at, atIn, sized, smooth } from '../../cast/paint'
import type { Lift } from '../../isle/lift'
import type { LiftPose } from '../../isle/pose'
import type { Lump } from '../../cast/craft/clay'
import { skinOf, Soft } from './kit'

// The snail. He has been on his way to the lettuces for years. His house grew as a snail's does: a tube that winds round an axis, a little wider with every night, and its oldest turns are worn pale.
// His feelers are two soft stalks with an eye at the end of each, and the two look wherever they like, seldom both the same way. He looks along +x, his foot is y 0.

const HEAD: V3 = [1.12, 0.74, 0], NECK: V3 = [0.62, 0.42, 0], MOUTH: V3 = [1.44, 0.62, 0]
/** Where a feeler grows out of his head, and how long it is. */
const STALK: V3 = [1.2, 0.93, 0.135], LONG = 0.62
/** The house: the middle of its axis at the last turn; how far the middle of the tube is from the axis there and how thick the tube, and how much smaller with each turn back; how far its point stands out. */
const HOUSE: V3 = [-0.36, 0.86, -0.06], TURNS = 3.7, WIDE = 0.36, THICK = 0.345, GROWS = 2.05, POINT = 0.62
const back = (t: number): number => Math.pow(GROWS, -(1 - t) * TURNS)
const house = (t: number): V3 => {
  // It ends below and in front, where he comes out of it.
  const a = -0.62 + (1 - t) * TURNS * Math.PI * 2, k = back(t), z = POINT * (1 - k) - 0.3
  return [HOUSE[0] + Math.cos(a) * WIDE * k + 0.12 * z, HOUSE[1] + Math.sin(a) * WIDE * k + 0.3 * z, HOUSE[2] + z + 0.3]
}
/** The frill of his foot: it ripples. */
const frill = (p: V3): number => (p[1] < 0.13 ? 0.018 * Math.sin(p[0] * 17 + Math.sin(p[0] * 5) * 2) : 0)

type Bone = 'body' | 'tail' | 'neck' | 'head'
const BODY: readonly Lump<Bone>[] = [
  { at: [-0.35, 0.16, 0], r: [1.05, 0.17, 0.36] },
  { at: [-0.7, 0.14, 0], to: [-1.72, 0.03, 0], r: 0.2, thin: 0.035, bone: 'tail' },
  { at: [0.5, 0.13, 0], r: [0.62, 0.14, 0.34] },
  // The edge of his foot: it lies flat on whatever he is on.
  { at: [-0.25, 0.045, 0], r: [1.32, 0.05, 0.47], soft: 0.12 },
  { at: [0.62, 0.05, 0], r: [0.6, 0.055, 0.4], soft: 0.12 },
  // Where he goes into his house.
  { at: [-0.12, 0.42, 0.02], r: [0.34, 0.27, 0.3], soft: 0.24 },
  { at: [0.25, 0.3, 0], to: [0.78, 0.5, 0], r: 0.3, thin: 0.27, bone: 'neck' },
  { at: [0.78, 0.5, 0], to: [1.08, 0.72, 0], r: 0.27, thin: 0.25, bone: 'head' },
  { at: HEAD, r: [0.31, 0.285, 0.31], bone: 'head' },
  { at: [1.28, 0.64, 0], r: [0.2, 0.185, 0.24], bone: 'head', soft: 0.12 },
  // Cheeks: he has two, and they are why one takes him home.
  { at: [1.25, 0.66, 0.17], r: [0.16, 0.14, 0.135], bone: 'head', soft: 0.1 },
  { at: [1.25, 0.66, -0.17], r: [0.16, 0.14, 0.135], bone: 'head', soft: 0.1 },
  { at: STALK, r: 0.105, bone: 'head', soft: 0.09 },
  { at: [STALK[0], STALK[1], -STALK[2]], r: 0.105, bone: 'head', soft: 0.09 },
  { at: [0, -0.5, 0], r: [3, 0.5, 3], box: 0.01, cut: true, soft: 0.02 },
]
const face = skinOf(BODY, 0.2)
/** A point of his face: so far to his right of the middle of his mouth and above it, `off` metres before the skin. */
const onFace = (z: number, y: number, off = 0): V3 => face([2.2, MOUTH[1] + y, z * 1.25], [-1, 0, -z * 0.25], off)

export const SNAIL_FIGURE = figure({
  id: 'alp.snail', cell: 0.062, reach: 1.9,
  bones: { body: [0, 0, 0], tail: [-0.7, 0.1, 0], neck: NECK, head: HEAD, mouth: MOUTH, lip: MOUTH, stemR: [0, 0, 0], stemR2: [0, 0, 0], stemR3: [0, 0, 0], stemL: [0, 0, 0], stemL2: [0, 0, 0], stemL3: [0, 0, 0],
    eyeR: [0, 0, 0], eyeL: [0, 0, 0], feelR: [1.36, 0.6, 0.12], feelL: [1.36, 0.6, -0.12] },
  paints: { skin: 0xa39478, sole: 0xdccfb4, back: 0x6b5d4a, shell: 0xb08a58, band: 0x4c2c1a, worn: 0xe4d9c4, rim: 0xeee4d2, iris: 0xc98a2e, dark: 0x3a1516, tongue: 0xd9707a },
  skins: [
    {
      stuff: 'wetskin', paint: ['skin', 'sole', 'back'], soft: 0.2, worn: 0.048, rough: frill,
      patch: (p) => Math.min(p[1] - 0.13, p[0] > 0.7 ? 0.16 + (p[1] - 0.52) * 0.9 - (p[0] - 1) * 0.35 : 1), band: (p) => (p[0] > 0.45 ? Math.abs(p[2]) - 0.075 - 0.02 * Math.sin(p[0] * 11) + (p[1] < 0.6 + (p[0] - 0.8) * 0.5 ? 0.3 : 0) + Math.max(0, p[0] - 1.22) * 1.2 : 1),
      lumps: BODY,
    },
    // The mantle: a soft lip between him and his house.
    { stuff: 'wetskin', paint: 'sole', bone: 'body', worn: 0, line: { path: (t) => add(rimAt(t), [0.035, -0.03, 0]), r: (t) => 0.06 + 0.012 * Math.sin(t * 40), steps: 30, sides: 9, closed: true } },
    { stuff: 'conch', paint: ['shell', 'band', 'worn'], bone: 'body', worn: (p) => clamp(1.15 - Math.hypot(p[0] - HOUSE[0], p[1] - HOUSE[1]) / 0.42), line: { path: house, r: (t) => THICK * back(t), steps: 74, sides: 20 } },
    { stuff: 'conch', paint: 'rim', bone: 'body', worn: 0, line: { path: (t) => rimAt(t), r: 0.036, steps: 24, sides: 8, closed: true } },
    // His mouth, shut: it goes up at both ends. And open: he has never been so fast.
    { stuff: 'dark', paint: 'dark', bone: 'lip', near: 1, line: { path: (t) => { const u = t * 2 - 1; return onFace(0.205 * u, 0.075 * u * u - 0.03, -0.004) }, r: (t) => 0.006 + 0.012 * Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)), steps: 20, sides: 6 } },
    { stuff: 'wetskin', paint: 'dark', bone: 'mouth', table: 'mouth', bead: { at: onFace(0, 0, -0.03), r: [0.16, 0.13, 0.045], out: [1, -0.05, 0] } },
    { stuff: 'wetskin', paint: 'tongue', bone: 'mouth', table: 'mouth', near: 1, bead: { at: onFace(0, -0.07, -0.02), r: [0.095, 0.05, 0.045], out: [1, 0.35, 0] } },
    { stuff: 'wetskin', paint: 'sole', bone: 'mouth', table: 'mouth', line: { path: (t) => { const a = t * Math.PI * 2; return onFace(0.165 * Math.cos(a), 0.135 * Math.sin(a), 0.004) }, r: 0.024, steps: 26, sides: 7, closed: true } },
    { stuff: 'wetskin', paint: ['skin', 'back'], pair: true, worn: 0.04, limb: { bones: ['stemR', 'stemR2', 'stemR3'], long: LONG, r: (t) => 0.075 - 0.032 * t + 0.02 * t ** 8 } },
    { stuff: 'pearl', paint: ['skin', 'iris'], bone: 'eyeR', pair: true, table: 'eye', bead: { at: [0, 0, 0], r: [0.142, 0.15, 0.135], out: [1, 0, 0] } },
    ...[1].map(() => ({ stuff: 'wetskin', paint: 'skin', bone: 'feelR', pair: true, near: 1, line: { path: (t: number): V3 => [1.36 + 0.17 * t, 0.6 - 0.1 * t - 0.03 * t * t, 0.12 + 0.07 * t], r: (t: number) => 0.036 - 0.012 * t + 0.016 * smooth((t - 0.7) / 0.25), steps: 8, sides: 8 } } as const)),
  ],
})
/** Round the mouth of his house. */
function rimAt(t: number): V3 {
  const a = t * Math.PI * 2, o = house(1), way = unit(add(house(1), house(0.985), -1)), out = unit([o[0] - HOUSE[0], o[1] - HOUSE[1], 0]), side: V3 = [way[1] * out[2] - way[2] * out[1], way[2] * out[0] - way[0] * out[2], way[0] * out[1] - way[1] * out[0]]
  return add(add(add(o, way, 0.012), out, Math.cos(a) * THICK), side, Math.sin(a) * THICK)
}

const ME = {}
export function snail(s: Sink, p: LiftPose): void {
  const { now } = p, rides = p.does === 'rides', air = p.does === 'flies' || p.does === 'hops' || p.does === 'leaves'
  const me = p.me ?? ME, own = Soft.of(me, now)
  // How the wind stands against him: at a walk his feelers go where they like, at ten metres a second they lie on his house.
  const fast = own.to('fast', rides ? clamp((Math.abs(p.v) - 2.5) / 6.5) : air ? 0.55 : 0, 5)
  // Whatever he does not like he does from inside.
  const shy = own.to('in', p.does === 'sits' || p.does === 'cross' ? 0.75 : clamp((p.danger - 0.3) * 1.6) * 0.55, 9), crawls = p.does === 'walks' || p.does === 'runs' || (p.does === 'there' && !p.asleep)
  const wave = crawls ? Math.sin(now * 2.2) : 0, body = at({ o: [0, 0, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [0, 0, 0])
  const b: Frame = sized(body, [1 + 0.045 * wave, 1 - 0.03 * wave + 0.008 * breath(now, 1), 1])
  // Into the wind: his neck goes out in front, and trembles.
  const shake = fast > 0.6 ? Math.sin(now * 41) * 0.006 * fast : 0
  const stretch = 0.16 * fast - 0.3 * shy, lift = 0.03 * Math.sin(now * 1.1) + 0.1 * p.high - 0.13 * fast - 0.16 * shy - (p.asleep ?? 0) * 0.2
  const neck = at(b, add(NECK, [stretch * 0.5, lift * 0.4 + shake, 0]), 0, 0, 0.1 * p.high - 0.1 * fast)
  const still = at(b, add(HEAD, [stretch, lift + shake * 2, -0.35 * p.lean * 0.4]), 0, p.lean * 0.5, 0.12 * p.high - 0.16 * fast)
  const sees = regard({ now, seed: 2, him: p.him ?? null, me }, still, 0.45)
  const wants = p.does === 'waits' && p.wave ? 1 : 0
  const head = at(still, [0, 0, 0], p.does === 'waits' || p.does === 'there' ? sees.turn * 0.8 : 0, 0, sees.nod * 0.4)
  // Where his two eyes look: each has a will of its own, and only what is new brings them together.
  const two = [1, -1].map((k, i) => { const t = now * 0.53 + i * 3.7, slot = Math.floor(t), pick = (n: number) => Math.sin((slot + n) * 12.99 + i * 78.2) ; return [pick(0) * 0.9, pick(5) * 0.55, k] as const })
  const together = p.him && (p.does === 'waits' || p.does === 'there') ? 0.75 : fast * 0.9
  const looks = two.map(([l, u], i) => [own.to(`left${i}`, l * (1 - together), 7), own.to(`up${i}`, u * (1 - together), 7)] as const)
  const stems = [1, -1].map((k, i) => {
    const root = atIn(head, [STALK[0] - HEAD[0], STALK[1] - HEAD[1], STALK[2] * k]), [l, u] = looks[i]!, sway = Math.sin(now * 1.3 + i * 2.1) * 0.06
    const long = LONG * (1 - 0.72 * shy) * (1 - 0.6 * (p.asleep ?? 0)) * (1 + 0.06 * wants * Math.sin(now * 7 + i * 3))
    // Up and a little out; into the wind they lie back, and whip.
    const up: V3 = unit([0.16 + 0.16 * u + sway * 0.5, 1, k * 0.36 - l * 0.24 + sway]), flat: V3 = unit([-1, 0.34 + 0.05 * Math.sin(now * 23 + i), k * 0.3 + 0.05 * Math.sin(now * 31 + i * 2)])
    const way = unit(mix3(up, flat, smooth(fast))), bent = add(mul(way, long * 0.5), [0.1 * (1 - fast) + 0.02, 0.17 * fast, k * 0.05])
    const from = root, dir = (v: V3): V3 => add(atIn(head, v), head.o, -1), tip = add(from, dir(mul(way, long))), knee = add(from, dir(bent))
    return { from, knee, tip, l, u, k }
  })
  // He is never in a hurry with his lids either.
  const calm = p.does === 'waits' || p.does === 'there' ? 0.4 : 0.15, lids = Math.max(p.asleep ?? 0, blink(now * 0.45, 4), calm * (1 - fast) * (1 - wants), shy * 0.7) * (fast > 0.5 ? 0.0 : 1)
  const eye = ({ tip, l, u, k }: (typeof stems)[number]): Frame => {
    const turn = p.him && together > 0.5 ? sees.turn * 0.4 + sees.gaze[0] * 0.3 : -l * 0.9, f = at({ ...head, o: tip }, [0, 0, 0], turn - k * 0.12, 0, u * 0.5 + 0.1 * fast)
    return sized(f, 1 + 0.16 * fast)
  }
  const gape = Math.max(smooth((fast - 0.35) / 0.5) * (0.86 + 0.14 * Math.sin(now * 17)), air ? 0.9 : 0, wants * 0.42 * Math.max(0, Math.sin(now * 5)), p.asleep ? 0 : 0) * (1 - shy)
  const jaw = at(head, [MOUTH[0] - HEAD[0], MOUTH[1] - HEAD[1], 0], 0, 0, 0.12)
  const [r, l] = [stems[0]!, stems[1]!], [r1, r2, r3] = bow(r.from, r.knee, r.tip), [l1, l2, l3] = bow(l.from, l.knee, l.tip)
  const feel = (k: number): Frame => at(head, [1.36 - HEAD[0], 0.6 - HEAD[1], 0.12 * k], k * (0.12 * Math.sin(now * 2.7 + k) - 1.4 * fast * 0.5), 0, 0.14 * Math.sin(now * 3.1 + k * 2) + 0.5 * fast)
  show(s, SNAIL_FIGURE, {
    body: b, tail: at(b, [-0.7, 0.1, 0], 0.1 * Math.sin(now * 0.7) - p.lean * 0.4, 0, 0), neck, head,
    ...(gape > 0.08 ? { mouth: sized(jaw, [1, 0.25 + 0.95 * gape, 0.75 + 0.3 * gape]) } : { lip: jaw }),
    stemR: r1, stemR2: r2, stemR3: r3, stemL: l1, stemL2: l2, stemL3: l3, eyeR: eye(r), eyeL: eye(l), feelR: feel(1), feelL: feel(-1),
  }, { shut: lids, wide: fast, gaze: together > 0.5 ? [sees.gaze[0] * 0.6 + looks[0]![0] * 0.4, sees.gaze[1] * 0.6] : [0.1, 0] })
}

export const SNAIL: Lift = { id: 'snail', at: [128, 128, 0], to: [158, 0, 100], tall: 1.42, weight: 0.8, draw: snail, bubble: 2.3 }

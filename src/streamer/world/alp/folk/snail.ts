import { bow, figure, show, type Skin } from '../../cast/craft/figure'
import { at, atIn, clamp, mix3, sized, smooth, tau, turned, type Frame, type V3 } from '../../cast/paint'
import { lying, type Dome } from '../../hero/dome'
import type { Lift, LiftPose } from '../../isle/lift'

const { sin, cos, abs } = Math
const O: V3 = [0, 0, 0], HEAD: V3 = [0.96, 0.68, 0], HOUSE: V3 = [-0.36, 0.8, 0]
type Side = 'R' | 'L'
type Bone = 'foot' | 'head' | 'house' | 'tail' | 'toe' | `horn${Side}${1 | 2 | 3}` | `eye${Side}` | `lip${Side}`
/** Where the front of his foot begins to go its own way, and his middle half: that lies on whatever he sits on, and its ends lift (hero/dome.ts). */
const TOE = 0.4, MIDDLE = { hind: -0.8, fore: 0.62, deep: 0.03 } as const
type Part = Skin<Bone, 'moss' | 'oat' | 'umber' | 'honey' | 'chestnut' | 'milk' | 'lime' | 'iris'>

// Grow a tube from the apex down to the opening. Keep the coordinates of the straight tube on it.
// A band follows the same point of the rim all his life. A growth line is where that rim once was.
const coil = ([x, y, z]: V3): V3 => {
  const back = 1 - y, turns = back * (2.03 + 1.31 * back ** 2)
  const a = tau * turns - 0.52, scale = Math.exp(-0.73 * turns)
  const r = (0.466 + 0.531 * x) * scale
  const side = 0.685 - (0.756 + 0.646 * z) * scale
  return [HOUSE[0] + r * cos(a), HOUSE[1] + r * sin(a) + side * 0.084, side]
}
// A few nicks that took the actual edge off, where it is thin.
const nick = ([x, y, z]: V3): V3 => {
  const angle = Math.atan2(-z, x)
  const bite = (a: number) => Math.exp(-(((angle - a) / 0.079) ** 2))
  const chip = (bite(0.59) + 0.55 * bite(-0.393) + 0.71 * bite(0.982)) * smooth((y - 0.995) * 110)
  return coil([x * (1 - 0.032 * chip), y - 0.006 * chip, z * (1 - 0.032 * chip)])
}
const shell: Part[] = [
  {
    stuff: 'conch', paint: ['honey', 'chestnut', 'lime'], bone: 'house', warp: coil,
    line: { path: (t) => [0, t, 0], r: (t) => 0.001 + 0.999 * smooth(t * 24), steps: 63, sides: 19 },
  },
  {
    // The thick rolled lip, pale where the colour ends. The mantle shuts the opening.
    stuff: 'conch', paint: ['lime', 'chestnut'], bone: 'house', warp: nick, worn: 1,
    lathe: {
      at: O, axis: [0, 1, 0], sides: 32,
      rows: [[0.996, 0.998], [1, 1.024], [1.004, 1.025], [1.007, 0.987], [1, 0.93], [0.992, 0.001]],
    },
  },
]

const skins: Part[] = [
  ...shell,
  {
    // A single skin from the tip of his foot up to his chin. The sole spreads a little as it passes.
    stuff: 'slug', paint: ['moss', 'oat', 'umber'], bone: 'foot', soft: 0.17, worn: 1,
    patch: ([x, y, z]) => Math.min(y - 0.13, 0.81 - x + abs(z) * 0.42 + (y - 0.4) * 0.57),
    band: ([x, y, z]) => 0.37 - y + 0.56 * Math.max(x - 0.37, 0) + 0.49 * abs(z),
    seam: ([, y]) => y - 0.115,
    // His foot bends, front and back; up to his head he goes over from wherever it is.
    hold: ([x, y]) => {
      if (x < 0) return ['foot', 'tail', smooth((-x - 0.1) / 0.9)]
      const neck = y + 0.31 * x, up = smooth((neck - 0.46) / 0.33)
      // (All of the toe's already where the neck begins, or there is a fold between the two.)
      return up > 0 ? ['toe', 'head', up] : ['foot', 'toe', Math.max(smooth((x - 0.02) / 0.5), smooth(x / 0.12) * smooth((neck - 0.24) / 0.22))]
    },
    warp: ([x, y, z]) => {
      const wave = sin(30 * x + 8 * z) * Math.exp(-(((y - 0.095) / 0.067) ** 2))
      return [x, y + 0.009 * wave, z * (1 + 0.039 * wave)]
    },
    lumps: [
      { at: [0.11, 0.108, 0], r: [1.1, 0.17, 0.46] },
      { at: [-0.54, 0.097, 0], r: [0.83, 0.14, 0.362] },
      { at: [-0.93, 0.109, 0], to: [-1.55, 0.061, 0.058], r: 0.195, thin: 0.045, soft: 0.11 },
      { at: [-0.14, 0.264, 0], r: [0.756, 0.3, 0.435] },
      { at: [0.56, 0.256, 0], to: [0.864, 0.588, 0], r: 0.306, thin: 0.256 },
      { at: [0.898, 0.271, 0], r: [0.201, 0.237, 0.256], soft: 0.165 },
      { at: HEAD, r: [0.336, 0.302, 0.368], soft: 0.195 },
      { at: [1.086, 0.605, 0.175], r: [0.19, 0.158, 0.173], soft: 0.115 },
      { at: [1.086, 0.605, -0.175], r: [0.19, 0.158, 0.173], soft: 0.115 },
    ],
    carve: ([, y]) => 0.005 - y,
  },
  {
    // The edge of his foot, fine even where it comes to a point behind.
    stuff: 'slug', paint: ['oat', 'moss'], bone: 'foot', near: 1, patch: ([, y]) => 0.083 - y,
    hold: ([x]) => x < 0 ? ['foot', 'tail', smooth((-x - 0.1) / 0.9)] : ['foot', 'toe', smooth((x - 0.02) / 0.5)],
    line: { path: (t) => [-1.61 + t * 2.83, 0.073, 0.06 * (1 - t) ** 4], r: 1, steps: 36, sides: 10 },
    warp: ([x, y, z]) => {
      const u = (x + 1.61) / 2.83, w = sin(31 * x + 8 * z)
      const size = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2)) * (0.49 + 0.47 * u)
      return [x, 0.072 + (y - 0.073) * (0.07 * size + 0.007) + w * 0.006, z * size * (0.65 + 0.014 * w)]
    },
  },
  {
    stuff: 'slug', paint: ['moss', 'umber'], bone: 'hornR1', pair: true, patch: ([, y]) => 0.35 - y,
    limb: { bones: ['hornR1', 'hornR2', 'hornR3'], long: 0.59, flush: true,
      r: (t) => 0.05 + 0.073 * (1 - t) ** 3 + 0.041 * smooth((t - 0.64) / 0.31) },
  },
  {
    stuff: 'cornea', paint: ['milk', 'iris', 'umber'], bone: 'eyeR', pair: true, table: 'tip',
    bead: { at: O, r: [0.146, 0.155, 0.143], out: [1, 0, 0] },
  },
  {
    // The little pair do the smelling.
    stuff: 'slug', paint: ['oat', 'moss'], bone: 'lipR', near: 1, pair: true, table: 'lip',
    patch: ([x]) => 0.036 - x,
    line: { path: (t) => [0.272 * t, -0.06 * t + 0.078 * t * t, 0.178 * t],
      r: (t) => (0.026 + 0.056 * (1 - t) ** 3 + 0.017 * smooth((t - 0.56) * 3)) * (1 - smooth((t - 0.87) * 8)),
      steps: 12, sides: 9 },
  },
]
const GARDEN = figure({
  id: 'alp.snail', cell: 0.069, reach: 2.2,
  bones: {
    foot: O, head: HEAD, house: HOUSE, tail: [-0.68, 0.112, 0], toe: [TOE, 0, 0],
    hornR1: O, hornR2: O, hornR3: O, hornL1: O, hornL2: O, hornL3: O,
    eyeR: O, eyeL: O, lipR: O, lipL: O,
  },
  paints: {
    moss: 0x99895c, oat: 0xccb883, umber: 0x665337, milk: 0xccc4a9, iris: 0x925421,
    // His house is quieter than the mouse under it: a third less between light and dark than a real one has (rider.md, 2027-01-01).
    honey: 0xb06d30, chestnut: 0x6a331a, lime: 0xb79d7d,
  },
  face: { at: HEAD, size: 0, tall: 0, out: 0, mouth: { at: [1.21, 0.633, 0], wide: 0.196 } },
  skins,
})

function crawl(p: LiftPose) {
  const { t, now, does, wave, squash, him, asleep = 0 } = p
  const rides = does === 'rides', waits = does === 'waits', cross = does === 'cross'
  const after = does === 'runs' || does === 'comes', goes = after || does === 'walks'
  const wind = rides ? smooth(abs(p.v) / 10) : after ? 0.46 : 0
  const air = does === 'flies' ? 1 : does === 'hops' || does === 'leaves' ? 0.65 : p.high
  const scare = rides ? p.danger : 0, lean = clamp(p.lean, -0.74, 0.74)
  const home = does === 'there'
  const shrink = Math.max(asleep, does === 'sits' ? 1 - smooth(t / 0.63) : cross ? 0.62 : squash * 0.8)
  const swing = sin(now * 1.75 + 1.4), inch = sin(now * (goes ? 11 : home ? 2.4 : 1.2))
  // (`him` while he rides: he says hello, settle.ts.)
  const see = him && (waits || after || rides) ? (1 - smooth((Math.hypot(...him) - 8) / 24)) * (1 - shrink) : 0
  const left = him ? see * clamp(Math.atan2(-him[2], him[0] - HEAD[0]), -1.1, 1.1) : 0
  const up = him ? see * clamp(Math.atan2(him[1] - 1.36, Math.hypot(him[2], him[0] - 1)), -0.7, 0.82) : 0
  const look = 0.42 * left + (cross ? 0.3 * sin(t * 15) : 0.09 * swing) + 0.35 * clamp(p.point ?? 0, -1, 1)
  const bounce = squash * (0.2 + 0.8 * sin(squash * Math.PI))
  // On the round of a helmet he lies as that is; on the ground he is straight.
  const along = p.dome ? lying(p.dome, MIDDLE) : null
  const foot = sized(along ? along(0) : turned(O, 0), [1 + 0.06 * bounce, 1 - 0.13 * bounce, 1 + 0.1 * bounce]), toe = along ? along(TOE) : at(foot, [TOE, 0, 0])
  const bones: Partial<Record<Bone, Frame>> = { foot, toe }
  const lift = wave * (waits || after ? 1 : 0) * (1 - shrink)
  const stretch = (goes ? 0.091 : home ? 0.047 : 0.016) * inch
  bones.tail = at(along ? along(-0.68) : at(foot, [-0.68, 0, 0]), [stretch, 0.112, 0], 0.104 * swing, 0, -0.35 * air)
  bones.house = at(foot, [-0.36 - stretch * 0.45, 0.8 - 0.044 * shrink, 0.084 * lean],
    0.03 * inch, 0.37 * lean, 0.032 * inch + 0.06 * wind + scare * 0.085 * sin(now * 14))
  // His neck goes along with the front of his foot, and he holds his head up all the same.
  const front = ([x, y, z]: V3): V3 => atIn(toe, [x - TOE, y, z]), level = along ? 0.6 * Math.asin(clamp(-toe.x[1] + foot.x[1], -0.9, 0.9)) : 0
  const head = bones.head = at({ ...toe, o: front(O) }, [
    HEAD[0] + stretch + 0.19 * wind - 0.11 * shrink,
    HEAD[1] + 0.15 * wind + 0.077 * lift + 0.022 * swing + 0.085 * air - 0.288 * shrink,
    -0.116 * left - 0.22 * lean,
  ], look, -0.6 * lean + 0.056 * swing, (rides ? 0.7 : 0.22) * up + 0.18 * wind - 0.36 * shrink + 0.08 * swing + level)

  for (const side of ['R', 'L'] as const) {
    // One watches the mouse. The other has already seen lunch.
    const k = side === 'R' ? 1 : -1, watch = k === (left > 0 ? -1 : 1)
    const bob = sin(now * 2.18 + 1.66 * k), wave = watch ? 0 : lift * sin(now * 7.8)
    const flutter = (wind + air) * sin(now * 22 + k * 1.64) * 0.049
    const height = (0.571 + 0.061 * bob + 0.066 * wave + 0.078 * scare) * (1 - 0.75 * shrink)
    const root = atIn(head, [-0.026, 0.173, 0.171 * k])
    // When the wind takes them, lay the horns back over his crown towards the first whorl.
    // Come up to the eye from below so he can still see straight ahead.
    const back = atIn(bones.house, [0.896 + k * 0.021 + 0.014 * bob,
      0.452 - k * 0.022 + 0.59 * flutter + 0.075 * air, k * (0.309 + 0.018 * bob)])
    const eye = mix3(atIn(head, [
      0.113 + 0.049 * bob - 0.2 * air,
      height + flutter + 0.49 * wind,
      k * (0.313 + 0.078 * cos(now * 1.4 + k) + 0.13 * wave + 0.076 * air) - 0.067 * left,
    ]), back, wind)
    const tip: V3 = [eye[0] + 0.031 * wind, eye[1] - 0.102 * wind, eye[2]]
    const middle = mix3(atIn(head, [
      0.114, 0.186 + height * 0.53 + 0.2 * air + flutter + 0.204 * wind,
      k * (0.239 + 0.127 * wave) - 0.12 * lean,
    ]), front([0.805, 1.085 + flutter + 0.125 * air - 0.088 * k * lean, k * 0.26 - 0.11 * lean]), wind)
    const [a, b, c] = bow(root, middle, tip, head.z)
    bones[`horn${side}1`] = a
    bones[`horn${side}2`] = b
    bones[`horn${side}3`] = sized(c, 1 - 0.28 * wind)
    const glance = watch ? 0.54 * left - k * 0.13 : -k * (0.49 + 0.31 * bob)
    const pitch = (watch ? 0.76 * up : 0.26 * swing - 0.17) * (1 - wind)
    bones[`eye${side}`] = sized(at({ ...head, o: eye }, O,
      glance * (1 - wind) - k * 0.239 * wind, 0, pitch + 0.08 * air - 0.09 * wind), 1 - 0.32 * shrink)
    bones[`lip${side}`] = sized(at(head, [0.154, -0.047, 0.229 * k], -k * (0.21 + 1.31 * wind),
      0.081 * bob, -0.28 + 0.23 * bob + flutter), 1 - 0.63 * shrink)
  }
  const open = clamp(wind * (0.94 + 0.06 * sin(now * 20)) + 0.56 * air + 0.34 * scare + 0.14 * lift)
  return { bones, mien: {
    open, wide: wind + scare * 0.24, shut: shrink, smile: cross ? -0.87 : p.wrong > 0.5 ? 0.08 : 0.86,
  } }
}

/** The edge she sits on when she is home, in her own frame: it is under the front of her foot, and that goes over it. */
const RIM: Dome = { o: [-0.45, -0.85, 0], x: [1.8, 0, 0], y: [0, 0.85, 0], z: [0, 0, 1.9] }
/** By Codex: his house, his face, how he holds himself. What he does all day is in settle.ts. */
export const SNAIL: Lift = {
  id: 'snail', at: [-34, 111, 0], to: 'alp.snail.home', tall: 1.6, weight: 0.6, wide: 1.55,
  draw(sink, pose) {
    const { bones, mien } = crawl(pose.does === 'there' && (pose.own as { sits?: boolean } | undefined)?.sits ? { ...pose, dome: RIM } : pose)
    show(sink, GARDEN, bones, mien)
  },
}

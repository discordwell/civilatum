// One of the dead, whoever he is: conductors and passengers in the depot, everybody else in the office. He is drawn round the
// pose a shot meets (bodies.ts), so what one sees is what one hits.
import { GHOULS, drowns, poseOf, type Ghoul } from '../bodies'
import type { Waits } from '../look'
import type { Manner } from '../manner'
import {
  X, Y, PI, abs, add, brass, cos, cross, green, ink, iron, ivory, max, min, mix, mul, ochre, offset, rgb, sat, sides, sin, smooth, tar,
  unit, v, wood, blood, blueSteel, glyph, Batch, type Parts, type RGB, type V,
} from './kit'

/** The ticket's paper, by its letter. */
export const papers = [0xf4ecd2, 0xf09a8c, 0x9ec9e8, 0xf3d063, 0xa9d99b, 0xd5b3e6, 0xf0b06c, 0xc9d0d2].map(rgb)
const coats = [0x28656c, 0x485f79, 0x877457, 0x703e37, 0x526e5a, 0x4d4759, 0x577c85].map(rgb)
/** What people wear to an office: their good coat. */
const sunday = [0xb58a55, 0x7d3f4f, 0x3f6b52, 0x4d6fa0, 0xc27a62, 0x8a8f8a, 0xc49a3c, 0x6d5a88, 0x3e8086, 0xa8553a, 0x5a6b8c, 0x9a7f6a, 0x738f4a].map(rgb)
const shirt = rgb(0xe4dcc0)
const suits = [0xc8452f, 0x2f5f8a, 0x2c6b52, 0x7d3f6a, 0xd08a2f, 0x3a3f55].map(rgb)
/** One more length, and he gets out. */
const last = rgb(0xff9d3c)
const wool = [0xc8452f, 0xe0b04a, 0x5fa3a8, 0x8f5aa0, 0x4f7f57, 0xd9d0b8, 0xd8768a].map(rgb)
const slickers = [0xe67634, 0xbf4e30, 0xc77448].map(rgb)
const overalls = [0xae9b59, 0xd89239, 0xcf7839].map(rgb)
const complexions = [0x8c9a78, 0x7e9587, 0x98a68d, 0x798978, 0x96a18d].map(rgb)
const fingers = [0x667553, 0x496760, 0x63745a, 0x515f53, 0x676e5e].map(rgb)
const hair = [0x232321, 0x37312a, 0x4f544a, 0x201e22].map(rgb)
const bone = rgb(0xb7ab83)
const hollow = rgb(0x121816)
const shadow = rgb(0x404e43)
const denim = rgb(0x2b3543)
const eyes: RGB = [1.13, .61, .21]
const litGlass: RGB = [.5, .56, .46]
const litEyes: RGB = [1.3, .79, .32]

/** The skin and the bathing suit he will be known by when nothing else of him is to be seen. */
export const clothesOf = (g: Ghoul): { skin: RGB; suit: RGB } => {
  const style = g.look * 97
  return { skin: complexions[Math.floor(style * 5.7) % complexions.length], suit: suits[Math.floor(style) % suits.length] }
}

/** How far one of them can turn his head on his shoulders, in radians. */
const NECK = 1.5

export function dead(b: Parts, g: Ghoul, t: number, alpha: number, eye: V, distance2: number, waits: Waits | null, manner: Manner | null) {
  const p = poseOf(g, t, alpha)
  const { hips, neck, head, yaw, u } = p
  // In the water he is drawn larger than he is: it is all one sees of him.
  const size = (g.act === 'swim' ? 1.33 : 1) * GHOULS[g.kind].tall / 1.78
  const run = g.kind === 'runner'
  const big = g.kind === 'brute'
  const killed = g.diedAt !== null
  const fall = killed && !drowns(g) ? smooth(u) : 0
  const close = distance2 < 4
  const step = g.gait * (run ? 3.4 : 4.4) + g.look * 6
  const swing = sin(step) * (1 - fall)
  const side = v(cos(yaw), 0, sin(yaw))
  const fwd = v(side.z, 0, -side.x)
  const up = unit(add(neck, hips, -1))
  const front = unit(cross(up, side))
  const right = cross(front, up)
  const point = (o: V, x: number, y: number, z: number) =>
    offset(o, right, up, front, size * x, size * y, size * z)
  const leg = (o: V, x: number, y: number, z: number) =>
    offset(o, side, Y, fwd, size * x, size * y, size * z)
  const hurt = sat(1 - (t - g.hitAt) / .08)
  const heat = .25 * hurt
  const style = g.look * 97
  const pick = (colors: RGB[], n: number) => colors[Math.floor(n) % colors.length]
  /** Neither from the depot nor on his way to work. */
  const civil = !!g.ticket || !!g.staff || !!g.swim
  const bather = !!g.swim
  const wet = g.act === 'swim' && (!killed || drowns(g))
  const jacket = g.staff ? shirt : pick(bather ? suits : big ? overalls : civil ? sunday : run ? slickers : coats, style)
  const skin = pick(complexions, style * 5.7)
  const handColor = pick(fingers, style * 5.7)
  const width = (big ? 1.27 : run ? .79 : 1) * (.914 + .195 * (style % 1))
  const long = !run && !bather && (big || style % 3 < 1.4)
  const loose = style % 2 < 1 ? 1 : -1
  const fine = distance2 < 48 && (!killed || u < 1)
  // While he types they stop where they are, fold their hands and look at him, mouth open.
  const calm = waits && !killed && g.act !== 'climb' ? smooth(sat(waits.u * 1.5 - .5 * g.look)) : 0
  const idle = waits ? waits.sec + 9 * g.look : 0
  // In the office they sit, look at the board, and have a ticket (manner.ts).
  const seat = manner?.seat ?? 0
  const lap = max(calm, manner?.fold ?? 0)
  const raise = (1 - calm) * (manner?.raise ?? 0)
  const points = (1 - calm) * (manner?.point ?? 0)
  const hides = (1 - calm) * (manner?.sly ?? 0)
  // Swimming he looks ahead; whistled out, at whoever has the whistle.
  const gaze = wet && !calm ? { at: g.swim!.out ? eye : add(add(head, mul(fwd, 3)), Y, .35), u: 1 } : calm || !manner ? { at: eye, u: calm } : manner.gaze
  const palms: V[] = []
  // Whoever sits is in the shade of whoever does not.
  const claps = manner?.clap?.up ?? 0
  Batch.light = manner ? 1.12 - .4 * seat * (1 - claps) : 1
  const strike = killed ? 0 : (1 - calm) * (g.act === 'swing' ? smooth(sat((u - .6) / .4))
    : g.act === 'recover' ? smooth(sat(1 - u * 2.8)) : 0)
  const limb = (batch: Batch, a: V, end: V, w: number, d: number, c: RGB, m = 0) =>
    batch.limb(a, end, w * size, d * size, right, c, m + heat)
  const part = (shape: Batch, o: V, w: number, h: number, d: number, c: RGB, m = 0) =>
    shape.push(mul(right, w * size), mul(up, h * size), mul(front, -d * size), o, c, m + heat)
  b.soft.push(mul(side, (1.42 - .28 * fall) * size), mul(fwd, (1.03 + 1.41 * fall) * size), Y,
    v(hips.x, .016 + p.feet.y, hips.z), [fall, 0, 0], 1)
  // Settle the padding against the floor and tuck the chin. The skull stays on poseOf's head ball.
  const settle = .102 * fall * fall
  const collar = settle ? add(neck, front, -settle * size) : neck
  limb(b.taper, point(collar, 0, -.012, 0), point(hips, 0, -.07, 0), .49 * width, .354, jacket)
  part(b.bevel, point(hips, 0, .013, -.014), .381 * width, .16, .29, denim)
  part(b.rod, point(hips, 0, .06, 0), .391 * width, .067, .291, ink)
  part(b.box, point(hips, 0, .062, .148), .08, .049, .018, brass, 2)
  part(b.oval, point(collar, 0, -.043, -.077), .46 * width, .215, .251, jacket)
  limb(b.rod, neck, head, .121, .136, shadow, 6)
  const legs = bather ? skin : denim
  if (!bather) limb(b.bevel, point(collar, 0, -.007, .17), point(hips, .019, .099, .139), .029, .022, ink)
  // His good bathing suit, with hoops.
  else for (const at of [.12, .27, .42]) limb(b.rod, point(hips, 0, at - .035, .002), point(hips, 0, at + .035, .002), (.4 + .12 * at) * width, .36, at === .27 ? shirt : ivory)
  if (big && !bather) {
    // Match the brass band and ribbed pump of the pickup. Both tubes stand proud of one shoulder.
    const sling = (u: number, offset = 0) => point(neck, -.44 + .99 * u, -.71 + 1.14 * u + offset, -.259)
    limb(b.taper, sling(0), sling(.34), .151, .097, wood, 5)
    limb(b.bevel, sling(-.011), sling(.018), .159, .105, tar)
    limb(b.bevel, sling(.287), sling(.592), .129, .105, iron, 2)
    limb(b.rod, sling(.54, .042), sling(1, .042), .061, .061, blueSteel, 2)
    limb(b.rod, sling(.55, -.045), sling(.904, -.045), .049, .049, ink, 2)
    limb(b.rod, sling(.627, -.045), sling(.8, -.045), .093, .093, wood, 5)
    limb(b.rod, sling(.873, -.045), sling(.903, -.045), .062, .062, brass, 2)
    limb(b.box, point(collar, .212, 0, .18), point(hips, -.185, 0, .167), .075, .05, ink)
  }
  for (const s of sides) {
    const spread = s * width
    const hip = point(hips, spread * .102, .012, 0)
    const k = s * swing
    const lift = max(0, -cos(step) * s) * (run ? .25 : hides ? .3 : s > 0 ? .116 : .062) * (1 - fall)
    const ankle = leg(p.feet, .13 * spread + .13 * s * fall, .105 + lift * (1 - seat),
      mix(k * (run ? .36 : .24) + fall * .77, .43 + .05 * s * sin(style), seat))
    const knee = leg(hips, .119 * spread + s * fall * .11, mix((-.434 + lift * .72) * (1 - fall) - .094 * fall, .012, seat),
      mix(.096 + k * .136 + lift * .63 + fall * .299, .43, seat))
    const thin = bather ? .74 : 1
    if (!wet) {
      limb(b.taper, hip, knee, .197 * width * thin, .222 * thin, legs, bather ? 6 : 0)
      limb(b.taper, knee, ankle, .159 * width * thin, .172 * thin, bather ? skin : g.look > .6 ? iron : denim, bather ? 6 : 0)
      limb(b.oval, leg(knee, 0, -.073, 0), leg(knee, 0, .082, .04), .152 * width * thin, .175 * thin, s > 0 ? legs : blood)
      limb(b.bevel, leg(ankle, 0, -.091, .038), leg(ankle, 0, .056, .032), .149 * thin, .265, bather ? handColor : ink)
      if (!bather) limb(b.rod, leg(ankle, 0, -.102, .045), leg(ankle, 0, -.071, .044), .153, .285, tar)
    }
    const primary = loose !== s
    const hem = mix((long ? -.21 : -.046) - .068 * (primary ? 1 : 0) + .046 * sin(style + s), .04, seat)
    if (!bather) limb(b.taper, point(hips, .14 * spread, .17, .076), point(hips, .164 * spread, hem, .125 + (long ? .16 : .05) * seat),
      .129, .083, jacket)
    if (!bather && (fine || run)) {
      limb(b.taper, point(hips, .198 * spread, .085, .063), point(hips, .21 * spread, hem - .079, .054),
        .061, .052, jacket)
    }
    if (!bather) limb(b.taper, point(collar, spread * .141, .023, .094), point(collar, s * (run ? .092 : .043), -.156, .166),
      .094, .068, big ? ink : long ? green : jacket)
    if (fine && !bather) {
      if (primary) part(b.box, point(neck, .139 * spread, -.19, .15), .082, .029, .018, big ? brass : bone)
      part(b.box, point(hips, .107 * spread, .181, .15), .083, .061, .037, jacket)
    }
    const shoulder = point(collar, spread * .211, -.051 + (primary ? .049 : -.058) + s * swing * .028, -.008)
    let angle = (primary ? 1.13 + .36 * (style % 1) : .104) - k * (run ? .94 : .33)
    if (!killed) {
      if (g.act === 'climb') angle = 1.45 + s * .28
      if (g.act === 'swing') angle = 1.26 + min(u, .6) * (primary ? 2.44 : 1.9)
      if (g.act === 'recover') angle = 1.31 - u * .92
      if (g.act === 'reel') angle = -.37 + s * .4
    }
    angle = angle * (1 - fall) + .08 * fall
    const arm = (o: V, a: number, length: number, out: number) =>
      point(o, s * out, -cos(a) * length, sin(a) * length)
    let bend = angle + (1 - fall) * (run ? .89 : primary ? .41 : .17)
    let out = .089 + .107 * fall
    let inward = -.024 + .134 * fall
    let wrist = bend - .26
    if (strike) {
      // Aim in the leaning torso's frame. Fold the elbow when the player steps inside the reach.
      const dx = eye.x - shoulder.x
      const dz = eye.z - shoulder.z
      const ahead = max(.12, dx * fwd.x + dz * fwd.z)
      const lift = eye.y - shoulder.y - (primary ? .025 : .12)
      const aim = PI / 2 + Math.atan2(-front.y, up.y) + Math.atan2(lift, ahead)
      const fold = .21 + .96 * sat(2.09 - 2 * ahead / size)
      const across = s * (dx * side.x + dz * side.z) / size
      const reach = min(.1, max(-.19, across + (primary ? .082 : .14)))
      angle += strike * (aim - fold - angle)
      bend += strike * (aim + fold - bend)
      wrist += strike * (aim + .16 - wrist)
      out += strike * (.06 + reach * .36 - out)
      inward += strike * (reach * .64 - .06 - inward)
    }
    const pose = (u: number, a: number, b: number, w: number, o: number, i: number) => {
      angle += u * (a - angle)
      bend += u * (b - bend)
      wrist += u * (w - wrist)
      out += u * (o - out)
      inward += u * (i - inward)
    }
    if (lap) {
      const breath = .035 * sin((calm ? idle : t + 9 * g.look) * 1.9)
      pose(lap, .13 + breath * .6, 1.2 + (primary ? .1 : 0) + breath + .12 * seat, 1.08, .075, -.2 * width)
    }
    if (claps) pose(claps, 2.35, 2.95, 2.9, .1, -.27 * width + .27 * manner!.clap!.apart)
    if (primary) {
      if (raise) pose(raise, 2.62 + .05 * sin(t * 7), 3.02 + .08 * sin(t * 7), 3.1, .05, -.02)
      // Not yet: at the board, with a jab.
      if (points) pose(points, 1.9, 2.25 + .12 * sin(t * 9), 2.2, .12, .06)
    }
    // Not running: elbows in, and the arm nobody needs for the ticket does the work.
    if (civil && run && !seat && !killed) pose(primary ? 1 - raise : 1, .1 - k * .75, 1.55 - k * .5, 1.6, .05, -.05)
    if (g.staff && primary && !killed) pose(1 - strike, .35, 1.95, 1.75, .06, -.05)
    if (wet) {
      const stroke = g.gait * (run ? 3 : 4)
      // The quick ones do the crawl. The others push the water aside, politely.
      if (run) pose(1, -(stroke + (s > 0 ? PI : 0)), -(stroke + (s > 0 ? PI : 0)) + .25, 0, .1, .02)
      else {
        const open = .5 + .5 * sin(stroke)
        pose(1, 2.75 - .5 * open, 3 - .45 * open, 2.9, .05 + .34 * open, .02 + .2 * open)
      }
    }
    if (hides) pose(hides, primary ? 1.05 : .75, primary ? 2.5 : 1.9, primary ? 2.6 : 1.5, .05, -.12)
    const elbow = arm(shoulder, angle, primary ? .314 : .35, out)
    const hand = arm(elbow, bend, .298, inward)
    part(b.oval, shoulder, .204 * width, .209 * width, .238 * width, jacket)
    limb(b.taper, shoulder, elbow, (bather ? .14 : .194) * width, (bather ? .14 : .189) * width, bather ? skin : jacket, bather ? 6 : 0)
    if (g.staff || (!civil && (run || big || long))) limb(b.rod, arm(shoulder, angle, .146, out * .45), arm(shoulder, angle, .212, out * .65),
      .173 * width, .17 * width, g.staff ? tar : run ? ivory : big ? tar : ochre)
    limb(b.taper, elbow, hand, .127 * width, .133 * width, skin, 6)
    const sleeve = run ? .047 : primary ? .105 : long ? .26 : .185
    if (!bather) limb(b.taper, elbow, arm(elbow, bend, sleeve, inward * sleeve / .298), .163 * width, .167 * width, jacket)
    if (!bather && (run || fine)) {
      const flap = arm(elbow, bend, sleeve + .076, .073 + inward * (sleeve + .076) / .298)
      limb(b.taper, arm(elbow, bend, .016, .052), flap, .052, .065, jacket)
    }
    const palm = arm(hand, wrist, .132, 0)
    limb(b.oval, arm(hand, wrist, -.03, 0), palm, .114, .074, handColor, 6)
    palms.push(palm)
    if (primary && palms.length < 2) palms.push(palm)
    if (fine) {
      limb(b.taper, hand, arm(hand, wrist + .67, .085, -.075), .046, .048, handColor, 6)
      for (let j = -1; j <= 1; j++) {
        const base = arm(hand, wrist, .086, j * .033)
        const curl = wrist - .53 + strike * (.63 + j * .24)
        const tip = arm(base, curl, j ? .094 : .11, j * (.016 + .022 * strike))
        limb(b.taper, base, tip, .034, .039, handColor, 6)
        if (close) limb(b.taper, tip, arm(tip, curl - .94, .042, .004 * j), .026, .03, skin, 6)
      }
    }
  }
  // Keep the skull at the ballistic centre. Let the face pitch independently of the spine.
  const tilt = (run ? -.216 : -.059) * (1 - fall) + .79 * fall + swing * .089 - hurt * .31 - .75 * (manner?.sag ?? 0)
  // Like a dog that has heard its name: the head goes over to one side, and in a while to the other.
  const other = Math.tanh(4 * sin(idle * .83))
  const cant = mix(loose * (.134 + .203 * (style % 1)) + swing * .074, .3 * loose * other, calm)
  const crown = add(mul(up, cos(tilt)), front, sin(tilt))
  let hz = cross(crown, right)
  let across = right
  let above = crown
  if (gaze.u) {
    const to = v(gaze.at.x - head.x, gaze.at.y - head.y, gaze.at.z - head.z)
    const off = Math.atan2(to.x * side.x + to.z * side.z, to.x * fwd.x + to.z * fwd.z)
    const turn = gaze.u * max(-NECK, min(NECK, off))
    const nod = gaze.u * max(-.72, Math.atan2(to.y, Math.hypot(to.x, to.z)))
    const flat = add(mul(fwd, cos(turn)), side, sin(turn))
    const want = add(mul(flat, cos(nod)), Y, sin(nod))
    hz = unit(add(mul(hz, 1 - gaze.u), want, gaze.u))
    across = unit(cross(hz, Y))
    above = cross(across, hz)
  }
  const hx = add(mul(across, cos(cant)), above, sin(cant))
  const hy = cross(hx, hz)
  function face(shape: Batch, x: number, y: number, z: number, w: number, h: number, d: number,
    c: RGB, m = 6, bank = 0) {
    const at = offset(head, hx, hy, hz, x * size, y * size, z * size)
    const a = bank ? add(mul(hx, cos(bank)), hy, sin(bank)) : hx
    const b = bank ? cross(a, hz) : hy
    shape.push(mul(a, w * size), mul(b, h * size), mul(hz, -d * size), at, c, m + heat)
  }
  const strands = pick(hair, style * 3.3)
  const jaw = -.109 - .024 * (style % 1) - .011 * swing - (run ? .016 : 0) - calm * (.032 + .012 * sin(idle * 1.3))
  const skew = loose * (.009 + .013 * (style % 1))
  const crooked = loose * (.083 + .168 * (style % 1))
  face(b.oval, 0, .021, -.017, .242, .232, .221, skin)
  face(b.bevel, 0, -.046, .026, .164, .094, .123, shadow)
  face(b.taper, 0, -.012, .074, .127, .11, .069, skin)
  // Recessed sockets under a shelf of bone. The lower jaw has slipped sideways on its hinges.
  face(b.bevel, skew * .45, (jaw - .045) / 2, .083, .108, -.024 - jaw, .048, tar, 9, -loose * .14)
  face(b.bevel, skew, jaw, .069, .119, .038, .09, skin, 6, crooked)
  face(b.taper, 0, -.019, .111, .029, .045, .014, hollow, 9)
  if (fine || (killed && distance2 < 25)) {
    for (let j = -2; j <= 2; j++) {
      if (j !== loose) face(b.box, .016 * j, -.052, .112, .014, .019 - .002 * abs(j), .011, bone, 9)
    }
    face(b.box, skew - .009, jaw + .021, .106, .055, .015, .012, bone, 9, crooked)
  }
  for (const s of sides) {
    if (fine) face(b.oval, s * .116, -.008, -.019, .039, .071, .042, skin)
    face(b.oval, s * .05, .009, .088, .085, .059, .045, hollow, 9, s * .16)
    face(b.bevel, s * .05, .039, .094, .102, .03, .052, skin, 6, s * .143)
    if (!killed) face(b.oval, s * .047, .009, .11, .022, .014, .012, big ? litEyes : eyes, 4)
    face(b.taper, s * .077, -.025, .071, .053, .036, .063, skin, 6, s * .39)
    if (fine) face(b.bevel, s * .061 + skew * .46, jaw * .73, .033, .028, .087, .056, skin, 6, s * .23)
  }
  if (civil && (!big || bather)) headwear()
  else if (big || (!run && style % 4 < 1.45)) {
    const slant = loose * .19
    face(b.rod, .012 * loose, .107, -.019, .263, .068, .265, big ? ochre : jacket, 0, slant)
    face(b.rod, .012 * loose, .078, .033, .242, .021, .253, ink, 0, slant)
    face(b.box, .01 * loose, .104, .116, .037, .038, .014, brass, 2, slant)
  } else {
    face(b.oval, skew, .084, -.064, .211, .113, .188, strands, 0, -.21)
    face(b.taper, loose * .092, .057, -.015, .05, .106, .161, strands, 0, loose * .19)
    if (run || style % 3 > 1) {
      face(b.taper, -.043, .114, -.006, .077, .087, .165, strands, 0, -.58)
      face(b.taper, .016, .121, -.022, .039, .104, .104, strands, 0, -.41)
    }
  }
  /** What sixty years of fashion have left on their heads. */
  function headwear() {
    const tint = pick(wool, style * 2.3)
    if (bather) {
      // A cap, as the rules want it, goggles, and on a spring the lengths he still has to do.
      face(b.oval, 0, .058, -.02, .272, .225, .262, tint)
      face(b.rod, 0, .022, -.012, .262, .03, .256, shirt)
      for (const s of sides) {
        face(b.rod, s * .052, .006, .117, .082, .06, .03, tar)
        face(b.rod, s * .052, .006, .134, .062, .042, .008, litGlass, 4)
      }
      const { out } = g.swim!
      const left = out ? 0 : g.swim!.left
      if (killed || g.swim!.left <= 0) return
      const sway = v(.05 * sin(g.gait * 4), 0, .04 * sin(g.gait * 3))
      const from = add(head, Y, .15 * size)
      const card = add(add(from, Y, .34), sway)
      b.rod.limb(from, add(card, Y, -.16), .02, .02, X, iron)
      const n = unit(v(eye.x - card.x, 0, eye.z - card.z))
      const wide = cross(n, Y)
      Batch.light = 1.3
      const paper = left <= 1 ? last : ivory
      b.box.push(mul(wide, .3), mul(Y, .33), mul(n, .02), add(card, n, -.012), paper)
      b.card.push(mul(wide, -.26), mul(Y, .31), n, card, paper, glyph(String(left)))
      Batch.light = 1
      return
    }
    if (g.staff) {
      // A green shade against the light, and nothing above it.
      face(b.rod, 0, .066, .004, .256, .034, .25, green)
      face(b.bevel, 0, .062, .142, .2, .014, .13, rgb(0x3aa06a), 0)
      face(b.oval, 0, .07, -.07, .2, .09, .17, strands)
      return
    }
    const slant = loose * .09
    const kind = Math.floor(style * 1.7) % 8
    if (kind === 0) {
      face(b.rod, 0, .088, -.004, .37, .017, .37, tint, 0, slant)
      face(b.rod, 0, .112, -.004, .238, .032, .238, ink, 0, slant)
      face(b.bevel, 0, .162, -.004, .224, .1, .224, tint, 0, slant)
    } else if (kind === 1) {
      // A scarf over it, knotted under what is left of the chin.
      face(b.oval, 0, .035, -.052, .282, .275, .236, tint, 0)
      face(b.taper, 0, jaw - .032, .046, .075, .05, .07, tint, 0)
    } else if (kind === 2) {
      face(b.oval, 0, .078, -.052, .236, .13, .205, strands)
      face(b.oval, 0, .19, -.06, .116, .11, .116, strands)
      if (fine) face(b.box, 0, .19, -.06, .2, .011, .011, brass, 2, .5)
    } else if (kind === 3) {
      // He has kept what was round the sides.
      for (const s of sides) face(b.oval, s * .112, .012, -.045, .06, .12, .15, strands)
    } else if (kind === 4) {
      face(b.oval, 0, .1, -.014, .268, .19, .262, tint)
      face(b.rod, 0, .062, -.006, .276, .046, .268, shirt)
      face(b.oval, 0, .205, -.014, .082, .08, .082, shirt)
    } else if (kind === 5) {
      face(b.oval, 0, .085, -.045, .24, .12, .21, strands)
      for (let i = -1; i <= 1; i++) for (const back of [0, 1])
        face(b.box, i * .072, .135 - .035 * back - .014 * i * i, .03 - .088 * back, .058, .048, .062, pick(wool, 6 + i + back))
    } else if (kind === 6) {
      face(b.bevel, 0, .098, -.012, .254, .062, .27, tint, 0, slant)
      face(b.bevel, 0, .074, .118, .19, .015, .11, tint, 0, slant)
    } else {
      face(b.oval, skew, .084, -.064, .211, .113, .188, strands, 0, -.21)
      face(b.taper, .016, .121, -.022, .039, .104, .104, strands, 0, -.41)
    }
    if (style % 5 < 1.5) for (const s of sides) {
      face(b.rod, s * .052, .011, .119, .086, .072, .012, tar)
      face(b.rod, s * .052, .011, .1225, .066, .054, .012, litGlass, 4)
    }
  }
  if (g.staff && !killed && g.act !== 'climb') {
    // His mug. He has had two hours, and it is still warm.
    const mug = add(loose === 1 ? palms[0] : palms[1], fwd, .07)
    b.rod.push(mul(side, .1), mul(Y, .12), mul(fwd, .1), add(mug, Y, .03), ivory)
    b.rod.push(mul(side, .08), mul(Y, .005), mul(fwd, .08), add(mug, Y, .092), wood)
    b.box.push(mul(side, .02), mul(Y, .07), mul(fwd, .05), add(add(mug, Y, .03), fwd, .07), ivory)
  }
  Batch.light = 1
  if (!manner || !g.ticket) return
  // His ticket: in his lap, over his head, or before his face.
  const [c, ...digits] = g.ticket.no
  const paper = papers[c.charCodeAt(0) - 65] ?? ivory
  if (claps > .5) return bitten()
  const [first, second] = palms
  const held = loose === 1 ? first : second
  const middle = mul(add(first, second), .5)
  const lift = max(raise, hides)
  const flat = unit(add(mul(fwd, .72), Y, .7))
  // Held up he shows it to you, whichever way he goes.
  const n = unit(add(mul(flat, 1 - lift), unit(v(eye.x - held.x, 0, eye.z - held.z)), lift))
  const wide = unit(cross(n, Y))
  const top = cross(wide, n)
  const at = add(add(mul(middle, 1 - lift), held, lift), add(mul(top, .035 + .1 * lift), n, .045 + .02 * lift))
  // Held up it is the brightest thing in the room, and half as big again.
  const grown = 1 + .55 * raise
  Batch.light = .92 + .75 * raise
  b.box.push(mul(wide, .3 * grown), mul(top, .2 * grown), mul(n, .006), add(at, n, -.005), paper, 0)
  ;[c, ...digits].forEach((ch, i) =>
    b.card.push(mul(wide, -.086 * grown), mul(top, .165 * grown), n, add(at, wide, .088 * grown * (1 - i)), paper, glyph(ch)))
  Batch.light = 1
  /** Both hands are busy: it hangs between his teeth. */
  function bitten() {
    face(b.box, 0, -.165, .15, .27, .17, .006, paper, 0)
    ;[c, ...digits].forEach((ch, i) =>
      b.card.push(mul(hx, -.078 * size), mul(hy, .145 * size), hz, offset(head, hx, hy, hz, .08 * size * (1 - i), -.17 * size, .158 * size), paper, glyph(ch)))
    Batch.light = 1
  }
}

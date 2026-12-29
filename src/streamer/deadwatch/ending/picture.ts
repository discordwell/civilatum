// The two endings, put together: who stands where at each beat, what the camera does, and what flies about. Everything
// is worked out from the second alone (ending.ts has the beats, dance.ts the bodies).
import { BATHS_LAMPS, BATHS_LIGHT, BATHS_TAUNTS, ballet, pool } from './baths'
import { BEAT, LOSS, STOPS, WIN, WORDS, placeOf, stageOf } from './ending'
import type { EndingFrame, EndingPicture, MakeEnding, Place } from './ending'
import { bonesOf } from './body'
import type { Pose } from './body'
import { CORD, clicked, deadAt, dotAt, laughAt, leaderAt, pulled } from './dance'
import { DEAD, DOT, armOff, capOn, deadHead, drawDead, drawDot, GLOVES, hand, herFeet, rider, sleeve,
  stampCap } from './figure'
import type { DotGear, Grip } from './figure'
import { Sparks, burning, drawShell, paintOf } from './fireworks'
import type { Kind, Shell } from './fireworks'
import { widthOf, word } from './letters'
import type { Slab } from './letters'
import { STUFF, Sink, WORLD, add, atIn, box, clamp, cross, dice, dot, facing, hex, lerp, mix3, mul, rod, smooth, sub,
  turned, unit, within } from './mesh'
import type { Frame, RGB, V3 } from './mesh'
import { boardWords, hall, ticketWords } from './office'
import { TRAM, cord, festoon, floor, stopSign, yard } from './places'
import { makeStage } from './render'
import type { Light, Shot, Stage, Still } from './render'
import { band, lossWords, winWords } from './words'
import type { Room } from './words'

/** Along a pixel of the picture to where it meets the upright plane at `z`. */
function through(s: Shot, px: number, py: number, z: number): V3 {
  const [cp, sp] = [Math.cos(s.pitch), Math.sin(s.pitch)]
  const [x, y] = [(px - s.cx) / s.focal, -(py - s.cy) / s.focal]
  const [cw, sw] = [Math.cos(s.yaw), Math.sin(s.yaw)]
  const ahead = cp - y * sp
  const d: V3 = [x * cw + ahead * sw, y * cp + sp, x * sw - ahead * cw]
  return add(s.eye, d, (z - s.eye[2]) / d[2])
}

/** Where a point of the scene is in the picture. */
function seen(s: Shot, p: V3): [x: number, y: number] {
  const [cp, sp, cw, sw] = [Math.cos(s.pitch), Math.sin(s.pitch), Math.cos(s.yaw), Math.sin(s.yaw)]
  const d = sub(p, s.eye)
  const depth = dot(d, [cp * sw, sp, -cp * cw])
  return [s.cx + (s.focal * dot(d, [cw, 0, sw])) / depth, s.cy - (s.focal * dot(d, [-sp * sw, cp, sp * cw])) / depth]
}

const past = (b: number, at: number, k: number): number => (b < at ? 0 : Math.exp(-k * (b - at)))
const overshoot = (x: number): number => {
  const u = clamp(x) - 1
  return 1 + 2.4 * u * u * u + 1.4 * u * u
}

interface Kit {
  solid: Sink
  clear: Sink
  sparks: Sparks
}

// ---- The win ----

/** Metres from the eye to her. */
const D = 4.3
const SKY = -30
const SIGN = -16
const NEAR = -13.5

const NIGHT = { sky: [hex(0x03060f), hex(0x0b1d3a), hex(0x2a3c63)] as [RGB, RGB, RGB] }
const lin = (c: RGB): RGB => [c[0] ** 2.2, c[1] ** 2.2, c[2] ** 2.2]

/** Which burst goes where: a share of the picture across and down, how big, what kind. */
const SHOW: readonly (readonly [beat: number, u: number, v: number, size: number, kind: Kind, paint: number])[] = [
  [WIN.rockets[0], 0.2, 0.2, 1.15, 'peony', 0], [WIN.rockets[0] + 0.02, 0.82, 0.16, 1.1, 'peony', 1],
    [5.5, 0.52, 0.08, 0.8, 'crackle', 2],
  [6.75, 0.9, 0.34, 0.7, 'ring', 3], [WIN.rockets[1], 0.12, 0.13, 1.05, 'willow', 2],
    [9.25, 0.74, 0.1, 0.9, 'palm', 4], [10.5, 0.3, 0.3, 0.7, 'crackle', 5],
  [WIN.rockets[2], 0.88, 0.2, 1.1, 'seven', 2], [12.5, 0.1, 0.34, 0.75, 'ring', 1],
    [13.75, 0.4, 0.09, 0.85, 'peony', 5], [14.75, 0.66, 0.26, 0.7, 'palm', 0],
  [WIN.rockets[3], 0.14, 0.2, 1.2, 'peony', 3], [WIN.rockets[4], 0.86, 0.14, 1.2, 'peony', 4],
    [17.75, 0.5, 0.07, 0.75, 'crackle', 2], [18.75, 0.94, 0.38, 0.65, 'ring', 0],
  [WIN.rockets[5], 0.18, 0.12, 1.1, 'palm', 2], [21, 0.72, 0.28, 0.8, 'crackle', 1],
    [WIN.rockets[6], 0.88, 0.1, 1.2, 'willow', 2], [23, 0.08, 0.36, 0.7, 'ring', 5],
  [WIN.rockets[7], 0.3, 0.14, 1.05, 'seven', 1], [25, 0.78, 0.3, 0.85, 'peony', 0],
    [WIN.rockets[8], 0.12, 0.24, 1.0, 'palm', 3], [27, 0.58, 0.08, 0.8, 'crackle', 4],
  [WIN.rockets[9], 0.08, 0.16, 1.0, 'peony', 1], [WIN.rockets[10], 0.92, 0.16, 1.0, 'peony', 3],
  // The big one, and what comes with it.
  [WIN.rockets[11], 0.5, 0.2, 2.5, 'peony', 2], [WIN.rockets[11] + 0.03, 0.5, 0.2, 1.5, 'ring', 0],
    [WIN.rockets[12], 0.14, 0.22, 1.35, 'willow', 2], [WIN.rockets[12] + 0.05, 0.86, 0.22, 1.35, 'willow', 2],
  [WIN.rockets[13], 0.28, 0.1, 1.0, 'crackle', 3], [WIN.rockets[13] + 0.1, 0.74, 0.1, 1.0, 'crackle', 1],
]

interface WinFrame {
  shot: Shot
  /** The picture's middle line with no shake in it. */
  firm: number
  /** Pixels to a metre where she stands, and the picture's line under her shoes. */
  s: number
  feet: number
}

function winShot(f: EndingFrame, b: number): WinFrame {
  const { w, h } = f
  const wide = stageOf(f)
  const tall = !f.cover && w / h < 1.15
  const feet = h * (tall ? 0.82 : 0.935)
  const s = Math.min((feet - h * (tall ? 0.24 : 0.17)) / 1.98, (wide * 0.95) / 1.72)
  // Round her a little, lower for the landing.
  const land = smooth((b - 29.6) / 0.5)
  const orbit = lerp(0.34 * Math.sin((b - 4) * (Math.PI / 12)), 0, land)
  const up = lerp(0.95, 0.5, land)
  let focal = s * D
  let cy = feet - s * up
  // Out from her gloves to all of her, past it and back; and a nod in on every beat.
  const about = feet - s * 1.12
  const zoom = 1 + 2.1 * (1 - overshoot((b - WIN.reveal) / 0.62)) + 0.014 * Math.exp(-5 * (b % 1)) +
    0.13 * smooth((b - 10.6) / 0.35) * (1 - smooth((b - 11.9) / 0.4)) +
    0.1 * smooth((b - 21.6) / 0.35) * (1 - smooth((b - 23.6) / 0.4)) + 0.1 * smooth((b - WIN.cap - 0.2) / 0.4)
  focal *= zoom
  cy = about + (cy - about) * zoom
  const shake = past(b, 28, 7) + past(b, 29, 7) + 1.5 * past(b, WIN.land, 6)
  const firm = cy
  cy += shake * Math.sin(b * 41) * h * 0.012
  return {
    firm,
    s,
    feet,
    shot: {
      eye: [orbit, up, Math.sqrt(D * D - orbit * orbit)], pitch: 0, yaw: Math.asin(-orbit / D),
        roll: 0.012 * Math.sin(b * Math.PI) * (b < 28 ? 1 : 0),
      // Beside your face, her arms out to the edge of the stage and her name at her other side.
      focal, cx: f.cover ? wide - s * 0.86 : w / 2, cy, w, h, time: b * BEAT, beat: b,
      key: unit([-0.5, 0.85, 0.75]), keyTint: [1.75, 1.5, 1.2], over: [0.34, 0.42, 0.68], under: [0.22, 0.2, 0.3],
        rim: [0.5, 0.75, 1.25],
      sky: [lin(NIGHT.sky[0]), lin(NIGHT.sky[1]), lin(NIGHT.sky[2])], fog: lin(hex(0x1c2c4c)), haze: 0.028,
        stars: 0.8, lights: [], wet: 1,
    },
  }
}

const SIGN_LOOK: Slab = { front: hex(0xffc21f), side: hex(0xd1351c), edge: 0.055, edgeTint: hex(0x2a0c14), depth: 0.3,
  bulbs: true }

/**
 * The stop where she has just been, where there is room for its sign, and everybody from there in the windows of her tram: she takes them
 * home, and they are glad of it.
 */
function broughtHome(solid: Sink, place: Exclude<Place, 'depot'>, { s, shot: { cx } }: WinFrame, sign: boolean, b: number): void {
  const x = -Math.min(cx / s - 0.5, 1.85)
  if (sign && x < -1.28) stopSign(solid, STOPS[place]!, x, -0.35)
  for (const i of [0, 2, 3, 4, 5, 6, 8]) {
    const beat = b + (i % 3) * 0.06
    const hop = 0.09 * Math.exp(-4 * (beat % 1)) * (b > WIN.stomps[0] && b < WIN.land ? 2 : 1)
    const o: V3 = [(i - 4) * 1.16 + 0.05 * Math.sin(b * Math.PI + i), 2.04 + hop, TRAM.z + 1.2]
    rider(solid, o, i + (i > 4 ? 1 : 0), 0.12 * Math.sin((b + i) * Math.PI), place === 'baths')
  }
}

/** Where YOU WIN fits over the roofs: on one line or two. */
function signIn(f: EndingFrame, under: number, over: number): { k: number; lines: { text: string; x: number; y: number }[] } {
  const top = Math.max(5, f.h * 0.03)
  const one = WORDS.won
  const [first, second] = one.split(' ') as [string, string]
  const a = band(f, top, under)
  const two = Math.max(widthOf(first), widthOf(second))
  const c = band(f, top, under + over)
  const k1 = Math.min(a.h * 0.86, (a.w * 0.88) / widthOf(one))
  const k2 = Math.min((c.h * 0.96) / 2.14, (c.w * 0.92) / two)
  if (k2 > k1 * 1.12) {
    // Beside your face she stands to the right of it, so that her hands go up past it.
    const x = c.x + c.w * (f.cover ? 0.41 : 0.5)
    const y = c.y + c.h / 2
    return { k: k2, lines: [{ text: first, x, y: y - k2 * 0.57 }, { text: second, x, y: y + k2 * 0.57 }] }
  }
  return { k: k1, lines: [{ text: one, x: a.x + a.w / 2, y: a.y + a.h / 2 }] }
}

/** Her two gloves as the player has always had them, before he knows whose they are. */
function gloves(kit: Kit, f: EndingFrame, b: number): Shot {
  const { solid, sparks } = kit
  const wide = stageOf(f)
  const focal = Math.min(f.h * 1.12, wide * 1.05)
  const shot: Shot = {
    eye: [0, 1.6, 0.86], pitch: 0, yaw: 0, roll: 0.02 * Math.sin(b * Math.PI), focal, cx: wide / 2, cy: f.h * 0.46,
      w: f.w, h: f.h, time: b * BEAT, beat: b,
    key: unit([0.3, 0.9, 0.5]), keyTint: [1.5, 1.25, 0.95], over: [0.16, 0.2, 0.34], under: [0.1, 0.06, 0.06],
      rim: [0.35, 0.55, 1],
    sky: [[0.001, 0.0015, 0.004], [0.003, 0.005, 0.012], [0.01, 0.014, 0.03]], fog: [0.004, 0.006, 0.013], haze: 1.4,
      stars: 0, lights: [], wet: 0,
  }
  const away = smooth((b - 3.5) / 0.55)
  // Lights a long way off, out of focus.
  const far: readonly RGB[] = [[1, 0.55, 0.2], [0.9, 0.2, 0.14], [0.25, 0.5, 0.9], [1, 0.75, 0.4]]
  for (let i = 0; i < 26; i++) {
    const o: V3 = [(dice(i) - 0.5) * 15, 1.1 + 3.4 * dice(i + 50) ** 1.5 + 0.03 * Math.sin(b + i), -7]
    sparks.disc(o, 0.3 + 0.5 * dice(i + 20), far[i % 4]!,
      (0.07 + 0.1 * dice(i + 70)) * (1 + 0.3 * Math.sin(b * 1.3 + i * 2)), [0, 1.6, 0.86])
  }
  for (const side of [-1, 1] as const) {
    // The left goes first, then the right, the left, and both.
    const mine = WIN.snaps.filter((_, i) => i === 3 || (i % 2 === 0) === (side < 0))
    let load = 0
    let hit = 0
    for (const at of mine) {
      load = Math.max(load, b < at ? smooth((b - at + 0.5) / 0.34) : 0)
      hit = Math.max(hit, past(b, at, 4))
    }
    const bob = 0.02 * Math.cos(b * 2 * Math.PI)
    const x = side * (0.2 + 0.012 * Math.sin(b * 2 + side) - 0.05 * load + 0.1 * away)
    const wrist: V3 = [x, 1.33 + 0.03 * load + 0.045 * hit - bob + 0.75 * away, 0.1 - 0.1 * away]
    const elbow: V3 = [side * 0.42, 1.03 + 0.4 * away, 0.5]
    const limb = { from: add(elbow, [side * 0.04, -0.12, 0.26]), bend: elbow, to: wrist }
    sleeve(solid, limb, [0, 0, 1], 1, 1.05)
    const y = unit(add(unit(sub(wrist, elbow)), [side * -0.1, 0.85 - 0.5 * hit, -0.25 * hit + 0.1 * load]))
    const palm = unit([side * -0.55, 0.1, 0.85])
    const z = unit(sub(palm, mul(y, dot(palm, y))))
    const fr: Frame = { o: wrist, x: cross(y, z), y, z }
    // The middle finger on the thumb, and then in the palm.
    const holds = side > 0 ? 1 - smooth((b - 0.1) / 0.25) : 0
    const middle = lerp(lerp(0.45, 0.62, load), 1.08, hit)
    const grip: Grip = holds > 0.02 ? { fist: 0.75 * holds + 0.2, point: 0.4 } : { fist: 0, point: 0, spread: 0.5,
      each: [lerp(0.2, 0.32, load) - 0.1 * hit, middle, 0.72, 0.82, lerp(0.35, 0.86, load) - 0.25 * hit] }
    hand(solid, fr, 1.12, side < 0 ? -1 : 1, grip, GLOVES)
    for (const at of mine) {
      const s = b - at
      if (s < 0 || s > 0.5) continue
      const o = atIn(fr, [side * 0.02, 0.16, 0.06])
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 2 * Math.PI + at
        const far = 0.02 + (0.09 + 0.05 * dice(i + at * 3)) * (1 - Math.exp(-9 * s))
        const p = add(o, [Math.cos(a), Math.sin(a), 0.1], far)
        sparks.streak(add(o, [Math.cos(a), Math.sin(a), 0.1], far * 0.6), p, 0.0032, [1, 0.8, 0.4],
          1.6 * (1 - s / 0.5), shot.eye)
      }
      sparks.disc(o, 0.1 * (1 - s), [1, 0.85, 0.6], 0.9 * (1 - s / 0.4), shot.eye)
    }
  }
  // The gun goes.
  const t = Math.max(0, b - 0.12) * BEAT
  if (b < 2) {
    const g = turned([0.13 - 0.12 * t, 1.42 - 4.4 * t * t, -0.02 - 0.2 * t], -0.25 + t * 1.5, 0.3 + t * 5, -t * 3)
    box(solid, within(g, { ...WORLD, o: [0, 0.03, -0.06] }), [0.019, 0.026, 0.12], hex(0x4c5a68), STUFF.brass)
    box(solid, within(g, { ...WORLD, o: [0, 0.0, -0.05] }), [0.016, 0.012, 0.1], hex(0x22282f), STUFF.leather)
    box(solid, within(g, turned([0, -0.05, 0.035], 0, -0.25)), [0.016, 0.055, 0.024], hex(0x5a3a26), STUFF.leather)
    box(solid, within(g, { ...WORLD, o: [0, 0.03, -0.181] }), [0.007, 0.007, 0.004], hex(0x050607), STUFF.cloth)
  }
  return shot
}

/** Where each click of the punch happens, so its paper dots start there. */
const dots = (() => {
  let at: V3[] | null = null
  return (): V3[] => (at ??= WIN.punches.map((b) => add(bonesOf(dotAt(b), DOT).armA.to, [0.04, 0.09, 0.03])))
})()

const TICKETS: readonly RGB[] = [hex(0xf6e7bf), hex(0xe8503a), hex(0xffc93a), hex(0x7fd6e8)]

/** A bit of paper on its way down: `s` seconds since it was let go from `o` with speed `v`. */
function flutter(sink: Sink, o: V3, v: V3, s: number, k: number, long: number, c: RGB, seed: number): void {
  const slow = 1 - Math.exp(-2.6 * s)
  const y = o[1] + (v[1] * slow) / 2.6 - 0.62 * Math.max(0, s - 0.16 * (1 - Math.exp(-6 * s)))
  if (y < 0.008) return
  const x = o[0] + (v[0] * slow) / 2.6 + 0.06 * Math.sin(s * 5 + seed * 9)
  const z = o[2] + (v[2] * slow) / 2.6 + 0.05 * Math.cos(s * 4.3 + seed * 5)
  const f = turned([x, y, z], s * (3 + 4 * dice(seed)) + seed, s * (5 + 5 * dice(seed + 1)), seed * 2 + s * 2)
  const P = (a: number, b: number): V3 => atIn(f, [a * k, b * k * long, 0])
  sink.quad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), f.z, c, STUFF.cloth)
}

function win(kit: Kit, f: EndingFrame, b: number): { shot: Shot; still: boolean } {
  const { solid, clear, sparks } = kit
  if (b < WIN.reveal) return { shot: gloves(kit, f, b), still: false }
  // Framed as for the middle of the scene, whatever the camera is doing now: what is in the sky stays there.
  const home = winShot(f, 16)
  const { s, feet } = home
  const calm: Shot = { ...home.shot, eye: [0, 0.95, D], yaw: 0, focal: s * D, cy: feet - s * 0.95 }
  const { shot, firm } = winShot(f, b)
  const t = b * BEAT

  // The sky.
  const m = Math.min(f.w, f.h)
  const shells = SHOW.map(([beat, u, v, size, kind, paint], i): Shell => {
    const [c, c2] = paintOf(paint)
    // Every other one bursts this side of the words, so its embers come down over them.
    const z = i % 2 ? SKY : NEAR
    return { at: beat * BEAT, o: through(calm, u * f.w, v * f.h, z), size: (size * 0.21 * m * (D - z)) / calm.focal,
      kind, c, c2, seed: i * 1.7 }
  })
  const lights: Light[] = []
  for (const [n, x] of shells.entries()) {
    drawShell(sparks, x, t, shot.eye)
    // The last ones come so close together that the yard would flicker with them: the big one lights it alone.
    const k = burning(x, t) * (x.at > WIN.land * BEAT + 0.05 ? 0.25 : 1)
    if (k > 0.02) lights.push({ at: [x.o[0] * 0.5, x.o[1] * 0.8, -9],
      c: mul(lin(x.c), 1.5 * k * Math.min(1.5, SHOW[n]![3])) as RGB })
  }
  shot.lights = lights.sort((p, q) => q.c[0] + q.c[1] + q.c[2] - p.c[0] - p.c[1] - p.c[2]).slice(0, 4)

  // YOU WIN, over the roofs, each letter landing on its own and nodding to the beat.
  const place = placeOf(f.ground)
  const roof = calm.cy - (calm.focal * ((place === 'depot' ? TRAM.top : TRAM.blind) - 0.95)) / (D - TRAM.z)
  // Huge while it lands; then it makes room for the sky. On two lines it may stand behind a bare roof, and not behind a name on it.
  const sign = signIn(f, Math.max(f.h * 0.2, roof - f.h * 0.005), place === 'depot' ? f.h * 0.06 : 0)
  const less = lerp(1, f.cover ? 0.94 : sign.lines.length > 1 ? 0.8 : 0.66, smooth((b - 7) / 1))
  const k = (sign.k * less * (shot.eye[2] - SIGN)) / shot.focal
  const topmost = sign.lines[0]!.y - sign.k / 2
  // It keeps its place in the picture while the camera goes round her.
  const steady: Shot = { ...shot, cy: firm }
  for (const [n, line] of sign.lines.entries()) {
    const at = facing(through(steady, line.x, topmost + (line.y - topmost) * less, SIGN),
      [-Math.sin(shot.yaw), 0, Math.cos(shot.yaw)])
    word(solid, line.text, at, k, SIGN_LOOK, (i) => {
      const j = i + n * 3
      const u = (b - WIN.reveal - j * 0.045) / 0.3
      if (u <= 0) return null
      const big = 1 + 2.2 * (1 - smooth(u)) + 0.1 * past(b, WIN.reveal + j * 0.045 + 0.3,
        4) * Math.sin((b - WIN.reveal) * 14)
      const nod = (j % 2 ? 1 : -1) * 0.035 * Math.cos(b * Math.PI)
      const hop = 0.05 * Math.exp(-5 * ((b + j * 0.07) % 1))
      return { move: turned([0, hop, 4 * (1 - smooth(u))], 0, 0, nod), k: big * (1 + 0.03 * Math.exp(-5 * (b % 1))) }
    })
  }
  festoon(solid, t)
  if (place !== 'depot') broughtHome(solid, place, home, !f.cover, b)

  // Her.
  const p = dotAt(b)
  const landed = b - WIN.land
  const squash = 1 - 0.2 * past(b, WIN.land, 5) * Math.cos(landed * 11) - 0.09 * past(b, 28, 8) - 0.09 * past(b, 29,
    8) - 0.1 * past(b, WIN.cap, 9)
  const spin = smooth((b - 24.65) / 0.4) * (1 - smooth((b - 25.7) / 0.7))
  let cap: DotGear['cap'] = 'on'
  let capTilt: [number, number] = [-0.16, 0.12]
  const off = 29.55
  if (b > off && b < WIN.cap) {
    const u = (b - off) / (WIN.cap - off)
    const from = capOn(bonesOf(dotAt(off), DOT).head, [-0.16, 0.12])
    const to = capOn(bonesOf(dotAt(WIN.cap), DOT).head, [0.2, 0.36])
    const o = add(mix3(from.o, to.o, u), [0.16 * Math.sin(u * Math.PI), 0.72 * 4 * u * (1 - u),
      0.1 * Math.sin(u * Math.PI)])
    cap = within({ ...to, o }, turned([0, 0, 0], (1 - u) * -5, (1 - u) * 2 * Math.PI, (1 - u) * 1.2))
  } else if (b >= WIN.cap) {
    const knock = past(b, WIN.cap, 5) * Math.sin((b - WIN.cap) * 16)
    capTilt = [0.2 + 0.08 * knock, 0.36 + 0.1 * knock]
  }
  const work = b < 15.85
  const gear: DotGear = {
    cap, capTilt, punch: work ? clicked(b) : null, ticket: work, squash, flare: spin * 1.1 + 0.35 * past(b, WIN.land,
      3.5) + 0.3 * smooth((b - 29.5) / 0.2) * (1 - smooth((b - 29.95) / 0.1)),
    gold: b > WIN.cap + 0.2 ? 1 : 0, gripA: work ? { fist: 0.72 + 0.16 * clicked(b), point: 0.1 } : undefined,
      gripB: work ? { fist: 0.42, point: 0, each: [0, 0, 0.2, 0.3, 0.3] } : undefined,
  }
  const j = drawDot(solid, clear, p, { hem: dotAt(Math.max(4, b - 0.17)), curls: dotAt(Math.max(4, b - 0.13)),
    gear: dotAt(Math.max(4, b - 0.24)) }, gear)

  // The cords come down for the second dance, and go.
  const here = smooth((b - 15.2) / 0.6) * (1 - smooth((b - 27.1) / 0.6))
  if (here > 0)
    for (const side of [-1, 1] as const) {
      let swing = 0
      for (const at of WIN.bells) if (b > at) swing = 0.55 * Math.exp(-2.4 * (b - at)) * Math.sin(12 * (b - at)) * side
      const pull = pulled(b, side)
      cord(solid, side * CORD.x, CORD.y + 0.07 - CORD.pull * pull + (1 - here) * 2.4, CORD.z + 0.03, pull, swing)
      if (pull > 0.75) {
        const o: V3 = [side * CORD.x * 1.02, CORD.y + 0.5, CORD.z]
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * 2 * Math.PI + b
          sparks.streak(add(o, [Math.cos(a), Math.sin(a), 0], 0.2), add(o, [Math.cos(a), Math.sin(a), 0], 0.27),
            0.006, [1, 0.8, 0.35], 1.1 * pull, shot.eye)
        }
      }
    }

  // Paper: dots out of the punch, sparks off a stomp, and all the tickets in the depot at the end.
  WIN.punches.forEach((at, i) => {
    const since = (b - at) * BEAT
    if (since < 0 || since > 2.4) return
    for (let q = 0; q < 11; q++) {
      const a = dice(i * 20 + q) * 2 * Math.PI
      const v = 0.8 + 1.9 * dice(i * 31 + q + 5)
      flutter(solid, dots()[i]!, [Math.cos(a) * v, 1.3 + 2.4 * dice(q + i * 7), Math.sin(a) * v * 0.7 + 0.5], since,
        0.0125, 1, TICKETS[q % 5 === 0 ? 1 : 0]!, q + i * 11)
    }
  })
  for (const [i, at] of [...WIN.stomps, WIN.land].entries()) {
    const since = b - at
    if (since < 0 || since > 0.7) continue
    const o: V3 = i === 2 ? [0.05, 0.02, 0.1] : [i ? 0.33 : -0.33, 0.02, 0.06]
    for (let q = 0; q < 22; q++) {
      const a = (q / 22) * 2 * Math.PI
      const far = (0.12 + (i === 2 ? 1.1 : 0.55) * (1 - Math.exp(-6 * since))) * (0.7 + 0.5 * dice(q + i))
      const d: V3 = [Math.cos(a), 0.18 * dice(q * 3), Math.sin(a) * 0.8]
      sparks.streak(add(o, d, far * 0.72), add(o, d, far), 0.007, [1, 0.75, 0.4], 1.3 * (1 - since / 0.7), shot.eye)
    }
  }
  if (b > WIN.land)
    for (let i = 0; i < 230; i++) {
      const since = (b - WIN.land) * BEAT - 0.35 * dice(i + 900)
      if (since < 0) continue
      const x = (dice(i) - 0.5) * 4.4
      flutter(solid, [x, 0.4 + 0.3 * dice(i + 40), -0.9 + 1.7 * dice(i + 80)],
        [x * 0.8, 6.4 + 3.4 * dice(i + 120), 0.4], since, 0.02 + 0.012 * dice(i + 7), 1.7, TICKETS[i % 4]!, i * 1.3)
    }
  // The tooth.
  if (b > WIN.cap + 0.42) {
    const since = b - WIN.cap - 0.42
    const o = atIn(j.head, [0.024, -0.098, 0.19])
    const g = Math.sin(Math.PI * clamp(since / 0.5))
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * 2 * Math.PI + since * 1.2
      sparks.streak(o, add(o, [Math.cos(a), Math.sin(a), 0.1], (i % 2 ? 0.07 : 0.15) * g), 0.0075, [1, 0.92, 0.6],
        1.8 * g, shot.eye)
    }
  }
  return { shot, still: true }
}

// ---- The loss ----

const SLAB: Slab = { front: hex(0xe0201a), side: hex(0x4a0a0a), edge: 0.05, edgeTint: hex(0x150406), depth: 0.34 }

interface Fallen {
  shot: Shot
  many: number
}

/** The eye is on the floor, looking up at them. */
function lossShot(f: EndingFrame, b: number): Fallen {
  const { w, h } = f
  const wide = stageOf(f)
  const pitch = 0.16
  // Close for the laugh, back for the chorus line.
  const line = smooth((b - 15.3) / 0.9)
  let focal = Math.min(h * 1.38, wide * 1.75) * lerp(1, 0.88, line)
  const many = wide / h > 1.25 ? 5 : 3
  if (many === 3) focal = Math.min(focal, wide * lerp(1.75, 1.32, line))
  const low = h * 0.975
  let cy = low - 0.235 * focal
  let cx = wide / 2
  const hits: readonly (readonly [number, number])[] = [[LOSS.you, 1], [LOSS.lose, 1.6], [LOSS.gone, 1.3],
    ...LOSS.stamps.map((x, i) => [x, 0.8 + 0.2 * i] as const), [LOSS.last + 1.75, 2]]
  for (const [at, k] of hits) {
    const q = past(b, at, 5) * k * h * 0.014
    cy += q * Math.sin((b - at) * 37)
    cx += q * 0.7 * Math.cos((b - at) * 31)
  }
  return {
    many,
    shot: {
      eye: [0, 0.22, 3], pitch, yaw: 0, roll: 0.035 * Math.sin(b * 0.45), focal, cx, cy, w, h, time: b * BEAT, beat: b,
      key: unit([-0.35, 0.8, 0.75]), keyTint: [1.35, 1.05, 0.85], over: [0.26, 0.1, 0.12], under: [0.42, 0.07, 0.05],
        rim: [1.5, 0.22, 0.12],
      sky: [[0.02, 0.002, 0.003], [0.05, 0.004, 0.005], [0.12, 0.01, 0.01]], fog: [0.085, 0.006, 0.008], haze: 0.075,
        stars: 0,
      lights: [{ at: [2.1, 3.9, -1.4], c: [0.6, 0.12, 0.06] }, { at: [-2.1, 3.9, -1.4], c: [0.6, 0.12, 0.06] }],
        wet: 0.75,
    },
  }
}

/** Her hand, on the floor beside her. */
const gloveAt = (f: EndingFrame): V3 => [0.62 * Math.min(1, (stageOf(f) / f.h) * 0.9), 0.13, 1.72]

/** YOU over LOSE: in the scene, behind whoever stands there; they sag a step with each trombone, and in the end give up. */
function slabs(solid: Sink, f: EndingFrame, b: number): void {
  if (b > LOSS.count + 0.6) return
  const steady = lossShot(f, 11).shot
  Object.assign(steady, { cx: stageOf(f) / 2, cy: f.h * 0.975 - 0.235 * steady.focal })
  const z = -2.5
  const top = band(f, f.h * 0.03, f.h * 0.47)
  const lower = band(f, f.h * 0.48, f.h * 0.93)
  const quit = clamp((b - LOSS.count + 0.7) / 0.9)
  const put = (text: string, r: Room, at: number, from: number): void => {
    const tall = Math.min(r.h * 0.9, (r.w * 0.85) / widthOf(text))
    const o = through(steady, r.x + r.w / 2, r.y + r.h / 2, z)
    const e = through(steady, r.x + r.w / 2, r.y + r.h / 2 - tall, z)
    const k = Math.abs(e[1] - o[1])
    const s = b - at
    if (s < -0.3) return
    // Down like a girder, a bounce, still.
    const fall = s < 0 ? (-s / 0.3) ** 1.6 * 6 : 0
    const bounce = s >= 0 ? 0.12 * Math.abs(Math.sin(s * 9)) * Math.exp(-5 * s) : 0
    word(solid, text, facing(o, [0, 0, 1]), k, SLAB, (i) => {
      const seed = i + from
      let sag = 0
      LOSS.wahs.forEach((w, n) => (sag += smooth((b - w - 0.02 * i) / 0.4) * (n === 3 ? 1.6 : 1)))
      const lean = (dice(seed * 3 + 1) - 0.5) * 0.26
      const tip = quit * quit
      return { move: turned([lean * 0.12 * sag,
        fall / k + bounce - (0.022 + 0.03 * dice(seed)) * sag - tip * (3 + 2 * dice(seed + 5)), 0], 0,
        0.04 * sag * dice(seed + 9) + tip * 1.2, lean * sag * 0.42 + tip * lean * 5), k: 1 }
    })
  }
  put(WORDS.lost[0]!, top, LOSS.you, 0)
  put(WORDS.lost[1]!, lower, LOSS.lose, 3)
}

/** Chips of whatever was hit. */
function chips(solid: Sink, o: V3, s: number, seed: number, n: number, wide: number): void {
  if (s < 0 || s > 1.6) return
  const t = s * BEAT
  for (let i = 0; i < n; i++) {
    const a = dice(seed + i) * Math.PI
    const v = 1.6 + 3 * dice(seed + i * 3)
    const y = o[1] + Math.sin(a) * v * t - 4.9 * t * t
    if (y < 0) continue
    const f = turned([o[0] + (dice(seed + i * 7) - 0.5) * wide + Math.cos(a) * v * t, y,
      o[2] + 0.4 + dice(i) * 2.4 * t], i + t * 7, t * 9 + i)
    const k = 0.02 + 0.035 * dice(seed + i * 5)
    box(solid, f, [k, k * 0.6, k * 0.8], i % 3 ? hex(0xb5302c) : hex(0x3a1416), STUFF.cloth)
  }
}

function loss(kit: Kit, f: EndingFrame, b: number): { shot: Shot; still: boolean } {
  const { solid } = kit
  const { shot, many } = lossShot(f, b)
  const bather = placeOf(f.ground) === 'baths'
  if (bather) {
    Object.assign(shot, BATHS_LIGHT, { lights: BATHS_LAMPS })
    ballet(solid, b, many)
  }
  const wide = stageOf(f)
  slabs(solid, f, b)
  chips(solid, [0, 0.6, -2.4], b - LOSS.you, 11, 26, 3)
  chips(solid, [0, 0.1, -2.2], b - LOSS.lose, 57, 40, 4)

  // Whoever is dancing: him with her cap in the middle, the rest behind him to either side.
  const cast: { who: number; x: number; z: number; from: -1 | 1 }[] = [{ who: 0, x: 0, z: -0.35, from: 1 },
    { who: 1, x: -0.98, z: -0.95, from: -1 }, { who: 2, x: 0.98, z: -0.95, from: 1 },
    { who: 3, x: -1.86, z: -1.5, from: -1 }, { who: 4, x: 1.86, z: -1.5, from: 1 }]
  for (const { who, x, z, from } of cast.slice(0, many)) {
    if (who === 0 ? b < 4 || b > LOSS.last + 1.45 : b < 15) continue
    const come = who === 0 ? 1 : overshoot((b - 15.1 - who * 0.12) / 1.1)
    const flip = who === 3 || (who === 1 && many === 3)
    const pose = (at: number): Pose => {
      const p = who === 0 ? leaderAt(at) : deadAt(at, who)
      // He stands aside for the number, and puts his foot down on it.
      const beside = who === 0 ? smooth((at - 11.5) / 0.6) * (1 - smooth((at - 15.3) / 0.6)) * Math.min(0.86,
        (wide / f.h) * 0.62) : 0
      // For the laugh he comes right up, bends over the player, and puts a finger in the lens.
      const near = who === 0 ? smooth((at - 7.3) / 0.7) * (1 - smooth((at - 11.4) / 0.7)) : 0
      const q = { ...p, x: p.x + x + beside + from * (1 - come) * 3.2, z: p.z + z + 0.62 * near }
      if (near <= 0) return q
      const s = bonesOf(q, DEAD).armB.from
      // At you: your face where it stands beside him, else whoever looks through the lens.
      const you = f.cover ? through(shot, f.w * 0.8, f.h * 0.45, 1) : add(shot.eye, [0.1, -0.02, 0])
      const aim = unit(sub(you, s))
      const jab = 0.69 + 0.05 * laughAt(at, LOSS.laughs)
      const k = DEAD.size
      return { ...q, nyaw: q.nyaw + (f.cover ? 0.4 * near : 0), bx: lerp(q.bx, (s[0] + aim[0] * jab) / k - q.x + 0.05, near),
        by: lerp(q.by, (s[1] + aim[1] * jab) / k - q.up, near), bz: lerp(q.bz, (s[2] + aim[2] * jab) / k - q.z, near) }
    }
    const p = flip ? wrongWay(pose(b), x) : pose(b)
    const late = flip ? wrongWay(pose(b - 0.22), x) : pose(b - 0.22)
    const beats = b < LOSS.danceFrom ? LOSS.laughs : [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]
    const jaw = b < LOSS.danceFrom ? 0.18 + 0.82 * laughAt(b, beats) : 0.3 + 0.5 * laughAt(b - who * 0.1, beats)
    // An arm goes on the punch over the head; he does not notice.
    const gone = LOSS.danceFrom + 5.25
    const lost = who === 2 && b > gone
    drawDead(solid, p, late, {
      who, jaw, cap: who === 0, bather, lost, rough: who > 2, capTilt: [-0.08, 0.2 + 0.05 * Math.sin(b * 3.1)],
      gripB: who === 0 && b > 7.4 && b < 12.5 ? { fist: 1, point: 1 } : undefined,
    })
    if (!lost) continue
    const t = (b - gone) * BEAT
    const at = bonesOf(pose(gone), DEAD).armA
    const up = at.bend[1] + 3.1 * t - 4.9 * t * t
    const down = up < 0.06
    const hang = (3.1 + Math.sqrt(3.1 * 3.1 + 19.6 * (at.bend[1] - 0.06))) / 9.8
    const q = Math.min(t, hang)
    const o: V3 = [at.bend[0] - 0.75 * q, down ? 0.06 : up, at.bend[2] + 1.5 * q]
    armOff(solid, down ? { o, x: [0, 1, 0], y: unit([-0.8, 0.05, 0.5]), z: unit([0.5, 0, 0.8]) } : turned(o, 0.4,
      t * 7, t * 9), who, 0.5 + 0.5 * Math.sin(b * Math.PI))
  }
  // The streak goes under his boot.
  chips(solid, [-0.1, 0.05, 0.1], b - LOSS.gone, 91, 26, 1.6)

  // What the player can see of her from in there.
  const near = Math.min(1, (wide / f.h) * 0.9)
  herFeet(solid, [0.03, 0.17, 1.62], lerp(0.72, 1, near) * 0.8, 0.05 * past(b, LOSS.gone, 3) * Math.sin(b * 25))
  const g: Frame = { o: gloveAt(f), x: unit([0.35, 0.05, 0.93]), y: unit([-0.75, 0.3, -0.5]),
    z: [0, 0, 1] }
  g.z = cross(g.x, g.y)
  const wrist = g.o
  sleeve(solid, { from: add(wrist, [0.5, -0.12, 0.42]), bend: add(wrist, [0.27, -0.06, 0.22]), to: wrist }, [0, 1, 0],
    1, 1)
  hand(solid, g, 1.1, 1, { fist: 0.42 + 0.06 * Math.sin(b), point: 0, spread: 0.6 }, GLOVES)

  // LOSE once more, at the lens, until it is all O; and who should be looking through it.
  const s = b - LOSS.last
  if (s > 0) {
    const land = 1.75
    const u = clamp(s / land)
    const d = lerp(9, 0.52, u ** 0.55 * 0.35 + 0.65 * u ** 2.6) + 0.05 * past(s, land, 5) * Math.sin((s - land) * 26)
    const [cp, sp] = [Math.cos(shot.pitch), Math.sin(shot.pitch)]
    const mid = [(wide / 2 - shot.cx) / shot.focal, -(f.h * 0.5 - shot.cy) / shot.focal] as const
    const ray: V3 = [mid[0], mid[1] * cp + sp, mid[1] * sp - cp]
    const face = turned([0, 0, 0], 0, -shot.pitch, 0)
    const at = add(shot.eye, ray, d)
    // As wide as the picture is, so the hole of the O shows most of it.
    const hole = Math.max(wide / f.h / 0.72, 1)
    // Beside your face the whole word stays on the stage for as long as it fits, and then the O comes on.
    const on = f.cover ? smooth((u - 0.3) / 0.4) : 1
    const o: Frame = { o: at, x: mul(face.x, lerp(1, Math.min(1.7, hole), on)), y: face.y, z: face.z }
    const roll = (1 - u) * -1.4
    const [cr, sr] = [Math.cos(roll), Math.sin(roll)]
    const spun: Frame = { ...o, x: add(mul(o.x, cr), o.y, sr), y: add(mul(o.y, cr), o.x, -sr) }
    word(solid, 'LOSE', { ...spun, o: add(at, spun.x, 0.5 * on) }, 1, { ...SLAB, depth: 0.22, edge: 0 })
    if (s > land - 0.35) {
      const ha = laughAt(b, [30, 30.5, 31, 31.5])
      const come = overshoot((s - land + 0.35) / 0.6)
      const h = turned(add(add(shot.eye, ray, 0.98), [0.0, -0.05 - 0.75 * (1 - come) + 0.02 * ha, 0]),
        0.12 * Math.sin(b * 1.7), -0.12 - 0.16 * ha - shot.pitch, 0.16 * Math.sin(b * 2.2))
      closeUp(solid, h, 0.25 + 0.75 * ha, bather)
      shot.lights = [...shot.lights, { at: add(shot.eye, [0.4, 0.3, 0.2]), c: [0.9, 0.7, 0.5] }]
    }
  }
  return { shot, still: true }
}

/** His face, right up at the glass, in her cap. */
function closeUp(solid: Sink, h: Frame, jaw: number, bather: boolean): void {
  deadHead(solid, h, 1.24, hex(0x9fb98a), { jaw, who: 0, cap: true, bather })
  stampCap(solid, { ...h, o: add(h.o, h.y, 0.022) })
}

/** The same dance, the other way about from everybody else. */
function wrongWay(p: Pose, x: number): Pose {
  const q = { ...p }
  q.x = x + (p.x - x)
  for (const [a, b] of [['ax', 'bx'], ['lx', 'rx']] as const) [q[a], q[b]] = [-p[b], -p[a]]
  for (const [a, b] of [['ay', 'by'], ['az', 'bz'], ['ae', 'be'], ['aw', 'bw'], ['ly', 'ry'], ['lz', 'rz'],
    ['lo', 'ro'], ['lh', 'rh'], ['lk', 'rk'], ['as', 'bs']] as const) [q[a], q[b]] = [p[b], p[a]]
  for (const k of ['hx', 'hyaw', 'hroll', 'cyaw', 'croll', 'cx', 'nyaw', 'nroll', 'nx'] as const) q[k] = -p[k]
  return q
}

// ---- Both ----

export const makeEnding: MakeEnding = ({ scene, words }) => {
  const c = words.getContext('2d')
  const stage: Stage | null = makeStage(scene)
  if (!stage || !c) return null
  const kit: Kit = { solid: new Sink(), clear: new Sink(), sparks: new Sparks() }
  // Each place is made the first time it is wanted.
  let places: Partial<Record<`${'won' | 'lost'} ${Place}`, Still>> = {}
  return {
    draw(f) {
      const b = f.sec / BEAT
      kit.solid.clear()
      kit.clear.clear()
      kit.sparks.clear()
      const { shot, still } = f.won ? win(kit, f, b) : loss(kit, f, b)
      const place = placeOf(f.ground)
      const office = !f.won && place === 'office'
      const there = (): Sink => (f.won ? yard(STOPS[place]) : { depot: floor, office: hall, baths: pool }[place]())
      stage.draw(shot, still ? (places[`${f.won ? 'won' : 'lost'} ${place}`] ??= stage.still(there())) : null, kit.solid, kit.clear, kit.sparks)
      c.setTransform(f.dpr, 0, 0, f.dpr, 0, 0)
      c.clearRect(0, 0, f.w, f.h)
      if (!f.won) {
        if (office) ticketWords(c, f, b, ...seen(shot, add(gloveAt(f), [-0.02, 0.1, 0])))
        lossWords(c, f, b, office ? [] : place === 'baths' ? BATHS_TAUNTS : WORDS.taunts)
        if (office) boardWords(c, f, b)
      }
      else if (b >= WIN.reveal) {
        const { s, feet, shot: { cx } } = winShot(f, 16)
        const pad = Math.max(8, 0.025 * Math.min(f.w, f.h))
        const tall = !f.cover && f.w / f.h < 1.15
        const low = feet + s * 0.09
        // To either side of her; beside your face both on the one side she has left, one after the other.
        const side = cx - s * (f.cover ? 0.5 : 0.74) - pad
        const card: Room = tall ? { x: pad, y: low, w: f.w * 0.62, h: f.h - low - pad } : { x: pad, y: f.h * 0.62,
          w: side, h: f.h * 0.38 - pad }
        const row: Room = tall ? { x: pad, y: low, w: f.w - 2 * pad, h: f.h - low - pad } :
          { x: f.cover ? pad : f.w - pad - side, y: f.h * 0.7, w: side, h: f.h * 0.3 - pad }
        winWords(c, f, b, card, row)
      }
    },
    dispose() {
      for (const p of Object.values(places)) p.dispose()
      places = {}
      stage.dispose()
    },
  } satisfies EndingPicture
}

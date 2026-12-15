// The rig as drawing: for every moving part of the face, the SVG attributes it has at this rig and time. The face
// component writes these onto its elements each frame, so React draws the face once and never again. Pure.
//
// Coordinates are those of the face's 240 x 200 drawing, of which the facecam shows a crop: the head's centre line is
// x = 120, the neck's base (the pivot for tilt and lean) is (120, 152). "Left" is the screen's left.
import type { Rig } from './rig'

export const PARTS = [
  'chair',
  'who',
  'head',
  'face',
  'face-clip',
  'tint',
  'flush',
  'features',
  'nose',
  'hair',
  'blush',
  'bags',
  'eyeL-white',
  'eyeL-clip',
  'eyeL-pupil',
  'eyeL-cap',
  'eyeL-cheek',
  'eyeL-lid',
  'eyeR-white',
  'eyeR-clip',
  'eyeR-pupil',
  'eyeR-cap',
  'eyeR-cheek',
  'eyeR-lid',
  'browL-g',
  'browL',
  'browR-g',
  'browR',
  'popL',
  'popR',
  'mouth',
  'mouth-line',
  'mouth-clip',
  'teeth-top',
  'teeth-bottom',
  'tongue',
  'creases',
  'vein',
  'steam0',
  'steam1',
  'steam2',
  'steam3',
  'tearL',
  'tearR',
  'shout',
] as const
export type PartId = (typeof PARTS)[number]
export type Paint = Record<PartId, Record<string, string>>

const EYE = { lx: 105, rx: 135, y: 93, w: 8.2, h: 6.6 }
const MOUTH = { x: 120, y: 122 }
const PIVOT = { x: 120, y: 152 }

const clamp = (x: number, lo: number, hi: number) => (x < lo ? lo : x > hi ? hi : x)
/** Numbers in attributes: two decimals is finer than a pixel at any size the face is drawn. */
const n = (x: number) => String(Math.round(x * 100) / 100)

/** Where the chin is: lower as the mouth opens, much lower when the jaw drops past a real one. */
function chinY(r: Rig): number {
  return 144 + r.open * 5 + r.drop * 24
}

/** The face: a long narrow oval with a strong chin, the jaw stretching down with the mouth. */
function facePath(r: Rig): string {
  const c = chinY(r)
  const jy = 122 + r.open * 2 + r.drop * 9
  const jx = 95.5 - r.drop * 1.5
  const kx = 240 - jx
  return (
    `M89 64C87 78 87 90 88.5 99C89.5 109 ${n(jx - 1.5)} ${n(jy - 7)} ${n(jx)} ${n(jy)}` +
    `C${n(jx + 4)} ${n(jy + 9)} 106 ${n(c - 1)} 114 ${n(c)}L126 ${n(c)}` +
    `C134 ${n(c - 1)} ${n(kx - 4)} ${n(jy + 9)} ${n(kx)} ${n(jy)}` +
    `C${n(kx + 1.5)} ${n(jy - 7)} 150.5 109 151.5 99C153 90 153 78 151 64C146 40 94 40 89 64Z`
  )
}

/** One eye. The white squashes as the eye shuts; the lid line follows its top, and bends into ^ when a smile shuts it. */
function eye(r: Rig, side: 'L' | 'R') {
  const cx = side === 'L' ? EYE.lx : EYE.rx
  const open = side === 'L' ? r.eyeL : r.eyeR
  const wide = 1 + Math.max(r.fly, r.rage * 0.5, r.loud * 0.3) * 0.38
  const ry = EYE.h * wide * clamp(open, 0, 1)
  // Shut by a smile the lid bends up (^); shut by sleep or a blink it sags (u). Only a nearly shut eye bends much.
  const shut = (1 - clamp(open, 0, 1)) ** 2
  const happyShut = shut * clamp(r.smile * 1.4 + r.laugh, 0, 1)
  const sleepyShut = shut - happyShut
  const q = EYE.y - 2 * ry - happyShut * 7.5 + sleepyShut * 3.5
  const lid = `M${n(cx - EYE.w - 1)} ${n(EYE.y + 0.6)}Q${n(cx)} ${n(q)} ${n(cx + EYE.w + 1)} ${n(EYE.y + 0.6)}`
  // The heavy lid: cut flat by boredom, slanted down toward the nose by anger.
  const inner = side === 'L' ? 1 : -1
  const cutIn = clamp(r.gloom * 0.4 + r.furrow * 0.3 + r.rage * 0.35, 0, 0.8)
  const cutOut = clamp(r.gloom * 0.4 + r.rage * 0.05, 0, 0.8)
  const top = EYE.y - ry
  const yIn = top + 2 * ry * cutIn
  const yOut = top + 2 * ry * cutOut
  const xIn = cx + inner * (EYE.w + 2)
  const xOut = cx - inner * (EYE.w + 2)
  const cap = `M${n(xOut)} ${n(top - 6)}L${n(xIn)} ${n(top - 6)}L${n(xIn)} ${n(yIn)}L${n(xOut)} ${n(yOut)}Z`
  // A smile pushes the cheeks up under the eyes: the bottom of the eye is covered by an upward arc, a crescent.
  const push = clamp(r.smile * 0.36 + r.laugh * 0.3 - r.fly, 0, 0.6)
  const bottom = EYE.y + ry
  const arc = bottom - 2 * ry * push * 2
  const cheek = `M${n(cx - EYE.w - 2)} ${n(bottom + 6)}L${n(cx - EYE.w - 2)} ${n(bottom - ry * push)}Q${n(cx)} ${n(arc)} ${n(cx + EYE.w + 2)} ${n(bottom - ry * push)}L${n(cx + EYE.w + 2)} ${n(bottom + 6)}Z`
  // Rage and surprise shrink the pupils to pinpricks.
  const s = 1 - Math.max(r.fly, r.rage) * 0.42
  const px = cx + r.lookX * 3.6
  const py = EYE.y - r.lookY * 2.6
  return {
    white: { ry: n(ry) },
    clip: { ry: n(ry) },
    pupil: { transform: `translate(${n(px)} ${n(py)}) scale(${n(s)})` },
    cap: { d: cap, opacity: cutIn > 0.02 || cutOut > 0.02 ? '1' : '0' },
    cheek: { d: cheek, opacity: push > 0.02 ? '1' : '0' },
    lid: { d: lid, 'stroke-width': n(2.3 + (1 - open) * 0.7) },
  }
}

/** One brow: a thick tapered stroke that lifts with a raise and tips into a V with a furrow. */
function brow(r: Rig, side: 'L' | 'R') {
  const raise = side === 'L' ? r.browL : r.browR
  const dir = side === 'L' ? -1 : 1 // outward
  const ix = 120 + dir * 6.5 - dir * r.furrow * 2.5
  const ox = 120 + dir * 24.5
  const iy = 82.5 - raise * 7.5 + r.furrow * 6.5 - r.frown * 0.8
  const oy = 81.5 - raise * 9 - r.furrow * 2.5 + r.gloom * 1.5
  const ay = Math.min(iy, oy) - 3.5 - raise * 2.5 + r.furrow * 2.5
  const ax = 120 + dir * 16
  const d = `M${n(ix)} ${n(iy)}Q${n(ax)} ${n(ay)} ${n(ox)} ${n(oy)}`
  // Off the head: up and out, turning outward, a little bigger, on a bouncy spring.
  const f = r.fly
  const gx = dir * f * 30
  const gy = -f * 50
  const cx = 120 + dir * 15
  const transform = `translate(${n(gx)} ${n(gy)}) rotate(${n(dir * f * 16)} ${cx} 80) translate(${cx} 80) scale(${n(1 + f * 0.35)}) translate(${-cx} -80)`
  return { g: { transform }, path: { d } }
}

/** The mouth: wide and elastic. The upper lip barely moves; the lower lip falls with the jaw. */
function mouth(r: Rig) {
  const cx = MOUTH.x + r.shiftX * 6
  const w = clamp(13.5 + r.smile * 8 + r.rage * 5 + r.loud * 3 + r.open * 2.5 + r.laugh * 3 - r.pucker * 8, 5, 30)
  // Rage pulls the corners down and arches the upper lip: a square yell, not a laugh.
  const cy = MOUTH.y - r.smile * 6 + r.frown * 6 - r.loud * 1 + r.rage * 4
  // The upper lip's control point: below the corners in a smile (U), above them in a frown (n).
  // A pucker rounds an open mouth into an O: the upper lip arches up as well as the lower one down.
  const uc = cy + r.smile * 8 - r.frown * 8 - r.open * 2 - r.rage * 9 - r.pucker * r.open * 12
  const upperMid = (cy + uc) / 2
  // A smile opens into a crescent even with the jaw shut, so a grin shows teeth at thumbnail size.
  const gap = 0.4 + r.open * 14 + r.drop * 20 + r.laugh * 4 + r.pucker * 3 + r.smile * (1 - r.frown) * 4.5
  const low = Math.min(upperMid + gap, chinY(r) - 7)
  const lc = (low - 0.25 * cy) / 0.75
  const lx = cx - w
  const rx = cx + w
  // Both lips are cubics whose control points spread with a pucker, so an O is round rather than pointed.
  const uy = (upperMid - 0.25 * cy) / 0.75
  const ku = 0.5 + r.pucker * 0.5
  const kl = 0.85 + r.pucker * 0.3
  const d = `M${n(lx)} ${n(cy)}C${n(cx - w * ku)} ${n(uy)} ${n(cx + w * ku)} ${n(uy)} ${n(rx)} ${n(cy)}C${n(cx + w * kl)} ${n(lc)} ${n(cx - w * kl)} ${n(lc)} ${n(lx)} ${n(cy)}Z`
  // Teeth: a band under the upper lip, smaller in an O; the lower row shows when the mouth is clenched wide (rage,
  // a yell).
  const th = 4.6 * (1 - r.pucker * 0.55)
  const teethTop = `M${n(lx - 2)} ${n(cy - 4)}Q${n(cx)} ${n(uc - 4)} ${n(rx + 2)} ${n(cy - 4)}L${n(rx + 2)} ${n(cy + th)}Q${n(cx)} ${n(uc + th * 2)} ${n(lx - 2)} ${n(cy + th)}Z`
  const tb = low - 4.2
  const teethBottom = `M${n(lx)} ${n(tb + 6)}L${n(lx)} ${n(cy + 2)}Q${n(cx)} ${n(tb * 2 - cy - 2)} ${n(rx)} ${n(cy + 2)}L${n(rx)} ${n(tb + 6)}Z`
  const tongueRy = 2.6 + r.open * 3.5 + r.drop * 5
  const crease = clamp(r.smile * 1.2 - r.open * 0.3, 0, 1)
  const creases =
    `M${n(lx - 1.5)} ${n(cy - 4.5)}Q${n(lx - 4.5)} ${n(cy)} ${n(lx - 1)} ${n(cy + 4)}` +
    `M${n(rx + 1.5)} ${n(cy - 4.5)}Q${n(rx + 4.5)} ${n(cy)} ${n(rx + 1)} ${n(cy + 4)}`
  return {
    mouth: { d },
    clip: { d },
    teethTop: { d: teethTop },
    teethBottom: { d: teethBottom, opacity: n(clamp(r.rage * 1.4 + r.loud - 0.2, 0, 1)) },
    tongue: { cx: n(cx), cy: n(low - tongueRy * 0.55), rx: n(w * 0.55), ry: n(tongueRy) },
    creases: { d: creases, opacity: n(crease * 0.8) },
  }
}

/** Steam from the ears in a rage: four puffs rising and fading in turn. */
function steam(r: Rig, t: number, i: number) {
  const side = i % 2 === 0 ? -1 : 1
  const phase = (t * 0.9 + i * 0.27) % 1
  const x = 120 + side * (44 + phase * 12)
  const y = 78 - phase * 30
  const a = clamp((r.rage - 0.55) * 2.5, 0, 1)
  return { transform: `translate(${n(x)} ${n(y)}) scale(${n(5 + phase * 7)})`, opacity: n(a * (1 - phase * 0.85)) }
}

/** Tears of laughter arcing off the outer eye corners. */
function tear(r: Rig, t: number, side: 'L' | 'R') {
  const dir = side === 'L' ? -1 : 1
  const phase = (t * 1.6 + (side === 'L' ? 0 : 0.5)) % 1
  const x = dir * (4 + phase * 12)
  const y = -6 * Math.sin(phase * Math.PI) + phase * 10
  const a = clamp((r.laugh - 0.4) * 2, 0, 1) * (1 - phase)
  return { transform: `translate(${n(x)} ${n(y)})`, opacity: n(a) }
}

type PaintOptions = { still?: boolean }

/** Every moving part's attributes. `still` drops the rattles and bounces (reduced motion; screenshots keep them). */
export function paint(r: Rig, t: number, opts: PaintOptions = {}): Paint {
  const live = opts.still ? 0 : 1
  const shakeX = live * r.shake * 2.2 * Math.sin(t * 71) * Math.cos(t * 23)
  const shakeR = live * r.shake * 1.6 * Math.sin(t * 53)
  const bounce = live * r.laugh * -2.6 * Math.abs(Math.sin(t * Math.PI * 3.6))
  const yawU = clamp(r.yaw / 45, -1, 1)
  const pitchU = clamp(r.pitch / 30, -1, 1)
  const away = 1 - clamp(r.present, -0.2, 1.2)
  const sc = 1 + r.lean * 0.15
  const hx = yawU * 4 + shakeX
  const hy = r.lean * 7 + bounce + pitchU * 2
  const roll = r.roll + r.slump * 4 + shakeR
  const L = eye(r, 'L')
  const R = eye(r, 'R')
  const bl = brow(r, 'L')
  const br = brow(r, 'R')
  const m = mouth(r)
  const c = chinY(r)
  // A warm tint for frustration; past half a rage the red rises up the face like a thermometer.
  const flushTop = c - Math.max(0, (r.rage - 0.4) / 0.6) * 110
  const veinPulse = 1 + 0.12 * Math.sin(t * 12) * live
  return {
    // Left empty, the swivel chair turns slowly on its stem.
    chair: { transform: `translate(120 0) scale(${n(1 - away * (0.07 + 0.05 * Math.sin(t * 1.1) * live))} 1) translate(-120 0)` },
    who: {
      transform: `translate(${n(away * 200)} ${n(r.slump * 13)})`,
      // Gone entirely once off the frame, so nothing of him can peek in at a wide window's edge.
      visibility: r.present < 0.02 ? 'hidden' : 'visible',
    },
    head: {
      transform: `translate(${n(hx)} ${n(hy)}) rotate(${n(roll)} ${PIVOT.x} ${PIVOT.y}) translate(${PIVOT.x} ${PIVOT.y}) scale(${n(sc)}) translate(${-PIVOT.x} ${-PIVOT.y})`,
    },
    face: { d: facePath(r) },
    'face-clip': { d: facePath(r) },
    tint: { opacity: n(clamp(r.rage * 0.5, 0, 0.5)) },
    flush: { y: n(flushTop), height: n(Math.max(0, 210 - flushTop)), opacity: n(clamp((r.rage - 0.4) * 2, 0, 0.92)) },
    features: { transform: `translate(${n(yawU * 9)} ${n(pitchU * 6)})` },
    nose: { transform: `translate(${n(yawU * 4)} ${n(pitchU * 1.5)})` },
    hair: { transform: `translate(${n(yawU * 2.5)} ${n(pitchU * 1.5)})` },
    blush: { opacity: n(clamp(r.blush + r.rage * 0.2, 0, 1) * 0.6) },
    bags: { opacity: n(r.gloom * 0.6) },
    'eyeL-white': L.white,
    'eyeL-clip': L.clip,
    'eyeL-pupil': L.pupil,
    'eyeL-cap': L.cap,
    'eyeL-cheek': L.cheek,
    'eyeL-lid': L.lid,
    'eyeR-white': R.white,
    'eyeR-clip': R.clip,
    'eyeR-pupil': R.pupil,
    'eyeR-cap': R.cap,
    'eyeR-cheek': R.cheek,
    'eyeR-lid': R.lid,
    'browL-g': bl.g,
    browL: bl.path,
    'browR-g': br.g,
    browR: br.path,
    popL: { opacity: n(clamp((r.fly - 0.35) * 2, 0, 1)) },
    popR: { opacity: n(clamp((r.fly - 0.35) * 2, 0, 1)) },
    mouth: m.mouth,
    'mouth-line': m.mouth,
    'mouth-clip': m.clip,
    'teeth-top': m.teethTop,
    'teeth-bottom': m.teethBottom,
    tongue: m.tongue,
    creases: m.creases,
    vein: {
      opacity: n(clamp((r.rage - 0.35) * 2.2, 0, 1)),
      transform: `translate(152 54) scale(${n(veinPulse)})`,
    },
    steam0: steam(r, t, 0),
    steam1: steam(r, t, 1),
    steam2: steam(r, t, 2),
    steam3: steam(r, t, 3),
    tearL: tear(r, t, 'L'),
    tearR: tear(r, t, 'R'),
    shout: { opacity: n(clamp(r.loud, 0, 1)), transform: `translate(0 ${n(-live * Math.abs(Math.sin(t * 20)) * 1.5)})` },
  }
}

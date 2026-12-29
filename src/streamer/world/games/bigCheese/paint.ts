import { atIn, FLOATS, hex, rod, Sink, stamp, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe, metal, red, white } from '../../../roll/props/kit'
import { COATS } from '../../isle/coats'
import { fallIn } from '../../isle/sky'
import { marked, pointer } from '../../places/plate/pointer'
import { say } from '../../ride'
import { heightAt } from '../../solid'
import { fir } from '../../things'
import { STUFF, type Eye, type Shot, type State, type World } from '../../types'

// The island gets its colours while its maker works on it. What nobody has tested yet is a grey plan, and the arrow floats over
// it, puts a tree somewhere else and draws frames round nothing. A stamp: it comes with a bucket, tips it over the middle of the
// place, and the colour runs outward. The autopilot falls out of the sky to be there.

export interface Paint {
  /** How far each place is finished in the picture; null until the stream has said it once. */
  shown: Record<string, number> | null
  /** `here`: whoever is to see it stands there by now. */
  now: { place: string; tick: number; here: boolean } | null
}
/** `fresh`: a place that has got its colour since he was last here, and into which he is falling now. It is still grey, and the bucket comes when he has landed. */
export const unpainted = (fresh?: string, s?: State): Paint =>
  fresh ? { shown: { ...s!.finish, [fresh]: 0 }, now: { place: fresh, tick: s!.tick, here: false } } : { shown: null, now: null }

/** Ticks: it comes, tips, the colour runs, it stays a moment. */
const T = { comes: 70, tips: 40, runs: 250, stays: 80 } as const
/** The order in which they get their colour. */
const ORDER = ['plate', 'trail', 'rally', 'coast', 'flips', 'exit', 'heap']
const ALL = T.comes + T.tips + T.runs + T.stays
/** How high it hangs: lower where he stands near, so that he and the bucket are in one picture. */
const high = (w: World, id: string, m: V3): number => {
  const at = seat(w, id) ?? m
  return Math.max(8, Math.min(20, Math.hypot(at[0] - m[0], at[2] - m[2]) * 0.34))
}

const middle = (w: World, id: string): V3 | null => {
  const p = w.map.places.find((q) => q.id === id)
  if (!p) return null
  const { x, z } = p.rx ? p : { x: 0, z: 0 }
  return [x, Math.max(w.solid.under(x, 200, z)?.y ?? 0, heightAt(w.land, x, z) || 0, 0), z]
}

/** From where one sees it best: where its postcard is taken. */
const seat = (w: World, id: string): V3 | null => (w.spots[`${id}.view`] ?? w.spots[`${id}.gate`])?.at ?? null

export function step(p: Paint, s: State, w: World): void {
  if (!s.finish) return
  if (!p.shown) p.shown = { ...s.finish }
  const { shown } = p
  if (!p.now) {
    const place = Object.keys(s.finish).find((id) => id !== 'ring' && (s.finish![id] ?? 1) > (shown[id] ?? 1) + 0.01 && middle(w, id))
    if (!place) {
      Object.assign(shown, s.finish)
      return
    }
    // Whoever has him in his hands lets him go first.
    if (s.auto && s.held && s.held !== 'sky') return
    p.now = { place, tick: s.tick, here: false }
    const from = seat(w, place)
    if (s.auto && from) fallIn(s, from[0], from[2])
    return
  }
  const { now } = p
  // It waits until he is there to see it.
  if (!now.here) {
    if (s.held === 'sky' || (s.auto && s.fall)) return
    Object.assign(now, { here: true, tick: s.tick })
  }
  const age = s.tick - now.tick
  if (age === 1 && s.auto) s.act = { kind: 'lookUp', tick: s.tick, at: middle(w, now.place) ?? undefined }
  if (age === T.comes + T.tips) say(s, 'splash', 4, middle(w, now.place) ?? s.ride.at, 1, 'paint')
  const u = Math.max(0, Math.min(1, (age - T.comes - T.tips) / T.runs))
  shown[now.place] = Math.max(shown[now.place] ?? 0, u)
  if (age < ALL) return
  if (s.act?.kind === 'lookUp') s.act = null
  Object.assign(shown, { [now.place]: 1, ring: s.finish.ring ?? 1 })
  p.now = null
}
/** While he falls out of the sky for it: over which point. */
export function towards(p: Paint, s: State, w: World): V3 | null {
  return p.now && !p.now.here && s.held === 'sky' ? seat(w, p.now.place) : null
}
/** Whoever rolls by himself stands and looks. */
export const watches = (p: Paint, s: State): boolean => !!p.now?.here && !!s.auto && !s.held && !s.fall

export function eye(p: Paint, s: State, w: World, own: Eye): Eye | null {
  if (!watches(p, s)) return null
  const m = middle(w, p.now!.place)
  if (!m) return null
  const age = s.tick - p.now!.tick
  const u = ((k: number) => k * k * (3 - 2 * k))(Math.max(0, Math.min(1, age / 60, (ALL - age) / 50)))
  const [dx, dz] = [s.ride.at[0] - m[0], s.ride.at[2] - m[2]]
  const l = Math.hypot(dx, dz) || 1
  const at: V3 = [s.ride.at[0] + (dx / l) * 11 - (dz / l) * 4.5, s.ride.at[1] + 4.4, s.ride.at[2] + (dz / l) * 11 + (dx / l) * 4.5]
  const aim: V3 = [m[0], m[1] + high(w, p.now!.place, m) * 0.42, m[2]]
  const mix = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]
  return { ...own, at: mix(own.at, at), aim: mix(own.aim, aim), up: [0, 1, 0], on: s.ride.at }
}

let tree: Sink | null = null
function made(): Sink {
  const s = new Sink()
  fir.draw(s)
  return s
}

function bucket(s: Sink, f: Frame, paint: RGB, full: number): void {
  lathe(s, f, [[-3, 0], [-3, 1.9], [2.9, 2.75], [3.05, 2.95, red], [3.2, 2.75], [3, 2.6], [-2.7, 1.8]], white, 18, STUFF.gloss)
  lathe(s, f, [[-1.6, 2.13], [1.2, 2.56]], paint, 18, STUFF.gloss, 'none')
  if (full > 0.02) lathe(s, f, [[-2.4 + 4.6 * full, 2.45], [-2.35 + 4.6 * full, 0]], paint, 18, STUFF.gloss)
  // Its handle, half round over the top.
  for (let i = 0; i < 8; i++) {
    const p = (k: number): V3 => atIn(f, [0, 3 + Math.sin((k / 8) * Math.PI) * 2.6, Math.cos((k / 8) * Math.PI) * 2.9])
    rod(s, p(i), p(i + 1), 0.13, metal, STUFF.metal, 5)
  }
}

export function draw(p: Paint, sink: Sink, s: State, w: World, shot: Shot): void {
  const from = sink.n
  drawn(p, sink, s, w, shot)
  // The arrow is no part of the plan: it has its colours before anything else has.
  if (p.now || !carries(s)) for (let i = from + 9; i < sink.n; i += FLOATS) sink.data[i] = sink.data[i] === STUFF.flat ? STUFF.cloud + 1 : STUFF.cloud
}
/** Whoever comes by goes under it, and so does the eye behind him: so much higher it holds what it has. */
function lets(s: State, { at: [ex, , ez] }: Shot, x: number, z: number): number {
  const [hx, , hz] = s.ride.at
  // From the eye to him, and as far again before him.
  const [dx, dz] = [(hx - ex) * 2, (hz - ez) * 2]
  const k = Math.max(0, Math.min(1, ((x - ex) * dx + (z - ez) * dz) / (dx * dx + dz * dz || 1)))
  const u = Math.max(0, Math.min(1, (16 - Math.hypot(x - ex - dx * k, z - ez - dz * k)) / 9))
  return 15 * u * u * (3 - 2 * u)
}
const carries = (s: State): boolean => Math.floor(s.tick / 420) % 2 === 1
function drawn(p: Paint, sink: Sink, s: State, w: World, shot: Shot): void {
  const t = s.tick / 60
  if (p.now) {
    const m = middle(w, p.now.place)
    const age = s.tick - p.now.tick
    if (!m || !p.now.here) return
    const paint = COATS[p.now.place] ?? hex(0xffc73a)
    const u = Math.min(1, age / T.comes)
    const ease = 1 - (1 - u) ** 3
    const away = Math.max(0, (age - T.comes - T.tips - 130) / 90)
    const at: V3 = [m[0] + (1 - ease) * 60, m[1] + high(w, p.now.place, m) + (1 - ease) * 34 + Math.sin(t * 2.1) * 0.5 + away * away * 40, m[2] + (1 - ease) * 20 + away * 12]
    const tip = Math.max(0, Math.min(1, (age - T.comes) / T.tips))
    const over = tip * tip * (3 - 2 * tip) * 2.35
    const full = 1 - Math.max(0, Math.min(1, (age - T.comes - T.tips * 0.6) / 90))
    const f = turned(at, Math.atan2(-(shot.at[2] - at[2]), shot.at[0] - at[0]) + Math.PI / 2, 0, -over)
    bucket(sink, f, paint, full)
    pointer(sink, atIn(f, [0, 5.4, 0]), shot, { size: 1.9, press: u >= 1 && away === 0 ? 1 : 0 })
    // What comes out: a tongue of it, down to the ground, and there a crown.
    const pours = age - T.comes - T.tips * 0.6
    if (pours > 0 && pours < 110) {
      const from = atIn(f, [2.6, 3, 0])
      const falls = Math.min(1, pours / 24), ends = Math.max(0, (pours - 80) / 30)
      const drop = from[1] - m[1]
      for (let i = 0; i < 9; i++) {
        const [a, b] = [ends + (falls - ends) * (i / 9), ends + (falls - ends) * ((i + 1) / 9)]
        const q = (k: number): V3 => [from[0] + Math.sin(k * 5 + t * 3) * 0.3, from[1] - drop * k * k, from[2] + Math.cos(k * 4 + t * 2) * 0.3]
        if (b > a) rod(sink, q(a), q(b), 1.25 - 0.3 * Math.sin(i * 1.9 + t * 6) * 0.5, paint, STUFF.gloss, 9)
      }
      if (falls >= 1) for (let i = 0; i < 16; i++) {
        const v = ((pours * 0.045 + i * 0.37) % 1)
        const a = i * 2.4
        const r = 1.5 + v * 8
        const o: V3 = [from[0] + Math.cos(a) * r, m[1] + 0.4 + 5.5 * v * (1 - v) * (1 + (i % 3) * 0.4), from[2] + Math.sin(a) * r]
        lathe(sink, turned(o, a), [[-0.4, 0], [0, 0.42 * (1 - v * 0.6)], [0.4, 0]], paint, 7, STUFF.gloss)
      }
    }
    return
  }
  if (!p.shown) return
  // Nobody has pressed Publish here yet. It is still thinking.
  const id = ORDER.find((q) => (p.shown![q] ?? 1) < 0.5)
  const grey = w.map.places.find((q) => q.id === id)
  if (!grey) return
  const m: V3 = grey.rx ? [grey.x, 0, grey.z] : [60, 0, 60]
  const slow = Math.floor(s.tick / 420), u = Math.min(1, (t / 7 - slow) * 2.2)
  const k = u * u * (3 - 2 * u)
  const spot = (n: number): V3 => {
    const a = n * 2.399
    const [x, z] = [m[0] + Math.cos(a) * 22, m[2] + Math.sin(a) * 18]
    return [x, Math.max(heightAt(w.land, x, z) || 0, 0), z]
  }
  const [a, b] = [spot(slow), spot(slow + 1)]
  if (Math.hypot(a[0] - shot.at[0], a[2] - shot.at[2]) > 260) return
  const [x, z] = [a[0] + (b[0] - a[0]) * k, a[2] + (b[2] - a[2]) * k]
  const ground = Math.max(heightAt(w.land, x, z) || 0, 0)
  const up = 3.5 * Math.sin(Math.min(1, u) * Math.PI) + 0.25 * Math.sin(t * 2) + lets(s, shot, x, z)
  if (carries(s)) stamp(sink, (tree ??= made()), turned([x, ground + Math.max(0, up), z], 0.3))
  else marked(sink, turned([x, ground + 4.4 + up, z], 0.3), [3 + 2 * k, 4.2, 3], t, undefined, 0.14)
  pointer(sink, [x + 2, ground + 7.5 + up, z], shot, { size: 1.8, press: u < 1 ? 1 : 0 })
}

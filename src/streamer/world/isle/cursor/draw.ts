import { add, clamp, cross, dot, hex, mix3, mul, sub, turned, unit, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { kept, uncut } from '../../draw/kept'
import { FLOORS, heightAt } from '../../solid'
import { STUFF, type Shot, type State, type World } from '../../types'
import { marked } from '../../places/plate/pointer'
import { flap, folderGate } from '../folder'
import { SKY } from '../sky'
import { topOf } from '../tower'
import { arrow, arrowFrame, arrowIn, ease, SHAPE, shadowOn, TALL, type ArrowLook } from './arrow'
import { aboard, cutOf } from './boxes'
import { actOf, FOLDS } from './chase'
import { deckShadow, drawDeck, type Deck } from './deck'
import { drawGlass } from './glass'
import { holding, pageBar, runway } from './grip'
import { pressed } from './hand'
import { drawMenu, drawTag } from './menu'
import { aloneHigh, NOTICE } from './plays'
import { ants, drawRim } from './rim'
import { CURSOR, flat, secs, type Cursor, type Play } from './state'
import { beforeIt, drawThing, KINDS } from './things'

// All of it that one sees, but what the painter does with the boxes themselves (draw/cuts.ts).

const blue: RGB = hex(0x1b5cff), white: RGB = [1, 1, 1]

/** The height of the ground under a mark, bridges and all. */
const heights = (w: World, near: number) => (x: number, z: number): number => w.solid.under(x, near + 3, z)?.y ?? heightAt(w.land, x, z)

/** A flat ring that lies on the ground. */
export function onGround(s: Sink, w: World, o: V3, r: number, wide: number, c: RGB, n = 40, up = 0.07, stuff: number = STUFF.arrow): void {
  if (r <= 0) return
  const y = heights(w, o[1])
  const inner = Math.max(0, r - wide)
  const p = (i: number, k: number): V3 => {
    const a = (i / n) * Math.PI * 2, x = o[0] + Math.cos(a) * k, z = o[2] + Math.sin(a) * k
    return [x, y(x, z) + up, z]
  }
  for (let i = 0; i < n; i++) s.quad(p(i, inner), p(i, r), p(i + 1, r), p(i + 1, inner), [0, 1, 0], c, stuff)
}
/** A dark patch: the shadow of what hangs over it, straight under it, where it will come down. */
function patch(s: Sink, w: World, o: V3, r: number): void {
  if (r < 0.05) return
  const { land } = w
  const g = Math.round((o[2] + land.half) / land.cell) * land.side + Math.round((o[0] + land.half) / land.cell)
  const tint: RGB = FLOORS[land.floor[g]!] === 'road' ? hex(0x23222e) : mul([land.tint[g * 3]!, land.tint[g * 3 + 1]!, land.tint[g * 3 + 2]!], 0.42)
  for (let i = 0; i < 4; i++) onGround(s, w, o, (r * (4 - i)) / 4, r / 4 + 0.01, tint, 28, 0.05, STUFF.cutting)
}

export function drawCursor(me: Cursor, sink: Sink, s: State, w: World, shot: Shot): void {
  const t = s.tick / 60
  const holes = (s.cuts ?? []).filter((c) => c.gone && !c.thing)
  for (const b of me.boxes) {
    const c = cutOf(s, b.id)
    if (!c || Math.hypot(c.at[0] - shot.at[0], c.at[2] - shot.at[2]) > 260) continue
    if (c.gone && !b.thing) drawRim(sink, w, c, false, holes)
    if (c.moved && !b.thing) drawRim(sink, w, c, true)
    if (c.blue > 0 && (!b.thing || b.slim)) uncut(sink, () => ants(sink, w, c, t, shot.at, b.slim ? 0.05 : 0.075, b.is === 'carried' && aboard(s, b.id)))
  }
  for (const d of me.things) {
    if (d.is === 'held' || d.is === 'falls') patch(sink, w, d.at, shadowOf(me, s, d.is === 'falls' ? 1 : clamp((t - d.tick / 60 - 0.4) / NOTICE.drop), KINDS[d.kind]!.half, d.size))
    kept(sink, () => drawThing(sink, s, w, d))
  }
  const { play } = me
  if (play?.kind === 'click') circles(sink, w, play.at, secs(s, play.since))
  if (s.held === SKY && me.sunk) sheet(sink, s, me)
  const { chase } = me
  let stuck = false
  if (chase && actOf(chase) === 'over') shadowOn(sink, me.at, heights(w, s.ride.at[1] + 2), shot, 1.25)
  if (chase?.folder) {
    // It unfolds out of the ground.
    const { at, yaw, shut, open } = chase.folder, up = ease(secs(s, chase.tick) / 0.35) || (shut ? 1 : 0)
    const f = turned(at, yaw), g = { ...f, y: mul(f.y, shut ? 1 : Math.max(0.02, up)) }
    folderGate(sink, g)
    const k = secs(s, shut), hit = Math.max(0, k - FOLDS.hits)
    if (up >= 1 || shut) flap(sink, f, !shut ? 0 : open ? 1 - ease(secs(s, open) / 0.3) : clamp(k / FOLDS.flap) ** 2 - (hit ? 0.12 * Math.exp(-hit * 5) * Math.cos(hit * 26) : 0))
    // It has come at full speed, and is stuck in it: its point looks out on this side.
    stuck = !!shut && !open
    if (stuck && k > 0.2) {
      // Askew, so that one sees its face and not its edge; most of it is still behind the flap.
      const far = hit ? 2.5 - 0.5 * clamp((hit - 1.4) / 0.4) + 0.16 * Math.sin(hit * 31) * Math.exp(-hit * 2) : -26 + 28.5 * clamp((k - 0.2) / (FOLDS.hits - 0.2)) ** 2
      const wag = hit ? 0.2 * Math.sin(hit * 24) * Math.exp(-hit * 2.2) + (hit > 1.3 ? 0.07 * Math.sin(hit * 40) : 0) : 0
      const y = unit(add(add(mul(f.x, 0.62), f.z, -0.55 + wag), f.y, -0.3 + wag)), tip = add(add(add(at, f.x, far - 0.95), f.z, -0.9), f.y, 2.7)
      const eye = sub(shot.at, tip), face = unit(add(eye, y, -dot(eye, y)))
      arrowIn(sink, { o: tip, x: face, y, z: cross(face, y) }, { press: 0 })
    }
  }
  if (me.menu) drawMenu(sink, s, me.menu)
  // He alone is marked, his hats and all: it grows down from its hand.
  if (play?.kind === 'fetch' && s.held === CURSOR) {
    const { at, yaw } = s.ride, u = ease((secs(s, play.since) - 0.24) / 0.26), high = aloneHigh(s) / 2
    marked(sink, turned([at[0], at[1] + high * (2 - u), at[2]], yaw), [1.5 * u, high * u, 1.3 * u], t, blue)
  }
  if (me.tag && !s.fall) {
    const [x, , z] = s.ride.at
    drawTag(sink, [x, topOf(s).o[1] + 0.9 + (s.load?.tall ?? 0), z], shot.at, me.tag.text, secs(s, me.tag.tick), TAG)
  }
  if (play?.kind === 'scroll') return uncut(sink, () => pulls(me, sink, s, w, shot, play))
  if (me.glass) drawGlass(sink, s, me)
  else if (me.hand?.deck) lying(sink, w, me.hand.deck)
  else if (me.here > 0 && !stuck) {
    const { tip, look } = seen(me, s, shot)
    arrow(sink, tip, shot, look)
  }
}
/** It holds the handle from the left: from the other side most of it would be out of the picture. */
const HOLDS = -0.95
/** The scroll bar at the edge of the picture, it with its handle, and on the ground where that will run. */
function pulls(me: Cursor, sink: Sink, s: State, w: World, shot: Shot, play: Play): void {
  const t = secs(s, play.since)
  runway(sink, w, s, play, t)
  const { tip, long } = pageBar(sink, shot, t), k = holding(t), own = seen(me, s, shot)
  // Away it was: it comes in at the edge, as a pointer does.
  const right = unit(cross(shot.up, sub(shot.at, shot.aim))), from = t < 1 ? play.spots?.[0] ?? add(tip, right, long * 1.6) : own.tip
  arrow(sink, mix3(from, tip, k), shot, { ...own.look, over: me.over + HOLDS * k, size: (own.look.size ?? 1) * (1 - k) + (long / TALL) * k })
}
/** Of the picture's height, the most it takes up: a pointer does not get larger because one comes closer. */
const MOST = 0.44
/** How far it keeps from him to both sides, in metres, when it is between him and whoever looks. */
const ROOM = 1.7
/** Where its point is in this picture, and how it looks there. It never stands between him and whoever looks: it makes way, as one moves a pointer off what one reads. */
export function seen(me: Cursor, s: State, shot: Shot): { tip: V3; look: ArrowLook } {
  const { play, chase } = me, at = before(me, shot)
  const look: ArrowLook = { over: me.over + shiver(me, s), press: pressed(me, s), size: me.hand?.size, flip: play?.kind === 'menu' && play.m ? ease((secs(s, play.since) - 0.35) / 0.25) : 0 }
  // In somebody else's hand it is where that is; and as it falls over him from behind it may frighten.
  if (me.hand || (chase && actOf(chase) === 'over')) return { tip: at, look }
  const ahead = unit(sub(shot.aim, shot.at)), high = 2 * Math.tan(shot.wide / 2), far = dot(sub(at, shot.at), ahead)
  if (far < 0.5) return { tip: at, look: { ...look, size: 0.01 } }
  look.size = Math.min(1, (MOST * high * far) / TALL)
  const him: V3 = s.fall?.him.at ?? [s.ride.at[0], s.ride.at[1] + 2, s.ride.at[2]], to = dot(sub(him, shot.at), ahead)
  const near = ease((to - far - 0.4) / 2)
  if (!near) return { tip: at, look }
  // All across the picture, a metre before the eye.
  const right = unit(cross(ahead, shot.up)), across = (p: V3): number => dot(sub(p, shot.at), right) / Math.max(0.5, dot(sub(p, shot.at), ahead))
  const f = arrowFrame(at, shot.at, look), all = SHAPE.map(([x, y]) => across(add(add(at, f.z, -x * look.size!), f.y, y * look.size!)))
  const [a, b, h, r] = [Math.min(...all), Math.max(...all), across(him), ROOM / to]
  if (a > h + r || b < h - r) return { tip: at, look }
  const [left, over] = [h - r - b, h + r - a]
  return { tip: add(at, right, (-left < over ? left : over) * far * near), look }
}
/** Its outline in the picture, in CSS pixels, and how far away it is: null if there is none. For look.check.ts. */
export function outline(me: Cursor, s: State, shot: Shot): { points: [number, number][]; far: number } | null {
  if (me.here < 1 || me.glass || me.hand || me.play?.kind === 'scroll' || (me.chase?.folder?.shut && !me.chase.folder.open)) return null
  const { tip, look } = seen(me, s, shot), f = arrowFrame(tip, shot.at, look), k = look.size ?? 1
  const points = SHAPE.map(([x, y]) => shot.see(add(add(tip, f.z, -x * k), f.y, y * k)))
  return points.some((p) => !p) ? null : { points: points.map((p) => [p!.x, p!.y]), far: shot.see(tip)!.far }
}
const dim: RGB = hex(0x23222e)
/** It lies on the air, and its shadow on whatever is under it: the farther down, the paler one sees it by itself. */
function lying(sink: Sink, w: World, d: Deck): void {
  drawDeck(sink, d)
  const under = heights(w, d.at[1] - 4)
  if (d.at[1] - under(d.at[0], d.at[2]) < 90) deckShadow(sink, d, under, dim)
}
/** Its point: what it has hold of hangs behind it, whoever looks from wherever. */
function before({ at, play, things }: Cursor, shot: Shot): V3 {
  const d = play?.kind === 'drop' ? things.at(-1) : undefined
  if (!d || flat(d.at, at) > 1) return at
  const to: V3 = [shot.at[0] - at[0], 0, shot.at[2] - at[2]], l = Math.hypot(to[0], to[2]) || 1
  return add(at, to, beforeIt(d) / l)
}
/** Seconds for which a new name hangs over him. */
export const TAG = 45
/** Somebody has squeaked at it. */
const shiver = (me: Cursor, s: State): number => {
  const t = secs(s, me.shy)
  return t < 0.9 ? Math.sin(t * 38) * 0.22 * Math.exp(-t * 4) : 0
}
const shadowOf = (_me: Cursor, _s: State, u: number, half: V3, size: number): number => ease(u) * Math.max(half[0], half[2], 1.6) * size * 1.15

/** Where is the pointer? Every desk has these circles that close in on it. */
function circles(sink: Sink, w: World, o: V3, t: number): void {
  const all = NOTICE.click
  if (t < 0.15 || t > all) return
  const u = (t - 0.15) / (all - 0.15)
  // Three times, faster each time.
  const k = u < 0.45 ? u / 0.45 : u < 0.78 ? (u - 0.45) / 0.33 : (u - 0.78) / 0.22
  for (const [i, c] of [[0, white], [1, blue]] as const) {
    const r = 7.5 * (1 - ease(k)) + i * 0.42
    onGround(sink, w, o, r + 0.42, 0.42, c, 48, 0.09)
  }
  onGround(sink, w, o, 0.55, 0.55, blue, 16, 0.08)
}

/** Out of nothing into the sky: a sheet of checks lies over it, with a square hole in it, and he falls through that. */
function sheet(sink: Sink, s: State, me: Cursor): void {
  const y = me.sunk!.out[1] + (me.chase ? 54 : 110), [x, , z] = s.fall?.him.at ?? me.sunk!.out
  const far = 420, r = 9
  const quad = (x0: number, z0: number, x1: number, z1: number): void =>
    sink.quad([x + x0, y, z + z0], [x + x0, y, z + z1], [x + x1, y, z + z1], [x + x1, y, z + z0], [0, 1, 0], white, STUFF.nothing)
  quad(-far, -far, far, -r)
  quad(-far, r, far, far)
  quad(-far, -r, -r, r)
  quad(r, -r, far, r)
}

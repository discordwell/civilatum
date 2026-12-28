// Falling is the show: off the front of the shelf towards whoever watches, off something silly, down onto a ledge, the
// wheel clanking after, and back on. No height is ever given back for free, and nothing is ever over.
import { CAR, LONG, RIVER, START, WAGON, alongAt, middleAt, placeAt, restAt, startOf } from './course'
import { countFall, floorUnder, note, rand, shelfUnder, wheelAt } from './state'
import { FALL, TICK } from './tuning'
import type { Body, RollInput, RollState } from './types'

const MOUSE = 0.5
const clamp = (x: number, lo: number, hi: number): number => (x < lo ? lo : x > hi ? hi : x)

/** Off it goes: it slipped, or the wheel came down too hard under it (it stays on that ledge), or
 * into the river, or over the front of a wheel that has hit something. */
export function throwOff(s: RollState, how: 'slip' | 'splat' | 'wet' | 'over'): void {
  const p = placeAt(s.s)
  const wet = how === 'wet'
  const w = { ...wheelAt(s), z: p.z + Math.max(0, s.off) }
  const way = Math.sign(s.lean || s.u || 1)
  const over = how === 'over'
  const vx = p.tx * (s.u * (over ? 1.1 : 0.75) + (wet ? 0 : way * 1.4))
  const out = over ? 0.2 : p.shelf === 0 || how === 'splat' ? 1 : FALL.out + FALL.outBySpeed * Math.abs(s.u)
  const mouse: Body = {
    x: w.x + p.tx * Math.sin(s.lean) * 1.3,
    y: w.y + Math.max(0.4, Math.cos(s.lean) * 1.3),
    z: w.z,
    vx,
    vy: wet ? 3 : over ? FALL.over : FALL.up,
    vz: wet ? 2.1 : out,
    a: 0,
    va: -Math.sign(vx || 1) * (7 + 3 * rand(s)),
  }
  const wheel: Body = {
    x: w.x,
    y: w.y,
    z: w.z,
    vx: p.tx * s.u * (over ? -0.35 : 0.8),
    vy: wet ? 1.5 : 2.2,
    vz: out * 0.3,
    a: s.turn * p.tx,
    va: s.u * p.tx,
  }
  Object.assign(s, {
    phase: 'fall',
    lean: 0,
    leanV: 0,
    worst: 0,
    held: null,
    waiting: null,
    ground: false,
    vy: 0,
    u: 0,
    fall: { t: 0, stage: 'tumble', since: 0, mouse, wheel, to: s.s, wheelFrom: wheel, onHead: false, bounces: 0, wet },
  })
}

function drop(s: RollState, b: Body, r: number, isMouse: boolean): boolean {
  b.vy -= FALL.gravity * TICK
  b.x += b.vx * TICK
  b.y += b.vy * TICK
  b.z = Math.min(b.z + b.vz * TICK, 0.9)
  b.a += b.va * TICK
  if (b.x < 0.8 || b.x > LONG - 0.8) {
    b.x = clamp(b.x, 0.8, LONG - 0.8)
    b.vx *= -0.5
  }
  const floor = floorUnder(b.x, b.z) + r
  if (b.y > floor || b.vy > 0) return false
  const hit = -b.vy
  b.y = floor
  const shelf = shelfUnder(b.z)
  const d = shelf % 2 === 0 ? b.x : LONG - b.x
  const inside = (a: number, c: number): boolean => d > a && d < c
  if (shelf === WAGON.shelf && inside(WAGON.from, WAGON.to) && hit > 2) {
    Object.assign(b, { vy: clamp(hit * 0.85, 6, 9), vz: 2.6, va: -b.va })
    if (isMouse) note(s, 'boing', 3, hit, b)
    return false
  }
  if (shelf === RIVER.shelf && inside(RIVER.from, RIVER.to)) {
    if (isMouse) s.fall!.wet = true
    note(s, 'splash', isMouse ? 3 : 1, hit, b)
    Object.assign(b, { vy: 3.6, vz: 2.6, vx: b.vx * 0.5 })
    return false
  }
  const car = shelf === CAR.shelf && inside(CAR.from, CAR.to) && floor - r > CAR.floor + 0.5
  if (hit > 1.4) {
    if (isMouse) {
      s.fall!.bounces++
      note(s, car ? 'honk' : 'bounce', car ? 3 : 1, hit, b)
    } else note(s, 'bounce', 1, hit * 0.6, b)
  }
  // Lying or rolling on the ground is no bounce.
  if (hit < 0.8) {
    b.vy = 0
    if (isMouse) b.vx *= 0.9
    return isMouse
  }
  Object.assign(b, {
    vy: hit * (car ? 0.6 : FALL.bounce),
    vx: b.vx * 0.62 + (rand(s) - 0.5) * hit * 0.16,
    vz: car ? 2.2 : b.vz * 0.3,
    va: b.va * 0.72,
  })
  return hit < FALL.rest && !car
}

/** Thrown from a to b in an arc. */
function toss(
  w: Body,
  a: { x: number; y: number; z: number },
  b: { x: number; y: number; z: number },
  u: number,
  high: number,
): void {
  w.x = a.x + (b.x - a.x) * u
  w.z = a.z + (b.z - a.z) * u
  w.y = a.y + (b.y - a.y) * u * u + high * 4 * u * (1 - u)
}

export function stepFall(s: RollState, input: RollInput): void {
  const f = s.fall!
  f.t += TICK
  f.since += TICK
  const { mouse: m, wheel: w } = f
  if (f.stage === 'tumble') {
    m.vx += input.move * FALL.steer * TICK
    const still = drop(s, m, MOUSE, true)
    // The wheel goes on alone for a moment, and then where the mouse went.
    if (f.t > FALL.alone) {
      w.vx += (clamp((m.x - w.x) * 5, -9, 9) - w.vx * 1.5) * TICK
      w.vz += (clamp((m.z - w.z) * 6, -9, 9) - w.vz * 1.5) * TICK
    }
    drop(s, w, 1, false)
    if (still || f.t > FALL.longest) {
      const shelf = shelfUnder(m.z)
      f.to = restAt(alongAt(shelf, clamp(m.x, 0, LONG)) ?? START + startOf(0))
      f.stage = 'dizzy'
      f.since = 0
      f.wheelFrom = { x: w.x, y: w.y, z: w.z }
      f.onHead = s.stood - (middleAt(f.to) - 1) > FALL.headAfter
      countFall(s, middleAt(f.to) - 1, m)
    }
    return
  }
  // The wheel comes after it, and then the mouse is on top again.
  const p = placeAt(f.to)
  const home = { x: p.x, y: middleAt(f.to), z: p.z }
  if (f.stage === 'dizzy') {
    m.y = floorUnder(m.x, m.z) + MOUSE
    m.a *= 1 - 12 * TICK
    const head = { x: m.x, y: m.y + 1.75, z: m.z + 0.1 }
    const first = f.onHead ? FALL.head : 0
    const was = w.x
    if (f.since < first) toss(w, f.wheelFrom, head, f.since / first, 1.6)
    else {
      if (f.onHead && f.since - TICK < first) {
        s.dents++
        note(s, 'bonk', 3, 9, m)
      }
      toss(w, f.onHead ? head : f.wheelFrom, home, Math.min(1, (f.since - first) / FALL.dizzy), 0.9)
    }
    w.a += w.x - was
    if (f.since < first + FALL.dizzy) return
    note(s, 'bounce', 1, 4, w)
    f.stage = 'mount'
    f.since = 0
    note(s, 'mount', 1, 0, m)
    return
  }
  const u = Math.min(1, f.since / FALL.mount)
  m.x += (p.x - m.x) * u * 0.4
  m.z += (p.z - m.z) * u * 0.4
  m.y = home.y - 1 + MOUSE + (2.3 - MOUSE) * Math.sin((u * Math.PI) / 2) + 0.7 * Math.sin(u * Math.PI)
  m.a = 0
  if (u < 1) return
  Object.assign(s, {
    phase: 'ride',
    s: f.to,
    y: home.y,
    u: 0,
    vy: 0,
    ground: true,
    off: 0,
    turn: w.a * p.tx,
    turnV: 0,
    lean: 0,
    leanV: 0,
    look: 1,
    helped: 1.2,
    fall: null,
    height: home.y - 1,
  })
}

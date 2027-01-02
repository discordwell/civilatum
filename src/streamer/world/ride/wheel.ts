import type { Input, State, V3, Wheel, World } from '../types'
import { windAt } from './air'
import type { Near } from './bodies'
import { blink, delight, dtOf, snap } from './body'
import { roll } from './dice'
import { beginFall } from './fall'
import { ebb, flow, flowing, gentle } from './flow'
import { groundAt } from './ground'
import { catches } from './hang'
import { beats, fly, inAir, jump, rises } from './leap'
import { say } from './moments'
import { onward } from './onward'
import { turnsOut } from './pen'
import { mount } from './rails'
import { rest, upOf } from './rest'
import type { Rest } from './rest'
import { handOf, steer } from './steer'
import { BEND, DRIVE, DT, FEEL, FLOOR, FLOW, G, KIND, LEAN, SAVE, SEA, SKID, TURN, WHEEL, WIND, byV, clamp, wrap } from './tuning'
import type { Feel } from './tuning'
import { against, keepOver } from './walls'
import { climbOut, drift, spilled, swim } from './water'

// The cheese under him. It leans the way his weight goes and turns the way it leans; speed holds it up. Everything that
// happens to him begins here: with a key, or with the ground. Leaving the ground and coming back to it is in leap.ts.

export type Key = Required<Input>
export const feel = (s: State): Feel => s.feel ?? FEEL
export const gravity = (s: State): number => G * (s.odd?.g ?? 1)

/** What sits on top of him, 0 to 1.3: hats and whoever rides along. It makes him slower, and the wobble slower with a longer warning. */
export const heavy = (s: State): number => Math.min(1.3, (s.hats.length * 0.7 + (s.load?.weight ?? 0) * 1.4 + (s.load?.bulk ?? s.load?.tall ?? 0) * 0.6) / 14) + (s.carry?.heavy ?? 0)

/** The lean past which it goes over by itself, at this speed. */
export const edgeOf = (s: State, r: Wheel): number => (byV(LEAN.edge, r.v) * (1 - 0.18 * r.wet) * (1 - 0.12 * heavy(s))) / Math.sqrt(feel(s).wobble)

/** Something shoves him: sideways to the right, in radians a second of lean, and leaves him so much of his speed. */
export function knock(_s: State, r: Wheel, side: number, keep = 1): void {
  r.leanV += side
  r.v *= keep
}

export function stepWheel(w: World, s: State, r: Wheel, hand: Key, near: readonly Near[]): void {
  const dt = dtOf(r)
  let key = hand
  r.yaw = wrap(r.yaw - r.nudge * dt)
  r.nudge *= 0.88
  r.shift += (key.lean - r.shift) * (1 - Math.exp(-dt / (LEAN.shift * feel(s).weight)))
  if (r.help > 0) r.help--
  ebb(s, r)
  const here = r.air ? null : rest(w, near, r.at[0], r.at[1], r.at[2], r.yaw, { radius: r.radius })
  const floats = !r.air && r.wet > 0.4 && (!here || here.y < r.at[1] - 0.12)
  const own = w.map.edge ? onward(w, s, r, key, floats ? null : here, near) : null
  if (own) key = own.key
  if (floats) onGround(w, s, r, key, AFLOAT, near)
  else if (here) onGround(w, s, r, key, here, near, own?.turn)
  else inAir(w, s, r, key)
  if (s.fall || s.hang) return
  if (!s.odd?.noJump) jump(w, s, r, key, floats ? AFLOAT : here)
  const before = r.at
  travel(w, s, r, key, floats ? AFLOAT : here)
  const blocked = against(w, s, r, near, here?.who ? carries(here.who, r.at) : r.air ? r.carried : null)
  if (s.fall) return
  // A bank he does not get up is as good as a cliff.
  const steep = !!here && Math.hypot(here.slope, here.cross) > TURN.steep && here.slope > 0.3 && r.v < 2
  if (r.wet > 0.4 || r.cliff) climbOut(w, s, r, near, key, blocked || r.stuck > 50 || steep)
  if (r.air) fly(w, s, r, near, before[1])
  else follow(w, s, r, near, floats ? null : here)
  if (s.fall || s.hang) return
  keepOver(w, r, before, s.cuts)
  mount(w, s, r)
  // He pushes and pushes and gets nowhere, or up and back down on one spot: safe.ts takes him out of there.
  const far = r.rub ? Math.hypot(r.at[0] - r.rub[0], r.at[2] - r.rub[1]) : Infinity
  r.won = (r.won ?? 0) + r.v * Math.sign(key.drive) * DT
  // Whoever holds S on a slope where S holds him stands there because he wants to, and so does he who stands before what stops him: they had been set back every four and a half seconds (an agent, 2027-01-01).
  const holds = (!!w.map.edge && key.drive < 0 && !r.wet && !r.cliff && !!here && Math.abs(r.v) < 0.3) || (r.stop !== undefined && s.tick - r.stop < 8)
  if (key.drive === 0 || holds || key.drive * (r.drove ?? 0) < 0 || far > 5 || (far > 1.3 && r.won > 1.3)) {
    r.rub = [r.at[0], r.at[2]]
    r.stuck = r.won = 0
  } else r.stuck++
  r.drove = key.drive
  if (own || r.vain) inVain(s, r, hand)
  if (w.map.edge) pent(s, r, hand)
  if (!w.map.edge) turnsOut(w, s, r, near, key.drive > 0 && Math.abs(key.lean) < 0.1 && !key.jump, blocked, handOf(key.lean))
}

/** Ticks, and metres in which he has been all that time. */
const VAIN = { ticks: 60 * 7, far: 6 } as const
/**
 * Somebody steers only a little, as a thumb does on glass: for a moment he goes along what stands in his way by himself, then the hand has him again and he pushes against it once more. Each of that had begun the count anew, and before the
 * bridge over the brook twelve of sixty stood for good (the lead, 2027-01-01). Where he stops, looks down or waits for a hand he does so on purpose.
 */
function inVain(s: State, r: Wheel, hand: Key): void {
  const { at, since } = r.vain ?? { at: r.at, since: s.tick }
  if (hand.drive <= 0 || (r.gets && r.gets.is !== 'along') || Math.hypot(r.at[0] - at[0], r.at[2] - at[2]) > VAIN.far) r.vain = undefined
  else if (s.tick - since > VAIN.ticks) [r.vain, r.stuck] = [undefined, 1000]
  else r.vain = { at, since }
}

/** So many ticks within so many metres, and against something so often in between: he is pent up. Two bumps are two when so many ticks without one lie between them. */
const PENT = { ticks: 60 * 9, far: 2.5, bumps: 7, apart: 8, again: 60 * 4 } as const
/**
 * Between three beams of a trestle he goes to and fro, W and S in turn, and with each of them the count of `stuck` begins anew: the ride by itself stood there for two hundred seconds, and so does whoever plays (2027-01-01). Whoever only rolls to and
 * fro because he likes to runs into nothing meanwhile, and stays.
 */
function pent(s: State, r: Wheel, hand: Key): void {
  const p = r.pent, waits = r.stop !== undefined && s.tick - r.stop < 8
  if (!p || waits || r.wet || (!hand.drive && !hand.lean && !p.bumps) || Math.hypot(r.at[0] - p.at[0], r.at[2] - p.at[2]) > PENT.far) return void (r.pent = { at: r.at, since: s.tick, bumps: 0, last: r.met ?? 0 })
  if (r.met !== undefined && r.met > p.last) {
    if (r.met - p.last > PENT.apart) p.bumps++
    p.last = r.met
  }
  // Just set back, and in there once more: then sooner.
  const again = s.lost !== undefined && s.tick - s.lost < 900
  if (s.tick - p.since > (again ? PENT.again : PENT.ticks) && p.bumps >= (again ? 3 : PENT.bumps)) [r.pent, r.stuck] = [undefined, 1000]
}

/** Over water too deep to stand in there is nothing to rest on. */
const AFLOAT: Rest = { y: 0, slope: 0, cross: 0, floor: 'plate', lip: 0, hollow: 0 }

// ---- rolling

function onGround(w: World, s: State, r: Wheel, key: Key, on: Rest, near: readonly Near[], own: number | null = null): void {
  const floor = r.wet > 0.6 ? FLOOR.wet : FLOOR[on.floor]
  drive(s, r, key, on, floor.drag, !!w.map.edge && !r.gets?.back)
  if (balance(w, s, r, key, on, floor.shake)) {
    if (!catches(w, s, r, near)) beginFall(w, s, r.wet > 0.5 ? 'splash' : 'tip')
    return
  }
  const turn = (r.steers = own ?? steer(w, s, r, key, on, near, edgeOf(s, r)))
  const brakes = key.drive * r.v < 0 && Math.abs(r.v) > 1.5 ? Math.abs(key.drive) * clamp(Math.abs(r.v) / 7) : 0
  r.skid = (r.skid ?? 0) + (Math.max(brakes, clamp((Math.abs(turn * r.v) - SKID.from) / SKID.over)) * (1 - r.wet) - (r.skid ?? 0)) * 0.3
  const grip = Math.min(floor.grip, wetAt(s, r.at))
  heading(r, turn, grip)
  const dt = dtOf(r)
  r.side = (r.side - gravity(s) * on.cross * (1 - grip) * dt) * Math.exp(-grip * 12 * dt)
  r.floor = on.floor
  const up = upOf(on, r.yaw)
  r.up = [r.up[0] + (up[0] - r.up[0]) * 0.25, r.up[1] + (up[1] - r.up[1]) * 0.25, r.up[2] + (up[2] - r.up[2]) * 0.25]
  r.lip += clamp(on.lip - r.lip, -0.15, 0.15)
}

/** What lies there: a puddle takes the grip. */
function wetAt(s: State, at: V3): number {
  let grip = 1
  // What freezes behind him begins under his own heels: he is off it before it is slippery.
  for (const p of s.slick ?? []) if (s.tick < p.till && (p.ice === undefined || s.tick - p.ice > 45) && p.grip < grip && Math.hypot(p.at[0] - at[0], p.at[2] - at[2]) < p.r && Math.abs(p.at[1] - at[1]) < 1.5) grip = p.grip
  return grip
}

/** Turns it to the right, `turn` radians a second. What does not hold goes on the way it went. */
export function heading(r: Wheel, turn: number, grip: number): void {
  const a = turn * dtOf(r)
  r.yaw = wrap(r.yaw - a)
  const slip = 1 - grip
  if (slip < 0.01) return
  const v = r.v
  r.v = v + r.side * a * slip
  r.side -= v * a * slip
}

function drive(s: State, r: Wheel, key: Key, on: Rest, drag: number, firm: boolean): void {
  const f = feel(s)
  const dt = dtOf(r)
  if (r.eager && (--r.eager <= 0 || r.v > DRIVE.top * 0.9)) r.eager = undefined
  const m = on.slope
  const grade = m / Math.sqrt(1 + m * m)
  const way = Math.sign(r.v) || 1
  // Up a hill he pedals harder, and it counts for less; up a wall it is a wall.
  const up = DRIVE.up + (DRIVE.steep - DRIVE.up) * clamp((Math.abs(grade) - 0.48) / 0.2)
  const pull = -gravity(s) * grade * (grade * way > 0 ? up : DRIVE.down + (DRIVE.steep - DRIVE.down) * clamp((Math.abs(grade) - 0.48) / 0.2))
  if (r.hot && --r.hot <= 0) r.hot = undefined
  const dry = DRIVE.top * (r.hot ? DRIVE.hot : 1) * f.speed * (1 - drag) * (s.odd?.speed ?? 1) * (1 - 0.13 * heavy(s))
  const top = dry + ((s.carry?.swims || (r.ring ? SEA.boat : SEA.log)) - dry) * clamp(r.wet * 1.2 - 0.2)
  const push = (r.crouch > 0.05 ? DRIVE.crouched : 1) / f.weight
  let a = pull
  // A stick or a trigger half way: he trots half as fast, and gets there more gently.
  const much = Math.abs(key.drive)
  const goal = top * (0.2 + 0.8 * much)
  if (key.drive > 0) a += r.v < 0 ? DRIVE.brake + 2 : DRIVE.push * (r.eager && m < DRIVE.holds ? DRIVE.eager : 1) * f.speed * push * much * Math.max(0, 1 - r.v / goal) - (r.v > goal ? DRIVE.coast * (1 - much) : 0)
  else if (key.drive < 0) a -= (r.v > 0.1 ? DRIVE.brake / f.weight : DRIVE.push * 0.7 * push * Math.max(0, 1 + r.v / DRIVE.back)) * much
  else {
    // Hands off: he trots to a stop, and stands.
    const brake = (DRIVE.coast + 1.2 * clamp(1 - Math.abs(r.v) / 2)) / f.weight
    const hold = Math.abs(m) < DRIVE.holds ? Math.abs(pull) + brake : brake
    if (Math.abs(r.v) <= hold * dt * 1.5 && Math.abs(m) < DRIVE.holds) [a, r.v] = [0, 0]
    else a -= way * hold
  }
  // On the alp a brake is a brake: from full speed he stands within a second and a half on any meadow, and on a roof he stays where he is (ride/onward.ts).
  if (firm && key.drive < 0 && !r.wet) {
    const steep = Math.hypot(m, on.cross) >= DRIVE.holds
    if (steep && Math.abs(r.v) <= DRIVE.firm * dt) [a, r.v] = [0, 0]
    else if (r.v > 0.1 || steep) a = way > 0 ? Math.min(a, -DRIVE.firm * much) : Math.max(a, DRIVE.firm * much)
  }
  // Faster than he trots, or on something soft. Flat down on it the wind has less of him.
  const over = Math.max(0, Math.abs(r.v) - top)
  a -= way * (over * (DRIVE.drag * (1 - DRIVE.tucked * r.crouch) * (1 - FLOW.glides * flowing(r)) + drag * 2 + r.wet * 1.5) + 0.05 * Math.abs(r.v) * drag)
  r.v = clamp(r.v + a * dt, -DRIVE.backMost, DRIVE.max * f.speed * (s.odd?.speed ?? 1) * (s.carry?.fast ?? 1))
}

/** Its lean for one tick on the ground. True when it lies on its side. */
export function balance(w: World, s: State, r: Wheel, key: Key, on: Rest, shake: number): boolean {
  const f = feel(s)
  const dt = dtOf(r)
  const edge = edgeOf(s, r)
  // A log one runs on without ever steadying it rolls faster and faster.
  const pedals = key.drive !== 0 && r.wet > 0.7 && !r.ring
  if (pedals || r.log) r.log = clamp((r.log ?? 0) + (pedals ? dt / SEA.rolls : -dt / SEA.calms)) || undefined
  const out = Math.sign(r.lean) || 1
  const far = Math.abs(r.lean)
  const alone = Math.abs(key.lean) < 0.1
  const sure = !!s.odd?.sure || !!r.ring || (!!s.carry?.swims && r.wet > 0.4)
  if (far > edge && r.help === 0 && !sure) {
    // It goes over. The other key brings it back; letting go does, if it has only just begun.
    const other = -r.shift * out
    const u = (far - edge) / (LEAN.down - edge)
    const want = other > 0.25 ? -LEAN.rescue * other : alone && far < edge * LEAN.alone ? -0.7 : ((LEAN.slow + LEAN.fast * u) * (1 - KIND.slower * gentle(s))) / (1 + 0.5 * heavy(s))
    r.leanV += (want * out - r.leanV) * LEAN.tip * dt
  } else {
    const right = byV(LEAN.right, r.v) / f.weight / (1 + 0.45 * heavy(s))
    // He rights it the harder the further it leans, up to two thirds of the way to the edge; from there on it is less every degree.
    const most = 0.535 * right * edge
    let push = -right * r.lean * (1 - Math.min(1, (far / edge) ** 4))
    push += r.shift * most * byV(LEAN.pull, r.v) * (r.shift * r.lean < 0 ? 1.7 : 1) * Math.sqrt(f.wobble)
    push -= LEAN.upright * r.lean * clamp(1 - Math.abs(key.lean) / 0.25)
    if (r.help || sure) push -= 7 * r.lean
    push -= LEAN.cross * on.cross * (1 - r.wet)
    // Standing he pedals to stay on, and one sees it.
    const t = s.tick * DT + (s.seed % 89)
    push += (byV(LEAN.unrest, r.v) + r.wet * 1.4) * f.wobble * (Math.sin(t * 2.6) * 0.6 + Math.sin(t * 4.3 + 1) * 0.4)
    if (r.log) push += SEA.rocks * r.log * r.log * f.wobble * Math.sin(t * 2.3)
    push += shake * clamp(Math.abs(r.v) / 8, 0, 1.4) * f.wobble * (roll(s) * 2 - 1) * 3
    push += r.lip * 0.7 + (s.carry?.tug ?? 0)
    r.leanV += (push - (LEAN.damp / f.weight / (1 + 0.3 * heavy(s))) * r.leanV) * dt
  }
  wind(w, s, r)
  carve(s, r, edge, r.leanV * dt)
  r.lean += r.leanV * dt
  if (sure) r.lean = clamp(r.lean, -edge * 0.85, edge * 0.85)
  trouble(s, r, edge)
  return Math.abs(r.lean) > LEAN.down
}

/** Standing up out of a bend is what pushes him on: to and fro in the right rhythm he gets faster than he can trot. `by` is what the lean is about to change by. */
function carve(s: State, r: Wheel, edge: number, by: number): void {
  const u = Math.abs(r.lean) / edge
  if (r.lean * by >= 0 || r.v < 3 || r.wet || u < BEND.from) {
    if (u >= BEND.from) r.deep = Math.max(r.deep ?? 0, Math.min(u, 1))
    else if (r.deep) {
      if (r.deep > 0.6) {
        say(s, 'carve', 1, r.at, clamp((r.deep - 0.5) * 2))
        if (r.stood && Math.abs(r.v) > 5) flow(s, r)
      }
      r.deep = r.stood = undefined
    }
    return
  }
  // Pulled up by the other key it is all of it, let go of it is a third.
  const does = r.shift * r.lean < 0 ? 1 : 0.3
  if (does === 1) r.stood = true
  r.v += BEND.gives * does * (Math.min(Math.abs(by), Math.abs(r.lean)) / edge) * clamp((r.deep ?? 0) * 1.6 - 0.2) * clamp((BEND.most + FLOW.lifts * flowing(r) - r.v) / 4)
}

export function wind(w: World, s: State, r: Wheel): void {
  if (!w.airs.length || s.carry?.wind === 0) return
  const dt = dtOf(r)
  let [x, y, z] = windAt(w, s, [r.at[0], r.at[1] + 1.5, r.at[2]]).map((v) => v * (s.carry?.wind ?? 1)) as unknown as V3
  if (!x && !y && !z) return
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  if (s.carry?.tail) [x, z] = [Math.hypot(x, z) * c * 3, -Math.hypot(x, z) * n * 3]
  const across = x * n + z * c
  // It leans him over, but never so far that he falls with his hands off; what is harder than that shoves him aside, cheese and all.
  r.leanV += clamp(across, -WIND.leans, WIND.leans) * 0.32 * dt
  r.v += (x * c - z * n) * 0.12 * dt
  if (r.air) {
    r.side += (across - r.side) * 0.5 * dt
    r.vy += (y - r.vy) * (y > 0 ? 1.6 : 0.2) * dt
  } else {
    const shove = Math.sign(across) * Math.max(0, Math.abs(across) - WIND.holds) * WIND.shoves * dt
    r.at = [r.at[0] + n * shove, r.at[1], r.at[2] + c * shove]
  }
}

/** Says when he gets into trouble and when he is out of it. */
function trouble(s: State, r: Wheel, edge: number): void {
  const far = Math.abs(r.lean)
  const from = edge * LEAN.trouble
  r.danger = clamp((far - from) / (LEAN.down - from))
  if (!r.trouble) {
    if (far <= from) return
    r.trouble = s.tick
    r.brink = 0
    say(s, 'wobble', 1, r.at, 1)
  }
  const deep = Math.abs(r.brink ?? 0)
  if (far < edge * LEAN.saved) {
    // Out of it: the later he did it, the more it throws him on.
    const took = (s.tick - r.trouble) * DT
    r.trouble = r.brink = 0
    if (took <= 0.35) return
    if (Math.abs(r.v) > 2) r.v += Math.sign(r.v) * SAVE.kick * deep * clamp((SAVE.most + FLOW.lifts * flowing(r) - Math.abs(r.v)) / 4)
    s.saves = (s.saves ?? 0) + 1
    if (deep > SAVE.close) flow(s, r)
    delight(r, 0.3 + deep)
    snap(r)
    say(s, 'save', 3, r.at, clamp(Math.max(took / 1.4, deep)))
  } else if (r.leanV * r.lean > 0) r.brink = Math.max(deep, r.danger)
  else if ((r.brink ?? 0) > SAVE.close) {
    // The moment it turns: everybody holds his breath.
    blink(r, SAVE.breath * (0.5 + deep), SAVE.slow)
    r.brink = -deep
    say(s, 'brink', 2, r.at, deep)
  }
}

// ---- getting along

function travel(w: World, s: State, r: Wheel, key: Key, on: Rest | null): void {
  const dt = dtOf(r)
  const m = on ? on.slope : 0
  // Shot up a cliff he goes inland when he is over it.
  if (!r.air && r.cliff?.over != null) r.cliff = undefined
  const held = r.cliff?.over != null && r.at[1] < r.cliff.over
  const onto = r.cliff?.onto
  if (onto) {
    r.yaw = wrap(r.yaw + wrap(onto.yaw - r.yaw) * 0.07)
    r.v = 0
    if (!held) r.at = [r.at[0] + onto.by[0] * dt, r.at[1], r.at[2] + onto.by[1] * dt]
  } else if (r.cliff?.over != null && !held) r.v = Math.max(r.v, r.cliff.fast ?? 5)
  const along = held ? 0 : (r.v / Math.sqrt(1 + m * m)) * dt
  const [c, n] = [Math.cos(r.yaw), Math.sin(r.yaw)]
  if (r.air && r.carried) r.at = [r.at[0] + r.carried[0] * DT, r.at[1], r.at[2] + r.carried[1] * DT]
  const flow = r.wet > 0.3 && !r.air ? drift(w, s, r, key) : ([0, 0] as const)
  r.at = [r.at[0] + c * along + n * r.side * dt + flow[0] * DT * r.wet, r.at[1],
    r.at[2] - n * along + c * r.side * dt + flow[1] * DT * r.wet]
  const was = Math.floor(r.turn / (2 * Math.PI))
  r.turn += (r.v / r.radius) * dt
  if (Math.floor(r.turn / (2 * Math.PI)) === was || r.air || !beats(r)) return
  say(s, s.carry?.says ?? 'thunk', 1, r.at, clamp(Math.abs(r.v) / 10))
  // A tab slaps and nothing else: a whole wheel goes as round as it looks.
  if (!r.whole) r.leanV += (roll(s) - 0.5) * 0.25 * clamp(Math.abs(r.v) / 8) * feel(s).wobble
}

/** How a body that moves carries a point of it, round its middle too: metres a second along x and z. */
export function carries({ body: { v = [0, 0, 0], turn = 0, f: { o } } }: Near, at: V3): [number, number] {
  return [v[0] + turn * (at[2] - o[2]), v[2] - turn * (at[0] - o[0])]
}

/** Up and down with the ground, or off it. */
function follow(w: World, s: State, r: Wheel, near: readonly Near[], here: Rest | null): void {
  const dt = dtOf(r)
  const y = r.at[1]
  const on = rest(w, near, r.at[0], y, r.at[2], r.yaw, { radius: r.radius })
  if (swim(w, s, r, on ? on.y : -Infinity)) return
  // On something that goes up and down itself he keeps his feet a little better.
  const up = on ? rises(on) : 0
  const free = Math.min(0, r.vy * dt, up * DT) - G * dt * dt - (up ? 0.12 : WHEEL.stick)
  if (!on || on.y - y < free || (r.vy > 1 && on.y - y < r.vy * dt - G * dt * dt - WHEEL.stick)) {
    // Nothing under it any more: it goes on the way it was going.
    r.air = 1
    r.carried = here?.who ? carries(here.who, r.at) : spilled(w, r)
    r.v /= Math.sqrt(1 + (here?.slope ?? 0) ** 2)
    r.vy = clamp(r.vy, -12, 9)
    r.at = [r.at[0], y + r.vy * dt, r.at[2]]
    return
  }
  const by = Math.min(on.y - y, (WHEEL.lift + Math.abs(r.v) * Math.max(0, on.slope * Math.sign(r.v)) * 2.1 + Math.max(0, up)) * dt)
  r.at = [r.at[0], y + by, r.at[2]]
  // How fast it goes up along the ground; being lifted over an edge is no running start for a jump.
  r.vy = Math.min(by / dt, Math.max(0, r.v * on.slope) / Math.sqrt(1 + on.slope ** 2) + 0.5 + Math.max(0, up))
  if (on.who) {
    // It carries him along, and round with it when it turns.
    const [x, z] = carries(on.who, r.at)
    r.at = [r.at[0] + x * DT, r.at[1], r.at[2] + z * DT]
    r.yaw = wrap(r.yaw + (on.who.body.turn ?? 0) * DT)
  }
}

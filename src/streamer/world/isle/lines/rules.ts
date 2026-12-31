import { heightAt } from '../../solid'
import { say } from '../../ride/moments'
import { clamp, wrap } from '../../ride/tuning'
import type { Body, Frame, State, V3, World } from '../../types'
import { carpet, rollAt } from './carpet'
import { playing } from './plays'
import { EVERY, note, pack, WIDTH } from './track'
import type { LineDef, LineMe, Piece } from './types'

// The one rule: the wheel must not touch the ground. It begins on the first piece and nowhere else; each piece he comes to is one more
// bar of the tune. On the ground the tune dies, and it goes on from any piece but the last he had. On the last one everybody plays.

const T = {
  /** For so many ticks he may be on nothing at all before it counts: over the crack between two pieces. */
  crack: 5,
  /** Whoever sits on something no higher than this over the ground, a bonnet, a crate, and gets nowhere for so long, has come off too: he only does not know it yet, and somebody may be
   * waiting for him. Higher up nobody has touched the ground: there it plays on, wherever he goes. */
  sits: { high: 3.2, slow: 0.7, long: 60 * 8 },
  /** So many ticks on the first piece, and it begins. */
  first: 9,
  /** He has been on the ground or away for so long: the tune has forgotten him, and begins again at the first piece. */
  forgets: 60 * 100,
  /** Ticks after the last chord until it sleeps again. */
  plays: 60 * 14,
  /** And for so long he stays where he is: first he turns to whoever is there and bows to them, and then to whoever looks. */
  stands: 220, bows: 130,
  /** Whoever has held W all the way holds it still, and would roll out of the picture right after his triumph (all twenty did, 2026-12-31): he stays until he lets go of it, at most so long. */
  keeps: 60 * 10,
  /** Hands off for so long he looks where it goes on, and turns there. */
  idle: 24, turns: 0.045,
  /** So many ticks a strip takes to roll out to what has come, and to roll up again. */
  out: 40, in: 20,
}

export const begun = (def: LineDef): LineMe => ({ on: -1, got: 0, came: 0, off: 0, won: 0, since: 0, downs: 0, tries: 0, idle: 0, away: 0, sat: 0, first: 0, out: def.pieces.map((q) => (q.comes ? 0 : 1)), roll: null, now: [], best: '',
  most: 0, last: 0, took: 0, done: 0 })
export { known, lineOf, onALine, playing } from './plays'

const into = (f: Frame, p: V3): V3 => {
  const [x, y, z] = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
  return [x * f.x[0] + y * f.x[1] + z * f.x[2], x * f.y[0] + y * f.y[1] + z * f.y[2], x * f.z[0] + y * f.z[1] + z * f.z[2]]
}
/** Whether the foot of a wheel at `p` stands on this body, and not beside or under it. */
function stands({ f, half, shape }: Body, p: V3): boolean {
  if (shape === 'ball') {
    const [x, y, z] = [p[0] - f.o[0], p[1] - f.o[1], p[2] - f.o[2]]
    return y > 0 && Math.hypot(x, y, z) < half[0] + 0.45
  }
  const [x, y, z] = into(f, p)
  return Math.abs(x) < half[0] + 0.3 && Math.abs(z) < half[2] + 0.3 && y > half[1] - 0.7 && y < half[1] + 0.8
}

/** The number of the piece on which `p` stands, the highest if it is several; -1 for none. */
export function pieceAt(def: LineDef, s: State, w: World, p: V3, rail: State['rail'] = null): number {
  for (let i = def.pieces.length - 1; i >= 0; i--) if (on(def.pieces[i]!, s, w, p, rail)) return i
  return -1
}
function on(q: Piece, s: State, w: World, p: V3, rail: State['rail']): boolean {
  if (rail) return !!q.rail && q.rail.id === rail.id && rail.along >= (q.rail.from ?? -1) && rail.along < (q.rail.to ?? Infinity)
  if (q.rooms?.some(({ f, half }) => into(f, p).every((v, k) => Math.abs(v) < half[k]!))) return true
  if (!q.who) return false
  const who = w.actors.find((a) => a.id === q.who), him = s.cast[q.who]
  return him !== undefined && !!who?.body?.(him).some((b, i) => (q.of?.(i) ?? true) && stands(b, p))
}

/** The land itself, or the water. What stands on it is none, piece or not. */
const LOW = 0.6
const lands = (w: World, [x, y, z]: V3): boolean => {
  const h = heightAt(w.land, x, z)
  return h === h ? y < h + LOW : y < -1
}
/** What carries him now: a piece, the ground, or neither. */
function under(def: LineDef, s: State, w: World): number | 'ground' | 'none' {
  const f = s.fall
  if (f) {
    // He and it are apart: it counts what the cheese lies on.
    const p: V3 = [f.thing.at[0], f.thing.at[1] - 0.6, f.thing.at[2]]
    const i = pieceAt(def, s, w, p)
    return i >= 0 ? i : f.wet || lands(w, p) ? 'ground' : 'none'
  }
  const r = s.ride
  if (s.held || (!s.rail && r.air)) return 'none'
  const i = pieceAt(def, s, w, r.at, s.rail)
  return i >= 0 ? i : !s.rail && ((r.kind === 'wheel' && r.wet > 0.2) || lands(w, r.at)) ? 'ground' : 'none'
}

const sits = (s: State, w: World): boolean => {
  const { at: [x, y, z], v, air } = s.ride
  return !s.fall && !s.rail && !s.held && !air && Math.abs(v) < T.sits.slow && y - heightAt(w.land, x, z) < T.sits.high
}

const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const asleep = (me: LineMe): void => void Object.assign(me, { got: 0, off: 0, won: 0, since: 0, downs: 0, away: 0, sat: 0, now: [] })

export function stepLine(def: LineDef, me: LineMe, s: State, w: World): void {
  const t = s.tick, last = def.pieces.length - 1
  // Whoever passes on the road never needs to know.
  if (!me.got && far(s.ride.at, def.at) > def.reach) return
  const now = s.ride.kind === 'wheel' && !s.auto ? under(def, s, w) : 'none'
  const was = me.on
  if (typeof now === 'number') me.on = now
  else if (now === 'ground') me.on = -1
  def.pieces.forEach((q, i) => { if (q.comes) me.out[i] = clamp(me.out[i]! + (q.comes(s) ? 1 / T.out : -1 / T.in)) })
  me.roll = null
  if (me.won) {
    const u = t - me.won, r = s.ride
    def.won?.(s, w, u)
    // He stands there and takes it in: he bows to them, and is glad with whoever looks.
    // Between two presses in the very tick of the last chord is held as well.
    if (u < 30 && s.input.drive > 0) me.keeps = true
    else if (u >= 30 && s.input.drive <= 0) me.keeps = false
    if ((u < T.stands || (me.keeps && u < T.keeps)) && r.kind === 'wheel' && !s.fall && !s.rail) {
      Object.assign(r, { v: r.v * 0.84, side: r.side * 0.84, help: 6, lean: r.lean * 0.9 })
      // And nobody has to lift him out of here (ride/safe.ts): with W held he was, after six seconds of it, off the deck.
      if (r.kind === 'wheel') r.stuck = 0
      // Not quite straight at the eye: one sees his face and the cheese's too.
      const [to, aside] = u < T.bows ? [def.crowd, 0] as const : [def.faces, 0.45] as const
      const off = wrap(Math.atan2(r.at[2] - to[2], to[0] - r.at[0]) + aside - r.yaw)
      r.yaw = wrap(r.yaw + clamp(off, -0.8, 0.8) * 0.11)
      if (u === 44 || u === T.bows + 16) s.act = { kind: u === 44 ? 'bow' : 'cheer', tick: t }
      // There is a place for that, and he keeps it: with W held he had crept off the deck in his own triumph (2026-12-31).
      const mark = def.mark, k = 0.07
      if (mark) r.at = [r.at[0] + (mark[0] - r.at[0]) * k, r.at[1], r.at[2] + (mark[2] - r.at[2]) * k]
    }
    if ((u === T.bows || u === T.stands) && (s.act?.kind === 'bow' || s.act?.kind === 'cheer')) s.act = null
    if (t - me.won > T.plays || (now === 'ground' && t - me.won > 240) || (now === 0 && t - me.won > 240)) asleep(me)
    return
  }
  if (typeof now !== 'number') me.away++
  else me.away = 0
  if (me.got && ((me.off && me.away > T.forgets) || far(s.ride.at, def.at) > def.reach + (me.off ? 40 : 90))) return asleep(me)

  // Whoever only brushes against the first one has not begun.
  me.first = now === 0 && !s.fall ? me.first + 1 : 0
  if (typeof now === 'number' && !s.fall) {
    if (me.first > T.first && (!me.got || (me.off && t - me.off > 30))) starts(me, s, def)
    else if (me.off && open(def, me, now)) goesOn(me, s, def, now)
    else if (me.got && !me.off && now >= me.got) comes(me, s, def, now)
  }
  me.sat = now === 'none' && sits(s, w) ? me.sat + 1 : 0
  // It dies the moment it touches: but what one rolls over between two pieces is no ground.
  if (playing(me) && ((now === 'ground' && me.away > T.crack) || me.sat > T.sits.long)) {
    me.off = t
    me.downs++
    say(s, 'line', 3, s.ride.at, 0, `${def.id}:off`)
  }
  if (me.since && (t - me.since) % EVERY === 0) {
    const f = s.fall, at: V3 = f ? [f.thing.at[0], f.thing.at[1] - 0.5, f.thing.at[2]] : s.ride.at, on = me.off ? null : def.pieces[me.on]?.carries?.(s)
    note(me.now, on ? into(on, at) : at, s.ride.kind === 'wheel' ? s.ride.lean : 0, !!f, on ? me.on + 1 : 0)
  }
  me.most = Math.max(me.most, me.got)
  if (me.off) def.back?.(s)
  if (playing(me)) {
    if (now === last && !s.fall) return wins(me, s, def)
    leads(me, s, w, def)
    def.step?.(s, w, me)
    looks(me, s, w, def, was)
  }
}

function starts(me: LineMe, s: State, def: LineDef): void {
  Object.assign(me, { got: 1, came: s.tick, off: 0, won: 0, since: s.tick, downs: 0, away: 0, now: [] })
  me.tries++
  say(s, 'line', 3, s.ride.at, 0, `${def.id}:0`)
}
/** Whether it goes on from piece `i` for somebody who has come off: on all but the last one he had. */
export const open = (def: LineDef, me: LineMe, i: number): boolean => i > 0 && (i <= me.got - 2 || (i === me.got - 1 && !!def.pieces[i]!.again))
function goesOn(me: LineMe, s: State, def: LineDef, i: number): void {
  Object.assign(me, { got: i + 1, came: s.tick, off: 0, away: 0 })
  say(s, 'line', 3, s.ride.at, i / def.pieces.length, `${def.id}:${i}`)
}
function comes(me: LineMe, s: State, def: LineDef, i: number): void {
  me.got = i + 1
  me.came = s.tick
  if (i < def.pieces.length - 1) say(s, 'line', 3, s.ride.at, i / def.pieces.length, `${def.id}:${i}`)
}
function wins(me: LineMe, s: State, def: LineDef): void {
  const took = s.tick - me.since
  me.won = s.tick
  me.keeps = s.input.drive > 0
  me.last = took
  me.got = me.most = def.pieces.length
  me.done ||= s.tick
  if (!me.took || took < me.took) {
    me.took = took
    if (me.now.length >= WIDTH * 2) me.best = pack(me.now)
  }
  say(s, 'line', 5, s.ride.at, 1, `${def.id}:won`)
}

/** Along the strip of the piece he is on; and where that waits for somebody he does not get past its roll. */
function leads(me: LineMe, s: State, w: World, def: LineDef): void {
  const q = def.pieces[me.on], out = me.out[me.on]!
  // It lies there for whoever comes over the last gap in his way, too.
  const p = q && (q.leads || q.comes) ? q.rind?.(s, w, out) : null
  if (!p || p.length < 2) return
  const waits = out < 0.5 && me.got === me.on + 1
  if (waits) me.roll = rollAt(p, (q!.rest ?? 0) * (1 - out))
  if (q!.leads && !me.away) carpet(s, p, q!.leads, waits)
}

/** Standing with his hands off he turns to where it goes on, slowly, as one turns one's head. */
function looks(me: LineMe, s: State, w: World, def: LineDef, was: number): void {
  const r = s.ride
  const { drive, lean, jump } = s.input
  // On a canvas he bounces a little all the time.
  const still = !s.fall && !s.rail && r.kind === 'wheel' && r.air < 8 && Math.abs(r.v) < 1.2 && !drive && !lean && !jump
  me.idle = still ? me.idle + 1 : 0
  if (me.idle < T.idle || me.on < 0 || was !== me.on) return
  const to = def.pieces[me.on]!.on?.(s, w)
  if (!to || far(to, r.at) < 0.8) return
  const off = wrap(Math.atan2(r.at[2] - to[2], to[0] - r.at[0]) - r.yaw)
  r.yaw = wrap(r.yaw + clamp(off, -1, 1) * T.turns)
}

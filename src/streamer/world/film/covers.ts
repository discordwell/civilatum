import { FLOATS, Sink, stamp, sub, add, unit } from '../../deadwatch/ending/mesh'
import { found, lengthOf, outline, outlineOf } from '../cast/craft/flesh'
import { hero } from '../hero'
import { framesOf } from '../hero/bones'
import { drawCarried } from '../isle/pocket'
import { cornersOf, STRIDE } from '../land/blocks'
import { boxOf } from '../land/kept'
import { lens } from '../land/lens'
import { boxOfOne, givesWay, goings, whole, whoseIs, type Goings } from '../draw/way'
import { oneOf } from '../draw/troupe'
import { room } from '../ride/careye'
import { towerHigh } from '../ride/hats'
import { eachLoose } from '../ride/loose'
import { heightAt } from '../solid'
import type { Eye, Frame, Game, Prop, State, V3, World } from '../types'
import { chunk, nearest, partOf, whoCovers, type Chunk, type Slab } from './coarse'

// What is between whoever looks and him, in the picture as the painter really draws it: without what he leaves out there (draw/way.ts), and each thing by its name. For the check that rides
// past everything (ride/between.check.ts).

export interface Covered {
  /** How much of him one does not see, 0 to 1, and what hides most of him. */
  hid: number
  by: string
  /** How much of the picture the one thing takes that takes most of it, nearer than two thirds of the way to him, and which that is. */
  near: number
  what: string
  /** How much of the picture is taken by what is just on its way to nothing or back from it, and the largest of that. */
  fades: number
  pale: string
  /** Asked for it (`free`): how much of a circle of 0.8 wheels round his head is behind something, 0 to 1, and behind what; what is cut off in the picture, with the rest of it still there, as a part of the picture; and how near to the lens the nearest thing is that it does not have behind it, in metres,
   * whether the painter leaves it out or not. */
  free?: { head: V3; round: number; by: string; cut: number; of: string; far: number; what: string }
}
/** Metres round his head that are to be free; and how far off the lens one looks for the nearest thing. */
const CIRCLE = 1.6, ROOM = 6
const BUILT = 'built in '
/** Whatever is larger than this, half of its longest line, may go round him. */
const ROUND = 9
interface Thing extends Chunk { id: string }
/** So many metres past him nothing hides him any more, and what is smaller than that nobody minds. */
const PAST = 1.5, SMALL = 0.25
/** Metres of a square, and as far as he ever is from the eye. */
const YARD = 24, REACH = 22
const yard = (x: number, z: number): string => `${Math.floor(x / YARD)} ${Math.floor(z / YARD)}`

/** He with his wheel and all that sits on him. */
export function slabOf(s: State): Slab {
  const { ride, fall } = s, up = !fall && ride.kind === 'wheel' ? ride.up : [0, 1, 0], foot = fall ? fall.him.at : ride.at, high = fall ? 1.2 : 3.4 + Math.min(2, towerHigh(s))
  return { foot: [foot[0], foot[1] - (fall ? 0.6 : 0), foot[2]], top: up.map((u, k) => foot[k]! + u * high) as unknown as V3, half: 0.7, under: fall ? 0 : 1.9 }
}

/** One for a run: the painter knows what is gone already. */
export function covers(w: World, game: Game<any>) {
  const goes: Goings = goings(), desk = new Sink(), one_ = new Sink(), carried = new Sink(), made = new Map<string, Thing>(), boxes = new Map<Prop, { mid: V3; half: V3 }>(), rooms = new Map<string, { o: V3; r: number; tick: number }>()
  let out = new Set<string>()
  const box = (p: Prop): { mid: V3; half: V3 } => {
    let b = p.within ?? boxes.get(p)
    if (!b) {
      const { data, n } = partOf(p), { low, high } = boxOf(data, 0, n)
      boxes.set(p, (b = n ? { mid: [0, 1, 2].map((k) => (low[k]! + high[k]!) / 2) as unknown as V3, half: [0, 1, 2].map((k) => (high[k]! - low[k]!) / 2) as unknown as V3 } : { mid: [0, 0, 0], half: [0, 0, 0] }))
    }
    return b
  }
  /** Drawn by itself, and only so much of it kept as there is. */
  const alone = (id: string, draw: (sink: Sink) => void): Thing => {
    one_.clear()
    draw(one_)
    return Object.assign(chunk(one_.data.slice(0, one_.n), 0, one_.n), { id })
  }
  /** All there are copies of, by the squares from which one might see them before him. */
  const yards = new Map<string, { j: number; i: number; r: number }[]>()
  for (const [j, { prop, at, n }] of w.copies.entries()) for (let i = 0, { mid, half } = box(prop); i < n * 15; i += 15) {
    const r = (Math.hypot(...mid) + Math.hypot(...half)) * Math.max(...[3, 6, 9].map((k) => Math.hypot(at[i + k]!, at[i + k + 1]!, at[i + k + 2]!)))
    for (let x = Math.floor((at[i]! - r - REACH) / YARD); x * YARD <= at[i]! + r + REACH; x++) for (let z = Math.floor((at[i + 2]! - r - REACH) / YARD); z * YARD <= at[i + 2]! + r + REACH; z++) {
      const key = `${x} ${z}`, own = yards.get(key)
      if (own) own.push({ j, i, r })
      else yards.set(key, [{ j, i, r }])
    }
  }
  const scaled = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k]
  return (s: State, eye: Eye, shape: number, free = false): Covered => {
    const shot = lens(eye, 1000 * shape, 1000), things: Thing[] = [], slab = slabOf(s), him = add(slab.foot, [0, 1.5, 0]), far = Math.hypot(...sub(him, eye.at))
    const way = givesWay(w, shot)
    goes.look(s.tick, way)
    let [fades, pale] = [0, '']
    /** Half there: so much of the picture it takes, a ball of that size. */
    const fading = (id: string, o: V3, r: number, u: number): void => { const p = u > 0.02 && u < 0.98 && shot.see(o); if (!p) return; const px = (1000 * r) / (2 * Math.tan(eye.wide / 2) * Math.max(p.far, 0.5)), in_ = (c: number, all: number): number => Math.max(0, Math.min(c + px, all) - Math.max(c - px, 0)) / all, n = in_(p.x, 1000 * shape) * in_(p.y, 1000); if (n > fades) [fades, pale] = [n, id] }
    /** Somewhere between the two, or before the lens. */
    const between = (o: V3, r: number): boolean => Math.hypot(...sub(o, eye.at)) - r < far + PAST
    const copy = (id: string, key: unknown, prop: Prop, f: Frame, thing: () => Thing): void => {
      const { mid, half } = box(prop), m = add(add(add(f.o, f.x, mid[0]), f.y, mid[1]), f.z, mid[2]), r = Math.hypot(...scaled(f.x, half[0]), ...scaled(f.y, half[1]), ...scaled(f.z, half[2]))
      if (r < SMALL || !between(m, r)) return
      const axes = [scaled(f.x, half[0]), scaled(f.y, half[1]), scaled(f.z, half[2])] as const
      const u = goes.of(key, m, ...axes, whoseIs(prop), !!prop.one)
      fading(id, m, r * 0.5, u)
      if (u > 0.5) return
      things.push(Object.assign(thing(), { built: true }))
    }
    const frame = (f: ArrayLike<number>, i: number): Frame => ({ o: [f[i]!, f[i + 1]!, f[i + 2]!], x: [f[i + 3]!, f[i + 4]!, f[i + 5]!], y: [f[i + 6]!, f[i + 7]!, f[i + 8]!], z: [f[i + 9]!, f[i + 10]!, f[i + 11]!] })
    /** What a sink holds now: whoever is made of bones goes one by one, the rest as it is. */
    const taken = (id: string, sink: Sink): void => {
      let from = 0, k = 0
      const plain = (to: number): void => { if (to > from) { const c = chunk(sink.data.slice(from, to), 0, to - from); if (between(c.o, c.r)) things.push(Object.assign(c, { id })) } }
      for (let i = 0; i < sink.n;) {
        const one = sink.data[i + FLOATS - 1]! < -500 ? oneOf(sink.data, i) : null
        if (!one) { i += FLOATS * 3; continue }
        plain(i)
        const at = i
        from = i += lengthOf(one.it)
        const u = one.it.stays || !between(one.foot, one.size) ? 0 : goes.of(`${id} ${k}`, ...boxOfOne(one.foot, one.size), 'lives')
        fading(`${id}: ${one.it.id}`, one.foot, one.size * 0.5, u)
        if (between(one.foot, one.size) && u <= 0.5) things.push(alone(`${id}: ${one.it.id}`, (s) => outline(s, found(sink.data, at)!)))
        k++
      }
      plain(sink.n)
    }
    for (const b of w.blocks) {
      if (b.there && !b.there(s)) continue
      const near = Math.hypot(...[0, 1, 2].map((k) => Math.max(b.low[k]! - eye.at[k]!, 0, eye.at[k]! - b.high[k]!)))
      if (near > far + PAST) continue
      const o = [0, 1, 2].map((k) => (b.low[k]! + b.high[k]!) / 2) as unknown as V3
      things.push({ id: `${BUILT}${w.map.places[b.place]?.id ?? b.place}`, data: cornersOf(b), from: 0, to: b.n * STRIDE, each: STRIDE, o, r: Math.hypot(...sub(b.high, b.low)) / 2, built: true })
    }
    const stamped = (id: string, prop: Prop, f: Frame): Thing => alone(id, (s) => stamp(s, partOf(prop), f))
    for (const { j, i, r } of yards.get(yard(eye.at[0], eye.at[2])) ?? []) {
      const { prop, at } = w.copies[j]!, reach = far + r + PAST
      if (Math.abs(at[i]! - eye.at[0]) > reach || Math.abs(at[i + 2]! - eye.at[2]) > reach) continue
      const f = frame(at, i), key = `${j} ${i}`
      copy(prop.id, key, prop, f, () => { let c = made.get(key); if (!c) made.set(key, (c = stamped(prop.id, prop, f))); return c })
    }
    eachLoose(w, s, (kind, f) => {
      if (!between(f.o, 4)) return
      const k = room(eye.at, s, f.o, kind.half), g: Frame = { o: f.o, x: scaled(f.x, k), y: scaled(f.y, k), z: scaled(f.z, k) }
      if (k > 0.02) copy(`loose ${kind.id}`, `loose ${kind.id} ${home(f.o)}`, kind as unknown as Prop, g, () => stamped(`loose ${kind.id}`, kind as unknown as Prop, g))
    })
    const was = out
    out = new Set()
    for (const a of w.actors) {
      const me = s.cast[a.id], last = rooms.get(a.id)
      if (me === undefined || Math.hypot(a.at[0] - eye.at[0], a.at[2] - eye.at[2]) > (a.seen ?? a.wakes ?? 120) + 60) continue
      // Whoever is far away need not be asked again at once.
      if (last && s.tick - last.tick < 60 && s.tick >= last.tick && !between(last.o, last.r + 25)) continue
      desk.clear()
      a.draw(me, desk, s, shot, w)
      if (desk.n) {
        const { low, high } = boxOf(desk.data, 0, desk.n)
        rooms.set(a.id, { o: [0, 1, 2].map((k) => (low[k]! + high[k]!) / 2) as unknown as V3, r: Math.hypot(...sub(high, low)) / 2, tick: s.tick })
        if (!a.roams && way.on && whole(low, high, way.on, shot, a.lure ? 'lure' : 'all', was.has(a.id))) out.add(a.id)
        else taken(a.id, desk)
      }
      for (const [h, herd] of (a.herds?.(me) ?? []).entries()) for (let k = 0, { it, at, n } = herd, long = it.names.length * 12; k < n; k++) {
        const foot: V3 = [at[k * long]!, at[k * long + 1]!, at[k * long + 2]!], size = it.reach * 1.3
        if (!between(foot, size) || goes.of(`${a.id} ${h} ${k}`, ...boxOfOne(foot, size), 'lives') > 0.5) continue
        things.push(alone(`${a.id}: ${it.id}`, (s) => outlineOf(s, herd, k)))
      }
      for (const [h, { prop, at, n, who }] of (a.copies?.(me) ?? []).entries()) for (let i = 0; i < n * 12; i += 12) {
        const f = frame(at, i)
        if (between(f.o, 6)) copy(`${a.id}: ${prop.id}`, prop.one ? `one ${prop.one} ${who?.[i / 12]}` : `${a.id} ${h} ${who ? who[i / 12] : i}`, prop, f, () => stamped(`${a.id}: ${prop.id}`, prop, f))
      }
    }
    carried.clear()
    game.draw?.(s.game, carried, s, w, shot)
    taken('the game', carried)
    carried.clear()
    drawCarried(carried, s, shot)
    taken('who comes along', carried)
    if (w.map.level) {
      one_.clear()
      hero(one_, s, w, shot)
    }
    const head = free && w.map.level ? framesOf(one_)?.[0]?.o : undefined
    const { hid, near, round, cut } = whoCovers(eye, things, slab, shape, undefined, head && { o: head, r: CIRCLE }), land = grounded(w, eye.at, slab)
    let [all, most, by, full, what] = [0, 0, '', 0, '']
    for (const [i, n] of hid) { all += n; if (n > most) [most, by] = [n, things[i]!.id] }
    // What a place has built is all in one, walls to both sides of him and the roof, and so is a tunnel: in there he stands free. So with those it is one side of him that counts.
    for (const [i, { left, right }] of near) { const { id, r } = things[i]!, n = id.startsWith(BUILT) || r > ROUND ? Math.max(left, right) : left + right; if (n > full) [full, what] = [n, id] }
    const most_ = (of: Map<number, number>): string => { const [i, n] = [...of].sort((a, b) => b[1] - a[1])[0] ?? [-1, 0]; return n ? things[i]!.id : '' }, sum = (of: Map<number, number>): number => [...of.values()].reduce((a, b) => a + b, 0), close = head ? nearest(eye.at, things, ROOM, unit(sub(eye.aim, eye.at))) : null
    return { hid: Math.min(1, all + land), by: land > all ? 'the land' : by, near: full, what, fades, pale, ...(head && close && { free: { head, round: sum(round), by: most_(round), cut: sum(cut), of: most_(cut), far: close.far, what: things[close.i]?.id ?? '' } }) }
  }
}
const home = ([x, , z]: V3): string => `${Math.round(x)} ${Math.round(z)}`
/** How much of him the ground itself hides. */
function grounded(w: World, at: V3, { foot, top }: Slab): number {
  let hid = 0
  for (const u of [0.15, 0.35, 0.55, 0.75, 0.95]) {
    const p = [0, 1, 2].map((k) => foot[k]! + (top[k]! - foot[k]!) * u)
    for (let i = 1; i < 16; i++) {
      const q = [0, 1, 2].map((k) => at[k]! + ((p[k]! - at[k]!) * i) / 17), y = heightAt(w.land, q[0]!, q[2]!)
      if (y === y && q[1]! < y - 0.1 && p[1]! > heightAt(w.land, p[0]!, p[2]!) - 1) { hid++; break }
    }
  }
  return hid / 5
}

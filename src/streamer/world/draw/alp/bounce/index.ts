// The light that comes back from everything, on the alp. The crew works it out (rust/): one of them lays what stands still into small blocks, all of them learn that, and then each has some bricks of points to ask what they see.
// Here is who tells them what to do next, near him first, and lays on the card what they have found. In a picture that is a third of a millisecond at the most; where nothing is left to do they sleep.
import { airAt } from '../../../alp/hours'
import { DARK } from '../../../alp/places/yard/dark'
import { crew as hire, type Crew } from '../../../rust/crew'
import type { Look, State, V3, World } from '../../../types'
import { bindTexture, openTexture, type GL, type Pass } from '../../gpu'
import { shines, weather, type Sky } from '../../light'
import { roughOf } from '../../shapes'
import { SLOTS } from '../../slots'
import { eyes, feed, ROOM, stuffs, wishes } from './feed'
import { ACROSS, DEEP, HIGH, INDEX, LAYER, LAYERS, SQUARES, WIDE } from './glsl'

/** Of our own time in a picture, in milliseconds: for handing over, and for laying on the card. */
const OURS = 0.3
/** Metres round him that are laid first and have light first; and metres round him in which all of it has to be there before one sees any. */
const NEAR = 64, SEEN = 40
/** How many rays at first, as a part of all; and seconds over which the light goes over from what was guessed. */
const SOON = 0.3, OVER = 1.2
/** Squares on a side of a brick of each size. */
const SIZES = [1, 2, 4, 16] as const
/** Bytes of a brick, and bricks there is room for. */
const BYTES = 6 * ACROSS ** 3 * 4, ROOMS = LAYERS * LAYER

/** Bricks that are asked for together, for neighbours have points in common: up to eight, in a cube. `cellar`: it has a light of its own. */
interface Lot { bricks: number[]; mid: V3; half: number; cellar: boolean; light: Float32Array | null; fine: number; busy: boolean }

/** For whoever compares or measures (`world.bounce(...)` on the page): without it all is guessed as before; how far it is; and on with it, without a picture. */
export const BOUNCE: { off: boolean; is: () => { near: number; all: number }; on: () => void } = { off: /[?&]bounce=0/.test(globalThis.location?.search ?? ''), is: () => ({ near: 0, all: 0 }), on: () => {} }

const same = (a: Float32Array, b: Float32Array): number => {
  // By how much the lights differ: how far the sun has gone, and how much brighter or darker it is, as a part.
  const sum = (d: Float32Array): number => d.subarray(3).reduce((x, y) => x + y, 0) || 1
  return Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!) + a.subarray(3).reduce((m, v, i) => m + Math.abs(v - b[i + 3]!), 0) / Math.max(sum(a), sum(b))
}
/** So much of that and the light is worked out anew. */
const OTHER = 0.05

/** What shines at an hour, as the Rust wants it (light.rs). The sea of clouds as one sees it from above, between its hollows and its crests. */
const shone = (sky: Sky, hour: number, sun: V3 = sky.sun): Float32Array => {
  const { glow, shade } = shines(sky), { hollow, crest } = airAt(hour), l = Math.hypot(...sun) || 1
  return Float32Array.of(...sun.map((v) => v / l), ...glow, ...shade, ...hollow.map((v, i) => v * 0.6 + crest[i as 0] * 0.22))
}

export function bounce(gl: GL) {
  let world: World | null = null, tex: WebGLTexture | null = null, crew: Crew | null = null, gone = false
  let work: Generator<unknown> | null = null, lots: Lot[] = [], whose: Uint32Array = new Uint32Array(0), bricks: Uint32Array = new Uint32Array(0)
  const index = new Uint8Array(SQUARES * 4), dirty = new Set<number>()
  /** Where each brick lies on the card, and how many squares of the index show it. */
  const slots = new Map<number, number>(), shown = new Map<number, number>()
  let free: number[] = [], much = 0, last = 0, flying = 0, left = 0
  let arrived: { lot: Lot; light: Float32Array; fine: number; bytes: Uint8Array }[] = []
  let day: Float32Array | null = null, cellar: Float32Array | null = null
  const began = { at: 0, near: 0, all: 0, good: 0, most: 0, sum: 0, pictures: 0 }

  const start = (w: World): void => {
    world = w
    void hire().then((c) => {
      if (gone || world !== w) return c?.leave()
      crew = c
      if (c) work = tells(w, c)
    })
  }
  const stop = (): void => {
    crew?.leave()
    crew = null
    world = null
    work = null
    lots = []
    arrived = []
    slots.clear()
    shown.clear()
    index.fill(0)
    much = flying = 0
  }
  /** Everything that has to be said, piece by piece. */
  function* tells(w: World, c: Crew): Generator<unknown> {
    const him = at, seen = eyes(w, 2.6, 9), { land } = w, oops = (e: Error): void => { if (!gone && world === w) console.error(`the light that comes back: ${e.message}`) }
    const lay = (part: readonly [number, number, number, number]): void => void c.ask('land', { y: land.y, tint: land.tint, side: land.side, cell: land.cell, half: land.half, part }, [], 0).catch(oops)
    c.ask('begin', { room: ROOM, stuffs: stuffs() }, [], 0).catch(oops)
    yield
    lay([him[0] - NEAR, him[2] - NEAR, him[0] + NEAR, him[2] + NEAR])
    yield
    let near = true
    const settle = (last: boolean, who: readonly number[]): void => void c.ask('settle', { last, eyes: last ? seen : around(seen, him) }, [], 0)
      .then((all) => c.tell('learn', { room: ROOM, all, wishes: wishes(), eyes: seen }, who)).then(([plan]) => { if (plan && world === w) plans(plan, !last) }).catch(oops)
    for (const { far, piece } of feed(w, him, roughOf)) {
      if (near && far > NEAR) {
        near = false
        settle(false, c.hands > 1 ? Array.from({ length: c.hands - 1 }, (_, i) => i + 1) : [0])
        yield
        lay([-1e4, -1e4, 1e4, 1e4])
        yield
      }
      const p = piece()
      if (p) c.ask('lay', p, p.frames ? [p.frames.buffer as ArrayBuffer] : [], 0).catch(oops)
      yield
    }
    settle(true, Array.from({ length: c.hands }, (_, i) => i))
  }
  const around = (seen: Float32Array, him: V3): Float32Array => Float32Array.from(Array.from({ length: seen.length / 3 }, (_, i) => i).filter((i) => Math.hypot(seen[i * 3]! - him[0], seen[i * 3 + 2]! - him[2]) < NEAR / 2).flatMap((i) => [...seen.subarray(i * 3, i * 3 + 3)]))

  /** Somebody has found out where points are wanted. `near`: only round him so far. */
  function plans(plan: { bricks: Uint32Array; whose: Uint32Array }, near: boolean): void {
    ;({ bricks, whose } = plan)
    const had = new Map(lots.flatMap((l) => l.bricks.map((b) => [b, l] as const))), groups = new Map<number, number[]>()
    for (const b of bricks) {
      const size = b >>> 30, k = size === 3 ? 0 : 1, key = ((b >>> 20) & 1023) >> k, key2 = ((b >>> 10) & 1023) >> k, key3 = (b & 1023) >> k
      const id = ((size * 1024 + key) * 1024 + key2) * 1024 + key3, some = groups.get(id)
      if (some) some.push(b)
      else groups.set(id, [b])
    }
    lots = [...groups.values()].map((some) => {
      const wide = SIZES[(some[0]! >>> 30) as 0] * 4, low = [0, 20, 10].map((s, a) => Math.min(...some.map((b) => (b >>> s) & 1023)) * wide + ROOM.low[a as 0]), high = [0, 20, 10].map((s, a) => (Math.max(...some.map((b) => (b >>> s) & 1023)) + 1) * wide + ROOM.low[a as 0])
      const mid = low.map((v, a) => (v + high[a]!) / 2) as unknown as V3, old = some.every((b) => had.has(b)) ? had.get(some[0]!) : undefined
      return { bricks: some, mid, half: (high[0]! - low[0]!) / 2, cellar: inCellar(mid), light: old?.light ?? null, fine: near ? 0 : (old?.fine ?? 0) * 0.99, busy: false }
    })
    if (near) lots = lots.filter((l) => far(l) < NEAR - 8)
    const here = new Set(bricks)
    for (const b of slots.keys()) if (!here.has(b) && !shown.get(b)) { free.push(slots.get(b)!); slots.delete(b) }
  }
  let at: V3 = [0, 0, 0]
  const far = ({ mid, half }: Lot): number => Math.hypot(...mid.map((v, a) => Math.max(0, Math.abs(v - at[a]!) - half)))
  const lightOf = (l: Lot): Float32Array => (l.cellar ? cellar! : day!)

  /** What to do next: first what has no light yet, then what has an old one, then what has only few rays; of each the nearest to him. */
  function asks(many: number): void {
    while (crew && day && flying < many) {
      let best: Lot | null = null, least = Infinity
      for (const l of lots) {
        if (l.busy) continue
        const old = l.light && l.light !== lightOf(l) ? same(l.light, lightOf(l)) : 0
        if (l.light && !old && l.fine >= 0.95) continue
        const cost = far(l) + (!l.light ? 0 : old ? Math.max(0, 120 - old * 400) : 500)
        if (cost < least) [best, least] = [l, cost]
      }
      if (!best) return
      const lot = best, light = lightOf(lot), fine = lot.light && lot.light !== light ? 0.5 : lot.light ? 1 : SOON
      lot.busy = true
      flying++
      crew.ask('shine', { light, which: Uint32Array.from(lot.bricks), fine }).then((bytes) => void arrived.push({ lot, light, fine, bytes }), () => {}).finally(() => { flying-- })
    }
  }

  /** One lot goes onto the card. */
  function lays({ lot, light, fine, bytes }: (typeof arrived)[number]): void {
    lot.busy = false
    if (!lots.includes(lot)) return
    openTexture(gl, tex, gl.TEXTURE_3D)
    lot.bricks.forEach((b, i) => {
      let slot = slots.get(b)
      if (slot === undefined) {
        slot = free.pop()
        if (slot === undefined) { left++; return }
        slots.set(b, slot)
      }
      gl.texSubImage3D(gl.TEXTURE_3D, 0, (slot % 8) * 6 * ACROSS, (Math.floor(slot / 8) % 50) * ACROSS, INDEX + Math.floor(slot / LAYER) * ACROSS, 6 * ACROSS, ACROSS, ACROSS, gl.RGBA, gl.UNSIGNED_BYTE, bytes, i * BYTES)
      if (!lot.light) points(b, slot)
    })
    lot.light = light
    lot.fine = fine
  }
  /** Its squares ask it from now on, unless they have a better one. */
  function points(b: number, slot: number): void {
    const size = b >>> 30, wide = SIZES[size as 0], [nx, ny, nz] = ROOM.n, [x0, y0, z0] = [(b & 1023) * wide, ((b >>> 20) & 1023) * wide, ((b >>> 10) & 1023) * wide]
    for (let y = y0; y < Math.min(y0 + wide, ny); y++) for (let z = z0; z < Math.min(z0 + wide, nz); z++) for (let x = x0; x < Math.min(x0 + wide, nx); x++) {
      const i = (y * nz + z) * nx + x, own = bricks[whose[i]!] === b
      if (!own && index[i * 4 + 3] && index[i * 4 + 2]! <= size) continue
      index[i * 4] = slot & 255
      index[i * 4 + 1] = slot >> 8
      index[i * 4 + 2] = size
      index[i * 4 + 3] = 255
      dirty.add(Math.floor(i / (WIDE * HIGH)))
    }
  }
  function told(): void {
    openTexture(gl, tex, gl.TEXTURE_3D)
    for (const layer of dirty) {
      const from = layer * WIDE * HIGH, rows = Math.ceil(Math.min(WIDE * HIGH, SQUARES - from) / WIDE), part = new Uint8Array(rows * WIDE * 4)
      part.set(index.subarray(from * 4, Math.min(SQUARES, from + rows * WIDE) * 4))
      gl.texSubImage3D(gl.TEXTURE_3D, 0, 0, 0, layer, WIDE, rows, 1, gl.RGBA, gl.UNSIGNED_BYTE, part)
      dirty.delete(layer)
      return
    }
  }
  const ready = (): void => {
    if (tex) return
    tex = gl.createTexture()
    openTexture(gl, tex, gl.TEXTURE_3D)
    gl.texStorage3D(gl.TEXTURE_3D, 1, gl.RGBA8, WIDE, HIGH, DEEP)
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_3D, k, v)
    free = Array.from({ length: ROOMS }, (_, i) => ROOMS - 1 - i)
  }

  BOUNCE.is = () => {
    const lit = lots.filter((l) => l.light === lightOf(l)).length
    return { much, lots: lots.length, lit, fine: lots.filter((l) => l.fine >= 0.95).length, close: lots.filter((l) => far(l) < SEEN && l.fine < 0.95).length, bricks: bricks.length, rooms: ROOMS, left, flying, waits: arrived.length, feeding: !!work, hands: crew?.hands ?? 0, MB: (WIDE * HIGH * DEEP * 4) / 1e6, ...began, mean: began.sum / Math.max(1, began.pictures) }
  }
  return {
    /** How much of it is to be seen in this picture. */
    much: (): number => (BOUNCE.off ? 0 : much),
    /** After each picture of the alp, the first whole one on. `waits`: nobody plays, and it may take as long as it likes. */
    follow(w: World, s: State, look: Look): void {
      BOUNCE.on = () => this.follow(w, s, { ...look, waits: true })
      const from = performance.now(), ours = look.waits || look.fine ? 400 : OURS
      if (w.map.id !== 'alp') { if (world) stop(); return }
      if (world && world.land !== w.land) stop()
      at = s.fall?.him.at ?? s.ride.at
      if (!world) {
        began.at = from
        ready()
        start(w)
      }
      const hour = look.hour?.at ?? 0, sky = weather(w, OUTSIDE, look, s.night), now = shone(sky, hour)
      if (!day || same(day, now) > OTHER) {
        day = now
        cellar = shone({ ...sky, glow: DARK.glow! }, hour, DARK.sun)
      }
      do {
        if (arrived.length) lays(arrived.shift()!)
        else if (work) { if (work.next().done) work = null } else break
      } while (performance.now() - from < ours)
      if (dirty.size && performance.now() - from < ours) do told(); while (dirty.size && performance.now() - from < ours)
      asks(ours > OURS ? 400 : (crew?.hands ?? 0) * 2)
      const close = lots.length && lots.every((l) => l.light || far(l) > SEEN)
      if (close && !dirty.size) {
        began.near ||= from - began.at
        much = look.waits ? 1 : Math.min(1, much + Math.max(0, from - last) / 1000 / OVER)
      }
      if (!work && lots.length && lots.every((l) => l.light)) began.all ||= from - began.at
      if (!work && lots.length && !flying && !arrived.length) began.good ||= from - began.at
      last = from
      const took = performance.now() - from
      began.most = Math.max(began.most, took)
      began.sum += took
      began.pictures++
    },
    bind(p: Pass): void {
      ready()
      bindTexture(gl, SLOTS.bounced, tex, gl.TEXTURE_3D)
      p.int('bounced', SLOTS.bounced)
    },
    dispose(): void {
      gone = true
      stop()
      gl.deleteTexture(tex)
    },
  }
}
/** Far from every place with a light of its own. */
const OUTSIDE: V3 = [330, 90, 180]
const inCellar = ([x, y, z]: V3): boolean => x > -22 && x < 42 && y > 18 && y < 44 && z > -44 && z < 47

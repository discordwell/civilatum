// All that moves, on the graphics card. Seventy people, machines and hats are near him, and sixty of them are as they were in the last picture (land/kept.ts). They stay where
// they lie on the card; only who has been drawn anew is sent. Whoever is drawn by his bones is sorted out on the way, once for each drawing of him.
import { FLOATS, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { MARK } from '../hero/bones'
import { STUFF } from '../types'
import { Moving, type Drawn } from '../land/kept'
import { seesBox, type Planes } from './eye'
import type { Begin } from './goes'
import type { GL, Pass } from './gpu'
import { isWritten, writings, type Writing } from './reading'
import { skinned, type Skinned } from './skin'
import type { Counted } from './still'
import { oneOf, type One } from './troupe'

/** So many corners of what moves are drawn or left out as one. */
export const BIT = 64 * 3
/** Times its size at which such a bit is two pixels high, and at which its shadow is no more than a speck. */
export const TINY = { seen: 600, shade: 170 }
/** Room for so many corners at first; and so much more than he needs now for each, for he may be larger in his next drawing. */
const ROOM = 1 << 16, SPARE = 1.2

type Point = [number, number, number]
interface Box { low: Point; high: Point }
/** One drawing, sorted: where its plain triangles are (from number to number) and how many corners they have, a box round each bit of them and one round all, and who in it has bones. `glass`: from which corner to which of
 * them there are panes, pair by pair. */
interface Sorted extends Box { runs: number[]; n: number; bits: Box[]; glass: number[]; ones: One[]; skins: Skinned[]; /** What is written on it. */ says: Writing[] }
/** Where it lies on the card: from which corner, with how much room; which drawing it is, and since when everybody lies as he does. */
interface Part extends Sorted { at: number; room: number; made: number; era: number }

const box = (): Box => ({ low: [Infinity, Infinity, Infinity], high: [-Infinity, -Infinity, -Infinity] })
const sorted = (): Sorted => ({ ...box(), runs: [], n: 0, bits: [], glass: [], ones: [], skins: [], says: [] })

/** Sorts what lies between two numbers of a sink. */
function sort(d: Float32Array, from: number, to: number, into: Sorted): void {
  const { runs, bits, glass, low, high } = into
  let [ones, skins, plain, written] = [0, 0, from, false]
  runs.length = glass.length = into.n = 0
  const lay = (until: number): void => {
    if (until <= plain) return
    runs.push(plain, until)
    into.n += (until - plain) / FLOATS
  }
  for (let i = from; i < to;) {
    // Nothing is made of a stuff so much less than nothing: there begins somebody with bones.
    const one = d[i + FLOATS - 1]! <= MARK ? oneOf(d, i, into.ones[ones]) : null
    const skin = d[i + FLOATS - 1]! <= MARK && !one ? skinned(d, i, into.skins[skins]) : null
    if (one) into.ones[ones++] = one
    if (skin) into.skins[skins++] = skin
    const long = one?.long ?? skin?.long
    written ||= !long && isWritten(d[i + FLOATS - 1]!)
    if (d[i + FLOATS - 1] === STUFF.pane) {
      const at = into.n + (i - plain) / FLOATS
      if (glass.at(-1) === at) glass[glass.length - 1] = at + 3
      else glass.push(at, at + 3)
    }
    if (long) lay(i)
    i += long ?? 3 * FLOATS
    if (long) plain = i
  }
  lay(to)
  into.ones.length = ones
  into.skins.length = skins
  into.says = []
  if (written) for (let r = 0; r < runs.length; r += 2) into.says.push(...writings(d, runs[r]!, runs[r + 1]!))
  low.fill(Infinity)
  high.fill(-Infinity)
  // Bit by bit, on through the runs.
  let k = 0, r = 0, i = runs[0] ?? 0, end = runs[1] ?? 0
  for (let done = 0; done < into.n; k++) {
    let [x0, y0, z0, x1, y1, z1] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
    let left = Math.min(BIT, into.n - done)
    done += left
    while (left > 0) {
      if (i >= end) {
        i = runs[r += 2]!
        end = runs[r + 1]!
      }
      const until = Math.min(end, i + left * FLOATS)
      left -= (until - i) / FLOATS
      for (; i < until; i += FLOATS) {
        const x = d[i]!, y = d[i + 1]!, z = d[i + 2]!
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
        if (z < z0) z0 = z
        if (z > z1) z1 = z
      }
    }
    const b = (bits[k] ??= box()), l = b.low, h = b.high
    l[0] = x0
    l[1] = y0
    l[2] = z0
    h[0] = x1
    h[1] = y1
    h[2] = z1
    for (let a = 0; a < 3; a++) {
      if (l[a]! < low[a]!) low[a] = l[a]!
      if (h[a]! > high[a]!) high[a] = h[a]!
    }
  }
}
/** What goes to the card for this picture, in one piece, and how many numbers of it there are; and what went there for the one before. */
let work = new Float32Array(1 << 19), worked = 0, last = new Float32Array(0)
/** Puts its plain triangles there, and says from which number on. */
function pack(d: Float32Array, { runs, n }: Sorted): number {
  const from = worked, need = worked + n * FLOATS
  if (need > work.length) {
    const more = new Float32Array(need * 2)
    more.set(work.subarray(0, worked))
    work = more
  }
  for (let r = 0; r < runs.length; r += 2) {
    work.set(d.subarray(runs[r], runs[r + 1]), worked)
    worked += runs[r + 1]! - runs[r]!
  }
  return from
}

/** Corners on the card, as they come out of a sink. */
function lane(gl: GL) {
  const vao = gl.createVertexArray(), vbo = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  for (const [i, size, at] of [[0, 3, 0], [1, 3, 3], [2, 3, 6], [3, 1, 9]] as const) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, at * 4)
  }
  gl.bindVertexArray(null)
  return {
    vao, vbo,
    dispose() {
      gl.deleteBuffer(vbo)
      gl.deleteVertexArray(vao)
    },
  }
}

/** Corners that somebody sends by himself, and draws as whatever moves is (pools.ts). */
export function stream(gl: GL) {
  const { vao, vbo, dispose } = lane(gl)
  return {
    fill(m: Sink) {
      gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
      gl.bufferData(gl.ARRAY_BUFFER, m.data, gl.STREAM_DRAW, 0, m.n)
    },
    draw(from: number, to: number) {
      if (to <= from) return
      gl.bindVertexArray(vao)
      gl.drawArrays(gl.TRIANGLES, from, to - from)
    },
    dispose,
  }
}

export function moving(gl: GL) {
  const stay = lane(gl), pass = lane(gl), many = gl.getExtension('WEBGL_multi_draw')
  let parts = new WeakMap<Drawn, Part>()
  /** Everybody who stays lies one behind the other up to `end`. When there is no more room all of them are laid anew. */
  let room = 0, end = 0, era = 0
  const shown: Part[] = []
  /** What is new in every picture, and he. */
  const fresh = sorted(), him = sorted()
  /** From which number of what was sent, to which corner of those who stay, how many corners. */
  const moves: number[] = []
  const ones: One[] = [], skins: Skinned[] = []
  let [others, otherSkins] = [0, 0]
  let first = new Int32Array(256), count = new Int32Array(256), runs = 0
  /** Where whatever moves was in the picture before, corner for corner (goes.ts), made when somebody first asks for it: of those who stay, and of what is new in every picture. Who has been drawn anew with as many corners as he had
   * has gone from there to here; of everybody else nobody knows it. `went`: from which corner of those who stay, how many; `had`: how many corners of the others, and of him, there were. */
  let old: { stay: WebGLBuffer; pass: WebGLBuffer; stays: WebGLVertexArrayObject; passes: WebGLVertexArrayObject; room: number; era: number } | null = null, asked = false
  let went: number[] = [], had = { fresh: -1, him: -1, n: 0 }, same = { fresh: false, him: false }
  const pairs = (now: WebGLBuffer, then: WebGLBuffer): WebGLVertexArrayObject => {
    const vao = gl.createVertexArray()!
    gl.bindVertexArray(vao)
    for (const [i, buffer] of [now, then].entries()) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, 3, gl.FLOAT, false, FLOATS * 4, 0)
    }
    gl.bindVertexArray(null)
    return vao
  }

  const makeRoom = (all: readonly Drawn[]): void => {
    const need = all.reduce((sum, d) => sum + Math.ceil((d.n / FLOATS) * SPARE), 0)
    room = Math.max(room, ROOM, Math.ceil(need * 1.6))
    gl.bindBuffer(gl.ARRAY_BUFFER, stay.vbo)
    gl.bufferData(gl.ARRAY_BUFFER, room * FLOATS * 4, gl.DYNAMIC_COPY)
    era++
    end = 0
  }
  /** False if there is no room left. */
  const settle = (who: Drawn): boolean => {
    let part = parts.get(who), stays = false
    if (!part) parts.set(who, part = { ...sorted(), at: 0, room: 0, made: -1, era: -1 })
    if (part.made !== who.made || part.era !== era) {
      const was = part.n
      stays = part.era === era
      sort(who.data, 0, who.n, part)
      stays &&= part.n === was
      if (part.era !== era || part.n > part.room) {
        const wants = Math.ceil(part.n * SPARE)
        part.era = -1
        if (end + wants > room) return false
        part.at = end
        part.room = wants
        part.era = era
        end += wants
      }
      if (part.n) moves.push(pack(who.data, part), part.at, part.n, +stays)
      part.made = who.made
    }
    shown.push(part)
    return true
  }

  /** Puts aside where everybody was, before what is new is written over it. */
  const keeps = (): void => {
    if (!old) old = { stay: gl.createBuffer()!, pass: gl.createBuffer()!, stays: null!, passes: null!, room: 0, era: -1 }
    if (!old.stays) {
      old.stays = pairs(stay.vbo, old.stay)
      old.passes = pairs(pass.vbo, old.pass)
    }
    same = { fresh: had.fresh === fresh.n && fresh.n > 0, him: had.him === him.n && him.n > 0 }
    gl.bindBuffer(gl.ARRAY_BUFFER, old.pass)
    // Both lie in it as they lie in the new one only if there are as many of the first of them.
    if (same.fresh || (same.him && had.fresh === fresh.n)) gl.bufferData(gl.ARRAY_BUFFER, last, gl.STREAM_DRAW, 0, had.n)
    else same.him = false
    const from = went
    went = []
    for (let i = 0; i < moves.length; i += 4) if (moves[i + 3]) went.push(moves[i + 1]!, moves[i + 2]!)
    if (old.room !== room || old.era !== era) {
      gl.bindBuffer(gl.ARRAY_BUFFER, old.stay)
      gl.bufferData(gl.ARRAY_BUFFER, room * FLOATS * 4, gl.DYNAMIC_COPY)
      Object.assign(old, { room, era })
      from.length = 0
    }
    if (!went.length) return
    gl.bindBuffer(gl.COPY_READ_BUFFER, stay.vbo)
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, old.stay)
    for (let i = 0; i < went.length; i += 2) gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, went[i]! * FLOATS * 4, went[i]! * FLOATS * 4, went[i + 1]! * FLOATS * 4)
    gl.bindBuffer(gl.COPY_READ_BUFFER, null)
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null)
  }

  const run = (from: number, n: number): void => {
    if (runs === first.length) {
      const [a, b] = [new Int32Array(runs * 2), new Int32Array(runs * 2)]
      a.set(first)
      b.set(count)
      ;[first, count] = [a, b]
    }
    first[runs] = from
    count[runs++] = n
  }
  const draw = (vao: WebGLVertexArrayObject, cost: Counted): void => {
    if (!runs) return
    gl.bindVertexArray(vao)
    for (let i = 0; i < runs; i++) cost.triangles += count[i]! / 3
    if (many) many.multiDrawArraysWEBGL(gl.TRIANGLES, first, 0, count, 0, runs)
    else for (let i = 0; i < runs; i++) gl.drawArrays(gl.TRIANGLES, first[i]!, count[i]!)
    cost.calls += many ? 1 : runs
    runs = 0
  }
  /** Which bits of it one sees, those side by side as one run. */
  const look = ({ low, high, n, bits }: Sorted, at: number, see: Planes, eye: V3, far: number): void => {
    if (!n || !seesBox(see, low, high)) return
    let from = -1
    for (let k = 0; k * BIT < n; k++) {
      const b = bits[k]!, l = b.low, h = b.high
      const dx = (l[0] + h[0]) / 2 - eye[0], dy = (l[1] + h[1]) / 2 - eye[1], dz = (l[2] + h[2]) / 2 - eye[2]
      const wide = (Math.hypot(h[0] - l[0], h[1] - l[1], h[2] - l[2]) / 2) * (far + 1)
      const on = dx * dx + dy * dy + dz * dz < wide * wide && seesBox(see, l, h)
      if (on && from < 0) from = k * BIT
      if (on || from < 0) continue
      run(at + from, k * BIT - from)
      from = -1
    }
    if (from >= 0) run(at + from, n - from)
  }
  return {
    /** Everybody with bones who is in this picture, the last of them his: from number `others` and `otherSkins` on. */
    ones, skins,
    others: () => others,
    otherSkins: () => otherSkins,
    /** All that is written on whatever moves. */
    *says(): Generator<Writing> {
      for (const p of shown) yield* p.says
      yield* fresh.says
    },
    /** Something moves; and he is there. */
    some: () => shown.length > 0 || fresh.n > 0 || others > 0 || otherSkins > 0,
    he: () => him.n > 0 || ones.length > others || skins.length > otherSkins,
    /** `hero`: at which corner of the sink he begins. All before him moves somewhere on the map, and so does whoever is kept. */
    fill(m: Sink, hero: number, remembers = false) {
      const kept = m instanceof Moving ? m.kept : []
      asked = remembers
      if (remembers) [work, last] = [last, work]
      sort(m.data, 0, hero * FLOATS, fresh)
      sort(m.data, hero * FLOATS, m.n, him)
      worked = 0
      pack(m.data, fresh)
      pack(m.data, him)
      const before = worked
      shown.length = moves.length = 0
      if (!room) makeRoom(kept)
      if (!kept.every(settle)) {
        makeRoom(kept)
        shown.length = moves.length = 0
        worked = before
        kept.forEach(settle)
      }
      // All of it goes over at once, and the card itself brings each to his place: written there from here, one after the other, the whole buffer was copied for each of them
      // as long as the last picture was still being drawn from it.
      gl.bindBuffer(gl.ARRAY_BUFFER, pass.vbo)
      gl.bufferData(gl.ARRAY_BUFFER, work, gl.STREAM_DRAW, 0, worked)
      if (remembers) keeps()
      if (moves.length) {
        gl.bindBuffer(gl.ARRAY_BUFFER, pass.vbo)
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, stay.vbo)
        for (let i = 0; i < moves.length; i += 4) gl.copyBufferSubData(gl.ARRAY_BUFFER, gl.COPY_WRITE_BUFFER, moves[i]! * 4, moves[i + 1]! * FLOATS * 4, moves[i + 2]! * FLOATS * 4)
        gl.bindBuffer(gl.COPY_WRITE_BUFFER, null)
      }
      had = { fresh: fresh.n, him: him.n, n: worked }
      ones.length = skins.length = 0
      for (const p of shown) {
        ones.push(...p.ones)
        skins.push(...p.skins)
      }
      ones.push(...fresh.ones)
      skins.push(...fresh.skins)
      others = ones.length
      otherSkins = skins.length
      ones.push(...him.ones)
      skins.push(...him.skins)
    },
    /** All that moves and is in sight. A bit further from the eye than `far` times its size is too small to be missed. */
    seen(see: Planes, eye: V3, far: number, cost: Counted) {
      for (const p of shown) look(p, p.at, see, eye, far)
      draw(stay.vao, cost)
      look(fresh, 0, see, eye, far)
      draw(pass.vao, cost)
    },
    /** Is there glass among it? And that alone, wherever it is. */
    glass: () => fresh.glass.length > 0 || shown.some((p) => p.glass.length > 0),
    panes(cost: Counted) {
      const each = ({ glass }: Sorted, at: number): void => { for (let i = 0; i < glass.length; i += 2) run(at + glass[i]!, glass[i + 1]! - glass[i]!) }
      for (const p of shown) each(p, p.at)
      draw(stay.vao, cost)
      each(fresh, 0)
      draw(pass.vao, cost)
    },
    /** What of him has no bones. */
    hero(cost: Counted) {
      if (him.n) run(fresh.n, him.n)
      draw(pass.vao, cost)
    },
    /** Whoever has been drawn anew for this picture, as he is, with how he was (goes.ts). */
    went(p: Pass, begin: Begin, cost: Counted): void {
      if (!asked || !old || (!went.length && !same.fresh && !same.him)) return
      begin(p, [0.06, 0.06])
      for (let i = 0; i < went.length; i += 2) run(went[i]!, went[i + 1]!)
      draw(old.stays, cost)
      if (same.fresh) run(0, fresh.n)
      if (same.him) run(fresh.n, him.n)
      draw(old.passes, cost)
    },
    dispose() {
      if (old) {
        gl.deleteBuffer(old.stay)
        gl.deleteBuffer(old.pass)
        gl.deleteVertexArray(old.stays)
        gl.deleteVertexArray(old.passes)
        old = null
      }
      stay.dispose()
      pass.dispose()
      parts = new WeakMap()
    },
  }
}

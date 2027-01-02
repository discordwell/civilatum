// The painter of the wood of the alp: its floor, what grows on it, the light that falls through it. One place of the map has one (Place.grove), and everything here is made on its land once.
import { CORNER, Plant } from '../../../alp/flora/leafage'
import { CORNER as FLOOR } from '../../../alp/places/wood/floor'
import { BED, bed, SPRIG, type Bed } from '../../../alp/places/wood/sown'
import { CROWN, KINDS, type Kind, type Near, type SprigKind } from '../../../alp/places/wood/sprigs'
import type { Grove, State, V3, World } from '../../../types'
import { seesBox, planes, type View } from '../../eye'
import type { Hides } from '../../hidden'
import { SHAFTS } from '../../../alp/places/wood/plan'
import { bindTexture, pass, type GL, type Pass, type Target } from '../../gpu'
import type { Counted, Much } from '../../still'
import { styled } from '../../surface'
import { GROUND_FRAGMENT, GROUND_VERTEX } from './ground'
import { alarmed } from '../../../alp/places/wood/anthill'
import { ants } from './ants'
import { DUST, DUST_FRAGMENT, DUST_VERTEX, PILLAR, pillar, SHAFT_FRAGMENT, SHAFT_VERTEX } from './shafts'
import { SPRIG_FRAGMENT, SPRIG_VERTEX } from './sprig'
import { SLOTS } from '../../slots'
import { tiles } from './tiles'
import { spun } from './web'
import { webOf } from '../../../alp/places/wood/web'

/** From so many metres on a square of the floor is drawn with a sixteenth of its triangles, by how good the picture is. */
const FINE = [44, 30, 20, 12] as const
/** So much nearer the finer nets begin and everything ends, and so many of the small ones are left, on a weaker machine. */
const LESS = [{ near: 1, small: 1 }, { near: 0.7, small: 0.75 }, { near: 0.45, small: 0.55 }, { near: 0.25, small: 0.35 }] as const
/** Six wheels: as near as that one sees at the best quality all that a plant has. */
export const SIX = 15.6
/** From far off the wood is its boughs, five thousand of them: on a weaker machine every second is left from so many metres on, and then every third, each so much larger (the dark in the middle of their crown closes what is left between them); and from so many on nobody sees its floor for trunks. */
const FAR_OFF = [{ half: Infinity, third: Infinity, floor: Infinity }, { half: 400, third: Infinity, floor: 130 }, { half: 300, third: 450, floor: 100 }, { half: 200, third: 320, floor: 60 }] as const, LARGER = [1, 1, 1.15, 1.25] as const
/** Where the picture's depth is read. */
const DEEP = 9
/** What covers the ground by the thousand, and lies in squares; everything else is there once and for all. */
const SMALL = ['star', 'feather', 'sorrel', 'litter'] as const satisfies readonly SprigKind[]
/** And those: how far each of them reaches from its foot, in metres, at the most; and how far to its sides where it is as high as the lens (below 0: it is never that low). */
const LARGE = { fern: 9, bilberry: 5, young: 14, snag: 12, bough: 30, crown: CROWN, bonnet: 2 } as const
const BROAD: Partial<Record<SprigKind, number>> = { fern: 6.5, bilberry: 3, young: 3.6, snag: -1, bough: -1, spray: -1, crown: -1, bonnet: 0.6, sorrel: 0.9 }
/** Metres he goes, and how far he turns, until it is looked at anew which of them are in the picture. */
const AGAIN = { goes: 1.5, turns: 0.12 }
/**
 * From a tree that stands so many metres off one sees no needles any more (sprigs.ts: a `spray`, and no `bough`), nor where the finer nets of a bough end. How far that may point away from the eye, as a cosine, before it is behind its crown. And so many metres earlier
 * than it is needed a tree behind the wall gets its far boughs: what is in the picture is looked at anew only now and then (`AGAIN`).
 */
const AFAR = { stands: 150, away: 0.6, sooner: 4 } as const
interface Net { vao: WebGLVertexArrayObject; n: number }
interface Picked { n: number; list: Float32Array; buffer: WebGLBuffer }

export function groves(gl: GL, w: World) {
  const place = w.map.places.find((p) => p.grove)
  if (!place) return null
  const wooden = tiles(gl)
  const buffers: WebGLBuffer[] = [], arrays: WebGLVertexArrayObject[] = []
  const buffer = (kind: number, data: Float32Array | Uint16Array): WebGLBuffer => { const b = gl.createBuffer()!; gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); buffers.push(b); return b }
  const array = (): WebGLVertexArrayObject => { const a = gl.createVertexArray()!; gl.bindVertexArray(a); arrays.push(a); return a }
  const attribute = (i: number, size: number, of: number, from: number, each = 0): void => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, of * 4, from * 4); gl.vertexAttribDivisor(i, each) }
  let programs: { ground: Pass; sprig: Pass; shaft: Pass; dust: Pass } | null = null
  const all = () => (programs ??= { ground: pass(gl, GROUND_VERTEX, GROUND_FRAGMENT, [...styled('alp'), 'GROUND']), sprig: pass(gl, SPRIG_VERTEX, SPRIG_FRAGMENT, [...styled('alp'), 'SPRIG']),
    shaft: pass(gl, SHAFT_VERTEX, SHAFT_FRAGMENT, [...styled('alp'), 'SHAFT']), dust: pass(gl, DUST_VERTEX, DUST_FRAGMENT, [...styled('alp'), 'DUST']) })
  let made: { grove: Grove; cloths: WebGLVertexArrayObject[]; pillars: WebGLVertexArrayObject; grains: WebGLVertexArrayObject; web: ReturnType<typeof spun>; ants: ReturnType<typeof ants> } | null = null
  /** The picture without its depth: that is read here. */
  const loose = gl.createFramebuffer()!
  function* load(): Generator<unknown, void, void> {
    all()
    const paints = wooden.load()
    paints.next()
    const grove = yield* place!.grove!(w)
    yield
    const { cloths, fine, coarse } = grove.floor, both = new Uint16Array(fine.length + coarse.length)
    both.set(fine)
    both.set(coarse, fine.length)
    gl.bindVertexArray(null)
    const order = buffer(gl.ELEMENT_ARRAY_BUFFER, both)
    const list: WebGLVertexArrayObject[] = []
    for (const [i, c] of cloths.entries()) {
      list.push(array())
      buffer(gl.ARRAY_BUFFER, c.data)
      attribute(0, 3, FLOOR, 0)
      attribute(1, 2, FLOOR, 3)
      attribute(2, 3, FLOOR, 5)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, order)
      if (i % 12 === 11) yield
    }
    const light = buffer(gl.ARRAY_BUFFER, Float32Array.from(SHAFTS.flat())), pillars = array()
    attribute(1, 4, 4, 0, 1)
    buffer(gl.ARRAY_BUFFER, pillar())
    attribute(0, 2, 2, 0)
    const grains = array()
    gl.bindBuffer(gl.ARRAY_BUFFER, light)
    attribute(1, 4, 4, 0, DUST)
    buffer(gl.ARRAY_BUFFER, Float32Array.of(0, 1, 2, 3))
    attribute(0, 1, 1, 0)
    gl.bindVertexArray(null)
    made = { grove, cloths: list, pillars, grains, web: spun(gl, grove.web), ants: ants(gl, grove.ants, grove.hill) }
    // Asked for now, they are ready before anybody meets them.
    me.tries()
    yield* paints
  }
  let loading: Generator<unknown, void, void> | null = load()
  const names = Object.keys(KINDS) as SprigKind[], nets = new Map<string, Net>(), beds = new Map<number, Bed>()
  /** A kind as the card has it, made when it is first asked for. */
  const net = (kind: SprigKind, near: Near): Net => {
    const key = `${kind} ${near}`, had = nets.get(key)
    if (had) return had
    const p = new Plant(), one = { vao: array(), n: 0 }
    KINDS[kind].draw(p, near)
    one.n = p.data.length / CORNER
    buffer(gl.ARRAY_BUFFER, Float32Array.from(p.data))
    for (const [i, many, at] of [[0, 4, 0], [1, 4, 4], [2, 4, 8], [3, 2, 12]] as const) attribute(i, many, CORNER, at)
    gl.bindVertexArray(null)
    nets.set(key, one)
    return one
  }
  const picked: Picked[] = names.flatMap(() => [0, 1, 2].map(() => { const b = gl.createBuffer()!; buffers.push(b); return { n: 0, list: new Float32Array(SPRIG * 64), buffer: b } }))
  const take = (p: Picked, from: Float32Array, q: number): void => {
    const o = p.n++ * SPRIG
    if (o + SPRIG > p.list.length) { const more = new Float32Array(p.list.length * 2); more.set(p.list); p.list = more }
    for (let m = 0; m < SPRIG; m++) p.list[o + m] = from[q + m]!
  }
  let seen: { at: readonly number[]; ahead: readonly number[]; wide: number; level: number; blurs?: number } | null = null
  const gather = ({ floor, standing }: Grove, { at, ahead, wide, high }: View, level: number, much: Much): void => {
    if (seen && seen.level === level && seen.wide === wide && seen.blurs === much.blurs && Math.hypot(at[0] - seen.at[0]!, at[1] - seen.at[1]!, at[2] - seen.at[2]!) < AGAIN.goes && Math.hypot(...ahead.map((v, i) => v - seen!.ahead[i]!)) < AGAIN.turns) return
    seen = { at: [...at], ahead: [...ahead], wide, level, blurs: much.blurs }
    for (const p of picked) p.n = 0
    const { near: nearer, small } = LESS[level as 0]!, open = Math.min(1.5, Math.atan(Math.hypot(wide, high)) + AGAIN.turns), [c, s] = [Math.cos(open), Math.sin(open)]
    /** Outside of the cone of what one sees, by more than so many metres. */
    const out = (x: number, y: number, z: number, r: number): boolean => { const d = x * ahead[0] + y * ahead[1] + z * ahead[2], off = Math.sqrt(Math.max(0, x * x + y * y + z * z - d * d)); return d * s - off * c < -r }
    const pick = (kind: SprigKind, list: Float32Array, size: number): void => {
      const { near, thins = 1 } = KINDS[kind] as Kind, k = names.indexOf(kind) * 3, n = list.length / SPRIG, first = level ? near[0] * nearer : Math.max(near[0], SIX), last = near[2] * (level ? 0.5 + 0.5 * nearer : 1)
      for (let i = 0; i < n; i++) {
        const q = i * SPRIG, x = list[q]! - at[0], y = list[q + 1]! - at[1], z = list[q + 2]! - at[2], d = Math.sqrt(x * x + y * y + z * z)
        if (d > last || out(x, y, z, size * list[q + 3]! + AGAIN.goes)) continue
        // They lie in no order, so the first of them are as good as all.
        if (thins < 1 && i / n > (1 - (1 - thins) * Math.min(1, Math.max(0, d / near[2] - 0.16) / 0.5)) * small) continue
        take(picked[k + (d < first ? 0 : d < near[1] * nearer ? 1 : 2)]!, list, q)
      }
    }
    /** What hangs on a spruce: each bough with its needles, or as one sees it from afar. `own`: it has needles of its own, and only gets those from afar. */
    const hang = (list: Float32Array, own: boolean): void => {
      const n = list.length / SPRIG, fine = names.indexOf('bough') * 3, whole = names.indexOf('spray') * 3, near0 = KINDS.bough.near[0] * nearer, near1 = KINDS.bough.near[1] * nearer, whole1 = KINDS.spray.near[1] * nearer, from = (AFAR.stands * nearer) ** 2, { half, third } = FAR_OFF[level as 0]!
      for (let i = 0; i < n; i++) {
        const q = i * SPRIG, x = list[q]! - at[0], y = list[q + 1]! - at[1], z = list[q + 2]! - at[2], flat = x * x + z * z, d = Math.sqrt(flat + y * y)
        if (out(x, y, z, LARGE.bough * list[q + 3]! + AGAIN.goes)) continue
        // One on the other side of its crown nobody sees: that is closed.
        if (d >= near0 && x * Math.cos(list[q + 7]!) - z * Math.sin(list[q + 7]!) > AFAR.away * d) continue
        const every = d < half ? 1 : d < third ? 2 : 3
        if (i % every) continue
        const to = picked[own || (d >= near0 && (d >= near1 || flat >= from)) ? whole + (d < whole1 ? 1 : 2) : fine + (d < near0 ? 0 : 1)]!
        take(to, list, q)
        if (every > 1) to.list[(to.n - 1) * SPRIG + 3]! *= LARGER[every]!
      }
    }
    for (const [kind, size] of Object.entries(LARGE) as [keyof typeof LARGE, number][]) if (kind !== 'bough' && standing.all[kind]) pick(kind, standing.all[kind]!, size)
    if (standing.all.bough) hang(standing.all.bough, false)
    for (const { middle, from, boughs, crown } of standing.outer) {
      // Just where the painter of props goes over from its needles to its trunk (still.ts).
      const d = Math.hypot(middle[0] - at[0], middle[1] - at[1], middle[2] - at[2])
      if (d < from * (d > (much.blurs ?? Infinity) ? much.plain / 2 : much.plain) - AFAR.sooner) continue
      pick('crown', crown, LARGE.crown)
      hang(boughs, true)
    }
    const reach = Math.max(...SMALL.map((k) => KINDS[k].near[2])), on = (v: number): number => Math.floor(v / BED)
    for (let j = on(at[2] - reach); j <= on(at[2] + reach); j++) for (let i = on(at[0] - reach); i <= on(at[0] + reach); i++) {
      const [x, z] = [(i + 0.5) * BED - at[0], (j + 0.5) * BED - at[2]], r = BED * 0.71
      if (Math.hypot(x, z) - r > reach || i < -40 || i > -12 || j < -40 || j > -14) continue
      const key = (i + 64) * 256 + j + 64
      let b = beds.get(key)
      if (!b) beds.set(key, (b = bed(floor, i, j)))
      for (const kind of SMALL) if (b[kind]) pick(kind, b[kind]!, 1.5)
    }
    for (const { n, list, buffer } of picked) if (n) { gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, list.subarray(0, n * SPRIG), gl.DYNAMIC_DRAW) }
  }
  const counted: Record<string, [many: number, triangles: number]> = {}
  const me = {
    *load(): Generator<unknown, void, void> {
      for (let x; loading && !(x = loading.next()).done;) yield x.value
      loading = null
    },
    /** All of it at once: before anybody puts a program on, for it is painted with one of its own (paint.ts). */
    ready(): void { if (loading) for (const _ of me.load()); },
    /** What a program that asks for the tiles has to be told. */
    bind(p: Pass): void {
      if (!p.at('woody')) return
      bindTexture(gl, SLOTS.woody, wooden.picture(), gl.TEXTURE_2D_ARRAY)
      p.int('woody', SLOTS.woody)
    },
    /** What hides and is hidden. `begin` gives a program what they all get. */
    draw(s: State, view: View, level: number, much: Much, begin: (p: Pass) => void, cost: Counted, hides?: Hides | null): void {
      if (loading) for (const _ of me.load());
      const { grove, cloths } = made!, see = planes(view.vp), { ground } = all(), [x, , z] = view.at
      const { floor } = grove
      begin(ground)
      for (const [i, c] of floor.cloths.entries()) {
        const low: V3 = [c.x, c.low, c.z], high: V3 = [c.x + 16, c.high, c.z + 16]
        if (!seesBox(see, low, high) || hides?.box(low, high)) continue
        const away = Math.hypot(Math.max(c.x - x, 0, x - c.x - 16), Math.max(c.z - z, 0, z - c.z - 16)), far = away > FINE[level as 0]!
        if (away > FAR_OFF[level as 0]!.floor) continue
        gl.bindVertexArray(cloths[i]!)
        gl.drawElements(gl.TRIANGLES, far ? floor.coarse.length : floor.fine.length, gl.UNSIGNED_SHORT, far ? floor.fine.length * 2 : 0)
        cost.triangles += (far ? floor.coarse.length : floor.fine.length) / 3
        cost.calls++
      }
      const { sprig } = all()
      gather(grove, view, level, much)
      begin(sprig)
      for (const [i, kind] of names.entries()) for (const near of [0, 1, 2] as const) {
        const { n, buffer } = picked[i * 3 + near]!
        if (!n) continue
        const { limp, near: metres, thins = 1 } = KINDS[kind] as Kind, one = net(kind, near)
        gl.uniform4f(sprig.at('how'), limp, metres[2] * (level ? 0.5 + 0.5 * LESS[level as 0]!.near : 1), thins < 1 ? 1.6 : 1, Number(kind === 'star' || kind === 'feather'))
        gl.uniform1f(sprig.at('broad'), BROAD[kind] ?? 0.4)
        // The rim of a bough from afar fills a part of a pixel (sprig.ts). Whose the pixel is stays as it was: that is what its last number says to the film.
        const soft = kind === 'spray'
        if (soft) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        gl.colorMask(true, true, true, !soft)
        gl.bindVertexArray(one.vao)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        attribute(4, 4, SPRIG, 0, 1)
        attribute(5, 4, SPRIG, 4, 1)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, one.n, n)
        gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE)
        cost.triangles += (one.n / 3) * n
        cost.calls++
        counted[`${kind} ${near}`] = [n, (one.n / 3) * n]
      }
      gl.colorMask(true, true, true, true)
      gl.bindVertexArray(null)
      made!.ants.draw(alarmed(s), view, begin, level, cost)
    },
    /** What one sees in the air, over all that is there: when the picture is settled. */
    air(s: State, view: View, screen: Target, level: number, begin: (p: Pass) => void, cost: Counted): void {
      if (loading) for (const _ of me.load());
      if (Math.hypot(view.at[0] + 204, view.at[2] + 216) > 330) return
      const { pillars, grains, web } = made!, { shaft, dust } = all()
      gl.bindFramebuffer(gl.FRAMEBUFFER, loose)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, screen.color, 0)
      gl.viewport(0, 0, screen.w, screen.h)
      gl.disable(gl.DEPTH_TEST)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.colorMask(true, true, true, false)
      const told = (p: Pass): void => {
        begin(p)
        bindTexture(gl, DEEP, screen.depth)
        p.int('depth', DEEP)
        gl.uniform3fv(p.at('ahead'), view.ahead)
        gl.uniform3fv(p.at('right'), view.right)
        gl.uniform3fv(p.at('up'), view.up)
        gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
      }
      web.draw(s, webOf(s), view, told, level, cost)
      // Light in the air only ever adds to what is behind it. Laid over the picture in its own colour it was darker than the clouds as soon as the sun had gone: black bars between the trunks (two art directors, 2027-01-02).
      gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE)
      told(shaft)
      gl.uniform1f(shaft.at('steps'), [6, 5, 4, 3][level]!)
      gl.enable(gl.CULL_FACE)
      gl.cullFace(gl.FRONT)
      gl.bindVertexArray(pillars)
      gl.drawArraysInstanced(gl.TRIANGLES, 0, PILLAR, SHAFTS.length)
      gl.cullFace(gl.BACK)
      gl.disable(gl.CULL_FACE)
      cost.triangles += (PILLAR / 3) * SHAFTS.length
      cost.calls++
      if (level < 2) {
        told(dust)
        gl.bindVertexArray(grains)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SHAFTS.length * DUST)
        cost.triangles += SHAFTS.length * DUST * 2
        cost.calls++
      }
      gl.bindVertexArray(null)
      gl.colorMask(true, true, true, true)
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
    },
    counted,
    tries(): void { all(); made?.web.tries(); made?.ants.tries() },
    dispose(): void {
      wooden.dispose()
      made?.web.dispose()
      made?.ants.dispose()
      gl.deleteFramebuffer(loose)
      for (const b of buffers) gl.deleteBuffer(b)
      for (const a of arrays) gl.deleteVertexArray(a)
      for (const p of Object.values(programs ?? {})) p.dispose()
    },
  }
  return me
}

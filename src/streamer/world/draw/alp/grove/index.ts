// The painter of the wood of the alp: its floor, what grows on it, the light that falls through it. One place of the map has one (Place.grove), and everything here is made on its land once.
import { CORNER, Plant, step } from '../../../alp/flora/leafage'
import { CORNER as FLOOR } from '../../../alp/places/wood/floor'
import { BED, bed, SPRIG, type Bed } from '../../../alp/places/wood/sown'
import { CROWN } from '../../../alp/places/wood/fir'
import { KINDS, type SprigKind } from '../../../alp/places/wood/sprigs'
import type { Kind, Near } from '../../../alp/places/wood/strips'
import type { Grove, State, V3, World } from '../../../types'
import { seesBox, planes, type View } from '../../eye'
import type { Hides } from '../../hidden'
import { SHAFTS } from '../../../alp/places/wood/plan'
import { bindTexture, pass, type GL, type Pass, type Target } from '../../gpu'
import type { Counted } from '../../still'
import { styled } from '../../surface'
import { GROUND_FRAGMENT, GROUND_VERTEX } from './ground'
import { alarmed } from '../../../alp/places/wood/anthill'
import { ants } from './ants'
import { DUST, DUST_FRAGMENT, DUST_VERTEX, PILLAR, pillar, SHAFT_FRAGMENT, SHAFT_VERTEX, shines } from './shafts'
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
const LARGE = { fern: 9, bilberry: 5, young: 16, snag: 12, stub: 3, bough: 30, crown: CROWN, bonnet: 2 } as const
const BROAD: Partial<Record<SprigKind, number>> = { fern: 6.5, bilberry: 3, young: 3.6, snag: -1, stub: -1, bough: -1, branch: -1, spray: -1, crown: -1, bonnet: 0.6, sorrel: 0.9 }
/** Metres he goes, and how far he turns, until it is looked at anew which of them are in the picture. */
const AGAIN = { goes: 1.5, turns: 0.12 }
/**
 * From a tree that stands so many metres off one sees its boughs whole (sprigs.ts: a `spray`, and no `bough`): till there each is made of its shoots, fewer and larger ones the farther off. How far one may point away from the eye, as a cosine, before it is behind its crown.
 * And the dark in the middle of a crown is so much of its breadth where one sees into it, `plain` where its boughs are plainer, for from there no trunk shows through a crown, and all of it only behind whole ones, over so many metres.
 */
const AFAR = { stands: KINDS.branch.near[2], away: 0.6, slim: 0.14, plain: 0.46, fills: 40 } as const
/** At the most so many boughs have all their shoots, the nearest ones, and so many more the broader ones: whoever stands under the crowns has a thousand of them over him. */
const FULL = [{ all: 100, broad: 250 }, { all: 70, broad: 180 }, { all: 40, broad: 110 }, { all: 20, broad: 60 }] as const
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
  let programs: { ground: Pass; sprig: Pass; /** For what has no holes and is not cut out of anything: it never throws a point away, and so the card does not paint what lies behind it. */ whole: Pass; shaft: Pass; dust: Pass } | null = null
  const all = () => (programs ??= { ground: pass(gl, GROUND_VERTEX, GROUND_FRAGMENT, [...styled('alp'), 'GROUND']), sprig: pass(gl, SPRIG_VERTEX, SPRIG_FRAGMENT, [...styled('alp'), 'SPRIG']), whole: pass(gl, SPRIG_VERTEX, SPRIG_FRAGMENT, [...styled('alp'), 'SPRIG', 'WHOLE']),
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
  let seen: { at: readonly number[]; ahead: readonly number[]; wide: number; level: number } | null = null
  const gather = ({ floor, standing }: Grove, { at, ahead, wide, high }: View, level: number): void => {
    if (seen && seen.level === level && seen.wide === wide && Math.hypot(at[0] - seen.at[0]!, at[1] - seen.at[1]!, at[2] - seen.at[2]!) < AGAIN.goes && Math.hypot(...ahead.map((v, i) => v - seen!.ahead[i]!)) < AGAIN.turns) return
    seen = { at: [...at], ahead: [...ahead], wide, level }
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
    const stands = AFAR.stands * nearer
    /** What hangs on a spruce: each bough with its shoots, or as one sees it from afar. */
    const hang = (list: Float32Array): void => {
      const n = list.length / SPRIG, fine = names.indexOf('bough') * 3, plain = names.indexOf('branch') * 3 + 2, whole = names.indexOf('spray') * 3 + 2, [near0, near1, near2] = KINDS.bough.near.map((d) => d * nearer) as [number, number, number], { half, third } = FAR_OFF[level as 0]!, close: [d: number, q: number][] = []
      for (let i = 0; i < n; i++) {
        const q = i * SPRIG, x = list[q]! - at[0], y = list[q + 1]! - at[1], z = list[q + 2]! - at[2], flat = x * x + z * z, d = Math.sqrt(flat + y * y)
        if (out(x, y, z, LARGE.bough * list[q + 3]! + AGAIN.goes)) continue
        // One on the other side of its crown nobody sees.
        if (d >= near0 && x * Math.cos(list[q + 7]!) - z * Math.sin(list[q + 7]!) > AFAR.away * d) continue
        const every = d < half ? 1 : d < third ? 2 : 3
        if (i % every) continue
        if (d < near1) { close.push([d, q]); continue }
        const to = picked[flat >= stands * stands ? whole : d >= near2 ? plain : fine + 2]!
        take(to, list, q)
        if (every > 1) to.list[(to.n - 1) * SPRIG + 3]! *= LARGER[every]!
      }
      const { all, broad } = FULL[level as 0]!
      for (const [nth, [d, q]] of close.sort(([a], [b]) => a - b).entries()) take(picked[fine + (nth < all && d < near0 ? 0 : nth < all + broad ? 1 : 2)]!, list, q)
    }
    for (const [kind, size] of Object.entries(LARGE) as [keyof typeof LARGE, number][]) if (kind !== 'bough' && standing[kind]) pick(kind, standing[kind]!, size)
    if (standing.bough) hang(standing.bough)
    // How broad the dark in a crown is, is how long its upright is (sprig.ts).
    const dark = picked[names.indexOf('crown') * 3 + 2]!
    for (let q = 0; q < dark.n * SPRIG; q += SPRIG) {
      const d = Math.hypot(dark.list[q]! - at[0], dark.list[q + 2]! - at[2]) / stands, k = AFAR.slim + (AFAR.plain - AFAR.slim) * step(0.45, 0.68, d) + (1 - AFAR.plain) * step(1, 1 + AFAR.fills / AFAR.stands, d)
      for (let m = 4; m < 7; m++) dark.list[q + m]! *= k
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
  /** What is whole of all that grows, or the rest of it. */
  const grown = (whole: boolean, view: View, level: number, begin: (p: Pass) => void, cost: Counted): void => {
    gather(made!.grove, view, level)
    const p = all()[whole ? 'whole' : 'sprig']
    let begun = false
    for (const [i, kind] of names.entries()) for (const near of [0, 1, 2] as const) {
      const { n, buffer } = picked[i * 3 + near]!
      if (!n || whole !== (near > 0 && (kind === 'bough' || kind === 'branch' || kind === 'young'))) continue
      if (!begun) begin(p)
      begun = true
      const { limp, thins = 1 } = KINDS[kind] as Kind, one = net(kind, near), ends = KINDS[kind === 'bough' || kind === 'branch' ? 'spray' : kind].near[2]
      // (A crown is stiff: in place of how limp it is it says from where on it is seen as the light side of the tree. Between real boughs it is their shade.)
      gl.uniform4f(p.at('how'), kind === 'crown' ? AFAR.stands * LESS[level as 0]!.near : limp, ends * (level ? 0.5 + 0.5 * LESS[level as 0]!.near : 1), thins < 1 ? 1.6 : 1, Number(kind === 'star' || kind === 'feather'))
      gl.uniform1f(p.at('broad'), BROAD[kind] ?? 0.4)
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
    /** The firs but for the nearest: they are whole, and come with whatever else is (paint.ts). */
    firs(view: View, level: number, begin: (p: Pass) => void, cost: Counted): void {
      if (loading) for (const _ of me.load());
      grown(true, view, level, begin, cost)
    },
    /** What hides and is hidden. `begin` gives a program what they all get. */
    draw(s: State, view: View, level: number, begin: (p: Pass) => void, cost: Counted, hides?: Hides | null): void {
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
      grown(false, view, level, begin, cost)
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
      shines(gl)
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
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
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

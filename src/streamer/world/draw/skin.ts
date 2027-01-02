import { grown } from './alp/coat'
import { pelt } from './alp/pelt'
import { printedLabel } from './alp/print'
import type { Worn } from './alp/worn'
import { roundWax } from './dairy'
import { down, tufted } from './down'
import { wool } from './wool'
import { FLOATS } from '../../deadwatch/ending/mesh'
import { kinds, MARK, MIEN, STEP, type Model } from '../hero/bones'
import type { View } from './eye'
import { WHERE } from './fit'
import { slackOf, type Begin } from './goes'
import { bindTexture, forNobody, known, openTexture, pass, type GL, type Pass } from './gpu'
import { pattern } from './pattern'
import { fineEars } from './portrait'
import { Sculpt } from './sculpt'
import { SLOTS } from './slots'
import type { Counted } from './still'
import { NOTHING } from './surface'

const NOBODY = new Float32Array(16)
const counts = { mouse: 40, portrait: 4, ears: 4, wheel: 1, whole: 1 }
/** Somebody made of one skin, as he was drawn: the frames of his bones, what his face does, and how many numbers of a sink they took. `pale`: above 0 he is only a picture of himself,
 * as he was on his best run, and so much of it is there. */
export interface Skinned { kind: Model; frames: Float32Array; mien: Float32Array; pale: number; long: number }
/** Whoever begins at number `i` of a sink, if somebody does. */
export function skinned(d: Float32Array, i: number, was?: Skinned): Skinned | null {
  const kind = kinds[MARK - d[i + 9]!]
  if (!kind) return null
  const a = was?.frames ?? new Float32Array(640), mien = was?.mien ?? new Float32Array(16), pale = d[i + FLOATS + 9]!
  // (The last ones stand beside the fourth number of the bone: hero/bones.ts.)
  for (let k = 0; k < MIEN; k++) mien[k] = d[i + (k < 12 ? (2 + Math.floor(k / 3)) * FLOATS + 6 + (k % 3) : FLOATS + k - 5)]!
  for (let b = 0; b < counts[kind]; b++, i += 6 * FLOATS) {
    const j = b * 16
    for (let k = 0; k < 3; k++) {
      const o = d[i + k]!
      a[j + k] = (d[i + FLOATS + k]! - o) / STEP
      a[j + 4 + k] = (d[i + 3 * FLOATS + k]! - o) / STEP
      a[j + 8 + k] = (d[i + 4 * FLOATS + k]! - o) / STEP
      a[j + 12 + k] = o
      a[j + 4 * k + 3] = d[i + 6 + k]!
    }
    a[j + 15] = d[i + FLOATS + 6]!
  }
  return { kind, frames: a, mien, pale, long: counts[kind] * 6 * FLOATS }
}

/** His ears on the alp, seen from afar and from near: so many points round each, and from its back over the rim into it. */
const EARS = [[170, 14], [340, 24]] as const

/** What has been cut, as the card wants it. */
function sewn(gl: GL, m: Sculpt) {
  const vao = gl.createVertexArray()!, vertices = gl.createBuffer(), indices = gl.createBuffer()
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vertices)
  gl.bufferData(gl.ARRAY_BUFFER, m.p.subarray(0, m.used), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.ix.subarray(0, m.count), gl.STATIC_DRAW)
  for (const [i, n, first] of [[0, 3, 0], [1, 3, 3], [2, 2, 6], [3, 4, 8]]) {
    gl.enableVertexAttribArray(i)
    gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, first * 4)
  }
  gl.bindVertexArray(null)
  return { vao, indices, dispose() { gl.deleteVertexArray(vao); gl.deleteBuffer(vertices); gl.deleteBuffer(indices) } }
}
function* cut(gl: GL, m: Sculpt) {
  const fibres = m.level ? yield* down(gl, m, m.level === 2 ? 20500 : 1700) : null, tufts = m.level ? yield* down(gl, m, m.level === 2 ? 5600 : 1900, tufted) : null
  const { vao, indices, dispose } = sewn(gl, m)
  /** From which corner to which a kind has its own, his whiskers too. */
  const spans = {} as Record<Model, readonly [from: number, to: number]>
  for (const [kind, own] of Object.entries(m.parts) as [Model, { start: number; n: number }][]) {
    let [from, to] = [Infinity, 0]
    for (const { start, n } of kind === 'mouse' ? [own, m.whiskers] : [own]) for (let i = start; i < start + n; i++) {
      from = Math.min(from, m.ix[i]!)
      to = Math.max(to, m.ix[i]! + 1)
    }
    spans[kind] = [from, to]
  }
  return {
    parts: m.parts, fronts: m.fronts, whiskers: m.whiskers, vao, fibres, tufts, spans, indices, corners: m.used / 12,
    dispose() {
      fibres?.dispose()
      tufts?.dispose()
      dispose()
    },
  }
}

/** What brings the points of a bone back to where they were: three rows of four numbers, from one frame and the one of the picture before. Who is pressed flat just then goes back as a whole. */
function backFrom(was: Float32Array, now: Float32Array, j: number, out: Float32Array, o: number): void {
  const [a, b, c, d, e, f, g, h, i] = [now[j]!, now[j + 1]!, now[j + 2]!, now[j + 4]!, now[j + 5]!, now[j + 6]!, now[j + 8]!, now[j + 9]!, now[j + 10]!]
  const [x0, x1, x2, y0, y1, y2, z0, z1, z2] = [e * i - f * h, f * g - d * i, d * h - e * g, c * h - b * i, a * i - c * g, b * g - a * h, b * f - c * e, c * d - a * f, a * e - b * d]
  const det = a * x0 + b * x1 + c * x2, size = Math.hypot(a, b, c) * Math.hypot(d, e, f) * Math.hypot(g, h, i), flat = !(Math.abs(det) > size * 0.02)
  for (let r = 0; r < 3; r++) {
    const [p, q, s] = [was[j + r]!, was[j + 4 + r]!, was[j + 8 + r]!]
    const m0 = flat ? +(r === 0) : (p * x0 + q * y0 + s * z0) / det, m1 = flat ? +(r === 1) : (p * x1 + q * y1 + s * z1) / det, m2 = flat ? +(r === 2) : (p * x2 + q * y2 + s * z2) / det
    out[o + r * 4] = m0
    out[o + r * 4 + 1] = m1
    out[o + r * 4 + 2] = m2
    out[o + r * 4 + 3] = was[j + 12 + r]! - m0 * now[j + 12]! - m1 * now[j + 13]! - m2 * now[j + 14]!
  }
}
/** In the picture of how far he has gone he is swollen by so much, for his hair, and his cheese by so much, for what sticks to it: parts of his size, and so large is half of him; `close`: metres that the picture may be off where he is drawn as he is. Smaller than so many pixels nobody asks. From `fine` pixels on he
 * is drawn there in the net he has in the picture; below that in the coarsest, which is off by a tenth of what the picture may be: in the finer one, with the finest ears, and twice, he had been 60,000 triangles that nobody sees (2027-01-01). */
const WENT = { he: 0.05, cheese: 0.015, half: 0.6, close: [0.05, 0.05], least: 14, bones: 40, fine: 560 } as const

/** From so many radians a second on the holes of his cheese smear, at so many all the way: along 20 degrees of its turn. */
const SMEAR = { from: 5, all: 7, half: Math.PI / 18 }

/** His coat in the finished game (alp/coat.ts): so many locks at the most, from how large he is in the picture on all of them lie on him, how many fewer there are where he is smaller, and what part of that at each quality.
 * `bends`: where he is smaller than so many points (he rides at 300) each goes straight from its root to its tip, for its joint is off that by less than a point, and from so many on it bends as it does in a portrait: he had been 145,000 triangles. To leave out locks instead was worth a little more, and whoever laid the two pictures over each other found it (2027-01-02). */
const LOCKS = { most: 56000, all: 620, power: 1.25, least: 0.05, level: [1, 0.5, 0.22, 0.1], bends: [312, 400] } as const

export function skin(gl: GL) {
  const stock: (ReturnType<typeof cut> extends Generator<void, infer T> ? T : never)[] = []
  /** Only where his corners are: for his shadow, and for whoever writes them down (`written`). One program for both: each was a third of a second for whoever comes for the first time (2027-01-01). */
  const dark = pass(gl, WHERE, NOTHING, [], ['P'])
  let figures: readonly Skinned[] = [], drawn = 0, others = 0, turns = 0
  let yarn: WebGLTexture | null = null
  /** His ears in finer nets, for each level: they stand against the sky, and one counted their corners. Only on the alp. */
  let hears: { vao: WebGLVertexArrayObject; spans: { start: number; n: number }[]; dispose(): void } | null = null
  /** Only on the alp. */
  let alp = false
  let coat: {
    fur: WebGLTexture
    print: WebGLTexture
    cheese: ReturnType<typeof sewn>
    wheels: ReturnType<typeof roundWax>[]
    locks: ReturnType<typeof down> extends Generator<void, infer T> ? T : never
  } | null = null
  /** How he was in the picture before, by the frames he comes with (they are written anew in place), and in the how manieth that was. */
  const before = new WeakMap<Float32Array, { kind: Model; frames: Float32Array; n: number }>(), bones = new Float32Array(WENT.bones * 12)
  let pictures = 0, since: WebGLTexture | null = null
  /**
   * Where each of his corners is, written down by the card itself as it works them out, in this picture (`of[0]`) and in the one before, the how manieth that was, and two lists of both for it to draw from. His eyes, his nose and his
   * lips slide over his head as he turns it, for they are where they look best from here (fit.ts): what his bones say of them had torn his face (two strangers, 2027-01-01).
   */
  interface Shape { level: number; n: number; of: WebGLBuffer[]; lists: WebGLVertexArrayObject[] }
  const shapes = new Map<Float32Array, Shape>()
  const undone = ({ of, lists }: Shape): void => { of.forEach((b) => gl.deleteBuffer(b)); lists.forEach((l) => gl.deleteVertexArray(l)) }
  /** Writes them down for this picture. True: the picture before had them too. */
  function written(f: Skinned, level: number): Shape | null {
    const model = stock[level]!, [from, to] = model.spans[f.kind]
    let it = shapes.get(f.frames)
    if (!it || it.level !== level) {
      if (it) undone(it)
      const of = [0, 1].map(() => {
        const b = gl.createBuffer()!
        gl.bindBuffer(gl.ARRAY_BUFFER, b)
        gl.bufferData(gl.ARRAY_BUFFER, model.corners * 12, gl.DYNAMIC_COPY)
        return b
      }), lists = [0, 1].map((k) => {
        const list = gl.createVertexArray()!
        gl.bindVertexArray(list)
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, model.indices)
        for (const i of [0, 1]) {
          gl.bindBuffer(gl.ARRAY_BUFFER, of[(k + i) % 2]!)
          gl.enableVertexAttribArray(i)
          gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 12, 0)
        }
        return list
      })
      shapes.set(f.frames, (it = { level, n: -1, of, lists }))
    }
    const knew = it.n === pictures
    it.of.reverse()
    it.lists.reverse()
    it.n = pictures + 1
    dark.use()
    posed(dark, f)
    gl.bindVertexArray(model.vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, it.of[0]!, from * 12, (to - from) * 12)
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.beginTransformFeedback(gl.POINTS)
    gl.drawArrays(gl.POINTS, from, to - from)
    gl.endTransformFeedback()
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    return knew ? it : null
  }
  let on: Worn = { wet: 0, dust: 0, chips: 0, snow: 0, rime: 0, drops: 0, crust: null }

  /** Tells a program how somebody lies, and what his face does. */
  function posed(p: Pass, f: Skinned): void {
    gl.uniformMatrix4fv(p.at('pose[0]'), false, f.frames, 0, 16 * counts[f.kind])
    // Who is only a head has no chest, and that is where the wind is that whiskers and tufts hang back in.
    if (counts[f.kind] === 4) gl.uniformMatrix4fv(p.at('pose[4]'), false, NOBODY)
    gl.uniform4fv(p.at('mien[0]'), f.mien)
  }

  /** The picture's fourth number is 0 where he is: a fibre takes away from it what it covers. */
  const lays = (): void => {
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA)
  }
  /** `soft`: what is laid over him when he is there: his whiskers and tufts (1), and all his down (2). */
  function draw(p: Pass, f: Skinned, level: number, cost: Counted, soft: 0 | 1 | 2 = 0, through = false, locks = 0, mine = false) {
    const model = stock[level]!
    const wax = alp && f.kind === 'whole' ? coat : null
    const { start, n } = wax ? wax.wheels[level] : model.parts[f.kind]
    posed(p, f)
    gl.bindVertexArray(wax ? wax.cheese.vao : model.vao)
    const some = (r: { start: number; n: number }) => {
      if (r.n <= 0) return
      gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, 4 * r.start)
      cost.triangles += r.n / 3
      cost.calls++
    }
    if (through && f.kind === 'mouse') {
      // Through a thing each point of him is drawn once, by whatever comes first: so what is on this side of him comes first.
      p.int('nearest', 1)
      model.fronts.forEach(some)
      p.int('nearest', 0)
    }
    const own = hears && lives(p) && counts[f.kind]! > 1 && level ? model.parts.ears : null
    // For a card another way of blending is another program, and his is the longest there is. So until it has made that one ready, for nobody (gpu.ts), he is laid on like his hair: whole, and it is the same picture point by point.
    const laid = lives(p) && mine && !known(gl) && !forNobody(gl)
    if (laid) {
      lays()
      gl.uniform1f(p.at('laid_'), 1)
    }
    if (own && hears) {
      some({ start, n: own.start - start })
      some({ start: own.start + own.n, n: start + n - own.start - own.n })
      gl.bindVertexArray(hears.vao)
      some(hears.spans[level]!)
      gl.bindVertexArray(model.vao)
    } else some({ start, n })
    if (laid) {
      gl.disable(gl.BLEND)
      gl.uniform1f(p.at('laid_'), 0)
    }
    if (counts[f.kind] === 1 || (!soft && !locks)) return
    lays()
    const { fibres, tufts } = model
    p.int('down', f.kind === 'ears' ? -4 : counts[f.kind])
    if (locks && coat) {
      p.int('locks', 1)
      gl.bindVertexArray(coat.locks.vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, joints ? 6 : 4, locks)
      cost.triangles += locks * (joints ? 4 : 2)
      cost.calls++
      p.int('locks', 0)
    } else for (const those of [soft > 1 && fibres, f.kind !== 'ears' && tufts]) {
      if (!those) continue
      p.int('tufts', Number(those === tufts))
      // What stands out from him is as near as he is: without a depth of its own the lens had blurred it away with what lies behind him.
      gl.depthMask(those === tufts)
      gl.bindVertexArray(those.vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 6, those.count)
      cost.triangles += those.count * 4
      cost.calls++
    }
    p.int('down', 0)
    p.int('tufts', 0)
    gl.depthMask(true)
    if (f.kind !== 'ears') {
      gl.bindVertexArray(model.vao)
      some(model.whiskers)
    }
    gl.disable(gl.BLEND)
  }
  /** Tells the program what stands right on the cheese that comes now, and how many pixels large the figure is. */
  function ready(p: Pass, i: number, view: View, height: number): number {
    const f = figures[i]!, a = f.frames
    const far = Math.hypot(a[12]! - view.at[0], a[13]! - view.at[1], a[14]! - view.at[2])
    // A paper-thin mouse can still fill the frame.
    const size = Math.max(Math.hypot(a[0]!, a[1]!, a[2]!), Math.hypot(a[4]!, a[5]!, a[6]!), Math.hypot(a[8]!, a[9]!, a[10]!))
    if (counts[f.kind] === 1) {
      const next = i + 1 < drawn ? figures[i + 1] : null
      // His soles and his palms, for what lies under them (the last four only on the alp).
      const at = { soleA: 7 * 16 + 12, soleB: 8 * 16 + 12, treadA: 7 * 16, treadB: 8 * 16, palmA: 5 * 16 + 12, palmB: 6 * 16 + 12 }
      for (const [name, from] of Object.entries(at)) {
        if (next?.kind === 'mouse') gl.uniform3fv(p.at(name), next.frames, from, 3)
        else gl.uniform3f(p.at(name), 0, -10000, 0)
      }
    }
    return size * height / (view.high * Math.max(far, 0.01))
  }
  /** Whether this is the program in which he is alive (alp/he.ts). */
  const lives = (p: Pass): boolean => !!p.at('fewer')
  function wear(p: Pass) {
    if (lives(p)) {
      if (!coat) for (const _ of coats());
      bindTexture(gl, 8, coat!.fur)
      p.int('pelt', 8)
      bindTexture(gl, SLOTS.label, coat!.print)
      p.int('paperLabel', SLOTS.label)
      gl.uniform4f(p.at('upon'), on.wet, on.dust, on.chips, on.snow)
      gl.uniform3f(p.at('rimed'), on.rime, on.drops, +!!on.crust)
      if (on.crust) gl.uniform4uiv(p.at('crusted'), on.crust)
      gl.uniform4f(p.at('breeze'), 0.94, 0.34, 0.34, 0)
      return
    }
    bindTexture(gl, 8, yarn)
    p.int('yarn', 8)
  }
  function* coats(): Generator<void> {
    if (coat) return
    const fur = yield* pelt(gl)
    const m = new Sculpt(2)
    yield* pattern(m, true)
    const e = new Sculpt(1), spans = [{ start: 0, n: 0 }]
    for (const [w, h] of EARS) {
      const start = e.count
      fineEars(e, w, h)
      spans.push({ start, n: e.count - start })
      yield
    }
    hears = { ...sewn(gl, e), spans }
    const print = printedLabel(gl)
    yield
    const wheel = new Sculpt(1), wheels = []
    for (const level of [0, 1, 2]) {
      wheels.push(roundWax(wheel, level))
      yield
    }
    coat = { fur, print, cheese: sewn(gl, wheel), wheels, locks: yield* down(gl, m, LOCKS.most, grown) }
  }
  /** How many locks lie on him, so large and at such a quality, and how straight they are; and tells the program. */
  function combed(p: Pass, px: number, level: number): number {
    const part = Math.max(LOCKS.least, Math.min(1, (px / LOCKS.all) ** LOCKS.power)) * LOCKS.level[level as 0]!, u = Math.min(1, Math.max(0, (px - LOCKS.bends[0]) / (LOCKS.bends[1] - LOCKS.bends[0])))
    joints = u > 0
    gl.uniform1f(p.at('fewer'), part)
    gl.uniform1f(p.at('stiff'), 1 - u * u * (3 - 2 * u))
    return Math.round(LOCKS.most * part)
  }
  /** Whether a lock has a joint in its middle in this picture. */
  let joints = true
  return {
    /** The brushed wool, for whoever is made of some too (troupe.ts). */
    yarn: () => yarn,
    bristles: () => coat?.fur ?? null,
    dark,
    coats,
    *load(): Generator<void> {
      if (!yarn) yarn = yield* wool(gl)
      while (stock.length < 3) {
        const m = new Sculpt(stock.length)
        yield* pattern(m)
        stock.push(yield* cut(gl, m))
        yield
      }
    },
    /** Who is in this picture. From number `from` on they are he, and his wheel turns so fast (radians a second). */
    fill(all: readonly Skinned[], from: number, whirl = 0, wears?: Worn) {
      alp = !!wears
      if (wears) on = wears
      turns = Math.abs(whirl)
      figures = all
      drawn = all.length
      others = from
    },
    /** The frame of his own cheese. */
    cheese(): Float32Array | null {
      for (let i = others; i < drawn; i++) if ((figures[i]!.kind === 'wheel' || figures[i]!.kind === 'whole') && !figures[i]!.pale) return figures[i]!.frames
      return null
    },
    /** The same, and how large it is in the picture, if that is enough for one to see what sticks to it. */
    wheel(view: View, height: number): { frame: Float32Array; px: number } | null {
      const a = this.cheese(), px = a ? (Math.hypot(a[0]!, a[1]!, a[2]!) * height) / (view.high * Math.max(0.01, Math.hypot(a[12]! - view.at[0], a[13]! - view.at[1], a[14]! - view.at[2]))) : 0
      return a && px > 90 ? { frame: a, px } : null
    },
    shadow(vp: Float32Array, cost: Counted) {
      if (!drawn) return
      dark.use()
      gl.uniformMatrix4fv(dark.at('vp'), false, vp)
      for (let i = 0; i < drawn; i++) if (!figures[i]!.pale) draw(dark, figures[i]!, 0, cost)
    },
    show(p: Pass, begin: (p: Pass) => void, his: boolean, view: View, height: number,
      cost: Counted & { level: number }, ghost = 0, behind = 0) {
      let begun = false
      for (let i = 0; i < drawn; i++) {
        const f = figures[i]!
        if (i >= others !== his || f.pale) continue
        if (!begun) {
          begin(p)
          wear(p)
          gl.uniform1f(p.at('ghost'), ghost)
          gl.uniform1f(p.at('behind'), ghost ? behind : 0)
          gl.uniform1f(p.at('his'), his ? 1 : 0)
          gl.uniform1f(p.at('whirl'), his ? SMEAR.half * Math.min(1, Math.max(0, (turns - SMEAR.from) / (SMEAR.all - SMEAR.from))) : 0)
          gl.uniform1f(p.at('thin'), cost.level > 2 ? 0.6 : 0)
        }
        begun = true
        const px = ready(p, i, view, height)
        const close = counts[f.kind] === 1 ? 550 : 390
        if (lives(p) && !ghost) {
          const hairs = counts[f.kind] === 1 ? 0 : combed(p, px, cost.level)
          draw(p, f, px < 60 || (cost.level >= 2 && px < 200) ? 0 : px > close * 0.8 ? 2 : 1, cost, 1, false, hairs, his)
          continue
        }
        // On a slow machine he goes without his down, but close by his outline stays round.
        // Through a thing he is flat: there the coarse one has the same outline, but for a pixel.
        draw(p, f, px < (ghost ? 300 : 92) || (cost.level >= 2 && px < 240) ? 0 : px > close && !ghost ? 2 : 1, cost, ghost ? 0 : cost.level < 2 ? 2 : 1, !!ghost && px > 60)
      }
    },
    /** Everybody as he is, with how he was (goes.ts). */
    went(p: { skin: Pass; live: Pass }, begin: Begin, view: View, height: number, cost: Counted): void {
      // First swollen, for his hair, as his bones go; then as he is, corner by corner, for where his foot stands near his cheese the swollen foot had taken a piece of the rind along.
      for (const close of [false, true]) for (let i = 0; i < drawn; i++) {
        const f = figures[i]!, a = f.frames, was = before.get(a), n = counts[f.kind]
        if (f.pale) continue
        const size = Math.hypot(a[0]!, a[1]!, a[2]!), px = size * height / (view.high * Math.max(0.01, Math.hypot(a[12]! - view.at[0], a[13]! - view.at[1], a[14]! - view.at[2])))
        if (px < WENT.least) continue
        const level = px < WENT.fine ? 0 : 1
        if (close && n > 1) {
          const shape = written(f, level)
          if (!shape) continue
          begin(p.live, WENT.close)
          gl.bindVertexArray(shape.lists[0]!)
          const { parts, whiskers } = stock[level]!
          for (const r of f.kind === 'mouse' ? [parts.mouse, whiskers] : [parts[f.kind]]) {
            gl.drawElements(gl.TRIANGLES, r.n, gl.UNSIGNED_INT, 4 * r.start)
            cost.triangles += r.n / 3
            cost.calls++
          }
          continue
        }
        if (!was || was.n !== pictures || was.kind !== f.kind) continue
        if (!since) {
          openTexture(gl, (since = gl.createTexture()))
          gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, WENT.bones * 3, 1)
          for (const what of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, what, gl.NEAREST)
        }
        const swells = close ? 0 : n === 1 ? WENT.cheese : WENT.he
        begin(p.skin, close ? WENT.close : slackOf(size * swells, size * (n === 1 ? 1 : WENT.half)))
        gl.uniform1f(p.skin.at('swells_'), swells)
        for (let b = 0; b < n; b++) backFrom(was.frames, a, b * 16, bones, b * 12)
        openTexture(gl, since)
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, n * 3, 1, gl.RGBA, gl.FLOAT, bones, 0)
        bindTexture(gl, 3, since)
        p.skin.int('since', 3)
        draw(p.skin, f, level, cost)
      }
    },
    /** This picture is drawn: the next one will ask how everybody was in it. */
    remembers(): void {
      pictures++
      for (let i = 0; i < drawn; i++) {
        const { kind, frames } = figures[i]!, had = before.get(frames)
        if (had) {
          had.frames.set(frames)
          had.kind = kind
          had.n = pictures
        } else before.set(frames, { kind, frames: frames.slice(), n: pictures })
      }
    },
    /** What is only a picture of him: a breath on the glass, each point of it once. It comes after him, where the stencil knows that he is not: it never covers him. */
    pale(p: Pass, begin: (p: Pass) => void, view: View, height: number, cost: Counted) {
      let begun = false
      for (const seen of [false, true]) for (let i = 0; i < drawn; i++) {
        const f = figures[i]!
        if (!f.pale) continue
        if (!begun) {
          begin(p)
          wear(p)
          for (const none of ['ghost', 'behind', 'his']) gl.uniform1f(p.at(none), 0)
          gl.enable(gl.BLEND)
          gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        }
        begun = true
        gl.colorMask(seen, seen, seen, false)
        gl.depthMask(!seen)
        gl.depthFunc(seen ? gl.EQUAL : gl.LESS)
        gl.uniform1f(p.at('pale'), f.pale)
        draw(p, f, ready(p, i, view, height) < 92 ? 0 : 1, cost)
      }
      if (!begun) return
      gl.uniform1f(p.at('pale'), 0)
      gl.colorMask(true, true, true, true)
      gl.depthMask(true)
      gl.depthFunc(gl.LESS)
      gl.disable(gl.BLEND)
    },
    dispose() {
      for (const model of stock) model.dispose()
      dark.dispose()
      gl.deleteTexture(yarn)
      gl.deleteTexture(since)
      for (const it of shapes.values()) undone(it)
      shapes.clear()
      coat?.locks.dispose()
      coat?.cheese.dispose()
      gl.deleteTexture(coat?.print ?? null)
      hears?.dispose()
      gl.deleteTexture(coat?.fur ?? null)
    },
  }
}

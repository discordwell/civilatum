import { down, tufted } from './down'
import { wool } from './wool'
import { FLOATS } from '../../deadwatch/ending/mesh'
import { kinds, MARK, MIEN, STEP, type Model } from '../hero/bones'
import type { View } from './eye'
import { FIT } from './fit'
import { bindTexture, pass, type GL, type Pass } from './gpu'
import { pattern } from './pattern'
import { Sculpt } from './sculpt'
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
  const a = was?.frames ?? new Float32Array(640), mien = was?.mien ?? new Float32Array(MIEN), pale = d[i + FLOATS + 9]!
  for (let k = 0; k < MIEN; k++) mien[k] = d[i + (2 + Math.floor(k / 3)) * FLOATS + 6 + (k % 3)]!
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

function* cut(gl: GL, m: Sculpt) {
  const fibres = m.level ? yield* down(gl, m, m.level === 2 ? 20500 : 1700) : null, tufts = m.level ? yield* down(gl, m, m.level === 2 ? 5600 : 1900, tufted) : null
  const vao = gl.createVertexArray(), vertices = gl.createBuffer(), indices = gl.createBuffer()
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
  return {
    parts: m.parts, fronts: m.fronts, whiskers: m.whiskers, vao, fibres, tufts,
    dispose() {
      fibres?.dispose()
      tufts?.dispose()
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(vertices)
      gl.deleteBuffer(indices)
    },
  }
}

/** From so many radians a second on the holes of his cheese smear, at so many all the way: along 20 degrees of its turn. */
const SMEAR = { from: 5, all: 7, half: Math.PI / 18 }

export function skin(gl: GL) {
  const stock: (ReturnType<typeof cut> extends Generator<void, infer T> ? T : never)[] = []
  const dark = pass(gl, FIT, NOTHING)
  let figures: readonly Skinned[] = [], drawn = 0, others = 0, turns = 0
  let yarn: WebGLTexture | null = null

  /** `soft`: what is laid over him when he is there: his whiskers and tufts (1), and all his down (2). */
  function draw(p: Pass, f: Skinned, level: number, cost: Counted, soft: 0 | 1 | 2 = 0, through = false) {
    const model = stock[level]!
    const { start, n } = model.parts[f.kind]
    gl.uniformMatrix4fv(p.at('pose[0]'), false, f.frames, 0, 16 * counts[f.kind])
    // Who is only a head has no chest, and that is where the wind is that whiskers and tufts hang back in.
    if (counts[f.kind] === 4) gl.uniformMatrix4fv(p.at('pose[4]'), false, NOBODY)
    gl.uniform4fv(p.at('mien[0]'), f.mien)
    gl.bindVertexArray(model.vao)
    const some = (r: { start: number; n: number }) => {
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
    some({ start, n })
    if (!soft || counts[f.kind] === 1) return
    gl.enable(gl.BLEND)
    // The picture's fourth number is 0 where he is: a fibre takes away from it what it covers.
    gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA)
    const { fibres, tufts } = model
    p.int('down', f.kind === 'ears' ? -4 : counts[f.kind])
    for (const those of [soft > 1 && fibres, f.kind !== 'ears' && tufts]) {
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
      if (next?.kind === 'mouse') {
        gl.uniform3fv(p.at('soleA'), next.frames, 7 * 16 + 12, 3)
        gl.uniform3fv(p.at('soleB'), next.frames, 8 * 16 + 12, 3)
      } else {
        gl.uniform3f(p.at('soleA'), 0, -10000, 0)
        gl.uniform3f(p.at('soleB'), 0, -10000, 0)
      }
    }
    return size * height / (view.high * Math.max(far, 0.01))
  }
  function wear(p: Pass) {
    bindTexture(gl, 8, yarn)
    p.int('yarn', 8)
  }
  return {
    /** The brushed wool, for whoever is made of some too (troupe.ts). */
    yarn: () => yarn,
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
    fill(all: readonly Skinned[], from: number, whirl = 0) {
      turns = Math.abs(whirl)
      figures = all
      drawn = all.length
      others = from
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
        // On a slow machine he goes without his down, but close by his outline stays round.
        // Through a thing he is flat: there the coarse one has the same outline, but for a pixel.
        draw(p, f, px < (ghost ? 300 : 92) || (cost.level >= 2 && px < 240) ? 0 : px > close && !ghost ? 2 : 1, cost, ghost ? 0 : cost.level < 2 ? 2 : 1, !!ghost && px > 60)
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
    },
  }
}

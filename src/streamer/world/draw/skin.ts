import { down } from './down'
import { wool } from './wool'
import { FLOATS } from '../../deadwatch/ending/mesh'
import { kinds, MARK, STEP, type Model } from '../hero/bones'
import type { View } from './eye'
import { FIT } from './fit'
import { bindTexture, pass, type GL, type Pass } from './gpu'
import { pattern } from './pattern'
import { Sculpt } from './sculpt'
import type { Counted } from './still'
import { NOTHING } from './surface'

const counts = { mouse: 40, portrait: 4, ears: 4, wheel: 1, whole: 1 }
/** Somebody made of one skin, as he was drawn: the frames of his bones, and how many numbers of a sink they took. */
export interface Skinned { kind: Model; frames: Float32Array; long: number }
/** Whoever begins at number `i` of a sink, if somebody does. */
export function skinned(d: Float32Array, i: number, was?: Skinned): Skinned | null {
  const kind = kinds[MARK - d[i + 9]!]
  if (!kind) return null
  const a = was?.frames ?? new Float32Array(640)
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
  return { kind, frames: a, long: counts[kind] * 6 * FLOATS }
}

function* cut(gl: GL, m: Sculpt) {
  const fibres = m.level ? yield* down(gl, m, m.level === 2 ? 20500 : 2240) : null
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
    parts: m.parts, vao, fibres,
    dispose() {
      fibres?.dispose()
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(vertices)
      gl.deleteBuffer(indices)
    },
  }
}

export function skin(gl: GL) {
  const stock: (ReturnType<typeof cut> extends Generator<void, infer T> ? T : never)[] = []
  const dark = pass(gl, FIT, NOTHING)
  let figures: readonly Skinned[] = [], drawn = 0, others = 0
  let yarn: WebGLTexture | null = null

  function draw(p: Pass, f: Skinned, level: number, cost: Counted, fluffy = false) {
    const model = stock[level]!
    const { start, n } = model.parts[f.kind]
    gl.uniformMatrix4fv(p.at('pose[0]'), false, f.frames, 0, 16 * counts[f.kind])
    gl.bindVertexArray(model.vao)
    gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_INT, 4 * start)
    cost.triangles += n / 3
    cost.calls++
    const { fibres } = model
    if (fibres && fluffy && counts[f.kind] > 1) {
      gl.uniform1i(p.at('down'), f.kind === 'ears' ? -4 : counts[f.kind])
      gl.enable(gl.BLEND)
      // The picture's fourth number is 0 where he is: a fibre takes away from it what it covers.
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA)
      gl.depthMask(false)
      gl.bindVertexArray(fibres.vao)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 6, fibres.count)
      cost.triangles += fibres.count * 4
      cost.calls++
      gl.depthMask(true)
      gl.disable(gl.BLEND)
      gl.uniform1i(p.at('down'), 0)
    }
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
    /** Who is in this picture. From number `from` on they are he. */
    fill(all: readonly Skinned[], from: number) {
      figures = all
      drawn = all.length
      others = from
    },
    shadow(vp: Float32Array, cost: Counted) {
      if (!drawn) return
      dark.use()
      gl.uniformMatrix4fv(dark.at('vp'), false, vp)
      for (let i = 0; i < drawn; i++) draw(dark, figures[i]!, 0, cost)
    },
    show(p: Pass, begin: (p: Pass) => void, his: boolean, view: View, height: number,
      cost: Counted & { level: number }, ghost = 0, behind = 0) {
      let begun = false
      for (let i = 0; i < drawn; i++) {
        const f = figures[i]!
        if (i >= others !== his) continue
        if (!begun) {
          begin(p)
          bindTexture(gl, 8, yarn)
          gl.uniform1i(p.at('yarn'), 8)
          gl.uniform1f(p.at('ghost'), ghost)
          gl.uniform1f(p.at('behind'), ghost ? behind : 0)
          gl.uniform1f(p.at('his'), his ? 1 : 0)
        }
        begun = true
        const a = f.frames
        const far = Math.hypot(a[12]! - view.at[0], a[13]! - view.at[1], a[14]! - view.at[2])
        // A paper-thin mouse can still fill the frame.
        const size = Math.max(Math.hypot(a[0]!, a[1]!, a[2]!), Math.hypot(a[4]!, a[5]!, a[6]!),
          Math.hypot(a[8]!, a[9]!, a[10]!))
        const px = size * height / (view.high * Math.max(far, 0.01))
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
        const close = counts[f.kind] === 1 ? 550 : 390
        // On a slow machine he goes without his down, but close by his outline stays round.
        draw(p, f, px < 92 || (cost.level >= 2 && px < 240) ? 0 : px > close ? 2 : 1, cost, !ghost && cost.level < 2)
      }
    },
    dispose() {
      for (const model of stock) model.dispose()
      dark.dispose()
      gl.deleteTexture(yarn)
    },
  }
}

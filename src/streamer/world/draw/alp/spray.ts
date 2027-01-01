// What answers him on the alp, near by and sharp: water, dust, grains, blades (fx/alp/ says what is thrown and when). It comes after everything else is in the picture, the brook too. Of each thing the card gets its beginning, once, and works out from the tick where it is.
import { Row, thrownOf, type Thrown } from '../../fx/alp'
import { DROP as KIND, drop, G, thrown } from '../../fx/alp/thrown'
import { softNow } from '../../fx/memory'
import { dice } from '../../../deadwatch/ending/mesh'
import type { State, V3 } from '../../types'
import { type View } from '../eye'
import { bindTexture, pass, target, type GL, type Pass, type Target } from '../gpu'
import { rays } from '../lens'
import type { Counted } from '../still'
import { styled } from '../surface'
import { BIT, BIT_VERTEX, SOFT, SOFT_VERTEX } from './dust'
import { MARK, MARK_VERTEX } from './lying'
import { DROP, DROP_VERTEX, SKIN, SKIN_VERTEX } from './splash'

/** How fine a skin is from the water to its rim. */
const ROWS = 14
/** What is written into the picture's fourth number where one of these lies: that it flits (shade.ts FLITS, steady.ts). */
const FLITS = 0.3334
/** Ticks what a place throws has been on its way when one sees it. */
const AGO = 12
/** Metres round him in which any of it is. */
const ROUND = 7

export interface Lit { sharp: Target; tiles(): WebGLTexture | null }

/** A row as the card has it. */
function shown(gl: GL, row: () => Row, size: { each: number; most: number }, parts: readonly number[], corners: WebGLBuffer, /** Each is drawn with the one after it. */ twice = false) {
  const vao = gl.createVertexArray(), vbo = gl.createBuffer(), { each, most } = size
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
  // One more than there are: the last one hangs on to the first.
  gl.bufferData(gl.ARRAY_BUFFER, (most + 1) * each * 4, gl.DYNAMIC_DRAW)
  let i = 0
  for (const next of twice ? [0, 1] : [0]) {
    let from = next * each
    for (const n of parts) {
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, each * 4, from * 4)
      gl.vertexAttribDivisor(i++, 1)
      from += n
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, corners)
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i, 1, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)
  let of: Row | null = null, has = 0, turns = 0
  return {
    vao,
    /** Sends what has come since, and says how many there are to draw: none, if all of it is over. */
    send(tick: number): number {
      const r = row()
      if (of !== r || turns !== r.turns) [of, has, turns] = [r, 0, r.turns]
      const fresh = Math.min(r.n - has, most)
      if (fresh > 0) {
        gl.bindBuffer(gl.ARRAY_BUFFER, vbo)
        const first = (r.n - fresh) % most, part = (from: number, n: number, to = from): void => gl.bufferSubData(gl.ARRAY_BUFFER, to * each * 4, r.data, from * each, n * each)
        if (first + fresh <= most) part(first, fresh)
        else {
          part(first, most - first)
          part(0, fresh - (most - first))
        }
        if (twice && (first + fresh > most || !first)) part(0, 1, most)
        has = r.n
      }
      return tick > r.till ? 0 : Math.min(r.n, most)
    },
    dispose(): void {
      gl.deleteVertexArray(vao)
      gl.deleteBuffer(vbo)
    },
  }
}

export function spray(gl: GL) {
  let programs: Record<'skin' | 'drop' | 'soft' | 'bit' | 'mark', Pass> | null = null
  const ask = () => (programs ??= (() => {
    const s = styled('alp')
    return { skin: pass(gl, SKIN_VERTEX, SKIN, s), drop: pass(gl, DROP_VERTEX, DROP, s), soft: pass(gl, SOFT_VERTEX, SOFT, s), bit: pass(gl, BIT_VERTEX, BIT, s), mark: pass(gl, MARK_VERTEX, MARK, s) }
  })())
  const behind = target(gl, 'packed'), frame = gl.createFramebuffer(), corners = gl.createBuffer()!
  gl.bindBuffer(gl.ARRAY_BUFFER, corners)
  gl.bufferData(gl.ARRAY_BUFFER, Float32Array.from({ length: 2 * (ROWS + 1) }, (_, i) => i), gl.STATIC_DRAW)
  let now: Thrown | null = null, drawn = false, last: { at: V3; tick: number; goes: V3 } | null = null
  const nothing: Record<string, Row> = {}
  const row = (name: string, get: (t: Thrown) => Row, each: number, most: number, twice = false) => shown(gl, () => (now ? get(now) : (nothing[name] ??= new Row(each, most))), { each, most }, [4, 4, 4, 4].slice(0, each / 4), corners, twice)
  const rows = {
    skins: ([128, 128, 256] as const).map((most, i) => row(`skin${i}`, (t) => t.skins[i as 0], 12, most, true)),
    drops: row('drops', (t) => t.drops, 12, 2048), softs: row('softs', (t) => t.softs, 16, 256), bits: row('bits', (t) => t.bits, 16, 384), marks: row('marks', (t) => t.marks, 16, 192),
  }
  /** Water that a place throws (the channel of the mill, the trough): it says anew in each picture where a handful of it is, and how large and how whole (isle/pocket/smoke.ts `splash`). Here each handful is some drops and a thread. */
  const others = { ...thrown(), drops: new Row(12, 1024) }, handfuls = shown(gl, () => others.drops, others.drops, [4, 4, 4], corners)
  function handful(tick: number): void {
    others.drops.clear()
    for (const p of softNow()) if (p.kind === 'water') {
      const [x = 0, y = 0, z = 0] = p.way ?? [], l = Math.hypot(x, y, z) || 1, fast = Math.min(9, l * 9), own = Math.floor(p.odd * 9973), many = Math.round(1 + 4 * p.thick)
      for (let i = 0; i < many; i++) {
        const q = (k: number): number => dice(own + i * 17 + k), r = p.size * 0.9, t = AGO / 60, v: V3 = [(x / l) * fast, (y / l) * fast + G * t, (z / l) * fast], thread = i === 1 && p.thick > 0.4
        const at: V3 = [p.at[0] + (q(1) * 2 - 1) * r - v[0] * t, p.at[1] + (q(2) * 2 - 1) * r - v[1] * t + 0.5 * G * t * t, p.at[2] + (q(3) * 2 - 1) * r - v[2] * t]
        drop(others, tick - AGO, at, v, 1, (0.016 + 0.05 * q(4) ** 3) * Math.min(1, p.thick * 2 + 0.3), q(5), thread ? KIND.thread : KIND.bead)
      }
    }
  }
  /** How fast the eye goes, in metres a second. */
  const goesAt = ({ at }: View, tick: number): V3 => {
    const ticks = last ? tick - last.tick : 0
    if (!ticks && last) return last.goes
    const by = ticks > 0 && ticks < 12 ? [0, 1, 2].map((k) => ((at[k]! - last!.at[k]!) * 60) / ticks) as unknown as V3 : ([0, 0, 0] as V3), goes = Math.hypot(...by) > 30 ? ([0, 0, 0] as V3) : by
    last = { at, tick, goes }
    return goes
  }
  /** The part of the picture that any of it may be in, as [x, y, wide, high] in points: that is all that has to be there twice. */
  function part({ vp }: View, [x, y, z]: V3, w: number, h: number): [number, number, number, number] {
    let [x0, y0, x1, y1] = [1, 1, -1, -1]
    for (let i = 0; i < 8; i++) {
      const p = [x + (i & 1 ? ROUND : -ROUND), y + (i & 2 ? ROUND * 0.6 : -2), z + (i & 4 ? ROUND : -ROUND)], on = (r: number): number => vp[r]! * p[0]! + vp[4 + r]! * p[1]! + vp[8 + r]! * p[2]! + vp[12 + r]!, far = on(3)
      if (far < 0.5) return [0, 0, w, h]
      const [a, b] = [on(0) / far, on(1) / far]
      ;[x0, y0, x1, y1] = [Math.min(x0, a), Math.min(y0, b), Math.max(x1, a), Math.max(y1, b)]
    }
    const [l, b, r, t] = [(x0 + 1) * w, (y0 + 1) * h, (x1 + 1) * w, (y1 + 1) * h].map((v, i) => Math.round(Math.min(i % 2 ? h : w, Math.max(0, v / 2)))) as [number, number, number, number]
    return [l, b, Math.max(0, r - l), Math.max(0, t - b)]
  }

  return {
    /** All programs of it, asked for. */
    tries(): void { ask() },
    draw(from: Lit, s: State, view: View, screen: Target, cost: Counted): void {
      now = thrownOf(s) ?? null
      handful(s.tick)
      const goes = goesAt(view, s.tick), { tick } = s
      const many = { skins: rows.skins.map((r) => r.send(tick)), drops: rows.drops.send(tick), handfuls: handfuls.send(tick), softs: rows.softs.send(tick), bits: rows.bits.send(tick), marks: rows.marks.send(tick) }
      // The first time each of them draws one that is nowhere: a card has a program ready only when it has drawn with it, and that is not to come with the first drop.
      const first = !drawn, any = many.skins.some(Boolean) || many.drops || many.handfuls || many.softs || many.bits || many.marks
      if (!any && !first) return
      const p = ask(), [w, h] = [screen.w, screen.h]
      const open = (): void => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, screen.color, 0)
        gl.viewport(0, 0, w, h)
      }
      const [x, y, wide, high] = part(view, s.fall?.him.at ?? s.ride.at, w, h)
      const begin = (q: Pass): void => {
        q.use()
        gl.uniformMatrix4fv(q.at('vp'), false, view.vp)
        gl.uniform3fv(q.at('right'), view.right)
        gl.uniform3fv(q.at('up'), view.up)
        gl.uniform3fv(q.at('goes'), goes)
        gl.uniform1f(q.at('tick'), tick)
        gl.uniform2f(q.at('size'), w, h)
        gl.uniform4f(q.at('known'), x / w, y / h, (x + wide) / w, (y + high) / h)
        bindTexture(gl, 0, from.tiles(), gl.TEXTURE_2D_ARRAY)
        bindTexture(gl, 1, from.sharp.depth)
        bindTexture(gl, 2, screen.depth)
        bindTexture(gl, 3, behind.color)
        for (const [i, name] of ['marks', 'nearShade', 'depth', 'behind'].entries()) if (q.at(name)) q.int(name, i)
      }
      const lays = (q: Pass, { vao }: { vao: WebGLVertexArrayObject | null }, n: number, each = 4): void => {
        if (!n && !first) return
        begin(q)
        gl.bindVertexArray(vao)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, each, Math.max(n, 1))
        cost.triangles += n * (each - 2)
        cost.calls++
      }
      gl.disable(gl.DEPTH_TEST)
      gl.enable(gl.BLEND)
      if (many.marks || first) {
        open()
        gl.colorMask(true, true, true, false)
        gl.blendFunc(gl.ONE, gl.SRC_ALPHA)
        p.mark.use()
        gl.uniformMatrix3fv(p.mark.at('rays'), false, rays(view))
        lays(p.mark, rows.marks, many.marks)
        gl.colorMask(true, true, true, true)
      }
      if (many.skins.some(Boolean) || many.drops || many.handfuls || first) {
        if (behind.w !== w || behind.h !== h) behind.begin(w, h)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, screen.frame)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, behind.frame)
        gl.blitFramebuffer(x, y, x + wide, y + high, x, y, x + wide, y + high, gl.COLOR_BUFFER_BIT, gl.NEAREST)
      }
      open()
      // Where much of it lies over a point, that point flits; where there is little, what was there before is still known.
      gl.blendColor(0, 0, 0, FLITS)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.CONSTANT_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      lays(p.bit, rows.bits, many.bits, 10)
      if (many.skins.some(Boolean) || first) {
        p.skin.use()
        gl.uniform1f(p.skin.at('rows'), ROWS)
        for (const [i, r] of rows.skins.entries()) lays(p.skin, r, many.skins[i]!, 2 * (ROWS + 1))
      }
      lays(p.drop, rows.drops, many.drops)
      if (many.handfuls) lays(p.drop, handfuls, many.handfuls)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE)
      lays(p.soft, rows.softs, many.softs)
      drawn = true
      gl.bindVertexArray(null)
      gl.disable(gl.BLEND)
      gl.enable(gl.DEPTH_TEST)
    },
    dispose(): void {
      behind.dispose()
      gl.deleteFramebuffer(frame)
      gl.deleteBuffer(corners)
      for (const r of [handfuls, ...rows.skins, rows.drops, rows.softs, rows.bits, rows.marks]) r.dispose()
      for (const p of Object.values(programs ?? {})) p.dispose()
    },
  }
}

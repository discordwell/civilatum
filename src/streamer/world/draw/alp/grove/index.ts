// The painter of the wood of the alp: its floor, what grows on it, the light that falls through it. One place of the map has one (Place.grove), and everything here is made on its land once.
import { CORNER as FLOOR } from '../../../alp/places/wood/floor'
import type { Grove, State, World } from '../../../types'
import { seesBox, planes, type View } from '../../eye'
import { bindTexture, pass, type GL, type Pass } from '../../gpu'
import type { Counted } from '../../still'
import { styled } from '../../surface'
import { GROUND_FRAGMENT, GROUND_VERTEX } from './ground'
import { WOODY } from './stuffs'
import { tiles } from './tiles'

/** From so many metres on a square of the floor is drawn with a sixteenth of its triangles, by how good the picture is. */
const FINE = [44, 30, 20, 12] as const

export function groves(gl: GL, w: World) {
  const place = w.map.places.find((p) => p.grove)
  if (!place) return null
  const wooden = tiles(gl)
  const buffers: WebGLBuffer[] = [], arrays: WebGLVertexArrayObject[] = []
  const buffer = (kind: number, data: Float32Array | Uint16Array): WebGLBuffer => { const b = gl.createBuffer()!; gl.bindBuffer(kind, b); gl.bufferData(kind, data, gl.STATIC_DRAW); buffers.push(b); return b }
  const array = (): WebGLVertexArrayObject => { const a = gl.createVertexArray()!; gl.bindVertexArray(a); arrays.push(a); return a }
  const attribute = (i: number, size: number, of: number, from: number, each = 0): void => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, size, gl.FLOAT, false, of * 4, from * 4); gl.vertexAttribDivisor(i, each) }
  let programs: { ground: Pass } | null = null
  const all = () => (programs ??= { ground: pass(gl, GROUND_VERTEX, GROUND_FRAGMENT, [...styled('alp'), 'GROUND']) })
  let made: { grove: Grove; cloths: WebGLVertexArrayObject[]; order: WebGLBuffer } | null = null
  function* load(): Generator<void> {
    all()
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
    gl.bindVertexArray(null)
    made = { grove, cloths: list, order }
    yield* wooden.load()
  }
  let loading: Generator<void> | null = load()
  const me = {
    *load(): Generator<void> {
      while (loading && !loading.next().done) yield
      loading = null
    },
    /** What a program that asks for the tiles has to be told. */
    bind(p: Pass): void {
      if (loading) for (const _ of me.load());
      if (!p.at('woody')) return
      bindTexture(gl, WOODY, wooden.picture(), gl.TEXTURE_2D_ARRAY)
      p.int('woody', WOODY)
    },
    /** What hides and is hidden. `begin` gives a program what they all get. */
    draw(_s: State, view: View, level: number, begin: (p: Pass) => void, cost: Counted): void {
      if (loading) for (const _ of me.load());
      const { grove, cloths } = made!, see = planes(view.vp), { ground } = all(), [x, , z] = view.at
      const { floor } = grove
      begin(ground)
      for (const [i, c] of floor.cloths.entries()) {
        if (!seesBox(see, [c.x, c.low, c.z], [c.x + 16, c.high, c.z + 16])) continue
        const far = Math.hypot(Math.max(c.x - x, 0, x - c.x - 16), Math.max(c.z - z, 0, z - c.z - 16)) > FINE[level as 0]!
        gl.bindVertexArray(cloths[i]!)
        gl.drawElements(gl.TRIANGLES, far ? floor.coarse.length : floor.fine.length, gl.UNSIGNED_SHORT, far ? floor.fine.length * 2 : 0)
        cost.triangles += (far ? floor.coarse.length : floor.fine.length) / 3
        cost.calls++
      }
      gl.bindVertexArray(null)
    },
    tries(): void { all() },
    dispose(): void {
      wooden.dispose()
      for (const b of buffers) gl.deleteBuffer(b)
      for (const a of arrays) gl.deleteVertexArray(a)
      for (const p of Object.values(programs ?? {})) p.dispose()
    },
  }
  return me
}

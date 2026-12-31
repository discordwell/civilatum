// A bay whose sea has a shape (Place.bay): waves one stands before. The same water as everywhere (waves.ts), on a net that moves, and where the sun is behind a wave one sees
// through it: so it comes after the sky, over whatever is in the water.
import type { State, Style, V3, World } from '../types'
import { seesBox, type Planes } from './eye'
import { pass, type GL, type Pass } from './gpu'
import { styled } from './surface'
import type { Counted } from './still'
import { bayFragment, bayVertex } from './waves'

export function bays(gl: GL, w: World) {
  // As ground.ts: only a sea that ends is laid round it.
  const bay = w.map.ends ? w.map.places.find((p) => p.bay)?.bay : undefined
  const programs = new Map<string, Pass>()
  const vao = gl.createVertexArray(), points = gl.createBuffer(), index = gl.createBuffer()
  let many = 0, worn: Style = 'trash'
  const of = (style: Style, cut: boolean): Pass => {
    const key = `${style}${cut ? ' cut' : ''}`
    if (!programs.has(key)) programs.set(key, pass(gl, bayVertex(bay!.shape), bayFragment(bay!.shape), [...styled(style), ...(cut ? ['CUT'] : []), 'BAY']))
    return programs.get(key)!
  }
  /** Its net goes to the card with the first who asks for it: a film, whose canvas nobody warms, had shown a beach without a sea (2026-12-31). */
  const finish = (): void => {
    if (!bay || many) return
    const net = bay.net()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, points)
    gl.bufferData(gl.ARRAY_BUFFER, net.points, gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0)
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, index)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, net.order, gl.STATIC_DRAW)
    gl.bindVertexArray(null)
    many = net.order.length
  }
  return {
    /** The style of the next pictures. Asked for early, it compiles beside the others. */
    wear(style: Style) { if (bay) of(worn = style, false) },
    /** Both of its programs in this style, for whoever wants to know whether the card takes them (kit.ts). */
    tries(style: Style) { if (bay) for (const cut of [false, true]) of(style, cut) },
    *load(): Generator<void> { finish() },
    /** `begin` gives a program what they all get. */
    draw(s: State, cut: (low: V3, high: V3) => boolean, see: Planes, begin: (p: Pass) => void, cost: Counted) {
      if (!bay) return
      const low: V3 = [bay.box[0], -2, bay.box[1]], high: V3 = [bay.box[2], 5, bay.box[3]]
      if (!seesBox(see, low, high)) return
      finish()
      const p = of(worn, cut(low, high))
      begin(p)
      gl.uniform4f(p.at('bayNow'), ...bay.numbers(s))
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.colorMask(true, true, true, false)
      gl.bindVertexArray(vao)
      gl.drawElements(gl.TRIANGLES, many, gl.UNSIGNED_SHORT, 0)
      gl.bindVertexArray(null)
      gl.colorMask(true, true, true, true)
      gl.disable(gl.BLEND)
      cost.triangles += many / 3
      cost.calls++
    },
    dispose() {
      for (const p of programs.values()) p.dispose()
      gl.deleteBuffer(points)
      gl.deleteBuffer(index)
      gl.deleteVertexArray(vao)
    },
  }
}

// What was left out before him (strip.ts) is laid over the finished picture round the free place like glass: nobody sees an edge then. It is drawn into a picture of its own first, as whatever stands there is always drawn, so that at each
// point there is the nearest of it and that once; and then that picture goes over the other, and how far off things are goes over with it in the same measure. For the lens asks for that: where what is near had been there all at once it was
// soft all at once too, and one saw a line (2027-01-01). What just comes up before things begin lies behind all the rest of it and goes over the picture first: a boulder of which one saw next to nothing yet had taken away the ice behind it.
// His floor is no glass: it is drawn with the scene, or it would lie over the dust he throws up (a stranger, 2027-01-01). Most of the time nothing stands before him, and then nothing of this is done.
import { NEAR, planes, type Planes, type View } from './eye'
import { bindTexture, FULL, pass, target, whole, type GL, type Pass, type Target } from './gpu'
import { cropped } from './pools'
import { begins, tells, THINS } from './strip'

const LAID = `
uniform sampler2D laid;
uniform highp sampler2D deep, under; // how far off that is, and what was there without it
uniform float his;
out vec4 color;
${THINS}
void main(){
  ivec2 at=ivec2(gl_FragCoord.xy);
  float d=texelFetch(deep,at,0).r, was=texelFetch(under,at,0).r;
  if(d>=was) discard;
  vec4 c=texelFetch(laid,at,0);
  float much=c.a*thins(${NEAR}/max(1.-d,2e-6),his);
  if(much<.004) discard;
  color=vec4(c.rgb,much);
  gl_FragDepth=mix(was,d,much);
}`

/** One layer: what stands nearer than things begin in a part of the picture, and not nearer than in the part round that. */
export interface Layer { vp: Float32Array; see: Planes; upto: number; /** Tells the program that draws it where it is left out. */ tell(p: Pass): void; /** Before the first of it is drawn. */ starts(): void }
/** A part of the picture, from 0 to 1. */
export type Part = readonly [left: number, low: number, right: number, top: number]

/** His floor, where things begin only with him: from as far off on as in the rest of the picture. Null: he has none that one looks down at. */
export function floorOf(gl: GL, { strips, ...view }: View, i: number, w: number, h: number): Layer & { from: number; to: number } | null {
  const s = strips![i]!, near = strips![0]!.near
  if (!s.free || s.free.floor === -Infinity || s.near <= near) return null
  const { vp, from, to } = begins(view, near, s.near)
  return { vp, from, to, see: planes(cropped(vp, [s.left, s.low, s.right, s.top])), upto: s.near, tell: (p) => tells(gl, p, [s], view, w, h), starts() {} }
}

export function rims(gl: GL) {
  const own = target(gl, 'picture'), under = target(gl, 'under')
  let lays: Pass | null = null
  return {
    /** All it draws with itself. */
    program: (): Pass => (lays ??= pass(gl, FULL, LAID)),
    /** Lays over `screen` whatever `stands` draws of each layer, and says in which part of the picture there was any. */
    draw({ strips, ...view }: View, screen: Target, stands: (layer: Layer) => void): Part | null {
      const { w, h } = screen, p = this.program()
      let all: Part | null = null
      if (strips) for (const [over, from, upto] of strips.flatMap((s, i) => {
        if (!s.free || s.near <= strips[i - 1]!.near) return []
        const over = strips.slice(i), comes = s.near - s.free.comes
        return [[over, strips[i - 1]!.near, comes], [over, comes, s.near]] as const
      }).reverse()) {
        if (upto <= from) continue
        const box = [Math.min(...over.map((s) => s.left)), Math.min(...over.map((s) => s.low)), Math.max(...over.map((s) => s.right)), Math.max(...over.map((s) => s.top))] as const
        const [x0, y0, x1, y1] = box.map((v, k) => Math[k < 2 ? 'floor' : 'ceil'](((v + 1) / 2) * (k % 2 ? h : w))) as [number, number, number, number], layer = begins(view, from, upto), tell = (p: Pass): void => tells(gl, p, over, view, w, h)
        let any = false
        gl.enable(gl.DEPTH_TEST)
        gl.disable(gl.BLEND)
        gl.scissor(x0, y0, x1 - x0, y1 - y0)
        gl.depthRange(layer.from, layer.to)
        stands({ vp: layer.vp, see: planes(cropped(layer.vp, box)), upto, tell, starts() {
          if (any) return
          any = true
          own.begin(w, h)
          gl.enable(gl.SCISSOR_TEST)
          gl.clearColor(0, 0, 0, 0)
          gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        } })
        gl.depthRange(0, 1)
        if (!any) continue
        if (under.w !== w || under.h !== h) under.begin(w, h)
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, screen.frame)
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, under.frame)
        gl.blitFramebuffer(x0, y0, x1, y1, x0, y0, x1, y1, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
        gl.bindFramebuffer(gl.FRAMEBUFFER, screen.frame)
        gl.viewport(0, 0, w, h)
        whole(gl)
        p.use()
        tell(p)
        for (const [slot, [name, tex]] of Object.entries({ laid: own.color, deep: own.depth, under: under.depth }).entries()) {
          bindTexture(gl, slot + 1, tex)
          p.int(name, slot + 1)
        }
        gl.enable(gl.BLEND)
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
        gl.colorMask(true, true, true, false)
        gl.depthFunc(gl.ALWAYS)
        // In the stencil he is 1 (paint.ts).
        gl.enable(gl.STENCIL_TEST)
        gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP)
        for (const his of [0, 1]) {
          gl.stencilFunc(gl.EQUAL, his, 1)
          gl.uniform1f(p.at('his'), his)
          gl.drawArrays(gl.TRIANGLES, 0, 3)
        }
        gl.disable(gl.STENCIL_TEST)
        gl.depthFunc(gl.LESS)
        gl.colorMask(true, true, true, true)
        gl.disable(gl.BLEND)
        gl.disable(gl.SCISSOR_TEST)
        const part: Part = [x0 / w, y0 / h, x1 / w, y1 / h]
        all = all ? [Math.min(all[0], part[0]), Math.min(all[1], part[1]), Math.max(all[2], part[2]), Math.max(all[3], part[3])] : part
      }
      return all
    },
    dispose(): void {
      lays?.dispose()
      own.dispose()
      under.dispose()
    },
  }
}

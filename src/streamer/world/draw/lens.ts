// The passes between the light and the picture (film.ts has what they do): which there are, in what size, and at which quality each is left out.
import { add, mul, smooth, sub } from '../../deadwatch/ending/mesh'
import { NEAR, type View } from './eye'
import { BLUR, CORNERS, DOWN, EVEN, SOFT, UP } from './film'
import { CONTACT, LOOKS } from './alp/contact'
import { bindTexture, floats, FULL, pass, target, whole, type GL, type Pass, type Target } from './gpu'

/** How often the glow is halved. */
const HALVES = 6
/** How wide the lens is open: pixels a far light is blurred by, of 1080 rows, for a thing one metre away that is sharp, at a usual angle; and the most. While he rides it
 * is nearly closed, for one reads what stands on the boards; only close to him it opens. */
const OPEN = 34, MOST = 15
/** Where he takes less of the picture's height than the first it opens, and all the way at the second, so that he is found in all that lies about: twice as far off as he is it is soft by two pixels then,
 * and nothing nearer than that. More of it looked like a fault. He is so many metres high with his wheel. */
const FINDS = { from: 0.36, to: 0.24, by: 5, tall: 4 }

export interface Lens {
  /** Metres to what is sharp, how wide it is open, the most it blurs, and 1 if it blurs what is nearer too. */
  at: [number, number, number, number]
  /** 1 each: shade of corners, a soft distance, a glow. */
  has: [number, number, number]
  /** The first of them is the alp's own. */
  touches?: boolean
}

export const rays = ({ right, up, ahead, wide, high, off = [0, 0] }: View): number[] => [...mul(right, wide), ...mul(up, high), ...sub(ahead, add(mul(right, wide * off[0]), mul(up, high * off[1])))]

export function lens(gl: GL) {
  const rich = floats(gl)
  const p = rich ? {
    corners: pass(gl, FULL, CORNERS), even: pass(gl, FULL, EVEN), soft: pass(gl, FULL, SOFT), blur: pass(gl, FULL, BLUR), down: pass(gl, FULL, DOWN), up: pass(gl, FULL, UP),
  } : null
  /** Those of the alp, which has a soft dark of its own where two things meet (alp/contact.ts). */
  let own_: Record<'corners' | 'even' | 'soft' | 'blur', Pass> | null = null
  const own = () => (own_ ??= { corners: pass(gl, FULL, CORNERS, ['TOUCH']), even: pass(gl, FULL, EVEN, ['TOUCH']), soft: pass(gl, FULL, SOFT, ['TOUCH']), blur: pass(gl, FULL, BLUR, ['TURNS']) })
  const pics = rich ? { corners: target(gl, 'soft'), even: target(gl, 'soft'), soft: target(gl, 'soft'), blurred: target(gl, 'soft'), again: target(gl, 'soft') } : null
  const halo: Target[] = rich ? Array.from({ length: HALVES }, () => target(gl, 'light')) : []
  const one = () => gl.drawArrays(gl.TRIANGLES, 0, 3)
  const read = (to: Pass, name: string, slot: number, tex: WebGLTexture | null) => {
    bindTexture(gl, slot, tex)
    to.int(name, slot)
  }
  return {
    /** All it draws with, on the alp or elsewhere. */
    passes: (alp = false): readonly Pass[] => Object.values({ ...p, ...(alp && rich ? own() : {}) }),
    corners: () => pics?.even.color ?? null, soft: () => pics?.again.color ?? null, halo: () => halo[0]?.color ?? null,
    /** `fine`: 0 nothing of it, 1 what is cheap, 2 all. `sharp`: metres to him. `finds`: he is what one looks at (Eye.both). `alp`: how weak the machine is there, the near shadow, and which of the pictures that are laid over each other this is. */
    through(screen: Target, wideShade: WebGLTexture | null, view: View, fine: number, sharp: number, soft?: number, finds = false, alp: { level: number; nearShade: WebGLTexture | null; nth: number } | null = null): Lens {
      const { w, h } = screen, small = finds && soft === undefined ? smooth((FINDS.from - FINDS.tall / (2 * sharp * view.high)) / (FINDS.from - FINDS.to)) : 0
      const open = OPEN * Math.min(1.7, Math.max(0.6, 0.52 / view.high)) * (soft ?? 0.3 + 0.7 * smooth((5.6 - sharp) / 2.6))
      const at: Lens['at'] = [sharp, (Math.max(open, FINDS.by * sharp * small) * h) / 1080, (MOST * h) / 1080, soft ? 1 : 0]
      if (!p || !pics || !fine) return { at, has: [0, 0, 0] }
      const touches = !!alp && !CONTACT.off, { corners, even, soft: softens } = touches ? own() : p, blur = alp ? own().blur : p.blur
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      whole(gl)
      const deep = (to: Pass) => {
        read(to, 'depth', 2, screen.depth)
        gl.uniformMatrix3fv(to.at('rays'), false, rays(view))
        gl.uniform1f(to.at('near'), NEAR)
      }
      const [w2, h2] = [Math.ceil(w / 2), Math.ceil(h / 2)]
      const part = fine > 1 || (touches && alp!.level < 2) ? 1 : 2
      const [cw, ch] = [Math.ceil(w2 / part), Math.ceil(h2 / part)]
      pics.corners.begin(cw, ch)
      corners.use()
      deep(corners)
      read(corners, 'wideShade', 3, wideShade)
      gl.uniform2f(corners.at('size'), cw, ch)
      if (touches) {
        read(corners, 'layer', 1, screen.color)
        read(corners, 'nearShade', 4, alp!.nearShade)
        gl.uniform2i(corners.at('looks'), ...(LOOKS[Math.min(alp!.level, 2)] ?? [2, 4]))
      }
      one()
      pics.even.begin(cw, ch)
      even.use()
      read(even, 'layer', 1, pics.corners.color)
      gl.uniform2f(even.at('size'), cw, ch)
      gl.uniform1f(even.at('fine'), fine)
      one()
      if (fine > 1) {
        pics.soft.begin(w2, h2)
        softens.use()
        deep(softens)
        read(softens, 'layer', 1, screen.color)
        if (touches) read(softens, 'corners', 3, pics.even.color)
        gl.uniform2f(softens.at('size'), w, h)
        gl.uniform4f(softens.at('lens'), ...at)
        one()
        blur.use()
        for (const [from, to, most] of [[pics.soft, pics.blurred, at[2]], [pics.blurred, pics.again, at[2] * 0.5]] as const) {
          to.begin(w2, h2)
          blur.use()
          read(blur, 'layer', 1, from.color)
          gl.uniform2f(blur.at('size'), w2, h2)
          gl.uniform1f(blur.at('most'), most)
          if (alp) { const a = alp.nth * 2.39996 + (to === pics.again ? 1.2 : 0); gl.uniform2f(blur.at('turn'), Math.cos(a), Math.sin(a)) }
          one()
        }
      }
      return { at, has: [1, +(fine > 1), 1], touches }
    },
    /** The glow, out of the picture it will lie on: `cut`, so many of its points each way are one of the first of these. */
    glows(screen: Target, fine: number, exposure: number, first = fine > 1 ? 2 : 4): void {
      if (!p || !pics || !fine) return
      gl.disable(gl.DEPTH_TEST)
      gl.disable(gl.BLEND)
      whole(gl)
      p.down.use()
      let from: Target = screen
      halo.forEach((to, i) => {
        const cut = i ? 2 : first
        to.begin(Math.max(2, Math.ceil(from.w / cut)), Math.max(2, Math.ceil(from.h / cut)))
        read(p.down, 'layer', 1, from.color)
        gl.uniform2f(p.down.at('size'), from.w, from.h)
        gl.uniform2f(p.down.at('first'), +!i, exposure)
        one()
        from = to
      })
      p.up.use()
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.ONE, gl.ONE)
      for (let i = HALVES - 1; i > 0; i--) {
        const to = halo[i - 1]!
        to.begin(to.w, to.h)
        read(p.up, 'layer', 1, halo[i]!.color)
        gl.uniform2f(p.up.at('size'), halo[i]!.w, halo[i]!.h)
        gl.uniform1f(p.up.at('much'), 0.85)
        one()
      }
      gl.disable(gl.BLEND)
    },
    dispose() {
      for (const x of [...Object.values(p ?? {}), ...Object.values(own_ ?? {})]) x.dispose()
      for (const t of [...Object.values(pics ?? {}), ...halo]) t.dispose()
    },
  }
}

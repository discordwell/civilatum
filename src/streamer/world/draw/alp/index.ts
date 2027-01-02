// What only the alp has in its picture: its air (block.ts), its peaks (peaks.ts) and the sea of clouds (sea.ts), for the painter (paint.ts). Nothing of it is there while nobody looks at the alp.
import { sub } from '../../../deadwatch/ending/mesh'
import type { V3 } from '../../types'
import type { View } from '../eye'
import { bindTexture, piecemeal, type GL, type Pass } from '../gpu'
import { rays } from '../lens'
import type { Part } from '../rims'
import { SLOTS } from '../slots'
import { alpAir } from './block'
import { shinesOn, wormsOf } from '../../alp/worms'
import { swarmAt } from './gnats'
import { heaps } from './heaps'
import { peaks } from './peaks'
import { sea } from './sea'
import { veil } from './veil'

/** How large the picture of the clouds is, of the whole one, and how many steps a line of sight goes in it; by how fine the picture may be (pace.ts). */
const CLOUDS = [{ size: 0.3, steps: 34 }, { size: 0.4, steps: 52 }, { size: 0.5, steps: 76 }] as const

export function alpine(gl: GL) {
  const small = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
  const air = alpAir(gl), around = peaks(gl, small), clouds = sea(gl), high = veil(gl), heap = heaps(gl)
  let loaded = false
  /** How long he has stood, as 0 to 1, and when that was. */
  const stood: { much: number; tick?: number } = { much: 0 }
  /** What the picture before this one was taken with. */
  let was: { view: View; width: number; height: number } | null = null
  return {
    *load(share?: () => number): Generator<unknown, void, void> {
      if (loaded) return
      const works = [around, clouds, high, heap].map((p) => p.load())
      // All of their programs are asked for before one of them waits.
      for (const work of works) work.next()
      for (const work of works) yield* piecemeal(gl, work, share)
      loaded = true
    },
    /** Before anything of the picture is drawn. `at`: the hour (alp/hours.ts). `whole`: nobody takes this picture for one of many; `glass`: where in the picture before something lay over the clouds like glass (rims.ts). */
    look(view: View, disc: V3, at: number, seconds: number, width: number, height: number, fine: number, last: WebGLTexture | null, whole: boolean, glass: Part | null): void {
      for (const _ of this.load());
      const { size, steps } = CLOUDS[fine as 0]!
      air.set(at, seconds, view.at, 0)
      heap.look(at, seconds, view.at, clouds.fleece(), disc, whole)
      // How far the eye has turned and gone since the picture before: after a cut that one says nothing.
      const went = was ? Math.hypot(...sub(view.at, was.view.at)) : 0, goes = was && was.width === width && was.height === height ? Math.hypot(...sub(view.ahead, was.view.ahead)) + went * 0.03 : 1
      const before = goes < 0.12 ? { depth: last, rays: rays(was!.view), eye: was!.view.at, slack: went, glass } : undefined
      was = { view, width, height }
      if (clouds.look(rays(view), disc, Math.ceil(width * size), Math.ceil(height * size), steps, before)) air.set(at, seconds, view.at, 1, [1 / width, 1 / height])
    },
    /** Another eye looks (from above, a puddle, a mirror), for which nobody has drawn the clouds. */
    other(at: number, seconds: number, eye: V3): void { air.set(at, seconds, eye, 0) },
    back: air.back,
    stands: air.stands,
    own: air.own,
    lamps: air.lamps,
    /** For whatever stands in the clouds with its foot (mist.ts). */
    laps(p: Pass): void {
      bindTexture(gl, SLOTS.laps, clouds.picture())
      p.int('clouded_', SLOTS.laps)
    },
    dress(p: Pass): void {
      bindTexture(gl, 5, around.around, gl.TEXTURE_2D_ARRAY)
      bindTexture(gl, 6, around.sunlit, gl.TEXTURE_2D_ARRAY)
      bindTexture(gl, 7, clouds.picture())
      p.int('around', 5)
      p.int('sunlit', 6)
      bindTexture(gl, SLOTS.grown, around.grown, gl.TEXTURE_2D_ARRAY)
      bindTexture(gl, SLOTS.crowns, around.crowns, gl.TEXTURE_2D_ARRAY)
      p.int('grown', SLOTS.grown)
      p.int('crowns', SLOTS.crowns)
      p.int('clouded_', 7)
      bindTexture(gl, 8, high.picture())
      p.int('veil', 8)
      bindTexture(gl, 9, heap.sheet())
      p.int('heaps_', 9)
      heap.dress(p)
    },
    /** How wide the lens is open: a little all the time, as one is that looks at small things, and wider when he has stood still for a while. */
    opens(speed: number, tick: number): number {
      const went = Math.min(60, Math.max(0, tick - (stood.tick ?? tick)))
      stood.much = Math.min(1, Math.max(0, stood.much + (speed < 0.5 ? went / 150 : -went / 40)))
      stood.tick = tick
      return 0.34 + 0.36 * stood.much * stood.much * (3 - 2 * stood.much)
    },
    swarm: swarmAt, worms: wormsOf, shines: shinesOn,
    dispose(): void { for (const p of [air, around, clouds, high, heap]) p.dispose() },
  }
}

// What only the alp has in its picture: its air (block.ts), its peaks (peaks.ts) and the sea of clouds (sea.ts), for the painter (paint.ts). Nothing of it is there while nobody looks at the alp.
import type { V3 } from '../../types'
import type { View } from '../eye'
import { bindTexture, type GL, type Pass } from '../gpu'
import { rays } from '../lens'
import { alpAir } from './block'
import { peaks } from './peaks'
import { sea } from './sea'
import { veil } from './veil'

/** How large the picture of the clouds is, of the whole one, and how many steps a line of sight goes in it; by how fine the picture may be (pace.ts). */
const CLOUDS = [{ size: 0.3, steps: 26 }, { size: 0.4, steps: 40 }, { size: 0.5, steps: 60 }] as const

/** Where the picture of the clouds lies for every program: behind all the slots the others have. */
const LAPS = 17

export function alpine(gl: GL) {
  const small = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
  const air = alpAir(gl), around = peaks(gl, small), clouds = sea(gl), high = veil(gl)
  let loaded = false
  return {
    *load(): Generator<void> {
      if (loaded) return
      yield* around.load()
      yield* clouds.load()
      yield* high.load()
      loaded = true
    },
    /** Before anything of the picture is drawn. `at`: the hour (alp/hours.ts). */
    look(view: View, disc: V3, at: number, seconds: number, width: number, height: number, fine: number): void {
      for (const _ of this.load());
      const { size, steps } = CLOUDS[fine as 0]!
      air.set(at, seconds, 0)
      if (clouds.look(rays(view), disc, Math.ceil(width * size), Math.ceil(height * size), steps)) air.set(at, seconds, 1, [1 / width, 1 / height])
    },
    /** Another eye looks (from above, a puddle, a mirror), for which nobody has drawn the clouds. */
    other(at: number, seconds: number): void { air.set(at, seconds, 0) },
    /** For whatever stands in the clouds with its foot (mist.ts). */
    laps(p: Pass): void {
      bindTexture(gl, LAPS, clouds.picture())
      p.int('clouded_', LAPS)
    },
    dress(p: Pass): void {
      bindTexture(gl, 5, around.around, gl.TEXTURE_2D_ARRAY)
      bindTexture(gl, 6, around.sunlit, gl.TEXTURE_2D_ARRAY)
      bindTexture(gl, 7, clouds.picture())
      p.int('around', 5)
      p.int('sunlit', 6)
      p.int('clouded_', 7)
      bindTexture(gl, 8, high.picture())
      p.int('veil', 8)
    },
    dispose(): void { for (const p of [air, around, clouds, high]) p.dispose() },
  }
}

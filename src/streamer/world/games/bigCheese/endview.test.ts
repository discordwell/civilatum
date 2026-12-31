import { expect, it } from 'vitest'
import { shotOf, viewOf } from '../../draw/eye'
import { newWheel } from '../../ride/state'
import type { State, World } from '../../types'
import { begins, ending } from './end'
import { eye } from './endview'

// On a phone in one hand half of his face was outside of the picture at the bottom of the shaft: the one moment in which nothing moves and he looks at you (2026-12-31).
it('his face is whole in all of the ending, whatever shape the picture has', () => {
  for (const [w, h] of [[390, 844], [390, 700], [640, 400], [2560, 1080]] as const) for (const hats of [[], ['duck', 'box', 'cone'], Array.from({ length: 14 }, () => 'duck')]) {
    const s = { ride: newWheel({ at: [0, 0, 0], yaw: 0 }), hats, sway: hats.map(() => [0, 0]), swayV: hats.map(() => [0, 0]), cast: {}, moments: [], tick: 0 } as unknown as State
    const e = begins(s)
    do {
      s.tick++
      const from = eye(e, s, w / h), shot = shotOf(from, viewOf(from, w / h), w, h), [x, y, z] = s.ride.at, face = shot.see([x, y + 2.75, z])!
      // With his ears it is 1.6 m wide.
      const half = (0.8 * h) / (2 * Math.tan(from.wide / 2) * face.far), said = `${w} x ${h}, ${hats.length} hats, ${e.phase}`
      expect(Math.min(face.x, w - face.x), said).toBeGreaterThan(half)
      expect(Math.min(face.y, h - face.y), said).toBeGreaterThan(half)
    } while (!ending(e, s, {} as World, false))
  }
})

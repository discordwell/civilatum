import { drowned } from '../ride/water'
import type { State, V3, World } from '../types'
import type { Sky } from './light'

// The light changes with where one is, and nobody goes from an evening to noon in half a second: whoever fell a storey down the mountain did, and whoever flew over the edge of the blue hour (a player, 2026-12-31).
// What changes slowly by itself is as it was; what is faster than this takes its time. A cut is a cut: another picture, another style, the skin of the water.

/** So much of a colour in a second, and what the sun's way counts beside that. */
const MOST = 0.5, SUN = 0.35
/** Metres the eye jumps, and ticks for which nobody has looked, after which it is another picture. */
const CUT = 30, LONG = 40

const NUMBERS = ['clouds', 'rain', 'night'] as const, COLOURS = ['top', 'low', 'glow', 'shade', 'sun'] as const
const far = (a: readonly number[], b: readonly number[]): number => a.reduce((n, v, i) => Math.max(n, Math.abs(v - b[i]!)), 0)
const mix = (a: number, b: number, u: number): number => a + (b - a) * u

export function dusk(): (w: World, s: State, eye: V3, style: string, to: Sky) => Sky {
  let was: { s: State; tick: number; eye: V3; style: string; wet: boolean; sky: Sky } | null = null
  return (w, s, eye, style, to) => {
    const wet = drowned(w, s, eye), same = was && was.s === s && was.style === style && was.wet === wet && s.tick >= was.tick && s.tick - was.tick < LONG && Math.hypot(eye[0] - was.eye[0], eye[1] - was.eye[1], eye[2] - was.eye[2]) < CUT
    let sky = to
    if (was && same) {
      const a = was.sky
      const by = Math.max(...COLOURS.map((k) => far(a[k], to[k]) * (k === 'sun' ? SUN : 1)), Math.abs(a.night - to.night) * 0.6)
      const u = by ? Math.min(1, (MOST * (s.tick - was.tick)) / 60 / by) : 1
      if (u < 1) {
        const both = (x: readonly number[], y: readonly number[]): number[] => x.map((v, i) => mix(v, y[i]!, u))
        const out: Record<string, unknown> = { ...to, haze: both(a.haze, to.haze), mood: Object.fromEntries(Object.entries(to.mood).map(([k, v]) => { const o = (a.mood as unknown as Record<string, number | number[]>)[k]
          return [k, typeof v === 'number' ? mix((o as number | undefined) ?? v, v, u) : both((o as number[] | undefined) ?? v, v)] })) }
        for (const k of COLOURS) out[k] = both(a[k], to[k])
        for (const k of NUMBERS) out[k] = mix(a[k], to[k], u)
        if (to.disc || a.disc) out.disc = both(a.disc ?? a.sun, to.disc ?? to.sun)
        const [x, y, z] = out.sun as V3, l = Math.hypot(x, y, z) || 1
        out.sun = [x / l, y / l, z / l]
        sky = out as unknown as Sky
      }
    }
    was = { s, tick: s.tick, eye: [...eye], style, wet, sky }
    return sky
  }
}

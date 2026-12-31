import { smooth } from '../../../deadwatch/ending/mesh'
import { TOP } from '../../places/heap/gate'
import type { Hour, Look, RGB, State } from '../../types'
import { secs } from '../cursor/state'
import { OPENS } from './climb'
import { F } from './plan'
import { finaleOf } from './state'
import { FOLD } from './turn'

// While the window asks, everything behind it is grey, as everything is behind such a window. When it is gone light and colours run back over the island, from the top of the
// mountain to the sea, as fast as a wave.

/** Metres a second, and how far it is to the farthest corner. */
const RUNS = 66, FAR = 540
const DRAINS = 1.5, COMES = 2.8

/** How grey it is, 0 to 1. */
export function greyOf(s: State): number {
  const me = finaleOf(s)
  if (!me?.open) return 0
  return smooth((secs(s, me.open) - OPENS.clicks) / DRAINS) * (me.shut ? 1 - smooth((secs(s, me.shut) - FOLD.waits) / COMES) : 1)
}
/** So far from the mountain there is colour now: null, everywhere. */
export function tideOf(s: State): number | null {
  const me = finaleOf(s)
  if (!me?.open) return null
  const r = me.shut ? Math.max(0, secs(s, me.shut) - FOLD.waits - 0.15) * RUNS : FAR * (1 - smooth((secs(s, me.open) - OPENS.clicks) / DRAINS))
  return r >= FAR ? null : r
}

const dull = ([r, g, b]: RGB, k: number, by: number): RGB => {
  const m = (r * 0.3 + g * 0.55 + b * 0.15) * by
  return [r + (m * 0.94 - r) * k, g + (m * 0.98 - g) * k, b + (m * 1.08 - b) * k]
}
function greyed(h: Hour, k: number): Hour {
  const { top, low, glow, shade, ...light } = h.light
  const mood = h.mood ?? {}
  return {
    ...h, own: h.own * (1 - k), over: k,
    light: { ...light, ...(top && { top: dull(top, k, 0.8) }), ...(low && { low: dull(low, k, 0.74) }), ...(glow && { glow: dull(glow, k, 1.02) }), ...(shade && { shade: dull(shade, k, 0.74) }) },
    mood: { ...mood, gold: (mood.gold ?? 0) * (1 - k), dust: (mood.dust ?? 1) * (1 - 0.7 * k) },
  }
}
/** While the window is there he stands before it, and it is as large as a house and white: whoever looks from its front saw a black cheese and hardly a face, just when he says no. So somebody holds a lamp for him, on that side. */
const LAMP = { up: 5.4, before: 4.4, beside: 3.2, reach: 15, hue: [4.4, 3.9, 3.3] } as const
function lampOf(s: State, k: number): Look['lamp'] {
  const [x, y, z] = s.fall?.him.at ?? s.ride.at, [r, g, b] = LAMP.hue
  return { at: [x + F.z[0] * LAMP.before + F.x[0] * LAMP.beside, y + LAMP.up, z + F.z[2] * LAMP.before + F.x[2] * LAMP.beside], hue: [r * k, g * k, b * k], reach: LAMP.reach }
}
/** The light of the game's own hour, as grey as it is now. */
export function finaleLook(s: State, own: Look | null): Look | null {
  const r = tideOf(s), k = greyOf(s)
  if (r === null && !k) return own
  return { ...own, ...(own?.hour && { hour: greyed(own.hour, k) }), ...(k && !own?.lamp && { lamp: lampOf(s, k) }), tide: r === null ? null : { x: TOP[0], z: TOP[2], r } }
}

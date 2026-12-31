import { hills, mix, rise } from '../../../land/noise'
import type { Place } from '../../../types'
import { mown, nothing, trodden } from '../../flora/sown'
import { beds } from './beds'
import { earth } from './earth'
import { fence } from './fence'
import { AHEAD, from, G, level, on, path } from './lay'
import { litter } from './litter'
import { play } from './play'
import { scarecrow } from './scarecrow'
import { small } from './small'
import { tools } from './tools'

// The kitchen garden: for a mouse a jungle in rows. .drafts/streamer/units/finished/garden.md

export const garden: Place = {
  id: 'garden', file: 'garden', x: G.x, z: G.z, rx: 76, rz: 74,
  // It lies level in the slope: at its upper corner the bank has been cut away, at its lower one filled up.
  land(x, z, y) {
    const [s, t] = from(x, z), out = Math.max(Math.abs(s) - G.s, Math.abs(t) - G.t)
    if (out > 15) return y
    // Under the beds it lies deeper than they do.
    const bed = Math.min(rise(0, 1.6, Math.abs(t - path(s)) - 3.6), rise(0, 1.5, -out))
    return mix(level(s, t) - 1.6 * bed, y, rise(2, 15, out + 1.5 * hills(x / 9, z / 9, 71)))
  },
  // Inside the fence nobody has left any turf.
  paint(x, z) { const [s, t] = from(x, z); return Math.abs(s) < G.s + 0.6 && Math.abs(t) < G.t + 0.6 ? { floor: 'dirt', tint: [0.36, 0.28, 0.21] } : null },
  roads: [{ id: 'garden.path', wide: 7, paint: { floor: 'dirt', tint: [0.5, 0.39, 0.28] }, dish: 0.2, points: [[38, 97], [58, 88], [78, 72], [96, 62], ...[-52, -44, -30, -15, 0, 8, 14, 22, 32, 44, 52].map((s) => on(s, path(s))), [204, 149]] }],
  flora: [
    // Before the gate somebody mows; what the scythe does not get at stands at the fence.
    mown(...on(-66, 0), 26, 22), trodden(...on(-52, 0), 7),
    { ...nothing(G.x, G.z, G.s, G.t), yaw: AHEAD }, ],
  *build(site) {
    yield* earth(site)
    yield* beds(site)
    yield* fence(site)
    yield* scarecrow(site)
    yield* tools(site)
    yield* litter(site)
    play(site)
    small(site)
    const [vx, vz] = on(-74, 1)
    site.spot('gate', ...on(-46, 0), AHEAD)
    site.spot('view', vx, vz, AHEAD)
    // Where the furrow begins, before the leaf that throws, and for whoever looks at the rest of it.
    site.spot('run', ...on(-49, 1), AHEAD - 0.6)
    site.spot('leap', ...on(-44, 3), AHEAD - 0.35)
    site.spot('can', ...on(28, 23), AHEAD + 0.7)
  },
}

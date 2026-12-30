import { turned } from '../../../deadwatch/ending/mesh'
import { find } from '../../isle/finds'
import { young } from '../../isle/home/race'
import { machine } from '../../isle/machine'
import { rise } from '../../land/noise'
import type { Place, Road, Site, Spot, State, V3, Weather } from '../../types'
import { dressed, land, paint } from './land'
import { buildCones } from './cones'
import { crowd, seatsOf } from './crowd'
import { BEAM, buildGate, GATE } from './gate'
import { lane } from './lane'
import { popper } from './popper'
import { wearRoad } from './tarmac'
import { trackside } from './trackside'
import { marshals } from './marshals'
import { bay } from './bay'
import { wornFolder } from './folder'
import { arrives } from './arrive'
import { buildPit } from './pit'
import { buildJetty, PLANKS, plankAt } from './jetty'
import { keeper } from './keeper'
import { GRID, paintRoad, ZEBRA } from './marks'
import { HIS } from './race'
import { closeJetty } from './planks'
import { onTheGrid, throughCone, underBridge, underJump, VIEW } from './eyes'
import { protest } from './protest'
import { seven } from './seven'
import { buildRidge } from './ridge'
import { frameOf, racers, racersOf } from './racers'
import { buildStands } from './stands'
import { tip } from './tip'
import { SUN } from './giant'
import { shadows } from './lantern'
import { buildTrack, kickerAt } from './track'
import { buildTray } from './tray'
import { buildTrees } from './trees'
import { buildYard } from './yard'
import { motherStands } from './zebra'
import { bankAt, GAP, LAP, stretch, trackAt, TUNNEL, UNDER, wideAt } from './line'

const blue = { floor: 'road', tint: [0.243, 0.318, 0.447] } as const
/** A piece of the track for the builder: its line, and how wide it is and how far it leans at each point. */
const piece = (id: string, s0: number, s1: number): Road => {
  const points = stretch(s0, s1)
  const at = points.map((_, i) => s0 + ((s1 < s0 ? s1 + LAP - s0 : s1 - s0) * i) / (points.length - 1))
  return { id, wide: 13, paint: blue, steep: 14, points, wides: at.map(wideAt), banks: at.map((s) => (Math.atan(-bankAt(s)) * 180) / Math.PI) }
}
/** The road in two pieces: it passes under itself. Between them lie the giant cone and the gap (track.ts). */
const track: readonly Road[] = [piece('rally.after', GAP.to + 24, 480), piece('rally.home', 480, TUNNEL.mouth - 7)]

const flat = ({ at, yaw }: Spot): [number, number, number] => [at[0], at[2], yaw]

function ways(site: Site): void {
  const on = (x: number, z: number): V3 => [x, site.land(x, z), z]
  site.way({ id: 'lap', loop: true, points: stretch(0, LAP - 1) })
  site.way({ id: 'back', loop: true, points: stretch(0, LAP - 1).reverse() })
  // Through the giant cone and up the kicker there is no road of the land's: whoever only holds W is led here as well, and over the gap.
  const s = [...Array.from({ length: (GAP.from - TUNNEL.mouth + 10) / 2 + 1 }, (_, i) => TUNNEL.mouth - 10 + i * 2), GAP.to + 1, GAP.to + 12, GAP.to + 26]
  site.way({ id: 'leap', pull: 12, points: s.map((v) => { const { at } = trackAt(v); return [at[0], at[1] + (v <= GAP.from ? kickerAt(v) : 0), at[2]] }) })
  site.way({ id: 'jetty', points: [trackAt(352, -3).at, on(291, 161), ...Array.from({ length: PLANKS }, (_, i) => plankAt(i)), on(252, 107.4), trackAt(UNDER.from + 14).at] })
  // Over the zebra, up the straight, through the cone, over the gap, round the pond, under the bridge, and out by the infield.
  const cross = (side: number) => trackAt(ZEBRA, side).at
  // Mother stands at this end of it.
  const past = trackAt(ZEBRA - 4.5, -10).at
  site.way({ id: 'tour', points: [on(146, 77), on(158, 81), past, cross(-3), trackAt(17, 1).at, ...stretch(24, 488), trackAt(499, 3).at, on(200, 118), on(200, 104), cross(20), cross(12), cross(0), past, on(158, 81), on(146, 77)] })
}

export interface RallyIs {
  /** The game Cone Rally builds on it: the track and what stands beside it, without anybody who lives there and without a loose cone. */
  race?: boolean
  /** The one kicker stands on the south side of the gap, for whoever drives the other way round. */
  back?: boolean
  /** Who drives on it besides him, for the tip of the giant cone to swell round them: where, and how big (1 is a car). */
  who?(s: State): readonly { at: V3; wide: number }[]
}
const LIGHT: Partial<Weather> = { top: [0.07, 0.36, 0.86], low: [0.78, 0.94, 1], glow: [1.3, 1.08, 0.8], shade: [0.46, 0.6, 0.96], sun: [SUN[0], SUN[1] / 0.46, SUN[2]], haze: [90, 480], clouds: 0.5, wet: 0.5 }
/** cone rally: the race track on its hill by the sea. The ducks still race: nobody told them. */
export const rallyPlace = ({ race = false, back = false, who }: RallyIs = {}): Place => ({
  id: 'rally', file: 'cone rally', x: 215, z: 110, rx: 102, rz: 118, land, paint: race ? paint : dressed, roads: race ? track : [...track, lane],
  // It is the morning of the race, and has been since. The night's rain is still on the road, and the sun has just come up behind the giant cone and shines through it (giant.ts `SUN`:
  // the painter sets it lower than one says, draw/light.ts).
  ...(!race && { timeless: true }), light: race ? { top: [0.12, 0.42, 0.93], low: [0.7, 0.93, 1] } : LIGHT,
  // For one lap the band is back, and at the end of it out of breath.
  hear: (s) => {
    const r = racersOf(s)?.race
    return r && (r.is === 'count' || r.is === 'on') ? { band: 'march', rush: rise(LAP - 200, LAP - 60, r.gone) } : null
  },
  *build(site) {
    buildTrack(site, back, !race)
    yield
    paintRoad(site)
    yield
    wearRoad(site)
    yield
    buildGate(site, race)
    yield
    buildStands(site)
    yield
    buildTrees(site)
    yield
    buildJetty(site, race ? 2 : 1)
    yield
    buildYard(site, race)
    yield
    site.spot('rally', 146, 77, -0.38)
    site.spot('gate', 146, 77, -0.38)
    site.spot('start', ...flat(trackAt(...GRID[HIS])))
    site.spot('view', ...VIEW)
    ways(site)
    site.actor(tip(who ?? ((s) => racersOf(s)?.all.map((r) => ({ at: frameOf(r).o, wide: 1 })) ?? []), !race))
    if (race) return
    site.actor(racers)
    site.actor(shadows((s) => [...(racersOf(s)?.all ?? []).map((r) => ({ who: r.who, f: frameOf(r) })), ...(s.fall ? [] : [{ who: 'mouse' as const, f: turned(s.ride.at, s.ride.yaw) }])]))
    site.actor(popper)
    site.actor(keeper)
    motherStands(site)
    young(site)
    yield
    buildTray(site)
    yield
    buildPit(site)
    arrives(site)
    wornFolder(site)
    yield
    trackside(site)
    yield
    marshals(site)
    bay(site, 176, 153, 0.4)
    yield
    buildRidge(site)
    site.lens(throughCone)
    site.lens(onTheGrid)
    site.lens(underBridge)
    site.lens(underJump)
    yield
    closeJetty(site)
    yield
    site.actor(seven)
    protest(site)
    machine(site, 'coneRally', 155.6, 95.4, 2.6)
    find(site, 'cone', GATE.o[0], GATE.o[2], { y: BEAM.top + 1, given: (s) => (racersOf(s)?.race.won && !s.ride.air ? [s.ride.at[0], s.ride.at[1] + 9, s.ride.at[2]] : null) })
    site.actor(crowd(seatsOf(site)))
    yield
    buildCones(site)
    yield
  },
})
export const rally = rallyPlace()

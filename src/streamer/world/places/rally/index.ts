import { find } from '../../isle/finds'
import { machine } from '../../isle/machine'
import type { Place, Road, Spot, State, V3 } from '../../types'
import { land, paint } from './land'
import { buildCones } from './cones'
import { crowd, seatsOf } from './crowd'
import { BEAM, buildGate, GATE } from './gate'
import { buildJetty } from './jetty'
import { keeper } from './keeper'
import { GRID, paintRoad } from './marks'
import { closeJetty } from './planks'
import { protest } from './protest'
import { seven } from './seven'
import { buildRidge } from './ridge'
import { frameOf, racers, racersOf } from './racers'
import { buildStands } from './stands'
import { tip } from './tip'
import { buildTrack } from './track'
import { buildTray } from './tray'
import { buildTrees } from './trees'
import { buildYard } from './yard'
import { motherStands } from './zebra'
import { bankAt, GAP, LAP, stretch, trackAt, TUNNEL, wideAt } from './line'

const blue = { floor: 'road', tint: [0.243, 0.318, 0.447] } as const
/** A piece of the track for the builder: its line, and how wide it is and how far it leans at each point. */
const piece = (id: string, s0: number, s1: number): Road => {
  const points = stretch(s0, s1)
  const at = points.map((_, i) => s0 + ((s1 < s0 ? s1 + LAP - s0 : s1 - s0) * i) / (points.length - 1))
  return { id, wide: 13, paint: blue, steep: 14, points, wides: at.map(wideAt), banks: at.map((s) => (Math.atan(-bankAt(s)) * 180) / Math.PI) }
}
/** The road in two pieces: it passes under itself. Between them lie the giant cone and the gap (track.ts). */
const roads: readonly Road[] = [piece('rally.after', GAP.to + 24, 480), piece('rally.home', 480, TUNNEL.mouth - 7)]

const flat = ({ at, yaw }: Spot): [number, number, number] => [at[0], at[2], yaw]

export interface RallyIs {
  /** The game Cone Rally builds on it: the track and what stands beside it, without anybody who lives there and without a loose cone. */
  race?: boolean
  /** The one kicker stands on the south side of the gap, for whoever drives the other way round. */
  back?: boolean
  /** Who drives on it besides him, for the tip of the giant cone to swell round them: where, and how big (1 is a car). */
  who?(s: State): readonly { at: V3; wide: number }[]
}
/** cone rally: the race track on its hill by the sea. The ducks still race: nobody told them. */
export const rallyPlace = ({ race = false, back = false, who }: RallyIs = {}): Place => ({
  id: 'rally', file: 'cone rally', x: 215, z: 110, rx: 102, rz: 118, land, paint, roads,
  build(site) {
    buildTrack(site, back)
    paintRoad(site)
    buildGate(site)
    buildStands(site)
    buildTrees(site)
    buildJetty(site, race ? 2 : 1)
    buildYard(site, race)
    site.spot('rally', 146, 77, trackAt(10).yaw - Math.PI / 2)
    site.spot('start', ...flat(trackAt(...GRID[4])))
    site.spot('view', 212, 107, 0.1)
    site.way({ id: 'lap', loop: true, points: stretch(0, LAP - 1) })
    site.actor(tip(who ?? ((s) => racersOf(s)?.all.map((r) => ({ at: frameOf(r).o, wide: 1 })) ?? [])))
    if (race) return
    site.actor(racers)
    site.actor(keeper)
    motherStands(site)
    buildTray(site)
    buildRidge(site)
    closeJetty(site)
    site.actor(seven)
    protest(site)
    machine(site, 'coneRally', 155.6, 95.4, 2.6)
    find(site, 'cone', GATE.o[0], GATE.o[2], { y: BEAM.top + 1, given: (s) => (racersOf(s)?.race.won && !s.ride.air ? [s.ride.at[0], s.ride.at[1] + 9, s.ride.at[2]] : null) })
    site.actor(crowd(seatsOf(site)))
    buildCones(site)
  },
})
export const rally = rallyPlace()

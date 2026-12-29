import { island } from '../../land/island'
import type { MapDef, Place } from '../../types'
import { setCones } from './cones'
import { CUPS, trackOfCup } from './cups'
import { family } from './zebra'
import { GRID } from '../../places/rally/marks'
import { rallyPlace } from '../../places/rally'
import { trackAt } from '../../places/rally/line'
import { sign } from '../../signs'
import { STOP_AT } from './quirks'
import { jetty, setJetty } from './jetty'
import { setPuddles, setUpdate, SKIES } from './weather'
import { setSeven } from './seven'
import { seatsOf } from '../../places/rally/crowd'
import { crowd } from './crowd'
import { pointAt, yawAt } from './course'
import { field, fieldOf } from './field'

// The four maps of the race: the track, on the island's outline with nothing else on it.

const rest = (cup: number): Place => ({
  id: 'race', file: 'cone rally', x: 0, z: 0, rx: 0, rz: 0,
  build(site) {
    const t = trackOfCup(cup)
    site.actor(field)
    site.actor(family(t, (x, z) => site.land(x, z)))
    site.actor(crowd(seatsOf(site), t))
    setCones(site, t, CUPS[cup])
    setUpdate(site, cup)
    setPuddles(site, t, cup)
    setSeven(site, t)
    setJetty(site, cup)
    site.actor(jetty(cup))
    // From before the road went under.
    const [x, , z] = trackAt(STOP_AT + 1.4, 6.6).at
    sign(site, 'STOP', 'red', x, z, { yaw: trackAt(STOP_AT).yaw + Math.PI })
  },
})

/** The place without anybody who lives there; its rubber tip swells round whoever races. */
const place = (cup: number): Place => rallyPlace({ race: true, back: CUPS[cup].way < 0, who: (s) =>
  (fieldOf(s)?.ducks ?? []).filter((d) => d.near).map((d) => ({ at: d.car.at, wide: d.held ? 1.25 : 0.9 })) })

const HIS = GRID[4]
const mapOf = (cup: number): MapDef => ({
  id: `coneRally${cup + 1}`, half: 384, sea: 0, land: island.land, paint: island.paint, places: [place(cup), rest(cup)],
  weather: SKIES[cup],
  start: { at: pointAt(trackOfCup(cup), ...HIS), yaw: yawAt(trackOfCup(cup), HIS[0]) },
})
export const MAPS: readonly MapDef[] = CUPS.map((_, i) => mapOf(i))

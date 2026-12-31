import { duckling } from '../../isle/duckling'
import { find } from '../../isle/finds'
import { mouths } from '../../isle/mouth'
import type { Place, V3 } from '../../types'
import { bareCoast } from './bare'
import { boats } from './boats'
import { runs, surfOf, swellAt } from './bay'
import { riders } from './breakers'
import { CLOUDS, clouds } from './clouds'
import { decor } from './decor'
import { dive } from './dive'
import { edge } from './edge'
import { flock, type Bird } from './flock'
import { drifters, giant, NECK, SOMBRERO } from './giant'
import { ALONG } from './lying'
import { secret } from './mice'
import { holeBirds, holes } from './holes'
import { CALM, hill } from './hill'
import { hotel, LANE } from './hotel'
import { CHAIR, DOCK, dockY, ON, PALM, WAY, shoreZ } from './plan'
import { boards, pier } from './pier'
import { CIRCLE } from './push'
import { posts, twins } from './row'
import { anchored, crew, ship } from './ship'
import { shore } from './shore'
import { stowaways } from './stowaway'
import { surf } from './surf'
import { VIEWS } from './views'
import { homes, wild } from './wild'

/** flamingos (made by ai): a beach that somebody asked an AI to make nice. */
export const coast: Place = {
  ...bareCoast,
  *build(site) {
    boards(site)
    pier(site)
    dive(site)
    yield
    decor(site)
    yield
    yield* shore(site)
    yield
    find(site, 'brush', PALM.x, PALM.z, { y: 0.1 })
    find(site, 'sombrero', 0, 0, SOMBRERO)
    // It goes out with every wave and comes in with the next.
    duckling(site, 'coast', -20, shoreZ(-20) + 2, 0.5, { step: (me, s) => {
      if (me.does !== 'waits') return
      const up = Math.max(-1.5, runs(s.tick / 60, -20) - 0.9)
      const [x, z] = [-20 + Math.sin(s.tick * 0.011) * 1.2, shoreZ(-20) + up]
      // On the water, wherever that is just now, and not over it.
      me.at = [x, Math.max(site.land(x, z) + 0.02, swellAt(surfOf(s), s.tick / 60, x, z) - 0.04), z]
      me.yaw += 0.012
    } })
    const still: Bird[] = []
    for (let i = 0; i < CIRCLE; i++) {
      const a = (i / CIRCLE) * Math.PI * 2
      const [x, z] = [PALM.x + Math.cos(a) * PALM.r, PALM.z + Math.sin(a) * PALM.r]
      still.push({ at: [x, site.land(x, z), z], yaw: Math.PI - a, size: 1.2, id: `brush-${i}`, ring: i })
    }
    yield
    const row = posts(site)
    yield
    const loose = wild(site, yield* homes(site))
    yield
    site.actor(loose.actor)
    site.actor(surf())
    const guests = hotel(site)
    yield
    const captains = boats(site)
    const high = clouds(site)
    yield
    const one = hill(site)
    edge(site)
    yield
    site.actor(flock(row, twins(site, row), still, [holeBirds, loose.birds, guests, captains, high, one, drifters, riders(site.land), crew]))
    site.lens(CALM(site.land(CHAIR.x, CHAIR.z)))
    site.actor(holes)
    site.actor(giant)
    anchored(site)
    site.actor(ship)
    site.rail(NECK)
    site.rail(ALONG)
    for (const l of VIEWS) site.lens(l)
    mouths(site, 'coast.pier.mouths', [{ at: [DOCK.x, DOCK.low, DOCK.foot + 1], yaw: Math.PI / 2, seen: [DOCK.x, DOCK.low, DOCK.foot - 8], deep: 26, run: 5, most: 7.4 }, { at: [DOCK.x, DOCK.y - 0.6, DOCK.rails], yaw: Math.PI / 2, deep: 17, run: 5, most: 7.4 }])
    mouths(site, 'coast.chairs.mouths', [{ at: [23, 1.3, LANE], yaw: 0, seen: [26, 1.3, LANE], deep: 25 }])
    const y = (x: number, z: number): number => dockY(z) ?? site.land(x, z)
    // Whoever holds W and nothing else keeps to it, from the end of the road to the giant.
    site.way({ id: 'along', pull: 11, points: Array.from({ length: Math.floor(WAY.long / 2.5) + 1 }, (_, i) => {
      // In a bend it lies a little to the inside: whoever is only pulled comes round late.
      const s = i * 2.5
      const [p, q, r] = [WAY.at(s), WAY.at(Math.max(0, s - 3)), WAY.at(Math.min(WAY.long, s + 3))]
      const bends = Math.atan2(Math.sin(r.yaw - q.yaw), Math.cos(r.yaw - q.yaw)) / 6
      const [x, z] = [p.x - Math.sin(p.yaw) * bends * 8, p.z - Math.cos(p.yaw) * bends * 8]
      return [x, Math.abs(x - DOCK.x) < 1.5 ? y(x, z) : site.land(x, z), z]
    }) })
    for (const a of stowaways()) site.actor(a)
    // The autopilot's: beside the row to the foot of the pier, and back over the sand, behind the machine.
    const back: V3[] = [[16, -240], [19.5, -232], [20, -224], [11, -217], [2, -210], [0, -196], [0, -181]].map(([x, z]) => [x!, site.land(x!, z!), z!])
    const there = Array.from({ length: Math.floor((ON.foot - 6) / 3) + 1 }, (_, i): V3 => {
      const { x, z } = WAY.at(i * 3)
      return [x, site.land(x, z), z]
    })
    site.way({ id: 'tour', speed: 8, points: [[0, site.land(0, -181), -181], [0, site.land(0, -193), -193], ...there, ...back] })
    site.spot('gate', 0, -181, Math.PI / 2)
    secret(site)
    site.spot('duckling', -20, shoreZ(-20) + 3, 0)
    site.spot('view', 0, -192, Math.PI / 2)
    site.spot('row', 0, -209, Math.PI / 2)
    site.spot('pier', 10, -260, Math.PI / 2)
    site.spot('chairs', 19, LANE, 0)
    site.spot('boats', 33.5, -264.5, Math.atan2(5.6, 7.2))
    site.spot('land', CLOUDS[0]!.x, CLOUDS[0]!.z, 2.5, CLOUDS[0]!.y + 0.4)
    site.spot('grandma', CHAIR.x + 1.5, CHAIR.z + 2.6, CHAIR.yaw)
    site.spot('sun', 17, -277, 2.62, CLOUDS[2]!.y + 0.6)
    site.spot('giant', 9, -311, Math.PI / 2, DOCK.y)
  },
}

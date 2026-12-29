import type { Place } from '../../types'
import { boats } from './boats'
import { CLOUDS, clouds } from './clouds'
import { edge } from './edge'
import { flock, type Bird } from './flock'
import { giant, NECK } from './giant'
import { land, paint } from './ground'
import { holeBirds, holes } from './holes'
import { hotel, LANE } from './hotel'
import { DOCK, dockY, PALM, WAY } from './plan'
import { boards, pier } from './pier'
import { posts } from './row'
import { surf } from './surf'
import { VIEWS } from './views'
import { homes, wild } from './wild'

/** flamingos (made by ai): a beach that somebody asked an AI to make nice. */
export const coast: Place = {
  id: 'coast', file: 'flamingos (made by ai)', x: 0, z: -262, rx: 100, rz: 84, land, paint,
  light: { top: [0.26, 0.74, 0.96], low: [0.93, 0.95, 0.95], glow: [1.1, 1.04, 0.95], shade: [0.76, 0.64, 0.86], haze: [120, 620], clouds: 0.5, rain: 0 },
  build(site) {
    boards(site)
    pier(site)
    const still: Bird[] = []
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2
      const [x, z] = [PALM.x + Math.cos(a) * PALM.r, PALM.z + Math.sin(a) * PALM.r]
      still.push({ at: [x, site.land(x, z), z], yaw: Math.PI - a, size: 1.2 })
    }
    const loose = wild(site, homes(site))
    site.actor(loose.actor)
    site.actor(surf(site))
    const [guests, captains, high] = [hotel(site), boats(site), clouds(site)]
    edge(site)
    site.actor(flock(posts(site), still, [holeBirds, loose.birds, guests, captains, high]))
    site.actor(holes)
    site.actor(giant)
    site.rail(NECK)
    for (const l of VIEWS) site.lens(l)
    const y = (x: number, z: number): number => dockY(z) ?? site.land(x, z)
    site.way({ id: 'along', points: Array.from({ length: Math.floor(WAY.long / 3) + 1 }, (_, i) => {
      const { x, z } = WAY.at(i * 3)
      return [x, Math.abs(x - DOCK.x) < 1 ? y(x, z) : site.land(x, z), z]
    }) })
    site.spot('view', 0, -192, Math.PI / 2)
    site.spot('row', 0, -209, Math.PI / 2)
    site.spot('pier', 10, -260, Math.PI / 2)
    site.spot('chairs', 19, LANE, 0)
    site.spot('boats', 33.5, -264.5, Math.atan2(5.6, 7.2))
    site.spot('land', CLOUDS[0]!.x, CLOUDS[0]!.z, 2.5, CLOUDS[0]!.y + 0.4)
    site.spot('giant', 9, -311, Math.PI / 2, DOCK.y)
  },
}

import { ball, hex, rod } from '../../../deadwatch/ending/mesh'
import { duckling } from '../../isle/duckling'
import { find } from '../../isle/finds'
import { gate } from '../../isle/folder'
import { COATS } from '../../isle/coats'
import { lift } from '../../isle/lift'
import { machine } from '../../isle/machine'
import { beach, granny, GRANNY } from '../../isle/people'
import { sky } from '../../isle/sky'
import type { Place, Prop } from '../../types'

const tree: Prop = {
  id: 'tree', floor: 'wood',
  draw(s) {
    rod(s, [0, -0.3, 0], [0, 3, 0], 0.32, hex(0x8f4a34), 0, 7)
    ball(s, { o: [0, 4.4, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [2.2, 2.4, 2.2], hex(0x2fa866), 0, 12)
  },
  far(s) {
    ball(s, { o: [0, 4.2, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, [2.2, 2.6, 2.2], hex(0x2fa866), 0, 6)
  },
  solid(s) { rod(s, [0, -0.3, 0], [0, 4, 0], 0.4, [1, 1, 1], 0, 6) },
}

/** All that lies between the places: the ring road and what stands beside it. */
export const ring: Place = {
  id: 'ring', file: 'Trash', x: 0, z: 0, rx: 0, rz: 0,
  build(site) {
    site.actor(sky)
    site.actor(lift({ id: 'grandma', at: [3.4, 163, -Math.PI / 2], to: [-79, 1, -289], tall: 1.9, weight: 2, size: GRANNY, bubble: 2.4, draw: granny, want: beach }))
    duckling(site, 'a', 12, 163, -Math.PI / 2, { to: [60, 5, 150] })
    duckling(site, 'b', 16, 162, -Math.PI / 2, { to: [60, 5, 150] })
    machine(site, 'trailWest', 30, 150, 0)
    find(site, 'box', -10, 150)
    find(site, 'party', -16, 150)
    gate(site, 'trail_west_OLD', 0, 192, -Math.PI / 2, COATS.trail)
    for (let i = 0; i < 260; i++) {
      const [a, r] = [site.dice() * 6.283, 100 + site.dice() * 58]
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      if (site.road(x, z) < 3 || site.land(x, z) < 3) continue
      site.put(tree, x, z, { yaw: site.dice() * 6, size: 0.7 + site.dice() * 0.7 })
    }
  },
}

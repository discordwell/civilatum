import { ball, hex, rod } from '../../../deadwatch/ending/mesh'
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
  id: 'ring', file: 'Trash', x: 0, z: 0, rx: 384, rz: 384,
  build(site) {
    for (let i = 0; i < 260; i++) {
      const [a, r] = [site.dice() * 6.283, 100 + site.dice() * 58]
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r]
      if (site.road(x, z) < 3 || site.land(x, z) < 3) continue
      site.put(tree, x, z, { yaw: site.dice() * 6, size: 0.7 + site.dice() * 0.7 })
    }
  },
}

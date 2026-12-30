import { hex, Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { drawnAlong, paint, ring, worn } from './form'
import { small } from './made'

const ochre = worn(hex(0x9b4b32), { under: hex(0xc8784d), dirt: hex(0x4a2b26), dirty: 0.75, rubbed: 0.55, size: 0.1, blots: 0.15 })

function drawBand(s: Sink, far: boolean): void {
  const n = far ? 24 : 72, points: V3[] = []
  for (let i = 0; i < n; i++) {
    const u = i / n, a = u * Math.PI * 2
    const x = 0.42 * Math.cos(a) + 0.065 * Math.cos(3 * a), z = 0.29 * Math.sin(a) + 0.045 * Math.sin(2 * a)
    const y = 0.027 + 0.012 * Math.sin(a - 0.4)
    points.push([x, y, z])
  }
  const band = drawnAlong(points, ring(0.025, far ? 4 : 7, 0.36), { loop: true, twist: u => u * Math.PI * 1.8 })
  // The twist lifts the crossing, like a real band folded over itself.
  paint(s, band, ochre, { stuff: STUFF.matt, soft: 68 })
}

export const elasticBand = small('elasticBand', [0.9, 0.08, 0.66], drawBand, { floor: 'rubber' })

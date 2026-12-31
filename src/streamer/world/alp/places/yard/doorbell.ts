import { mix3, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Site } from '../../../types'
import { bell } from '../../bells'
import { ALP } from '../../stuff'
import { cord } from './form'
import { DOOR } from './stone'

// The first bell of all hangs in the cellar door, on the strap of a goat, in the light that falls through the gap: whoever goes out knocks it with his helmet. The door gives, the morning comes in, it rings, and the mountains answer; nobody has to be
// told what bells are for. The one on the post by the trough one had only by steering there, and who holds nothing but W goes past it, out to where one sees everything.

const AT: V3 = [14.3, 28.8, DOOR.out - 3.1], FROM: V3 = [14.15, DOOR.top - 0.3, DOOR.out - 3]
export function doorbell(site: Site): void {
  site.draw((s) => {
    for (const k of [-1, 1]) cord(s, [0, 0.25, 0.5, 0.75, 1].map((u): V3 => { const p = mix3(FROM, AT, u); return [p[0] + k * (0.1 + 0.34 * u), p[1] + 0.25 * (1 - u), p[2] + 0.05 * Math.sin(u * 9 + k)] }), 0.12, [0.2, 0.13, 0.08], ALP.hide, 6)
  }, { seen: 90 })
  bell(site, { id: 'yard', at: AT, note: 0, size: 2.6, yaw: 0 })
}

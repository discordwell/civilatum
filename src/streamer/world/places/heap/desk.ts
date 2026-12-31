import { smalls } from '../../things/small'
import { lying } from '../../things/small/lying'
import type { Site } from '../../types'

// What lies round the mouse pad, as on every desk; under the folder; and where one stands on the terrace and looks. At its true size: a mug is twice as high as he is.

const LIES: readonly (readonly [name: string, x: number, z: number, yaw: number])[] = [
  // Somebody was here for a long time.
  ['mug', 15.4, -77.4, 2.3], ['crumbs', 14.2, -80.6, 0.4], ['cracker', 16.2, -81.3, 1.1], ['noteFix', 14.6, -84.2, 3.4], ['noteWhy', 16.6, -85.6, 2.8], ['pencilStub', 13.6, -87.6, 0.5], ['keyEsc', 12.9, -89.1, 1.2],
  ['noteClaude', -14.4, -86.6, 2.9], ['coin', -13.4, -88.8, 0], ['coinTails', -12.6, -89.4, 1], ['batteryLying', -15.6, -88.9, 0.8], ['paperClip', 9.6, -90.2, 0.3], ['memoryStick', -10.2, -90.3, 2.5],
  // Fallen out of the folder.
  ['noteEggs', -14.5, 88.9, 0.2], ['rubber', -8.4, 89, 0.9], ['pencil', -1.6, 88.6, 0.12], ['elasticBand', -17.6, 89.4, 0.6], ['penLid', 3.6, 88.4, 1.4],
  // Lunch, with a view.
  ['cracker', -16.2, 28.6, 0.7], ['cheeseCrumb', -15.1, 29.4, 0], ['ringPull', -17.4, 27.2, 1.3],
]

export function desk(site: Site): void {
  for (const [name, x, z, yaw] of LIES) site.put(smalls[name]!, ...lying(site, smalls[name]!, x, z, yaw))
}

import type { Site, V3 } from '../../types'
import { small, title } from '../carGame/boxes'

/** The title of a later round: the same boxes, and one more on top that says what is new. */
export function titled(site: Site, at: V3, yaw: number, news: string): void {
  title(site, { at, yaw }, ['MOUSE', 'GAME (1)'])
  const k = small(news, 3)
  const side = 3.4
  site.loose(k, at[0] + Math.sin(yaw) * side, at[2] + Math.cos(yaw) * side, { abs: true, y: at[1] + 6.02 + k.half[1], yaw: yaw + 0.09 })
}

import { turned } from '../../../deadwatch/ending/mesh'
import { at } from '../../../roll/props/kit'
import type { LooseKind, Site, V3 } from '../../types'
import { carton, sides, title } from '../carGame/boxes'
import { pen } from '../carGame/paper'
import { titleAt } from './first'
import type { Round } from './round'

const HALF: V3 = [0.6, 1.3, 2.7]
/** What is new, on a box of its own: "now with" small, and the thing itself as large as it goes. */
const sticker = (what: string): LooseKind => ({
  id: `mouseGame.news.${what}`, shape: 'box', half: HALF, mass: 0.12, bounce: 0.3, noise: 'letter', back: 0,
  draw(s) {
    const f = turned([0, 0, 0], 0)
    carton(s, f, HALF, 3)
    const n = sides(f, HALF)
    for (const side of [n.back, n.front]) {
      pen(s, at(side, [0, 0.78, 0]), 'now with', { high: 0.72, wide: 4.4, lines: 1, seed: 3, fat: 0.62 })
      pen(s, at(side, [0, -0.46, 0]), what, { high: 1.16, wide: 4.9, lines: 1, seed: 5, fat: 0.72 })
    }
  },
})
/** The title of a later round: the same boxes, and one more on top that says what is new. */
export function titled(site: Site, { start, news }: Round): void {
  const [x, y, z] = titleAt(start), { yaw } = start
  title(site, { at: [x, y, z], yaw }, ['MOUSE', 'GAME (1)'])
  const side = 2.4
  site.loose(sticker(news), x + Math.sin(yaw) * side, z + Math.cos(yaw) * side, { abs: true, y: y + 6.02 + HALF[1], yaw: yaw + 0.09 })
}

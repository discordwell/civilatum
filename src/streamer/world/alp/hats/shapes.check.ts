// tsx src/streamer/world/alp/hats/shapes.check.ts <folder> [hat,hat]: which of them does one know by its outline alone? Each as a black shape, 40 points at its longest, as one sees it from before him and a little to his side
// (<hat>.pgm), and on a helmet with two ears, as large as in a clip (<hat>-on.pgm). And in numbers: how wide it is beside the helmet, and how round, for a thing that is both is a second helmet. Put them side by side with
// `montage <folder>/*.pgm -geometry +12+12 sheet.png` and ask somebody who has never seen them.
import { mkdirSync, writeFileSync } from 'node:fs'
import { ball, FLOATS, Sink, stamp, turned, WORLD } from '../../../deadwatch/ending/mesh'
import { fleshed } from '../../cast/craft/flesh'
import { scale } from '../../hats/millinery'
import type { Hat, HatMove } from '../../types'
import { alpHats } from './index'
import { HELMET_WIDE, roundness, shapeOf, type Shape } from './shape'

const [folder = '.shots/shapes', only] = process.argv.slice(2), POINTS = 40, LOOKS = 0.55
mkdirSync(folder, { recursive: true })
/** Black on white, smooth at its edge. */
const write = (name: string, { w, h, on }: Shape): void => writeFileSync(`${folder}/${name}.pgm`, Buffer.concat([Buffer.from(`P5 ${w} ${h} 255\n`), Buffer.from(on.map((v) => Math.round(255 * (1 - v))))]))
/** His helmet and his ears, as plain balls: the hat stands on it as the game sets it down. */
function worn(hat: Hat): Sink {
  const s = new Sink(), k = scale
  ball(s, { ...WORLD, o: [0, -0.605 * k, 0] }, [0.77 * k, 0.598 * k, 0.75 * k], [0, 0, 0], 0, 28)
  ball(s, { ...WORLD, o: [0.02, -0.72 * k, 0] }, [0.7 * k, 0.62 * k, 0.72 * k], [0, 0, 0], 0, 24)
  for (const z of [1, -1]) ball(s, turned([-0.16 * k, -0.42 * k, z * 0.98 * k], z * 0.35), [0.07 * k, 0.5 * k, 0.48 * k], [0, 0, 0], 0, 24)
  const one = new Sink()
  hat.draw(one, 0, as(hat))
  stamp(s, fleshed(one, 1), WORLD)
  return s
}
/** Whoever lives in the snail's house looks out of it most of the time (live.ts). */
const as = (hat: Hat): HatMove => (hat.id === 'snail' ? { own: 1 } : {}), s = new Sink()
for (const hat of alpHats.filter((h) => !only || only.split(',').includes(h.id))) {
  s.clear()
  hat.draw(s, 0, as(hat))
  const all = fleshed(s, 1), views = [0.7, 1.57, 2.5].map((yaw) => ({ yaw, ...roundness(shapeOf(all, yaw, 160)) }))
  write(hat.id, shapeOf(all, LOOKS, POINTS))
  write(`${hat.id}-on`, shapeOf(worn(hat), LOOKS, 48))
  console.log(hat.id.padEnd(11), `wide ${(views.reduce((a, v) => a + v.wide, 0) / 3 / HELMET_WIDE).toFixed(2)} of the helmet   round ${views.map((v) => v.round.toFixed(2)).join(' ')}   high ${(hat.tall / scale).toFixed(2)}   corners ${all.n / FLOATS / 3}`)
}

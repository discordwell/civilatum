import { kept } from '../../../draw/kept'
import type { Site } from '../../../types'

/** Whatever is set down with this has its colour from the beginning, and the mountain round it may still be a grey plan. It pushes him or carries him: he has to see it. */
export const coloured = (site: Site): Site => ({
  ...site,
  draw: (shape, how) => site.draw((s) => kept(s, () => shape(s)), how),
  actor: (a) => site.actor({ ...a, draw: (me, sink, s, shot, w) => kept(sink, () => a.draw(me, sink, s, shot, w)) }),
})

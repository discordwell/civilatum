import { expect, it } from 'vitest'
import { Sink } from '../../deadwatch/ending/mesh'
import { camera } from '../camera'
import { COURSES } from '../course'
import { startAt } from '../engine'
import { heap } from './index'
import { fitPicture } from './picture'

// Until 2026-12-28 a guess at what the mountain hides left the covered wagon, the back of the road and half the flank out of it.
it('has the whole Heap in the picture that shows the whole Heap, from every side', () => {
  const { mesh, seen, live } = heap(COURSES.full)
  const drawn = [0, 30, 60, 85, 110, 140, 200].map((x) => {
    const s = startAt({}, x)
    s.still = 10
    const shot = camera()(s, 1054, 593)
    fitPicture(shot, s, 1054 / 593)
    const things = new Sink()
    live(things, new Sink(), s, {}, shot)
    return [seen(shot, x), things.n]
  })
  const [still] = drawn[0][0] as [number, number][]
  expect(still[1]).toBe(mesh.n / 10)
  for (const d of drawn) expect(d).toEqual([[still], drawn[0][1]])
})

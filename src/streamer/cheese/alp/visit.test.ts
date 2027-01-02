import { expect, it, vi } from 'vitest'
import { card, page } from '../../world/draw/card'
import type { Picture } from './visit'

// Somebody opens the finished game for the first time (visit.ts). His card compiles each program as it is first drawn with, and once more for each other way of drawing, and everything stands still meanwhile: four of them had come in
// one picture, 1.8 s (the lead, 2027-01-02). Who adds a program or a way of drawing and finds this red sees with `visit.check.ts` which one it is, and lets it draw in a picture for nobody (draw/gpu.ts, `forNobody`).
it('while he sleeps nothing draws for the first time beside something else, and once he is awake nothing does any more', async () => {
  Object.assign(globalThis, page())
  // Time goes by with the questions what time it is, and not with a machine that has other things to do as well.
  let time = 0
  vi.spyOn(performance, 'now').mockImplementation(() => (time += 0.004))
  const on = card(), { visit } = await import('./visit'), pictures: Picture[] = []
  for await (const p of visit(on, { now: () => performance.now(), skip: (ms) => { time += ms } })) {
    pictures.push(p)
    if (p.is === 'rolls' || pictures.length > 4000) break
  }
  const told = pictures.filter((_, i) => pictures[i - 1]?.shown).map((p) => ({ is: p.is, new: p.firsts.filter((f) => f.kind !== 'layout').map((f) => `${f.who} (${f.what})`) }))
  expect(told.filter((p) => p.new.length > +(p.is === 'sleeps'))).toEqual([])
  expect(on.waiting()).toEqual([])
  expect(on.refused).toEqual([])
  expect(pictures.at(-1)).toMatchObject({ is: 'rolls', whole: true, has: 'all' })
}, 300_000)

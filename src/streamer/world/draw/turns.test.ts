import { expect, it } from 'vitest'
import type { Target } from './gpu'
import type { Part } from './still'
import { PARTS } from './shadows'
import { byTurns, type Turn } from './turns'

interface Drawn extends Target { has: string[] }
const kept = () => byTurns<{ at: string }>(() => ({ has: [] as string[] }) as unknown as Drawn)
type Kept = ReturnType<typeof kept>
/** One picture: what is due in it, and what is drawn. */
const picture = (k: Kept, due: string | null, parts: number, turn: Turn = { who: null }): void => {
  k.plan(due ? { at: due } : null, parts, turn)
  let to: Drawn
  k.draw((t, fresh) => { to = t as Drawn; if (fresh) to.has = [] }, ({ at }, part?: Part) => to.has.push(part ? `${at} ${part.i + 1}/${part.of}` : at))
}
const shows = (k: Kept): string => (k.shown as Drawn).has.join()

it('shows what it has until the next one is whole, and says of what that is', () => {
  const k = kept()
  picture(k, 'here', 3)
  expect([shows(k), k.of!.at]).toEqual(['here', 'here'])
  // He rides on: each picture draws a part, of the place where it was begun.
  for (const due of ['there', 'farther', 'farther still']) {
    picture(k, due, 3)
    expect([shows(k), k.of!.at]).toEqual(['here', 'here'])
  }
  picture(k, null, 3)
  expect([shows(k), k.of!.at]).toEqual(['there 1/3,there 2/3,there 3/3', 'there'])
})

it('is drawn at once where he has been set down somewhere else, whatever was under way', () => {
  const k = kept()
  picture(k, 'here', 3)
  picture(k, 'there', 3)
  picture(k, 'far away', 1)
  expect([shows(k), k.of!.at]).toEqual(['far away', 'far away'])
})

it('leaves a picture to whoever had his turn first', () => {
  const [a, b] = [kept(), kept()], turn: Turn = { who: null }
  picture(a, 'here', 2)
  picture(b, 'here', 2)
  a.plan({ at: 'there' }, 2, turn)
  b.plan({ at: 'there' }, 2, turn)
  expect([a.busy, b.busy]).toEqual([true, false])
})

// The wide shadow, the world from above and the cover of the grass were due in one picture now and then, and on a good machine all three were drawn in it: that one came late, and one saw it (2027-01-01).
it('draws no more than a part of one of them in a picture of the alp, however good the machine is', () => {
  for (const { wide, above, cover } of PARTS) {
    const all = [kept(), kept(), kept()], parts = [wide, above, cover]
    all.forEach((k) => picture(k, 'here', 1))
    for (let i = 0; i < 20 && all.some((k) => k.of!.at === 'here'); i++) {
      const turn: Turn = { who: all.find((k) => k.busy) ?? null }, drawn: (Part | undefined)[] = []
      all.forEach((k, n) => {
        k.plan(k.of!.at === 'here' ? { at: 'there' } : null, parts[n]!, turn)
        k.draw(() => {}, (_, part) => drawn.push(part))
      })
      expect(drawn.length).toBeLessThan(2)
      for (const part of drawn) expect(part?.of).toBeGreaterThan(1)
    }
    expect(all.map((k) => k.of!.at)).toEqual(['there', 'there', 'there'])
  }
})

it('is there at once after a cut, and nothing of what was under way for the place before it', () => {
  const k = kept()
  picture(k, 'here', 1)
  picture(k, 'there', 3)
  expect(k.busy).toBe(true)
  // What the painter does when a film cuts (paint.ts, `forgets`).
  k.forget()
  picture(k, 'in the next shot', 1)
  expect([shows(k), k.of!.at, k.busy]).toEqual(['in the next shot', 'in the next shot', false])
})

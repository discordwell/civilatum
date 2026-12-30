import { expect, it } from 'vitest'
import { buildNow } from '../world'
import type { Title } from '../world/places/plate/letters'
import type { State } from '../world/types'
import { cheese } from './game'
import { begun, rulesOf, tick } from './run'
import { takeUp } from './save'

// The first minute of the page is made of what others own: the title of the plate, stood across the ring road, and the road that sings behind it.

const w = buildNow(cheese.maps!(0))
const said = (s: State, kind: string, all: Set<number>): void => { for (const m of s.moments) if (m.kind === kind) all.add(m.tick) }

it('by himself he goes through his title and over the whole singing road, and the first key has him', () => {
  const s = begun(w, 0)
  const tunes = new Set<number>()
  let through = 0
  for (let i = 0; i < 60 * 18; i++) {
    tick(w, s, {})
    through ||= (s.cast['plate.title'] as Title).hit
    said(s, 'tune', tunes)
  }
  expect(through).toBeGreaterThan(60 * 2)
  expect(through).toBeLessThan(60 * 6)
  expect(tunes.size).toBe(1)
  expect([s.auto, rulesOf(s).film?.woke]).toEqual([true, 0])
  tick(w, s, { lean: 0.4 })
  expect([s.auto, rulesOf(s).film?.woke]).toEqual([false, s.tick - 1])
})

it('a run goes on from what the browser kept of it, in the middle of a fall too; and where it cannot, he begins anew with his hats', () => {
  const s = begun(w, 0)
  Object.assign(s, { hats: ['duck'], found: ['duck'], sway: [[0, 0]], swayV: [[0, 0]] })
  for (let i = 0; i < 60 * 30 && !s.fall; i++) tick(w, s, { drive: 1, lean: 1 })
  expect(s.fall).not.toBeNull()
  const kept = (): State => JSON.parse(JSON.stringify(s)) as State
  const [fresh, runs] = [(from?: State) => begun(w, 0, from), (t: State) => tick(w, t, {})]
  const on = takeUp(w, { level: 0, s: kept() }, fresh, runs)
  expect([on.tick, on.fall?.tick, on.found]).toEqual([s.tick, s.fall!.tick, ['duck']])
  const broken = kept()
  Object.assign(broken.ride, { at: null })
  const anew = takeUp(w, { level: 0, s: broken }, fresh, runs)
  expect([anew.tick, anew.hats, anew.ride.at.every(Number.isFinite)]).toEqual([0, ['duck'], true])
})

it('whoever only holds W has something in his cheese within fifteen seconds, a hat within half a minute, and somebody who comes along', () => {
  const s = begun(w, 0)
  let [gift, hat] = [0, 0]
  for (let i = 1; i <= 60 * 30; i++) {
    tick(w, s, { drive: 1 })
    if (s.gifts?.in) gift ||= i / 60
    if (s.hats.length) hat ||= i / 60
  }
  expect(gift).toBeGreaterThan(0)
  expect(gift).toBeLessThan(15)
  expect(hat).toBeGreaterThan(0)
  expect(s.gifts!.flock!.all.length + s.gifts!.herd!.all.length).toBeGreaterThan(3)
})

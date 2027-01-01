import { expect, it } from 'vitest'
import { buildNow } from '../world'
import { bringAll } from '../world/isle/lift'
import { firstOf } from '../world/isle/first/state'
import { brought } from '../world/isle/lift'
import { PRESS } from '../world/isle/trashkeys'
import type { Title } from '../world/places/plate/letters'
import { find, LONG as DOWN } from '../world/places/runner/line'
import { eyeOf } from '../world/ride'
import type { State } from '../world/types'
import { cheese } from './game'
import { since, TICK } from './clock'
import { middle, thumbed } from './hands'
import { asks } from './Hints'
import { begun, own, rulesOf, tick } from './run'

// The first minute of the page is made of what others own: the title of the plate, stood across the ring road, and the road that sings behind it.

const w = buildNow(cheese.maps!(0)), { takeUp } = own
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

// His first hat lies where the song is over, and the autopilot takes none: he had run into it and fallen, again and again, before everybody who only looks on (2026-12-30).
it('whoever only looks on sees him get round, and not over his own hat', () => {
  const s = begun(w, 0)
  let falls = 0
  for (let i = 0; i < 60 * 45; i++) {
    tick(w, s, {})
    if (s.fall?.tick === s.tick) falls++
  }
  expect(falls).toBeLessThan(2)
  expect(Math.hypot(s.ride.at[0] + 85, s.ride.at[2] - 154), 'metres from the end of the song').toBeGreaterThan(60)
})

// The arrow saw the sea before him in the bend over the cove, took him by the scruff and set him down on the ring: nobody who only held W ever got to the end of it (2026-12-30).
it('whoever only holds W from the first moment gets all the way down the rag road, and nobody lifts him off it', () => {
  for (const waits of [0, 300]) {
    const s = begun(w, 0)
    // The first errand and the window over the mountain are behind him: until then nothing takes him off the ring (isle/first).
    bringAll(w, s, ['dummy'])
    Object.assign(firstOf(s)!, { on: false })
    let furthest = 0
    for (let i = 0; i < 60 * 60 && furthest < DOWN - 1; i++) {
      tick(w, s, i < waits ? {} : { drive: 1 })
      const here = !s.rail && !s.held && s.ride.at[1] > 5 ? find(s.ride.at[0], s.ride.at[2]) : null
      if (here) furthest = Math.max(furthest, here.s)
      expect([waits, Math.round(furthest), s.held ?? null]).toEqual([waits, Math.round(furthest), null])
    }
    expect(furthest).toBeGreaterThan(DOWN - 1)
  }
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
  // What he has knocked over lies there still, if the island is the same; if something new stands on it the numbers are others, and a cone would lie where a can had been (2026-12-31).
  expect(kept().loose.length).toBeGreaterThan(0)
  expect(on.loose.map((l) => l.i)).toEqual(kept().loose.map((l) => l.i))
  expect(takeUp(w, { level: 0, s: { ...kept(), of: 1 } }, fresh, runs).loose).toEqual([])
  const paused = kept()
  cheese.key!(rulesOf(paused), 'p', paused, w)
  expect(rulesOf(paused).pause).not.toBeNull()
  expect(rulesOf(takeUp(w, { level: 0, s: paused }, fresh, runs)).pause).toBeNull()
  const broken = kept()
  Object.assign(broken.ride, { at: null })
  const anew = takeUp(w, { level: 0, s: broken }, fresh, runs)
  expect([anew.tick, anew.hats, anew.ride.at.every(Number.isFinite)]).toEqual([0, ['duck'], true])
})

// He stood where he had stood, and with the next reload he rolled off by himself, and everybody he had brought home wanted to go there again (2026-12-31).
it('after something has broken he goes on as whoever he was, and not by himself', () => {
  const s = begun(w, 0)
  for (let i = 0; i < 60 * 8; i++) tick(w, s, { drive: 1 })
  const home = w.actors.map((a) => a.id).find((id) => { cheese.begin(s, w, 0, { brought: [id] }); return brought(s, id) })!
  Object.assign(rulesOf(s), { won: true })
  const film = rulesOf(s).film!
  expect([s.auto, film.woke > 0, film.went, film.jumped]).toEqual([false, true, true, undefined])
  const [fresh, runs] = [(from?: State) => begun(w, 0, from), (t: State) => tick(w, t, {})]
  const on = takeUp(w, { level: 0, s: JSON.parse(JSON.stringify(begun(w, 0, s))) as State }, fresh, runs)
  expect([on.auto, brought(on, home), rulesOf(on).won, rulesOf(on).film?.went]).toEqual([false, true, true, true])
  for (let i = 0; i < 180; i++) tick(w, on, {})
  expect(Math.hypot(on.ride.at[0] - s.safe.at[0], on.ride.at[2] - s.safe.at[2]), 'metres he has gone by himself').toBeLessThan(3)
  // And whom nobody has touched yet still rolls by himself.
  expect([begun(w, 0, begun(w, 0)).auto, rulesOf(begun(w, 0, begun(w, 0))).film?.woke]).toEqual([true, 0])
})

// The page stood still for good, or he did, and loading it anew helped nobody (a stranger, 2026-12-31).
it('of a run that is damaged inside the hats are left, and he begins anew; and a good one is taken for nothing else', () => {
  const s = begun(w, 0)
  Object.assign(s, { hats: ['duck'], found: ['duck'], sway: [[0, 0]], swayV: [[0, 0]] })
  for (let i = 0; i < 300; i++) tick(w, s, { drive: 1 })
  const [fresh, runs] = [(from?: State) => begun(w, 0, from), (t: State) => tick(w, t, {})]
  const takes = (damage: (s: State) => void): State => { const k = JSON.parse(JSON.stringify(s)) as State; damage(k); return takeUp(w, { level: 0, s: k }, fresh, runs) }
  expect(takes(() => {}).tick).toBe(s.tick)
  const ways: Record<string, (s: State) => void> = {
    'as quick as no number': (k) => { k.ride.v = 1e308 }, 'in nowhere': (k) => { k.ride.at = [1e300, 0, 0] }, 'nowhere safe either': (k) => { k.ride.at = k.safe.at = [1e300, 1e300, 1e300] }, 'no speed': (k) => { k.ride.v = null as never },
    'no wheel': (k) => { (k.ride as { radius: unknown }).radius = null }, 'rules that are a word': (k) => { k.game = 'x' }, 'a hat that is nothing': (k) => { k.hats = [null as never] }, 'an endless tick': (k) => { k.tick = 1e300 }, 'a tick that is a word': (k) => { k.tick = 'ten' as never },
  }
  for (const [name, damage] of Object.entries(ways)) {
    const on = takes(damage)
    expect([name, on.tick, on.found, on.ride.at.every((v) => Math.abs(v) < 1000)]).toEqual([name, 0, ['duck'], true])
  }
})

it('whoever only holds W has somebody on top within fifteen seconds, a hat from him within twenty-five, something in his cheese within three quarters of a minute, and then somebody who comes along', () => {
  const s = begun(w, 0)
  let [gift, hat, rider] = [0, 0, 0]
  for (let i = 1; i <= 60 * 55; i++) {
    tick(w, s, { drive: 1 })
    if (s.gifts?.in) gift ||= i / 60
    if (s.hats.length) hat ||= i / 60
    if (s.rider) rider ||= i / 60
  }
  expect(hat).toBeGreaterThan(0)
  expect(hat).toBeLessThan(25)
  expect(rider).toBeGreaterThan(0)
  expect(rider).toBeLessThan(15)
  expect(gift).toBeGreaterThan(0)
  expect(gift).toBeLessThan(45)
  expect((s.gifts!.flock?.all.length ?? 0) + (s.gifts!.herd?.all.length ?? 0)).toBeGreaterThan(1)
})

// With a stick in the picture that says "lean" and does nothing one learns that nothing works (2026-12-30).
it('what he is to try next is not shown while the key would do nothing', () => {
  const s = begun(w, 0)
  for (let i = 0; i < 60 * 14; i++) {
    tick(w, s, i < 60 ? {} : { drive: 1 })
    if (firstOf(s)?.near) expect(asks(rulesOf(s), s)).toBe(null)
  }
  expect(firstOf(s)?.had.near, 'he nearly fell').toBeGreaterThan(0)
})

// The pause looks at him from in front, and the way back behind him had gone straight over his head: a third of a second later one saw a helmet and the sky (2026-12-30).
it('out of the pause the eye goes round him', () => {
  const s = begun(w, 0), shape = 390 / 844
  const far = (): number => {
    const { at } = eyeOf(w, s, shape, false, (own) => cheese.eye!(rulesOf(s), s, w, own, shape)), him = s.fall?.him.at ?? s.ride.at
    return Math.hypot(at[0] - him[0], at[2] - him[2])
  }
  const go = (n: number): number => Math.min(...Array.from({ length: n }, () => { tick(w, s, { drive: 1 }); return far() }))
  go(1300)
  // Six metres off it is as a rule, and a little under four where something stands in its way: but never over his head.
  const near = 3.5
  cheese.key!(rulesOf(s), 'p', s, w)
  expect(go(90)).toBeGreaterThan(near)
  cheese.key!(rulesOf(s), PRESS.resume, s, w)
  expect(rulesOf(s).pause).toBe(null)
  expect(go(90)).toBeGreaterThan(near)
})

it('he goes on however slow the machine is, and never leaps', () => {
  const second = (gap: number): number => {
    let [was, ticks] = [0, 0]
    for (let now = 5000; now < 15000; now += gap) for (was = since(was, now); was + TICK <= now; was += TICK) ticks++
    return ticks / 10
  }
  for (const gap of [1000 / 120, 1000 / 60, 100, 190]) expect(second(gap)).toBeGreaterThan(58)
  expect(second(250)).toBeGreaterThan(40)
  expect(second(1000)).toBeGreaterThan(8)
  // Back from another app after an hour: a fifth of a second, and not all of it.
  expect((3.6e6 - since(5000, 3.6e6)) / TICK).toBeLessThanOrEqual(12.01)
})

// He had turned off the road although the thumb went straight up: it had come down 39 pixels beside the stick that showed itself (2026-12-31).
it('a thumb that goes straight up means straight on, wherever it has come down; and on the arrow it is shown it has pushed that', () => {
  /** What the stick says when a thumb comes down there, beside its middle, and goes so far up. */
  const says = (asks: 'go' | 'lean', dx: number, dy: number, up = 0) => { const { x, y } = middle(asks, dx, dy); return thumbed(-x, -y - up) }
  for (const [dx, dy] of [[-39, 0], [39, 10], [12, -50], [-70, 30], [0, 0]] as const) {
    expect(says('go', dx, dy, 50).lean).toBeCloseTo(0)
    expect(says('go', dx, dy, 50).drive).toBe(1)
  }
  expect(says('go', 4, -52).drive).toBe(1)
  expect(says('lean', 52, 6).lean).toBeGreaterThan(0.8)
  expect(says('lean', -52, 6).lean).toBeLessThan(-0.8)
})

import { expect, it } from 'vitest'
import { dot, FLOATS, Sink, unit } from '../../../deadwatch/ending/mesh'
import { bellsOf, middleOf, TWELVE } from '../../alp/bells'
import { alpHats } from '../../alp/hats/index'
import { cheeseOf, kinds, MARK } from '../../hero/bones'
import { drawWheel } from '../../hero/wheel'
import { newWheel } from '../../ride/state'
import { shot } from '../../hero/demo'
import { goings, whoseIs } from '../../draw/way'
import { brought, liftsOf } from '../../isle/lift'
import { metresTo, wayTo } from '../../isle/route'
import { steer } from '../../isle/steer'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { SEA } from '../../ride/tuning'
import { waterAt } from '../../ride/water'
import { heightAt } from '../../solid/land'
import type { Eye, Input, Prop, State, V3, Wheel, World } from '../../types'
import { game, type Rules } from '.'
import { T } from './bed'
import { hands, stand } from './hands'
import { VIEWS } from './views'

const w: World = buildNow(game.map)
function begins(kept?: unknown): { s: State; r: Rules; goes(keys: Input | 'hands', until: () => boolean, most: number): number } {
  const s = create(w, { seed: 3, ride: 'wheel' }), r = (s.game = game.begin(s, w, 0, kept)) as Rules, me = hands('good', 3)
  return { s, r, goes(keys, until, most) {
    const from = s.tick
    while (!until() && s.tick - from < most) { const k = game.input!(r, s, w, keys === 'hands' ? me(r, s, w) : keys); step(w, s, k); game.step(r, s, w, k) }
    return s.tick - from
  } }
}

// No key had ended the film: the engine's keys are taken from him while he sleeps, and the rules had looked at those (2026-12-31).
it('the first key wakes him at once, and W alone takes him out of the cellar and to the first bell in half a minute', () => {
  const { r, goes } = begins()
  expect(goes({}, () => false, 60)).toBe(60)
  expect(r.first?.is).toBe('sleeps')
  goes({ drive: 1 }, () => false, 2)
  expect(r.first?.is).not.toBe('sleeps')
  expect(goes({ drive: 1 }, () => r.bells.length > 0, 60 * 30)).toBeLessThan(60 * 30)
})

// It had lain across the ox in the film, as if it hung there, and slid away with the next picture (two art directors, 2027-01-02).
it('the twelve on their strap come up for whoever plays and has rung one, and not while nobody plays', () => {
  const comes = (plays: boolean): boolean => {
    const s = create(w, { seed: 1, ride: 'wheel' }), r = (s.game = game.begin(s, w, 0)) as Rules
    let [rang, seen] = [0, false]
    for (let t = 0; t < 60 * 60 && (!rang || s.tick < rang + 600); t++) {
      const k = game.input!(r, s, w, plays ? { drive: 1 } : game.bot(r, s, w))
      if (!game.holds!(r, s)) step(w, s, k)
      game.step(r, s, w, k)
      if (r.bells.length) rang ||= s.tick
      seen ||= r.strap > 0
    }
    expect(rang, 'nobody has rung a bell').toBeGreaterThan(0)
    return seen
  }
  expect([comes(true), comes(false)]).toEqual([true, false])
})

// The jackdaw sets him down on a new wheel, and that had a piece missing for one picture: whoever gives him one does not think of it (an agent, 2027-01-02).
it('his cheese is whole in every picture, also when the jackdaw has fetched him out of the clouds', () => {
  const { s, goes } = begins({ at: [...game.map.start.at, 0], hour: 0.3 }), does = (): string => (s.cast.jackdaw as { does: string }).does
  const broken = (): boolean => { const r = s.ride as Wheel; return !r.whole || !r.tab }
  goes({}, () => false, 30)
  s.ride.at = [s.ride.at[0], -60, s.ride.at[2]]
  expect([goes({}, () => broken() || does() === 'brings', 60 * 20) < 60 * 20, broken()]).toEqual([true, false])
  expect([goes({}, () => broken() || does() === 'looks', 60 * 30) < 60 * 30, broken()]).toEqual([true, false])
})

// In the first picture of the game it had stood a hand over the stones with its gap down, as high as a whole one; and as he got up the gap was at its side all at once (an art director, 2027-01-01).
it('the cheese he rides is whole, and as he gets up it stands on the stones of the cellar and nothing of it jumps', () => {
  const { s, r, goes } = begins(), m = new Sink()
  let was: V3 | null = null
  for (let t = 1; r.first?.is === 'sleeps'; t++) {
    goes({}, () => false, 1)
    m.clear()
    game.hero!(r, m, s, w, { ...shot, at: [s.ride.at[0] + 5, s.ride.at[1] + 2, s.ride.at[2]] })
    const { o, x, y } = cheeseOf(m)!
    if (was) expect(dot(unit(x), was), `at tick ${t} it has jumped`).toBeGreaterThan(Math.cos(0.3))
    was = unit(x)
    expect(s.ride).toMatchObject({ whole: true, tab: true })
    if (t < T.down + 24 || t > T.goes) continue
    const low = Math.min(...Array.from({ length: 60 }, (_, i) => (i - 30) * 0.105).map((a) => o[1] + x[1] * Math.sin(a) - y[1] * Math.cos(a)))
    expect(Math.abs(low - w.solid.under(o[0], o[1], o[2])!.y), `at tick ${t} it stands on nothing`).toBeLessThan(0.1)
  }
})

// The owner could not stop waiting for the wheel to stop (user, 2027-01-01); and then three clips of the show still had the wedge, for they put him on a wheel of their own.
it('nobody on the alp rides on a cheese with a piece missing, whoever has put the scene together', () => {
  const s = create(w, { seed: 1, ride: 'wheel' }), m = new Sink(), drawn = (): number[] => { m.clear(); drawWheel(m, s, { o: [0, 1, 0], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, 1); return [...m.data.slice(0, m.n)].filter((_, i) => i % FLOATS === FLOATS - 1).map((k) => MARK - k) }
  s.ride = newWheel({ at: s.ride.at, yaw: 0 })
  expect(drawn()).toContain(kinds.indexOf('whole'))
  expect(drawn()).not.toContain(kinds.indexOf('wheel'))
  s.map = 'bigCheese'
  expect(drawn()).toContain(kinds.indexOf('wheel'))
})

// Three strangers of three had rolled over the edge with W alone (2026-12-31); held back there, the next one stood still before it for forty seconds (2027-01-01).
it('whoever holds nothing but W from the first moment on is never over the edge, and never stands still', () => {
  const { s, r, goes } = begins()
  goes({ drive: 1 }, () => r.first?.is === 'out', 60 * 30)
  let was = s.ride.at
  for (let sec = 0; sec < 90; sec += 3) {
    goes({ drive: 1 }, () => false, 180)
    expect(s.ride.at[1], `${sec} s`).toBeGreaterThan(5)
    if (!s.fall && !s.held) expect(Math.hypot(s.ride.at[0] - was[0], s.ride.at[1] - was[1], s.ride.at[2] - was[2]), `${sec} s`).toBeGreaterThan(1)
    was = s.ride.at
  }
  expect(r.bells).toContain('yard')
})

// He had stood under one, it rang again and again, and nobody gave him the keys back (2026-12-31).
it('a bell rings once for whoever stays under it, and lets him go again', () => {
  const { s, r, goes } = begins()
  // One that hangs so low that he reaches it standing on the ground, and not the one in the door, which he has rung on his way out.
  const b = bellsOf(w).map((a) => a.bell).filter((o) => o.id !== 'yard').find(({ at: [x, y, z] }) => { const g = w.solid.under(x, y - 3, z); return g && y - g.y < 6 })!
  goes({ drive: 1 }, () => r.first?.is === 'out', 60 * 30)
  Object.assign(s.ride, { at: [b.at[0], w.solid.under(b.at[0], b.at[1] - 3, b.at[2])!.y, b.at[2]], v: 0 })
  goes({}, () => false, 60 * 6)
  expect(s.moments.filter((m) => m.kind === 'bell' && m.what === b.id)).toHaveLength(1)
  expect(s.held ?? null).toBeNull()
})

// It had gone round to the two of them only when it rang, a quarter of a turn in the moment in which the bell swung (an art director, 2027-01-01).
// And it had done so again for whoever braked a moment before it (an agent, 2027-01-01).
it.each([['rides up to it', 'cairn', 'rocks.cairn'], ['hesitates before it', 'greg', 'meadow.view']] as const)('from before a bell rings until he has laughed the lens does not move: he %s', (how, bell, from) => {
  const s = create(w, { seed: 1, ride: 'wheel', at: w.spots[from]! }), r = (s.game = game.begin(s, w, 0, { bells: TWELVE.filter((id) => id !== bell && id !== 'yard'), home: ['snail', 'frog', 'dormouse', 'hedgehog', 'marmot'] })) as Rules, seen: { tick: number; eye: Eye }[] = []
  for (let rang = 0, brakes = how === 'rides up to it' ? 0 : 45; s.tick < 60 * 60 && !(rang && s.tick > rang + 80); ) {
    const keys = game.input!(r, s, w, r.comes && brakes-- > 0 ? { drive: -1 } : game.bot(r, s, w))
    step(w, s, keys)
    game.step(r, s, w, keys)
    if (s.tick % 4 === 0) seen.push({ tick: s.tick, eye: eyeOf(w, s, 16 / 9, false, (own) => game.eye!(r, s, w, own, 16 / 9)) })
    // Films copy the state (film/): nothing in it may be more than numbers and words.
    if (r.comes) expect(structuredClone(r.comes)).toEqual(r.comes)
    rang ||= r.struck?.tick ?? 0
  }
  const held = seen.filter((a) => a.tick > r.struck!.tick - 16 && a.tick < r.struck!.tick + 72)
  expect(held.length).toBeGreaterThan(18)
  for (const { eye } of held) for (const k of [0, 1, 2] as const) {
    expect(eye.at[k]).toBeCloseTo(held[0]!.eye.at[k], 1)
    expect(eye.aim[k]).toBeCloseTo(held[0]!.eye.aim[k], 1)
  }
})

// He had been let down to the ground through the air, for the evening had him as he rolled over the edge of the roof (an agent, 2027-01-01).
it('whoever rings the last of them on a roof and rides on is not taken off it by the evening', () => {
  const s = create(w, { seed: 1, ride: 'wheel' }), r = (s.game = game.begin(s, w, 0, { bells: TWELVE.filter((id) => id !== 'hens'), at: [-163, 50.2, 79.3, -2.9] })) as Rules
  let [was, held]: number[] = [s.ride.at[1], 0]
  for (let t = 0; t < 60 * 9; t++) {
    const keys = game.input!(r, s, w, { drive: 1 })
    step(w, s, keys)
    game.step(r, s, w, keys)
    if (s.held === 'evening') { held++; expect(was - s.ride.at[1]).toBeLessThan(0.3) }
    was = s.ride.at[1]
  }
  expect(r.bells).toContain('hens')
  expect(held).toBeGreaterThan(100)
})

it('he and the bell are in the picture that was made for it', () => {
  const { s } = begins()
  for (const [id, { him, view }] of Object.entries(VIEWS)) {
    const shot = lens({ ...view, up: [0, 1, 0] }, 1600, 900), b = bellsOf(w).find((a) => a.bell.id === id)!.bell
    // Greg's hangs under his throat, and it is his face that one sees.
    for (const p of [shot.see([him[0], him[1] + 2.6, him[2]]), ...(id === 'greg' ? [] : [shot.see(middleOf(s, b))])]) {
      expect(p, id).not.toBeNull()
      expect(Math.abs(p!.x / 800 - 1), id).toBeLessThan(0.85)
      expect(Math.abs(p!.y / 450 - 1), id).toBeLessThan(0.85)
    }
  }
})

// Each place hangs its own, and one had hung just out of his reach (2026-12-31).
it('every bell rings for whoever stands right under it', () => {
  // (One that hangs on what moves, an ox or a twig that gives, or over it, as over the stones of the cairn, has a check where it hangs.)
  for (const { bell: b } of bellsOf(w).filter((a) => !a.bell.on && a.bell.id !== 'cairn')) {
    const { s, r, goes } = begins({ bells: ['yard'], at: [0, 23, 90, 0] })
    goes({}, () => false, 2)
    r.bells = []
    Object.assign(s.ride, { at: stand(w, s, b), v: 0 })
    goes({}, () => s.moments.some((m) => m.kind === 'bell' && m.what === b.id), 30)
    expect(s.moments.some((m) => m.kind === 'bell' && m.what === b.id), b.id).toBe(true)
  }
})

it('whoever comes back has his bells, his hats, whoever he has brought home, his hour and his place', () => {
  const kept = { bells: ['yard', 'mill'], hats: ['cork', 'duck'], home: ['snail'], hour: 0.2, at: [120, 20, 120, 1] }, { s, r } = begins(kept)
  // A rubber duck is of the island, and stays there.
  expect(s.hats).toEqual(['cork'])
  expect(r.bells).toEqual(kept.bells)
  expect(brought(s, 'snail')).toBe(true)
  expect(game.keep!(r, s)).toMatchObject({ bells: kept.bells, home: ['snail'], hour: 0.2 })
  expect(Math.hypot(s.ride.at[0] - 120, s.ride.at[2] - 120)).toBeLessThan(0.1)
})

// Loaded again on his way home he had had to ring the great one once more (a stranger, 2026-12-31).
it('whoever leaves on his way home from the great bell goes on from there', () => {
  const { s, r } = begins({ bells: [...TWELVE], home: ['snail'], hour: 0.76, eve: 'back', at: [120, 20, 120, 1] })
  expect(r.eve?.is).toBe('back')
  expect(game.keep!(r, s)).toMatchObject({ eve: 'back' })
})

// W had taken him from there down into the valley (a stranger, 2026-12-31).
it('whoever falls off the wire on his way over faces it again when he is back', () => {
  const p = w.spots['alp.wire'] ?? w.spots['rocks.wire']!, { s, goes } = begins({ bells: [...TWELVE], hour: 0.7, at: [...p.at, p.yaw] })
  goes('hands', () => (s.rail?.along ?? 0) > 50, 60 * 60)
  goes({ drive: 1, lean: 1 }, () => !!s.fall, 60 * 20)
  expect(s.fall).not.toBeNull()
  goes({}, () => !s.fall && !s.held && !s.ride.air, 60 * 40)
  goes({}, () => false, 40)
  goes({ drive: 1 }, () => !!s.rail, 60 * 12)
  expect(s.rail?.id).toMatch(/wire$/)
})

it('when all have rung the way to the great one is open, and after it they are all together, and it is night', () => {
  const p = w.spots['alp.wire'] ?? w.spots['rocks.wire']!, { r, goes } = begins({ bells: [...TWELVE], home: ['snail'], hour: 0.7, at: [...p.at, p.yaw] }), seen: string[] = []
  goes('hands', () => { if (r.eve && seen.at(-1) !== r.eve.is) seen.push(r.eve.is); return r.eve?.is === 'night' }, 60 * 60 * 6)
  expect(seen).toEqual(['calls', 'rings', 'back', 'feast', 'night'])
})

// The stones of the cairn give, so they are somebody's and no part of the map: as its bell rang he was held, and sank ten metres through them (2027-01-01).
it('whoever is held while a bell rings stays on what he stands on', () => {
  const b = bellsOf(w).find((a) => a.bell.id === 'cairn')!.bell, { s, goes } = begins({ bells: ['yard'], at: [b.at[0], b.at[1] - 4, b.at[2] + 1, 0] }), me = (): { near: boolean } => s.cast['bell.cairn'] as { near: boolean }
  goes({}, () => false, 3)
  Object.assign(s.ride, { at: [b.at[0], b.at[1] - 4, b.at[2] + 1], v: 0, air: 0 })
  goes({}, () => { me().near = true; return false }, 90)
  const [, stands] = s.ride.at
  me().near = false
  goes({}, () => false, 60)
  expect([s.held, Math.round(s.ride.at[1] - stands)]).toEqual(['bell', 0])
})

// The toadstool smokes and the flowers lose petals as he falls, and ask where they sit: for any but the lowest hat there was no answer, and the game stopped (2027-01-01).
it('he may fall with any hat of the alp over another one', () => {
  for (const { id } of alpHats) {
    const { s, goes } = begins({ bells: ['yard'], hats: ['acorn', id], at: [13, 22, 100, 0] })
    goes({}, () => false, 20)
    // He is pushed over, however well he balances.
    Object.assign(s.ride, { lean: 1.3, leanV: 4 })
    goes({}, () => !!s.fall, 120)
    expect(s.fall, id).not.toBeNull()
    goes({}, () => !s.fall, 400)
  }
})

// The gutter of the hut took the first tick of every game for the one after its end, and threw him into the air with a "whee", wherever south of the house he had been the day before (heard on 2027-01-01, in the sound of it).
it('whoever goes on where he was stands there', () => {
  const at = w.spots['edge.gate']!, { s, goes } = begins({ bells: ['yard'], at: [...at.at, at.yaw] })
  goes({}, () => false, 30)
  expect(s.moments.map((m) => m.kind)).not.toContain('fling')
  expect(Math.hypot(s.ride.at[0] - at.at[0], s.ride.at[1] - at.at[1], s.ride.at[2] - at.at[2])).toBeLessThan(0.5)
})

// From the last metre of the round to its first one it had been a mile, all the way round (2027-01-01).
it('the round is closed for whoever asks for the way', () => {
  const p = w.ways.round!.points
  expect(metresTo(w, p.at(-60)!, p[60]!)).toBeLessThan(300)
})

// A tree had been planted where the hedgehog waits, and he sat in its top: nobody could ever bring him home (whole.check, 2027-01-01).
it('whoever waits for a lift stands on the ground, and where he wants to be is ground too', () => {
  for (const { id } of liftsOf(w)) for (const name of [`alp.${id}`, `alp.${id}.home`]) {
    const [x, , z] = w.spots[name]!.at
    expect(Math.abs(w.solid.under(x, 200, z)!.y - heightAt(w.land, x, z)), name).toBeLessThan(1)
  }
})

// One of them stood on the land two metres under the old snow, and only its cap looked out: it hung there in the air like a small pot (an art director, picture 43, 2027-01-01).
it('every lantern stands on what one sees there, snow too, and none is buried in it', () => {
  const all = w.copies.filter(({ prop }) => prop.id.startsWith('alp.lantern')).flatMap(({ at, n }) => Array.from({ length: n }, (_, i): V3 => [at[i * 15]!, at[i * 15 + 1]!, at[i * 15 + 2]!]))
  expect(all.length).toBeGreaterThan(10)
  for (const [x, y, z] of all) {
    // Beside its foot, for it is solid itself.
    const round = [0, 1, 2, 3, 4, 5].map((i) => w.solid.under(x + 1.3 * Math.cos(i), y + 4, z + 1.3 * Math.sin(i))?.y ?? -99).sort((a, b) => a - b)
    expect(Math.abs(round[3]! - y), `at ${x}, ${z}`).toBeLessThan(0.9)
  }
})

// He had been set down in the cellar, in the dark, at the other end of the alp (whole.check, 2027-01-01).
it('whoever is stuck twice in a row comes down on the path next to where he was', () => {
  const { s, goes } = begins({ bells: ['yard'], at: [-232, w.solid.under(-232, 200, -102)!.y, -102, 0] }), stuck = (): void => { const at = s.ride.at; if (s.ride.kind === 'wheel') s.ride.stuck = 999; goes({ drive: 1 }, () => s.lost === s.tick, 5); expect(Math.hypot(s.safe.at[0] - at[0], s.safe.at[2] - at[2])).toBeLessThan(90) }
  goes({}, () => false, 30)
  stuck()
  goes({ drive: 1 }, () => !s.fall && Math.hypot(s.ride.at[0] - s.safe.at[0], s.ride.at[2] - s.safe.at[2]) > 8, 700)
  stuck()
  goes({}, () => !s.fall, 600)
  expect(Math.hypot(s.ride.at[0] + 232, s.ride.at[2] + 102)).toBeLessThan(90)
})

// Four seconds after the cairn had rung its clapper hung there between two sticks with no bell round it, for each was asked by itself whether it takes too much of the picture; and a fifth of a second after the ring the bell hung there without its yoke (2027-01-01).
it('a bell stays beside him however large it is, and where it goes from before him its clapper and its yoke go too', () => {
  const a = bellsOf(w).find((b) => b.bell.id === 'cairn')!, o = a.bell.at, goneAt = { brass: 0, alone: 0, beside: 0 }, all = goings()
  let pictures = 0
  const boxOf = ({ draw, within }: Prop): { mid: V3; half: V3 } => {
    if (within) return within
    const s = new Sink(), low = [9, 9, 9], high = [-9, -9, -9]
    draw(s)
    for (let i = 0; i < s.n; i += FLOATS) for (const k of [0, 1, 2]) { low[k] = Math.min(low[k]!, s.data[i + k]!); high[k] = Math.max(high[k]!, s.data[i + k]!) }
    return { mid: low.map((l, k) => (l + high[k]!) / 2) as unknown as V3, half: low.map((l, k) => (high[k]! - l) / 2) as unknown as V3 }
  }
  for (let round = 0; round < 48; round++) for (const off of [0, 1.5, 3, 4.5]) for (const far of [7, 10, 14]) {
    const yaw = (round / 48) * 2 * Math.PI, him: V3 = [o[0] + off, o[1] - 2, o[2]], shot = { ...lens({ at: [him[0] + Math.cos(yaw) * far, him[1] + 2, him[2] + Math.sin(yaw) * far], aim: him, up: [0, 1, 0], wide: 0.9 }, 1600, 900), on: him }
    all.look(1000 * ++pictures, shot)
    const [brass, wood, iron] = a.copies!({ ...a.begin(() => 0.5), swing: 0.2, clap: -0.2 }).map(({ prop, at, who }) => {
      const { mid, half } = boxOf(prop), axis = (k: number, by: number): V3 => [at[3 * k + 3]! * by, at[3 * k + 4]! * by, at[3 * k + 5]! * by], [x, y, z] = [0, 1, 2].map((k) => axis(k, mid[k]!)) as [V3, V3, V3]
      return all.of(prop.one ? `${prop.one} ${who![0]}` : prop.id, [0, 1, 2].map((k) => at[k]! + x[k]! + y[k]! + z[k]!) as unknown as V3, axis(0, half[0]), axis(1, half[1]), axis(2, half[2]), whoseIs(prop), !!prop.one) > 0
    })
    if (brass) goneAt.brass++
    if (brass !== iron || brass !== wood) goneAt.alone++
    // Nothing of it is between the two: the lens looks along it.
    if (brass && off === 4.5 && Math.abs(Math.sin(yaw)) > 0.9) goneAt.beside++
  }
  expect(goneAt.brass).toBeGreaterThan(20)
  expect(goneAt.beside).toBe(0)
  expect(goneAt.alone).toBe(0)
})

// In the best moment of the first minute one saw her back: she had gone on the way she had crawled before (2027-01-01).
it('one sees the face of the snail when she is home', () => {
  const p = w.spots['garden.gate']!, { s, r, goes } = begins({ bells: ['yard'], at: [...p.at, p.yaw] })
  goes({}, () => false, 200)
  const me = s.cast.snail as { does: string; at: V3; yaw: number }
  me.at = [...s.ride.at]
  let eye: V3 | null = null
  const looks = (): void => { const { at, yaw } = s.ride; eye = game.eye!(r, s, w, { at: [at[0] - Math.cos(yaw) * 9, at[1] + 5, at[2] + Math.sin(yaw) * 9], aim: at, up: [0, 1, 0], wide: 0.9, shape: 16 / 9 } as Eye, 16 / 9)?.at ?? null }
  goes('hands', () => { looks(); return me.does === 'there' }, 60 * 90)
  expect(me.does).toBe('there')
  goes({}, () => { looks(); return false }, 60)
  expect(eye).toBeTruthy()
  const to = Math.atan2(me.at[2] - eye![2], eye![0] - me.at[0])
  expect(Math.abs(Math.atan2(Math.sin(to - me.yaw), Math.cos(to - me.yaw)))).toBeLessThan(1.4)
})

// What helps whoever pushes at a steep bank out of the water is a swimming ring on the island. Up here nobody sees one, and his cheese had floated on nothing, as high as on that (somebody who played it, 2027-01-01).
it('in the pool under the fall he lies as deep in the water as his cheese does, also while he is helped out of it', () => {
  const p = w.spots['brook.fall']!, { s, goes } = begins({ at: [...p.at, p.yaw + Math.PI / 4] }), wheel = (): Wheel => s.ride as Wheel, deep = (): number => (waterAt(w, s.ride.at[0], s.ride.at[2], s.ride.at[1]) ?? -Infinity) - s.ride.at[1]
  goes({ drive: 1 }, () => wheel().ring === 1, 60 * 40)
  expect(wheel().ring).toBe(1)
  goes({}, () => false, 90)
  expect(wheel().ring).toBe(1)
  expect(deep() / wheel().radius).toBeCloseTo(SEA.draft, 1)
})

// Before the bridge over the brook a bank stands in the inside of the turn. Whoever held W and steered at it a little, as a thumb on glass does, stood there for good: he went along it by himself, was steered back, and each time that had
// counted as getting on, so nobody ever lifted him out (the lead, 2027-01-01).
it('whoever steers a little at a bank he does not get up is not left standing there', () => {
  const s = create(w, { seed: 2, ride: 'wheel', at: { at: [223.6, 27, 34], yaw: 2.1 } }), r = (s.game = game.begin(s, w, 0)) as Rules, goal = w.spots['brook.frog.home']!.at
  let longest = 0, since = 0, was = s.ride.at
  for (let t = 0; t < 60 * 20; t++) {
    // He looks right through the bank at where the way goes on.
    const at = s.ride.at, [x, y, z] = wayTo(w, at, goal, 11).to, i = { drive: 0, lean: 0, jump: false, squeak: false, ...steer(s, [x + 0.36, y, z + 0.24], 6) }
    step(w, s, i)
    game.step(r, s, w, i)
    if (Math.hypot(at[0] - was[0], at[2] - was[2]) > 6) [was, since] = [at, t]
    longest = Math.max(longest, t - since)
  }
  expect(longest / 60).toBeLessThan(9)
})

// The bell of the ox was drawn anew in every picture and so had one colour, as fresh from the mould beside the others (an art director, 2027-01-02): only what is copies gets what it is made of.
it('hangs the bells of whoever moves as it hangs the others, cast and where he is now, and that of the ox alone has been out in the rain', () => {
  const { s, goes } = begins()
  goes({}, () => false, 30)
  const old: string[] = []
  for (const a of bellsOf(w)) {
    const hangs = a.copies!(s.cast[a.id] as never), brass = hangs[0]!, at = a.bell.on?.(s)?.at ?? a.bell.at
    expect(hangs, a.bell.id).toHaveLength(a.bell.on ? 2 : 3)
    for (const k of [0, 1, 2] as const) expect(Math.abs(brass.at[k]! - at[k]), a.bell.id).toBeLessThan(0.15 * (a.bell.size ?? 2.2))
    if (brass.prop.id.includes('rained')) old.push(a.bell.id)
  }
  expect(bellsOf(w).filter((a) => a.bell.on).map((a) => a.bell.id).sort()).toEqual(['greg', 'tree', 'wood'])
  expect(old).toEqual(['greg'])
})

// What stands between the lens and him is taken out of the picture, and so was a lantern there; but its flame, which is drawn by somebody else, hung in the air by itself (2027-01-01).
it('a flame is in the picture as long as its lantern is, and no longer', () => {
  const { s, goes } = begins({ bells: [...TWELVE], hour: 0.76, eve: 'back', at: [62, 23, 78, 3.1] }), lanterns = w.actors.find((a) => a.id === 'alp.lanterns')!, sink = new Sink()
  goes({}, () => false, 30)
  const [x, z] = [46, -102], y = heightAt(w.land, x, z), corners = (him: V3, at: V3): number => {
    sink.clear()
    lanterns.draw(s.cast['alp.lanterns'], sink, s, lens({ at, aim: him, up: [0, 1, 0], wide: 0.9, on: him }, 1280, 720), w)
    let n = 0
    for (let i = 0; i < sink.n * FLOATS; i += FLOATS) if (Math.hypot(sink.data[i]! - x, sink.data[i + 2]! - z) < 0.6) n++
    return n
  }
  expect(corners([x + 3, y + 2, z], [x - 4, y + 2.6, z]), 'he stands behind it').toBe(0)
  expect(corners([x, y + 2, z + 4], [x - 9, y + 3, z + 4]), 'he stands beside it').toBeGreaterThan(50)
})

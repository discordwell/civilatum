import { expect, it } from 'vitest'
import { atIn, len, Sink, sub, turned } from '../../deadwatch/ending/mesh'
import { bodyOf } from '../../roll/mouse'
import { standing } from '../../roll/pose'
import { step } from '../ride/engine'
import { act } from './act'
import { cues, rememberAct } from './cue'
import { example, shot, world } from './demo'
import { framesOf } from './bones'
import { relative, scale, size } from './frame'
import { hero, landing, type HeroFrames } from './index'
import { live } from '../land/stage'

it('a game can release an act between pictures and reload during the return', () => {
  // The engine asks how low the ground goes, whoever holds him (ride/safe.ts).
  const w = { ...world, map: { ...world.map, places: [] }, land: { ...world.land, y: new Float32Array(1) }, blocks: [], loose: [], actors: [], hats: [] }
  for (const [kind, ticks] of [['look', 9], ['sit', 18]] as const) {
    const s = example('Trot', 8, 0, 0)
    s.held = 'scene'
    s.act = { kind, tick: s.tick }
    expect(cues(s).enter).toBe(0)
    for (let i = 0; i < 9; i++) step(w, s)
    expect(cues(s).enter).toBe(1)
    s.act = null
    expect(cues(s).leave).toBe(1)
    step(w, s)
    const saved = JSON.parse(JSON.stringify(s))
    for (let i = 1; i < ticks; i++) {
      expect(cues(saved).leave).toBeGreaterThan(0)
      step(w, saved)
    }
    expect(cues(saved).leave).toBe(0)
  }
})

it('the packing surface follows the two paws in world space on a tilted stage', () => {
  const s = example('carry', 0.63, 0, 0)
  const base = s.foot = turned([127, 4, -10], 2.1, -0.41, 0.3)
  const frames: HeroFrames = {}, drawn = new Sink()
  hero(drawn, s, world, shot, frames)
  const tray = frames.carry!, bones = framesOf(drawn)!, body = bones[4]!
  expect(len(tray.y)).toBeCloseTo(1)
  // Where his paws are in the picture, for he leads them round his ears (arms.ts `outside`).
  for (const paw of [bones[5]!.o, bones[6]!.o]) {
    const onTray = atIn(tray, [0, -0.089, relative(body, paw)[2] * size])
    expect(len(sub(paw, onTray))).toBeCloseTo(0)
  }
})

it('the pointing arm follows a map point even when his feet face away', () => {
  const s = example('point', 1, 0, 0)
  const foot = turned([9, 1, 4], 2.87)
  const p = standing()
  act(s, foot, shot, p)
  const body = bodyOf(scale(foot, size), p)
  const target = s.act!.at!
  const aligned = p.hands.some((hand, i) => {
    const shoulder = atIn(body, [0.09, 0.12, i ? 0.37 : -0.37])
    const paw = atIn(body, hand)
    return Math.abs(len(sub(target, shoulder)) - len(sub(paw, shoulder)) - len(sub(target, paw))) < 1e-6
  })
  expect(aligned).toBe(true)
})

it('the outgoing sign keeps its lettering while he starts the next act', () => {
  const s = example('sign', 1, 0, 0)
  rememberAct(s)
  s.act = { kind: 'look', tick: s.tick }
  rememberAct(s)
  s.tick += 4
  const frames: HeroFrames = {}
  hero(new Sink(), s, world, shot, frames)
  expect(frames.what).toBe('10')
  expect(len(frames.sign!.x)).toBeCloseTo(cues(s).leave)
})

it('his shadow waits for him on the ground while he flies, also when the ride began with grace ticks, and not over a bump', () => {
  const s = example('Landing mark', 1, 0, 0)
  s.moments.push({ kind: 'jump', tick: s.tick - 8, at: [0, 0, 0], weight: 1, power: 1 })
  expect(landing(s, world)).toBeNull()
  s.moments.at(-1)!.tick -= 20
  const it = landing(s, world)!
  expect(it.much).toBeGreaterThan(0.5)
  expect(it.at[1]).toBeLessThan(s.ride.at[1])
})

it('whoever is flattened without a word for how long is paper for a second and then rides on', () => {
  const s = example('Trot', 1, 0, 0)
  const drawn = () => {
    const m = new Sink()
    live(m, world, s, shot)
    return m.data.slice(0, m.n)
  }
  s.act = { kind: 'flat', tick: s.tick }
  s.tick += 30
  expect(drawn().every(Number.isFinite)).toBe(true)
  s.tick += 120
  const after = drawn()
  s.act = null
  expect(after).toEqual(drawn())
})

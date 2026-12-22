// What the shooter's picture says, checked against the match that decides it. Both looks draw these words and no
// others.
import { describe, expect, it } from 'vitest'
import { DOWN_SEC, GUNS, INTRO_SEC, STILL, createDeadwatch, eyeOf, lookAlong, step, waveSize } from './engine'
import type { DeadwatchState } from './engine'
import { createHudMemory, hear, hudBoxes, hudOf, toPicture } from './hud'
import type { Hands } from './hud'
import { fovFor } from './look'
import { deadwatchHands } from '../sim/systems/deadwatch/play'

const PERSON: Hands = { focused: true, locked: true, scripted: false, mouseSpeed: 1, cover: null }

/** A hand's match to `until`, with what the HUD remembers of it. */
function played(until: (s: DeadwatchState) => boolean, seed = 7) {
  const h = deadwatchHands('sharp', seed)
  const m = createHudMemory()
  while (!until(h.match)) hear(m, h.match, step(h.match, h.player.input(h.match)))
  return { s: h.match, m }
}

describe("Deadwatch's words", () => {
  it('teach the keys in the first seconds, those that work with the mouse taken or not, and go once they are known', () => {
    const s = createDeadwatch({ seed: 1 })
    const m = createHudMemory()
    const words = (h: Partial<Hands>): string[] => hudOf(s, m, { ...PERSON, ...h }).keys.map((k) => `${k.keys.join('')} ${k.words}`)
    expect(words({})).toEqual(['WASD walk', 'Shift run', 'Click shoot', 'R reload'])
    expect(words({ locked: false })).toEqual(['WASD walk', 'Shift run', '←→ turn', 'Space shoot', 'R reload'])
    expect(words({ scripted: true })).toEqual([])
    const after = played((x) => x.totals.kills >= 5)
    after.m.reloads = 3
    expect(hudOf(after.s, after.m, PERSON).keys.map((k) => k.words)).not.toContain('shoot')
  })

  it('say how to give the mouse back while it is taken, how to take it, and who to click when the keys are elsewhere', () => {
    const s = createDeadwatch({ seed: 1 })
    const m = createHudMemory()
    expect(hudOf(s, m, PERSON).note).toMatch(/^Esc frees the mouse/)
    expect(hudOf(s, m, { ...PERSON, mouseSpeed: 1.4 }).note).toContain('mouse speed 1.4')
    expect(hudOf(s, m, { ...PERSON, locked: false }).note).toBe('Click to aim with the mouse')
    const away = hudOf(s, m, { ...PERSON, focused: false, locked: false })
    expect(away).toMatchObject({ ask: 'Click to play', note: null, keys: [] })
  })

  it('count the wave, name the round that comes, and state the round on its scoreboard', () => {
    const s = createDeadwatch({ seed: 1 })
    expect(hudOf(s, createHudMemory(), PERSON)).toMatchObject({ next: `Round 1 in ${INTRO_SEC}`, left: 0, card: null })
    const { s: over, m } = played((x) => x.phase === 'over')
    const hud = hudOf(over, m, PERSON)
    expect(hud.next).toMatch(/^Round 2 in \d$/)
    expect(hud.card!.title).toBe('ROUND 1 CLEARED')
    expect(hud.card!.rows.find((r) => r.label === 'Kills')!.value).toBe(String(waveSize(1)))
    const { s: on, m: m2 } = played((x) => x.round === 2 && x.roundTotals.kills === 3)
    expect(hudOf(on, m2, PERSON)).toMatchObject({ left: waveSize(2) - 3, round: 2, card: null })
  })

  it('tell a head from a body from a kill on the crosshair, and how long a player is down', () => {
    const s = createDeadwatch({ seed: 1 })
    const m = createHudMemory()
    const at = { x: 0, y: 1, z: 0 }
    hear(m, s, [{ type: 'hit', id: 1, part: 'body', points: 10, at }])
    expect(hudOf(s, m, PERSON).mark!.kind).toBe('body')
    hear(m, s, [{ type: 'hit', id: 1, part: 'head', points: 10, at }])
    expect(hudOf(s, m, PERSON).mark!.kind).toBe('head')
    hear(m, s, [{ type: 'kill', id: 1, kind: 'walker', headshot: true, points: 90, at }])
    expect(hudOf(s, m, PERSON)).toMatchObject({ mark: { kind: 'kill' }, pops: [{ text: 'HEADSHOT +90' }] })
    while (s.phase !== 'down') step(s, STILL)
    expect(hudOf(s, m, PERSON)).toMatchObject({ hp: 0, down: DOWN_SEC })
    expect(hudOf(s, m, PERSON).gun).toMatchObject({ name: GUNS.pistol.name, ammo: GUNS.pistol.mag, spare: null })
  })

  it('put a point of the place where the picture has it: what the crosshair is on is in the middle', () => {
    const p = { ...createDeadwatch({ seed: 1 }).player, yaw: 0.7, pitch: -0.2 }
    const [w, h] = [700, 792]
    const eye = { ...eyeOf(p), yaw: p.yaw, pitch: p.pitch, fovY: fovFor(w, h) }
    const d = lookAlong(p.yaw, p.pitch)
    const mid = toPicture(eye, { x: eye.x + d.x * 5, y: eye.y + d.y * 5, z: eye.z + d.z * 5 }, w, h)!
    expect(mid.x).toBeCloseTo(w / 2, 6)
    expect(mid.y).toBeCloseTo(h / 2, 6)
    expect(mid.depth).toBeCloseTo(5, 6)
    expect(toPicture(eye, { x: eye.x - d.x, y: eye.y - d.y, z: eye.z - d.z }, w, h)).toBeNull()
  })

  it("keep the three corners apart at every size the desk's window can take", () => {
    for (const [w, h] of [[460, 280], [476, 248], [700, 792], [960, 540], [1400, 792]] as const) {
      const { round, health, gun } = hudBoxes(w, h)
      expect(health.x + health.w, `${w}x${h}`).toBeLessThan(gun.x)
      expect(round.y + round.h, `${w}x${h}`).toBeLessThan(health.y)
    }
  })
})

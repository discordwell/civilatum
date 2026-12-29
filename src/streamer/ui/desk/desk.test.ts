// What the desk's style sheets and its measures do to each other's work, unseen.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it, vi } from 'vitest'
import { hudBoxes } from '../../deadwatch/hud'
import type { Box } from '../../deadwatch/hud'
import { dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { CUTS } from '../../sim/systems/desk'
import { light } from '../../sim/systems/lights'
import { gridFor } from './grid'
import { answered, isEcho } from './hand'
import { faceBig, faceSide, headBox, roomIn, slots } from './stream'

// Regression (deskcheck1): `.two`, the rule for Yes and No, also hit `.sm-stack.two`, and with three terminals the games
// and the mail had no height in the work row.
it('a class is a thing of its own or a state of one, never both', () => {
  const dir = fileURLToPath(new URL('..', import.meta.url))
  const things = new Set<string>()
  const states = new Set<string>()
  for (const file of readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.css'))) {
    const css = readFileSync(join(dir, file), 'utf8').replace(/\/\*[^]*?\*\//g, '')
    for (const [, rule] of css.matchAll(/(?:^|[{};])\s*([^{};@]+)\{/g))
      for (const selector of rule!.split(/,(?![^(]*\))/)) {
        const thing = /^\s*\.([\w-]+)(?=$|[\s:>+~[])/.exec(selector)
        if (thing) things.add(thing[1]!)
        for (const [, more] of selector.matchAll(/\.[\w-]+((?:\.[\w-]+)+)/g)) for (const c of more!.slice(1).split('.')) states.add(c)
      }
  }
  expect(things.size).toBeGreaterThan(100)
  expect([...things].filter((c) => states.has(c))).toEqual([])
})

// Regression (deskcheck1): the face a light makes grow lay over the prompt being typed, its question and No.
it('under a light your face stands off what has the keys, whatever else is on the stream', () => {
  const g = gridFor(1440, 900)
  const s = fixtureState('agents')
  s.lights.on = null
  light(s, 'happy', 'defeat')
  let grown = 0
  for (const slot of [0, 1, 2] as const)
    for (const focus of ['term:1', 'gacha'] as const) {
      dispatch(s, { type: 'desk/focus', pane: focus })
      dispatch(s, { type: 'desk/layout', slot })
      dispatch(s, { type: 'desk/focus', pane: focus })
      const hands = slots(s, g).find((x) => x.pane === focus)
      if (!hands || !faceBig(s)) continue
      grown++
      const face = headBox(g, faceSide(s), true)
      const { left, right } = roomIn(s, hands, g)
      const over = Math.min(face.x + face.w, hands.x + hands.w - right) - Math.max(face.x, hands.x + left)
      expect(over, `${focus} in layout ${slot + 1}`).toBeLessThan(8)
    }
  expect(grown).toBeGreaterThan(3)
  // Regression (gamblorcheck3): a question on the stream was covered while another terminal's was the more urgent one.
  const [first, second] = s.agents.terminals
  const some = s.agents.terminals.find((t) => t.job)!.job
  for (const t of [first!, second!]) t.job ??= structuredClone(some)
  for (const t of [first!, second!]) Object.assign(t.job!.pass, { turn: null, ask: { at: 0, command: 'Delete it', risky: false, state: 'asking', waited: 0 } })
  Object.assign(s.desk, { air: [`term:${second!.id}`, 'gacha'], focus: 'gacha', faceFills: false })
  expect(faceBig(s)).toBe(false)
})

// Regression (deskcheck2): beside Gacha Gamblor or the mail at the right your face stands in the left corner, and there it
// lay over Deadwatch's health.
it('whatever shares the stream, your face lies over neither the health nor the gun in Deadwatch', () => {
  const meet = (a: Box, b: Box): boolean => a.x < b.x + b.w - 1 && b.x < a.x + a.w - 1 && a.y < b.y + b.h - 1 && b.y < a.y + a.h - 1
  const s = fixtureState('midRun')
  s.lights.on = null
  let left = 0
  for (const [w, h] of [[1280, 720], [1440, 900], [1920, 1080]] as const)
    for (const air of [['deadwatch'], ['deadwatch', 'gacha'], ['deadwatch', 'term:1'], ['deadwatch', 'inbox'], ['gacha', 'deadwatch'], ['term:1', 'deadwatch']] as const)
      for (const cut of CUTS) {
        const g = gridFor(w, h)
        Object.assign(s.desk, { air: [...air], cut, faceFills: false, focus: 'deadwatch' })
        const slot = slots(s, g).find((x) => x.pane === 'deadwatch')!
        const { cover } = roomIn(s, slot, g)
        const { health, gun } = hudBoxes(slot.w, slot.h, cover)
        const where = `${air.join(' and ')} at ${cut}, ${w}x${h}`
        if (cover?.x === 0) left++
        expect(cover !== null && (meet(health, cover) || meet(gun, cover)), where).toBe(false)
        expect(meet(health, gun), `${where}: one over the other`).toBe(false)
        for (const b of [health, gun]) expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= slot.w + 1 && b.y + b.h <= slot.h + 1, `${where}: out of the picture`).toBe(true)
      }
  expect(left).toBeGreaterThan(0)
})

// Regression (the check of 2026-12-29): the switches come where Yes was, and a double click on it opened a fourth terminal, four times out of four.
it('a double or a triple click on an answer is one click, and a click beside it or later another', () => {
  let now = 1000
  vi.spyOn(performance, 'now').mockImplementation(() => now)
  const at = (clientX: number) => ({ clientX, clientY: 700 })
  answered(at(100))
  now += 400
  expect(isEcho(at(102))).toBe(true)
  now += 400
  expect(isEcho(at(102))).toBe(true)
  expect(isEcho(at(300)), 'the next card').toBe(false)
  now += 700
  expect(isEcho(at(102))).toBe(false)
  vi.restoreAllMocks()
})

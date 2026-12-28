// What the desk's style sheets and its measures do to each other's work, unseen.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import { dispatch } from '../../sim/core'
import { fixtureState } from '../../sim/fixtures'
import { light } from '../../sim/systems/lights'
import { gridFor } from './grid'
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
})

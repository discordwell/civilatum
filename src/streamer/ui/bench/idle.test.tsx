// A broke player's Gacha layout (play-w3f): it went live idle, and only the board's small print said why. The bench's
// "Go live with" says so before going live, with the sums, and that Deadwatch is free.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { dispatch } from '../../sim/core'
import { onAir } from '../../sim/systems/desk'
import type { PresetSlot } from '../../sim/systems/desk/types'
import { newGame } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { keyCap } from '../KeyCap'
import { idleGachaLines } from './levers'
import { Rail } from './Panels'
import { SECTIONS } from './sections'

/** A bench gone to the first layout that does (or does not) put Gacha Gamblor on stream, with `balance` dollars. */
function bench(balance: number, gacha = true): GameState {
  const s = newGame(5)
  const slot = ([0, 1, 2, 3] as PresetSlot[]).find((i) => {
    dispatch(s, { type: 'desk/preset', slot: i })
    return onAir(s.desk).share.gacha > 0 === gacha
  })
  expect(slot).toBeDefined()
  s.money.balance = balance
  return s
}

describe('a Gacha layout the money cannot run', () => {
  it('says the bet and the balance, and that Deadwatch is free, when no ball can drop', () => {
    const s = bench(12)
    const lines = idleGachaLines(s)!
    expect(lines[0]).toBe(`Gacha Gamblor needs $${s.gacha.bet} a ball and you have $12: on stream it would sit idle.`)
    // On a Mac the cap reads ⌥3, not "Alt+3" (the line spelled the key out before it read this machine's cap).
    expect(lines[1]).toBe(`Deadwatch is free: ${keyCap('deadwatch')} puts it on stream.`)
    expect(renderToStaticMarkup(<Rail s={s} sections={SECTIONS} />)).toContain('Deadwatch is free')
  })

  it('says Auto-Spin stops, when it is owned and on and the money is under its floor', () => {
    const s = bench(899)
    s.mods.owned.push('autoSpin')
    s.gacha.auto = true
    expect(idleGachaLines(s)![0]).toMatch(/^Auto-Spin stops under \$1,000 and you have \$899/)
  })

  it('says nothing when the money runs the machine, or when the layout leaves it off stream', () => {
    expect(idleGachaLines(bench(5_000))).toBeNull()
    expect(idleGachaLines(bench(0, false))).toBeNull()
  })
})

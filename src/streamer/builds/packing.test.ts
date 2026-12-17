import { describe, expect, it } from 'vitest'
import { step } from './engine'
import { cornerToasts } from './hudText'
import { currentItem } from './packing'
import { startOnTheRoad, startPlaytest } from './playtest'
import { NO_INPUT, type PackCommand } from './types'

// Last Exit's packing minute, as the keys play it.

describe('packing the car', () => {
  // verify-builds2-w3e-r1: the cursor stopped at the trunk's last column and row whatever the item's size, so a turned
  // Gas can's ghost hung 41 px past the trunk and out of the Pack the car panel, over the game.
  it('keeps the held item inside the trunk wherever the arrows push it, turned or not, whatever comes next', () => {
    const s = startPlaytest({ tier: 5, seed: 7, bugs: [] })
    expect(s.phase).toBe('pack')
    const outside: string[] = []
    const press = (cmd: PackCommand) => {
      step(s, { ...NO_INPUT, pack: cmd })
      const p = s.packing!
      const item = currentItem(p)
      if (!item) return
      const { x, y } = p.cursor
      if (x < 0 || y < 0 || x + item.w > p.cols || y + item.h > p.rows) outside.push(`${cmd}: ${item.name} ${item.w}x${item.h} at ${x},${y}`)
    }
    const presses: PackCommand[] = []
    for (const turn of [false, true]) {
      for (let i = 0; i < 8; i++) presses.push('right', 'down')
      if (turn) presses.push('rotate')
      presses.push('next', 'rotate', 'next', 'next', 'rotate')
      for (let i = 0; i < 8; i++) presses.push('left', 'up')
    }
    for (const cmd of presses) press(cmd)
    expect(outside).toEqual([])
    // Pushed into the far corner, the Gas can (one wide, two tall) still sits whole in the trunk, and packs there.
    const fresh = startPlaytest({ tier: 5, seed: 7, bugs: [] })
    for (let i = 0; i < 8; i++) for (const cmd of ['right', 'down'] as const) step(fresh, { ...NO_INPUT, pack: cmd })
    expect(currentItem(fresh.packing!)?.name).toBe('Gas can')
    expect(fresh.packing!.cursor).toMatchObject({ x: 5, y: 2 })
    step(fresh, { ...NO_INPUT, pack: 'place' })
    expect(fresh.packing!.placed).toEqual([{ id: 'gas', x: 5, y: 2, w: 1, h: 2 }])
  })

  // verify-builds2-w3e-r1: the Roblox window's autopilot packs out of sight between playtests, and then said "Packed:
  // Tent. Camping. in this?" and "Packed 8 things. Go!" for two seconds, for packing nobody saw.
  it('is done out of sight, and says nothing on screen, for a build started on the road', () => {
    for (const tier of [5, 6] as const) {
      const s = startOnTheRoad({ tier, seed: 101, bugs: [] })
      expect(s.phase).toBe('drive')
      expect(s.packing!.placed.length).toBeGreaterThan(3)
      expect(cornerToasts(s)).toEqual([])
    }
  })
})

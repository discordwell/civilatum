// The sim runs a toast's clock only while the player can see it (util.toastSeen). Seeing needs drawing: a laptop
// draws its own side's toasts and the shell the rest (shell/model.shellToastSides), at a laptop in a slot that shows
// the newest TOAST.slot of a side (shell/DayScreen.css). This pins them together, so no toast can tick away
// somewhere nothing draws it.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createGame } from '../../sim/core'
import type { View } from '../../sim/types'
import { TOAST, toast, toastSeen } from '../../sim/util'
import { shellToastSides } from '../shell/model'

describe('a toast only ticks where it is drawn', () => {
  it.each(['work', 'home', 'room', 'hallway'] as const)('looking at %s', (view: View) => {
    for (const cross of [false, true]) {
      const s = createGame(1)
      for (const side of ['work', 'home', 'room'] as const) for (let i = 0; i < 3; i++) toast(s, `${side} ${i}`, 'bad', side)
      s.player.view = view
      s.mods.crossAlerts = cross
      const atLaptop = view === 'work' || view === 'home'
      const shell = new Set(shellToastSides(s))
      for (const t of s.toasts) {
        if (!toastSeen(s, t)) continue
        const mine = s.toasts.filter((x) => x.side === t.side)
        const newest = mine.indexOf(t) >= mine.length - TOAST.slot
        const drawn = t.side === view || (shell.has(t.side) && (!atLaptop || newest))
        expect(drawn, `${t.text} ticks unseen at ${view} (crossAlerts ${cross})`).toBe(true)
      }
    }
  })

  it("a laptop's slot for another side's toasts shows the newest one, as the sim's TOAST.slot says", () => {
    const css = readFileSync(new URL('../shell/DayScreen.css', import.meta.url), 'utf8')
    expect(TOAST.slot).toBe(1)
    expect(css).toMatch(/:is\(\.day-toasts-in-work, \.day-toasts-in-home[^{]*> \.k-toast:not\(:last-child\) \{ display: none; \}/)
  })
})

describe('a toast never takes a click meant for a control under it', () => {
  it('lets every pointer through, all but its own dismiss buttons', () => {
    const css = readFileSync(new URL('./Toast.css', import.meta.url), 'utf8')
    expect(css).toMatch(/^\.k-toast \{ pointer-events: none; \}/m)
    for (const [, selector] of css.matchAll(/([^{}]+)\{[^}]*pointer-events:\s*auto/g)) expect(selector.trim()).toMatch(/^\.k-toast \.k-winbtn, \.k-toast \.k-toast-x$/)
  })
})

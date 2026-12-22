import { describe, expect, it } from 'vitest'
import { pick, randInt } from '../../rng'
import { act, newGame } from '../../testkit'
import type { GameState } from '../../types'
import { COLS, addPane, deskProblems, onAir, rectPx, windowOf, zoneRect } from '.'
import type { DeskAction, PaneId, Rect, Zone } from './types'

const shares = (s: GameState) => onAir(s.desk).share
const rectOf = (s: GameState, pane: PaneId): Rect => windowOf(s.desk, pane)!.rect
const deskEvents = (s: GameState) => s.outbox.filter((e) => e.type.startsWith('desk/')).map((e) => e.type)
/** The visible windows `pane`'s window shares cells with, by their active pane. */
const overlapsAny = (s: GameState, pane: PaneId): PaneId[] => {
  const me = windowOf(s.desk, pane)!
  const a = me.rect
  return s.desk.windows
    .filter((w) => w !== me && !w.minimized)
    .filter((w) => a.c < w.rect.c + w.rect.w && w.rect.c < a.c + a.w && a.r < w.rect.r + w.rect.h && w.rect.r < a.r + a.h)
    .map((w) => w.active)
}
/** `pane`'s cells lie wholly inside the frame. */
const inside = (s: GameState, pane: PaneId): boolean => {
  const a = rectOf(s, pane)
  const F = s.desk.frame
  return a.c >= F.c && a.r >= F.r && a.c + a.w <= F.c + F.w && a.r + a.h <= F.r + F.h
}

describe('the stream frame', () => {
  it('starts as the left half, showing nothing but the facecam in its corner', () => {
    const s = newGame()
    const air = onAir(s.desk)
    expect(s.desk.frame).toEqual({ c: 0, r: 0, w: 6, h: 8 })
    expect(air.share.empty).toBe(1)
    expect(air.faceOnAir).toBe(true)
    expect(air.faceCells).toBe(4)
    expect(deskProblems(s.desk)).toEqual([])
  })

  it('puts a game on air with one key, and says the frame cut to it', () => {
    const s = newGame()
    act(s, { type: 'desk/show', pane: 'gacha' })
    expect(shares(s).gacha).toBe(1)
    expect(s.desk.focus).toBe('gacha')
    expect(deskEvents(s)).toContain('desk/cut')
  })

  it('counts a pane with too few cells on air as clutter', () => {
    const s = newGame()
    const gacha = windowOf(s.desk, 'gacha')!.id
    act(s, { type: 'desk/place', window: gacha, rect: { c: 4, r: 4, w: 3, h: 3 } }) // 2 of its columns in the frame
    const air = onAir(s.desk)
    expect(air.panes.gacha).toBe(6)
    expect(air.cells.gacha).toBe(6) // 6 cells is exactly what gacha needs to be watched
    act(s, { type: 'desk/place', window: gacha, rect: { c: 5, r: 4, w: 3, h: 3 } })
    expect(onAir(s.desk).cells).toMatchObject({ gacha: 0, other: 3 })
  })

  it('is just chatting when the facecam fills it, and the facecam goes back to its corner after', () => {
    const s = newGame()
    act(s, { type: 'desk/show', pane: 'facecam' })
    expect(shares(s).chat).toBe(1)
    act(s, { type: 'desk/show', pane: 'facecam' })
    expect(rectOf(s, 'facecam')).toEqual({ c: 4, r: 0, w: 2, h: 2 })
  })

  it('moves and resizes in cells, taking the pinned facecam with it', () => {
    const s = newGame()
    act(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 8, h: 8 } })
    expect(rectOf(s, 'facecam')).toEqual({ c: 6, r: 0, w: 2, h: 2 })
    act(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 3, h: 8 } })
    expect(deskEvents(s)).toContain('desk/refused')
    expect(s.desk.frame.w).toBe(8)
  })
})

describe('putting things on air', () => {
  it('makes half vibe code, half Gacha in four keys', () => {
    const s = newGame()
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/air', pane: 'gacha', zone: 'right' })
    act(s, { type: 'desk/focus', pane: 'term:1' }, { type: 'desk/air', pane: 'term:1', zone: 'left' })
    expect(rectOf(s, 'gacha')).toEqual({ c: 3, r: 0, w: 3, h: 8 })
    expect(rectOf(s, 'term:1')).toEqual({ c: 0, r: 0, w: 3, h: 8 })
    const air = onAir(s.desk)
    // The facecam covers 4 of Gacha's cells, and they are Gacha's still: the face is an overlay over it.
    expect(air.share.terminal).toBe(0.5)
    expect(air.share.gacha).toBe(0.5)
  })

  // (play-w3f) Alt+3 put Deadwatch in the frame's top half under the facecam, and the share read 45%: a sponsor's "half
  // the box or more" was not met by half the box.
  it('counts a game that takes half the frame as half, the facecam over it or not', () => {
    const s = newGame()
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'bottom' }, { type: 'desk/show', pane: 'deadwatch' })
    const r = rectOf(s, 'deadwatch')
    expect(r.w * r.h).toBe((s.desk.frame.w * s.desk.frame.h) / 2)
    expect(overlapsAny(s, 'deadwatch')).toContain('facecam')
    expect(shares(s).deadwatch).toBe(0.5)
    expect(shares(s).terminal).toBe(0.5)
  })

  it('gives the window that filled the frame the other half', () => {
    const s = newGame()
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' }, { type: 'desk/air', pane: 'gacha', zone: 'right' })
    expect(rectOf(s, 'term:1')).toEqual(zoneRect(s.desk.frame, 'left'))
  })

  it('sends a window wholly under the new one home, and back off air to where it came from', () => {
    const s = newGame()
    const before = rectOf(s, 'term:1')
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'left' }, { type: 'desk/air', pane: 'gacha', zone: 'fill' })
    expect(rectOf(s, 'term:1')).toEqual(before)
    act(s, { type: 'desk/air', pane: 'gacha', zone: 'off' })
    expect(rectOf(s, 'gacha')).toEqual({ c: 6, r: 4, w: 3, h: 4 })
    expect(shares(s).empty).toBe(1)
  })

  it('takes a window off air even when its home lies in the frame (verify-keysplay-w3e-r2)', () => {
    const s = newGame()
    act(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 7, h: 8 } }) // Deadwatch's home, 6,2, crosses its last column
    act(s, { type: 'desk/show', pane: 'deadwatch' }, { type: 'desk/air', pane: 'deadwatch', zone: 'off' })
    expect(onAir(s.desk).panes.deadwatch ?? 0).toBe(0)
    expect(deskProblems(s.desk)).toEqual([])
  })

  it('refuses a zone smaller than the pane can be', () => {
    const s = newGame()
    act(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 4, h: 4 } }, { type: 'desk/air', pane: 'gacha', zone: 'left' })
    expect(deskEvents(s)).toContain('desk/refused')
    expect(rectOf(s, 'gacha')).toEqual({ c: 6, r: 4, w: 3, h: 4 })
  })

  it('swaps games through the primary slot: the old one minimizes if the new one was minimized', () => {
    const s = newGame()
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/show', pane: 'deadwatch' })
    expect(shares(s).deadwatch).toBe(1)
    expect(windowOf(s.desk, 'gacha')!.minimized).toBe(true)
    act(s, { type: 'desk/show', pane: 'gacha' })
    expect(shares(s).gacha).toBe(1)
    expect(windowOf(s.desk, 'deadwatch')!.minimized).toBe(true)
  })

  it('sends the primary to where the new game was when that was visible and nothing else is there', () => {
    const s = newGame()
    addPane(s, 'roblox') // no room off the frame yet: it waits minimized
    expect(windowOf(s.desk, 'roblox')!.minimized).toBe(true)
    act(s, { type: 'desk/minimize', window: windowOf(s.desk, 'chat')!.id }, { type: 'desk/show', pane: 'gacha' })
    const roblox = windowOf(s.desk, 'roblox')!.id
    act(s, { type: 'desk/place', window: roblox, rect: { c: 8, r: 4, w: 4, h: 3 } })
    act(s, { type: 'desk/show', pane: 'roblox' })
    expect(shares(s).roblox).toBe(1)
    expect(rectOf(s, 'gacha')).toEqual({ c: 8, r: 4, w: 4, h: 3 })
    expect(s.desk.focus).toBe('roblox')
  })

  // play-w3d: the Roblox window restored at its place over the terminal and chat, then put on stream, sent Gacha
  // Gamblor to that place, floating over chat.
  it('sends the primary home, never over chat, when where the new game was has other windows in it', () => {
    const s = newGame()
    addPane(s, 'roblox')
    act(s, { type: 'desk/restore', pane: 'roblox' }) // at its place, over the terminal and chat
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/show', pane: 'roblox' })
    expect(shares(s).roblox).toBe(1)
    expect(rectOf(s, 'gacha')).toEqual({ c: 6, r: 4, w: 3, h: 4 }) // its home
    expect(overlapsAny(s, 'gacha')).toEqual([])
  })

  // play-w3d: Alt+2, Alt+4, Alt+Left, Alt+3 put Deadwatch (four columns) in Gacha's three, across the frame's right
  // edge, with a second On-air pill outside the frame.
  it('puts a game too wide for the primary slot wholly inside the frame, beside the code', () => {
    const s = newGame()
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/focus', pane: 'term:1' })
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'left' }, { type: 'desk/show', pane: 'deadwatch' })
    expect(inside(s, 'deadwatch')).toBe(true)
    expect(rectOf(s, 'deadwatch')).toEqual(zoneRect(s.desk.frame, 'top'))
    expect(rectOf(s, 'term:1')).toEqual(zoneRect(s.desk.frame, 'bottom'))
    expect(windowOf(s.desk, 'gacha')!.minimized).toBe(true) // it was the primary, and Deadwatch came from the strip
    act(s, { type: 'desk/show', pane: 'gacha' })
    expect(rectOf(s, 'gacha')).toEqual(zoneRect(s.desk.frame, 'top'))
    expect(rectOf(s, 'term:1')).toEqual(zoneRect(s.desk.frame, 'bottom'))
    expect(deskProblems(s.desk)).toEqual([])
  })

  // play-w3d: the inbox on air, then Alt+8, sent the inbox home: over chat's whole height.
  it('sends a window pushed off air where it covers nothing, or to the strip', () => {
    const s = newGame()
    addPane(s, 'roblox')
    act(s, { type: 'desk/focus', pane: 'inbox' }, { type: 'desk/air', pane: 'inbox', zone: 'fill' })
    act(s, { type: 'desk/show', pane: 'roblox' })
    const inbox = windowOf(s.desk, 'inbox')!
    expect(inbox.minimized || overlapsAny(s, 'inbox').length === 0).toBe(true)
    expect(windowOf(s.desk, 'chat')!.minimized).toBe(false)
  })

  // play-w3d: Gacha dropped on the terminal sent the terminal to the cells Gacha left, under Deadwatch.
  it('swaps a dropped window with the one under it into a free spot when a third window holds the cells it left', () => {
    const s = newGame()
    act(s, { type: 'desk/minimize', window: windowOf(s.desk, 'chat')!.id })
    act(s, { type: 'desk/restore', pane: 'deadwatch' }) // at its place, over the terminal's and Gacha's middle rows
    act(s, { type: 'desk/place', window: windowOf(s.desk, 'gacha')!.id, rect: { c: 6, r: 0, w: 3, h: 4 } })
    expect(rectOf(s, 'gacha')).toEqual({ c: 6, r: 0, w: 3, h: 4 })
    expect(overlapsAny(s, 'term:1')).toEqual([])
  })

  it('swaps sides with the code when only the other half is wide enough for the game', () => {
    const s = newGame()
    act(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 7, h: 8 } }) // halves of 4 and 3 columns
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'left' }, { type: 'desk/air', pane: 'gacha', zone: 'right' })
    act(s, { type: 'desk/show', pane: 'deadwatch' })
    expect(rectOf(s, 'deadwatch')).toEqual(zoneRect(s.desk.frame, 'left'))
    expect(rectOf(s, 'term:1')).toEqual(zoneRect(s.desk.frame, 'right'))
  })

  it('fills the frame with a game too big for any half, and sends the rest off air where nothing is', () => {
    const s = newGame()
    act(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 6, h: 4 } }) // halves of 3x4 and 6x2: Roblox needs 4x3
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'left' }, { type: 'desk/air', pane: 'gacha', zone: 'right' })
    addPane(s, 'roblox')
    act(s, { type: 'desk/show', pane: 'roblox' })
    expect(rectOf(s, 'roblox')).toEqual(s.desk.frame)
    expect(onAir(s.desk).panes['term:1'] ?? 0).toBe(0)
    for (const w of s.desk.windows) if (!w.minimized && w.active !== 'facecam') expect(overlapsAny(s, w.active).filter((p) => p !== 'facecam')).toEqual([])
  })

  it('keeps every game it puts on stream wholly inside the frame, whatever was there', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const s = newGame()
      addPane(s, 'roblox')
      const dice = { rng: seed }
      const panes: PaneId[] = ['gacha', 'deadwatch', 'roblox', 'term:1', 'chat', 'inbox']
      const zones: Zone[] = ['fill', 'left', 'right', 'top', 'bottom', 'tl', 'tr', 'bl', 'br']
      act(s, { type: 'desk/frame', rect: pick(dice, [{ c: 0, r: 0, w: 6, h: 8 }, { c: 0, r: 0, w: 7, h: 8 }, { c: 0, r: 0, w: 4, h: 6 }, { c: 2, r: 1, w: 8, h: 6 }]) })
      for (let i = 0; i < 10; i++) {
        act(s, { type: 'desk/air', pane: pick(dice, panes), zone: pick(dice, zones) })
        const game = pick(dice, ['gacha', 'deadwatch', 'roblox'] as const)
        act(s, { type: 'desk/show', pane: game })
        if (!inside(s, game)) throw new Error(`seed ${seed}: ${game} at ${JSON.stringify(rectOf(s, game))} in ${JSON.stringify(s.desk.frame)}`)
        expect(deskProblems(s.desk)).toEqual([])
      }
    }
  })

  // verify-desk-w3e-r1: after Deadwatch took the top half, the day-1 lesson's Alt+4, Alt+Left laid the code over
  // Deadwatch's left half and its title bar, and Alt+2 then laid Gacha Gamblor over the code's top half.
  it('moves the code to a half after a game took the top half without hiding either', () => {
    const s = newGame()
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/air', pane: 'term:1', zone: 'left' })
    act(s, { type: 'desk/show', pane: 'deadwatch' }) // Deadwatch top, code bottom
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'left' })
    expect(rectOf(s, 'term:1')).toEqual(zoneRect(s.desk.frame, 'left'))
    expect(onAir(s.desk).panes.deadwatch ?? 0).toBe(0) // four columns wide: no room beside the code
    expect(overlapsAny(s, 'term:1')).toEqual([])
    act(s, { type: 'desk/show', pane: 'gacha' })
    expect(rectOf(s, 'gacha')).toEqual(zoneRect(s.desk.frame, 'right'))
    expect(rectOf(s, 'term:1')).toEqual(zoneRect(s.desk.frame, 'left'))
  })

  it('gives a window across the new half the other half, and one too wide for it goes off air', () => {
    const s = newGame()
    act(s, { type: 'desk/air', pane: 'gacha', zone: 'top' }, { type: 'desk/air', pane: 'term:1', zone: 'bottom' })
    act(s, { type: 'desk/air', pane: 'term:1', zone: 'left' })
    expect(rectOf(s, 'gacha')).toEqual(zoneRect(s.desk.frame, 'right'))
    // verify-desk-w3e-r1 (a drag): chat dropped in the right half while Deadwatch held the bottom half and code the
    // top.
    const t = newGame()
    act(t, { type: 'desk/air', pane: 'term:1', zone: 'top' }, { type: 'desk/air', pane: 'deadwatch', zone: 'bottom' })
    act(t, { type: 'desk/air', pane: 'chat', zone: 'right' })
    expect(rectOf(t, 'chat')).toEqual(zoneRect(t.desk.frame, 'right'))
    expect(rectOf(t, 'term:1')).toEqual(zoneRect(t.desk.frame, 'left'))
    expect(onAir(t.desk).panes.deadwatch ?? 0).toBe(0)
  })

  it('makes a window across the cells a game takes give way, and keeps a picture in picture over the game', () => {
    const s = newGame()
    act(s, { type: 'desk/air', pane: 'deadwatch', zone: 'top' })
    act(s, { type: 'desk/resize', window: windowOf(s.desk, 'term:1')!.id, rect: { c: 0, r: 0, w: 3, h: 8 } })
    act(s, { type: 'desk/show', pane: 'gacha' })
    expect(rectOf(s, 'gacha')).toEqual(zoneRect(s.desk.frame, 'top'))
    expect(rectOf(s, 'term:1')).toEqual(zoneRect(s.desk.frame, 'bl'))
    const t = newGame()
    act(t, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/air', pane: 'term:1', zone: 'br' })
    act(t, { type: 'desk/show', pane: 'deadwatch' })
    expect(rectOf(t, 'deadwatch')).toEqual(t.desk.frame)
    expect(rectOf(t, 'term:1')).toEqual(zoneRect(t.desk.frame, 'br'))
    expect(onAir(t.desk).panes['term:1']).toBe(12)
  })

  it('never puts a window on stream under another, by any key, from any layout', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const s = newGame()
      for (const p of ['roblox', 'term:2', 'term:3', 'term:4'] as const) addPane(s, p)
      const dice = { rng: seed }
      act(s, { type: 'desk/preset', slot: pick(dice, [0, 1, 2, 3] as const) })
      const zones: (Zone | 'off')[] = ['fill', 'left', 'right', 'top', 'bottom', 'off']
      for (let i = 0; i < 30; i++) {
        const pane = pick(dice, s.desk.windows.flatMap((w) => w.tabs).filter((p) => p !== 'facecam'))
        const a: DeskAction = randInt(dice, 0, 1) ? { type: 'desk/show', pane: pick(dice, ['gacha', 'deadwatch', 'roblox'] as const) } : { type: 'desk/air', pane, zone: pick(dice, zones) }
        act(s, a)
        const F = s.desk.frame
        const shown = s.desk.windows.filter((w) => !w.minimized && w.active !== 'facecam')
        for (const w of shown)
          for (const o of shown) {
            const a1 = { c: Math.max(w.rect.c, F.c), r: Math.max(w.rect.r, F.r), e: Math.min(w.rect.c + w.rect.w, F.c + F.w), b: Math.min(w.rect.r + w.rect.h, F.r + F.h) }
            const shared = o !== w && Math.min(a1.e, o.rect.c + o.rect.w) > Math.max(a1.c, o.rect.c) && Math.min(a1.b, o.rect.r + o.rect.h) > Math.max(a1.r, o.rect.r)
            if (shared) throw new Error(`seed ${seed} step ${i} ${JSON.stringify(a)}: ${w.active} and ${o.active} share frame cells`)
          }
      }
    }
  })

  // verify-desk-w3e-r1: in the Wide layout chat went on air, Gacha Gamblor was pushed off air into chat's place, and
  // when Alt+8 took chat off air it had nowhere to go and minimized.
  it('keeps the place a window went on air from, so it goes back there', () => {
    const s = newGame()
    for (const p of ['roblox', 'term:2', 'term:3'] as const) addPane(s, p)
    act(s, { type: 'desk/preset', slot: 3 }) // Wide: Gacha fills an 8-column frame, chat at 8,4
    const chatAt = rectOf(s, 'chat')
    act(s, { type: 'desk/air', pane: 'chat', zone: 'fill' })
    act(s, { type: 'desk/air', pane: 'term:3', zone: 'top' })
    act(s, { type: 'desk/show', pane: 'roblox' })
    expect(windowOf(s.desk, 'chat')!.minimized).toBe(false)
    expect(rectOf(s, 'chat')).toEqual(chatAt)
    expect(overlapsAny(s, 'chat')).toEqual([])
  })

  it('swaps a game already on air in a smaller slot with the primary', () => {
    const s = newGame()
    act(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 8, h: 8 } })
    act(s, { type: 'desk/air', pane: 'gacha', zone: 'left' }, { type: 'desk/air', pane: 'deadwatch', zone: 'br' })
    act(s, { type: 'desk/show', pane: 'deadwatch' })
    expect(rectOf(s, 'deadwatch')).toEqual(zoneRect(s.desk.frame, 'left'))
    expect(rectOf(s, 'gacha')).toEqual(zoneRect(s.desk.frame, 'br'))
  })
})

describe('windows', () => {
  it('swap places when one is dropped over half of another', () => {
    const s = newGame()
    const gacha = rectOf(s, 'gacha')
    const term = rectOf(s, 'term:1')
    act(s, { type: 'desk/place', window: windowOf(s.desk, 'gacha')!.id, rect: { ...term, r: term.r + 1 } })
    expect(rectOf(s, 'gacha')).toEqual(term)
    expect(rectOf(s, 'term:1')).toEqual(gacha)
  })

  it('never land under their minimum or off the grid', () => {
    const s = newGame()
    act(s, { type: 'desk/place', window: windowOf(s.desk, 'chat')!.id, rect: { c: 11, r: 7, w: 1, h: 1 } })
    expect(rectOf(s, 'chat')).toEqual({ c: 10, r: 5, w: 2, h: 3 })
  })

  it('stack as tabs and come apart again', () => {
    const s = newGame()
    const term = windowOf(s.desk, 'term:1')!
    act(s, { type: 'desk/tab', pane: 'chat', into: term.id })
    expect(windowOf(s.desk, 'chat')).toBe(term)
    expect(term).toMatchObject({ tabs: ['term:1', 'chat'], active: 'chat' })
    expect(s.desk.focus).toBe('chat')
    act(s, { type: 'desk/untab', pane: 'chat', rect: { c: 9, r: 0, w: 3, h: 8 } })
    expect(windowOf(s.desk, 'chat')).not.toBe(term)
    expect(rectOf(s, 'chat')).toEqual({ c: 9, r: 0, w: 3, h: 8 })
    expect(deskProblems(s.desk)).toEqual([])
  })

  // verify-core-r1: a tab torn out over a window sent that window to the stack's cells, where the stack hid it.
  it('take the place of a window a torn tab lands on, and send that window somewhere it shows', () => {
    const s = newGame()
    const chat = windowOf(s.desk, 'chat')!
    const gachaWas = rectOf(s, 'gacha')
    act(s, { type: 'desk/tab', pane: 'term:1', into: chat.id })
    act(s, { type: 'desk/untab', pane: 'term:1', rect: { c: 6, r: 0, w: 3, h: 8 } }) // keeps the stack's size, over Gacha
    expect(rectOf(s, 'term:1')).toEqual(gachaWas)
    const gacha = rectOf(s, 'gacha')
    for (const other of ['chat', 'term:1'] as const) {
      const o = rectOf(s, other)
      const apart = gacha.c + gacha.w <= o.c || o.c + o.w <= gacha.c || gacha.r + gacha.h <= o.r || o.r + o.h <= gacha.r
      expect(apart, `Gacha at ${JSON.stringify(gacha)} is under ${other}`).toBe(true)
    }
    expect(deskProblems(s.desk)).toEqual([])
  })

  it('land a torn tab where it is dropped when the window under it has nowhere else to go', () => {
    const s = newGame()
    act(s, { type: 'desk/frame', rect: { c: 0, r: 0, w: 12, h: 8 } }) // no desk left off the frame
    act(s, { type: 'desk/tab', pane: 'term:1', into: windowOf(s.desk, 'chat')!.id })
    const gachaWas = rectOf(s, 'gacha')
    act(s, { type: 'desk/untab', pane: 'term:1', rect: { ...gachaWas } })
    expect(rectOf(s, 'term:1')).toEqual(gachaWas)
    expect(rectOf(s, 'gacha')).toEqual(gachaWas)
  })

  // verify-core-r1: an edge dragged over half of a neighbour swapped the two and dropped the new size.
  it('resize to exactly the cells dragged to, over a neighbour, moving no one', () => {
    const s = newGame()
    const gachaWas = rectOf(s, 'gacha')
    act(s, { type: 'desk/resize', window: windowOf(s.desk, 'term:1')!.id, rect: { c: 6, r: 0, w: 3, h: 6 } })
    expect(rectOf(s, 'term:1')).toEqual({ c: 6, r: 0, w: 3, h: 6 })
    expect(rectOf(s, 'gacha')).toEqual(gachaWas)
    act(s, { type: 'desk/resize', window: windowOf(s.desk, 'chat')!.id, rect: { c: 11, r: 0, w: 1, h: 1 } })
    expect(rectOf(s, 'chat')).toEqual({ c: 10, r: 0, w: 2, h: 3 }) // never under its minimum
  })

  it('keep the facecam on its own', () => {
    const s = newGame()
    act(s, { type: 'desk/tab', pane: 'chat', into: windowOf(s.desk, 'facecam')!.id })
    expect(deskEvents(s)).toContain('desk/refused')
    expect(windowOf(s.desk, 'facecam')!.tabs).toEqual(['facecam'])
  })

  // verify-desk-w3e-r1: the inbox always opened at 6,1, over chat's Say box, and in the 7- and 8-column layouts across
  // the frame's edge with its title under the facecam.
  it('open the inbox off air, clear of chat\'s Say box and of the facecam, in every layout', () => {
    for (const slot of [0, 1, 2, 3] as const) {
      const s = newGame()
      for (const p of ['roblox', 'term:2', 'term:3', 'term:4'] as const) addPane(s, p)
      act(s, { type: 'desk/preset', slot }, { type: 'desk/focus', pane: 'inbox' })
      const inbox = rectOf(s, 'inbox')
      const chat = rectOf(s, 'chat')
      const F = s.desk.frame
      const off = COLS - (F.c + F.w) // columns off the frame, to its right
      // Wholly off air when the inbox fits there (four columns, verify-desk-w3e-r2); else across one frame column only.
      expect(Math.max(0, F.c + F.w - inbox.c), `layout ${slot + 1}`).toBe(off >= 4 ? 0 : 1)
      expect(inbox.r + inbox.h, `layout ${slot + 1}`).toBeLessThanOrEqual(chat.r + chat.h - 1)
      expect(overlapsAny(s, 'inbox'), `layout ${slot + 1}`).not.toContain('facecam')
      expect(inbox.w * inbox.h).toBeGreaterThanOrEqual(25)
    }
  })

  it('open the inbox where the player left it when that is off air and clear of the Say box', () => {
    const s = newGame()
    act(s, { type: 'desk/minimize', window: windowOf(s.desk, 'chat')!.id })
    act(s, { type: 'desk/resize', window: windowOf(s.desk, 'inbox')!.id, rect: { c: 7, r: 2, w: 5, h: 6 } })
    act(s, { type: 'desk/minimize', window: windowOf(s.desk, 'inbox')!.id }, { type: 'desk/focus', pane: 'inbox' })
    expect(rectOf(s, 'inbox')).toEqual({ c: 7, r: 2, w: 5, h: 6 })
  })

  it('move focus off a window when it minimizes, and focus restores a minimized pane', () => {
    const s = newGame()
    act(s, { type: 'desk/minimize', window: windowOf(s.desk, 'term:1')!.id })
    expect(s.desk.focus).not.toBe('term:1')
    act(s, { type: 'desk/focus', pane: 'inbox' })
    expect(windowOf(s.desk, 'inbox')!.minimized).toBe(false)
    expect(s.desk.focus).toBe('inbox')
  })

  it('cycle focus in reading order, past the facecam', () => {
    const s = newGame()
    const seen: PaneId[] = []
    for (let i = 0; i < 3; i++) {
      act(s, { type: 'desk/cycle', dir: 1 })
      seen.push(s.desk.focus)
    }
    expect(seen).toEqual(['chat', 'gacha', 'term:1'])
  })

  it('keep the last thing up', () => {
    const s = newGame()
    for (const w of [...s.desk.windows]) act(s, { type: 'desk/minimize', window: w.id })
    expect(s.desk.windows.filter((w) => !w.minimized)).toHaveLength(1)
    expect(deskProblems(s.desk)).toEqual([])
  })
})

describe('presets', () => {
  it('ship four layouts, and Split puts code and Gacha on air', () => {
    const s = newGame()
    act(s, { type: 'desk/preset', slot: 1 })
    expect(shares(s).terminal).toBe(0.5) // (user, 2026-12-14) "you could do half Vibe Code, half Gacha"
    expect(shares(s).gacha).toBe(0.5)
    expect(s.desk.lastPreset).toBe(1)
  })

  it('skip panes the run does not have yet and keep the ones they do not name', () => {
    const s = newGame()
    act(s, { type: 'desk/preset', slot: 2 }) // Show and build names the game window and four terminals
    expect(windowOf(s.desk, 'roblox')).toBeUndefined()
    expect(windowOf(s.desk, 'term:1')!.rect).toEqual({ c: 3, r: 5, w: 4, h: 3 })
    expect(deskProblems(s.desk)).toEqual([])
  })

  it('save the current layout into a slot and bring it back', () => {
    const s = newGame()
    act(s, { type: 'desk/show', pane: 'gacha' }, { type: 'desk/preset', slot: 3, save: true })
    act(s, { type: 'desk/preset', slot: 0 })
    expect(shares(s).empty).toBe(1)
    act(s, { type: 'desk/preset', slot: 3 })
    expect(shares(s).gacha).toBe(1)
  })
})

describe('the invariants', () => {
  it('hold after every one of 3000 random actions', () => {
    const s = newGame()
    addPane(s, 'roblox')
    addPane(s, 'term:2')
    const dice = { rng: 99 }
    const panes = (): PaneId[] => s.desk.windows.flatMap((w) => w.tabs)
    const rect = (): Rect => ({ c: randInt(dice, -1, 12), r: randInt(dice, -1, 8), w: randInt(dice, 1, 8), h: randInt(dice, 1, 8) })
    const zones: (Zone | 'off')[] = ['fill', 'left', 'right', 'top', 'bottom', 'tl', 'tr', 'bl', 'br', 'off']
    const makers: (() => DeskAction)[] = [
      () => ({ type: 'desk/focus', pane: pick(dice, panes()) }),
      () => ({ type: 'desk/cycle', dir: pick(dice, [1, -1] as const) }),
      () => ({ type: 'desk/show', pane: pick(dice, panes()) }),
      () => ({ type: 'desk/air', pane: pick(dice, panes()), zone: pick(dice, zones) }),
      () => ({ type: 'desk/place', window: pick(dice, s.desk.windows).id, rect: rect() }),
      () => ({ type: 'desk/resize', window: pick(dice, s.desk.windows).id, rect: rect() }),
      () => ({ type: 'desk/tab', pane: pick(dice, panes()), into: pick(dice, s.desk.windows).id }),
      () => ({ type: 'desk/untab', pane: pick(dice, panes()), rect: rect() }),
      () => ({ type: 'desk/minimize', window: pick(dice, s.desk.windows).id }),
      () => ({ type: 'desk/restore', pane: pick(dice, panes()) }),
      () => ({ type: 'desk/frame', rect: rect() }),
      () => ({ type: 'desk/preset', slot: pick(dice, [0, 1, 2, 3] as const), ...(randInt(dice, 0, 4) === 0 ? { save: true as const } : {}) }),
    ]
    for (let i = 0; i < 3000; i++) {
      const a = pick(dice, makers)()
      act(s, a)
      const problems = deskProblems(s.desk)
      if (problems.length) throw new Error(`after ${JSON.stringify(a)} (step ${i}): ${problems.join('; ')}`)
      expect(panes().sort()).toEqual(['chat', 'deadwatch', 'facecam', 'gacha', 'inbox', 'roblox', 'term:1', 'term:2'])
      const air = onAir(s.desk)
      expect(Object.values(air.share).reduce((x, y) => x + y, 0)).toBeCloseTo(1)
    }
  })
})

it('places cells on the 1440x900 Stage', () => {
  expect(rectPx({ c: 0, r: 0, w: 6, h: 8 })).toEqual({ x: 16, y: 60, width: 700, height: 824 })
  expect(rectPx({ c: 4, r: 0, w: 2, h: 2 })).toEqual({ x: 488, y: 60, width: 228, height: 200 })
})

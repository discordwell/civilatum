// Screen juice for sim events: a flash from the side that just went wrong (or right), a shake for the bad ones,
// and the era fanfare. The mapping is pure; useJuice turns it into short-lived view state.
import { useEffect, useRef, useState } from 'react'
import type { GameEvent, GameState } from '../../sim/types'
import { onEvents } from '../store'
import { workEventReaches } from './model'
import { inApartment } from '../../sim/world'

export interface Fx {
  /** Where the light comes from: the work laptop (left), the home laptop (right) or the room. */
  from: 'work' | 'home' | 'center'
  tone: 'bad' | 'alarm' | 'good' | 'hype'
  /** 0 none, 1 a nudge, 2 a jolt, 3 the whole desk. */
  shake: 0 | 1 | 2 | 3
}

/** The flash and shake an event deserves, or null for events that only make a sound. */
export function fxFor(ev: GameEvent): Fx | null {
  switch (ev.type) {
    case 'emailMissed':
    case 'pingMissed':
    case 'calloutMissed':
    case 'meetingSkipped':
      return { from: 'work', tone: 'bad', shake: 1 }
    case 'emailHandled':
      return ev.result === 'wrong' ? { from: 'work', tone: 'bad', shake: 1 } : null
    case 'letterAnswered':
      return ev.ok ? null : { from: 'work', tone: 'bad', shake: 2 }
    case 'pingHandled':
      return ev.grade === 'wrong' ? { from: 'work', tone: 'bad', shake: 2 } : null
    case 'phishClicked':
      return { from: 'work', tone: 'alarm', shake: 2 }
    case 'nodeCompromised':
      return { from: 'work', tone: 'alarm', shake: 2 }
    case 'breachPublic':
      return { from: 'work', tone: 'alarm', shake: 3 }
    case 'breachStage':
      return ev.stage > 0 ? { from: 'work', tone: 'alarm', shake: 2 } : null
    case 'agentOffRails':
      return { from: 'home', tone: 'bad', shake: ev.severity >= 3 ? 3 : ev.severity >= 2 ? 2 : 1 }
    case 'usageLimit':
      return { from: 'home', tone: 'bad', shake: 0 }
    case 'decisionMade':
      return ev.correct ? { from: 'home', tone: 'good', shake: 0 } : { from: 'home', tone: 'bad', shake: 1 }
    case 'upgradeDone':
      return { from: 'home', tone: 'hype', shake: 0 }
    case 'heatStage':
      return ev.stage > 0 ? { from: 'center', tone: 'bad', shake: 1 } : null
    case 'neighborRecruited':
    case 'accountAdded':
      return { from: 'center', tone: 'good', shake: 0 }
    case 'accountLost':
      return { from: 'center', tone: 'bad', shake: 1 }
    default:
      return null
  }
}

/**
 * The flash and shake you actually get: none from a locked work laptop (user, 2026-11-27; workEventReaches), and
 * out of your apartment none from either laptop, which you cannot see there (world.md), unless cross-laptop alerts
 * bring them like a phone.
 */
export function fxSeen(ev: GameEvent, s: GameState): Fx | null {
  const fx = fxFor(ev)
  if (!fx || (fx.from === 'work' && !workEventReaches(s, ev))) return null
  if (fx.from !== 'center' && !inApartment(s.player.view) && !s.mods.crossAlerts) return null
  return fx
}

export interface Flash extends Fx {
  id: number
}

/** Live juice: the current flash (re-keyed per event), the current shake, and a tier waiting for its fanfare. */
export function useJuice(): { flash: Flash | null; shake: { id: number; level: number } | null; fanfare: number | null; dismissFanfare: () => void } {
  const [flash, setFlash] = useState<Flash | null>(null)
  const [shake, setShake] = useState<{ id: number; level: number } | null>(null)
  const [fanfare, setFanfare] = useState<number | null>(null)
  const ids = useRef(0)
  useEffect(
    () =>
      onEvents((ev, s) => {
        if (ev.type === 'tierUp') setFanfare(ev.tier)
        const fx = fxSeen(ev, s)
        if (!fx) return
        const id = ++ids.current
        setFlash({ ...fx, id })
        if (fx.shake > 0) setShake({ id, level: fx.shake })
      }),
    [],
  )
  return { flash, shake, fanfare, dismissFanfare: () => setFanfare(null) }
}

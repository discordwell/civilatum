// Everything is tested: the window is one thing, Publish, and the mouse stands on it.
import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { TIERS } from '../../../builds'
import { PUBLISH_TEXT } from '../../../content/screens'
import { dropShow, prepareShow } from '../../../launch'
import { carried, publishable } from '../../../sim/systems/build'
import type { PaneId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import type { Look } from '../../../world/types'
import { faceOver, slots } from '../../desk/stream'
import { getState } from '../../store'
import { pressPublish } from './publishing'

/** The least room beside your face that a button this important takes. */
const LEAST_BESIDE = 280
/** Out of the shoulders' way, and off the stream's edge. */
const AIR = 24

/** At the foot of the picture, as wide as your face lets it be: the mouse rides on top of it. `big` is its size, in CSS --big. */
function placeFor(s: GameState, pane: PaneId): { x: number; w: number; bottom: number; big: number; high: number } | null {
  const slot = slots(s).find((x) => x.pane === pane)
  if (!slot) return null
  const face = faceOver(s, slot)
  const beside = face ? slot.w - face.w : slot.w
  const over = beside < LEAST_BESIDE
  const wide = over ? slot.w : beside
  const big = Math.round(Math.min((wide - 2 * AIR) * 0.142, slot.h * 0.158, 128))
  return {
    x: !over && face && face.x <= 8 ? face.w : 0,
    w: wide,
    bottom: AIR / 2 + Math.round(big * 0.22) + (over ? face!.h : 0), // its base stands out of its box by this much
    big,
    high: slot.h,
  }
}
/** Where the mouse of the game behind it stands: on top of it, a third of the way in, where the question comes out of his mouth. */
export function onPublish(s: GameState, pane: PaneId): Look['spot'] {
  const p = placeFor(s, pane)
  return p && { x: p.x + p.w / 3, foot: p.high - p.bottom - 2.27 * p.big, top: 0 }
}

/** The show that follows has the island in it, and another world: they are begun with as soon as everything is tested, while the last stamps fall (src/streamer/launch/ready.ts). */
export function useShowReady(s: GameState): void {
  const soon = publishable(s)
  useEffect(() => {
    if (!soon) return
    prepareShow(carried(s, TIERS.at(-1)!.tier).level).catch(console.error)
    return () => void (getState().build.launch || dropShow())
  }, [soon])
}

export function Publish({ s, pane, asked }: { s: GameState; pane: PaneId; asked: boolean }) {
  const p = placeFor(s, pane)
  return (
    <div className="rb-ready" data-asked={asked || undefined}>
      <div style={p ? ({ left: p.x, width: p.w, bottom: p.bottom, '--big': `${p.big}px` } as CSSProperties) : undefined}>
        {asked && (
          <p role="alert">
            <b>{PUBLISH_TEXT.ask}</b>
            {PUBLISH_TEXT.detail.replace('{day}', String(s.clock.day))}
          </p>
        )}
        <button className="rb-publish" onClick={pressPublish}>
          <span>
            {PUBLISH_TEXT.press}
            <kbd>P</kbd>
          </span>
        </button>
      </div>
    </div>
  )
}

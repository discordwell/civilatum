// Everything is tested: the window is one thing, Publish, and the mouse stands on it.
import { useEffect } from 'react'
import type { CSSProperties } from 'react'
import { TIERS } from '../../../builds'
import { PUBLISH_TEXT } from '../../../content/screens'
import { prepareIsland } from '../../../launch'
import { carried } from '../../../sim/systems/build'
import type { PaneId } from '../../../sim/systems/desk/types'
import type { GameState } from '../../../sim/types'
import { faceOver, slots } from '../../desk/stream'
import { pressPublish } from './publishing'

/** The least room beside your face that a button this important takes. */
const LEAST_BESIDE = 280
/** Out of the shoulders' way, and off the stream's edge. */
const AIR = 24

/** At the foot of the picture, as wide as your face lets it be: the mouse rides on top of it. Its size is --big. */
function placeFor(s: GameState, pane: PaneId): CSSProperties {
  const slot = slots(s).find((x) => x.pane === pane)
  if (!slot) return {}
  const face = faceOver(s, slot)
  const beside = face ? slot.w - face.w : slot.w
  const over = beside < LEAST_BESIDE
  const wide = over ? slot.w : beside
  const big = Math.round(Math.min((wide - 2 * AIR) * 0.142, slot.h * 0.158, 128))
  return {
    left: !over && face && face.x <= 8 ? face.w : 0,
    width: wide,
    bottom: AIR / 2 + Math.round(big * 0.22) + (over ? face!.h : 0), // its base stands out of its box by this much
    '--big': `${big}px`,
  } as CSSProperties
}

export function Publish({ s, pane, asked }: { s: GameState; pane: PaneId; asked: boolean }) {
  // The show that follows is on the island (src/streamer/launch/useIsland.ts).
  useEffect(() => void prepareIsland(carried(s, TIERS.at(-1)!.tier).level).catch(console.error), [])
  return (
    <div className="rb-ready" data-asked={asked || undefined}>
      <div style={placeFor(s, pane)}>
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

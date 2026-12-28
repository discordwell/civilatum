// The gear check over the waiting stream, beside your face, which it is about: the microphone, the camera, your voice and
// your look. The top bar's icons open it, Alt+G from any window, and the pause card.
import { useEffect, useRef } from 'react'
import type { GameState } from '../../sim/types'
import { useGrid } from '../desk/grid'
import type { Grid } from '../desk/grid'
import { faceBox, faceCut, slots } from '../desk/stream'
import { act } from '../store'
import type { SenseKind } from './fakes'
import { closeGear } from './gearOpen'
import { GearPanel } from './GearPanel'

/** Its width (gear.css), and the air beside it. */
const GEAR = { w: 340, gap: 10 }

function leftOf(s: GameState, g: Grid): number {
  const slot = slots(s, g).find((x) => x.pane === 'facecam')
  const face = faceCut(s) ? faceBox(s, g) : slot ? { x: slot.x + slot.w / 2 - g.sh * 0.42, w: g.sh * 0.84 } : { x: g.sw, w: 0 }
  const left = face.x - GEAR.gap - GEAR.w
  const right = face.x + face.w + GEAR.gap
  return g.x + Math.round(left >= 0 ? left : right + GEAR.w <= g.sw ? right : 0)
}

const close = (): void => closeGear().forEach(act)

export function GearCheck({ s, on }: { s: GameState; on: SenseKind }) {
  const g = useGrid()
  const box = useRef<HTMLDivElement>(null)
  // The keys start on the switch it opened on.
  useEffect(() => box.current?.querySelector<HTMLElement>('.sm-gear-row.focus [data-switch]')?.focus(), [on])
  useEffect(() => {
    const esc = (e: KeyboardEvent): void => {
      if (e.key !== 'Escape') return
      e.preventDefault()
      e.stopPropagation()
      if (!e.repeat) close()
    }
    window.addEventListener('keydown', esc, true)
    return () => window.removeEventListener('keydown', esc, true)
  }, [])
  return (
    <div className="sm-screen sm-gear-over" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={box} className="sm-gear-pop" style={{ left: leftOf(s, g) }} role="dialog" aria-label="Gear check">
        <div className="sm-gear-pop-head">
          <h2>Gear check</h2>
          <small>The stream waits</small>
          <kbd className="sm-key">Esc</kbd>
        </div>
        <GearPanel focus={on} />
      </div>
    </div>
  )
}

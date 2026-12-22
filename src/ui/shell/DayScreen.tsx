// The day: the HUD on top, the view you are looking at below, and everything that lands on top of it (toasts,
// a neighbour at the door, a text from your boss, flashes, the era fanfare, the pause screen).
import { useEffect, useRef } from 'react'
import { DemandPopup } from '../hallway/DemandPopup'
import { ToastStack } from '../kit'
import { CallScene } from '../call/CallScene'
import { useGame } from '../store'
import { Hud } from './Hud'
import { useJuice } from './juice'
import { shellToastSides } from './model'
import { Fanfare, FlashLayer, PauseScreen } from './Overlays'
import { Viewport } from './Viewport'
import './DayScreen.css'

const SHAKE_PX = [0, 4, 9, 15]

export function DayScreen() {
  const s = useGame()
  const juice = useJuice()
  const view = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = view.current
    const level = juice.shake?.level ?? 0
    if (!el?.animate || level === 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const px = SHAKE_PX[level]!
    const deg = level >= 3 ? 0.6 : 0
    el.animate(
      [
        { transform: 'none' },
        { transform: `translate(${-px}px, ${px * 0.4}px) rotate(${-deg}deg)` },
        { transform: `translate(${px}px, ${-px * 0.3}px) rotate(${deg}deg)` },
        { transform: `translate(${-px * 0.6}px, ${px * 0.2}px)` },
        { transform: `translate(${px * 0.3}px, 0)` },
        { transform: 'none' },
      ],
      { duration: 260 + level * 90, easing: 'linear' },
    )
  }, [juice.shake?.id])

  return (
    // Paused, neither laptop can be read: the clock is stopped, so reading must stop too (see DayScreen.css).
    <div className={s.clock.paused ? 'day is-paused' : 'day'}>
      <div className="day-hud">
        <Hud />
      </div>
      <div className="day-view" ref={view}>
        <Viewport />
      </div>
      <FlashLayer flash={juice.flash} />
      {shellToastSides(s).map((side) => (
        <ToastStack key={side} toasts={s.toasts} side={side} max={side === 'room' ? 3 : 2} className={`day-toasts day-toasts-${side} day-toasts-in-${s.player.view}`} />
      ))}
      <div className="day-demand">
        <DemandPopup />
      </div>
      {juice.fanfare !== null && <Fanfare tier={juice.fanfare} onDone={juice.dismissFanfare} />}
      {s.job.call && (
        <div className="day-call">
          <CallScene />
        </div>
      )}
      {s.clock.paused && <PauseScreen />}
    </div>
  )
}

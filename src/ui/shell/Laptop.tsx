// A laptop seen up close: the bezel around its screen, and off to one side the other laptop's light in your
// peripheral vision. The light's strength is that laptop's urgency; with mods.crossAlerts it also carries
// labelled alerts. Clicking the tab in the margin turns the chair.
import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { sfx } from '../audio'
import { cx, Kbd } from '../kit'
import { hasLooked, markLooked } from '../screens/save'
import { useGame } from '../store'
import { lookAt } from './keys'
import { alertText, OTHER, sideAlerts, sideGlow } from './model'
import type { GlowTone, Side } from './model'
import './Laptop.css'

// The colour of each laptop's light, as "r g b" for rgb(var(--peri) / alpha).
const LIGHT: Record<Side, Record<GlowTone, string>> = {
  // The government laptop: cold fluorescent when quiet, amber when something waits, red when it rings, and the
  // grey of a lock screen when it is locked.
  work: { calm: '214 230 255', wants: '255 181 71', bad: '255 181 71', alarm: '255 59 78', locked: '74 80 96' },
  // The home laptop: always a little violet; lilac when an agent waits, coral when one goes off the rails.
  home: { calm: '156 123 255', wants: '180 155 255', bad: '255 93 143', alarm: '255 93 143', locked: '74 80 96' },
}

const WORDS: Record<GlowTone, string> = { calm: 'quiet', wants: 'it wants you', bad: 'it wants you', alarm: 'ringing', locked: 'locked' }

export function Laptop({ side, children }: { side: Side; children: ReactNode }) {
  const s = useGame()
  const other = OTHER[side]
  const glow = sideGlow(s, other)
  // (user, 2026-11-27) A locked work laptop throws no light and no pulse; its tab says so, and nothing else unless
  // cross-laptop alerts are researched.
  const locked = glow.tone === 'locked'
  const alerts = s.mods.crossAlerts ? sideAlerts(s, other) : []
  const where = other === 'home' ? 'right' : 'left'
  const name = other === 'home' ? 'Home laptop' : 'Work laptop'
  const pulse = glow.tone === 'alarm' ? 'var(--t-alarm)' : glow.tone === 'calm' || locked ? '0s' : `${(1.6 - glow.level * 0.8).toFixed(2)}s`
  const summary = [locked ? 'locked' : '', ...alerts.map(alertText)].filter(Boolean).join(', ') || WORDS[glow.tone]
  // (user, 2026-11-28) Play teaches: the arrow to a laptop this browser has never looked at pulses until you get there.
  useEffect(() => markLooked(side), [side])

  return (
    <div
      className={cx('lap', `lap-${side}`, `lap-other-${where}`, `lap-glow-${glow.tone}`)}
      style={{
        ['--peri' as string]: LIGHT[other][glow.tone],
        ['--peri-a' as string]: locked ? '0' : (0.16 + glow.level * 0.84).toFixed(3),
        ['--peri-pulse' as string]: pulse,
      }}
    >
      <div className="lap-bezel">
        <div className="lap-screen">{children}</div>
      </div>
      <div className={cx('lap-peri', `lap-peri-${where}`)} aria-hidden="true" />
      <button
        type="button"
        className={cx('lap-tab', `lap-tab-${where}`, !hasLooked(other) && 'lap-tab-cue')}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          sfx('click', other)
          lookAt(other)
        }}
        aria-label={`Look at the ${name.toLowerCase()}: ${summary}`}
      >
        <Kbd k={other === 'home' ? 'ArrowRight' : 'ArrowLeft'} size="md" />
        <span className="lap-tab-name">{name}</span>
        {locked && (
          <span className="lap-locked">
            <svg viewBox="0 0 16 18" width="16" height="18" aria-hidden="true">
              <path d="M4.5 8V5.5a3.5 3.5 0 0 1 7 0V8" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <rect x="2" y="8" width="12" height="9" rx="1.6" fill="currentColor" />
            </svg>
            <span className="lap-locked-text">locked</span>
          </span>
        )}
        {alerts.length > 0 ? (
          <span className="lap-alerts">
            {alerts.map((a) => (
              <span key={a.id} className={cx('lap-alert', `lap-alert-${a.tone}`)}>
                <b className="lap-pip">{a.count ?? '!'}</b>
                <span className="lap-alert-text">{a.label}</span>
              </span>
            ))}
          </span>
        ) : (
          glow.tone !== 'calm' && !locked && <i className="lap-lamp" aria-hidden="true" />
        )}
      </button>
    </div>
  )
}

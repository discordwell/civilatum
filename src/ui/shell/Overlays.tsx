// What sits over the views: the pause screen, the era fanfare and event flashes. (Your hands busy show on you, in
// the world: world/WorldView BusyRing.)
import { useEffect, useRef } from 'react'
import type { CSSProperties } from 'react'
import { TIERS } from '../../content/tiers'
import { BASE_MODS } from '../../sim/systems/upgrades'
import { fmtClock } from '../../sim/util'
import { useMuted } from '../audio'
import { Button, cx, Kbd } from '../kit'
import { inputMode, useGame } from '../store'
import type { InputMode } from '../typing/model'
import { inputCopy } from '../screens/copy'
import { setPaused } from './keys'
import type { Flash } from './juice'
import { tierBonusMinutes } from './model'
import { toggleMute } from './mute'
import './Overlays.css'

// The keys the game really uses; docs/DESIGN.md "Controls" lists the same. Short rows: (user, 2026-11-28) "Too many
// words." (user, 2026-11-30) "type the words instead of keyboard mashing": the typing rows say the run's input mode.
type Control = { keys: string[]; what: string }
function controls(mode: InputMode): Control[] {
  const words = mode === 'type'
  return [
    // (user, 2026-11-28) "You're like an actual avatar and you walk around your apartment."
    { keys: ['ArrowLeft', 'ArrowRight'], what: 'Walk (hold)' },
    { keys: ['ArrowUp'], what: 'Use' },
    { keys: ['ArrowDown'], what: 'Downstairs. Stand up' },
    // (user, 2026-11-30) "I should be able to organize my work": at the work laptop the arrows move through the list.
    { keys: ['ArrowUp', 'ArrowDown'], what: 'At work: next email or chat. Shift checks, back unchecks' },
    // (user, 2026-11-27) The lock, in one line. (user, 2026-11-28) "it could be until you get a code."
    { keys: ['0', '9'], what: `Unlock work (code on phone; locks after ${BASE_MODS.awayGraceSec} s away)` },
    ...(words
      ? [
          { keys: ['A', 'Space'], what: 'Type the words. Case and punctuation are free' },
          { keys: ['Space'], what: 'Finish an underlined word' },
        ]
      : [{ keys: ['A', 'Space'], what: 'Type (mash)' }]),
    { keys: ['Enter'], what: 'Send. Respond. Join a call' },
    { keys: ['Space'], what: 'Unmute' },
    // (user, 2026-11-30) "Respond or archive." "a second tab, 'Slacker' ... that you have to switch to."
    { keys: ['Tab'], what: 'Next terminal. Mail or Slacker' },
    { keys: ['[', ']'], what: 'Home tabs' },
    { keys: ['Backspace'], what: words ? 'Clear a typo. Back to terminals. Archive' : 'Back to terminals. Archive' },
    // Backspace keeps a reply you have started (ui/work/model keepsReply); Shift archives it anyway.
    { keys: ['Shift', 'Backspace'], what: 'Archive a reply you started' },
    { keys: ['1', '2', '3'], what: 'Pick. Slacker replies' },
    { keys: ['0'], what: 'The agent decides' },
    // Typing the words a letter is the text's, so 1 and 2 answer (home/agents/homeKeys ANSWER_KEYS).
    { keys: words ? ['1', '2'] : ['Y', 'N'], what: words ? 'Allow, deny a command' : 'Allow, deny' },
    // (user, 2026-12-06) The phone is Hungr, and Hungr orders only while you are hangry.
    { keys: ['F', 'P', 'Z'], what: 'Fridge, phone (Hungr), sleep' },
    { keys: ['T'], what: 'Talk (bodega)' },
    { keys: ['L'], what: 'Walk off' },
    { keys: ['Escape'], what: 'Close, pause' },
  ]
}

/** Esc. The clock stops, the controls are listed, and nothing else can be clicked. */
export function PauseScreen() {
  const muted = useMuted()
  const mode = inputMode()
  return (
    <div className="ov-pause" role="dialog" aria-modal="true" aria-label="Paused">
      <div className="ov-pause-card">
        <header className="ov-pause-head">
          <h2>Paused</h2>
          <p>The hackers are polite enough to wait. Nobody else is.</p>
        </header>
        <dl className="ov-controls">
          {controls(mode).map((c) => (
            <div key={c.what} className="ov-control">
              <dt>
                {c.keys.map((k) => (
                  <Kbd key={k} k={k} size="lg" />
                ))}
              </dt>
              <dd>{c.what}</dd>
            </div>
          ))}
        </dl>
        <p className="ov-pause-mouse">
          {mode === 'type'
            ? `Typing the words: the day runs ${inputCopy('type').slower} times slower. A wrong key is marked in red.`
            : 'No keyboard? Every action is a click, and the hold-to-type buttons type for you.'}
        </p>
        <footer className="ov-pause-acts">
          <Button size="lg" variant="primary" keyHint="Escape" onClick={() => setPaused(false)}>
            Back to work
          </Button>
          <Button onClick={toggleMute}>
            {muted ? 'Sound is off' : 'Sound is on'}
          </Button>
        </footer>
      </div>
    </div>
  )
}

// Hex confetti, scattered the same way every time.
const CONFETTI = Array.from({ length: 56 }, (_, i) => {
  const r = (n: number) => ((Math.sin(i * 12.9898 + n * 78.233) * 43758.5453) % 1 + 1) % 1
  return {
    left: `${(r(1) * 100).toFixed(1)}%`,
    delay: `${(r(2) * 0.6).toFixed(2)}s`,
    dur: `${(1.8 + r(3) * 1.6).toFixed(2)}s`,
    size: `${Math.round(10 + r(4) * 16)}px`,
    drift: `${Math.round((r(5) - 0.5) * 240)}px`,
    spin: `${Math.round((r(6) - 0.5) * 900)}deg`,
    color: ['#b49bff', '#ffb547', '#7cf5c8', '#ff5d8f', '#6ccbff', '#ffd166', '#86c86e'][i % 7]!,
  }
})

const FANFARE_SEC = 4

/** A new era of Civilatum. Celebrates over the game without pausing it; a click or four seconds dismisses it. */
export function Fanfare({ tier, onDone }: { tier: number; onDone: () => void }) {
  const s = useGame()
  const def = TIERS[tier]
  const done = useRef(onDone)
  done.current = onDone
  // The timer runs on wall time, not sim time: the fanfare never pauses the game, and pausing does not keep it up.
  useEffect(() => {
    const t = window.setTimeout(() => done.current(), FANFARE_SEC * 1000)
    return () => window.clearTimeout(t)
  }, [tier])
  if (!def) return null
  const bonus = tierBonusMinutes(tier)
  return (
    <div className="ov-fanfare" role="alert" onClick={onDone} style={{ ['--fanfare' as string]: `${FANFARE_SEC}s` } as CSSProperties}>
      <div className="ov-rays" aria-hidden="true" />
      <div className="ov-confetti" aria-hidden="true">
        {CONFETTI.map((c, i) => (
          <i
            key={i}
            style={{ left: c.left, width: c.size, height: c.size, background: c.color, animationDelay: c.delay, animationDuration: c.dur, ['--drift' as string]: c.drift, ['--spin' as string]: c.spin } as CSSProperties}
          />
        ))}
      </div>
      <div className="ov-fanfare-card">
        <p className="ov-fanfare-kicker">Civilatum reached tier {tier}</p>
        <h2 className="ov-era" style={{ ['--chars' as string]: def.era.length } as CSSProperties}>
          {def.era}
        </h2>
        <p className="ov-tier-name">{def.name}</p>
        <p className="ov-fanfare-line">{def.fanfare}</p>
        {bonus > 0 && (
          <p className="ov-bonus">
            <b>+{bonus} minutes tonight</b>
            <span>Bedtime is now {fmtClock(s.clock.bedtime)}</span>
          </p>
        )}
        <p className="ov-fanfare-hint">Click anywhere to keep going</p>
      </div>
      <i className="ov-fanfare-fuse" aria-hidden="true" />
    </div>
  )
}

/** A wash of light from the side an event came from. Re-keyed per event so each one replays. */
export function FlashLayer({ flash }: { flash: Flash | null }) {
  if (!flash) return null
  return <i key={flash.id} className={cx('ov-flash', `ov-from-${flash.from}`, `ov-${flash.tone}`)} aria-hidden="true" />
}

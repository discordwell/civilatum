// (user, 2026-11-27) "[the feed] has the advantage that you don't have to get up and get back in." (user,
// 2026-11-28) "I do like the thing where it locks and you have to sit down and unlock it or at least it could be
// until you get a code." The locked work laptop's lock screen. Sitting at it (sim: work.signin, work/presence.ts),
// a code is texted to your phone, which buzzes and shows it large beside the lock screen; you type its four digits
// into the four boxes and you are in on the last. A wrong digit shakes the boxes empty and flashes them red, for a
// moment only. It stands in for the whole desktop, so nothing behind it can be read until you are in. "Too many
// words": a padlock, four boxes, the phone.
import type { CSSProperties } from 'react'
import type { GameState, SignIn } from '../../sim/types'
import { WORK } from '../../sim/systems/work'
import { fmtClock } from '../../sim/util'
import { sfx } from '../audio'
import { cx, Kbd } from '../kit'
import { useViewKeys } from '../shell/keys'
import { act, onEvents } from '../store'
import { LOCK_SCREEN } from './copy'
import './LockScreen.css'

/** How long the boxes shake and flash red after a wrong digit. The next digit you type ends it at once. */
export const WRONG_MS = 700
let wrongAt = -Infinity
let wrongs = 0 // keys the boxes, so each wrong digit shakes them again
onEvents((ev) => {
  if (ev.type !== 'signIn' || ev.step !== 'wrong') return
  wrongAt = performance.now()
  wrongs += 1
})

const typeDigit = (digit: number): void => {
  sfx('key', 'work')
  act({ type: 'work/codeDigit', digit })
}

/** The lock screen. `signin` is null for a locked laptop you are not sitting at (seen as you walk away). */
export function LockScreen({ s, signin }: { s: GameState; signin: SignIn | null }) {
  useViewKeys('work', (e) => {
    if (!/^[0-9]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return false
    if (!e.repeat) typeDigit(Number(e.key))
    return true
  })

  const code = signin && signin.codeIn <= 0 ? signin.code : null
  const typed = signin?.typed ?? 0
  const digits = WORK.presence.codeDigits
  // Redrawn every sim frame (useGame), so the flash ends on time.
  const wrong = signin !== null && typed === 0 && performance.now() - wrongAt < WRONG_MS
  return (
    <div className="ws ws-locked" data-view="work" aria-label={LOCK_SCREEN.label}>
      <div className="ws-classif">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
      <div className="wl">
        <div className="wl-clock" aria-hidden="true">
          {fmtClock(s.clock.minute).replace(/ [AP]M$/, '')}
        </div>
        <div className="wl-entry">
          <span className="wl-lock" aria-hidden="true">
            <svg viewBox="0 0 16 18" width="56" height="63">
              <path d="M4.5 8V5.5a3.5 3.5 0 0 1 7 0V8" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <rect x="2" y="8" width="12" height="9" rx="1.6" fill="currentColor" />
              <circle cx="8" cy="12.2" r="1.4" fill="#0d1b36" />
            </svg>
          </span>
          <div
            key={wrongs}
            className={cx('wl-boxes', wrong && 'wl-wrong')}
            style={{ '--wrong': `${WRONG_MS}ms` } as CSSProperties}
            role="group"
            aria-label={`Code: ${typed} of ${digits} digits typed`}
          >
            {Array.from({ length: digits }, (_, i) => (
              <span key={i} className={cx('wl-box', i < typed && 'wl-box-on', signin && i === typed && 'wl-box-next')}>
                {i < typed && signin ? signin.code[i] : ''}
              </span>
            ))}
          </div>
          <span className={cx('wl-keys', code && 'wl-keys-live')} aria-hidden="true">
            <Kbd k="0" size="sm" />
            <i>–</i>
            <Kbd k="9" size="sm" />
          </span>
        </div>
        <Phone code={code} sending={signin !== null && code === null} />
      </div>
      <div className="ws-classif">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
    </div>
  )
}

/** Your phone, held up beside the laptop: dark until the text lands, then the code, as big as it gets. */
function Phone({ code, sending }: { code: string | null; sending: boolean }) {
  return (
    <div className={cx('wl-phone', code && 'wl-phone-buzz')} aria-live="polite">
      <div className="wl-phone-screen">
        <i className="wl-phone-notch" aria-hidden="true" />
        {code ? (
          <div className="wl-text">
            <small>{LOCK_SCREEN.sender}</small>
            {/* Each digit is also a button, for a player with only a mouse. */}
            <b className="wl-code" aria-label={`Your code is ${code.split('').join(' ')}`}>
              {code.split('').map((d, i) => (
                <button key={i} type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => typeDigit(Number(d))}>
                  {d}
                </button>
              ))}
            </b>
          </div>
        ) : (
          sending && (
            <span className="wl-dots" aria-label={LOCK_SCREEN.waiting}>
              <i />
              <i />
              <i />
            </span>
          )
        )}
      </div>
    </div>
  )
}

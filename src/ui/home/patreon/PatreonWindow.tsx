// Claude's rewrite of your Patreon, in a browser window over the home laptop: its two drafts, or the truth, and what you say to
// it (content/patreon.ts). The day stands still while it is up; leave the laptop and it waits for you.
import { useEffect, useState } from 'react'
import { DRAFTS, PATREON_NAMES, PATREON_TALK, PATRONS, TRUTH } from '../../../content/patreon'
import type { PatreonReply, PatreonStep } from '../../../content/patreon'
import { patreonTonight } from '../../../sim/systems/project'
import type { GameState } from '../../../sim/types'
import { fmtMoney } from '../../../sim/util'
import { sfx } from '../../audio'
import { CALL_GATE } from '../../call/useCall'
import { YouVideo } from '../../call/drawn/You'
import { Choice, NumberPop, cx } from '../../kit'
import { CivPreview } from '../../preview/CivPreview'
import { useScreenKeys } from '../../screens/hooks'
import { digitOf } from '../../shell/keys'
import { act, useHoldDay } from '../../store'
import { Claire } from './Claire'
import { Studio } from './Studio'
import './patreon.css'

/** How long its apology stands alone before the good news. */
const SORRY_MS = 2600
const PICTURES = { claire: Claire, studio: Studio }

export function PatreonWindow({ s, asks }: { s: GameState; asks: 'drafts' | 'truth' }) {
  useHoldDay()
  const [step, setStep] = useState<PatreonStep>('live')
  const [news, setNews] = useState(false) // it has told you the good news
  const at = asks === 'drafts' ? 'drafts' : step
  const { says, replies } = PATREON_TALK[at]
  const waits = at === 'sorry' && !news

  useEffect(() => {
    if (!waits) return
    const timer = window.setTimeout(() => setNews(true), SORRY_MS)
    return () => window.clearTimeout(timer)
  }, [waits])

  const say = ({ page, to }: PatreonReply) => {
    sfx('click', 'home')
    if (page) act({ type: 'project/patreon', page })
    else if (to) setStep(to)
  }
  const ready = useScreenKeys((e) => {
    const reply = waits ? undefined : replies[digitOf(e) - 1]
    if (reply) say(reply)
    return !!reply
  }, CALL_GATE)

  return (
    <div className="ptn" role="dialog" aria-label="Your Patreon">
      <div className="ptn-window">
        <header className="ptn-bar">
          <i />
          <i />
          <i />
          <span>patreon.com/civilatum</span>
          <b className={cx(asks === 'truth' && 'is-live')}>{asks === 'truth' ? 'Live' : 'Drafts'}</b>
        </header>
        {asks === 'drafts' ? <Drafts /> : <Truth s={s} news={news} />}
        <footer className={cx('ptn-talk', !ready && 'is-arming')}>
          {says.length > 0 && (
            <div className="ptn-says">
              <ClaudeMark />
              <div>
                {(waits ? says.slice(0, 1) : says).map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </div>
          )}
          <div className={cx('ptn-replies', waits && 'is-waiting')}>
            {replies.map((r, i) => (
              <Choice key={r.text} k={String(i + 1)} label={r.text} disabled={waits} onClick={() => say(r)} />
            ))}
          </div>
        </footer>
      </div>
    </div>
  )
}

/** Claude as the terminals have it, not its logo: neither game draws a real one. */
function ClaudeMark() {
  return (
    <span className="ptn-mark" aria-hidden="true">
      ✻
    </span>
  )
}

function Drafts() {
  return (
    <div className="ptn-page">
      <div className="ptn-now">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r="20" fill="#cfc9c0" />
          <circle cx="20" cy="16" r="7" fill="#f4f1ea" />
          <path d="M6 36 C8 26 32 26 34 36 Z" fill="#f4f1ea" />
        </svg>
        <b>{PATREON_NAMES.placeholder}</b>
        <span>{PATRONS.before} patrons</span>
        <em>your page now</em>
      </div>
      <div className="ptn-drafts">
        {(['claire', 'studio'] as const).map((id) => {
          const Picture = PICTURES[id]
          return (
            <article key={id}>
              <Picture />
              <h3>
                {DRAFTS[id].name} <small>is making games</small>
              </h3>
              <p>{DRAFTS[id].bio}</p>
            </article>
          )
        })}
      </div>
    </div>
  )
}

function Truth({ s, news }: { s: GameState; news: boolean }) {
  return (
    <div className="ptn-page ptn-truth">
      <div className="ptn-hi">
        <ClaudeMark />
        <h2>{TRUTH.hi}</h2>
        <span className={cx('ptn-count', news && 'is-up')}>
          <NumberPop value={news ? PATRONS.after : PATRONS.before} /> patrons
          {news && <small>{fmtMoney(patreonTonight(s))} a night</small>}
        </span>
      </div>
      <div className="ptn-who">
        <p>
          <u>{TRUTH.who[0]}</u>
          {TRUTH.who[1]}
        </p>
        <figure>
          <YouVideo doing="watching" />
        </figure>
      </div>
      <p className="ptn-game">{TRUTH.game}</p>
      <div className="ptn-shot">
        <CivPreview tier={s.project.tier} progress={0.7} />
      </div>
    </div>
  )
}

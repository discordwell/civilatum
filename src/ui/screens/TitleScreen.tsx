// The title: the finished game glowing behind a big leaning wordmark, the realism mode, Start or Continue, and the
// keys on one strip.
import { useState } from 'react'
import type { Realism } from '../../sim/types'
import { fmtMoney } from '../../sim/util'
import { initAudio, sfx } from '../audio'
import { Button, Kbd, Stage, cx } from '../kit'
import { digitOf } from '../shell/keys'
import { newGame, urlRealism } from '../store'
import { GameBackdrop } from './Backdrop'
import { REALISM_COPY, continueCopy, eraOf, realismCopy } from './copy'
import { KEY_GATES, useScreenKeys } from './hooks'
import { loadSavedGame, readBest, readRealismPref, readSave, writeRealismPref } from './save'
import type { BestScore, SaveRead } from './save'
import './screens.css'
import './TitleScreen.css'

function bestLine(b: BestScore): string {
  return `Best ${b.days} ${b.days === 1 ? 'day' : 'days'}`
}

function ago(ms: number): string {
  const min = Math.max(0, Math.round(ms / 60000))
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  const h = Math.round(min / 60)
  return h < 48 ? `${h} h ago` : `${Math.round(h / 24)} days ago`
}

/** `lost`: a Continue just failed to draw its save, which is gone now. */
export function TitleScreen({ onStart, lost = false }: { onStart: () => void; lost?: boolean }) {
  // A shared link's ?realism= comes first, then the mode this browser picked last.
  const [realism, setRealism] = useState<Realism>(() => urlRealism() ?? readRealismPref() ?? 'standard')
  const [save, setSave] = useState<SaveRead>(() => (lost ? { ok: false, reason: 'corrupt' } : readSave()))
  const [best] = useState(readBest)
  const mode = realismCopy(realism)

  const pick = (r: Realism) => {
    setRealism(r)
    writeRealismPref(r)
    sfx('click', 'center')
  }
  const start = () => {
    initAudio()
    sfx('send', 'center')
    newGame(realism)
    onStart()
  }
  const resume = () => {
    initAudio()
    if (!loadSavedGame()) {
      // It passed the read and still would not load: it is gone now, and the title says so.
      setSave({ ok: false, reason: 'corrupt' })
      return sfx('deny', 'center')
    }
    sfx('send', 'center')
    onStart()
  }

  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') {
      if (save.ok) resume()
      else start()
      return true
    }
    if ((e.key === 'n' || e.key === 'N') && save.ok) {
      start()
      return true
    }
    const d = digitOf(e)
    const m = REALISM_COPY[d - 1]
    if (m) {
      pick(m.id)
      return true
    }
  }, KEY_GATES.title)

  return (
    <Stage>
      <div className={cx('sc-screen sc-title', !ready && 'sc-keys-wait')} data-screen="title">
        <GameBackdrop tier={6} progress={1} />

        {/* (user, 2026-11-28) "Too many words. Having words at the beginning makes it hard." The title is the logo,
            the tagline, three modes, Start and a strip of keys: no pitch, no paragraphs. Play teaches the rest. */}
        <header className="sc-title-head">
          <h1 className="sc-wordmark">Civilatum</h1>
          <p className="sc-tagline">One more turn. One more breach.</p>
        </header>

        <div className="sc-modes" role="radiogroup" aria-label="Realism mode">
          {REALISM_COPY.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={m.id === realism}
              className={cx('sc-mode', m.id === realism && 'sc-on')}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(m.id)}
            >
              <Kbd k={m.key} size="lg" invert={m.id === realism} />
              <b className="sc-mode-name">{m.name}</b>
              <span className="sc-mode-label">{m.label}</span>
              <span className="sc-mode-cards" role="img" aria-label={`${m.cardsIn10} in 10 prompts end in a decision`}>
                {Array.from({ length: 10 }, (_, i) => (
                  <i key={i} className={cx(i < m.cardsIn10 && 'sc-card-on')} />
                ))}
              </span>
              {best[m.id] && <span className="sc-mode-best">{bestLine(best[m.id]!)}</span>}
            </button>
          ))}
        </div>

        <section className="sc-title-go">
          {save.ok ? (
            <>
              <Button world="game" variant="primary" size="lg" keyHint="Enter" onClick={resume}>
                {continueCopy(save.info).button}
              </Button>
              <span className="sc-go-note">
                {realismCopy(save.info.realism).name}, {eraOf(save.info.tier)}, {fmtMoney(save.info.money)}
                <small>
                  {continueCopy(save.info).opens}. Saved {ago(Date.now() - save.info.savedAt)}.
                </small>
              </span>
              <Button world="game" keyHint="N" onClick={start} className="sc-go-new">
                New run on {mode.name}
              </Button>
            </>
          ) : (
            <>
              <Button world="game" variant="primary" size="lg" keyHint="Enter" onClick={start}>
                Start on {mode.name}
              </Button>
              {save.reason !== 'none' && (
                <span className="sc-go-note">
                  {save.reason === 'old' && <small>Your save is from another version of the game and can&rsquo;t be continued.</small>}
                  {save.reason === 'corrupt' && <small>Your save could not be read, so this is a fresh start.</small>}
                </span>
              )}
            </>
          )}
        </section>

        <KeyStrip />

        <p className="sc-disclaimer">A parody. Everyone in it is fictional.</p>
      </div>
    </Stage>
  )
}

/** The keys of the game, each with a word or three. */
function KeyStrip() {
  return (
    <section className="sc-keys" aria-label="Keys">
      <span className="sc-key">
        <Kbd k="ArrowLeft" size="lg" />
        <span>work</span>
        {/* (user, 2026-11-27) The lock, beside the work laptop where the title shows the two laptops. */}
        <svg className="sc-key-lock" viewBox="0 0 16 18" width="13" height="15" role="img" aria-label="locks when you leave">
          <path d="M4.5 8V5.5a3.5 3.5 0 0 1 7 0V8" fill="none" stroke="currentColor" strokeWidth="1.9" />
          <rect x="2" y="8" width="12" height="9" rx="1.6" fill="currentColor" />
        </svg>
        <span className="sc-key-gap" />
        <Kbd k="ArrowRight" size="lg" />
        <span>home</span>
      </span>
      <span className="sc-key sc-key-mash">
        <Kbd k="a" size="lg" />
        <Kbd k="s" size="lg" />
        <Kbd k="d" size="lg" />
        <span>mash to type</span>
      </span>
      <span className="sc-key">
        <Kbd k="Enter" size="lg" />
        <span>send</span>
      </span>
      <span className="sc-key">
        <Kbd k="Escape" size="lg" />
        <span>pause</span>
      </span>
    </section>
  )
}

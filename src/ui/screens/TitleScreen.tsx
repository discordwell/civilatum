// The title: the finished game glowing behind a big leaning wordmark, the realism mode and the input mode, Start or
// Continue, and the keys on one strip.
// (user, 2026-11-28) "Too many words. Having words at the beginning makes it hard. Having a cluttered screen isn't
// inherently bad especially for the job." So at most 45 words here, the logo aside, for a first-time visitor.
import { useState } from 'react'
import type { Realism } from '../../sim/types'
import { fmtMoney } from '../../sim/util'
import { initAudio, sfx } from '../audio'
import { Button, Kbd, Stage, cx } from '../kit'
import { digitOf } from '../shell/keys'
import { newGame, urlInput, urlRealism } from '../store'
import type { InputMode } from '../typing/model'
import { Trophies } from './Achievement'
import { GameBackdrop } from './Backdrop'
import { INPUT_COPY, REALISM_COPY, continueCopy, eraOf, goButtons, inputCopy, realismCopy, realismLabel } from './copy'
import { KEY_GATES, useScreenKeys } from './hooks'
import { loadSavedGame, readAchievements, readBest, readInputPref, readRealismPref, readSave, writeInputPref, writeRealismPref } from './save'
import type { BestScore, BestTable, SaveRead } from './save'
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
  // (user, 2026-11-30) "type the words instead of keyboard mashing": picked and remembered like the realism mode.
  const [input, setInput] = useState<InputMode>(() => urlInput() ?? readInputPref() ?? 'mash')
  const [save, setSave] = useState<SaveRead>(() => (lost ? { ok: false, reason: 'corrupt' } : readSave()))
  const [bests] = useState<Record<InputMode, BestTable>>(() => ({ mash: readBest('mash'), type: readBest('type') }))
  const [trophies] = useState(readAchievements)
  const best = bests[input]
  const mode = realismCopy(realism)

  const pick = (r: Realism) => {
    setRealism(r)
    writeRealismPref(r)
    sfx('click', 'center')
  }
  const pickInput = (m: InputMode) => {
    setInput(m)
    writeInputPref(m)
    sfx('click', 'center')
  }
  const start = () => {
    initAudio()
    sfx('send', 'center')
    newGame(realism, undefined, input)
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
    const i = INPUT_COPY.find((c) => c.key === e.key.toUpperCase() && !e.ctrlKey && !e.metaKey && !e.altKey)
    if (i) {
      pickInput(i.id)
      return true
    }
  }, KEY_GATES.title)

  return (
    <Stage>
      <div className={cx('sc-screen sc-title', !ready && 'sc-keys-wait')} data-screen="title">
        <GameBackdrop tier={6} progress={1} />

        {/* (user, 2026-11-28) "Too many words. Having words at the beginning makes it hard." The title is the logo,
            the tagline, three modes and two ways to type, Start and a strip of keys: no pitch, no paragraphs. Play
            teaches the rest. */}
        <header className="sc-title-head">
          <h1 className="sc-wordmark">Civilatum</h1>
          <p className="sc-tagline">One more turn. One more breach.</p>
        </header>

        <div className="sc-pick">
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
                <span className="sc-mode-label">{realismLabel(m, input)}</span>
                <span className="sc-mode-cards" role="img" aria-label={`${m.cardsIn10} in 10 prompts end in a decision`}>
                  {Array.from({ length: 10 }, (_, i) => (
                    <i key={i} className={cx(i < m.cardsIn10 && 'sc-card-on')} />
                  ))}
                </span>
                {best[m.id] && <span className="sc-mode-best">{bestLine(best[m.id]!)}</span>}
              </button>
            ))}
          </div>

          {/* (user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard
              mashing--slow the game progression down proportionately." A word each; the snail says the clock slows. */}
          <div className="sc-inputs" role="radiogroup" aria-label="Input mode">
            {INPUT_COPY.map((m) => (
              <button
                key={m.id}
                type="button"
                role="radio"
                aria-checked={m.id === input}
                className={cx('sc-input', m.id === input && 'sc-on')}
                title={m.slower > 1 ? `The day runs ${m.slower} times slower` : undefined}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => pickInput(m.id)}
              >
                <Kbd k={m.key} size="lg" invert={m.id === input} />
                <b className="sc-input-name">{m.name}</b>
                {m.slower > 1 && <Snail slower={m.slower} />}
              </button>
            ))}
          </div>
        </div>

        <section className="sc-title-go">
          {save.ok ? (
            <>
              <Button world="game" variant="primary" size="lg" keyHint="Enter" onClick={resume}>
                {goButtons(save.info, input, realism).resume}
              </Button>
              <span className="sc-go-note">
                {realismCopy(save.info.realism).name}, {inputCopy(save.info.input).past}, {eraOf(save.info.tier)}, {fmtMoney(save.info.money)}
                <small>
                  {continueCopy(save.info).opens}. Saved {ago(Date.now() - save.info.savedAt)}.
                </small>
              </span>
              <Button world="game" keyHint="N" onClick={start} className="sc-go-new">
                {goButtons(save.info, input, realism).fresh}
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
        <Trophies earned={trophies} />
      </div>
    </Stage>
  )
}

/** Type mode's sign: the day runs `slower` times slower. A picture, not words. */
function Snail({ slower }: { slower: number }) {
  return (
    <svg className="sc-snail" viewBox="0 0 34 20" width="34" height="20" role="img" aria-label={`The day runs ${slower} times slower`}>
      <path d="M2 18.5h27c1.6 0 2.6-1.2 2.6-2.4 0-.9-.5-1.6-1.2-2l1.8-5.6M27.5 14l1.2-6.3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="13" cy="11" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.9" />
      <path d="M13 11.2c0-1.4 1.1-2.3 2.3-2.1 1.6.3 2.2 2.1 1.4 3.4-1 1.6-3.4 1.8-4.8.6-1.8-1.5-1.5-4.4.4-5.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

/** The keys of the game, each with a word or three. The input modes beside the realism modes name the typing keys. */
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

// The end of a run (economy.md, "Winning, losing and the endings"): published early, on time or late. Publishing is
// the only way a run ends (user, 2026-12-19): "let's not have a time limit or fail state." The cartoon wears how it
// went; the ending's words are picked the way Civilatum picks them (the first kind that fits, one of its lines by the
// run's seed); the score and the run's numbers sit in one panel. Enter starts a new run.
import { ENDING_SCREEN, RANKS, WON_ENDINGS } from '../../content/screens'
import type { EndingText, EndingWhen } from '../../content/screens'
import { AUDIENCE } from '../../sim/systems/audience'
import { clockLabel, paceOf, scoreLabel, scoreValue } from '../../sim/systems/clock'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { readBest, sensesClass } from '../save'
import { newGame, useGame } from '../store'
import { logInForNewRun, useChannel } from '../../identity/record'
import { XqcFace } from '../../senses/avatar/XqcFace'
import { GATES, useScreenKeys } from './useScreenKeys'
import '../windows/facecam/facecam.css'
import './ending.css'

export type EndingKind = 'early' | 'onTime' | 'late'

/** Published early, on time or late by the clock's lines (CLOCK.earlyBy, lateFrom). Late has no end. */
export const endingKind = (s: GameState): EndingKind => paceOf(s.clock.score?.day ?? s.clock.day)

/** What the run did that an ending can be about. */
function feats(s: GameState): EndingWhen[] {
  const out: EndingWhen[] = []
  if (s.guests.visits > 0) out.push('collab')
  if (s.money.balance >= 100_000) out.push('whale')
  if (s.money.balance < 2_000) out.push('ramen')
  if (s.audience.fans >= 100_000) out.push('mainCharacter')
  return out
}

/** The ending's title and words: the first kind that fits, one of its lines by the run's seed. */
export function pickEnding(s: GameState): EndingText {
  const kind = endingKind(s)
  const pool =
    kind !== 'onTime'
      ? WON_ENDINGS.filter((e) => e.when === kind)
      : (feats(s).map((f) => WON_ENDINGS.filter((e) => e.when === f)).find((x) => x.length > 0) ??
        WON_ENDINGS.filter((e) => e.when === undefined))
  return pool[Math.abs(s.seed) % pool.length]!
}

export const rankOf = (day: number): string => (RANKS.find((r) => day <= r.maxDay) ?? RANKS[RANKS.length - 1]!).rank

function words(s: GameState, text: string): string {
  const v: Record<string, string> = {
    day: String(s.clock.score?.day ?? s.clock.day),
    clock: clockLabel(s.clock.score?.sec ?? s.clock.sec),
    money: fmtMoney(s.money.balance),
    fans: fmtInt(s.audience.fans),
    spent: fmtMoney(s.money.tokens),
  }
  return text.replace(/\{(\w+)\}/g, (a, k: string) => v[k] ?? a)
}

function Stats({ s }: { s: GameState }) {
  const score = s.clock.score
  const t = ENDING_SCREEN
  const cls = sensesClass(s)
  const best = readBest()[cls]
  const senses = t.senses[cls]
  const fill = (x: string, v: Record<string, string>): string => x.replace(/\{(\w+)\}/g, (a, k: string) => v[k] ?? a)
  const bestLine = !best
    ? null
    : score && scoreValue(best) === scoreValue(score)
      ? fill(t.newBest, { senses })
      : fill(t.best, { senses, day: String(best.day), clock: clockLabel(best.sec) })
  const gained = s.audience.fans - AUDIENCE.startFans
  const rows: [string, string][] = [
    [t.stats.days, String(score?.day ?? s.clock.day)],
    [t.stats.fans, `${gained >= 0 ? '+' : '−'}${fmtInt(Math.abs(gained))}`],
    [t.stats.earned, fmtMoney(s.money.earned)],
    [t.stats.tokens, fmtMoney(s.money.tokens)],
    [t.stats.built, '100%'], // published: every point in, every feature stamped
  ]
  return (
    <section className="sm-end-stats" data-panel>
      {score && (
        <p className="score">
          <b>{scoreLabel(score)}</b>
          <span>
            {t.rank}: {rankOf(score.day)}
          </span>
        </p>
      )}
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {bestLine && <p className="best">{bestLine}</p>}
    </section>
  )
}

export function EndingScreen() {
  const s = useGame()
  const again = (): void => {
    newGame()
    logInForNewRun()
  }
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') return again(), true
  }, GATES.ending)
  const kind = endingKind(s)
  const ending = pickEnding(s)
  const { name } = useChannel()
  return (
    <div className="sm-screen sm-end won" data-ending={kind}>
      <div className="sm-end-light" aria-hidden="true" />
      <figure className="sm-end-face">
        <XqcFace mood="happy" label={name} />
        <figcaption className="sm-end-name">{name}</figcaption>
      </figure>
      <div className="sm-end-words">
        <p className="sm-end-kicker">
          {ENDING_SCREEN.kicker[kind]}
          <span className={`pace ${kind}`}>{ENDING_SCREEN.pace[kind]}</span>
        </p>
        <h1 className="sm-end-title">{ending.title}</h1>
        <p className="sm-end-text">{words(s, ending.text)}</p>
        <Stats s={s} />
        <button className="sm-btn sm-end-again" onClick={again} aria-disabled={!ready}>
          {ENDING_SCREEN.again}
          <kbd className="sm-key">{'↵'}</kbd>
        </button>
      </div>
    </div>
  )
}

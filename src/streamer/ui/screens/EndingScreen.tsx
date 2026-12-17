// The end of a run (economy.md, "Winning, losing and the endings"): published early, on time or late, the channel
// died after three dead streams, or day 20 ran out. The cartoon wears how it went; the ending's words are picked the
// way Civilatum picks them (the first kind that fits, one of its lines by the run's seed); the score and the run's
// numbers sit in one panel. Enter starts a new run.
import { DEAD_ENDINGS, ENDING_SCREEN, RANKS, SEASON_ENDINGS, WON_ENDINGS } from '../../content/screens'
import type { EndingText, EndingWhen } from '../../content/screens'
import { AUDIENCE } from '../../sim/systems/audience'
import { clockLabel, scoreLabel, scoreValue } from '../../sim/systems/clock'
import type { GameState } from '../../sim/types'
import { fmtInt, fmtMoney } from '../format'
import { readBest, sensesClass } from '../save'
import { newGame, useGame } from '../store'
import { XqcFace } from '../../senses/avatar/XqcFace'
import { GATES, useScreenKeys } from './useScreenKeys'
import '../windows/facecam/facecam.css'
import './ending.css'

export type EndingKind = 'early' | 'onTime' | 'late' | 'channel' | 'season'

/** Published by day 4 is early (economy.md's speedrun), from day 11 late; the losses by how the run was lost. */
export function endingKind(s: GameState): EndingKind {
  if (s.clock.phase === 'lost') return s.clock.lostBy === 'season' ? 'season' : 'channel'
  const day = s.clock.score?.day ?? s.clock.day
  return day <= 4 ? 'early' : day >= 11 ? 'late' : 'onTime'
}

/** What the run did that an ending can be about. */
function feats(s: GameState): EndingWhen[] {
  const out: EndingWhen[] = []
  if (s.guests.visits > 0) out.push('collab')
  if (s.money.balance >= 50_000) out.push('whale')
  if (s.money.balance < 1_000) out.push('ramen')
  if (s.audience.fans >= 100_000) out.push('mainCharacter')
  return out
}

/**
 * How far the build got, for a lost run's words: nothing at all, a start on the Baseplate, some builds, or Last Exit
 * on its way. Only a run that built nothing hears that it built nothing (verify-shell-w3e-r1: at 290 points, beside
 * Built 2%, it heard "not one line of VIBESLOP").
 */
export const builtBand = (s: GameState): NonNullable<EndingText['built']> =>
  s.build.points <= 0 ? 'none' : s.build.tier === 0 ? 'started' : s.build.tier >= 5 ? 'nearly' : 'part'

/**
 * The ending's title and words: the first kind that fits, one of its lines by the run's seed. A lost run's words fit
 * how far the build got.
 */
export function pickEnding(s: GameState): EndingText {
  const kind = endingKind(s)
  const built = builtBand(s)
  const fits = (e: EndingText): boolean => e.built === undefined || e.built === built
  const pool =
    kind === 'channel' ? DEAD_ENDINGS.filter(fits)
    : kind === 'season' ? SEASON_ENDINGS.filter(fits)
    : kind !== 'onTime' ? WON_ENDINGS.filter((e) => e.when === kind)
    : (feats(s).map((f) => WON_ENDINGS.filter((e) => e.when === f)).find((x) => x.length > 0)
      ?? WON_ENDINGS.filter((e) => e.when === undefined))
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
    pct: String(Math.floor(Math.max(0, Math.min(1, s.audience.inputs.progress)) * 100)),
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
  const built = s.clock.phase === 'won' ? 100 : Math.floor(Math.max(0, Math.min(1, s.audience.inputs.progress)) * 100)
  const rows: [string, string][] = [
    [t.stats.days, String(score?.day ?? s.clock.day)],
    [t.stats.fans, `${gained >= 0 ? '+' : '−'}${fmtInt(Math.abs(gained))}`],
    [t.stats.earned, fmtMoney(s.money.earned)],
    [t.stats.tokens, fmtMoney(s.money.tokens)],
    [t.stats.built, `${built}%`],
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
  const again = (): void => newGame()
  const ready = useScreenKeys((e) => {
    if (e.key === 'Enter') return again(), true
  }, GATES.ending)
  const kind = endingKind(s)
  const won = s.clock.phase === 'won'
  const ending = pickEnding(s)
  return (
    <div className={`sm-screen sm-end ${won ? 'won' : 'lost'}`} data-ending={kind}>
      <div className="sm-end-light" aria-hidden="true" />
      <figure className="sm-end-face">
        <XqcFace mood={won ? 'happy' : kind === 'season' ? 'bored' : 'frustrated'} label="xQc" />
      </figure>
      <div className="sm-end-words">
        <p className="sm-end-kicker">
          {ENDING_SCREEN.kicker[kind]}
          {won && <span className={`pace ${kind}`}>{ENDING_SCREEN.pace[kind as 'early' | 'onTime' | 'late']}</span>}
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

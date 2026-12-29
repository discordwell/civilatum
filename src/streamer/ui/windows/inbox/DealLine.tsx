// One sponsor's string as a line of text with its progress, at the foot of chat: what it asks, how far along it is, and
// the time left.
import { AD_TEXT, MAIL_BY_ID } from '../../../content/mail'
import type { DealSource } from '../../../content/mail'
import { CLOCK } from '../../../sim/systems/clock'
import { GACHA } from '../../../sim/systems/gacha'
import { openLine } from '../../../sim/systems/guests'
import { readToSay } from '../../../sim/systems/inbox'
import { handsOnGame, smiling } from '../../../sim/systems/senses'
import type { AdRead, Deal } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import type { PaneId } from '../../../sim/systems/desk/types'
import { fmtMoney, fmtTimer } from '../../format'
import { altCap, keyCap } from '../../KeyCap'
import { sayLine, typedText } from '../../say'
import { act, getState } from '../../store'

export const SOURCE_NAME: Record<DealSource, string> = {
  gacha: 'Gacha Gamblor',
  deadwatch: 'Deadwatch',
  terminal: 'A terminal',
  roblox: 'The game',
}

/**
 * A deal's clock: an ad read's time to its due, a timed deal's time to its last start that still finishes; neither
 * past the stream's end, where every deal not done is missed (inbox onDayEnd). (play3: a read taken with 40 s of the
 * day left said 1:30.) Null for a deal with no clock.
 */
export function dealLeft(s: GameState, d: Deal): number | null {
  const end = CLOCK.liveSec
  if (d.kind === 'adRead') return Math.max(0, Math.min(d.due, end) - s.clock.sec)
  if (d.kind === 'onAir') return Math.max(0, Math.min(d.startBy, end - (d.seconds - d.run)) - s.clock.sec)
  return null
}

const hears = (s: GameState): boolean => s.senses.config.mic !== 'off'

/**
 * A press on the read: he puts on the smile it wants and says its line. What you do yourself is left to you: with a microphone
 * on the read has begun and waits for you to say it, and with a camera to smile.
 */
function readIt(ad: AdRead): void {
  const s = getState()
  const { camera } = s.senses.config
  if (ad.mustLookHappy && !camera) act({ type: 'stream/emote', expr: 'happy' })
  act({ type: 'inbox/adRead', mail: ad.mail, aloud: !hears(s) && (!ad.mustLookHappy || !camera || smiling(s)) })
}

/**
 * The one key that comes next in a read, from where the keys are: the grin that a read must have, then T in a game or Enter in
 * chat, which say its line; from anywhere else chat's key. None while T answers somebody or says another sponsor's line, and
 * none that smiles for a camera.
 */
function nextKey(s: GameState, ad: AdRead): string | null {
  const game = handsOnGame(s)
  if (ad.mustLookHappy && !smiling(s)) return s.senses.config.camera ? null : '='
  if (readToSay(s) !== ad) return null
  if (game) return s.chat.ask || openLine(s) ? null : 'T'
  if (s.desk.focus !== 'chat') return keyCap('chat')
  // Enter says what stands in the Say box. A name he shouts out there is not the ad, and two caps with an Enter are one too many.
  return typedText() === '' && sayLine(s)?.text === MAIL_BY_ID[ad.def]!.slogan ? '↵' : null
}

/** The pane whose key puts a deal's source where the stream is: a game's own window, or the first terminal. */
const PANE_OF: Record<DealSource, PaneId> = { gacha: 'gacha', deadwatch: 'deadwatch', terminal: 'term:1', roblox: 'roblox' }

/** What meets a deal that is short: the source's own key; and where it is on the stream already, but small, the key that fills the stream. */
const meetBy = (source: DealSource, share: number): string =>
  (share > 0 ? AD_TEXT.shortSmall : AD_TEXT.shortOff).replace('{key}', keyCap(PANE_OF[source])).replace('{fill}', altCap('↵'))

/** How far along a deal is, 0..1. */
export function dealProgress(d: Deal): number {
  if (d.kind === 'adRead') return d.progress
  if (d.kind === 'onAir') return d.run / d.seconds
  return 0
}

export function DealLine({ s, deal }: { s: GameState; deal: Deal }) {
  const def = MAIL_BY_ID[deal.def]!
  const live = s.clock.phase === 'live'
  const pays = fmtMoney(deal.pays)
  const bar = <i className="sm-deal-bar" style={{ ['--p' as string]: dealProgress(deal).toFixed(3) }} />
  if (deal.kind === 'adRead') {
    const saying = deal.reading && s.senses.talking
    const yours = deal.reading && hears(s) // a press would only begin it, and it has begun
    const key = live && !saying ? nextKey(s, deal) : null
    // The whole line starts the read, its button included (play-first10: three clicks on the strip's words did
    // nothing; only the button did).
    return (
      <span
        className={`sm-deal${live ? ' go' : ''}`}
        data-deal="adRead"
        data-reading={deal.reading || undefined}
        // Without the keys: with them the Say box opens, the line slides up from under the pointer, and the click lands on nothing (a stranger, 2026-12-29).
        data-keeps-keys
        onClick={live && !saying ? () => readIt(deal) : undefined}
        title={live ? AD_TEXT.tip : undefined}
      >
        <span className="what">
          {yours ? AD_TEXT.say.replace('{line}', def.slogan!) : `${def.from.name} · ${pays}`}
        </span>
        {live && <span className="left">{fmtTimer(dealLeft(s, deal)!)}</span>}
        <span className="sm-deal-do">
          {deal.mustLookHappy && (smiling(s) ? <span className="ok">{AD_TEXT.smiling}</span> : <span className="warn">{AD_TEXT.smileTag}</span>)}
          {live && !saying && !yours && (
            <button className="sm-deal-go">
              {AD_TEXT.button} {key && <kbd className="sm-key">{key}</kbd>}
            </button>
          )}
        </span>
        {deal.reading && bar}
      </span>
    )
  }
  if (deal.kind === 'onAir') {
    const waiting = deal.run === 0 && live
    const share = Math.round(s.audience.share[deal.source] * 100)
    const need = Math.round(deal.share * 100)
    const short = live && s.audience.share[deal.source] < deal.share
    const small = deal.source === 'gacha' && s.gacha.bet < GACHA.bets[deal.betLevel]!
    return (
      <span className="sm-deal" data-deal="onAir">
        <span className="what">
          {def.from.name} · {SOURCE_NAME[deal.source]} at {share}% (needs {need}%) · {Math.floor(deal.run)}/
          {deal.seconds} s · {pays}
        </span>
        {short && <span className="warn">{meetBy(deal.source, s.audience.share[deal.source])}</span>}
        {live && !short && small && <span className="warn">{AD_TEXT.shortBet.replace('{bet}', fmtMoney(GACHA.bets[deal.betLevel]!))}</span>}
        {waiting && <span className="left">start within {fmtTimer(dealLeft(s, deal)!)}</span>}
        {bar}
      </span>
    )
  }
  return (
    <span className="sm-deal" data-deal="offAir">
      <span className="what">
        {def.from.name} · No {SOURCE_NAME[deal.source]} on stream · {pays} at midnight
      </span>
    </span>
  )
}

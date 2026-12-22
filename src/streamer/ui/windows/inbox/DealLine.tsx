// One sponsor's string as a line of text with its progress: what it asks, how far along it is, and the time left. The
// inbox shows it under the mail it came from; the call layer shows it on the frame's edge, where the stream is.
import { AD_TEXT, MAIL_BY_ID } from '../../../content/mail'
import type { DealSource } from '../../../content/mail'
import { READ_TEXT } from '../../../content/screens'
import { CLOCK } from '../../../sim/systems/clock'
import { handsOnGame } from '../../../sim/systems/senses'
import type { Deal } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import type { PaneId } from '../../../sim/systems/desk/types'
import { zoneToMeet } from '../../desk/AirHint'
import { fmtMoney, fmtTimer } from '../../format'
import { altCap, keyCap } from '../../KeyCap'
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

/**
 * Start the ad read. While it is talked, the Say box offers its slogan (say.ts) to a player who talks by keys, so chat
 * takes the keys and comes to the front, over whatever lay on it, unless a game has the hands, where T talks the read.
 * Regression (play3 climb): the read loaded its slogan into a Say box under the open inbox, and nothing visible changed.
 */
export function startAdRead(): void {
  act({ type: 'inbox/adRead' })
  const s = getState()
  if (s.inbox.deals.some((d) => d.kind === 'adRead' && d.reading) && !handsOnGame(s) && s.desk.focus !== 'chat')
    act({ type: 'desk/focus', pane: 'chat' })
}

/** The pane whose key puts a deal's source where the stream is: a game's own window, or the first terminal. */
const PANE_OF: Record<DealSource, PaneId> = { gacha: 'gacha', deadwatch: 'deadwatch', terminal: 'term:1', roblox: 'roblox' }

/**
 * What meets a deal that is short (play-w3f: the tracker read "45% (needs 50%)" and nothing more): the source's key,
 * then the half of the frame the frame's own hint offers it, or the whole frame when no half meets the share.
 */
function meetBy(s: GameState, source: DealSource, share: number): string {
  const zone = zoneToMeet(s, PANE_OF[source], source, share)
  return (zone === '↵' ? AD_TEXT.shortFill : AD_TEXT.shortHalf)
    .replace('{key}', keyCap(PANE_OF[source]))
    .replace('{zone}', altCap(zone))
}

/** How far along a deal is, 0..1. */
export function dealProgress(d: Deal): number {
  if (d.kind === 'adRead') return d.progress
  if (d.kind === 'onAir') return d.run / d.seconds
  return 0
}

/**
 * During a read, the key that talks it from where the keys are (play-first10: "Talk it on stream" named none): T
 * while a game has the keys (a call-out counts once the hands play it), the Say box's Enter while chat has them (the
 * slogan is in the box), else chat's key. With a microphone on, talking aloud does it too: "or" after the slogan, and
 * "say it or" after the sponsor's name on the frame's edge (verify-desk-w3k-r1: "JUICER Energy ad or type it").
 */
function TalkKey({ s, compact }: { s: GameState; compact: boolean }) {
  const mic = s.senses.config.mic === 'off' ? '' : compact ? READ_TEXT.aloud : 'or '
  if (handsOnGame(s))
    return (
      <span className="how">
        {mic}
        <kbd className="sm-key">T</kbd> while you play
      </span>
    )
  if (s.desk.focus === 'chat')
    return (
      <span className="how">
        {mic}type it, then <kbd className="sm-key">↵</kbd>
      </span>
    )
  return (
    <span className="how">
      {mic}
      <kbd className="sm-key">{keyCap('chat')}</kbd> then type it
    </span>
  )
}

/** During a read that must smile: what the face reads now. Only a face read while you talk counts. */
function SmileNow({ s }: { s: GameState }) {
  if (s.senses.expr === 'happy') return <span className="ok">{AD_TEXT.smiling}</span>
  return <span className="warn">{s.senses.config.camera ? AD_TEXT.smileNow : AD_TEXT.grinNow}</span>
}

export function DealLine({ s, deal, compact = false }: { s: GameState; deal: Deal; compact?: boolean }) {
  const def = MAIL_BY_ID[deal.def]!
  const live = s.clock.phase === 'live'
  const pays = fmtMoney(deal.pays)
  const bar = <i className="sm-deal-bar" style={{ ['--p' as string]: dealProgress(deal).toFixed(3) }} />
  if (deal.kind === 'adRead') {
    // On the frame's edge, whose read it is (the slogan is in the Say box, which has come to the front: startAdRead);
    // in the inbox, the slogan. Both with the read's clock (play3: the strip folded the read away, clock and all).
    if (deal.reading)
      return (
        <span className="sm-deal reading" data-deal="adRead" data-reading>
          <span className="what">
            {compact
              ? READ_TEXT.reading.replace('{sponsor}', def.from.name)
              : AD_TEXT.sayIt.replace('{slogan}', def.slogan ?? '')}
          </span>
          {live && <TalkKey s={s} compact={compact} />}
          {deal.mustLookHappy && <SmileNow s={s} />}
          {live && <span className="left">{fmtTimer(dealLeft(s, deal)!)}</span>}
          {bar}
        </span>
      )
    // The whole line starts the read, its button included (play-first10: three clicks on the strip's words did
    // nothing; only the button, half under the frame's edge, did).
    return (
      <span
        className={`sm-deal${live ? ' go' : ''}`}
        data-deal="adRead"
        onClick={live ? startAdRead : undefined}
        title={live ? AD_TEXT.tip : undefined}
      >
        <span className="what">
          {compact ? def.from.name : `${def.from.name} ad read`} · {pays}
        </span>
        {deal.mustLookHappy && <span className="warn">{AD_TEXT.smileTag}</span>}
        {live && <span className="left">{fmtTimer(dealLeft(s, deal)!)}</span>}
        {live && <button className="sm-deal-go">{AD_TEXT.button}</button>}
      </span>
    )
  }
  if (deal.kind === 'onAir') {
    const waiting = deal.run === 0 && live
    const share = Math.round(s.audience.share[deal.source] * 100)
    const need = Math.round(deal.share * 100)
    const short = live && s.audience.share[deal.source] < deal.share
    return (
      <span className="sm-deal" data-deal="onAir">
        <span className="what">
          {def.from.name} · {SOURCE_NAME[deal.source]} at {share}% (needs {need}%) · {Math.floor(deal.run)}/
          {deal.seconds} s · {pays}
        </span>
        {short && <span className="warn">{meetBy(s, deal.source, deal.share)}</span>}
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

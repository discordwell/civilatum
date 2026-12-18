// One sponsor's string as a line of text with its progress: what it asks, how far along it is, and the time left. The
// inbox shows it under the mail it came from; the call layer shows it on the frame's edge, where the stream is.
import { AD_TEXT, MAIL_BY_ID } from '../../../content/mail'
import type { DealSource } from '../../../content/mail'
import { INBOX } from '../../../sim/systems/inbox'
import { handsOnGame } from '../../../sim/systems/senses'
import type { Deal } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import type { PaneId } from '../../../sim/systems/desk/types'
import { zoneToMeet } from '../../desk/AirHint'
import { fmtMoney, fmtTimer } from '../../format'
import { altCap, keyCap } from '../../KeyCap'
import { prefillSay } from '../../say'
import { act } from '../../store'

export const SOURCE_NAME: Record<DealSource, string> = {
  gacha: 'Gacha Gamblor',
  overlock: 'Overlock',
  terminal: 'A terminal',
  roblox: 'The game',
}

/** Start the ad read, and put its line in the Say box for a player who talks by keys. */
export function startAdRead(s: GameState, deal: Extract<Deal, { kind: 'adRead' }>): void {
  const slogan = MAIL_BY_ID[deal.def]!.slogan
  if (slogan && s.senses.say.chars === 0) prefillSay(slogan)
  act({ type: 'inbox/adRead' })
}

/** The pane whose key puts a deal's source where the stream is: a game's own window, or the first terminal. */
const PANE_OF: Record<DealSource, PaneId> = { gacha: 'gacha', overlock: 'overlock', terminal: 'term:1', roblox: 'roblox' }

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
 * During a read, the key that talks it from where the keys are (play-first10: "Talk it on stream" named none): T while a
 * game has the keys (a call-out counts once the hands play it), the Say box's Enter while chat has them (the slogan is
 * in the box), else chat's key. With a microphone on, talking aloud does it too.
 */
function TalkKey({ s }: { s: GameState }) {
  const mic = s.senses.config.mic !== 'off' ? 'or ' : ''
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
  const now = s.clock.sec
  const live = s.clock.phase === 'live'
  const pays = fmtMoney(deal.pays)
  const bar = <i className="sm-deal-bar" style={{ ['--p' as string]: dealProgress(deal).toFixed(3) }} />
  if (deal.kind === 'adRead') {
    if (deal.reading)
      return (
        <span className="sm-deal reading" data-deal="adRead">
          <span className="what">{AD_TEXT.sayIt.replace('{slogan}', def.slogan ?? '')}</span>
          {live && <TalkKey s={s} />}
          {deal.mustLookHappy && <SmileNow s={s} />}
          {bar}
        </span>
      )
    // The whole line starts the read, its button included (play-first10: three clicks on the strip's words did
    // nothing; only the button, half under the frame's edge, did).
    return (
      <span
        className={`sm-deal${live ? ' go' : ''}`}
        data-deal="adRead"
        onClick={live ? () => startAdRead(s, deal) : undefined}
        title={live ? `Talk it for ${INBOX.adReadSec} s` : undefined}
      >
        <span className="what">
          {compact ? def.from.name : `${def.from.name} ad read`} · {pays}
        </span>
        {deal.mustLookHappy && <span className="warn">{AD_TEXT.smileTag}</span>}
        {live && <span className="left">{fmtTimer(deal.due - now)}</span>}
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
        {waiting && <span className="left">start within {fmtTimer(deal.startBy - now)}</span>}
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

// One sponsor's string as a line of text with its progress: what it asks, how far along it is, and the time left. The
// inbox shows it under the mail it came from; the call layer shows it on the frame's edge, where the stream is.
import { AD_TEXT, MAIL_BY_ID } from '../../../content/mail'
import type { DealSource } from '../../../content/mail'
import { INBOX } from '../../../sim/systems/inbox'
import type { Deal } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import { fmtMoney, fmtTimer } from '../../format'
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

/** How far along a deal is, 0..1. */
export function dealProgress(d: Deal): number {
  if (d.kind === 'adRead') return d.progress
  if (d.kind === 'onAir') return d.run / d.seconds
  return 0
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
          {deal.mustLookHappy && <span className="warn">{AD_TEXT.smile}</span>}
          {bar}
        </span>
      )
    return (
      <span className="sm-deal" data-deal="adRead">
        <span className="what">
          {compact ? def.from.name : `${def.from.name} ad read`} · {pays}
        </span>
        {live && <span className="left">{fmtTimer(deal.due - now)}</span>}
        {live && (
          <button
            className="sm-deal-go"
            onClick={() => startAdRead(s, deal)}
            title={`Talk it for ${INBOX.adReadSec} s`}
          >
            {AD_TEXT.button}
          </button>
        )}
      </span>
    )
  }
  if (deal.kind === 'onAir') {
    const waiting = deal.run === 0 && live
    const share = Math.round(s.audience.share[deal.source] * 100)
    const need = Math.round(deal.share * 100)
    return (
      <span className="sm-deal" data-deal="onAir">
        <span className="what">
          {SOURCE_NAME[deal.source]} {share}% of {need}% · {Math.floor(deal.run)}/{deal.seconds} s · {pays}
        </span>
        {waiting && <span className="left">start within {fmtTimer(deal.startBy - now)}</span>}
        {bar}
      </span>
    )
  }
  return (
    <span className="sm-deal" data-deal="offAir">
      <span className="what">
        No {SOURCE_NAME[deal.source]} on stream · {pays} at midnight
      </span>
    </span>
  )
}

// What a day leaves behind: chat remembers the biggest things it saw, and opens the next stream with them.
import { MORNING_CHAT } from '../../../content/chat'
import { AFTER_FIRST_MORNING, AFTER_MORNING } from '../../../content/after'
import type { NewsKind } from '../../../content/chat'
import { buildOfTier } from '../../../builds'
import { afterwards } from '../../afterwards'
import type { GameState } from '../../types'
import type { AudienceEvent } from '../audience/types'
import { echo } from './feed'
import { CHAT } from './tuning'

/** The loudest first. */
const ORDER = Object.keys(MORNING_CHAT) as NewsKind[]

export function remember(s: GameState, kind: NewsKind, n = 0, name = ''): void {
  const c = s.chat
  const was = c.news.find((x) => x.kind === kind)
  if (!was) c.news.push({ kind, n, name })
  else if (n >= was.n) Object.assign(was, { n, name })
}

/** A moment viewers saw that they will still talk about tomorrow. */
export function note(s: GameState, m: Extract<AudienceEvent, { type: 'audience/moment' }>): void {
  switch (m.kind) {
    case 'jackpot':
      return remember(s, 'jackpot', s.gacha.best?.amount)
    case 'legendary':
      return remember(s, 'bigWin', s.gacha.best?.amount)
    case 'victory':
    case 'defeat':
    case 'oneshot':
      return remember(s, m.kind)
    case 'crash':
      return m.source === 'terminal' ? remember(s, 'crash') : undefined
    case 'broke':
      return remember(s, 'broke')
    case 'tier':
      return remember(s, 'build', s.build.tier, buildOfTier(s.build.tier).title)
    case 'fall':
      return (m.n ?? 0) >= CHAT.fall.big ? remember(s, 'fall', Math.round(m.n!)) : undefined
  }
}

/** The first lines of a later day are about the one before: about the day chat walked out, all of them. */
export function goodMorning(s: GameState): void {
  if (afterwards(s)) echo(s, s.clock.day === s.shop.from ? AFTER_FIRST_MORNING : AFTER_MORNING, s.clock.day === s.shop.from ? 8 : 2, { delay: CHAT.morningDelay })
  if (s.clock.day === s.shop.from) return
  const [top, next] = [...s.chat.morning].sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))
  const tell = (kind: NewsKind, n: number, x = { n: 0, name: '' }): void => {
    const vars = { amount: x.n, n: x.n, build: x.name, guest: x.name }
    echo(s, MORNING_CHAT[kind], n, { vars, delay: CHAT.morningDelay })
  }
  if (!top) return tell('nothing', afterwards(s) ? 1 : 3)
  const alone = top.kind === 'left' || !next
  tell(top.kind, alone ? 4 : 3, top)
  if (!alone) tell(next.kind, 1, next)
}

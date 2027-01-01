// The three numbers that live. They count in the sim ten times a second; here each steps once in a while and only the digits that change roll, so that they are
// alive in the corner of an eye and can be read.
import { useRef } from 'react'
import { SHOP_TEXT } from '../../../content/screens'
import type { GameState } from '../../../sim/types'
import { fmtInt } from '../../format'
import { Sign } from './marks'

const KEYS = ['wishlists', 'reviews', 'playing'] as const
type Key = (typeof KEYS)[number]
/** Seconds of the stream between two steps of each, and how far each is behind the first: never two at once. */
const EVERY: Record<Key, readonly [every: number, after: number]> = { wishlists: [1.5, 0], reviews: [0, 0], playing: [3, 0.7] }

/** What stands there now: the number as it was at its last step. A new review counts at once. */
function useSteps(s: GameState): Record<Key, number> {
  const { sec } = s.clock
  const held = useRef<Partial<Record<Key, { step: string; n: number }>>>({})
  const now = {} as Record<Key, number>
  for (const k of KEYS) {
    const [every, after] = EVERY[k]
    const step = `${s.clock.day} ${every === 0 ? s.shop.page.at(-1)?.id : Math.floor((sec + after) / every)}`
    if (held.current[k]?.step !== step) held.current[k] = { step, n: Math.floor(s.shop[k]) }
    now[k] = held.current[k]!.n
  }
  return now
}

/** Each digit by its place from the right: one that changes rolls up, the others stand still. */
function Rolls({ n }: { n: number }) {
  const text = fmtInt(n)
  return (
    <b className="sh-n" aria-label={text}>
      {[...text].map((c, i) => {
        const place = text.length - i
        return c === ',' ? <i key={`c${place}`} className="comma">,</i> : <i key={`${place} ${c}`}>{c}</i>
      })}
    </b>
  )
}

export function Numbers({ s }: { s: GameState }) {
  const now = useSteps(s)
  return (
    <div className="sh-numbers">
      {KEYS.map((k) => (
        <span key={k} data-shop={k}>
          <Rolls n={now[k]} />
          <small>
            <Sign of={k} />
            {SHOP_TEXT[k]}
          </small>
        </span>
      ))}
    </div>
  )
}

// The arcade layer over the terminals: the CHAIN counter, the OFF THE RAILS stamp, the burst of a full send and
// the number a landed prompt pops. Each piece is keyed by its flash id, so its animation plays once.
import { cx } from '../../kit'
import { CHAIN_WORDS, chainLevel } from './juice'
import type { Burst, Flash, Pop, Stamp } from './juice'

/** CHAIN xN: good prompts and right calls in a row. Louder the longer it runs; a break shows what was lost. */
export function ChainBadge({ n, bump, broke }: { n: number; bump: number; broke: (Flash & { n: number }) | null }) {
  const level = chainLevel(n)
  if (level === 0) {
    if (!broke) return null
    return (
      <div key={broke.id} className="hj-chain hj-chain-broke" aria-live="polite">
        chain x{broke.n} <b>broken</b>
      </div>
    )
  }
  const word = CHAIN_WORDS[level]
  return (
    <div key={bump} className={cx('hj-chain', `hj-chain-l${level}`)} aria-live="polite">
      <span className="hj-chain-n">CHAIN x{n}</span>
      {word && <small>{word}</small>}
    </div>
  )
}

/** Slapped across a pane when its agent goes off the rails. Only with a status line: at visibility 0 you read it. */
export function OffRailsStamp({ stamp }: { stamp: Stamp }) {
  return (
    <div key={stamp.id} className="hj-stamp" aria-hidden="true">
      <span className="hj-stamp-t">OFF THE RAILS</span>
      <small>{stamp.title}</small>
    </div>
  )
}

const SPARKS = Array.from({ length: 12 }, (_, i) => i)

/** Enter on a full-quality prompt: a ring and sparks out of the prompt box, and the pane flashes. */
export function SendBurst({ burst }: { burst: Burst }) {
  return (
    <div key={burst.id} className="hj-burst" aria-hidden="true">
      <i className="hj-burst-flash" />
      <i className="hj-burst-ring" />
      {SPARKS.map((i) => (
        <i key={i} className="hj-spark" style={{ ['--a' as string]: `${i * 30 + 8}deg` }} />
      ))}
      <b className="hj-burst-word">{burst.word}</b>
    </div>
  )
}

/** What a landed prompt or a right call did to this agent's output, floating off its efficiency number. */
export function LandingPop({ pop }: { pop: Pop }) {
  return (
    <span key={pop.id} className="hj-pop" aria-hidden="true">
      {pop.text}
    </span>
  )
}

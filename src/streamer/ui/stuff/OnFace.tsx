// What stands round his face because of what he wears: the parrot's words, and the price on a thing that is only on trial.
import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { GOODS } from '../../content/stuff'
import { STUFF, worn } from '../../sim/systems/stuff'
import type { StuffId } from '../../content/stuff'
import type { GameState } from '../../sim/types'
import type { PoseInput } from '../../senses/avatar/types'
import { altCap } from '../KeyCap'
import { fmtMoney } from '../format'
import { act, onEvents } from '../store'
import { YouFace } from '../senses/YouFace'
import './sounds'
import { birdSays } from './bird'
import './stuff.css'

/** The gong, for whoever has the sound off. */
function Boom({ s }: { s: GameState }) {
  const a = s.stuff.acts.gong
  if (a?.kind !== 'hit' || s.clock.sec - a.at < 0.15 || s.clock.sec - a.at > 1.7) return null
  return (
    <span key={a.at} className="sm-gong" style={{ '--k': a.power.toFixed(2) } as CSSProperties} aria-hidden="true">
      <i />
      <i />
      <b>GONG</b>
    </span>
  )
}

/** What the cricket plays, for as long as he plays it. */
function Notes({ s }: { s: GameState }) {
  const a = s.stuff.acts.violin
  if (a?.kind !== 'play' || s.clock.sec - a.at < 0.3) return null
  return (
    <span key={a.at} className="sm-notes" aria-hidden="true">
      {['♪', '♫', '♩'].slice(0, a.power < 0.35 ? 1 : 3).map((n, i) => (
        <i key={n} style={{ '--i': i } as CSSProperties}>
          {n}
        </i>
      ))}
    </span>
  )
}

/** So many letters stand on a line at its full size. */
const BIRD_LINE = 9

function Bird() {
  const b = birdSays()
  const longest = Math.max(1, ...(b?.text.split(' ') ?? []).map((w) => w.length))
  return (
    b && (
      <span className="sm-bird-at">
        <span key={b.id} className={`sm-bird${b.old ? ' old' : ''}`} style={{ '--fit': Math.min(b && b.text.length > 20 ? 0.8 : 1, BIRD_LINE / longest).toFixed(2) } as CSSProperties} data-bird>
          {b.text}
        </span>
      </span>
    )
  )
}

/** What the last press did: it is paid, or the money is not there. */
type Said = { what: 'paid' | 'short'; id: StuffId; n: number }

function useSaid(): Said | null {
  const [said, setSaid] = useState<Said | null>(null)
  useEffect(() => {
    let timer = 0
    let n = 0
    const stop = onEvents((ev) => {
      if (ev.type !== 'stuff/bought' && ev.type !== 'stuff/short') return
      setSaid({ what: ev.type === 'stuff/bought' ? 'paid' : 'short', id: ev.id, n: ++n })
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setSaid(null), 1500)
    })
    return () => {
      stop()
      window.clearTimeout(timer)
    }
  }, [])
  return said
}

/** Where on his chest the tag hangs, so that the thing itself is seen: from the side of the stream, in percent of him. */
const TAG_AT: Partial<Record<StuffId, number>> = { gong: 36, fish: 36, violin: 66, fog: 62, lamp: 40 }

function Tag({ s }: { s: GameState }) {
  const said = useSaid()
  const { trial } = s.stuff
  const id = said?.what === 'paid' ? said.id : trial?.id
  if (!id) return null
  const left = trial ? Math.max(0, 1 - trial.sec / STUFF.trialSec) : 0
  const { price } = GOODS[id]
  const paid = said?.what === 'paid'
  const short = said?.what === 'short'
  // Between a gong and everything else there is little room for a fish and his price.
  const beside = id === 'fish' && worn(s).includes('gong')
  return (
    <button
      key={id}
      type="button"
      className={`sm-tag${paid ? ' paid' : ''}${short ? ' short' : ''}${beside ? ' small' : ''}`}
      data-tag={id}
      style={{ '--at': `${beside ? 20 : (TAG_AT[id] ?? 50)}%` } as CSSProperties}
      data-keeps-keys
      tabIndex={-1}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={() => act({ type: 'stuff/buy' })}
    >
      <i className="hole" />
      <span>
        <small>{short ? `you have ${fmtMoney(s.money.balance)}` : 'Free trial'}</small>
        <i className="left" style={{ width: `${(left * 100).toFixed(1)}%` }} />
      </span>
      <b>{fmtMoney(price)}</b>
      <kbd className="sm-cap">{altCap('B')}</kbd>
      {paid && <em>SOLD</em>}
    </button>
  )
}

/** What he looked like on the day of the photograph. */
const PRINTED: PoseInput = {
  eyes: { openScreenLeft: 1, openScreenRight: 1, lookX: 0, lookY: 0 },
  brows: { raiseScreenLeft: 0.25, raiseScreenRight: 0.25, furrow: 0 },
  head: { yaw: 0, pitch: 0, roll: 0 },
  mouth: { open: 0, smile: 0.5, frown: 0 },
}
const NOTHING_ON: readonly StuffId[] = []

/** The one of cardboard: behind him, and in his place while he says nothing. */
function Board({ s }: { s: GameState }) {
  if (!worn(s).includes('cardboard')) return null
  const kind = s.stuff.acts.cardboard?.kind ?? ''
  return (
    <span className="sm-cardboard-at">
      <span className={`sm-cardboard ${kind}`} data-board={kind || 'behind'}>
        <YouFace cut edge="#b98548" at={0.6} pose={PRINTED} mood="neutral" wears={NOTHING_ON} label="Cardboard" />
      </span>
    </span>
  )
}

/** Fog, along the foot of the stream from where he sits; he stands before it. */
const PUFFS = Array.from({ length: 14 }, (_, i) => i)
function Fog({ s, front }: { s: GameState; front?: boolean }) {
  const a = s.stuff.acts.fog
  if (a?.kind !== 'blow' && (front || a?.kind !== 'cough')) return null
  return (
    <span key={a.at} className={`sm-fog ${a.kind}${front ? ' front' : ''}`} style={{ '--k': a.power.toFixed(2) } as CSSProperties} aria-hidden="true">
      {(front ? PUFFS.slice(0, 5) : PUFFS).map((i) => (
        <i key={i} style={{ '--i': i } as CSSProperties} />
      ))}
    </span>
  )
}

/** What stands behind his face. */
export function BehindFace({ s }: { s: GameState }) {
  return (
    <>
      <Fog s={s} />
      <Board s={s} />
    </>
  )
}

export function OnFace({ s, tag }: { s: GameState; tag: boolean }) {
  return (
    <>
      <Fog s={s} front />
      <Boom s={s} />
      <Notes s={s} />
      <Bird />
      {tag && <Tag s={s} />}
    </>
  )
}

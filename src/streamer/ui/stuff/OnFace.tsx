// What stands round his face because of what he wears: the parrot's words, and the price on a thing that is only on trial.
import { useEffect, useState } from 'react'
import { GOODS } from '../../content/stuff'
import { STUFF } from '../../sim/systems/stuff'
import type { StuffId } from '../../content/stuff'
import type { GameState } from '../../sim/types'
import { altCap } from '../KeyCap'
import { fmtMoney } from '../format'
import { act, onEvents } from '../store'
import { birdSays } from './bird'
import './stuff.css'

function Bird() {
  const b = birdSays()
  return (
    b && (
      <span key={b.id} className={`sm-bird${b.old ? ' old' : ''}`} data-bird>
        {b.text}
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

function Tag({ s }: { s: GameState }) {
  const said = useSaid()
  const { trial } = s.stuff
  const id = said?.what === 'paid' ? said.id : trial?.id
  if (!id) return null
  const left = trial ? Math.max(0, 1 - trial.sec / STUFF.trialSec) : 0
  const { price } = GOODS[id]
  const paid = said?.what === 'paid'
  const short = said?.what === 'short'
  return (
    <button
      key={id}
      type="button"
      className={`sm-tag${paid ? ' paid' : ''}${short ? ' short' : ''}`}
      data-tag={id}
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

export function OnFace({ s, tag }: { s: GameState; tag: boolean }) {
  return (
    <>
      <Bird />
      {tag && <Tag s={s} />}
    </>
  )
}

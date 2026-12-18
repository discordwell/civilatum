// The bench: the thinking time before each stream day (owner, brief 2026-12-14: "Before each streaming day you get
// time to think and you get to build your harness"). Untimed. Its centre is the harness builder (harness.md 8; look.md
// 12): straps of sleeves on a felt mat, the binder of cards, the gauges of what an arrangement will do, its spell word
// and yesterday's receipts. Around it: today's goal note, yesterday, the layout to go live with, the terminals, and
// every section other units add (SPEC 10). Every change is an action; the keys and the mouse send the same ones.
import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import type { CardKind } from '../../sim/systems/agents/types'
import { fmtInt, fmtMoney } from '../format'
import { Icon } from '../icons'
import { RunMenu } from '../screens/RunMenu'
import { GATES, useScreenKeys } from '../screens/useScreenKeys'
import { act, useGame } from '../store'
import { setTypingMode, useTypingMode } from '../windows/terminal/typing'
import { Card } from './Card'
import { speedLine, typingLine } from './levers'
import type { Setup } from './levers'
import { openingOf } from './opening'
import {
  Binder,
  GoalNote,
  Gauges,
  PacePanel,
  Rail,
  Receipts,
  RunGoal,
  Yesterday,
  openOnBench,
  pickOnBench,
  useGauges,
} from './Panels'
import { SECTIONS } from './sections'
import type { BenchSection } from './sections'
import { DryRun, Strap, TagKey } from './Strap'
import { BENCH_SWITCH_KEYS, benchKey, hasRing } from './view'
import type { BenchAt } from './view'
import './bench.css'

/** A card on its way from the binder or a sleeve: where it came from, where the pointer is, what it is over. */
interface Carry {
  card: CardKind
  from: number | null // a sleeve, -1 the head ring, null the binder
  x: number
  y: number
  moved: boolean
  over: number | null // a sleeve under the pointer
  binder: boolean // over the binder: a card from a sleeve goes back
}

/** Pointer coordinates on the 1440x900 board, which the Stage scales to fit the window. */
function onBoard(e: { clientX: number; clientY: number }): { x: number; y: number } {
  const root = document.querySelector('.sm-root')
  const r = root?.getBoundingClientRect()
  if (!r || r.width === 0) return { x: e.clientX, y: e.clientY }
  const k = r.width / 1440
  return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }
}

/** The sleeve or the binder under a point of the window. */
function under(clientX: number, clientY: number): { sleeve: number | null; binder: boolean } {
  const el = document.elementFromPoint(clientX, clientY)
  const sleeve = el?.closest('[data-sleeve]')?.getAttribute('data-sleeve')
  return { sleeve: sleeve === undefined || sleeve === null ? null : Number(sleeve), binder: !!el?.closest('[data-binder]') }
}

export function BenchScreen({ sections = SECTIONS }: { sections?: readonly BenchSection[] }) {
  const s = useGame()
  const mode = useTypingMode()
  const [at, setAt] = useState<BenchAt>({ harness: 0, sleeve: 0 })
  const [dry, setDry] = useState(0)
  const [asking, setAsking] = useState(false) // the run menu's New run question is open
  const [carry, setCarry] = useState<Carry | null>(null)
  // The desk as this bench opened, even after a reload: yesterday's pace was made with it, so a change made here shows
  // as today's (verify-teach-w3g-r2: reloaded after a lever, the bench took the lever's desk for yesterday's).
  const [from] = useState<Setup>(() => openingOf(s))
  const carryRef = useRef<Carry | null>(null)
  carryRef.current = carry
  const hs = s.agents.harnesses
  const hi = Math.min(at.harness, hs.length - 1)
  const h = hs[hi]!
  const harness = hi + 1
  const m = useGauges(s, h)

  const goLive = (): void => act({ type: 'clock/goLive' })
  const ready = useScreenKeys((e) => {
    const intent = benchKey(e.key, e.shiftKey, s, { harness: hi, sleeve: at.sleeve })
    if (!intent) return false
    switch (intent.do) {
      case 'goLive':
        goLive()
        break
      case 'at':
        setAt(intent.at)
        break
      case 'act':
        act(intent.action)
        break
      case 'dry':
        setDry((d) => d + 1)
        break
      case 'preset':
        pickOnBench(intent.slot)
        break
      case 'typing':
        setTypingMode(mode === 'type' ? 'mash' : 'type')
        break
      case 'terminals':
        openOnBench(intent.actions)
        break
    }
    return true
  }, GATES.bench)

  /** Put `card` where it was dropped or clicked: the head ring takes only the Conductor, a sleeve any other card. */
  const place = (card: CardKind, to: number, from: number | null): void => {
    if (to === -1) {
      if (card === 'conductor') act({ type: 'agents/head', harness, on: true })
      return
    }
    if (card === 'conductor') return
    act({ type: 'agents/slot', harness, slot: to, card })
    if (from !== null && from >= 0 && from !== to) act({ type: 'agents/slot', harness, slot: from, card: null })
    setAt({ harness: hi, sleeve: to })
  }
  /** A card taken off the strap and let go over the binder, or anywhere off the strap. */
  const unplace = (from: number): void => {
    if (from === -1) act({ type: 'agents/head', harness, on: false })
    else act({ type: 'agents/slot', harness, slot: from, card: null })
  }

  const grab = (e: ReactPointerEvent, card: CardKind, from: number | null): void => {
    if (e.button !== 0) return
    e.preventDefault()
    if (from !== null) setAt({ harness: hi, sleeve: from })
    setCarry({ card, from, ...onBoard(e), moved: false, over: null, binder: false })
  }

  // While a card is carried, the window's pointer moves it; letting go drops it.
  useEffect(() => {
    if (!carry) return
    const start = { x: carry.x, y: carry.y }
    const move = (e: PointerEvent): void => {
      const c = carryRef.current
      if (!c) return
      const p = onBoard(e)
      const moved = c.moved || Math.hypot(p.x - start.x, p.y - start.y) > 5
      const u = under(e.clientX, e.clientY)
      setCarry({ ...c, ...p, moved, over: u.sleeve, binder: u.binder })
    }
    const up = (e: PointerEvent): void => {
      const c = carryRef.current
      setCarry(null)
      if (!c) return
      const u = under(e.clientX, e.clientY)
      if (!c.moved) {
        // A click: a binder card goes into the sleeve the keys are on; a card on the strap only selects its sleeve.
        if (c.from === null) place(c.card, c.card === 'conductor' ? -1 : Math.max(0, at.sleeve), null)
        return
      }
      if (u.sleeve !== null) place(c.card, u.sleeve, c.from)
      else if (c.from !== null) unplace(c.from) // off the strap, onto the binder or the felt: out of its sleeve
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up, { once: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
    }
    // A new carry starts a new gesture; its moves update the same one.
  }, [carry === null, carry?.card, carry?.from])

  const pick = (sleeve: number): void => setAt({ harness: hi, sleeve })
  const sel = at.sleeve === -1 && !hasRing(s) ? 0 : at.sleeve

  return (
    <div className="sm-screen sm-bench-screen">
      <header className="bn-head">
        <div className="bn-day">
          <h1>Day {s.clock.day}</h1>
          <span>
            Before the stream · <b>{fmtMoney(s.money.balance)}</b> · {fmtInt(s.audience.fans)} fans
          </span>
        </div>
        <RunMenu day={s.clock.day} onAsking={setAsking} />
        {/* A tab per harness, once there are two to switch between (play-first10: day 1's lone COOK IT tab looked
            like a button and did nothing). */}
        {hs.length > 1 && (
          <nav className="bn-tabs" role="tablist" aria-label="Harnesses">
            {hs.map((x, i) => (
              <button
                key={i}
                role="tab"
                aria-selected={i === hi}
                className={i === hi ? 'on' : ''}
                onClick={() => setAt({ harness: i, sleeve: 0 })}
              >
                {x.spell}
              </button>
            ))}
          </nav>
        )}
        <span className="bn-gap" />
        {/* Each switch says what it does to speed and to money, under it (play-w3f: they said nothing). */}
        <div className="bn-lever">
          <div className="bn-seg" role="group" aria-label="Typing">
            <button className={mode === 'type' ? 'on' : ''} onClick={() => setTypingMode('type')}>
              Type
            </button>
            <button className={mode === 'mash' ? 'on' : ''} onClick={() => setTypingMode('mash')}>
              Mash
            </button>
            <kbd className="sm-key">{BENCH_SWITCH_KEYS.typing}</kbd>
          </div>
          <small>{typingLine()}</small>
        </div>
        <div className="bn-lever">
          <div className="bn-seg fast" role="group" aria-label="Speed">
            <button className={s.agents.fast ? 'on' : ''} onClick={() => act({ type: 'agents/fast', on: true })}>
              <Icon name="bolt" size={11} />
              Fast
            </button>
            <button className={s.agents.fast ? '' : 'on'} onClick={() => act({ type: 'agents/fast', on: false })}>
              Regular
            </button>
            <kbd className="sm-key">{BENCH_SWITCH_KEYS.fast}</kbd>
          </div>
          <small>{speedLine()}</small>
        </div>
        <button className="bn-golive" onClick={goLive} aria-disabled={!ready}>
          <span className="dot" />
          Go live
          {/* While New run asks, Enter answers it ("Start over"), so only that button shows the key. */}
          {!asking && <kbd className="sm-key">↵</kbd>}
        </button>
      </header>

      <aside className="bn-left">
        <GoalNote s={s} />
        <RunGoal s={s} />
        <PacePanel s={s} from={from} />
        <Yesterday s={s} />
      </aside>

      <main className="bn-mat" aria-label={`Harness: ${h.spell}`}>
        <Strap
          s={s}
          h={h}
          index={hi}
          sel={sel}
          over={carry?.moved ? carry.over : null}
          dry={dry}
          onPick={pick}
          onGrab={(e, card, from) => grab(e, card, from)}
        />
        <Gauges s={s} h={h} m={m} />
        <Receipts s={s} index={hi} />
        <TagKey s={s} h={h} />
        <DryRun h={h} dry={dry} fast={s.agents.fast} g={m.g} onRun={() => setDry((d) => d + 1)} />
        <p className="bn-keys">
          <kbd className="sm-key">←→</kbd> sleeve <kbd className="sm-key">↑↓</kbd> card <kbd className="sm-key">⌫</kbd>
          empty <kbd className="sm-key">Tab</kbd> strap <kbd className="sm-key">D</kbd> dry run
        </p>
      </main>

      <Rail s={s} sections={sections} />
      <Binder s={s} onGrab={(e, card) => grab(e, card, null)} />

      {carry?.moved && (
        <div className="bn-carried" style={{ left: carry.x, top: carry.y }}>
          <Card card={carry.card} size="small" />
        </div>
      )}
    </div>
  )
}

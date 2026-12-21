// One harness on the felt (look.md 12; harness.md 3, 5 and 8): black webbing with orange stitching, a clear vinyl sleeve
// per slot joined by steel rings, the head ring at the left end once the strap has one, and the spell word on a tag. A
// Swarm's sleeve fans the card after it; each card says what the order makes of it (planned, tired, three of it), or
// that it does nothing there. A dry run lights the sleeves in turn as one job would run.
import { useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import { AGENTS, SPELLS, SPELL_PRESETS, STRAPS, compile, stageBanner } from '../../sim/systems/agents'
import type { Gauges as GaugeReadout } from '../../sim/systems/agents/measure'
import type { CardKind, Harness, SlotCard, SpellWord } from '../../sim/systems/agents/types'
import type { GameState } from '../../sim/types'
import { act } from '../store'
import { Card } from './Card'
import { cardLine } from './levers'
import { hasRing, jobTime, sleeves, tagNotes } from './view'
import type { Sleeve } from './view'

/** What a card's order makes of it, on tags under its name. */
function tagsOf(sl: Sleeve, after: Sleeve | undefined): string[] {
  const st = sl.stage
  const out: string[] = []
  if (sl.card === 'swarm') {
    const next = after?.stage
    if (next) out.push(`Next ×${next.agents}`)
    return out
  }
  if (!st) return out
  if (st.agents > 1) out.push(`×${st.agents}`)
  if (st.kind === 'build' && st.planned) out.push('Planned')
  if (st.kind === 'build' && st.tired > 0) out.push(st.tired > 1 ? `Tired ×${st.tired}` : 'Tired')
  return out
}

const INITIAL: Record<SlotCard, string> = { builder: 'B', planner: 'P', tester: 'T', judge: 'J', swarm: 'S' }

/** A spell's recipe in initials: COOK IT is "P S B T B". */
const recipe = (spell: SpellWord): string =>
  `${SPELL_PRESETS[spell].head ? 'C/' : ''}${SPELL_PRESETS[spell].cards.map((c) => INITIAL[c]).join(' ')}`

/** The spell word's tag: a menu saves this strap under another of his words, or fills it from a word's recipe. */
function SpellTag({ s, h, index }: { s: GameState; h: Harness; index: number }) {
  const [open, setOpen] = useState(false)
  const taken = (w: SpellWord): number => s.agents.harnesses.findIndex((x, i) => i !== index && x.spell === w)
  return (
    <div className="bn-tag-wrap">
      <button className="bn-tag" onClick={() => setOpen(!open)} aria-expanded={open} title="Save this strap as a spell">
        <span className="bn-tag-hole" />
        {h.spell}
      </button>
      {open && (
        <div className="bn-menu" role="menu">
          <h3>Save as</h3>
          {SPELLS.map((w) => {
            const by = taken(w)
            return (
              <button
                key={w}
                role="menuitem"
                disabled={by >= 0}
                className={w === h.spell ? 'on' : ''}
                onClick={() => {
                  act({ type: 'agents/spell', harness: index + 1, spell: w })
                  setOpen(false)
                }}
              >
                <b>{w}</b>
                <small>{by >= 0 ? `strap ${by + 1}` : recipe(w)}</small>
              </button>
            )
          })}
          <button
            className="bn-menu-fill"
            onClick={() => {
              // A Conductor on the head ring stays there: COOK IT's recipe leaves the ring empty (fix-bench-w3o-r2).
              const ring = h.head
              act({ type: 'agents/spell', harness: index + 1, spell: h.spell, preset: true })
              if (ring) act({ type: 'agents/head', harness: index + 1, on: true })
              setOpen(false)
            }}
          >
            Fill with the {h.spell} recipe
          </button>
        </div>
      )}
    </div>
  )
}

/** A dry run's timing per sleeve, over three seconds: when each lights and for how long (harness.md 8). */
export function dryTimes(h: Harness): ({ at: number; dur: number } | null)[] {
  const sl = sleeves(h)
  const total = sl.reduce((a, x) => a + (x.stage?.sec ?? 0), 0) || 1
  let t = 0
  const times = sl.map((x) => {
    if (!x.stage) return null
    const at = (3 * t) / total
    t += x.stage.sec
    return { at, dur: (3 * x.stage.sec) / total }
  })
  // A Swarm lights with the card it multiplies.
  return times.map((x, i) => x ?? (sl[i]!.card === 'swarm' ? (times.slice(i + 1).find((y) => y) ?? null) : null))
}

/** The width the mat gives the strap, in board pixels (bench.css: .bn-mat). */
const MAT_WIDTH = 780

export interface StrapProps {
  s: GameState
  h: Harness
  index: number
  sel: number | null // the sleeve the keys are on, -1 the head ring; null when the keys are on another strap
  over: number | null // the sleeve a dragged card would land in
  dry: number // a new number plays the dry run again
  onPick(sleeve: number): void
  onGrab(e: ReactPointerEvent, card: CardKind, from: number): void
}

export function Strap({ s, h, index, sel, over, dry, onPick, onGrab }: StrapProps) {
  const sl = sleeves(h)
  const ring = hasRing(s)
  const times = dry > 0 ? dryTimes(h) : []
  // Five sleeves and more take the binder's small cards; whatever still overflows the mat draws smaller, whole.
  const compact = h.slots.length >= 5
  // The head ring and its gap to the first sleeve (bench.css .bn-headring), each sleeve, and the rings between them.
  const needed = (ring ? 130 : 0) + h.slots.length * (compact ? 124 : 162) + (h.slots.length - 1) * 22
  const zoom = Math.min(1, MAT_WIDTH / needed)
  return (
    <div className={`bn-rig${compact ? ' compact' : ''}`} style={{ zoom } as CSSProperties} data-slots={h.slots.length}>
      <div className="bn-webbing" />
      <SpellTag s={s} h={h} index={index} />
      <div className="bn-sleeves">
        {ring && (
          <div
            className={`bn-headring${h.head ? ' on' : ''}${sel === -1 ? ' sel' : ''}${over === -1 ? ' over' : ''}`}
            data-sleeve={-1}
            onPointerDown={(e) => (h.head ? onGrab(e, 'conductor', -1) : onPick(-1))}
          >
            <span className="bn-ring big" />
            {h.head ? (
              <>
                <Card card="conductor" size="small" className="bn-hung" />
                <span className="bn-does">{cardLine('conductor', s, h)}</span>
              </>
            ) : (
              <span className="bn-head-empty">{s.agents.cards.includes('conductor') ? 'Conductor' : 'Head ring'}</span>
            )}
          </div>
        )}
        {sl.map((x, i) => {
          const time = times[i]
          const fan = x.stage && x.stage.agents > 1 ? Math.min(3, x.stage.agents) : 1
          return (
            <div key={`${i}-${dry}`} className="bn-slot-wrap">
              {i > 0 && <span className="bn-ring" />}
              <div
                className={`bn-sleeve${x.card ? '' : ' empty'}${sel === i ? ' sel' : ''}${over === i ? ' over' : ''}${
                  time ? ' dry' : ''
                }${x.note ? ' idle' : ''}`}
                data-sleeve={i}
                style={time ? ({ '--at': `${time.at}s`, '--dur': `${time.dur}s` } as CSSProperties) : undefined}
                onPointerDown={(e) => (x.card ? onGrab(e, x.card, i) : onPick(i))}
              >
                {x.card ? (
                  <>
                    {fan > 1 && <span className="bn-clip" />}
                    {Array.from({ length: fan }, (_, k) => (
                      <Card
                        key={k}
                        card={x.card!}
                        size={compact ? 'small' : 'big'}
                        className={fan > 1 ? `fan f${k + 1} of${fan}` : ''}
                        tags={
                          k === fan - 1
                            ? tagsOf(x, sl.slice(i + 1).find((y) => y.card)).map((t) => <i key={t}>{t}</i>)
                            : undefined
                        }
                      />
                    ))}
                    {x.note && <span className="bn-note">{x.note}</span>}
                    {/* What the card does to speed and money, with the sim's numbers (play-w3f). */}
                    <span className="bn-does">{cardLine(x.card, s, h)}</span>
                  </>
                ) : (
                  <span className="bn-slot">Empty</span>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <span className="bn-strap-name">{STRAPS[s.agents.strap].name}</span>
    </div>
  )
}

/** What the tags on this strap's cards mean, when it shows any. */
export function TagKey({ s, h }: { s: GameState; h: Harness }) {
  const notes = tagNotes(s, h)
  if (notes.length === 0) return null
  return (
    <ul className="bn-tagkey" aria-label="What the tags mean">
      {notes.map((n) => (
        <li key={n.tag}>
          <i>{n.tag}</i> {n.says}
        </li>
      ))}
    </ul>
  )
}

interface DryRunProps {
  h: Harness
  dry: number
  fast: boolean
  g: GaugeReadout // the measured job: its waits, points and cost
  onRun(): void
}

/**
 * The dry run's console (harness.md 8: "It teaches order without words"): the stage banners print as their sleeves
 * light, then what the job averages waiting, then the receipt the measured job would print, whose seconds are the sum
 * of the ones above it. A click or D plays it again (play-w3d: it looked like a button and only the key ran it).
 */
export function DryRun({ h, dry, fast, g, onRun }: DryRunProps) {
  const stages = compile(h)
  if (dry === 0 || stages.length === 0)
    return (
      <button type="button" className="bn-dry idle" onClick={onRun} disabled={stages.length === 0}>
        <kbd className="sm-key">D</kbd>
        <span>Dry run</span>
      </button>
    )
  const time = jobTime(h, g, fast)
  const waits: [string, string, number][] = [
    // The seconds a job averages waiting on your answer to its Allow? (play-first10: "+ Y/N ~10 s" said nothing).
    ['your Allow?', `~${time.ask}`, time.ask],
    ['redo', `~${time.redo}`, time.redo],
    ['next ticket', String(time.gap), time.gap],
  ]
  const total = stages.reduce((a, st) => a + st.sec, 0)
  let t = 0
  return (
    <button type="button" className="bn-dry" key={dry} aria-live="polite" onClick={onRun} title="Run it again">
      {stages.map((st, i) => {
        const at = (3 * t) / total
        t += st.sec
        return (
          <span key={i} style={{ '--at': `${at}s` } as CSSProperties}>
            {stageBanner(stages, i, st.agents)}
            <small>{` ${time.stages[i]} s`}</small>
          </span>
        )
      })}
      {waits
        .filter(([, , sec]) => sec > 0)
        .map(([what, sec]) => (
          <span key={what} className="wait" style={{ '--at': '3s' } as CSSProperties}>
            {`+ ${what}`}
            <small>{` ${sec} s`}</small>
          </span>
        ))}
      <span className="done" style={{ '--at': '3s' } as CSSProperties}>
        {`${h.spell} done ${time.total} s · +${Math.round(g.points)} · $${Math.round(g.points * g.costPerPoint)}`}
      </span>
    </button>
  )
}

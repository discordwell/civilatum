// The Research tab on the home laptop: the incremental half of the game. Upgrades sit on a shelf, research in
// progress pinned first. Starting one costs money; finishing it takes your clicks (keys 1-3 step the projects in
// research) and an agent's output. The sim owns every rule; this only reads state and sends actions.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { UPGRADES } from '../../../content/upgrades'
import { TIERS } from '../../../content/tiers'
import type { Agent, GameState, Research, UpgradeDef } from '../../../sim/types'
import { fmtMoney } from '../../../sim/util'
import { sfx } from '../../audio'
import { Badge, Button, Kbd, Meter, SegmentedMeter, StatusPill, WorldScope, cx } from '../../kit'
import { act, useGame } from '../../store'
import { stepResearch } from '../agents/hands'
import { statusView } from '../agents/model'
import { stepLabel } from './copy'
import {
  CATEGORIES,
  MAX_ACTIVE,
  STEP_COOLDOWN_SEC,
  canAssign,
  categoryLabel,
  isOnResearch,
  researchLeft,
  researchNeeds,
  researchShelf,
  startableCount,
  upgradeDef,
  whatChanged,
} from './researchModel'
import type { Card, CardState, CategoryFilter } from './researchModel'
import './ResearchTab.css'

const CELEBRATE_MS = 3400
const STARTED_MS = 1100

export function ResearchTab() {
  const s = useGame()
  const [filter, setFilter] = useState<CategoryFilter>('all')
  const juice = useResearchJuice(s)
  const shelf = useWheelToScrollX<HTMLDivElement>()

  // Digits step the projects in research: the home laptop's one key router (agents/homeKeys.ts) sends them here
  // while this tab is open and no decision card is up.

  useEffect(() => {
    shelf.current?.scrollTo({ left: 0 })
  }, [filter, shelf])

  const pick = (f: CategoryFilter) => {
    sfx('click', 'home')
    setFilter(f)
  }

  const { cards: all, elsewhere } = researchShelf(s, filter)
  const cards = all.filter((c) => !juice.done.includes(c.def.id))
  const done = juice.done.map((id) => upgradeDef(id)).filter((d): d is UpgradeDef => !!d)
  const firstOwned = cards.findIndex((c) => c.state.kind === 'owned')
  const firstShop = cards.findIndex((c) => c.state.kind !== 'researching')
  const present = CATEGORIES.filter((c) => UPGRADES.some((u) => u.category === c.id))
  const active = s.upgrades.active.length

  return (
    <WorldScope world="dev" fill>
      <div className="rt">
        <div className="rt-bar">
          <div className="rt-filters" role="group" aria-label="Research categories">
            <FilterChip id="all" label="All" value={filter} onPick={pick} count={startableCount(s, 'all')} />
            {present.map((c) => (
              <FilterChip key={c.id} id={c.id} label={c.label} value={filter} onPick={pick} count={startableCount(s, c.id)} />
            ))}
          </div>
          <div className="rt-slots" aria-label={`${active} of ${MAX_ACTIVE} research slots in use`}>
            <span className="rt-pips" aria-hidden="true">
              {Array.from({ length: MAX_ACTIVE }, (_, i) => (
                <i key={i} className={cx(i < active && 'rt-pip-on')} />
              ))}
            </span>
            <span>
              {active} of {MAX_ACTIVE} in research
            </span>
            {active > 0 && (
              <span className="rt-keys">
                <Kbd k="1" size="sm" />
                {active > 1 && (
                  <>
                    to
                    <Kbd k={String(active)} size="sm" />
                  </>
                )}
                does the next step
              </span>
            )}
          </div>
        </div>

        <div className="rt-shelf" ref={shelf}>
          {done.map((def) => (
            <DoneCard key={def.id} s={s} def={def} />
          ))}
          {cards.map((c, i) => (
            <ShelfItem key={c.def.id} s={s} card={c} started={juice.started.includes(c.def.id)} ownedDivider={i === firstOwned}>
              {i === firstShop && elsewhere.length > 0 && <Elsewhere defs={elsewhere} onShowAll={() => pick('all')} />}
            </ShelfItem>
          ))}
          {firstShop < 0 && elsewhere.length > 0 && <Elsewhere defs={elsewhere} onShowAll={() => pick('all')} />}
          {cards.length + done.length === 0 && elsewhere.length === 0 && <EmptyShelf filter={filter} />}
        </div>
      </div>
    </WorldScope>
  )
}

function FilterChip({ id, label, value, onPick, count }: { id: CategoryFilter; label: string; value: CategoryFilter; onPick: (f: CategoryFilter) => void; count: number }) {
  return (
    <Button size="sm" active={value === id} className={cx('rt-chip', id !== 'all' && `rt-cat-${id}`)} onClick={() => onPick(id)}>
      {id !== 'all' && <i className="rt-dot" aria-hidden="true" />}
      {label}
      <Badge tone="good">{count}</Badge>
    </Button>
  )
}

function ShelfItem({ s, card, started, ownedDivider, children }: { s: GameState; card: Card; started: boolean; ownedDivider: boolean; children?: ReactNode }) {
  const { def, state } = card
  if (state.kind === 'researching') return <ActiveCard s={s} def={def} research={state.research} slot={state.slot} started={started} />
  return (
    <>
      {children}
      {state.kind === 'owned' ? <OwnedCard def={def} divider={ownedDivider} /> : <ShopCard s={s} def={def} state={state} />}
    </>
  )
}

/** What a category filter would otherwise hide: upgrades you can start right now. */
function Elsewhere({ defs, onShowAll }: { defs: UpgradeDef[]; onShowAll: () => void }) {
  return (
    <aside className="rt-card rt-elsewhere" aria-label="You can also start">
      <header className="rt-top">
        <span className="rt-catname">Also startable</span>
        <Badge tone="good">{defs.length}</Badge>
      </header>
      <ul>
        {defs.slice(0, 4).map((d) => (
          <li key={d.id} className={`rt-cat-${d.category}`}>
            <i className="rt-dot" aria-hidden="true" />
            <span>{d.name}</span>
            <b>{fmtMoney(d.cost)}</b>
          </li>
        ))}
        {defs.length > 4 && <li className="rt-else-more">and {defs.length - 4} more</li>}
      </ul>
      <Button size="sm" block onClick={onShowAll}>
        Show all
      </Button>
    </aside>
  )
}

// ---------- a project you have not started ----------

function ShopCard({ s, def, state }: { s: GameState; def: UpgradeDef; state: CardState }) {
  const locked = state.kind === 'tierLocked' || state.kind === 'needs'
  return (
    <article className={cx('rt-card', `rt-cat-${def.category}`, locked && 'rt-locked', `rt-${state.kind}`)} aria-label={def.name}>
      <div className="rt-dim">
        <header className="rt-top">
          <span className="rt-catname">{categoryLabel(def.category)}</span>
          <span className={cx('rt-cost', state.kind === 'unaffordable' && 'rt-cost-short')}>{fmtMoney(def.cost)}</span>
        </header>
        <h3 className="rt-name">{def.name}</h3>
        <p className="rt-flavor">{def.flavor}</p>
        <p className="rt-fx">{def.effect}</p>
        <div className="rt-bars">
          <span>You</span>
          <SegmentedMeter segments={def.humanSteps} filled={0} tone="warn" size="sm" label="Your steps" />
          <span className="rt-v">{def.humanSteps} steps</span>
          <span>Agent</span>
          <Meter value={0} tone="good" size="sm" label="Agent work" />
          <span className="rt-v">{def.agentWork} units</span>
        </div>
        <BuyButton def={def} state={state} />
      </div>
      {state.kind === 'tierLocked' && (
        <div className="rt-lock">
          <b>{TIERS[state.tier]?.era ?? `Tier ${state.tier}`}</b>
          Unlocks when Civilatum reaches {TIERS[state.tier]?.name ?? `tier ${state.tier}`}
        </div>
      )}
      {state.kind === 'needs' && (
        <div className="rt-lock">
          <b>Needs {state.missing.map((m) => m.name).join(' + ')}</b>
          {state.missing.some((m) => s.upgrades.active.some((r) => r.id === m.id)) ? 'Already in research. Finish it first.' : 'Research that first.'}
        </div>
      )}
    </article>
  )
}

function BuyButton({ def, state }: { def: UpgradeDef; state: CardState }) {
  switch (state.kind) {
    case 'available':
      return (
        <Button
          variant="primary"
          block
          className="rt-act"
          onClick={() => {
            sfx('click', 'home')
            act({ type: 'upgrades/buy', id: def.id })
          }}
        >
          Start research
        </Button>
      )
    case 'queueFull':
      return (
        <Button block disabled className="rt-act">
          {MAX_ACTIVE} in research. Finish one.
        </Button>
      )
    case 'unaffordable':
      return (
        <Button block disabled className="rt-act">
          {fmtMoney(state.short)} short
        </Button>
      )
    default:
      return (
        <Button block disabled className="rt-act">
          Locked
        </Button>
      )
  }
}

// ---------- a project in research ----------

function ActiveCard({ s, def, research, slot, started }: { s: GameState; def: UpgradeDef; research: Research; slot: number; started: boolean }) {
  const left = researchLeft(research)
  const [picking, setPicking] = useState(false)
  const pops = usePlusOnes(research.humanDone)
  const cd = Math.min(1, Math.max(0, research.cooldown / STEP_COOLDOWN_SEC))
  const needs = researchNeeds(s, research)
  const noAgent = needs.some((n) => n.kind === 'agent')
  const openPicker = (on: boolean) => {
    sfx(on ? 'open' : 'close', 'home')
    setPicking(on)
  }

  return (
    <article
      className={cx('rt-card', 'rt-active', `rt-cat-${def.category}`, started && 'rt-started', noAgent && 'rt-noagent', left.agent > 0 && left.human <= 0 && 'rt-waiting')}
      aria-label={`${def.name}, in research`}
    >
      <header className="rt-top">
        <Kbd k={String(slot + 1)} size="sm" />
        <StatusPill tone={noAgent ? 'warn' : 'good'} pulse={left.human > 0 || noAgent}>
          in research
        </StatusPill>
      </header>
      <h3 className="rt-name">{def.name}</h3>
      <p className="rt-fx">{def.effect}</p>
      <div className="rt-bars">
        <span>You</span>
        <SegmentedMeter segments={def.humanSteps} filled={Math.min(research.humanDone, def.humanSteps)} tone="warn" size="sm" label="Your steps" />
        <span className="rt-v">
          {Math.min(research.humanDone, def.humanSteps)}/{def.humanSteps}
        </span>
        <span>Agent</span>
        <Meter value={def.agentWork > 0 ? research.agentDone / def.agentWork : 1} tone="good" size="sm" label="Agent work" />
        <span className="rt-v">
          {Math.floor(Math.min(research.agentDone, def.agentWork))}/{def.agentWork}
        </span>
      </div>

      <NeedsLine s={s} def={def} research={research} onPick={() => openPicker(true)} />

      <div className="rt-stepwrap">
        {left.human > 0 ? (
          <>
            <Button
              variant="primary"
              size="lg"
              block
              keyHint={String(slot + 1)}
              className={cx('rt-step', cd > 0 && 'rt-cooling')}
              aria-disabled={cd > 0}
              onClick={() => stepResearch(research)}
            >
              <span className="rt-step-cd" style={{ '--cd': cd } as CSSProperties} aria-hidden="true" />
              Do the next step
            </Button>
            <span className="rt-next">next: {stepLabel(def.id, research.humanDone)}</span>
          </>
        ) : (
          <div className="rt-yourpart">
            <b>Your part is done.</b> {left.agent > 0 ? 'The rest is agent work.' : 'Wrapping up.'}
          </div>
        )}
        {pops.map((p) => (
          <span key={p} className="rt-plus" aria-hidden="true">
            +1
          </span>
        ))}
      </div>

      {picking && <AgentPicker s={s} def={def} onClose={() => openPicker(false)} />}
    </article>
  )
}

/**
 * What the research still needs, in plain words. "Needs an agent" is the loudest thing on the card: a new player
 * clicks the steps, never points an agent at it, and waits forever.
 */
function NeedsLine({ s, def, research, onPick }: { s: GameState; def: UpgradeDef; research: Research; onPick: () => void }) {
  const left = researchLeft(research)
  const vis = s.mods.agentVisibility
  const on = s.agents.list.filter((a) => isOnResearch(a, def.id))
  const quick = s.agents.list.filter((a) => !isOnResearch(a, def.id) && canAssign(a.status)).sort((a, b) => quickRank(a) - quickRank(b))[0]
  const assign = (a: Agent) => {
    sfx('click', 'home')
    act({ type: 'agents/setTarget', agentId: a.id, target: { kind: 'upgrade', id: def.id } })
  }
  if (left.agent <= 0) return <div className="rt-need rt-need-done">Agent work done</div>
  if (on.length === 0) {
    return (
      <div className="rt-need rt-need-agent" role="status">
        <b>Needs an agent</b>
        {quick ? (
          <Button size="sm" variant="warn" className="rt-quick" title={`Point ${quick.name} at ${def.name}`} onClick={() => assign(quick)}>
            + {quick.name}
          </Button>
        ) : (
          <span className="rt-need-why">{s.agents.list.length === 0 ? 'start one on Terminals' : 'none free right now'}</span>
        )}
        {s.agents.list.length > 0 && (
          <Button size="sm" className="rt-pickbtn" onClick={onPick} title="Choose which agents work on this">
            Agents…
          </Button>
        )}
      </div>
    )
  }
  const first = on[0]!
  return (
    <div className="rt-need rt-need-on">
      <span className="rt-agent rt-agent-on" title={agentDetail(first, vis)}>
        {vis >= 1 && <i className={cx('rt-sdot', `k-tone-${statusView(first).tone}`)} aria-hidden="true" />}
        {first.name}
      </span>
      {on.length > 1 && <span className="rt-more">+{on.length - 1}</span>}
      <span className={cx('rt-need-what', vis <= 0 && 'rt-pick-raw')}>{vis <= 0 ? lastLine(first) || 'on it' : statusView(first).label}</span>
      <Button size="sm" className="rt-pickbtn" onClick={onPick} title="Choose which agents work on this">
        Agents…
      </Button>
    </div>
  )
}

// Idle agents first (they are doing nothing), then ones working on the game, then ones on other research.
function quickRank(a: Agent): number {
  if (a.status === 'idle') return 0
  if (a.target.kind === 'game') return 1
  if (a.target.kind === 'refactor') return 2
  return 3
}

function lastLine(a: Agent): string {
  return a.lines[a.lines.length - 1]?.text ?? ''
}

/** What you can tell about an agent without reading its terminal depends on the visibility research. */
function agentDetail(a: Agent, vis: number): string {
  if (vis <= 0) return lastLine(a) || '(no output yet)'
  return statusView(a).label
}

function targetWord(a: Agent, selfId: string): string {
  const t = a.target
  if (t.kind === 'game') return 'game'
  if (t.kind === 'refactor') return 'refactor'
  if (t.id === selfId) return 'on it'
  return upgradeDef(t.id)?.name ?? 'research'
}

function AgentPicker({ s, def, onClose }: { s: GameState; def: UpgradeDef; onClose: () => void }) {
  const vis = s.mods.agentVisibility
  return (
    <div className="rt-picker" role="dialog" aria-label={`Choose agents for ${def.name}`}>
      <header className="rt-picker-head">
        <span>
          Point agents at <b>{def.name}</b>
        </span>
        <Button size="sm" onClick={onClose}>
          Done
        </Button>
      </header>
      <div className="rt-picker-list">
        {s.agents.list.map((a) => {
          const on = isOnResearch(a, def.id)
          const ok = on || canAssign(a.status)
          return (
            <button
              key={a.id}
              type="button"
              className={cx('rt-pick', on && 'rt-pick-on')}
              disabled={!ok}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                sfx('click', 'home')
                act({ type: 'agents/setTarget', agentId: a.id, target: on ? { kind: 'game' } : { kind: 'upgrade', id: def.id } })
              }}
              title={on ? `Send ${a.name} back to the game` : `Point ${a.name} at ${def.name}`}
            >
              <span className="rt-pick-name">
                {vis >= 1 && <i className={cx('rt-sdot', `k-tone-${statusView(a).tone}`)} aria-hidden="true" />}
                {a.name}
                <em>{targetWord(a, def.id)}</em>
              </span>
              <span className={cx('rt-pick-detail', vis <= 0 && 'rt-pick-raw')}>{agentDetail(a, vis)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ---------- finished ----------

/** The moment a research lands: a stamp, the effect, and the numbers it moved. */
function DoneCard({ s, def }: { s: GameState; def: UpgradeDef }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps -- what changed is fixed the moment it lands
  const changes = useMemo(() => whatChanged(s, def), [def])
  return (
    <article className={cx('rt-card', 'rt-active', 'rt-celebrate', `rt-cat-${def.category}`)} aria-live="polite" aria-label={`${def.name} researched`}>
      <header className="rt-top">
        <StatusPill tone="good">yours now</StatusPill>
      </header>
      <h3 className="rt-name">{def.name}</h3>
      <div className="rt-stamp" aria-hidden="true">
        Researched!
      </div>
      <p className="rt-fx rt-fx-big">{def.effect}</p>
      {changes.length > 0 && (
        <ul className="rt-changes">
          {changes.slice(0, 3).map((c, i) => (
            <li key={c.label} style={{ '--i': i } as CSSProperties}>
              <span>{c.label}</span>
              {c.from !== null && <s>{c.from}</s>}
              <b>{c.to}</b>
            </li>
          ))}
        </ul>
      )}
      <span className="rt-burst" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <i key={i} style={{ '--i': i } as CSSProperties} />
        ))}
      </span>
    </article>
  )
}

function OwnedCard({ def, divider }: { def: UpgradeDef; divider: boolean }) {
  return (
    <>
      {divider && (
        <div className="rt-divider" aria-hidden="true">
          <span>Yours</span>
        </div>
      )}
      <article className={cx('rt-card', 'rt-owned', `rt-cat-${def.category}`)} aria-label={`${def.name}, owned`}>
        <header className="rt-top">
          <span className="rt-catname">{categoryLabel(def.category)}</span>
          <span className="rt-check" aria-hidden="true">
            ✓
          </span>
        </header>
        <h3 className="rt-name">{def.name}</h3>
        <p className="rt-fx">{def.effect}</p>
      </article>
    </>
  )
}

function EmptyShelf({ filter }: { filter: CategoryFilter }) {
  const first = UPGRADES.filter((u) => filter === 'all' || u.category === filter).sort((a, b) => a.tier - b.tier)[0]
  return (
    <div className="rt-empty">
      {first ? (
        <>
          <b>Nothing to research here yet.</b> The first one unlocks in the {TIERS[first.tier]?.era ?? `tier ${first.tier}`}.
        </>
      ) : (
        <>
          <b>No research in {filter === 'all' ? 'the lab' : categoryLabel(filter)}.</b> Try another category.
        </>
      )}
    </div>
  )
}

// ---------- juice ----------

// Research finished today that you have already watched land, per game (the upgrades slice is new each run).
// Module scope, so a research an agent finished while this tab was closed still gets its moment when you open it.
const celebrated = new WeakMap<object, Set<string>>()

/** Research that just finished (celebrate in place, even if it finished while the tab was closed) and research
 *  that just started (a pop). */
function useResearchJuice(s: GameState): { done: string[]; started: string[] } {
  const prev = useRef<string[]>(s.upgrades.active.map((r) => r.id))
  const [done, setDone] = useState<string[]>([])
  const [started, setStarted] = useState<string[]>([])
  const timers = useRef(new Set<number>())
  const activeKey = s.upgrades.active.map((r) => r.id).join(',')
  const doneKey = s.upgrades.doneToday.join(',')

  const later = (ms: number, fn: () => void) => {
    const t = window.setTimeout(() => {
      timers.current.delete(t)
      fn()
    }, ms)
    timers.current.add(t)
  }

  useEffect(() => {
    let seen = celebrated.get(s.upgrades)
    if (!seen) celebrated.set(s.upgrades, (seen = new Set()))
    const finished = s.upgrades.doneToday.filter((id) => !seen.has(id) && s.upgrades.owned.includes(id))
    if (finished.length === 0) return
    for (const id of finished) seen.add(id)
    setDone((d) => [...d.filter((x) => !finished.includes(x)), ...finished])
    later(CELEBRATE_MS, () => setDone((d) => d.filter((x) => !finished.includes(x))))
    // doneKey stands for the list this reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneKey])

  useEffect(() => {
    const now = s.upgrades.active.map((r) => r.id)
    const fresh = now.filter((id) => !prev.current.includes(id))
    prev.current = now
    if (fresh.length === 0) return
    setStarted((d) => [...d, ...fresh])
    later(STARTED_MS, () => setStarted((d) => d.filter((x) => !fresh.includes(x))))
    // activeKey stands for the list this reads.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeKey])

  useEffect(() => {
    const t = timers.current
    return () => {
      for (const id of t) window.clearTimeout(id)
    }
  }, [])
  return { done, started }
}

/** One "+1" per step you take, each floating off for 700 ms. */
function usePlusOnes(count: number): number[] {
  const prev = useRef(count)
  const [pops, setPops] = useState<number[]>([])
  const timers = useRef(new Set<number>())
  useEffect(() => {
    const grew = count > prev.current
    prev.current = count
    if (!grew) return
    setPops((p) => [...p.slice(-2), count])
    const t = window.setTimeout(() => {
      timers.current.delete(t)
      setPops((p) => p.filter((x) => x !== count))
    }, 700)
    timers.current.add(t)
  }, [count])
  useEffect(() => {
    const t = timers.current
    return () => {
      for (const id of t) window.clearTimeout(id)
    }
  }, [])
  return pops
}

/** A horizontal shelf that a normal mouse wheel scrolls sideways. */
function useWheelToScrollX<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return
      if ((e.target as Element).closest('.rt-picker-list')) return
      if (el.scrollWidth <= el.clientWidth) return
      el.scrollLeft += e.deltaY
      e.preventDefault()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])
  return ref
}

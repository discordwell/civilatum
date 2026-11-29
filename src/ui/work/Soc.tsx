// Watchfloor SOC Console: the breach meter with its stage, the attacker, the sixteen systems with their contain
// and restore buttons, and the alert log. Before the hackers arrive it is a smug wall of green. Every word on a
// button, every stage name and every window comes from the incident unit (sim/systems/incident).
import type { CSSProperties } from 'react'
import { INCIDENT_TUNING as T, containingLabel, nodeAction, stageName } from '../../sim/systems/incident'
import type { GameState, NodeState, SystemNode } from '../../sim/types'
import { fmtClock, isWorkHours } from '../../sim/util'
import { Button, GovWindow, Meter, cx, fmtTimer } from '../kit'
import type { MeterMark } from '../kit'
import { dateOf } from './Chrome'
import { NOMINAL, SOC_APP, SOC_QUIET } from './copy'
import type { Pop } from './memory'
import { PopTag } from './PopTag'
import { pickBy } from './model'
import type { Next } from './model'
import './Soc.css'

interface SocProps {
  s: GameState
  rate: number // breach points per in-game hour (useBreachRate)
  raised: boolean
  next: Next
  pops: ReadonlyMap<string, Pop>
  onContain: (node: SystemNode) => void
  onRestore: (node: SystemNode) => void
}

// The meter's marks: a tick at every stage, the one where the press finds out named, and the end.
const MARKS: MeterMark[] = [
  ...Array.from({ length: T.maxStage }, (_, i) => {
    const stage = i + 1
    return { at: (stage * T.breachPerStage) / 100, label: stage === T.publicStage ? 'Press finds out' : undefined, side: 'left' as const }
  }),
  { at: 0.995, label: 'Game over', side: 'left' },
]

export function Soc({ s, rate, raised, next, pops, onContain, onRestore }: SocProps) {
  const inc = s.incident
  const active = inc.active
  const nodes = inc.nodes
  const count = (st: NodeState) => nodes.filter((n) => n.state === st).length
  const compromised = count('compromised')
  const probed = count('probed')
  const isolated = count('isolated')
  const containing = inc.containing ? nodes.find((n) => n.id === inc.containing!.nodeId) : null
  const date = dateOf(s.clock.day)
  const caseNo = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}-A`
  const cat = inc.stage >= 3 ? 1 : inc.stage >= 1 ? 2 : 3
  const breach = Math.max(0, Math.min(100, inc.breach))

  return (
    <GovWindow
      className={cx('wsoc', raised && 'wd-raised', active && 'wsoc-hot', inc.warning > 0 && 'wsoc-warned')}
      style={{ ['--soc-warn' as string]: inc.warning.toFixed(3) } as CSSProperties}
      title={active ? `${SOC_APP} - Incident ${caseNo}` : `${SOC_APP} - No open incidents`}
      bodyClassName="wsoc-body"
      status={
        containing ? (
          <span className="wsoc-holding">Containing {containing.name}. Stay on this laptop until it finishes.</span>
        ) : (
          <>
            <span>{active ? 'Bridge line open' : 'Bridge line idle'}</span>
            {isolated > 0 && isWorkHours(s) ? <span className="wsoc-costing">{isolated} offline: costing job security</span> : <span>{nodes.length} systems monitored</span>}
            <span>{active ? (inc.publicKnown ? 'Press: has the story' : 'Press: unaware') : 'Press: bored'}</span>
          </>
        )
      }
    >
      <div className={cx('wsoc-inc', !active && 'wsoc-calm')}>
        {active ? (
          <>
            <span className="wsoc-sev">CAT {cat}</span>
            <span className="wsoc-stage">
              Stage {inc.stage + 1} of {T.maxStage + 1}: <b>{stageName(inc.stage)}</b>
            </span>
            <span className="wsoc-adv">
              Adversary <b>{inc.attacker || 'UNKNOWN'}</b>
            </span>
          </>
        ) : (
          <>
            <span className="wsoc-clear">{SOC_QUIET.banner}</span>
            <span className="wsoc-stage">{SOC_QUIET.line}</span>
            <span className="wsoc-adv">
              Adversary <b>{SOC_QUIET.adversary}</b>
            </span>
          </>
        )}
      </div>
      <div className="wsoc-breach">
        <div className="wsoc-top">
          <span className={cx('wsoc-big', !active && 'wsoc-big-ok')}>{Math.floor(breach)}%</span>
          <span className="wsoc-lbl">
            Breach progress
            <small>
              {active ? (
                <>
                  {compromised} compromised, {probed} probed, {isolated} isolated
                </>
              ) : (
                'Nothing to report. Literally nothing.'
              )}
            </small>
          </span>
          <span className="wsoc-rate">
            {active ? (
              rate >= 0.05 ? (
                <>
                  Rising <b>+{rate.toFixed(1)}% / hr</b>
                </>
              ) : rate <= -0.05 ? (
                <>
                  Falling <em>−{Math.abs(rate).toFixed(1)}% / hr</em>
                </>
              ) : (
                'Holding'
              )
            ) : (
              'Flat (good)'
            )}
            <br />
            {active ? (inc.publicKnown ? 'It is on the news' : 'Not public yet') : 'Firewall: "allow all"'}
          </span>
        </div>
        <Meter className="wsoc-meter" world="gov" size="lg" tone="bad" value={breach / 100} label="Breach progress" marks={MARKS} />
      </div>
      <div className="wsoc-grid">
        {nodes.map((n) => (
          <Tile key={n.id} s={s} n={n} hurry={next?.key === `node:${n.id}` ? next.hurry : null} pop={pops.get(`node:${n.id}`)} onContain={onContain} onRestore={onRestore} />
        ))}
      </div>
      <div className="wsoc-log" aria-label="Alert log">
        <div className="wsoc-log-head">
          <b>Event log</b>
          <span>{active ? `${inc.alerts.length} events` : 'SIEM license expired in March'}</span>
        </div>
        <ol>
          {active ? (
            inc.alerts.length > 0 ? (
              inc.alerts.slice(0, 6).map((a, i) => (
                <li key={a.id} className={cx(i === 0 && 'wsoc-new')} title={a.text}>
                  <time>{fmtClock(a.minute)}</time>
                  <span>{a.text}</span>
                </li>
              ))
            ) : (
              <li>
                <time>{fmtClock(s.clock.minute)}</time>
                <span>Waiting for the next thing to go wrong.</span>
              </li>
            )
          ) : (
            SOC_QUIET.log.map((text, i) => (
              <li key={i}>
                <time>{fmtClock(9 * 60 - 120 + i * 37)}</time>
                <span>{text}</span>
              </li>
            ))
          )}
        </ol>
      </div>
    </GovWindow>
  )
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

const STATUS: Record<NodeState, string> = { ok: '', probed: 'Probed', compromised: 'Compromised', isolated: 'Offline, forensics imaging' }
// The bureau wants its systems back: in work hours an offline system drains job security until you restore it.
const OFFLINE_COSTS = 'Offline: costs job security'
const RESTORE_TITLE = 'Back online. Offline, it costs job security in work hours.'
/** What a system's tile says about its state, the cost of being offline included. */
const statusOf = (s: GameState, n: SystemNode): string => (n.state === 'isolated' && isWorkHours(s) ? OFFLINE_COSTS : STATUS[n.state])

interface TileProps {
  s: GameState
  n: SystemNode
  hurry: number | null // set when this probe is the next thing that will hurt you
  pop: Pop | undefined
  onContain: (node: SystemNode) => void
  onRestore: (node: SystemNode) => void
}

function Tile({ s, n, hurry, pop, onContain, onRestore }: TileProps) {
  const action = nodeAction(s, n)
  const c = s.incident.containing
  const holding = c && c.nodeId === n.id ? c : null
  const busy = c !== null && !holding
  const status = n.state === 'ok' ? pickBy(NOMINAL, n.id) : statusOf(s, n)
  // A probe's clock runs beside its button, so the head keeps the system's whole name. An isolated system's wait
  // for forensics fills the bar along the bottom (and its tooltip counts it down).
  const timer = !holding && n.state === 'probed' ? n.timer : null
  const forensics = n.state === 'isolated' && n.timer > 0 ? `. Restore in ${fmtTimer(n.timer)}` : ''
  // The bar along the bottom: a probe's fuse burning down, or forensics filling up toward Restore.
  const left = holding ? null : n.state === 'probed' ? clamp01(n.timer / T.probeWindowSec) : n.state === 'isolated' && n.timer > 0 ? clamp01(1 - n.timer / T.restoreDelaySec) : null
  const style = { ['--left' as string]: left ?? 1, ['--hurry' as string]: hurry ?? 0 } as CSSProperties
  return (
    <div
      key={n.state}
      className={cx('wsoc-sys', `wsoc-${n.state}`, n.state === 'probed' && left !== null && left <= 0.35 && 'wsoc-hurry', holding && 'wsoc-working', hurry !== null && 'w-next')}
      style={style}
      title={`${n.name}: ${n.state === 'ok' ? 'Nominal' : statusOf(s, n)}${forensics}`}
      data-node={n.id}
      data-state={n.state}
    >
      <span className="wsoc-head">
        <b>{n.name}</b>
        <i className="wsoc-dot" aria-hidden="true" />
      </span>
      {holding ? (
        <span className="wsoc-row wsoc-prog" style={{ ['--v' as string]: holding.total > 0 ? 1 - holding.remaining / holding.total : 1 }}>
          <span className="wsoc-st">{containingLabel(s)}</span>
          <small>{Math.max(0, holding.remaining).toFixed(1)}s</small>
        </span>
      ) : action?.kind === 'contain' ? (
        <span className="wsoc-row">
          <Button
            className="wsoc-btn"
            size="sm"
            variant={n.state === 'compromised' ? 'danger' : 'primary'}
            block
            disabled={busy}
            title={busy ? 'One containment at a time' : `${STATUS[n.state]}. Hold the work laptop for ${action.sec.toFixed(1)} s.`}
            onClick={() => onContain(n)}
          >
            {action.label}
          </Button>
          {timer !== null && <span className="wsoc-t">{fmtTimer(timer)}</span>}
        </span>
      ) : action?.kind === 'restore' && action.ready ? (
        <Button className="wsoc-btn" size="sm" block title={RESTORE_TITLE} onClick={() => onRestore(n)}>
          {action.label}
        </Button>
      ) : (
        <span className="wsoc-st">{status}</span>
      )}
      {left !== null && <i className="wsoc-fuse" />}
      {pop && <PopTag pop={pop} now={s.clock.elapsedSec} />}
    </div>
  )
}

// The Cloud tab on the home laptop: your Claude accounts (plan, usage, price), the machines your agents run on,
// and what all of it costs tonight. Reads state, sends compute/* actions; the compute system owns every rule.
import type { CSSProperties } from 'react'
import { PLANS } from '../../../content/plans'
import { PEOPLE } from '../../../content/neighbors'
import type { Account, GameState, PlanId } from '../../../sim/types'
import { sameTargetShare } from '../../../sim/systems/agents'
import { fmtMoney } from '../../../sim/util'
import { sfx } from '../../audio'
import { Button, Kbd, Meter, StatusPill, WorldScope, cx } from '../../kit'
import { act, useGame } from '../../store'
import { COMPUTE, SELF_ACCOUNT_CEILING, addAccountState, fmtCents, pendingPlan, planName, planPrice, slots, tonightsBill, usageState } from './cloudModel'
import './CloudTab.css'

const click = (fn: () => void) => () => {
  sfx('click', 'home')
  fn()
}

export function CloudTab() {
  const s = useGame()
  return (
    <WorldScope world="dev" fill>
      <div className="ct">
        <Accounts s={s} />
        <Machines s={s} />
        <BillPanel s={s} />
      </div>
    </WorldScope>
  )
}

// ---------- accounts ----------

function Accounts({ s }: { s: GameState }) {
  const accts = s.compute.accounts
  const mine = accts.filter((a) => a.owner === 'self').length
  return (
    <section className="ct-panel ct-accounts" aria-label="Claude accounts">
      <header className="ct-head">
        <h3>Claude accounts</h3>
        <span className="ct-sub">
          {mine} yours, {accts.length - mine} from neighbours · usage refills at 9 AM
        </span>
      </header>
      <div className="ct-rows">
        {accts.length === 0 && <div className="ct-empty">No Claude accounts. Your agents cannot run until you open one.</div>}
        {accts.map((a) => (
          <AccountRow key={a.id} s={s} a={a} />
        ))}
        <AddAccountRow s={s} />
      </div>
      <PlanLegend s={s} />
    </section>
  )
}

/** What each plan gives, and when a change lands: the numbers you choose a plan by. */
function PlanLegend({ s }: { s: GameState }) {
  return (
    <footer className="ct-legend-plans">
      {PLANS.map((p) => (
        <span key={p.id} className="ct-lp">
          <b>{p.name}</b>
          <span>
            {p.cap.toLocaleString('en-US')} usage/day · {fmtMoney(planPrice(s, p.id))}
          </span>
        </span>
      ))}
      <small>Upgrades land now. Downgrades wait for 9 AM: tonight you pay for the biggest plan you held today.</small>
    </footer>
  )
}

function ownerName(a: Account): string | null {
  if (a.owner === 'self') return null
  const n = PEOPLE.find((x) => x.id === a.owner) // a hallway door, or a regular (the roof, the lobby, the bodega)
  return n ? `${n.name}, ${n.unit}` : 'a neighbour'
}

function planTitle(s: GameState, a: Account, plan: PlanId, pending: PlanId | null): string {
  const p = PLANS.find((x) => x.id === plan)!
  const what = `${p.name}: ${p.cap.toLocaleString('en-US')} usage a day, ${fmtMoney(planPrice(s, plan))} a day`
  if (plan === a.plan) return pending ? `${what}. Click to stay on it.` : `${what}. Your plan.`
  if (plan === pending) return `${what}. Starts tomorrow morning.`
  return planPrice(s, plan) < planPrice(s, a.plan) ? `${what}. A downgrade starts tomorrow; tonight you pay for today's plan.` : `${what}. Starts now, billed tonight.`
}

function AccountRow({ s, a }: { s: GameState; a: Account }) {
  const st = usageState(a)
  const share = a.cap > 0 ? a.used / a.cap : 1
  const agents = s.agents.list.filter((x) => x.accountId === a.id).length
  const owner = ownerName(a)
  const pending = pendingPlan(a)
  const tone = st === 'ok' ? 'good' : st === 'high' ? 'warn' : 'bad'
  return (
    <div className={cx('ct-acct', `ct-${st}`)}>
      <div className="ct-who">
        <span className="ct-label" title={a.label}>
          {a.label}
        </span>
        <span className="ct-owner">
          {owner ? <b className="ct-borrowed">from {owner}</b> : <b className="ct-yours">yours</b>}
          {agents > 0 && ` · ${agents} agent${agents === 1 ? '' : 's'}`}
        </span>
        {a.note && (
          <span className="ct-note" title={a.note}>
            {a.note}
          </span>
        )}
      </div>
      <div className="ct-plans" role="radiogroup" aria-label={`Plan for ${a.label}`}>
        {PLANS.map((p) => (
          <Button
            key={p.id}
            size="sm"
            active={a.plan === p.id}
            role="radio"
            aria-checked={a.plan === p.id}
            className={cx('ct-plan', pending === p.id && 'ct-plan-pending')}
            title={planTitle(s, a, p.id, pending)}
            onClick={click(() => act({ type: 'compute/setPlan', accountId: a.id, plan: p.id }))}
          >
            {p.name.replace('Max ', '')}
            <small>{pending === p.id ? 'tmrw' : fmtMoney(planPrice(s, p.id))}</small>
          </Button>
        ))}
      </div>
      <div className="ct-usage">
        <Meter value={share} tone={tone} size="sm" striped={st === 'spent' || st === 'suspended'} label={`${a.label} usage`} />
        <span className="ct-usage-text">
          {st === 'suspended' ? (
            <b className="ct-bad">suspended, unpaid</b>
          ) : st === 'spent' ? (
            <b className="ct-bad">limit hit, resets 9 AM</b>
          ) : (
            <>
              {Math.floor(a.used).toLocaleString('en-US')} / {a.cap.toLocaleString('en-US')} used
            </>
          )}
        </span>
      </div>
      <div className="ct-price">
        <b>{fmtMoney(planPrice(s, a.plan))}</b>
        <small className={cx(pending && 'ct-pending-note')}>{pending ? `${planName(pending)} tmrw` : 'tonight'}</small>
      </div>
    </div>
  )
}

function AddAccountRow({ s }: { s: GameState }) {
  const st = addAccountState(s)
  if (st.kind === 'can') {
    return (
      <div className="ct-ghost ct-ghost-can">
        <span className="ct-ghost-text">
          <span>
            Open <b>{st.next.label}</b>
            <em>
              {st.mine} of {st.limit} yours
            </em>
          </span>
          {st.next.note && <small>{st.next.note}</small>}
        </span>
        <Button
          size="sm"
          variant="primary"
          disabled={st.broke}
          title={st.broke ? 'Card declined. Get out of the red first.' : undefined}
          onClick={click(() => act({ type: 'compute/addAccount' }))}
        >
          {st.broke ? 'Card declined' : `Open it, ${fmtMoney(planPrice(s, COMPUTE.startPlan))}/day`}
        </Button>
      </div>
    )
  }
  if (st.kind === 'hallway') {
    // Past three accounts of your own, the only way to more is the hallway (docs/DESIGN.md, Compute and accounts).
    return (
      <div className="ct-ghost ct-ghost-hall">
        <span className="ct-ghost-text">
          <span>
            {SELF_ACCOUNT_CEILING} of your own is the limit. <b>Past that you need the hallway.</b>
          </span>
          <small>Nine doors. Somebody out there has a credit card and a soft spot for you.</small>
        </span>
        <Button size="sm" variant="warn" className="ct-go" onClick={click(() => act({ type: 'player/look', view: 'room' }))}>
          <Kbd k="ArrowDown" size="sm" /> Turn to the room
        </Button>
      </div>
    )
  }
  return (
    <div className="ct-ghost">
      <span className="ct-ghost-text">
        <span>
          {st.mine} account{st.mine === 1 ? '' : 's'} of your own, the most you can hold.{' '}
          {st.next ? (
            <>
              Research <b>{st.next.name}</b> for another.
            </>
          ) : (
            'Borrow one from a neighbour.'
          )}
        </span>
      </span>
      {st.next && (
        <Button size="sm" onClick={click(() => act({ type: 'player/homeTab', tab: 'research' }))}>
          Research
        </Button>
      )}
    </div>
  )
}

// ---------- machines ----------

function Machines({ s }: { s: GameState }) {
  const sl = slots(s)
  const each = s.mods.cloudBoxCost
  const boxes = s.compute.cloudBoxes
  const peak = Math.max(s.compute.cloudPeakToday, boxes)
  const atMax = boxes >= COMPUTE.maxCloudBoxes
  const broke = s.economy.money < 0
  const running = s.agents.list.filter((a) => a.status !== 'offline')
  const offline = s.agents.list.filter((a) => a.status === 'offline')
  const bays: { kind: 'local' | 'cloud' | 'none'; who: string }[] = []
  for (let i = 0; i < sl.total; i++) bays.push({ kind: i < sl.local ? 'local' : 'cloud', who: running[i] ? shortName(running[i].name) : '' })
  for (const a of offline) bays.push({ kind: 'none', who: shortName(a.name) })
  const free = Math.max(0, sl.total - sl.running)
  return (
    <section className="ct-panel ct-machines" aria-label="Agent slots">
      <header className="ct-head">
        <h3>Agent slots</h3>
        <span className="ct-sub">
          {sl.total} slot{sl.total === 1 ? '' : 's'}, {s.agents.list.length} agent{s.agents.list.length === 1 ? '' : 's'}
        </span>
      </header>
      <div className="ct-rack" aria-hidden="true">
        {bays.map((b, i) => (
          <span key={i} className={cx('ct-bay', `ct-bay-${b.kind}`, b.kind !== 'none' && b.who && 'ct-bay-on')} style={{ '--i': i } as CSSProperties}>
            <i />
            <em>{b.who || 'free'}</em>
          </span>
        ))}
      </div>
      <div className="ct-legend">
        <span>
          <i className="ct-sw ct-sw-local" />
          {sl.local} on your laptop
        </span>
        <span>
          <i className="ct-sw ct-sw-cloud" />
          {sl.cloud} in the cloud
        </span>
        {sl.offline > 0 ? (
          <span className="ct-bad">
            <i className="ct-sw ct-sw-none" />
            {sl.offline} offline, no slot
          </span>
        ) : (
          <span>{free > 0 ? `room for ${free} more` : 'every slot busy'}</span>
        )}
      </div>
      <Falloff s={s} slotsTotal={sl.total} />
      <div className="ct-stepper">
        <Button
          size="lg"
          className="ct-stepbtn"
          aria-label="Rent one fewer cloud box"
          disabled={boxes <= 0}
          onClick={click(() => act({ type: 'compute/rentCloud', boxes: boxes - 1 }))}
        >
          −
        </Button>
        <div className="ct-boxes">
          <b>{boxes}</b>
          <span>
            of {COMPUTE.maxCloudBoxes} cloud box{COMPUTE.maxCloudBoxes === 1 ? '' : 'es'}
          </span>
        </div>
        <Button
          size="lg"
          className="ct-stepbtn"
          aria-label="Rent one more cloud box"
          disabled={atMax || broke}
          title={atMax ? `${COMPUTE.maxCloudBoxes} is all the cloud will rent you` : broke ? 'Card declined. The cloud does not rent to people in the red.' : undefined}
          onClick={click(() => act({ type: 'compute/rentCloud', boxes: boxes + 1 }))}
        >
          +
        </Button>
        <span className="ct-each">
          <b>{fmtMoney(each)}</b> a box a day.
          <br />
          {peak > 0 ? (
            <>
              Tonight you pay for <b className="ct-peak">{peak}</b>, today&apos;s most.
            </>
          ) : (
            'Billed tonight for the most you rent today.'
          )}
        </span>
      </div>
    </section>
  )
}

/**
 * How much each extra agent on the same target adds: the sim's own sameTargetShare, the same for steered agents and
 * workflows (user, 2026-11-30: "for multiple agents working on the same task--there's a penalty"). Lit: the ones
 * working on the game now.
 */
function Falloff({ s, slotsTotal }: { s: GameState; slotsTotal: number }) {
  const working = s.agents.list.filter((a) => (a.status === 'working' || a.status === 'drifting') && a.target.kind === 'game').length
  const n = Math.min(8, Math.max(3, slotsTotal, working))
  return (
    <div className="ct-falloff" title="Agents on the same target share the work: each one past the first makes less.">
      <span className="ct-falloff-label">Each agent on the same target makes less</span>
      <div className="ct-falloff-bars">
        {Array.from({ length: n }, (_, i) => {
          const eff = sameTargetShare(s, i)
          return (
            <span key={i} className={cx('ct-fo', i < working && 'ct-fo-on')} style={{ '--h': eff } as CSSProperties}>
              <i />
              <em>{Math.round(eff * 100)}%</em>
            </span>
          )
        })}
      </div>
    </div>
  )
}

/** "claude-12" -> "c12": fits under a rack bay. */
function shortName(name: string): string {
  const m = /(\d+)$/.exec(name)
  return m ? `c${m[1]}` : name.slice(0, 3)
}

// ---------- the bill ----------

function BillPanel({ s }: { s: GameState }) {
  const b = tonightsBill(s)
  const on = s.compute.overage
  const allSpent = s.compute.accounts.length > 0 && s.compute.accounts.every((a) => usageState(a) === 'spent' || usageState(a) === 'suspended')
  return (
    <section className="ct-panel ct-bill" aria-label="Tonight's bill">
      <header className="ct-head">
        <h3>Tonight&apos;s bill</h3>
      </header>
      <div className="ct-total k-hype-num" title="What leaves your account at bedtime">
        {fmtMoney(b.total)}
      </div>
      <dl className="ct-lines">
        {b.lines.map((l) => (
          <div key={l.label} className={cx('ct-line', l.kind === 'rent' && 'ct-line-rent')}>
            <dt title={l.label}>{l.label}</dt>
            <dd>
              {l.amount % 1 === 0 ? fmtMoney(l.amount) : fmtCents(l.amount)}
              {!!l.paid && <small className="ct-paid">{fmtMoney(l.paid)} paid</small>}
            </dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        className={cx('ct-switch', on && 'ct-switch-on')}
        onMouseDown={(e) => e.preventDefault()}
        onClick={click(() => act({ type: 'compute/setOverage', on: !on }))}
      >
        <span className="ct-track" aria-hidden="true">
          <i />
        </span>
        <span className="ct-switch-text">
          <b>Overage {on ? 'on' : 'off'}</b>
          <small>{on ? `Spent agents keep going at ${fmtCents(COMPUTE.overagePerUnit)} a unit.` : 'Spent agents stop until 9 AM.'}</small>
          <small className={cx('ct-spent-today', b.overage > 0 && 'ct-bad')}>Today: {fmtCents(b.overage)}</small>
        </span>
      </button>
      {on && allSpent && (
        <StatusPill tone="bad" pulse className="ct-burning">
          paying by the unit
        </StatusPill>
      )}
    </section>
  )
}

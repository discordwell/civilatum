// The home laptop's right-hand column: the live Civilatum preview, and Claude usage with the machine slots.
import { useRef } from 'react'
import { FINAL_TIER, TIERS } from '../../../content/tiers'
import { agentSlots, planDef } from '../../../sim/systems/compute'
import { tierNeed } from '../../../sim/systems/project'
import { DAY_START_MIN } from '../../../sim/types'
import type { GameState } from '../../../sim/types'
import { clamp, fmtClock, fmtMoney } from '../../../sim/util'
import { Button, Meter, cx } from '../../kit'
import { CivPreview } from '../../preview/CivPreview'
import { addAccountState } from '../tabs/cloudModel'
import { openTab, tap } from './hands'
import { isSpent, slotUse } from './model'

/** "34 / 35": progress rounds down and the need up, so a bar never shows full numbers before the tier lands. */
export function progressNumbers(progress: number, need: number): string {
  return `${Math.floor(progress).toLocaleString('en-US')} / ${Math.ceil(need).toLocaleString('en-US')}`
}
/** Usage resets each morning, when the day starts. */
const RESET_AT = fmtClock(DAY_START_MIN)

/** Seconds since the game last changed, as a dev server would report a hot reload. */
function useHotReload(s: GameState): number | null {
  const seen = useRef({ total: s.project.totalOutput, at: null as number | null })
  if (s.project.totalOutput !== seen.current.total) seen.current = { total: s.project.totalOutput, at: s.clock.elapsedSec }
  return seen.current.at === null ? null : Math.max(0, s.clock.elapsedSec - seen.current.at)
}

export function PreviewCard({ s }: { s: GameState }) {
  const tier = clamp(s.project.tier, 0, FINAL_TIER)
  const def = TIERS[tier]!
  const next = TIERS[tier + 1]
  const need = tierNeed(s)
  const frac = need > 0 ? clamp(s.project.progress / need, 0, 1) : 0
  const ago = useHotReload(s)
  const slop = Math.round(s.project.slop)
  return (
    <section className="pv" aria-label="Civilatum live preview">
      <div className="pv-url">
        <span className="pv-u">localhost:5173/civilatum</span>
        <span className="pv-hot">{ago === null ? 'watching for changes' : ago < 1 ? 'hot reloaded just now' : `hot reloaded ${Math.floor(ago)}s ago`}</span>
      </div>
      <div className="pv-map">
        <CivPreview tier={tier} progress={frac} />
      </div>
      <div className="pv-foot">
        <div className="pv-era">
          <b>{def.era}</b>
          <span className="pv-name">“{def.name}”</span>
          <small>
            tier {tier} of {FINAL_TIER}
          </small>
        </div>
        <Meter value={next ? frac : 1} tone="hype" label="Progress to the next tier" />
        <div className="pv-row">
          <span>{next ? `${progressNumbers(s.project.progress, need)} to the ${next.era}` : 'Shipped. One more turn.'}</span>
          <span className={cx('pv-slop', slop >= 40 && 'is-bad', slop >= 15 && slop < 40 && 'is-warn')} title="Slop taxes everything the agents make. Point an agent at refactor to clean it up.">
            slop {slop}%
          </span>
        </div>
      </div>
    </section>
  )
}

export function UsagePanel({ s }: { s: GameState }) {
  const accts = s.compute.accounts
  const agents = s.agents.list
  const slots = agentSlots(s)
  const { used, offline } = slotUse(agents)
  const free = agents.length < slots
  const borrowed = accts.filter((a) => a.owner !== 'self').length
  const add = addAccountState(s)
  const allSpent = accts.length === 0 || accts.every(isSpent)
  const lit = s.mods.agentVisibility >= 1
  return (
    <section className="us" aria-label="Claude usage">
      <header className="us-head">
        <b>Claude usage</b>
        <span>
          {accts.length} account{accts.length === 1 ? '' : 's'}
          {borrowed > 0 && `, ${borrowed} borrowed`}
        </span>
      </header>
      <div className="us-rows">
        {accts.map((acct, i) => {
          const spent = isSpent(acct)
          const share = acct.cap > 0 ? acct.used / acct.cap : 1
          const on = agents.filter((a) => a.accountId === acct.id)
          return (
            <div key={acct.id} className={cx('us-row', spent && 'is-spent', acct.suspended && 'is-susp')}>
              <span className="us-who" title={acct.label}>
                acct {i + 1}
                <small>{acct.owner === 'self' ? planDef(acct.plan).name : `${planDef(acct.plan).name}, ${acct.label}`}</small>
              </span>
              <Meter value={acct.suspended ? 0 : share} tone={spent ? 'bad' : share > 0.8 ? 'warn' : 'info'} striped={spent && !acct.suspended} size="sm" label={`acct ${i + 1} usage`} />
              <span className="us-rs">{acct.suspended ? 'suspended' : spent ? `spent, resets ${RESET_AT}` : `${Math.round(share * 100)}%`}</span>
              <span className="us-dots" title={on.length ? on.map((a) => a.name).join(', ') : 'No agents on this account'}>
                {on.slice(0, 4).map((a) => (
                  <i key={a.id} className={cx(lit && a.status === 'limited' && 'is-limited')} />
                ))}
                {on.length > 4 && <small>+{on.length - 4}</small>}
              </span>
            </div>
          )
        })}
      </div>
      {allSpent && (
        <div className={cx('us-alert', s.compute.overage ? 'is-overage' : 'is-out')}>
          {s.compute.overage
            ? `Every plan is spent. Overage is on: ${fmtMoney(s.compute.overageSpentToday)} so far today.`
            : `All usage spent: buy more in Cloud or wait for ${RESET_AT}.`}
        </div>
      )}
      {!allSpent && s.compute.overage && <div className="us-note">Overage on: {fmtMoney(s.compute.overageSpentToday)} today</div>}
      {/* The next account, by the route the Cloud tab gives (addAccountState): open one, research one, or knock. */}
      {add.kind === 'can' ? (
        <div className="us-more">
          Room for another account of your own
          <Button size="sm" disabled={add.broke} title={add.broke ? 'Card declined. Get out of the red first.' : undefined} onClick={() => tap({ type: 'compute/addAccount' })}>
            + add account
          </Button>
        </div>
      ) : add.kind === 'research' && add.next ? (
        <div className="us-more">
          <span className="us-more-t">
            acct {accts.length + 1}: research <b>{add.next.name}</b>
          </span>
          <Button size="sm" onClick={() => openTab(s.player.homeTab, 'research')} title={`Research ${add.next.name} to hold another account of your own`}>
            research
          </Button>
        </div>
      ) : (
        <div className="us-more">
          acct {accts.length + 1} needs a neighbour
          <Button size="sm" variant="warn" onClick={() => tap({ type: 'player/look', view: 'hallway' })} title="Walk to the hallway and knock on doors">
            go knock
          </Button>
        </div>
      )}
      <div className={cx('us-slots', offline > 0 && 'is-short')}>
        <span className="us-slot-label">slots</span>
        <span className="us-pips" aria-hidden="true">
          {Array.from({ length: slots }, (_, i) => (
            <i key={i} className={cx(i < used && 'is-used')} />
          ))}
          {Array.from({ length: offline }, (_, i) => (
            <i key={`x${i}`} className="is-over" />
          ))}
        </span>
        <span className="us-slot-text">
          {used}/{slots} used
          {offline > 0 && <b>, {offline} offline</b>}
        </span>
        {free ? (
          <Button size="sm" variant="primary" onClick={() => tap({ type: 'agents/spawn' })} title="Open a new terminal with another agent">
            + new agent
          </Button>
        ) : (
          <Button size="sm" onClick={() => openTab(s.player.homeTab, 'cloud')} title="Every slot is taken. Cloud boxes add slots.">
            rent a box
          </Button>
        )}
      </div>
    </section>
  )
}

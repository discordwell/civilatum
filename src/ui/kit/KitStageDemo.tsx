// `?only=kit&kit=stage&fixture=busy`: the kit composed on the real 1440x900 Stage, wired to the game state.
// A reference for how the pieces fit, not the shipped screens (those belong to ui-work, ui-home and the shell).
import { TIERS } from '../../content/tiers'
import { fmtClock, fmtMoney } from '../../sim/util'
import type { AgentStatus, EmailAction, View } from '../../sim/types'
import { digitOf, useViewKeys } from '../shell/keys'
import { act, useGame } from '../store'
import {
  Button,
  Choice,
  CountdownRing,
  DeadlineBar,
  Delta,
  DevPane,
  GovWindow,
  HoldButton,
  Meter,
  NumberPop,
  SegmentedMeter,
  Stage,
  StatusPill,
  TabBar,
  ToastStack,
  ToolbarSep,
  WorldScope,
} from './index'
import type { Tone } from './index'

const STATUS: Record<AgentStatus, { label: string; tone: Tone }> = {
  idle: { label: 'waiting on you', tone: 'warn' },
  working: { label: 'working', tone: 'good' },
  drifting: { label: 'off the rails', tone: 'bad' },
  blocked: { label: 'permission?', tone: 'info' },
  deciding: { label: 'deciding', tone: 'hype' },
  limited: { label: 'usage limit', tone: 'bad' },
  offline: { label: 'offline', tone: 'neutral' },
}
const ACTIONS: Record<string, EmailAction[]> = {
  reply: ['reply', 'delegate'],
  approval: ['approve', 'deny', 'delegate'],
  fyi: ['archive'],
  phish: ['report', 'archive'],
}
const ACTION_LABEL: Record<EmailAction, string> = { reply: 'Reply', approve: 'Approve', deny: 'Deny', archive: 'Archive', report: 'Report phish', delegate: 'Delegate' }

export function KitStageDemo() {
  const s = useGame()
  const ping = s.work.pings.find((p) => p.state === 'open') ?? null
  const tier = TIERS[s.project.tier]
  const need = tier?.need || 1
  const look = (view: View) => () => act({ type: 'player/look', view })
  useViewKeys('work', (e) => {
    const d = digitOf(e)
    if (ping && d >= 1 && d <= ping.replies.length) {
      act({ type: 'work/ping', pingId: ping.id, reply: d - 1 })
      return true
    }
  })
  const dayFrac = (s.clock.minute - 9 * 60) / Math.max(1, s.clock.bedtime - 9 * 60)

  return (
    <Stage>
      <div className="sd">
        <WorldScope world="game">
          <header className="sd-hud">
            <div className="sd-cell sd-day">
              <small>Day</small>
              <b className="k-hype-num">{s.clock.day}</b>
            </div>
            <div className="sd-cell">
              <small>Today, ends {fmtClock(s.clock.bedtime)}</small>
              <b className="k-hype-num">{fmtClock(s.clock.minute)}</b>
              <Meter value={dayFrac} size="sm" tone="neutral" ghost={1} ghostTone="hype" />
            </div>
            <div className="sd-cell">
              <small>Money</small>
              <b className="k-hype-num">
                <NumberPop value={s.economy.money} format={fmtMoney} at="below" />
              </b>
              <small>
                <Delta value={-41} format={fmtMoney} suffix="/hr" /> agents, cloud
              </small>
            </div>
            <div className="sd-cell">
              <small>Job security</small>
              <SegmentedMeter segments={10} filled={s.job.security / 10} tone={s.job.security < 40 ? 'warn' : 'good'} />
            </div>
            <div className="sd-cell">
              <small>Public heat</small>
              <Meter value={s.job.heat / 100} tone="bad" />
            </div>
            <div className="sd-cell sd-tier">
              <small>
                Civilatum, tier {s.project.tier} of {TIERS.length - 1}
              </small>
              <b className="sd-era">{tier?.era}</b>
              <SegmentedMeter segments={[3, 5, 8, 12, 17, 23, 30].slice(0, TIERS.length - 1)} filled={s.project.tier + s.project.progress / need} mode="stages" tone="hype" size="sm" />
            </div>
            <nav className="sd-look">
              <Button keyHint="ArrowLeft" active={s.player.view === 'work'} onClick={look('work')}>Work</Button>
              <Button keyHint="ArrowDown" active={s.player.view === 'room'} onClick={look('room')}>Room</Button>
              <Button keyHint="ArrowRight" active={s.player.view === 'home'} onClick={look('home')}>Home</Button>
            </nav>
          </header>
        </WorldScope>

        <div className="sd-views">
          <section className="sd-work">
            <div className="sd-classif">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
            <GovWindow
              className="sd-inbox"
              title={`Inbox (${s.work.emails.length}) - Correspondence Web Access - FIPS Mode`}
              toolbar={
                <>
                  <Button variant="primary">New message</Button>
                  <ToolbarSep />
                  <Button>Forward</Button>
                  <Button>Records hold</Button>
                </>
              }
              status={<><span>Connected</span><span>Delegations left: {s.work.delegationsLeft}</span><span>All mail is a federal record.</span></>}
            >
              <div className="sd-mail">
                {s.work.emails.map((m) => (
                  <article key={m.id} className="sd-row">
                    <div className="sd-from">
                      <b>{m.fromName}</b>
                    </div>
                    <div className="sd-subj">{m.subject}</div>
                    <div className="sd-row-foot">
                      <DeadlineBar timeLeft={m.timeLeft} timeTotal={m.timeTotal} label style={{ width: 220 }} />
                      <span className="sd-acts">
                        {ACTIONS[m.kind]!.map((a, i) => (
                          <Button key={a} size="sm" variant={i === 0 && a === 'reply' ? 'primary' : a === 'deny' ? 'danger' : a === 'report' ? 'warn' : 'default'} disabled={a === 'delegate' && s.work.delegationsLeft <= 0} onClick={() => act({ type: 'work/email', emailId: m.id, action: a })}>
                            {ACTION_LABEL[a]}
                          </Button>
                        ))}
                        {m.kind === 'reply' && (
                          <HoldButton size="sm" onFire={() => act({ type: 'work/typeReply', emailId: m.id, keys: 1 })}>
                            Hold to type
                          </HoldButton>
                        )}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            </GovWindow>
            {ping && (
              <GovWindow className="sd-chat" title="Liaison Messenger" ring="warn">
                <div className="sd-chat-body">
                  <div className="sd-chat-head">
                    <div>
                      <b>{ping.fromName}</b>
                      <small>{ping.fromRole}</small>
                    </div>
                    <CountdownRing timeLeft={ping.timeLeft} timeTotal={ping.timeTotal} />
                  </div>
                  <p className="sd-msg">{ping.text}</p>
                  {ping.replies.map((r, i) => (
                    <Choice key={i} k={String(i + 1)} label={r.text} onClick={() => act({ type: 'work/ping', pingId: ping.id, reply: i })} />
                  ))}
                </div>
              </GovWindow>
            )}
          </section>

          <section className="sd-home">
            <div className="sd-agents">
              {s.agents.list.map((a) => {
                const st = STATUS[a.status]
                const focused = s.player.focusAgentId === a.id
                return (
                  <DevPane
                    key={a.id}
                    glow={st.tone === 'neutral' ? undefined : st.tone}
                    pulse={a.status === 'idle'}
                    focused={focused}
                    onClick={() => act({ type: 'player/focusAgent', agentId: a.id })}
                    header={
                      <>
                        <StatusPill tone={st.tone} tilt={a.status === 'drifting'}>{st.label}</StatusPill>
                        <b>{a.name}</b>
                        <span className="sd-dim">{a.target.kind}</span>
                        {s.mods.agentVisibility >= 2 && <Meter className="sd-mom" value={Math.abs(a.momentum) / 1.6} tone={a.momentum < 0 ? 'bad' : 'good'} fromRight={a.momentum < 0} size="sm" />}
                      </>
                    }
                  >
                    {a.lines.slice(-4).map((l, i) => (
                      <div key={i} className={`sd-ln sd-${l.tone}`}>
                        {l.text}
                      </div>
                    ))}
                    {focused && (
                      <div className="sd-prompt">
                        <span className="sd-draft">› {a.draft}</span>
                        <HoldButton size="sm" variant="primary" onFire={() => act({ type: 'agents/type', agentId: a.id, keys: 1 })}>
                          hold to type
                        </HoldButton>
                        <Button size="sm" keyHint="Enter" onClick={() => act({ type: 'agents/send', agentId: a.id })}>send</Button>
                      </div>
                    )}
                  </DevPane>
                )
              })}
            </div>
            <WorldScope world="dev">
              <div className="sd-drawer">
                <TabBar
                  tabs={[
                    { id: 'agents', label: 'Agents' },
                    { id: 'research', label: 'Research', count: s.upgrades.active.length },
                    { id: 'cloud', label: 'Cloud' },
                    { id: 'feed', label: 'Feed', count: s.feed.unread > 0 ? `${s.feed.unread} new` : 0, countTone: 'bad' },
                  ]}
                  value={s.player.homeTab}
                  onChange={(tab) => act({ type: 'player/homeTab', tab })}
                  aside={<>Research costs money, your attention, and agent hours</>}
                />
              </div>
            </WorldScope>
            <ToastStack className="sd-toasts" toasts={s.toasts} />
          </section>
        </div>
      </div>
    </Stage>
  )
}

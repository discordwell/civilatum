// The home laptop: a glowing developer desktop where you run your fleet of Claude agents. Terminal panes fill the
// main area, the live Civilatum preview and Claude usage sit on the right, and a tab bar along the bottom opens
// Research or Cloud above it. The feed takes over the whole screen.
import { useEffect } from 'react'
import { agentSlots } from '../../sim/systems/compute'
import { fleetEfficiency } from '../../sim/systems/agents'
import { patreonAsks } from '../../sim/systems/project'
import { DAY_START_MIN } from '../../sim/types'
import type { GameState, HomeTab } from '../../sim/types'
import { clamp, fmtClock } from '../../sim/util'
import { Button, Kbd, TabBar, ToastStack, WorldScope, cx } from '../kit'
import type { TabDef } from '../kit'
import { useViewKeys } from '../shell/keys'
import { sfx } from '../audio'
import { getState, inputMode, useGame } from '../store'
import { clearMark, marked } from '../typing/hands'
import { AgentPane } from './agents/AgentPane'
import { DecisionOverlay } from './agents/DecisionOverlay'
import { FleetStrip } from './agents/FleetStrip'
import { answer, decide, mash, openTab, send, tap, typeWord } from './agents/hands'
import { ANSWER_KEYS, BACK_KEY, pressHomeKey } from './agents/homeKeys'
import { ChainBadge } from './agents/Arcade'
import { armed, cardUp, deferCard, homeJuice, juiceFrame, liveBroke, liveResult, paneJuice, reopenCard } from './agents/juice'
import { fleetLine, focusedAgent, gridLayout, isSpent, permissionHint, permissionTarget, slotUse, statusView } from './agents/model'
import { PreviewCard, UsagePanel } from './agents/SidePanels'
import { PatreonWindow } from './patreon/PatreonWindow'
import { CloudTab } from './tabs/CloudTab'
import { FeedTab } from './tabs/FeedTab'
import { ResearchTab } from './tabs/ResearchTab'
import './agents/home.css'

export function HomeScreen() {
  const s = useGame()
  const j = homeJuice()
  const now = performance.now()
  // A card or permission prompt already up when you turn back to this laptop appears again: it arms afresh.
  useEffect(() => {
    j.armFrom = null
  }, [j])
  useEffect(() => juiceFrame(j, getState(), performance.now()))

  const tab = s.player.homeTab
  const agents = s.agents.list
  const focused = focusedAgent(s)
  const focusId = focused?.id ?? null

  const feedOpen = tab === 'feed'
  const result = liveResult(j, now)
  const up = cardUp(j, s)
  const showing = !feedOpen && !up && result !== null && result.agentId === focusId
  const overlayAgent = up?.agent ?? (showing ? focused : null)

  // Decide later: the card waits in its pane (Enter or its plate opens it again) and the keyboard moves on.
  const later = (dir: 1 | -1 = 1) => {
    const st = getState()
    const card = cardUp(j, st)
    if (!card) return
    sfx('close', 'home')
    deferCard(j, card.agent)
    cycleFocus(st, dir)
  }
  const openCard = (agentId: string) => {
    const a = agents.find((x) => x.id === agentId)
    if (a) reopenCard(j, a)
    if (agentId !== s.player.focusAgentId) tap({ type: 'player/focusAgent', agentId })
    else sfx('open', 'home')
  }
  const closeResult = () => {
    if (!j.result) return
    sfx('close', 'home')
    j.result = null
  }

  // Keys on the home laptop: one router (pressHomeKey) decides, this runs it. HomeKeys is the first child, so it
  // registers before any tab panel's handler.
  const onKey = (e: KeyboardEvent): boolean => {
    const st = getState()
    if (patreonAsks(st)) return true // the window over the terminals has the keys
    const mode = inputMode()
    const on = focusedAgent(st)
    const k = pressHomeKey(j, st, e, performance.now(), { mode, marked: mode === 'type' && marked('home', on?.id, on?.draft.length ?? 0) })
    if ((k.do === 'type' || k.do === 'permission') && k.closeResult) closeResult()
    switch (k.do) {
      case 'pass':
        return false
      case 'swallow':
        if (k.deny) sfx('deny', 'home')
        return true
      case 'wait':
        return true
      case 'tab':
        openTab(st.player.homeTab, k.to)
        return true
      case 'focus':
        cycleFocus(st, k.dir)
        return true
      case 'later':
        later(k.dir)
        return true
      case 'reopen':
        openCard(k.agent.id)
        return true
      case 'decide':
        decide(k.agent, k.pick)
        return true
      case 'permission':
        answer(k.agent, k.allow)
        return true
      case 'closeResult':
        closeResult()
        return true
      case 'send':
        send(st, k.agent)
        return true
      case 'type':
        if (k.agent.id !== st.player.focusAgentId) tap({ type: 'player/focusAgent', agentId: k.agent.id })
        if (k.mash) {
          if (mode === 'type') typeWord(st, k.agent, e.key)
          else mash(st, k.agent)
        }
        return true
      case 'unmark':
        clearMark('home', k.agent.id)
        return true
    }
  }

  const queue = agents.filter((a) => a.id !== focusId && a.status === 'deciding')
  const yn = permissionTarget(s).agent
  const keysLit = armed(j, s, now)
  const layout = gridLayout(agents.length)
  const panel = tab === 'research' ? <ResearchTab /> : tab === 'cloud' ? <CloudTab /> : null
  const vis = s.mods.agentVisibility
  const asks = s.player.view === 'home' ? patreonAsks(s) : null
  // The shell leaves the home side's toasts to this screen (shellToastSides), on every tab. Over a decision card
  // they sit above it, never on it; on the feed, in its rail's free space, never on a post or an issue.
  const toasts = <ToastStack className="hs-toasts" toasts={s.toasts} side="home" max={3} />

  return (
    <WorldScope world="dev" fill className="hs">
      <div className={cx('hs-screen', `hs-tab-${tab}`)}>
        <HomeKeys onKey={onKey} />
        <MenuBar s={s} />
        {vis >= 3 && <FleetStrip s={s} />}
        <div className="hs-body">
          {feedOpen ? (
            // Full-screen feed (user, 2026-11-27): the feed is a full-screen window on the home laptop. While it is
            // open you cannot see your terminals; you flip between the two instantly. Research and Cloud stay panels.
            <section className="hs-feed" aria-label="Feed">
              <header className="hs-feed-bar">
                <b>feed</b>
                <span>Your terminals are behind this window. Your agents keep going without you.</span>
                <Button size="sm" variant="primary" keyHint={BACK_KEY} onClick={() => openTab('feed', 'agents')}>
                  back to terminals
                </Button>
              </header>
              <div className="hs-feed-body">
                <FeedTab toasts={toasts} />
              </div>
            </section>
          ) : (
            <>
              <div className="hs-ws">
                <section
                  className="hs-grid"
                  aria-label="Agent terminals"
                  style={{ gridTemplateColumns: `repeat(${layout.cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${layout.rows}, minmax(0, 1fr))` }}
                >
                  {agents.map((a, i) => (
                    <AgentPane
                      key={a.id}
                      s={s}
                      agent={a}
                      index={i}
                      focused={a.id === focusId}
                      yn={a.id === yn?.id ? (keysLit ? 'armed' : 'arming') : null}
                      juice={paneJuice(j, a.id, now)}
                      onOpenCard={openCard}
                      style={i === 0 && layout.firstSpan > 1 ? { gridColumn: `span ${layout.firstSpan}` } : undefined}
                    />
                  ))}
                  {agents.length === 0 && <EmptyFleet s={s} />}
                </section>
                <aside className="hs-side">
                  <PreviewCard s={s} />
                  <UsagePanel s={s} />
                </aside>
              </div>
              {panel && (
                <section className="hs-drawer" aria-label={tab === 'research' ? 'Research' : 'Cloud'}>
                  {panel}
                </section>
              )}
            </>
          )}
          {overlayAgent && (
            <DecisionOverlay
              s={s}
              agent={overlayAgent}
              card={up ? up.card : result!.card}
              result={up ? null : result}
              armed={!up || keysLit}
              queue={queue}
              onPick={(optionId) => decide(overlayAgent, { optionId })}
              onPunt={() => decide(overlayAgent, 'punt')}
              onLater={() => later()}
              onClose={closeResult}
              toasts={toasts}
            />
          )}
          {!feedOpen && <ChainBadge n={j.chain} bump={j.chainBump} broke={liveBroke(j, now)} />}
          {!overlayAgent && !feedOpen && toasts}
        </div>
        <HomeTabs s={s} />
        <Tmux s={s} focusId={focusId} />
        {asks && <PatreonWindow s={s} asks={asks} />}
      </div>
    </WorldScope>
  )
}

/** Registers the home laptop's keys. Rendered first so its handler runs before any tab panel's. */
function HomeKeys({ onKey }: { onKey: (e: KeyboardEvent) => boolean }) {
  useViewKeys('home', onKey)
  return null
}

/** Tab moves the keyboard to the next terminal. */
function cycleFocus(s: GameState, dir: 1 | -1): void {
  const list = s.agents.list
  if (list.length === 0) return
  const i = list.findIndex((a) => a.id === s.player.focusAgentId)
  const next = list[(i + dir + list.length) % list.length]!
  if (next.id !== s.player.focusAgentId) tap({ type: 'player/focusAgent', agentId: next.id })
}

function MenuBar({ s }: { s: GameState }) {
  const dayFrac = clamp((s.clock.minute - DAY_START_MIN) / Math.max(1, s.clock.bedtime - DAY_START_MIN), 0, 1)
  const battery = Math.round(100 - dayFrac * 97)
  const vis = s.mods.agentVisibility
  const pub = s.mods.commitVisibility >= 0.99 ? 'public' : s.mods.commitVisibility > 0.01 ? 'mostly private' : 'private'
  return (
    <div className="hs-menu">
      <b>civilatum</b>
      <span className="hs-branch">main</span>
      <span className="hs-fleet">{fleetLine(s)}</span>
      {s.mods.effMeter && <FleetEff s={s} />}
      <span className={cx('hs-repo', pub === 'public' && 'is-public')}>repo: {pub}</span>
      {vis === 0 && s.player.homeTab !== 'feed' && <span className="hs-novis">no status line installed: read the last line of each terminal</span>}
      <span className="hs-menu-r">
        <span>wifi: Halvorsen_5G</span>
        <span className={cx(battery <= 20 && 'is-low')}>battery {battery}%</span>
        <span>{fmtClock(s.clock.minute)}</span>
      </span>
    </div>
  )
}

/** Token Meter: the fleet's efficiency, output per usage unit over the last moments (user, 2026-11-30). */
function FleetEff({ s }: { s: GameState }) {
  const eff = fleetEfficiency(s)
  const pct = eff === null ? null : Math.round(eff * 100)
  return (
    <span className={cx('hs-eff', pct !== null && pct >= 90 && 'is-good', pct !== null && pct < 60 && 'is-bad')} title="Fleet efficiency: output per usage unit. 100% is a full prompt, on course, alone.">
      eff <b>{pct === null ? '–' : `${pct}%`}</b>
    </span>
  )
}

function HomeTabs({ s }: { s: GameState }) {
  const tab = s.player.homeTab
  const research = s.upgrades.active.length
  const tabs: TabDef<HomeTab>[] = [
    { id: 'agents', label: 'Terminals', keyHint: tab === 'agents' ? undefined : BACK_KEY },
    { id: 'research', label: 'Research', count: research > 0 ? `${research} running` : undefined, countTone: 'hype' },
    { id: 'cloud', label: 'Cloud', count: s.compute.cloudBoxes > 0 ? `${s.compute.cloudBoxes} box${s.compute.cloudBoxes === 1 ? '' : 'es'}` : undefined, countTone: 'info' },
    { id: 'feed', label: 'Feed', count: s.feed.unread > 0 ? `${s.feed.unread} new` : undefined, countTone: 'bad' },
  ]
  return (
    <TabBar
      className="hs-tabs"
      label="Home laptop"
      tabs={tabs}
      value={tab}
      onChange={(id) => openTab(tab, id === tab ? 'agents' : id)}
      aside={
        tab === 'feed' ? (
          <span className="hs-keys">
            <span className="hs-blind">Reading the feed: your terminals are hidden</span>
            <span>
              <Kbd k={BACK_KEY} size="sm" /> back to terminals
            </span>
            <span>
              <Kbd k="[" size="sm" />
              <Kbd k="]" size="sm" /> switch tab
            </span>
          </span>
        ) : (
          <span className="hs-keys">
            <span>letters type a prompt</span>
            <span>
              <Kbd k="Enter" size="sm" /> send
            </span>
            <span>
              <Kbd k="Tab" size="sm" /> next pane
            </span>
            <span>
              <Kbd k={ANSWER_KEYS[inputMode()].allow} size="sm" />
              <Kbd k={ANSWER_KEYS[inputMode()].deny} size="sm" /> {permissionHint(s)}
            </span>
            <span>
              <Kbd k="1" size="sm" />-<Kbd k="3" size="sm" /> decide
            </span>
            <span>
              <Kbd k="[" size="sm" />
              <Kbd k="]" size="sm" /> switch tab
            </span>
            {tab !== 'agents' && (
              <span>
                <Kbd k={BACK_KEY} size="sm" /> close
              </span>
            )}
          </span>
        )
      }
    />
  )
}

/** The tmux status line: one window per agent, and the accounts and slots at a glance. */
function Tmux({ s, focusId }: { s: GameState; focusId: string | null }) {
  const lit = s.mods.agentVisibility >= 1
  const slots = agentSlots(s)
  const use = slotUse(s.agents.list)
  // The feed covers the terminals, tmux included; the bar stays so the tab bar does not jump when you flip.
  if (s.player.homeTab === 'feed') {
    return (
      <div className="hs-tmux">
        <span className="hs-tmux-s">feed</span>
        <span className="hs-tmux-hidden">terminals hidden behind the feed</span>
        <span className="hs-tmux-r">
          <span>day {s.clock.day}</span>
        </span>
      </div>
    )
  }
  return (
    <div className="hs-tmux">
      <span className="hs-tmux-s">civilatum</span>
      <span className="hs-tmux-wins">
        {s.agents.list.map((a, i) => (
          <button
            key={a.id}
            type="button"
            className={cx('hs-tmux-w', a.id === focusId && 'is-on', lit && `k-dev k-tone-${statusView(a).tone}`, lit && 'is-lit')}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => tap({ type: 'player/focusAgent', agentId: a.id })}
          >
            {i}:{a.name}
            {a.id === focusId ? '*' : ''}
          </button>
        ))}
        {s.agents.list.length < slots && (
          <button type="button" className="hs-tmux-w hs-tmux-new" title="Open a new terminal with another agent" onMouseDown={(e) => e.preventDefault()} onClick={() => tap({ type: 'agents/spawn' })}>
            + new pane
          </button>
        )}
      </span>
      <span className="hs-tmux-r">
        {s.compute.accounts.map((acct, i) => (
          <span key={acct.id} className={cx(isSpent(acct) && 'is-out')}>
            acct{i + 1} {acct.suspended ? 'SUSP' : isSpent(acct) ? 'LIMIT' : `${Math.round((acct.used / Math.max(1, acct.cap)) * 100)}%`}
          </span>
        ))}
        <span>aws {s.compute.cloudBoxes}</span>
        <span className={cx(use.offline > 0 && 'is-out')}>
          slots {use.used}/{slots}
        </span>
        <span>day {s.clock.day}</span>
      </span>
    </div>
  )
}

function EmptyFleet({ s }: { s: GameState }) {
  const free = s.agents.list.length < agentSlots(s)
  return (
    <div className="hs-empty">
      <b>No agents running.</b>
      <span>Nothing is getting built, and nothing is going off the rails either.</span>
      {free ? (
        <Button size="lg" variant="primary" onClick={() => tap({ type: 'agents/spawn' })}>
          + new agent
        </Button>
      ) : (
        <Button size="lg" onClick={() => openTab(s.player.homeTab, 'cloud')}>
          rent a cloud box
        </Button>
      )}
    </div>
  )
}

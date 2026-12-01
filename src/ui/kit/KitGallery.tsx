// `?only=kit`: every kit component in all three worlds, side by side, with live demos. Open it with
// `?only=kit&fixture=busy` so the tabs, keys and toasts are wired to a running game state.
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { fmtMoney } from '../../sim/util'
import type { HomeTab, View } from '../../sim/types'
import { digitOf, useViewKeys } from '../shell/keys'
import { act, useGame } from '../store'
import {
  Badge,
  Button,
  Choice,
  CountdownRing,
  DeadlineBar,
  Delta,
  DevPane,
  fitStage,
  GovWindow,
  HoldButton,
  Kbd,
  Meter,
  NumberPop,
  Panel,
  SegmentedMeter,
  StatusPill,
  TabBar,
  Toast,
  ToastStack,
  ToolbarSep,
  WorldScope,
} from './index'
import type { World } from './index'
import { KitStageDemo } from './KitStageDemo'
import './KitGallery.css'

const TIERS = [3, 5, 8, 12, 17, 23, 30]
const PROMPT = 'fix the pathfinding so units stop walking into the ocean, and add a test that proves it before you tell me it works'
const REPLY = 'Go with "aware of reports". Looping in Legal. Please do not forward this to the Secretary.'

/** Seconds since mount, wrapped at `period`, ticking at 10 Hz: drives the live countdowns. */
function useLoop(period: number): number {
  const [t, setT] = useState(0)
  useEffect(() => {
    const t0 = performance.now()
    const id = window.setInterval(() => setT(((performance.now() - t0) / 1000) % period), 100)
    return () => window.clearInterval(id)
  }, [period])
  return t
}

function useWindowSize(): { w: number; h: number } {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return size
}

interface Row {
  name: string
  use: string
  gov: ReactNode
  govTitle: string
  dev: ReactNode
  game: ReactNode
}

function Cell({ world, title, children }: { world: World; title: string; children: ReactNode }) {
  if (world === 'gov')
    return (
      <div className="g-cell g-cell-gov">
        <GovWindow title={title}>
          <div className="g-well">{children}</div>
        </GovWindow>
      </div>
    )
  if (world === 'dev')
    return (
      <div className="g-cell g-cell-dev">
        <DevPane bodyClassName="g-devbody">{children}</DevPane>
      </div>
    )
  return (
    <div className="g-cell g-cell-game">
      <WorldScope world="game">
        <div className="g-gamebody">{children}</div>
      </WorldScope>
    </div>
  )
}

const Line = ({ children }: { children: ReactNode }) => <div className="g-line">{children}</div>
const Cap = ({ children, className }: { children: ReactNode; className?: string }) => <span className={`g-cap ${className ?? ''}`}>{children}</span>

/** `?only=kit` shows the specimen sheet; `?only=kit&kit=stage` shows the kit composed on the Stage. */
export function KitGallery() {
  return new URLSearchParams(location.search).get('kit') === 'stage' ? <KitStageDemo /> : <Specimens />
}

function Specimens() {
  const s = useGame()
  const t = useLoop(24)
  const win = useWindowSize()
  const fit = fitStage(win.w, win.h)

  const [pick, setPick] = useState(2)
  const [held, setHeld] = useState({ gov: 0, dev: 0, game: 0 })
  const [money, setMoney] = useState(4212)
  const [heat, setHeat] = useState(41)
  const [breach, setBreach] = useState(63)
  const [govTab, setGovTab] = useState('inbox')
  const [clicked, setClicked] = useState('nothing yet')

  const press = (what: string) => () => setClicked(what)
  const fire = (w: World) => () => setHeld((h) => ({ ...h, [w]: h[w] + 1 }))
  const digits = (e: KeyboardEvent) => {
    const d = digitOf(e)
    if (d >= 1 && d <= 3) {
      setPick(d)
      return true
    }
  }
  useViewKeys('work', digits)
  useViewKeys('home', digits)
  useViewKeys('room', digits)

  const left = (period: number, phase = 0) => period - ((t + phase) % period)

  const rows: Row[] = [
    {
      name: 'Button',
      use: '<Button variant="primary" keyHint="Enter" onClick={…}>Respond</Button>',
      govTitle: 'Button Standards Viewer - FIPS Mode',
      gov: (
        <>
          <Line>
            <Button variant="primary" keyHint="Enter" onClick={press('gov Respond')}>Respond</Button>
            <Button keyHint="Backspace" onClick={press('gov Archive')}>Archive</Button>
            <Button variant="danger" onClick={press('gov Recall')}>Recall message</Button>
            <Button variant="warn">Join call</Button>
            <Button variant="good">Mark resolved</Button>
            <Button disabled>Send</Button>
          </Line>
          <Line>
            <Button size="sm">Archive</Button>
            <Button size="sm" active>Records hold</Button>
            <Button size="lg" variant="primary">I acknowledge</Button>
            <Button size="lg">Read all 46 pages</Button>
          </Line>
        </>
      ),
      dev: (
        <>
          <Line>
            <Button variant="primary" keyHint="R" onClick={press('dev Research')}>Research</Button>
            <Button keyHint="Y" keyAt="start">yes</Button>
            <Button variant="good" keyHint="N" keyAt="start">no</Button>
            <Button variant="danger" keyHint="X" keyAt="start">stop agent</Button>
          </Line>
          <Line>
            <Button size="sm" variant="warn">switch account</Button>
            <Button size="sm" active>autonomous</Button>
            <Button size="sm" disabled>spawn (no slots)</Button>
            <Button size="lg" variant="good">git reset --hard</Button>
          </Line>
        </>
      ),
      game: (
        <>
          <Line>
            <Button keyHint="ArrowLeft">Work</Button>
            <Button keyHint="ArrowRight" active>Home</Button>
            <Button keyHint="ArrowDown">Room</Button>
            <Button size="sm" variant="good">Knock</Button>
          </Line>
          <Line>
            <Button size="lg" variant="primary" keyHint="Enter" onClick={press('game Start the day')}>Start the day</Button>
            <Button size="lg" variant="danger">Leave</Button>
            <Button size="sm" variant="warn">Order delivery</Button>
          </Line>
        </>
      ),
    },
    {
      name: 'HoldButton',
      use: '<HoldButton rate={8} onFire={() => act({ type: "agents/type", … })}>Hold to type</HoldButton>',
      govTitle: 'Reply - Correspondence Web Access',
      gov: (
        <>
          <div className="g-typed g-typed-gov">
            {REPLY.slice(0, held.gov * 5)}
            <span className="g-caret" />
          </div>
          <Line>
            <HoldButton variant="primary" onFire={fire('gov')} data-testid="hold-gov">
              Hold to type reply
            </HoldButton>
            <Cap>{held.gov} keystrokes</Cap>
          </Line>
        </>
      ),
      dev: (
        <>
          <div className="g-typed g-typed-dev">
            <span className="g-you">› </span>
            {PROMPT.slice(0, held.dev * 4)}
            <span className="g-caret" />
          </div>
          <Line>
            <HoldButton variant="primary" onFire={fire('dev')} data-testid="hold-dev">
              hold to type
            </HoldButton>
            <Cap>{held.dev} keystrokes</Cap>
          </Line>
        </>
      ),
      game: (
        <Line>
          <HoldButton size="lg" variant="primary" onFire={fire('game')} data-testid="hold-game">
            Hold to mash
          </HoldButton>
          <span className="g-bigcount k-hype-num">
            <NumberPop value={held.game} minDelta={5} />
          </span>
        </Line>
      ),
    },
    {
      name: 'Kbd',
      use: '<Kbd k="Enter" />  <Kbd k="y" size="sm" />',
      govTitle: 'Approved Key Caps (Form KC-2)',
      gov: <KbdRow />,
      dev: <KbdRow />,
      game: <KbdRow />,
    },
    {
      name: 'Choice',
      use: '<Choice k="1" label="On it." detail={<Delta value={6} suffix=" security" />} onClick={…} />',
      govTitle: 'Slacker',
      gov: (
        <div className="g-stack g-stack-tight">
          <Choice k="1" label="On it. Numbers in 10." detail={<Delta value={6} suffix=" security" />} selected={pick === 1} onClick={() => setPick(1)} />
          <Choice k="2" label="Joining the bridge now." detail={<><Delta value={4} />, costs 20 min</>} selected={pick === 2} onClick={() => setPick(2)} />
          <Choice k="3" label="Thumbs-up react" detail={<span className="g-bad">she hates this</span>} selected={pick === 3} onClick={() => setPick(3)} />
          <Choice k="1" label="Which breach?" detail="answered" mark="wrong" disabled />
        </div>
      ),
      dev: (
        <div className="g-stack">
          <Choice k="1" label="Keep the open set in a binary heap" detail="O(log n) per step; the 41 tests agree" mark="right" />
          <Choice k="2" label="Re-sort the whole open set every step" detail="it works on the 8x8 test map" selected={pick === 2} onClick={() => setPick(2)} />
          <Choice k="3" label="You decide" detail="right about 40% of the time" selected={pick === 3} onClick={() => setPick(3)} />
        </div>
      ),
      game: (
        <div className="g-grid2">
          <Choice k="1" label="Fix his wifi" detail={<><Delta value={12} suffix=" rapport" />, costs 20 min</>} selected={pick === 1} onClick={() => setPick(1)} />
          <Choice k="2" label="Pay for his Claude plan" detail={<><Delta value={18} suffix=" rapport" />, <Delta value={-20} format={(a) => `$${a}/mo`} /></>} selected={pick === 2} onClick={() => setPick(2)} />
          <Choice k="3" label="Explain Civilatum with your hands" detail={<><Delta value={25} upIs="gamble" suffix=" rapport" />, he might love it</>} selected={pick === 3} onClick={() => setPick(3)} />
          <Choice k="4" label="Give him the last slice" detail="already eaten" disabled />
        </div>
      ),
    },
    {
      name: 'Meter',
      use: '<Meter value={0.63} tone="bad" size="lg" marks={[{ at: 0.7, label: "Press" }]} />',
      govTitle: 'Watchfloor SOC Console 4.2',
      gov: (
        <div className="g-stack">
          <Meter value={breach / 100} tone="bad" size="lg" label="Breach" marks={[{ at: 0.7, label: 'Press notices at 70', side: 'left' }, { at: 0.9, label: 'Congress', side: 'right' }]} />
          <Line><Cap>md</Cap><Meter value={0.42} /><Cap>sm</Cap><Meter value={0.86} size="sm" tone="bad" /><Cap>overdue</Cap><Meter value={1} size="sm" striped /></Line>
        </div>
      ),
      dev: (
        <div className="g-stack">
          <Line><Cap>momentum</Cap><Meter value={0.72} /><Cap>drift</Cap><Meter value={0.45} tone="bad" fromRight /></Line>
          <Line><Cap>acct 1</Cap><Meter value={0.88} tone="warn" size="lg" /><Cap>88%</Cap></Line>
          <Line><Cap>acct 3</Cap><Meter value={1} tone="bad" size="lg" striped /><Cap className="g-bad">limit hit</Cap></Line>
        </div>
      ),
      game: (
        <div className="g-stack">
          <Line><Cap>security</Cap><Meter value={0.58} /><Cap>heat</Cap><Meter value={heat / 100} tone="bad" /></Line>
          <Line><Cap>tonight</Cap><Meter value={0.82} size="sm" tone="neutral" ghost={1} ghostTone="hype" /></Line>
          <Meter value={0.46} tone="hype" size="lg" ghost={0.64} ghostTone="good" marks={[{ at: 0.7, label: 'Opens account at 70' }]} label="Rapport" />
        </div>
      ),
    },
    {
      name: 'SegmentedMeter',
      use: '<SegmentedMeter segments={[3,5,8,12,17,23,30]} filled={tier + frac} mode="stages" tone="hype" />',
      govTitle: 'Timesheet Upload Progress',
      gov: (
        <div className="g-stack">
          <SegmentedMeter segments={20} filled={(t / 24) * 20} tone="good" />
          <SegmentedMeter segments={TIERS} filled={2.47} mode="stages" tone="info" size="sm" />
        </div>
      ),
      dev: (
        <div className="g-stack">
          <Line><Cap>slots</Cap><SegmentedMeter segments={5} filled={3} tone="hype" size="lg" /></Line>
          <SegmentedMeter segments={TIERS} filled={2.47} mode="stages" tone="hype" />
        </div>
      ),
      game: (
        <div className="g-stack">
          <Line><Cap>security</Cap><SegmentedMeter segments={10} filled={5.8} /><Cap>heat</Cap><SegmentedMeter segments={10} filled={heat / 10} tone="bad" /></Line>
          <SegmentedMeter segments={TIERS} filled={1.47} mode="stages" tone="hype" />
        </div>
      ),
    },
    {
      name: 'DeadlineBar',
      use: '<DeadlineBar timeLeft={email.timeLeft} timeTotal={email.timeTotal} label />',
      govTitle: 'Inbox (37) - Deadlines',
      gov: (
        <div className="g-stack g-stack-tight">
          <DeadlineBar timeLeft={70} timeTotal={90} label="Due Friday" style={{ width: 300 }} />
          <DeadlineBar timeLeft={22} timeTotal={50} label="Due in 2 hr" style={{ width: 300 }} />
          <DeadlineBar timeLeft={left(20)} timeTotal={20} label style={{ width: 300 }} />
          <DeadlineBar timeLeft={0} timeTotal={60} label="Overdue" style={{ width: 300 }} />
        </div>
      ),
      dev: (
        <div className="g-stack g-stack-tight">
          <DeadlineBar timeLeft={left(22)} timeTotal={22} label />
          <DeadlineBar timeLeft={9} timeTotal={22} drain label="run 0:09 left" />
          <DeadlineBar timeLeft={0} timeTotal={22} label />
        </div>
      ),
      game: (
        <div className="g-stack">
          <DeadlineBar timeLeft={left(12)} timeTotal={12} drain size="md" label />
          <DeadlineBar timeLeft={left(30, 3)} timeTotal={30} drain size="lg" label />
        </div>
      ),
    },
    {
      name: 'CountdownRing',
      use: '<CountdownRing timeLeft={ping.timeLeft} timeTotal={ping.timeTotal} />',
      govTitle: 'Slacker - Gail Throckmorton',
      gov: (
        <Line>
          <CountdownRing timeLeft={left(25)} timeTotal={25} />
          <CountdownRing timeLeft={11} timeTotal={25} />
          <CountdownRing timeLeft={4} timeTotal={25} />
          <CountdownRing timeLeft={left(18, 9)} timeTotal={18} size={56} />
        </Line>
      ),
      dev: (
        <Line>
          <CountdownRing timeLeft={left(25)} timeTotal={25} />
          <CountdownRing timeLeft={11} timeTotal={25} />
          <CountdownRing timeLeft={4} timeTotal={25} />
          <CountdownRing timeLeft={left(18, 9)} timeTotal={18} size={56} />
        </Line>
      ),
      game: (
        <Line>
          <CountdownRing timeLeft={left(25)} timeTotal={25} />
          <CountdownRing timeLeft={11} timeTotal={25} />
          <CountdownRing timeLeft={4} timeTotal={25} />
          <CountdownRing timeLeft={left(30, 4)} timeTotal={30} size={64}>
            <span className="g-ring-in">knock</span>
          </CountdownRing>
        </Line>
      ),
    },
    {
      name: 'StatusPill',
      use: '<StatusPill tone="warn" pulse>waiting on you</StatusPill>',
      govTitle: 'System Status Board',
      gov: (
        <Line>
          <StatusPill>Nominal</StatusPill>
          <StatusPill tone="good">Contained</StatusPill>
          <StatusPill tone="warn">Beaconing</StatusPill>
          <StatusPill tone="bad">Compromised</StatusPill>
          <StatusPill tone="bad" solid>CAT 1</StatusPill>
          <StatusPill tone="warn" solid className="g-ext">EXTERNAL</StatusPill>
          <StatusPill tone="alarm" solid pulse>REC</StatusPill>
        </Line>
      ),
      dev: (
        <Line>
          <StatusPill tone="good">working</StatusPill>
          <StatusPill tone="warn" pulse>waiting on you</StatusPill>
          <StatusPill tone="bad" tilt>off the rails</StatusPill>
          <StatusPill tone="hype">deciding</StatusPill>
          <StatusPill tone="info">blocked</StatusPill>
          <StatusPill tone="bad">limited</StatusPill>
          <StatusPill tone="neutral">offline</StatusPill>
        </Line>
      ),
      game: (
        <Line>
          <StatusPill tone="good">Account open</StatusPill>
          <StatusPill>Asleep, don't</StatusPill>
          <StatusPill tone="warn" solid>Talking</StatusPill>
          <StatusPill tone="hype">Tier 4</StatusPill>
          <StatusPill tone="bad">Pundits</StatusPill>
          <StatusPill tone="alarm" solid pulse dot>Ringing</StatusPill>
        </Line>
      ),
    },
    {
      name: 'Badge',
      use: '<Badge>{unread}</Badge>  <Badge tone="alarm">LIVE</Badge>',
      govTitle: 'Taskbar Notification Area',
      gov: (
        <Line>
          <span className="g-task">Correspondence <Badge>{37}</Badge></span>
          <span className="g-task">Watchfloor <Badge>{4}</Badge></span>
          <span className="g-task">Conferral <Badge tone="alarm">LIVE</Badge></span>
          <span className="g-task">FOIA <Badge>{1904}</Badge></span>
          <span className="g-task">Timecard <Badge>{0}</Badge></span>
        </Line>
      ),
      dev: (
        <Line>
          <Badge tone="neutral">3 affordable</Badge>
          <Badge>12 new</Badge>
          <Badge tone="good">{2}</Badge>
          <Badge tone="warn">{1}</Badge>
          <Cap>0 hides:</Cap>
          <Badge>{0}</Badge>
        </Line>
      ),
      game: (
        <Line>
          <Badge tone="warn">{2}</Badge>
          <Badge tone="bad">{1}</Badge>
          <Badge tone="alarm">!</Badge>
          <Badge tone="good">{140}</Badge>
          <Badge tone="hype">{6}</Badge>
        </Line>
      ),
    },
    {
      name: 'TabBar',
      use: '<TabBar tabs={[{ id: "feed", label: "Feed", count: 12 }]} value={tab} onChange={…} />',
      govTitle: 'Correspondence Folders',
      gov: (
        <TabBar
          tabs={[
            { id: 'inbox', label: 'Inbox', count: 37 },
            { id: 'drafts', label: 'Drafts' },
            { id: 'hold', label: 'Litigation hold', count: 2 },
            { id: 'foia', label: 'FOIA', disabled: true },
          ]}
          value={govTab}
          onChange={setGovTab}
          aside="Sort: due soonest"
        />
      ),
      dev: (
        <TabBar<HomeTab>
          tabs={[
            { id: 'research', label: 'Research', count: 3 },
            { id: 'cloud', label: 'Cloud' },
            { id: 'feed', label: 'Feed', count: s.feed.unread > 0 ? `${s.feed.unread} new` : 0, countTone: 'bad' },
          ]}
          value={s.player.homeTab}
          onChange={(tab) => act({ type: 'player/homeTab', tab })}
          label="Home tabs"
        />
      ),
      game: (
        <TabBar<View>
          tabs={[
            { id: 'work', label: 'Work', keyHint: 'ArrowLeft' },
            { id: 'room', label: 'Room', keyHint: 'ArrowDown' },
            { id: 'home', label: 'Home', keyHint: 'ArrowRight' },
          ]}
          value={s.player.view === 'hallway' ? 'room' : s.player.view}
          onChange={(view) => act({ type: 'player/look', view })}
          label="Look at"
        />
      ),
    },
    {
      name: 'Toast',
      use: '<ToastStack toasts={s.toasts} side="home" />',
      govTitle: 'Notifications',
      gov: (
        <div className="g-toasts">
          <Toast tone="bad">Your password expires in 2 days. Do not reply to this notice.</Toast>
          <Toast tone="good">Your timesheet was approved with 0 exceptions.</Toast>
        </div>
      ),
      dev: (
        <div className="g-toasts">
          <Toast tone="bad">claude-3 is rewriting the renderer in Rust</Toast>
          <Toast tone="good">claude-1 finished: 41 tests pass</Toast>
          <ToastStack toasts={s.toasts} side="home" world="dev" />
        </div>
      ),
      game: (
        <div className="g-toasts">
          <Toast tone="hype">Medieval Era reached!</Toast>
          <Toast tone="info">Delivery is at the door</Toast>
          <Toast tone="bad">Dolores wants her account back</Toast>
        </div>
      ),
    },
    {
      name: 'NumberPop, Delta',
      use: '<NumberPop value={s.economy.money} format={fmtMoney} />  <Delta value={-41} format={fmtMoney} suffix="/hr" />',
      govTitle: 'Incident Metrics',
      gov: (
        <Line>
          <span className="g-govbig">
            <NumberPop value={breach} format={(n) => `${Math.round(n)}%`} upIs="bad" />
          </span>
          <Button onClick={() => setBreach((b) => Math.min(100, b + 6))}>Probe</Button>
          <Button variant="primary" onClick={() => setBreach((b) => Math.max(0, b - 9))}>Contain</Button>
          <Delta value={1.2} upIs="bad" format={(a) => `${a}% / min`} />
        </Line>
      ),
      dev: (
        <Line>
          <span className="g-devbig">
            <NumberPop value={heat} upIs="bad" at="right" />
          </span>
          <Button size="sm" variant="danger" onClick={() => setHeat((h) => Math.min(100, h + 12))}>push to main</Button>
          <Button size="sm" variant="good" onClick={() => setHeat((h) => Math.max(0, h - 8))}>private repo</Button>
          <Delta value={-30} format={(a) => `${a}%`} upIs="bad" suffix=" heat" />
        </Line>
      ),
      game: (
        <Line>
          <span className="g-gamebig k-hype-num">
            <NumberPop value={money} format={fmtMoney} />
          </span>
          <Button size="sm" variant="good" onClick={() => setMoney((m) => m + 260)} data-testid="payday">Payday</Button>
          <Button size="sm" variant="danger" onClick={() => setMoney((m) => m - 85)}>Rent</Button>
          <Delta value={-41} format={fmtMoney} suffix="/hr" />
        </Line>
      ),
    },
    {
      name: 'Panel',
      use: '<Panel title="Private GitHub repo" aside="$4/mo" accent="hype">…</Panel>',
      govTitle: 'Records Management',
      gov: (
        <div className="g-grid2">
          <Panel title="Records" aside="2 pending">Annual records training is 214 days overdue (module 3 of 14).</Panel>
          <Panel title="Urgent" accent="bad">The Secretary wants containment % by 8.</Panel>
        </div>
      ),
      dev: (
        <div className="g-grid2">
          <Panel title="Private GitHub repo" aside="$4/mo" accent="hype">
            Strangers stop counting your commits. <Delta value={-30} format={(a) => `${a}%`} upIs="bad" suffix=" heat" />
          </Panel>
          <Panel title="Orchestrator I" aside="$200" accent="good">One agent reads the others' notes first.</Panel>
        </div>
      ),
      game: (
        <div className="g-grid2">
          <Panel title="Doors" aside="3 of 9">Each one you win over opens an agent slot.</Panel>
          <Panel title="Rapport" accent="warn">
            <span className="k-hype-num g-rap">46</span> <Delta value={18} />
          </Panel>
        </div>
      ),
    },
    {
      name: 'GovWindow, DevPane',
      use: '<GovWindow title="…" ring="alarm" toolbar={…} status={…}>  <DevPane header={…} glow="warn" pulse focused>',
      govTitle: 'Window Chrome',
      gov: (
        <div className="g-wins">
          <GovWindow
            title="Inbox (37) - Correspondence Web Access"
            ring="warn"
            toolbar={
              <>
                <Button variant="primary" size="sm">New message</Button>
                <ToolbarSep />
                <Button size="sm">Reply</Button>
                <Button size="sm">Forward</Button>
              </>
            }
            status={<><span>Connected</span><span>Items: 1,904</span><span>All mail is a federal record.</span></>}
          >
            <div className="g-well g-paper">Please send containment % before the Secretary wakes up.</div>
          </GovWindow>
        </div>
      ),
      dev: (
        <div className="g-panes">
          <DevPane glow="good" focused className="g-span2" header={<><StatusPill tone="good">working</StatusPill><b>claude-1</b><span className="g-dim">terrain</span><span className="g-dim">focused</span></>}>
            <span className="g-term">Bash(pnpm test) 41 passed</span>
          </DevPane>
          <DevPane glow="warn" pulse header={<><StatusPill tone="warn">waiting</StatusPill><b>claude-2</b></>}>
            <span className="g-ask">Should I proceed?</span>
          </DevPane>
          <DevPane glow="bad" header={<><StatusPill tone="bad" tilt>off the rails</StatusPill><b>claude-3</b></>}>
            <span className="g-term g-bad">Rewriting it in Rust.</span>
          </DevPane>
        </div>
      ),
      game: (
        <Panel title="Glass panel" aside="accent=warn" accent="warn">
          The game layer sits on top of both laptops. Keys, countdowns and hype live here.
        </Panel>
      ),
    },
  ]

  return (
    <div className="g-page" data-clicked={clicked}>
      <header className="g-head">
        <div className="g-title">
          <b>Civilatum kit</b>
          <span>Every primitive in all three worlds. Import from src/ui/kit, read its README.md.</span>
        </div>
        <code className="g-import">{"import { Button, Meter, NumberPop, … } from '../kit'"}</code>
        <div className="g-fit">
          <span>
            Stage fit for this window: <b>×{fit.scale.toFixed(2)}</b>
          </span>
          <span>
            Last click: <b data-testid="clicked">{clicked}</b>
          </span>
        </div>
      </header>
      <div className="g-grid">
        <div className="g-colbg g-colbg-gov" />
        <div className="g-colbg g-colbg-dev" />
        <div className="g-colbg g-colbg-game" />
        <div className="g-label g-label-head" />
        <div className="g-whead g-whead-gov">
          <div className="g-classif">UNCLASSIFIED // FOR OFFICIAL USE ONLY</div>
          <b>world="gov"</b> the work laptop. Square, beige, 11px grey. Keep it ugly.
        </div>
        <div className="g-whead g-whead-dev">
          <b>world="dev"</b> <span>the home laptop. Glowing panes, Recursive, mint means working.</span>
        </div>
        <div className="g-whead g-whead-game">
          <b>world="game"</b> <span>HUD, room, hallway, screens. Anybody, lamp amber, leaning meters.</span>
        </div>
        {rows.map((r) => (
          <Rowset key={r.name} row={r} />
        ))}
      </div>
    </div>
  )
}

function Rowset({ row }: { row: Row }) {
  return (
    <>
      <div className="g-label">
        <b>{row.name}</b>
        <code>{row.use}</code>
      </div>
      <Cell world="gov" title={row.govTitle}>
        {row.gov}
      </Cell>
      <Cell world="dev" title={row.name}>
        {row.dev}
      </Cell>
      <Cell world="game" title={row.name}>
        {row.game}
      </Cell>
    </>
  )
}

function KbdRow() {
  return (
    <Line>
      <Kbd k="Enter" />
      <Kbd k=" " />
      <Kbd k="Escape" />
      <Kbd k="Tab" />
      <Kbd k="ArrowLeft" />
      <Kbd k="ArrowRight" />
      <Kbd k="y" size="sm" />
      <Kbd k="n" size="sm" />
      <Kbd k="1" size="lg" />
      <Kbd k="2" size="lg" />
      <Kbd k="3" size="lg" invert />
    </Line>
  )
}

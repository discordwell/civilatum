// The desktop around the windows: wallpaper notes, the agency notice that never goes away, and the taskbar
// with its tray (presence, VPN, a password that is always about to expire, the clock).
import { useReducer } from 'react'
import type { ReactNode } from 'react'
import { offRails } from '../../sim/systems/agents'
import { fmtClock } from '../../sim/util'
import type { GameState, WorkApp } from '../../sim/types'
import { sfx } from '../audio'
import { PlanNote } from '../call/CallScene'
import { Badge, Button, GovWindow } from '../kit'
import { CALL_APP, CHAT_APP, NOTICES, RULES_PAGES } from './copy'
import { Hammock } from './Slacker'
import { memoryOf } from './memory'
import type { NoticeState } from './memory'
import type { LiveMeeting } from './model'
import { awayLabel } from './model'
import './Chrome.css'

/** The calendar date for a day of the run: the run starts on a Monday. Flavor only. */
export function dateOf(day: number): Date {
  return new Date(2026, 10, 23 + (day - 1)) // Monday 23 November 2026
}
const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export function weekdayOf(day: number): string {
  return WEEKDAY[dateOf(day).getDay()]!
}

/** `notices`, when given, takes the Agency Notice's corner: the work laptop's toasts land there, over nothing you click. */
export function Desktop({ s, joke, notices, children }: { s: GameState; joke: (t: string) => void; notices: ReactNode; children: ReactNode }) {
  return (
    <div className="wd">
      <div className="wd-note wd-tl">
        <b>Office of the Chief Information Officer</b>
        <br />
        Main Building, Room 2214 (the one with the plant)
        <br />
        This desktop is managed. Personal use is monitored.
      </div>
      <div className="wd-note wd-tr">
        <span>Host</span>OCIO-LT0042
        <br />
        <span>User</span>cio.admin
        <br />
        <span>Last reboot</span>
        {40 + s.clock.day} days ago
      </div>
      {children}
      {/* On an improvement plan, HR's form has the corner (user, 2026-12-22), over the joke. */}
      {notices ?? (s.job.plan ? <div className="wd-notice"><PlanNote /></div> : <AgencyNotice joke={joke} at={memoryOf(s).notice} />)}
    </div>
  )
}

/**
 * Pure flavor: each acknowledgment summons the next notice. Nothing here touches the game. Its place lives in the
 * work laptop's memory (`at`), since this screen unmounts every time you look away.
 */
function AgencyNotice({ joke, at }: { joke: (t: string) => void; at: NoticeState }) {
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const { index: i, checked, page } = at
  const set = (patch: Partial<NoticeState>) => {
    Object.assign(at, patch)
    redraw()
  }
  const setChecked = (v: boolean) => set({ checked: v })
  const setPage = (v: number) => set({ page: v })
  const n = NOTICES[i % NOTICES.length]!
  const version = 2 + Math.floor(i / NOTICES.length)
  const next = () => {
    sfx('close', 'work')
    set({ index: i + 1, checked: false, page: -1 })
  }
  const reading = page >= 0
  return (
    <GovWindow className="wd-notice" title="Agency Notice" controls={false} icon={null}>
      <div className="wd-nb">
        <div className="wd-warn">
          <svg viewBox="0 0 26 24" aria-hidden="true">
            <path d="M13 1.5 25 22.5H1z" fill="#f2c230" stroke="#7a5a00" strokeWidth="1.2" />
            <path d="M13 8v7.5" stroke="#2b2b2b" strokeWidth="2.4" />
            <circle cx="13" cy="18.7" r="1.4" fill="#2b2b2b" />
          </svg>
          <span>{reading ? RULES_PAGES[page % RULES_PAGES.length] : n.text.replace('{v}', String(version))}</span>
        </div>
        {n.check && !reading && (
          <label className="wd-chk" onMouseDown={(e) => e.preventDefault()}>
            <input
            type="checkbox"
            checked={checked}
            onChange={() => {
              sfx('click', 'work')
              setChecked(!checked)
            }}
            tabIndex={-1}
          />
            <span className="wd-box" aria-hidden="true" />
            {n.check}
          </label>
        )}
        <small>{reading ? `Page ${page + 1} of 46. Estimated reading time: 3 hr 10 min.` : n.small}</small>
        <div className="wd-btns">
          {reading ? (
            <>
              <Button
                variant="primary"
                block
                onClick={() => {
                  sfx('click', 'work')
                  setPage(page + 1)
                }}
              >
                Next page
              </Button>
              <Button
                block
                onClick={() => {
                  sfx('close', 'work')
                  setPage(-1)
                }}
              >
                Skim the rest
              </Button>
            </>
          ) : (
            <>
              <Button variant="primary" block disabled={!!n.check && !checked} title={n.check && !checked ? 'Check the box first. That is the rule.' : undefined} onClick={next}>
                {n.yes}
              </Button>
              <Button
                block
                onClick={() => {
                  if (i % NOTICES.length === 0) {
                    sfx('open', 'work')
                    setPage(0)
                  }
                  else if (n.no === 'Why') joke('Because the Rules of Behavior say so. See Section 12.1.')
                  else next()
                }}
              >
                {n.no}
              </Button>
            </>
          )}
        </div>
      </div>
    </GovWindow>
  )
}

export type TaskId = 'mail' | 'soc' | 'chat' | 'call' | 'time'

/**
 * The taskbar. Correspondence and Slacker are the two apps that share the big window (user, 2026-11-30: "a second
 * tab, 'Slacker' ... that you have to switch to"): a click brings one to the front. Slacker's button carries its
 * unread badge and flashes while messages wait behind the mail. The SOC and the call bar are always on the desktop:
 * their buttons only flash their window.
 */
export function Taskbar({ s, live, raised, onRaise, onApp, joke }: { s: GameState; live: LiveMeeting | null; raised: TaskId | null; onRaise: (t: TaskId) => void; onApp: (app: WorkApp) => void; joke: (t: string) => void }) {
  const openMail = s.work.emails.filter((e) => e.state === 'open').length
  const hot = s.incident.nodes.filter((n) => n.state === 'probed' || n.state === 'compromised').length
  const openPings = s.work.pings.filter((p) => p.state === 'open').length
  const app = s.work.app
  const away = s.work.presence === 'away'
  const jiggler = s.mods.autoPresence
  const date = dateOf(s.clock.day)
  const expires = Math.max(1, 9 - ((s.clock.day * 3) % 9))
  const task = (id: TaskId, label: ReactNode, badge: ReactNode, on: boolean, click: () => void, extra?: string) => (
    <button type="button" className={`wt-task${on ? ' wt-on' : ''}${extra ? ` ${extra}` : ''}`} onMouseDown={(e) => e.preventDefault()} onClick={click} tabIndex={-1} data-task={id}>
      <span className="wt-task-label">{label}</span>
      {badge}
    </button>
  )
  return (
    <div className="wt">
      <button type="button" className="wt-start" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => joke('The Start menu has been disabled by Group Policy.')}>
        <svg width="12" height="12" viewBox="0 0 12 12" fill="#fff" aria-hidden="true">
          <rect width="5" height="5" />
          <rect x="7" width="5" height="5" />
          <rect y="7" width="5" height="5" />
          <rect x="7" y="7" width="5" height="5" />
        </svg>
        Start
      </button>
      {task('mail', 'Correspondence', <Badge world="gov">{openMail}</Badge>, app === 'mail', () => onApp('mail'))}
      {task(
        'chat',
        <>
          <Hammock size={13} />
          {CHAT_APP}
        </>,
        <Badge world="gov" tone="alarm">{openPings}</Badge>,
        app === 'chat',
        () => onApp('chat'),
        `wt-slacker${app !== 'chat' && openPings > 0 ? ' wt-flash' : ''}`,
      )}
      {task('soc', 'Watchfloor', <Badge world="gov">{hot}</Badge>, raised === 'soc', () => onRaise('soc'))}
      {task('call', CALL_APP, live ? <Badge world="gov" tone="alarm">{live.kind === 'joined' ? 'LIVE' : live.kind === 'ringing' ? 'RING' : 'YOU'}</Badge> : null, raised === 'call', () => onRaise('call'))}
      <button type="button" className="wt-task" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => joke(`Timecard certified: 8.0 hours worked today. It is ${fmtClock(s.clock.minute)}.`)}>
        <span className="wt-task-label">Timecard</span>
      </button>
      <div className="wt-tray">
        {s.mods.crossAlerts && <HomeAlert s={s} />}
        <span className={`wt-presence${away ? ' wt-away' : ''}`} title={away ? 'You show as Away. People notice.' : 'You show as Active.'}>
          <i aria-hidden="true" />
          {away ? (
            <>
              Away <b>{awayLabel(s.work.awaySec)}</b>
            </>
          ) : jiggler ? (
            <>
              Active <small>(mouse jiggler)</small>
            </>
          ) : (
            'Active'
          )}
        </span>
        <span>
          VPN <b>connected</b>
        </span>
        <span className="wt-pw">Password expires in {expires} days</span>
        <span className="wt-managed">Device managed by OCIO-IT</span>
        <span className="wt-clock">
          <b>{fmtClock(s.clock.minute)}</b>
          <br />
          {date.getMonth() + 1}/{date.getDate()}/{date.getFullYear()}
        </span>
      </div>
    </div>
  )
}

/** With cross-laptop alerts researched, the home laptop's state shows up in the government tray. */
function HomeAlert({ s }: { s: GameState }) {
  let waiting = 0
  let trouble = 0
  for (const a of s.agents.list) {
    if (a.status === 'idle' || a.status === 'blocked' || a.status === 'deciding') waiting++
    else if (offRails(a) || a.status === 'limited') trouble++
  }
  const parts = [waiting > 0 && `${waiting} waiting`, trouble > 0 && `${trouble} off the rails`].filter(Boolean)
  return (
    <span className={`wt-home${trouble > 0 ? ' wt-home-bad' : waiting > 0 ? ' wt-home-wants' : ''}`} title="Unrecognized personal device on this network. This has been reported.">
      <i aria-hidden="true" />
      Home laptop: <b>{parts.length > 0 ? parts.join(', ') : 'all agents working'}</b>
    </span>
  )
}

// The Roblox window: VIBESLOP's current build. With no playtest it runs
// the build on autopilot, so the window is worth putting on stream, with a Play button bottom-left (the top-left is the
// build's own HUD, a bottom corner your face's). Play starts a playtest: the current tier's build with exactly
// the unfixed bugs on, driven by the player while the window has focus. B or a click on the game reports a bug; the
// report comes back here as the sim filed it. Publish waits at the end.
import { useEffect, useMemo, useRef, useState } from 'react'
import { BUGS, FEATURES, TIERS, buildOfTier, reportable } from '../../../builds'
import type { BuildViewHandle } from '../../../builds/BuildView'
import { BuildView } from '../../../builds/BuildView'
import type { FeatureId, Tier } from '../../../builds'
import {
  TOTAL_POINTS,
  bugsOf,
  complete,
  playtestInput,
  publishable,
  stampable,
  stillNeed,
  unstamped,
} from '../../../sim/systems/build'
import type { Playtest, TestResult } from '../../../sim/systems/build/types'
import { soundKey } from '../../../sim/systems/senses'
import type { GameState } from '../../../sim/types'
import { usePaneKeys } from '../../keys'
import type { KeyPress } from '../../keys'
import { keyCap } from '../../KeyCap'
import { lendDrive } from '../../save'
import { lastSaid, offerBugLine } from '../../say'
import { act, getState, onEvents, resumedFrom, useGame } from '../../store'
import { camCover, faceRoom } from '../camCover'
import type { Cover } from '../camCover'
import type { BodyProps } from '../types'
import { NEWS_SEC, closeReport, installBuildEvents, lastReport, newBuild } from './events'
import { goalLine, lateLine, nextLine, whyLine } from './result'
import './roblox.css'

installBuildEvents()

/** The Say box's line while a bug is on screen in a playtest: the cue and the bug's name, so it files that bug. */
const BUG_SAY = 'BUG. {bug}'

/**
 * The build playing itself between playtests: no bugs on (they show only when you play), a new drive each time, from
 * the road (its packing panel sat under the report and the dock, text poking out: play-w3d), drawn as a demo with none
 * of a live run's HUD, so a playtest that ended reads as over (play-w3f defect 6).
 */
function Idle({ s, focused, nudge, cover }: { s: GameState; focused: boolean; nudge: number; cover: Cover | null }) {
  const [run, setRun] = useState(0)
  const tier = s.build.tier
  const input = useMemo(() => ({ tier, seed: 101 + run * 7919, bugs: [] }), [tier, run])
  return (
    <div className="rb-game idle" aria-hidden>
      <BuildView
        input={input}
        bot
        demo
        demoKey={<StartKey focused={focused} />}
        onTheRoad
        keys={false}
        cover={cover}
        onReport={() => setRun((r) => r + 1)}
      />
      {nudge > 0 && (
        <p key={nudge} className="rb-start">
          Autopilot: <StartKey focused={focused} />
        </p>
      )}
    </div>
  )
}

/**
 * The key that starts a playtest, as the autopilot's tag and a drive key's nudge say it, where the eye is: on the
 * picture, not under it (play3-first: W did nothing until Enter, and a new player held W for 28 s on "AUTOPILOT, Not a
 * playtest" before reading the line over the dock).
 */
function StartKey({ focused }: { focused: boolean }) {
  return (
    <>
      {!focused && <kbd>{keyCap('roblox')}</kbd>}
      {!focused && ' then '}
      <kbd>↵</kbd> starts a playtest
    </>
  )
}

/**
 * Does the playtest have the keys? Only while its window has the focus and the stream runs: while the stream is paused
 * Esc is the desk's, and resumes it (verify-shell-w3e-r2: Esc on the pause card ended the playtest instead).
 */
export const playtestHasKeys = (s: GameState, focused: boolean): boolean => focused && !s.clock.paused

/**
 * A playtest: the view drives the build at frame rate and reports to the sim (moments about once a second, the report
 * at the end). Esc while the window has the keys ends the playtest, not the stream; Tab while packing stays in the
 * game instead of moving to the next window. While the stream is paused the drive stands still. After a reload it goes
 * on from the tick the page left, which the save kept.
 */
function Play(p: { pt: Playtest; stamps: FeatureId[]; focused: boolean; keys: boolean; paused: boolean; cover: Cover | null }) {
  const { pt, focused, keys, paused, cover } = p
  const view = useRef<BuildViewHandle>(null)
  const input = useMemo(() => playtestInput(getState(), pt), [pt.tier, pt.seed, pt.bugs, pt.known])
  // The same list while it says the same, so the drive is told only of a change.
  const stampsKey = p.stamps.join(',')
  const stamps = useMemo(() => p.stamps, [stampsKey])
  const [from] = useState(() => {
    const drive = resumedFrom()?.drive
    return drive?.seed === pt.seed ? { drive, sent: pt.moments } : null
  })
  useEffect(() => lendDrive(() => view.current?.state() ?? null), [])
  // (play-w3f) SPEC 5: a bug is reported "by a key, a click, a typed prompt or (with speech) by saying it", within its
  // 3 s. Words heard and Say lines sent go to the drive, which files what they name on screen (BuildView say). While a
  // bug is there to report, the Say box offers a line that names it.
  useEffect(() => {
    const stop = onEvents((ev, s) => {
      const v = view.current
      if (!v) return
      if (ev.type === 'stream/words') v.say(ev.words, soundKey, ev.late)
      else if (ev.type === 'stream/said') v.say((lastSaid(s) ?? '').split(/\s+/))
    })
    const offer = window.setInterval(() => {
      const d = view.current?.state()
      const b = d && d.phase === 'drive' ? reportable(d)[0] : undefined
      offerBugLine(b ? BUG_SAY.replace('{bug}', BUGS[b].name.toLowerCase()) : null)
    }, 250)
    return () => {
      stop()
      window.clearInterval(offer)
      offerBugLine(null)
    }
  }, [])
  useEffect(() => {
    if (!keys) return
    const onKey = (e: KeyboardEvent): void => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const packing = view.current?.state().phase === 'pack'
      if (e.key === 'Escape' || (e.key === 'Tab' && packing)) {
        e.stopPropagation()
        e.preventDefault()
        if (e.key === 'Escape' && !e.repeat) view.current?.quit()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [keys])
  return (
    <div
      className="rb-game"
      // A click that only focuses the window is not a bug report (SPEC 10 keeps the same rule for Gacha's board).
      onPointerDownCapture={(e) => {
        if (!focused) e.stopPropagation()
      }}
    >
      <BuildView
        ref={view}
        input={input}
        stampable={stamps}
        keys={keys}
        paused={paused}
        from={from}
        cover={cover}
        onReport={(report) => act({ type: 'build/report', report })}
        onMoments={(moments) => {
          for (const moment of moments) act({ type: 'build/moment', moment })
        }}
        // (verify-keysplay-w3e-r1) A call-out (T) counts only while the hands play: the sim hears it from here.
        onPlayed={() => act({ type: 'stream/played' })}
      />
      <div className="rb-controls">
        <button onClick={() => view.current?.report()} title="Or click the game, within 3 s of seeing it">
          <kbd className="sm-key">B</kbd>Report a bug
        </button>
        <button className="rb-stop" onClick={() => view.current?.quit()}>
          <kbd className="sm-key">Esc</kbd>Stop
        </button>
        {!focused && <span className="rb-hint">Click to play</span>}
      </div>
    </div>
  )
}

/** Where each feature of this build stands: stamped, ready to playtest, bugs to fix, or still being built. */
function featureState(s: GameState, f: FeatureId): { tone: string; text: string } {
  const x = s.build.features[f]
  const known = bugsOf(s, f, 'known').length
  if (x.stamped) return { tone: 'stamped', text: '✓' }
  if (known > 0) return { tone: 'bugs', text: `${known} bug${known === 1 ? '' : 's'}` }
  if (complete(s, f)) return { tone: 'ready', text: 'play it' }
  return { tone: 'building', text: `${Math.floor((100 * x.done) / FEATURES[f].points)}%` }
}

/** What is left of this build before every feature carries a stamp: the playtest stage's to-do list. */
function Checklist({ s }: { s: GameState }) {
  const fs = buildOfTier(s.build.tier).features
  const open = fs.filter((f) => !s.build.features[f].stamped)
  if (fs.length === 0) return null
  return (
    <ul className="rb-list">
      {open.slice(0, 6).map((f) => {
        const st = featureState(s, f)
        return (
          <li key={f} className={st.tone}>
            <span>{FEATURES[f].name}</span>
            <b>{st.text}</b>
          </li>
        )
      })}
      {open.length > 6 && <li className="building">{`and ${open.length - 6} more`}</li>}
      {open.length < fs.length && (
        <li className="stamped">
          <span>{`${fs.length - open.length} stamped`}</span>
          <b>✓</b>
        </li>
      )}
    </ul>
  )
}

/** Up to four names a row each, then how many more. */
function Names({ names, tone }: { names: string[]; tone: string }) {
  const shown = names.length > 4 ? names.slice(0, 3) : names
  return (
    <ul className={`rb-names ${tone}`}>
      {shown.map((n) => (
        <li key={n}>{n}</li>
      ))}
      {shown.length < names.length && <li className="more">{`and ${names.length - shown.length} more`}</li>}
    </ul>
  )
}

/**
 * The playtest as the sim filed it: why it ended, what came back, was filed and stamped, and what would stamp when
 * nothing did (play3-season: the box read "Nothing filed, nothing stamped." whatever ended the drive).
 */
function Report({ s, r }: { s: GameState; r: TestResult }) {
  const next = nextLine(r, s)
  return (
    <section className="rb-report" aria-label="Playtest report">
      <header>
        Playtest over
        <button aria-label="Close" onClick={() => closeReport(s)}>
          ×
        </button>
      </header>
      <p className="rb-why" data-ended={r.ended}>
        {whyLine(r)}
      </p>
      {r.back.length > 0 && (
        <>
          <h4 className="rb-back">IT'S BACK</h4>
          <Names names={r.back.map((b) => BUGS[b].name)} tone="back" />
        </>
      )}
      {r.found.length > 0 && (
        <>
          <h4 className="rb-found">{`Filed ${r.found.length}`}</h4>
          <Names names={r.found.map((b) => BUGS[b].name)} tone="found" />
        </>
      )}
      {r.stamped.length > 0 && (
        <>
          <h4 className="rb-stamped">Stamped</h4>
          <Names names={r.stamped.map((f) => FEATURES[f].name)} tone="stamped" />
        </>
      )}
      {next && <p className="rb-next">{next}</p>}
    </section>
  )
}

/**
 * Before Play: the build's goal within its cap and what it stamps (left out while a report says what would stamp), and
 * a warning when the stream ends before the longest this test can take. Play starts it either way.
 */
function Before({ s, report }: { s: GameState; report: boolean }) {
  const goal = report ? null : goalLine(s)
  const late = lateLine(s)
  if (!goal && !late) return null
  return (
    <div className="rb-before">
      {goal && <p className="rb-goal">{goal}</p>}
      {late && <p className="rb-late">{late}</p>}
    </div>
  )
}

/** A new build, big across the window for a few seconds: on stream it is the reveal. */
function NewBuild({ s }: { s: GameState }) {
  const fresh = newBuild(s)
  if (!fresh) return null
  return (
    <div key={`${fresh.tier}-${fresh.at}`} className="rb-new" style={{ animationDuration: `${NEWS_SEC}s` }}>
      <small>New build</small>
      <b>{TIERS[fresh.tier]!.title}</b>
      {fresh.word && <em>{fresh.word}</em>}
    </div>
  )
}

function Dock({ s }: { s: GameState }) {
  const fs = buildOfTier(s.build.tier).features
  const stamped = fs.filter((f) => s.build.features[f].stamped).length
  const done = s.build.points >= TOTAL_POINTS
  const left = unstamped(s).length
  const ready = publishable(s)
  // A build nobody has played yet: its first playtest is chat's first look at it.
  const unseen = s.build.tier > 0 && !s.build.played.includes(s.build.tier)
  return (
    <div className="rb-dock">
      <button className={`rb-play${unseen ? ' unseen' : ''}`} onClick={() => act({ type: 'build/playtest' })}>
        <i className="rb-tri" />
        Play
        {unseen && <em className="rb-unseen">NEW</em>}
        <kbd className="sm-key">↵</kbd>
      </button>
      {done && (
        <button
          className={`rb-publish${ready ? ' ready' : ''}`}
          onClick={() => act({ type: 'build/publish' })}
          aria-disabled={!ready}
          title={ready ? 'Ship it' : stillNeed(left)}
        >
          Publish
          <kbd className="sm-key">P</kbd>
        </button>
      )}
      <span className="rb-what">
        <b>{TIERS[s.build.tier]!.title}</b>
        {fs.length > 0 && <small>{`${stamped} of ${fs.length} stamped`}</small>}
      </span>
    </div>
  )
}

/** Keys a player tries to drive with: on autopilot they answer with the line that says how to drive. */
const DRIVE_KEYS = /^(?:Key[WASD]|Arrow(?:Up|Down|Left|Right))$/

/**
 * A key in the Roblox window between playtests: Enter plays, a drive key shows how to play ('how'). Null when it is
 * not the window's key, and always while a playtest runs: then every key is the build's.
 */
export function autopilotKey(k: KeyPress, s: GameState): 'play' | 'how' | null {
  if (s.build.playtest) return null
  if (DRIVE_KEYS.test(k.code)) return 'how'
  return k.key === 'Enter' ? 'play' : null
}

/**
 * On autopilot, which key starts a playtest, said plainly over the dock (play-first10: a player held W, A and D for
 * 28 s while chat said "its just a menu"). A drive key pressed on autopilot flashes it (`nudge` counts them). The
 * Baseplate has nothing to play yet, so there it says so rather than "you play" (verify-hands-w3h-r1).
 */
function HowToPlay({ tier, focused, nudge }: { tier: Tier; focused: boolean; nudge: number }) {
  return (
    <p key={nudge} className={`rb-how${nudge > 0 ? ' nudge' : ''}`} data-how>
      Autopilot. {!focused && <kbd className="sm-key">{keyCap('roblox')}</kbd>}
      {!focused && ' then '}
      <kbd className="sm-key">↵</kbd> starts a playtest{tier > 0 ? ': you play.' : '. An empty plate: nothing on it yet.'}
    </p>
  )
}

export default function RobloxBody({ form, focused }: BodyProps) {
  const s = useGame()
  const pt = s.build.playtest
  const [nudge, setNudge] = useState(0)
  // The line comes back after each playtest: it flashes again only for a new drive key, not for an old one.
  const playing = pt !== null
  useEffect(() => {
    if (playing) setNudge(0)
  }, [playing])
  // Enter plays; while a playtest runs, every key is the game's.
  usePaneKeys('roblox', (k) => {
    const does = autopilotKey(k, getState())
    if (does === 'how' && !k.repeat) setNudge((n) => n + 1)
    if (does === 'play' && !k.repeat) act({ type: 'build/playtest' })
    return does !== null
  })
  const report = lastReport(s)
  const roomy = form === 'whole' || form === 'wide'
  const cover = camCover(s, 'roblox')
  return (
    <div className={`sm-roblox${pt ? ' playing' : ''}`} style={faceRoom(cover)}>
      {pt ? (
        <Play
          key={pt.seed}
          pt={pt}
          stamps={stampable(s, pt.tier)}
          focused={focused}
          keys={playtestHasKeys(s, focused)}
          paused={s.clock.paused}
          cover={cover}
        />
      ) : (
        <Idle s={s} focused={focused} nudge={nudge} cover={cover} />
      )}
      {!pt && <NewBuild s={s} />}
      {!pt && (
        <div className="rb-over">
          {report && <Report s={s} r={report} />}
          {roomy && !report && <Checklist s={s} />}
          <Before s={s} report={report !== null} />
          {/* A small window has no room for it under a report: the AUTOPILOT tag and Play say the key. */}
          {(roomy || !report) && <HowToPlay tier={s.build.tier} focused={focused} nudge={nudge} />}
          <Dock s={s} />
        </div>
      )}
    </div>
  )
}

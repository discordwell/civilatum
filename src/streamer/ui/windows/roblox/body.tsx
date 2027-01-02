// The Roblox window: VIBESLOP's current build. With no playtest it runs the build on autopilot in full colour, worth putting
// on the stream, with one big Play and how far the next build is. Play starts a playtest: the current tier's build with
// exactly the unfixed bugs on, driven by the player while the window has focus. B or a click on the game reports a bug. When
// it ends its last picture stays for the stamps (Stamps.tsx). With all of it tested the window is one thing, Publish
// (Publish.tsx), and after that the stream is the show (Launch.tsx). From the day after that on it has the finished game in it (sim/afterwards.ts), and there is
// only that to do with it: to play it.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { BUGS, TIERS, buildOfTier, mayLeave, onWorld, reportable } from '../../../builds'
import type { BuildViewHandle } from '../../../builds/BuildView'
import { BuildView } from '../../../builds/BuildView'
import { FINISHED, FINISHED_TIER, hasFeature } from '../../../builds/ladder'
import { COVER } from '../../../builds/Overlays'
import type { FeatureId } from '../../../builds'
import { FINISHED_TEXT, PLAYTEST_TEXT } from '../../../content/screens'
import { afterwards } from '../../../sim/afterwards'
import { stoodIn } from '../../../sim/systems/shop'
import { carried, ceremony, knowsBugs, lineAt, playtestInput, publishable, roundOf, shownTier, stampable } from '../../../sim/systems/build'
import type { Playtest, TestResult } from '../../../sim/systems/build/types'
import { computerOff } from '../../../sim/systems/happening/off'
import { gameWaits, soundKey } from '../../../sim/systems/senses'
import type { GameState } from '../../../sim/types'
import { gameOut, hushMusic } from '../../audio/engine'
import { filmed, installFootage } from '../../footage'
import { keyCap } from '../../KeyCap'
import { usePaneKeys } from '../../keys'
import type { KeyPress } from '../../keys'
import { begunDrive, lendDrive } from '../../save'
import { lastSaid, offerBugLine } from '../../say'
import { FINISHED_TITLE } from '../../panes'
import { act, getState, onEvents, useGame } from '../../store'
import { camCover, clearFoot, faceCorner, faceNow, grownOver } from '../camCover'
import type { Cover } from '../camCover'
import { mailJustDone } from '../inbox/useInbox'
import type { BodyProps } from '../types'
import { installBuildEvents } from './events'
import { Publish, onPublish, useShowReady } from './Publish'
import { askPublish, useAsked } from './publishing'
import { ahead, bugCount, nothingToTest } from './result'
import { Passing, Stamps } from './Stamps'
import './roblox.css'

installBuildEvents()
installFootage()

/** The Say box's line while a bug is on screen in a playtest: the cue and the bug's name, so it files that bug. */
const BUG_SAY = 'BUG. {bug}'

/**
 * The build playing itself between playtests: no bugs on (they show only when you play), a new drive each time, from the
 * road (its packing panel sat under the window's buttons), drawn as a demo with none of a live run's HUD, so a playtest
 * that ended reads as over (play-w3f defect 6).
 *
 * The finished one goes on where he left it. Before he has played it he would lie asleep in a dark cellar, for nobody is there to wake him: then it begins
 * before the door, in the first sun (`yard.view` on the alp).
 */
const OUTSIDE = { at: [14, 22.4, 56], yaw: -Math.PI / 2 } as const
function Idle({ s, cover, spot }: { s: GameState; cover: Cover | null; spot: ReturnType<typeof onPublish> }) {
  const [run, setRun] = useState(0)
  const tier = shownTier(s)
  const input = useMemo(() => ({ tier, seed: 101 + run * 7919, bugs: [], ...carried(getState(), tier), at: tier === FINISHED_TIER && !getState().build.memory[FINISHED] ? OUTSIDE : null }), [tier, run])
  return (
    <div className="rb-game idle" aria-hidden>
      <BuildView input={input} bot demo onTheRoad keys={false} cover={cover} spot={spot} coverNow={faceNow(s, 'roblox')} corner={faceCorner(s, 'roblox')} onReport={() => setRun((r) => r + 1)} />
    </div>
  )
}

/**
 * Does the playtest have the keys? Only while its window has the focus and the stream runs: while the stream is paused
 * Esc is the desk's, and resumes it (verify-shell-w3e-r2: Esc on the pause card ended the playtest instead).
 */
export const playtestHasKeys = (s: GameState, focused: boolean): boolean => focused && !s.clock.paused

/** So long a playtest shows its first picture whole. */
const TITLE_SEC = 5
/** Of the finished game: so long the way out of it stands there, each time he goes in. */
const LEAVES_SEC = 6
/** In his first so many games Escape stands there by itself: a stranger who was stuck never saw it (2026-12-29). */
const NEW = 2
/** A report with nothing broken to report says so this long, in seconds. */
const NOTHING_SEC = 1.8

/**
 * A playtest: the view drives the build at frame rate and reports to the sim (moments about once a second, the report
 * at the end), and holds its last picture while the stamps fall on it (`over`). Esc while the window has the keys is the
 * view's and ends the playtest, not the stream; Tab while packing stays in the game instead of moving to the next window.
 * While the stream is paused the drive stands still, while he types over his face, and while another window has its place: then, as after a reload, it
 * goes on from the tick it was left at, which save.ts kept.
 */
function Play(p: { s: GameState; pt: Playtest; over: TestResult | null; ready: boolean; stamps: FeatureId[]; focused: boolean; keys: boolean; cover: Cover | null; tight: boolean }) {
  const { s, pt, over, focused, keys, cover } = p
  const view = useRef<BuildViewHandle>(null)
  const input = useMemo(() => playtestInput(getState(), pt), [pt.tier, pt.seed, pt.bugs, pt.known])
  // The same list while it says the same, so the drive is told only of a change.
  const stampsKey = p.stamps.join(',')
  const stamps = useMemo(() => p.stamps, [stampsKey])
  const [from] = useState(() => {
    const drive = begunDrive(pt)
    return drive && { drive, sent: pt.moments }
  })
  // A layout effect is undone before the view has let go of its handle, so what it leaves is the last tick.
  useLayoutEffect(() => lendDrive(() => view.current?.state() ?? from?.drive ?? null), [])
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
      if (e.key !== 'Tab' || view.current?.state()?.phase !== 'pack') return
      e.stopPropagation()
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [keys])
  // A game with music of its own plays it alone: the stream's waits until it is over.
  const tune = !over && (onWorld(pt.tier) || hasFeature(buildOfTier(pt.tier), 'sound'))
  useEffect(() => {
    if (!tune) return
    hushMusic(true)
    return () => hushMusic(false)
  }, [tune])
  // He rolled onto the button at the top and all of it is tested: it asks as the first P does, once SHIP IT has had its second.
  const asks = over !== null && over.goalReached && publishable(s) && s.clock.sec - over.at >= lineAt(over) + 1
  useEffect(() => {
    if (asks) askPublish()
  }, [asks])
  const d = view.current?.state()
  // It never says so over something broken that has come into the picture since, or was reported.
  const said = d?.moments.filter((m) => m.kind === 'falseReport' || m.kind === 'filed').at(-1)
  const nothing = d && said?.kind === 'falseReport' && d.t - said.t < NOTHING_SEC && reportable(d).length === 0
  // Until he has reported two, the button jumps at him while one is on the screen: that is what it is for.
  const now = !knowsBugs(s) && d?.phase === 'drive' && reportable(d).length > 0
  const done = d ? mayLeave(d) : false
  // A playtest may go on for as long as he likes, and the title of what Claude has built meanwhile waits for its end.
  const { arrival } = s.build
  const waits = arrival?.at === null ? TIERS[arrival.tier]!.title : null
  // All that is broken is reported: nothing said so, nor what to do with it (a stranger, 2026-12-29).
  const list = pt.filed.length > 0 && pt.bugs.every((b) => pt.filed.includes(b))
  return (
    <div
      className={`rb-game${grownOver(s, 'roblox') ? ' grown' : ''}`}
      // A click that only focuses the window is not a bug report (SPEC 10 keeps the same rule for Gacha's board).
      onPointerDownCapture={(e) => {
        if (!focused) e.stopPropagation()
      }}
    >
      <BuildView
        ref={view}
        input={input}
        finished={afterwards(s)}
        stampable={stamps}
        ships={(these) => publishable(getState(), these)}
        keys={keys}
        paused={s.clock.paused || gameWaits(s) || computerOff(s)}
        waits={gameWaits(s)}
        sound={gameOut}
        talking={s.senses.talking}
        from={from}
        cover={cover}
        coverNow={faceNow(s, 'roblox')}
        corner={faceCorner(s, 'roblox')}
        onReport={(report) => act({ type: 'build/report', report })}
        onMoments={(moments) => {
          for (const moment of moments) act({ type: 'build/moment', moment })
        }}
        // (verify-keysplay-w3e-r1) A call-out (T) counts only while the hands play: the sim hears it from here.
        onPlayed={() => act({ type: 'stream/played' })}
        onDrawn={(canvas) => filmed('roblox', canvas)}
      />
      {over ? (
        <Stamps s={s} r={over} off={p.ready} />
      ) : afterwards(s) ? (
        <div className="rb-controls">
          {!focused && !p.tight && (
            <span className="rb-hint">
              <kbd className="sm-cap">{keyCap('roblox')}</kbd> or a click to play
            </span>
          )}
          <button className={pt.sec < LEAVES_SEC ? '' : 'stop'} onClick={() => view.current?.quit()}>
            <kbd className="sm-cap">Esc</kbd>
            {FINISHED_TEXT.leave}
          </button>
        </div>
      ) : (
        <>
        <Passing s={s} pt={pt} />
        <div className="rb-controls">
          {/* First the title: it lay on the car's boot, where CAR (back) is written (a newcomer, 2026-12-29). */}
          <button {...COVER} className={nothing ? 'no' : now ? 'now' : pt.sec < TITLE_SEC && pt.filed.length === 0 ? 'later' : undefined} onClick={() => view.current?.report()} title="Or click the game, within 3 s of seeing it">
            <kbd className="sm-cap">B</kbd>
            {nothing ? PLAYTEST_TEXT.nothing : 'Report a bug'}
          </button>
          {nothing ? null : pt.filed.length > 0 ? (
            <b key={pt.filed.length} className="rb-bugs" role="status" {...COVER}>
              {bugCount(pt.filed.length)}
            </b>
          ) : (
            !focused && !p.tight && <span className="rb-hint">Click to play</span>
          )}
          {/* There with the pointer, or while Alt is held; and by itself in his first games, and when something waits for it. */}
          <button className={waits ? 'waits' : done || list || s.build.played.length <= NEW ? '' : 'stop'} onClick={() => view.current?.quit()}>
            <kbd className="sm-cap">{done && !waits ? '↵' : 'Esc'}</kbd>
            {waits ? PLAYTEST_TEXT.waits.replace('{build}', waits) : done ? 'Done' : list ? PLAYTEST_TEXT.list : 'Stop'}
          </button>
        </div>
        </>
      )}
    </div>
  )
}

/** W, A, S or D pressed here: Play jumps. It is the way to drive. */
function useJumps(nudge: number): RefObject<HTMLButtonElement> {
  const play = useRef<HTMLButtonElement>(null)
  const jumped = useRef(nudge)
  useEffect(() => {
    if (nudge === jumped.current) return
    jumped.current = nudge
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const at = (y: number, x = 1, z = 1): Keyframe => ({ transform: `translateY(${y}px) scale(${x}, ${z})` })
    play.current?.animate([at(0), at(4, 1.06, 0.88), at(-26, 0.96, 1.08), at(0, 1.05, 0.9), at(-8), at(0)], { duration: 460, easing: 'ease-in-out' })
  }, [nudge])
  return play
}

/**
 * The window's foot between playtests: Play, large, with how far the next build is; small and grey, with why, when a
 * playtest would test nothing. Beside Publish it comes with the pointer or Alt, as Stop does.
 */
function Foot({ s, focused, nudge, tight }: { s: GameState; focused: boolean; nudge: number; tight: boolean }) {
  const play = useJumps(nudge)
  const ready = publishable(s)
  const spent = nothingToTest(s)
  const far = ready ? null : ahead(s)
  const fresh = shownTier(s) > 0 && !s.build.played.includes(shownTier(s))
  // Each of the small games has something new for whoever comes back. Nobody knew: Play was small and grey once all of it worked.
  const round = fresh ? 0 : roundOf(s, shownTier(s))
  return (
    <div className={`rb-foot${ready ? ' again' : ''}`}>
      <button ref={play} className={`rb-play${(spent && !round) || ready ? ' spent' : ''}`} onClick={() => act({ type: 'build/playtest' })}>
        <i className="tri" />
        Play
        {fresh ? <em>NEW</em> : round > 0 && <em>UPDATE {round + 1}</em>}
        {focused && <kbd className="sm-cap">↵</kbd>}
      </button>
      {!tight && !ready && (spent || far) && (
        <div className="rb-ahead">
          {spent && <b>{spent}</b>}
          {far && <span>{far.text}</span>}
          {far?.share != null && <i style={{ '--f': far.share.toFixed(3) } as CSSProperties} />}
        </div>
      )}
    </div>
  )
}

/** What he has got to in the finished game: "4 of 12 bells · 5 hats". Nothing, as long as there is nothing. */
export function gotTo(s: GameState): string {
  const got = stoodIn(s, shownTier(s))?.got
  const { hats } = s.build
  const T = FINISHED_TEXT
  return [
    got?.unit && got.have > 0 && T.got.replace('{have}', String(got.have)).replace('{need}', String(got.need)).replace('{unit}', got.unit),
    hats.length > 0 && (hats.length === 1 ? T.hat : T.hats.replace('{n}', String(hats.length))),
  ]
    .filter(Boolean)
    .join(' · ')
}

/** The finished game's: its name, Play, and what he has got to in it. */
function FinishedFoot({ s, focused, nudge, tight }: { s: GameState; focused: boolean; nudge: number; tight: boolean }) {
  const play = useJumps(nudge)
  const got = gotTo(s)
  return (
    <div className="rb-foot finished">
      <button ref={play} className="rb-play" onClick={() => act({ type: 'build/playtest' })}>
        <i className="tri" />
        Play
        <kbd className="sm-cap">{focused ? '↵' : keyCap('roblox')}</kbd>
      </button>
      {!tight && (
        <div className="rb-ahead">
          <b>{FINISHED_TITLE}</b>
          {got && <span>{got}</span>}
        </div>
      )}
    </div>
  )
}

/** Keys a player tries to drive with: on autopilot Play answers them. */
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

/** Report a bug and Stop need this much beside your face, and Play, which gets smaller there, this much; with less they stand over it. */
const LEAST_BESIDE = 230
const IDLE_BESIDE = 160
/** Play alone, while your face has grown over the rest for a light. */
const PLAY_BESIDE = 100

export default function RobloxBody({ pane, form, focused }: BodyProps) {
  const s = useGame()
  const pt = s.build.playtest
  // The playtest on the screen: the one that runs, or the last one while its stamps fall.
  const last = useRef<Playtest | null>(null)
  if (pt) last.current = pt
  const over = last.current && last.current.tier === s.build.lastTest?.tier ? ceremony(s) : null
  const on = pt ?? (over && last.current)
  const [nudge, setNudge] = useState(0)
  // Enter plays; while a playtest runs, every key is the game's.
  usePaneKeys('roblox', (k) => {
    const does = autopilotKey(k, getState())
    if (does === 'how' && !k.repeat) setNudge((n) => n + 1)
    if (does === 'play' && !k.repeat && !mailJustDone()) act({ type: 'build/playtest' })
    return does !== null
  })
  const grown = grownOver(s, pane) && form !== 'whole'
  const cover = camCover(s, pane)
  const asked = useAsked()
  useShowReady(s)
  // Once it has asked over the stamps of a playtest, Publish stays there.
  const askedOver = useRef<number | null>(null)
  if (over && asked) askedOver.current = over.at
  const ready = publishable(s) && !pt && (!over || askedOver.current === over.at)
  return (
    <div className={`sm-roblox${pt ? ' playing' : ''}${ready ? ' ready' : ''}`} style={clearFoot(s, pane, grown ? PLAY_BESIDE : on ? LEAST_BESIDE : IDLE_BESIDE)}>
      {on ? (
        <Play
          key={on.seed}
          s={s}
          pt={on}
          over={over}
          ready={ready}
          stamps={stampable(s, on.tier)}
          focused={focused}
          keys={pt !== null && playtestHasKeys(s, focused)}
          cover={cover}
          tight={grown}
        />
      ) : (
        <>
          <Idle s={s} cover={cover} spot={ready ? onPublish(s, pane) : null} />
          {afterwards(s) ? <FinishedFoot s={s} focused={focused} nudge={nudge} tight={grown} /> : <Foot s={s} focused={focused} nudge={nudge} tight={grown} />}
        </>
      )}
      {ready && <Publish s={s} pane={pane} asked={asked} />}
    </div>
  )
}

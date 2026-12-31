import { useEffect, useImperativeHandle, useRef, useState, type ForwardedRef } from 'react'
import type { Out } from '../../ui/audio/synth'
import { DT, mayLeave, setStampable } from './core'
import { botWantsReport, playtestReport, quit, reportBug, wordsReport } from './playtest'
import type { Look } from '../world/types'
import type { BugId, Cover, FeatureId, Moment, PlayState, PlaytestInput, PlaytestReport } from './types'

// What the Roblox window's game does whichever game is up: it runs the playtest at 60 ticks a second from the
// held keys, takes bug reports, tells the stream what happens, and hands the report back when it ends.

export interface BuildViewProps {
  /** Which build, with which bugs on. A new value starts a new playtest. */
  input: PlaytestInput
  /**
   * What a clean goal stamps now, by the simulation's rule, while the drive runs: a feature finished or a bug filed
   * meanwhile changes it (TestState stampable). Left out, the input's.
   */
  stampable?: readonly FeatureId[]
  /** With these stamped too, can the game be published? The button at the top of Big Cheese is lit while it can. */
  ships?: (stamps: readonly FeatureId[]) => boolean
  /** Called once, when the playtest ends: its goal, its cap, the storm, an empty tank or Esc. */
  onReport: (report: PlaytestReport) => void
  /** Moments for the stream as they happen, at most about once a second, and at once for a bug filed or the goal. */
  onMoments?: (moments: Moment[]) => void
  /**
   * The player's input did something in the game (played.ts inputPlays), at most twice a second while it does: the
   * stream reads a playtest as played, not sat in front of.
   */
  onPlayed?: () => void
  /** A picture of a playtest has just been drawn; it can be copied until this frame ends (ui/footage.ts). */
  onDrawn?: (canvas: HTMLCanvasElement) => void
  /** Listen to the keyboard; off while another window has the focus. */
  keys?: boolean
  /** The game is finished: there is nothing in it to report, by key or by click. */
  finished?: boolean
  /** Let the bot drive, and report the bugs it notices. */
  bot?: boolean
  /**
   * What lies over the game and hides it (the desk's facecam), in the view's CSS pixels from its top left, or null when
   * nothing does. A bug shown only under it is not on screen.
   */
  cover?: Cover | null
  /** Where in the picture of the open world he belongs (world/types.ts Look.spot). */
  spot?: Look['spot']
  /** The same as it is at this moment: under a light your face grows, and `cover` stays what it was. Left out, `cover`. */
  coverNow?: Cover | null
  /**
   * The corner your face has, also with nobody in the chair: Big Cheese is laid out round it, and they may be back in a
   * second. Left out, `cover`.
   */
  corner?: Cover | null
  /**
   * Start on the road: the bot gets through the packing before the first frame. For the window's autopilot between
   * playtests, whose packing panel sat under the window's own report and dock.
   */
  onTheRoad?: boolean
  /** The picture opens when the autopilot has played for so many seconds, past the game's own title. */
  underWay?: number
  /**
   * A demo, not a playtest (the Roblox window between playtests): the picture drives on under a small AUTOPILOT
   * tag, and none of the run's HUD or its rear cam is drawn. Read once, when the view starts. (play-w3f defect 6: after
   * a playtest ended, the autopilot drove on under the live HUD, distance and timer running, and the player steered on
   * for a minute believing it was the playtest.)
   */
  demo?: boolean
  /**
   * Where the game's own sounds go: the desk's games bus, null while nothing is to be heard. Left out, it is silent, as it is while the
   * bot plays. Only the mouse has any.
   */
  sound?: () => Out | null
  /** You are talking: the game makes room. */
  talking?: boolean
  /** The stream is paused: the drive stands still, takes no key or click, and tells the stream nothing meanwhile. */
  paused?: boolean
  /** It is paused because you type: the mouse looks round at you meanwhile. */
  waits?: boolean
  /**
   * Carry on a playtest from the tick it was left at, before a reload or a look at another window, instead of starting it
   * over: its state, and how many of its moments the stream already has.
   */
  from?: { drive: PlayState; sent: number } | null
}

/** How many of its moments a playtest has let go of (types.ts WorldTest forgot). */
const forgot = (s: PlayState): number => ('forgot' in s ? s.forgot : 0)

export interface BuildViewHandle {
  /** Report a bug: B, a click, or words a typed prompt or speech supplied. Returns the bugs filed. */
  report(words?: string): BugId[]
  /**
   * Words the player said or typed (playtest.ts wordsReport): they file what they name on screen, or with a cue word
   * everything there, and are only talk otherwise. `key` is the form they came in (speech: sound keys); `late`, how long
   * after they were said they may have come (speech trails the voice).
   */
  say(words: readonly string[], key?: (w: string) => string, late?: number): BugId[]
  /** End the playtest now (Esc). */
  quit(): void
  /** The live state; null while its game is still being loaded. */
  state(): PlayState | null
}

/** What each game does its own way. */
export interface Game<S extends PlayState> {
  begin(): S
  /** A key went down while the game has them (not one held down). */
  onKey?(key: string, s: S, e: KeyboardEvent): void
  /** Esc leaves something inside the game just now, and not the game. */
  keepsEsc?(s: S): boolean
  /** Before a frame's ticks. */
  frame?(s: S): void
  /** One tick, by the held keys or by the bot. True when the player's hands did something in the game. */
  tick(s: S, held: ReadonlySet<string>, bot: boolean): boolean
}

/** Keys that would scroll the page or leave it. */
const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' ', 'Tab'])

/** What moves him, in every game. */
const WALKS = /^(?:[wasd]|Arrow\w+)$/i

export function usePlaytest<S extends PlayState>(
  props: BuildViewProps,
  ref: ForwardedRef<BuildViewHandle>,
  game: Game<S>,
): { state: () => S; advance: (now: number) => S; report: () => void } {
  const { input, from = null } = props
  const begin = (): S => (from ? (structuredClone(from.drive) as S) : game.begin())
  const inputKey = `${input.tier}|${input.seed}|${[...input.bugs].sort().join(',')}`
  const stateRef = useRef<S | null>(null)
  const begun = useRef(inputKey)
  if (stateRef.current === null) stateRef.current = begin()
  const state = (): S => stateRef.current!
  const [, setFrame] = useState(0)
  // Callbacks and flags change without restarting the playtest.
  const live = useRef({ props, game })
  live.current = { props, game }
  const run = useRef({ advance: (_now: number): void => {}, handIn: () => {}, reported: false })

  // Handed in at once: a picture that has stopped moving would never do it.
  const stop = (): void => {
    quit(state())
    run.current.handIn()
  }
  useImperativeHandle(ref, () => ({
    report: (words?: string) => reportBug(state(), words),
    say: (words, key, late) => wordsReport(state(), words, key, late),
    quit: stop,
    state,
  }))

  useEffect(() => {
    if (begun.current !== inputKey) stateRef.current = begin()
    begun.current = inputKey
    const s = stateRef.current!
    const held = new Set<string>()
    let reported = false
    let momentsSent = from?.sent ?? 0
    const unsent = (): Moment[] => s.moments.slice(Math.max(0, momentsSent - forgot(s)))
    let lastMomentsAt = 0
    let played = false
    let lastPlayedAt = 0
    let stamps: readonly FeatureId[] | undefined
    // The clock starts with the first frame, a quarter of a tick ahead: on a screen of 60 or of 120 pictures a second each tick
    // then comes in its turn, and never two in one frame and none in the next.
    const AHEAD = DT / 4
    let acc = AHEAD
    let last: number | null = null
    let frames = 0
    run.current.reported = false

    const keyName = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key)
    const onKey = (e: KeyboardEvent) => {
      const { props: p, game: g } = live.current
      // Whoever still holds W when the line he types is said drives on.
      if (p.waits && WALKS.test(e.key)) held.add(keyName(e))
      if (p.keys === false || p.paused) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      const k = keyName(e)
      if (GAME_KEYS.has(e.key)) e.preventDefault()
      // One that was down before the game was there only ever repeats: it is held all the same.
      held.add(k)
      // The game's, whatever it ends there: the desk round it would pause the stream.
      if (k === 'Escape') e.stopPropagation()
      if (e.repeat) return
      // Alt+B is the desk's: whoever kept the parrot with it had reported a bug as well (a newcomer, 2026-12-29).
      if (k === 'b' && !p.finished && !e.altKey && !e.ctrlKey && !e.metaKey) run.current.reported = true
      if (k === 'Escape' && !g.keepsEsc?.(s)) stop()
      if (k === 'Enter' && mayLeave(s)) s.closing!.tick = s.tick
      g.onKey?.(k, s, e)
    }
    const onKeyUp = (e: KeyboardEvent) => held.delete(keyName(e))
    const onBlur = () => held.clear()
    // On the way down (the capture phase), where the Roblox window stops Tab while packing: listening on the way back up,
    // the view never saw it, and it skipped nothing on the desk (verify-builds2-w3e-r1).
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)

    run.current.handIn = () => {
      const { props: p } = live.current
      if (p.paused || s.phase !== 'over' || reported) return
      reported = true
      const rest = unsent()
      if (p.onMoments && rest.length > 0) p.onMoments(rest)
      p.onReport(playtestReport(s))
    }
    run.current.advance = (now: number) => {
      const { props: p, game: g } = live.current
      // A paused stream: the drive stands where it was, and goes on from that tick (verify-shell-w3e-r2).
      if (!p.paused) acc += Math.min(0.1, (now - (last ?? now)) / 1000)
      last = now
      if (p.stampable && p.stampable !== stamps) {
        stamps = p.stampable
        setStampable(s, stamps)
      }
      g.frame?.(s)
      let ticks = 0
      while (acc >= DT && ticks < 5) {
        if (run.current.reported || (p.bot && botWantsReport(s))) reportBug(s)
        run.current.reported = false
        if (g.tick(s, held, p.bot ?? false)) played = true
        acc -= DT
        ticks++
      }
      if (ticks === 5) acc = AHEAD
      const sending = !p.paused
      // A bug filed or the goal reached goes at once: the sim files from them what the stream keeps if it ends now.
      const news = unsent()
      const urgent = news.some((m) => m.kind === 'filed' || m.kind === 'goal' || m.kind === 'hat')
      if (sending && p.onMoments && news.length > 0 && (urgent || now - lastMomentsAt > 1000)) {
        p.onMoments(news)
        momentsSent = forgot(s) + s.moments.length
        lastMomentsAt = now
      }
      if (sending && played && p.onPlayed && now - lastPlayedAt >= 500) {
        p.onPlayed()
        played = false
        lastPlayedAt = now
      }
      run.current.handIn()
      if (++frames % 2 === 0) setFrame(frames)
    }
    return () => {
      run.current.advance = run.current.handIn = () => {}
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
    // The playtest restarts only when its input changes, not when the parent re-renders with a new array.
  }, [inputKey])

  return {
    state,
    advance: (now) => {
      run.current.advance(now)
      return state()
    },
    report: () => {
      const { paused, finished } = live.current.props
      if (!paused && !finished) run.current.reported = true
    },
  }
}

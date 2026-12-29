// The senses system: what the player's mouth and face are doing, from the microphone, speech, the camera or the keys.
// Each sense arrives as an action; this keeps the talk meter, the face and its swings, the words just heard, and the
// two-track combo (talking while typing). What they are worth to chat is the audience system's business.
import type { Action, GameState, System } from '../../types'
import { clamp, emit, pushSpan, spanShare } from '../../util'
import { deadwatchReturning } from '../audience'
import { autoPlaying, handPlaying } from '../gacha'
import { openLine } from '../guests'
import { computerOff } from '../happening/off'
import { DEADWATCH, deadwatchStatus, endingNow } from '../deadwatch'
import { soundKey } from './sound'
import { SENSES } from './tuning'
import type { CameraRead, Expr, HandsGame, SensesAction, SensesState, TalkTick, Valence, Via } from './types'

export { SENSES, soundKey }

/** A time long before any stream's 0 s. Not -Infinity: a save is JSON, and JSON has no infinities. */
const LONG_AGO = -1e9

const isSenses = (a: Action): a is SensesAction => a.type.startsWith('stream/')

/** What reaches the game with nobody's hand in it: the devices' own reports. */
const NO_HAND = new Set<Action['type']>(['stream/voice', 'stream/heard', 'stream/face', 'stream/senses', 'stream/calibrate'])

/** A hand did something: a key, a press, or a match played by its report. */
const byHand = (a: Action): boolean => (a.type === 'deadwatch/report' ? a.report.status.kind !== 'idle' : !NO_HAND.has(a.type))

type Carried = Pick<SensesState, 'config' | 'camera' | 'bestTwoTrackSec' | 'gear'>

function fresh({ config, camera, bestTwoTrackSec, gear }: Carried): SensesState {
  return {
    config,
    voice: { speaking: false, level: 0, yell: false, at: LONG_AGO },
    say: { chars: 0, airUntil: 0 },
    line: { open: null, keyAt: LONG_AGO, saidAt: LONG_AGO, backAt: 0 },
    playedAt: LONG_AGO,
    fullAt: LONG_AGO,
    cameAt: LONG_AGO,
    talking: false,
    chatHears: false,
    talkCredit: 0,
    mic: { talkSec: 0, gapSec: 0, held: false, waitingSec: 0 },
    heardAt: LONG_AGO,
    talkLog: [],
    silentSec: 0,
    camera,
    hold: { expr: 'neutral', until: 0 },
    expr: 'neutral',
    neutralSec: 0,
    faceLog: [],
    heard: [],
    speechGestureAt: LONG_AGO,
    twoTrack: { combo: 0, credit: 0, armed: true, keyAt: LONG_AGO, mash: false, words: [] },
    today: { liveSec: 0, talkSec: 0, deadAirSec: 0, twoTrackSec: 0, longestSilentSec: 0 },
    bestTwoTrackSec,
    gear,
  }
}

export const sensesSystem: System = {
  id: 'senses',
  init(s) {
    s.senses = fresh({
      config: { mic: 'off', camera: false },
      camera: null,
      bestTwoTrackSec: 0,
      gear: { excited: false, angry: false },
    })
  },
  // Times are clock seconds, which start again at 0 each stream: today starts clean. The camera reports only changes,
  // so its last read carries over, and so does the gear check done before it.
  onGoLive(s) {
    const v = s.senses
    const c = v.camera
    s.senses = fresh({ ...v, camera: c && { ...c, at: 0, bigSince: c.big ? LONG_AGO : 0 } })
  },
  // (privacy) The words heard are pruned on live ticks, which stop with the stream and while it pauses: they go then,
  // so no word the player said waits in the state (and its save) through a pause, the summary or the night.
  onDayEnd(s) {
    s.senses.bestTwoTrackSec = Math.max(s.senses.bestTwoTrackSec, s.senses.today.twoTrackSec)
    s.senses.heard = []
  },
  onEvent(s, ev) {
    if (ev.type === 'clock/paused' && ev.paused) s.senses.heard = []
  },
  tick(s, dt) {
    const v = s.senses
    const now = s.clock.sec
    if (v.line.open !== null && !handsOnGame(s)) v.line.open = null
    // What he did in a playtest was a moment ago for as long as it waits for his words.
    if (waitsForWords(s)) v.playedAt += dt
    if (handsFull(s)) v.fullAt = now
    const mic = micSpeaking(s)
    v.talking = mic || now < v.say.airUntil
    hearTalk(s, mic, dt)
    const wasSilent = v.silentSec
    // Nobody asks whether he is there while they watch him type.
    v.silentSec = v.chatHears ? 0 : now - v.line.keyAt <= SENSES.typedGapSec ? v.silentSec : v.silentSec + dt
    if (wasSilent < SENSES.deadAirSec && v.silentSec >= SENSES.deadAirSec) emit(s, { type: 'stream/deadAir' })
    v.today.liveSec += dt
    v.today.talkSec += v.talkCredit
    if (v.silentSec > SENSES.deadAirSec) v.today.deadAirSec += dt
    v.today.longestSilentSec = Math.max(v.today.longestSilentSec, v.silentSec)

    // The face: a held emote or reaction first, else the camera's read, else (keys) neutral, drifting to bored. A held
    // face is a face shown, so the drift starts again after it, as after a face the camera counted: a keys player's
    // grin is the same state from keys (SPEC 6). (user, 2026-12-14) "as the player you should look like you're having
    // fun while you're talking to this game." On keys the face is awake for as long as the hands are (handle), and what
    // it does by itself meanwhile (ui/windows/facecam/you.ts) is neutral here.
    settleCamera(s)
    const seen = onCamera(v)
    const base: Expr = seen ? v.camera!.shown : 'neutral'
    const shown: Expr = now < v.hold.until ? v.hold.expr : base
    v.neutralSec = shown === 'neutral' ? v.neutralSec + dt : 0
    v.expr = shown === 'neutral' && v.neutralSec > (seen ? SENSES.boredAfterSec : SENSES.asleepAfterSec) ? 'bored' : shown
    // Who sits still while his game comes out holds his breath: a camera reads ten seconds of that as bored.
    if (s.build.launch && v.expr === 'bored') v.expr = 'neutral'
    pushSpan(v.faceLog, v.expr, dt, SENSES.faceWindowSec)

    v.heard = v.heard.filter((h) => now - h.at <= SENSES.heardKeepSec)

    // Two-track: the microphone hears you, as counted, while a prompt key went in within the last half second.
    const t = v.twoTrack
    const on = mic && v.mic.held && now - t.keyAt <= SENSES.twoTrackKeySec
    t.combo = clamp(t.combo + (on ? SENSES.twoTrackUp * (t.mash ? 0.5 : 1) : -SENSES.twoTrackDown) * dt, 0, 1)
    t.credit = twoTrackCredit(s)
    if (on) v.today.twoTrackSec += dt
    if (t.armed && t.combo >= 1) {
      t.armed = false
      emit(s, { type: 'stream/twoTrackFull' })
    } else if (!t.armed && t.combo < SENSES.twoTrackRearm) t.armed = true
  },
  handle(s, a) {
    const v = s.senses
    if (!onCamera(v) && byHand(a)) v.neutralSec = 0
    if (!isSenses(a)) return false
    const now = s.clock.sec
    // The camera's read and the gear check count in every phase: the gear check can be done before a stream.
    if (a.type === 'stream/senses') {
      v.config = { mic: a.mic, camera: a.camera }
      emit(s, { type: 'stream/configured', mic: a.mic, camera: a.camera })
    } else if (a.type === 'stream/face') readFace(s, a.expr, a.strength)
    else if (a.type === 'stream/calibrate') {
      if (a.sense === 'camera') v.gear = { excited: false, angry: false }
      emit(s, { type: 'stream/calibrating', sense: a.sense })
    }
    // A paused stream takes no play, as Deadwatch and Gacha Gamblor take none (verify-playfix-w3g-r1: words said in a
    // pause went back into `heard` and filed a playtest's bugs, and STREAMER.md says the words go when it pauses).
    if (s.clock.phase !== 'live' || s.clock.paused) return true
    switch (a.type) {
      case 'stream/voice': {
        const yelled = a.yell && !(v.voice.yell && now - v.voice.at <= SENSES.voiceStaleSec)
        followMeter(s, a.ms)
        v.voice = { speaking: a.speaking, level: a.level, yell: a.yell, at: now }
        if (a.ms !== undefined) v.voice.ms = a.ms
        if (yelled) gesture(s, 0, 'voice')
        break
      }
      case 'stream/heard': {
        const words = a.words.map(soundKey).filter((w) => w.length > 0)
        if (words.length === 0) break
        v.heardAt = now
        v.heard.push({ words, at: now })
        emit(s, { type: 'stream/words', words, raw: a.words, final: a.final, ...(a.typed && { typed: true }), late: SENSES.heardLateSec })
        const shout = words.find((w) => w in SENSES.exclaim)
        if (shout && now - v.speechGestureAt >= SENSES.speechGestureGapSec) {
          v.speechGestureAt = now
          gesture(s, SENSES.exclaim[shout]!, 'speech')
        }
        break
      }
      case 'stream/emote':
        v.hold = { expr: a.expr, until: now + SENSES.emoteSec }
        gesture(s, a.expr === 'happy' ? 1 : -1, 'keys')
        break
      case 'stream/say':
        v.say.chars = Math.min(SENSES.sayMaxChars, v.say.chars + Math.max(0, Math.floor(a.keys)))
        break
      case 'stream/sayBack':
        if (a.to >= 0 && a.to < v.say.chars) v.say.chars = Math.floor(a.to)
        break
      case 'stream/sayEnter': {
        const chars = v.say.chars
        if (chars === 0) break
        v.say.chars = 0
        // Words that waited in it since a click on the game have no key of their own: the line is shut all the same.
        if (v.line.open !== null || v.line.keyAt > LONG_AGO) {
          const waited = gameWaits(s)
          v.line = { open: null, keyAt: LONG_AGO, saidAt: now, backAt: waited ? now + SENSES.handsBackSec : 0 }
        }
        v.say.airUntil = Math.min(now + SENSES.airQueueMaxSec, Math.max(now, v.say.airUntil) + chars / SENSES.airCharsPerSec)
        emit(s, a.to === undefined ? { type: 'stream/said', chars } : { type: 'stream/said', chars, to: a.to })
        break
      }
      case 'stream/line':
        v.line.open = a.open && handsOnGame(s) ? now : null
        if (!a.open) v.line.keyAt = LONG_AGO
        break
      case 'stream/typing':
        v.line.keyAt = a.words ? now : LONG_AGO
        break
      case 'stream/played':
        v.playedAt = now
        break
      case 'stream/callout': {
        const game = handsOnGame(s)
        // (play-w3f defect 3) With a guest's line open, T is the reply to them, and else to the viewer who asks: every key
        // is the game's, so it is the keys player's one way to answer there. A reply is about the line, not the game, so
        // it needs no play.
        const line = openLine(s)
        const here = s.happening.on?.ask
        const ask = line || here ? null : s.chat.ask
        if (!game || (!line && !here && !ask && !canCallOut(s))) break
        const until = now + SENSES.calloutSec
        v.say.airUntil = Math.max(v.say.airUntil, until)
        const to = line ? `guest:${line.id}` : here ? `happening:${here.id}` : ask ? `ask:${ask.id}` : undefined
        emit(s, { type: 'stream/calledOut', game, until, ...(to && { to }) })
        break
      }
    }
    return true
  },
}

/**
 * The game that has the player's keys, or null: Deadwatch or Gacha Gamblor while its window has focus, the Roblox
 * window while it has focus and a playtest runs (between playtests its one key is Enter). There every key is the
 * game's and the Say box, which needs chat's focus, is out of reach, so a call-out (T) is the keys player's mouth.
 * (user, 2026-12-14) "if you're playing and you're engaging and you're responding, you still have to talk and respond
 * to people in the chat"; "if you're just sitting around in Deadwatch or if you're just playing on autopilot, people
 * are just going to be so annoyed". So a call-out is a press each time, never a held key or an idle one: one press is
 * one line of SENSES.calloutSec on the air, from the press, and a press while a line is on the air starts the next
 * from then instead of banking. What it is worth is hearTalk's to say: the same as a Say line's air. While a guest's
 * line is open a call-out is the reply to it instead, and answers it (play-w3f defect 3); so it is to a viewer's ask.
 */
export function handsOnGame(s: GameState): HandsGame | null {
  const p = s.desk.focus
  if (p === 'gacha' || p === 'deadwatch') return p
  return p === 'roblox' && s.build.playtest !== null ? 'roblox' : null
}

/**
 * The game under his hands stands still: he types into the line over his face, or has just said what stood there. The machine
 * needs no waiting, and in a match's ending there is nobody to wait.
 */
export function gameWaits(s: GameState): boolean {
  const { open, backAt } = s.senses.line
  const game = handsOnGame(s)
  return (game === 'roblox' || (game === 'deadwatch' && endingNow(s) === null)) && (computerOff(s) || open !== null || s.clock.sec < backAt)
}

/** And chat takes it for a paused game, for no longer than any trip of the hands. */
export const waitsForWords = (s: GameState): boolean =>
  gameWaits(s) && s.clock.sec - (s.senses.line.open ?? s.clock.sec) < DEADWATCH.awaySec

/** He is in the middle of a line typed by hand, or chat is just answering it: midnight and a lesson let him finish. */
export function midLine(s: GameState, idle: number = SENSES.lineIdleSec): boolean {
  const { open, keyAt, saidAt } = s.senses.line
  const now = s.clock.sec
  // Words left in the Say box while his hands are elsewhere are no line he is at.
  const at = open !== null ? Math.max(open, keyAt) : s.desk.focus === 'chat' ? keyAt : LONG_AGO
  return now - at <= idle || now - saidAt <= SENSES.lineHeardSec
}

/**
 * Are the hands playing the game that has the keys? A call-out is a line about what they are doing there, so with
 * nothing happening in the game it says nothing (verify-keysplay-w3e-r1: T mashed on a playtest's pack screen, never
 * packing or driving, held chat better than driving and calling out). Deadwatch: its report reads active play, neither
 * idle nor autopilot (verify-keysplay-w3e-r3: T earned talk while the aim sat frozen; the owner's "if you're just
 * playing on autopilot, people are just going to be so annoyed" above); or a trip's pause holds it, or the keys came
 * back to it a moment ago and its report has not seen the hands yet (audience deadwatchReturning; verify-busy-w3l-r3: a
 * T pressed the moment the keys came back said nothing, the last report still "unfocused"). Gacha Gamblor: a ball dropped by hand lately,
 * or Claude Auto-Spin dropping them, which leaves the player the talking. A playtest: the build took the player's input
 * within SENSES.playedSec (stream/played).
 */
export function handsPlaying(s: GameState): boolean {
  const game = handsOnGame(s)
  if (game === 'deadwatch') return deadwatchStatus(s).kind === 'active' || deadwatchReturning(s)
  if (game === 'gacha') return handPlaying(s) || autoPlaying(s)
  return game === 'roblox' && s.clock.sec - s.senses.playedAt <= SENSES.playedSec
}

/** T has a call-out for him: his hands play, or have only just begun to by pressing it (a match nobody has touched yet). */
export function canCallOut(s: GameState): boolean {
  if (handsPlaying(s)) return true
  const st = deadwatchStatus(s)
  return handsOnGame(s) === 'deadwatch' && st.kind === 'idle' && st.why === 'no-input'
}

/**
 * A game has both his hands: a wave of Deadwatch or a playtest. Meanwhile no clock runs, on an ask, a name, a wrong turn, a
 * guest's line or a letter, and nothing that needs other keys comes. Not at the slot machine nor in a terminal: there the
 * crowding is the fun.
 */
export function handsFull(s: GameState): boolean {
  const game = handsOnGame(s)
  if (game !== 'deadwatch') return game === 'roblox'
  const { last } = s.deadwatch
  return last?.phase === 'play' && s.clock.sec - last.at <= DEADWATCH.staleSec
}

/**
 * Whether something that needs other keys than the game's may come now: a name, a wrong turn, a question from Claude. What
 * waited for his hands comes one at a time once they are free.
 */
export function roomFor(s: GameState): boolean {
  const { fullAt, cameAt } = s.senses
  const now = s.clock.sec
  return !handsFull(s) && (now - fullAt > SENSES.breatherSec || now - cameAt >= SENSES.apartSec)
}

/** It came. */
export const came = (s: GameState): void => void (s.senses.cameAt = s.clock.sec)

/** A line of his goes on the air: he says it, and it is talk for as long as its letters take. */
export function sayAloud(s: GameState, text: string): void {
  const v = s.senses
  const sec = Math.max(SENSES.calloutSec, text.length / SENSES.airCharsPerSec)
  v.say.airUntil = Math.max(v.say.airUntil, s.clock.sec + sec)
}

/** He grins now, by the key pressed this moment too. */
export function smiling(s: GameState): boolean {
  const { hold, expr } = s.senses
  return (s.clock.sec < hold.until ? hold.expr : expr) === 'happy'
}

/** A camera reads the face; without one it is the keys player's, which lives by itself. */
const onCamera = (v: SensesState): boolean => v.config.camera && v.camera !== null

const isPole = (e: Expr): e is 'happy' | 'frustrated' => e === 'happy' || e === 'frustrated'

/**
 * The face the game takes from a camera read at clock second `now`: a happy or frustrated read counts only once it is
 * big and held, so a polite smile or a slight frown is a neutral face, and held ten seconds it reads bored like any
 * other.
 */
export const cameraFace = (c: CameraRead, now: number): Expr =>
  isPole(c.expr) && !(c.big && now - c.bigSince >= SENSES.bigFaceHoldSec) ? 'neutral' : c.expr

/**
 * A camera read arrives. Its face is big from SENSES.bigFace and stays big while over SENSES.bigFaceKeep. A big face
 * ticks off its half of the gear check at once (off stream no clock runs to hold it by). A face named outright, with
 * no strength (a bot, a script), is big and held already.
 */
function readFace(s: GameState, expr: Expr, strength: number | undefined): void {
  const v = s.senses
  const now = s.clock.sec
  const was = v.camera
  const stays = was?.big === true && was.expr === expr
  const big = isPole(expr) && (strength === undefined || strength >= (stays ? SENSES.bigFaceKeep : SENSES.bigFace))
  const bigSince = strength === undefined ? LONG_AGO : stays && big ? was.bigSince : now
  v.camera = { expr, strength: strength ?? 1, at: now, big, bigSince, shown: was?.shown ?? 'neutral' }
  if (big && expr === 'happy') v.gear.excited = true
  if (big && expr === 'frustrated') v.gear.angry = true
  settleCamera(s)
}

/** The camera's face as of now; live, a face that newly counts is a reaction. */
function settleCamera(s: GameState): void {
  const c = s.senses.camera
  if (!c) return
  const face = cameraFace(c, s.clock.sec)
  if (face === c.shown) return
  c.shown = face
  if (s.clock.phase === 'live' && isPole(face)) gesture(s, face === 'happy' ? 1 : -1, 'camera')
}

function gesture(s: GameState, valence: Valence, via: Via): void {
  emit(s, { type: 'stream/gesture', valence, via })
}

/**
 * Does chat hear the player talk this tick? The rule, in one place. A Say line or a call-out on the air (say.airUntil)
 * counts at once, and so do words the on-device speech model recognized (they arrive only from speech). What chat
 * hears is all the stream knows of talk: silence ends while it hears (silentSec, so chat stops asking and fans stop
 * leaving), the talk share counts it, and the ad read moves by it. Two-track does not: it is the microphone's held talk
 * while prompt keys go in (tick), which a Say line or a call-out never is. The level meter's talk counts only once
 * its stretch has held SENSES.talkHoldSec of talk, the stretch going on across gaps of up to SENSES.talkGapSec: the
 * meter hears the game's own music through speakers as blips of talk, and a blip must not end a silence. Once the
 * stretch holds, its talk counts from its first tick, so real talk is credited whole and a blip never is. The
 * stretch is timed by the meter's clock while its reports carry it (followMeter), else by the ticks. Sets chatHears,
 * talkCredit and the talk log.
 */
function hearTalk(s: GameState, mic: boolean, dt: number): void {
  const v = s.senses
  const now = s.clock.sec
  if (!metered(s)) extend(v, mic, dt)
  const words = now - v.heardAt <= SENSES.heardTalkSec
  let credit = 0
  // Timed by the meter, the last of a stretch's talk is counted when the report that it stopped arrives: a stretch
  // can reach the hold just after its talk ends, and then chat heard it all the same.
  const holds = !v.mic.held && ((mic && words) || v.mic.talkSec >= SENSES.talkHoldSec - EPS)
  if (holds) {
    v.mic.held = true
    credit = v.mic.waitingSec
    v.mic.waitingSec = 0
    settleWaiting(v.talkLog, 'talk')
  }
  const hears = (mic && v.mic.held) || words || now < v.say.airUntil
  v.chatHears = hears || holds
  if (hears) credit += dt
  else if (mic) v.mic.waitingSec += dt
  v.talkCredit = credit
  const typed = now - v.twoTrack.keyAt <= SENSES.typedGapSec
  pushSpan<TalkTick>(v.talkLog, hears ? 'talk' : mic ? 'waiting' : typed ? 'typed' : 'quiet', dt, SENSES.talkWindowSec)
}

const EPS = 1e-9

/** The microphone's stretch goes on by `sec` of talk or of quiet; a gap over SENSES.talkGapSec ends it. */
function extend(v: SensesState, talk: boolean, sec: number): void {
  const m = v.mic
  if (talk) {
    m.talkSec += sec
    m.gapSec = 0
  } else if ((m.talkSec > 0 || m.held) && (m.gapSec += sec) > SENSES.talkGapSec + EPS) {
    if (!m.held) settleWaiting(v.talkLog, 'quiet')
    v.mic = { talkSec: 0, gapSec: 0, held: false, waitingSec: 0 }
  }
}

/** The microphone's reports carry the meter's clock, and the last one is fresh: they time the stretch. */
const metered = (s: GameState): boolean =>
  s.senses.voice.ms !== undefined && s.clock.sec - s.senses.voice.at <= SENSES.voiceStaleSec

/**
 * A report with the meter's clock arrives: the stretch goes on by the meter's time since the last one, in that one's
 * state (a report comes at once whenever talk starts or stops, so the state held all along). The meter runs on the
 * page's main thread, behind the audio by however far the page has fallen behind, and under load that lag grows and
 * shrinks; ticks would give the last report's state whatever time the page took to deliver the next one.
 * (verify-polish-w3e-r1: in Chrome at a machine load of about 100, a blip of talk the meter heard as under a second
 * held the 1 s rule in the sim's ticks and ended a silence.)
 */
function followMeter(s: GameState, ms: number | undefined): void {
  const v = s.senses
  const was = v.voice
  if (ms === undefined || was.ms === undefined || ms <= was.ms || !metered(s)) return
  extend(v, was.speaking && v.config.mic !== 'off', (ms - was.ms) / 1000)
}

/** The microphone's waiting talk turns out talk (its stretch held) or quiet (it ended first). */
function settleWaiting(log: { v: TalkTick }[], to: TalkTick): void {
  for (const x of log) if (x.v === 'waiting') x.v = to
}

/** The microphone hears speech now (a report within the last half second). Say lines are not the microphone. */
function micSpeaking(s: GameState): boolean {
  const v = s.senses
  return v.config.mic !== 'off' && v.voice.speaking && s.clock.sec - v.voice.at <= SENSES.voiceStaleSec
}

/**
 * How sure the game is that talk and typing are two tracks. Keys alone: 0, one keyboard carries one track. Voice
 * level: 0.7, it cannot tell what you said. Speech: 1, or 0.3 when what you just said is the prompt read aloud.
 */
function twoTrackCredit(s: GameState): number {
  const v = s.senses
  if (v.config.mic === 'off') return 0
  const said = v.heard.filter((h) => s.clock.sec - h.at <= 3).flatMap((h) => h.words)
  if (v.config.mic === 'level' || said.length === 0 || v.twoTrack.words.length === 0) return SENSES.creditLevel
  const prompt = new Set(v.twoTrack.words)
  const shared = said.filter((w) => prompt.has(w)).length / said.length
  return shared >= SENSES.readAloudShare ? SENSES.creditReadAloud : SENSES.creditSpeech
}

// ---------- for other systems ----------

/** Share of the last 10 s spent talking, as counted, 0..1: a prompt typed counts as SENSES.typedTalk of it. */
export const talkShare = (s: GameState): number =>
  spanShare(s.senses.talkLog, (t) => t === 'talk') + SENSES.typedTalk * spanShare(s.senses.talkLog, (t) => t === 'typed')

/**
 * The face over the last 30 s: the shares of happy, frustrated and bored (away included), and the swings between
 * happy and frustrated, a neutral gap of up to 3 s between them still counting.
 */
export function faceStats(s: GameState): { happy: number; frustrated: number; bored: number; swings: number } {
  const log = s.senses.faceLog
  let swings = 0
  let pole: Expr | null = null
  let gap = 0
  for (const x of log) {
    if (x.v === 'happy' || x.v === 'frustrated') {
      if (pole && pole !== x.v && gap <= 3) swings++
      pole = x.v
      gap = 0
    } else if (x.v === 'neutral') gap += x.sec
    else pole = null
  }
  return {
    happy: spanShare(log, (e) => e === 'happy'),
    frustrated: spanShare(log, (e) => e === 'frustrated'),
    bored: spanShare(log, (e) => e === 'bored' || e === 'away'),
    swings,
  }
}

/** A reaction holds the face on its expression for a while (stream.md 6). */
export function holdFace(s: GameState, expr: Expr, sec: number): void {
  const v = s.senses
  v.hold = { expr, until: Math.max(v.hold.expr === expr ? v.hold.until : 0, s.clock.sec + sec) }
}

/**
 * The terminals call this for each key that advanced a prompt: two-track reads it. `mash` for mashed input, `words`
 * the prompt's words, so reading it aloud earns less.
 */
export function notePromptKey(s: GameState, prompt: { mash: boolean; words: readonly string[] }): void {
  const t = s.senses.twoTrack
  t.keyAt = s.clock.sec
  t.mash = prompt.mash
  t.words = prompt.words.map(soundKey).filter((w) => w.length > 0)
}

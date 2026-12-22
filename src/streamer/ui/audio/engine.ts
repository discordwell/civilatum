// Streamer Mode's one audio engine: one AudioContext, one master with one mute, a limiter and a soft clip, and the
// buses everything plays through: the desk's cues, the broadcast's alerts, the warning that chat is leaving, the side
// games (Gacha Gamblor and Deadwatch play their own sounds into `gameOut()`), and the stream-room bed (the score from
// src/ui/audio/music.ts and the studio's air). Nothing sounds before the player's first press or click, or while
// muted. buildGraph() is shared with the offline level check, so the bench measures what the player hears.
import { useSyncExternalStore } from 'react'
import { LIFT_SEC, musicParams, playNote, stepNotes, stepSec } from '../../../ui/audio/music'
import type { MusicParams } from '../../../ui/audio/music'
import { noiseBuffer } from '../../../ui/audio/synth'
import type { Out } from '../../../ui/audio/synth'
import { LIGHTS } from '../../sim/systems/lights'
import type { GameState } from '../../sim/types'
import { getState, onEvents } from '../store'
import { onToast } from '../toasts'
import { isDevSession } from '../url'
import { bedOf, cuesFor, mergeBatch, warningOf } from './cues'
import type { Cue } from './cues'
import { CUES } from './sounds'
import type { Bus, CueId } from './sounds'

// ---------- the graph ----------

export interface Graph {
  ctx: BaseAudioContext
  /** 1, or 0 while muted. Everything passes through it, then the limiter. */
  master: GainNode
  /** After the soft clip: what reaches the speakers. */
  out: AudioNode
  /** Where each kind of cue goes in. */
  buses: Record<Bus, AudioNode>
  /** Gacha Gamblor's and Deadwatch's sounds. */
  games: GainNode
  /** The score's input, its lowpass (the room muffles as chat leaves), the ducking under stings, and its level. */
  music: AudioNode
  muffle: BiquadFilterNode
  duck: GainNode
  musicVol: GainNode
  /** The studio's air, faded in while live. */
  room: GainNode
}

/** Make-up gain on the cues: each is built with headroom, this brings it to the game's level. */
export const SFX_GAIN = 1.8
/**
 * The side games' level against the cues. Gacha Gamblor's part page ran its sounds at 0.9 into a gentle compressor
 * and Deadwatch's at 0.5: this sits them with the desk's cues, so a peg run, a shot and a toast read at one loudness.
 */
export const GAME_GAIN = 0.8
/** The score sits well under everything: a stream's background music, not a game's soundtrack. */
export const MUSIC_LEVEL = 0.16
/** The studio's air: felt more than heard. */
export const ROOM_LEVEL = 0.018

/** A curve that is straight up to 0.8 and bends smoothly to 0.99: nothing that reaches it can clip. */
function softClip(): Float32Array<ArrayBuffer> {
  const n = 4096
  const c = new Float32Array(new ArrayBuffer(n * 4))
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    const a = Math.abs(x)
    c[i] = a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.19 * Math.tanh((a - 0.8) / 0.19))
  }
  return c
}

/**
 * desk, alert, warn ─> sfx (SFX_GAIN) ─┐
 * games (GAME_GAIN) ───────────────────┤
 * music -> muffle -> duck -> level ────┼─> master (mute) -> limiter -> soft clip -> out
 * room (air) ──────────────────────────┘
 */
export function buildGraph(ctx: BaseAudioContext, dest: AudioNode = ctx.destination): Graph {
  const gain = (v: number): GainNode => {
    const n = ctx.createGain()
    n.gain.value = v
    return n
  }
  const master = gain(1)
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -6
  limiter.knee.value = 3
  limiter.ratio.value = 20
  limiter.attack.value = 0.001
  limiter.release.value = 0.15
  const clip = ctx.createWaveShaper()
  clip.curve = softClip()
  clip.oversample = '2x'
  master.connect(limiter).connect(clip).connect(dest)

  const sfx = gain(SFX_GAIN)
  sfx.connect(master)
  const games = gain(GAME_GAIN)
  games.connect(master)

  const music = gain(1)
  const muffle = ctx.createBiquadFilter()
  muffle.type = 'lowpass'
  muffle.frequency.value = 20000
  muffle.Q.value = 0.6
  const duck = gain(1)
  const musicVol = gain(MUSIC_LEVEL)
  music.connect(muffle).connect(duck).connect(musicVol).connect(master)

  const room = gain(0)
  room.connect(master)
  const buses = { desk: sfx, alert: sfx, warn: sfx }
  return { ctx, master, out: clip, buses, games, music, muffle, duck, musicVol, room }
}

/** Schedule one cue on a graph. Returns its length in seconds. */
export function playOn(g: Graph, c: Cue, t: number): number {
  return CUES[c.id].play({ ctx: g.ctx, dest: g.buses[CUES[c.id].bus] }, t, c)
}

/** The studio's air: a low rumble of gear and a breath of fan, looped from the synth's noise, into the room bus. */
export function startRoom(g: Graph): void {
  const ctx = g.ctx
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  src.loop = true
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 220
  const lowGain = ctx.createGain()
  lowGain.gain.value = 1
  const fan = ctx.createBiquadFilter()
  fan.type = 'bandpass'
  fan.frequency.value = 5200
  fan.Q.value = 0.4
  const fanGain = ctx.createGain()
  fanGain.gain.value = 0.12
  src.connect(low).connect(lowGain).connect(g.room)
  src.connect(fan).connect(fanGain).connect(g.room)
  src.start()
}

// ---------- the live engine ----------

const LOOKAHEAD = 0.12 // seconds of music and warning scheduled ahead of the clock
const FRAME_MS = 25
const MUTE_KEY = 'streamer/muted'

let ctx: AudioContext | null = null
let g: Graph | null = null
let muted = readMuted()
let installed = false
let batch: Cue[] = []
let batchQueued = false
let lastFrame = 0
let lastPhase: string | null = null
const lastAt = new Map<CueId, number>()
const duckState = { until: 0, level: 1 }
const music = { on: false, next: 0, step: 0, bar: 0, energy: 0, liftUntil: -1, params: null as MusicParams | null }
const warn = { nextBeat: 0, lastCount: -1, wasCounting: false }
const playedListeners = new Set<(c: Cue) => void>()
const listeners = new Set<() => void>()
let version = 0
const changed = (): void => {
  version++
  for (const l of listeners) l()
}

function readMuted(): boolean {
  try {
    return globalThis.localStorage?.getItem(MUTE_KEY) === '1'
  } catch {
    return false
  }
}

function live(): boolean {
  return ctx !== null && g !== null && !muted && ctx.state === 'running'
}

/** Open the audio. Browsers allow it only from a press or a click; installAudio() calls this on the first one. */
export function startAudio(): void {
  if (typeof window === 'undefined') return
  if (!ctx) {
    const AC = window.AudioContext as typeof AudioContext | undefined
    if (!AC) return
    ctx = new AC({ latencyHint: 'interactive' })
    g = buildGraph(ctx)
    if (muted) g.master.gain.value = 0
    startRoom(g)
    lastFrame = performance.now()
    window.setInterval(frame, FRAME_MS)
    ctx.addEventListener('statechange', changed)
    changed()
  }
  wake()
}

/** Resume while wanted, suspend while muted or hidden: a suspended context costs nothing and plays nothing. */
function wake(): void {
  if (!ctx) return
  const want = !muted && !document.hidden
  if (want && ctx.state === 'suspended') void ctx.resume()
  else if (!want && ctx.state === 'running') void ctx.suspend()
}

/**
 * Hear the game: every sim event's cue from now on, and the audio opened by the player's first press or click.
 * Safe to call again (React's StrictMode mounts twice): it installs once and stays for the page's life.
 */
export function installAudio(): void {
  if (installed || typeof window === 'undefined') return
  installed = true
  onEvents(onEvent)
  onToast((t) => cue(t.tone === 'bad' ? 'toastBad' : 'toast'))
  const first = (): void => startAudio()
  window.addEventListener('pointerdown', first, true)
  window.addEventListener('keydown', first, true)
  document.addEventListener('visibilitychange', wake)
  // For scripts and the console, as window.streamer is for the game.
  const api = { cue, setMuted, isMuted, levels: audioLevels, status: audioStatus, onPlayed }
  Object.assign(window, { streamerAudio: api })
}

export function isMuted(): boolean {
  return muted
}

/** Mute or unmute everything, the side games included. Remembered in this browser (not on a dev page). */
export function setMuted(m: boolean): void {
  if (m === muted) return
  muted = m
  if (!isDevSession()) {
    try {
      globalThis.localStorage?.setItem(MUTE_KEY, m ? '1' : '0')
    } catch {
      // Blocked storage: muting still works until the page closes.
    }
  }
  if (ctx && g) {
    g.master.gain.cancelScheduledValues(ctx.currentTime)
    g.master.gain.value = m ? 0 : 1
    wake()
  }
  changed()
}

export const toggleMute = (): void => setMuted(!muted)

/** The mute state as React state, for a toggle. */
export function useMuted(): boolean {
  useSyncExternalStore(subscribe, () => version, () => version)
  return muted
}

function subscribe(l: () => void): () => void {
  listeners.add(l)
  return () => void listeners.delete(l)
}

/**
 * Where Gacha Gamblor and Deadwatch play their sounds: the shared context and the games bus, behind the one mute and
 * the one limiter. Null before the player's first press or click, and while muted; check it each time you play.
 */
export function gameOut(): Out | null {
  return live() ? { ctx: ctx!, dest: g!.games } : null
}

/** gameOut() as React state: a view re-renders when the audio starts, mutes or unmutes. */
export function useGameOut(): Out | null {
  useSyncExternalStore(subscribe, () => version, () => version)
  return gameOut()
}

/** Play a cue now: the desk's own sounds (a window landing, a toast) and the bench's buttons. */
export function cue(id: CueId, p: Omit<Cue, 'id'> = {}): void {
  if (!live()) return
  queue({ id, ...p })
}

function onEvent(ev: { type: string } & Record<string, unknown>, s: GameState): void {
  if (ev.type === 'audience/moment' && ev.kind === 'tier') liftMusic()
  if (!live()) return
  // A Deadwatch match won or lost has music of its own (deadwatch/ending/score.ts): the score makes way while it plays.
  if (ev.type === 'lights/on' && (ev.cue === 'victory' || ev.cue === 'defeat')) duckMusic(0, ctx!.currentTime, LIGHTS.sec)
  for (const c of cuesFor(ev, s)) queue(c)
}

/** One moment's cues are merged before they play (cues.ts mergeBatch): a toast's chime never doubles an alert. */
function queue(c: Cue): void {
  batch.push(c)
  if (batchQueued) return
  batchQueued = true
  queueMicrotask(() => {
    batchQueued = false
    const cues = mergeBatch(batch)
    batch = []
    for (const one of cues) play(one)
  })
}

/** Play a cue unless the same one played less than its gap ago. `now` skips that (the bench). */
function play(c: Cue, now = false): void {
  if (!live()) return
  const def = CUES[c.id]
  const clock = ctx!.currentTime + 0.005
  if (!now && clock < (lastAt.get(c.id) ?? -Infinity) + (def.gap ?? 0.08)) return
  lastAt.set(c.id, clock)
  if (c.id === 'tierUp') liftMusic()
  if (c.id === 'countdown') warn.lastCount = c.n ?? 0 // the pump goes on from this tick
  const len = playOn(g!, c, clock)
  if (def.duck !== undefined) duckMusic(def.duck, clock, len)
  for (const l of playedListeners) l(c)
}

/** The bench: play any cue at once, past its gap. */
export function playCue(c: Cue): void {
  play(c, true)
}

/** The bed gives way to a tune of a game's own (Gacha Gamblor's big win) for `sec` seconds. */
export function duckBed(level: number, sec: number): void {
  if (live() && sec > 0) duckMusic(level, ctx!.currentTime, sec)
}

function duckMusic(level: number, t: number, len: number): void {
  const d = g!.duck.gain
  if (t < duckState.until && level >= duckState.level) return // a deeper duck is already holding
  duckState.until = t + len
  duckState.level = level
  d.cancelScheduledValues(t)
  d.setTargetAtTime(level, t, 0.04)
  d.setTargetAtTime(1, t + len * 0.85, 0.5)
}

/** A tier up lifts the music for a while. */
function liftMusic(): void {
  if (ctx) music.liftUntil = ctx.currentTime + LIFT_SEC
}

/** Called for every cue the engine plays (the bench lists them). Returns the unsubscribe. */
export function onPlayed(cb: (c: Cue) => void): () => void {
  playedListeners.add(cb)
  return () => void playedListeners.delete(cb)
}

/** Peak level of each channel over the last 23 ms, for a meter. */
const meter = {
  l: null as AnalyserNode | null,
  r: null as AnalyserNode | null,
  buf: new Float32Array(new ArrayBuffer(1024 * 4)),
}
export function audioLevels(): { l: number; r: number } {
  if (!ctx || !g) return { l: 0, r: 0 }
  if (!meter.l) {
    const split = ctx.createChannelSplitter(2)
    g.out.connect(split)
    meter.l = ctx.createAnalyser()
    meter.r = ctx.createAnalyser()
    meter.l.fftSize = meter.r.fftSize = 1024
    split.connect(meter.l, 0)
    split.connect(meter.r, 1)
  }
  const peak = (a: AnalyserNode): number => {
    a.getFloatTimeDomainData(meter.buf)
    let p = 0
    for (const x of meter.buf) p = Math.max(p, Math.abs(x))
    return p
  }
  return { l: peak(meter.l), r: peak(meter.r!) }
}

export interface AudioStatus {
  state: AudioContextState | 'off'
  muted: boolean
  music: MusicParams | null
  energy: number
  warning: number
}

/** What the engine is doing now, for the bench and scripts. */
export function audioStatus(): AudioStatus {
  return {
    state: ctx?.state ?? 'off',
    muted,
    music: music.on ? music.params : null,
    energy: music.energy,
    warning: warningOf(getState()).level,
  }
}

// ---------- every frame: the bed and the warning follow the state ----------

/** The bench sets the game it auditions the bed and the warning with; null follows the real game. */
let audition: (() => GameState) | null = null
export function setAudition(read: (() => GameState) | null): void {
  audition = read
}

/** The day 2 cutscene plays over silence: the score stops while it is up and comes back after. */
let hushed = false
export function hushMusic(on: boolean): void {
  hushed = on
}

function frame(): void {
  if (!ctx || !g) return
  const nowMs = performance.now()
  const dt = Math.min(0.5, (nowMs - lastFrame) / 1000)
  lastFrame = nowMs
  if (ctx.state !== 'running') return
  const s = audition?.() ?? getState()
  const now = ctx.currentTime
  const bed = bedOf(s)
  // The day's first bar starts fresh when the phase changes, so the calm keys do not drag into the stream.
  if (s.clock.phase !== lastPhase) {
    lastPhase = s.clock.phase
    music.params = null
    music.step = 0
  }
  g.room.gain.setTargetAtTime(bed.room ? ROOM_LEVEL : 0, now, 0.8)
  g.muffle.frequency.setTargetAtTime(20000 * Math.pow(0.02, bed.muffle), now, 0.3)
  pumpWarning(s, now)
  pumpMusic(bed, now, dt)
}

function pumpWarning(s: GameState, now: number): void {
  const w = warningOf(s)
  const out: Out = { ctx: ctx!, dest: g!.buses.warn }
  if (w.countdown !== null) {
    // One tick a second, a semitone higher each time, on the sim's own count.
    if (w.countdown !== warn.lastCount) {
      warn.lastCount = w.countdown
      const c: Cue = { id: 'countdown', n: w.countdown }
      CUES.countdown.play(out, now + 0.01, c)
      for (const l of playedListeners) l(c)
    }
    warn.wasCounting = true
  } else {
    if (warn.wasCounting && s.clock.phase === 'live' && s.audience.deadSec === 0) play({ id: 'saved' })
    warn.wasCounting = false
    warn.lastCount = -1
  }
  if (w.level <= 0) {
    warn.nextBeat = 0
    return
  }
  if (warn.nextBeat < now - 0.2) warn.nextBeat = now + 0.05
  while (warn.nextBeat < now + LOOKAHEAD) {
    const c: Cue = { id: 'heartbeat', v: w.level }
    CUES.heartbeat.play(out, warn.nextBeat, c)
    for (const l of playedListeners) l(c)
    warn.nextBeat += w.period
  }
}

function pumpMusic(bed: ReturnType<typeof bedOf>, now: number, dt: number): void {
  const tau = bed.energy > music.energy ? 3 : 8 // quick to lift with chat, slow to settle
  music.energy += (bed.energy - music.energy) * (1 - Math.exp(-dt / tau))
  const vol = g!.musicVol.gain
  const want = !hushed && bed.music.phase !== 'won' // the launch's own fanfare plays over silence
  if (!want) {
    if (music.on) vol.setTargetAtTime(0, now, 0.3)
    music.on = false
    return
  }
  if (!music.on) {
    music.on = true
    vol.cancelScheduledValues(now)
    vol.setTargetAtTime(MUSIC_LEVEL, now, 0.6)
    music.next = 0
  }
  if (music.next < now - 0.2) {
    // Just started, or the clock ran ahead while the tab was away: start a fresh bar.
    music.next = now + 0.05
    music.step = 0
  }
  const out: Out = { ctx: ctx!, dest: g!.music }
  while (music.next < now + LOOKAHEAD) {
    if (music.step === 0 || !music.params) {
      const lift = Math.max(0, (music.liftUntil - music.next) / LIFT_SEC)
      music.params = musicParams(bed.music, music.energy, lift, music.params?.prog ?? null)
    }
    const p = music.params
    const sd = stepSec(p)
    const t = music.next + (music.step % 2 ? p.swing * sd : 0)
    for (const n of stepNotes(music.step, music.bar, p)) playNote(out, n, t, sd, p)
    music.next += sd
    music.step = (music.step + 1) % 16
    if (music.step === 0) music.bar++
  }
}

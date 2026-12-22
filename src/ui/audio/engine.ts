// The live audio engine: one AudioContext, a bus per side of the room, a limiter on the master, the adaptive
// music, and the loops that follow state (a meeting ringing, the callout clock). Nothing sounds before
// initAudio() or while muted. buildGraph() is shared with the offline level check.
import { useSyncExternalStore } from 'react'
import type { GameEvent, GameState } from '../../sim/types'
import { getState, onEvents, simRate } from '../store'
import { cuesFor, memoryFrom, mergeBatch, ringHeard } from './cues'
import type { Cue, CueMemory } from './cues'
import { LAPTOP_PAN, listenerOf, mixFor, musicInputsOf, targetIntensity } from './mix'
import type { Listener, Mix, MusicInputs } from './mix'
import { LIFT_SEC, musicParams, playNote, stepNotes, stepSec } from './music'
import type { MusicParams } from './music'
import { SOUNDS } from './sounds'
import type { Side, SoundId, SoundParams } from './sounds'
import type { Out } from './synth'

// ---------- the graph ----------

export interface Graph {
  ctx: BaseAudioContext
  /** Master level: 0 while muted. Everything passes through it, then the limiter. */
  master: GainNode
  /** After the limiter: what reaches the speakers. */
  out: AudioNode
  /** Where each side's sounds go in. */
  sides: Record<Side, AudioNode>
  filters: Record<keyof Mix, BiquadFilterNode>
  levels: Record<keyof Mix, GainNode>
  /** The music bus input, and the two gains after it: ducking under stings, and fading in and out. */
  music: AudioNode
  duck: GainNode
  musicVol: GainNode
}

/** Make-up gain on the effects: single sounds are built with headroom, this brings them to a game's level. */
export const SFX_GAIN = 1.8
/** How loud the music sits under the effects. */
export const MUSIC_LEVEL = 0.36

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
 * work -> lowpass -> level -> pan left ┐
 * home -> lowpass -> level -> pan right ┴> room -> lowpass -> level ┐
 * hallway, center ───────────────────────────────────────────────────┴> sfx ┐
 * music -> lowpass -> level -> duck -> fade ─────────────────────────────────┴> master -> limiter -> soft clip
 */
export function buildGraph(ctx: BaseAudioContext, dest: AudioNode = ctx.destination): Graph {
  const gain = (v: number) => {
    const n = ctx.createGain()
    n.gain.value = v
    return n
  }
  const lowpass = () => {
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.value = 20000
    f.Q.value = 0.5
    return f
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
  const roomIn = gain(1)
  const filters = { work: lowpass(), home: lowpass(), room: lowpass(), music: lowpass() }
  const levels = { work: gain(1), home: gain(1), room: gain(1), music: gain(1) }
  roomIn.connect(filters.room).connect(levels.room).connect(sfx)
  const laptop = (side: 'work' | 'home', pan: number) => {
    // Mono in, then panned: a stereo input would make the panner add both channels into one ear (+6 dB).
    const input = gain(1)
    input.channelCount = 1
    input.channelCountMode = 'explicit'
    const p = ctx.createStereoPanner()
    p.pan.value = pan
    input.connect(filters[side]).connect(levels[side]).connect(p).connect(roomIn)
    return input
  }
  const work = laptop('work', -LAPTOP_PAN)
  const home = laptop('home', LAPTOP_PAN)

  const music = gain(1)
  const duck = gain(1)
  const musicVol = gain(MUSIC_LEVEL)
  music.connect(filters.music).connect(levels.music).connect(duck).connect(musicVol).connect(master)

  return { ctx, master, out: clip, sides: { work, home, room: roomIn, hallway: sfx, center: sfx }, filters, levels, music, duck, musicVol }
}

/** Schedule one sound on a graph. Returns its length in seconds. */
export function playOn(g: Graph, id: SoundId, side: Side, t: number, p: SoundParams = {}): number {
  return SOUNDS[id].play({ ctx: g.ctx, dest: g.sides[side] }, t, p)
}

// ---------- the live engine ----------

const LOOKAHEAD = 0.12 // seconds of music and loops scheduled ahead of the clock
const FRAME_MS = 25
const RING_SEC = 12 // how long a meeting rings (DESIGN: Meetings)
const RING_PERIOD = 1.6
const MUTE_KEY = 'civilatum.muted'

let ctx: AudioContext | null = null
let g: Graph | null = null
let muted = readMuted()
let mem: CueMemory = { heatStage: 0, breachStage: 0 }
let seen: GameState | null = null
let batch: Cue[] = []
let batchQueued = false
let keyCount = 0
let lastFrame = 0
const lastAt = new Map<SoundId, number>()
const duckState = { until: 0, level: 1 }
const ring = { on: false, next: 0, gain: null as GainNode | null }
const tick = { on: false, next: 0, n: 0 }
const music = { on: false, next: 0, step: 0, bar: 0, intensity: 0, liftUntil: -1, params: null as MusicParams | null }
const playedListeners = new Set<(c: Cue) => void>()
const mutedListeners = new Set<() => void>()

/** The sound bench overrides what the engine reads from the game. */
export interface Audition {
  listener?: Partial<Listener>
  music?: Partial<MusicInputs>
  ringing?: boolean
  /** 0..1 how far into the ring (the last third rings higher). */
  ringLate?: number
  callout?: boolean
}
let audition: Audition | null = null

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

/** Call once from a user gesture (browsers block audio before one). Subscribes to sim events. Safe to call again. */
export function initAudio(): void {
  if (ctx || typeof window === 'undefined') return
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return
  ctx = new AC({ latencyHint: 'interactive' })
  g = buildGraph(ctx)
  ring.gain = ctx.createGain()
  ring.gain.connect(g.sides.work)
  seen = getState()
  mem = memoryFrom(seen)
  onEvents(onEvent)
  lastFrame = performance.now()
  window.setInterval(frame, FRAME_MS)
  document.addEventListener('visibilitychange', wake)
  // Called outside a gesture after all? The next click or key starts it.
  window.addEventListener('pointerdown', wake, true)
  window.addEventListener('keydown', wake, true)
  if (muted) g.master.gain.value = 0
  wake()
}

function wake(): void {
  if (!ctx) return
  const want = !muted && !document.hidden
  if (want && ctx.state === 'suspended') void ctx.resume()
  else if (!want && ctx.state === 'running') void ctx.suspend()
}

export function isMuted(): boolean {
  return muted
}

/** Mute or unmute everything. Remembered in this browser. */
export function setMuted(m: boolean): void {
  if (m === muted) return
  muted = m
  try {
    globalThis.localStorage?.setItem(MUTE_KEY, m ? '1' : '0')
  } catch {
    // private mode: muting still works for this session
  }
  if (ctx && g) {
    g.master.gain.cancelScheduledValues(ctx.currentTime)
    g.master.gain.value = m ? 0 : 1
    wake()
  }
  for (const l of mutedListeners) l()
}

/** The mute state as React state, for a mute toggle. */
export function useMuted(): boolean {
  return useSyncExternalStore(
    (l) => {
      mutedListeners.add(l)
      return () => mutedListeners.delete(l)
    },
    isMuted,
    isMuted,
  )
}

function onEvent(ev: GameEvent, s: GameState): void {
  // Run the mapper even when silent, so its memory of stages stays in step with the game.
  const cues = cuesFor(ev, s, mem)
  if (ev.type === 'tierUp') liftMusic()
  if (!live() || cues.length === 0) return
  batch.push(...cues)
  if (!batchQueued) {
    batchQueued = true
    queueMicrotask(flushBatch)
  }
}

function flushBatch(): void {
  batchQueued = false
  const cues = mergeBatch(batch)
  batch = []
  for (const c of cues) play(c)
}

/**
 * Play a cue. A sound that played less than its `gap` ago is dropped, except stackable chimes, which queue
 * behind it a gap apart, so every agent that stopped still gets its own note. `now` skips the queue (the bench).
 */
function play(c: Cue, now = false): void {
  if (!live()) return
  const clock = ctx!.currentTime + 0.005
  const def = SOUNDS[c.id]
  const free = now ? clock : (lastAt.get(c.id) ?? -Infinity) + (def.gap ?? 0.08)
  if (free > clock && (def.stack ?? 1) <= 1) return
  const t = Math.max(clock, free)
  if (t - clock > 1) return // a chime a second late is noise, not news
  lastAt.set(c.id, t)
  const len = playOn(g!, c.id, c.side, t, c.p)
  if (def.duck !== undefined) duckMusic(def.duck, t, len)
  for (const l of playedListeners) l(c)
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

/** Sounds the UI plays directly (sim events are handled inside the audio module through onEvents). */
export type SfxName = 'key' | 'send' | 'click' | 'deny' | 'typo' | 'step' | 'door' | 'stairs' | 'open' | 'close'

let footCount = 0
/** Play a UI sound, panned to the side it belongs to. Does nothing before initAudio or while muted. */
export function sfx(name: SfxName, side: 'work' | 'home' | 'center' = 'center'): void {
  if (!live()) return
  play({ id: name, side, p: name === 'key' ? { n: keyCount++ } : name === 'step' ? { n: footCount++ } : undefined })
}

/** The bench: play any sound on any side, bypassing nothing but the event. */
export function playSound(id: SoundId, side: Side = SOUNDS[id].side, p?: SoundParams): void {
  if (id === 'tierUp') liftMusic()
  play({ id, side, p }, true)
}

/** A tier up: the music lifts for a while. */
export function liftMusic(): void {
  if (ctx) music.liftUntil = ctx.currentTime + LIFT_SEC
}

export function setAudition(a: Audition | null): void {
  audition = a
}

/** Called for every sound the engine plays (the bench logs them). Returns the unsubscribe. */
export function onPlayed(cb: (c: Cue) => void): () => void {
  playedListeners.add(cb)
  return () => playedListeners.delete(cb)
}

/** Peak level of each channel over the last few milliseconds, for a meter. */
const meter = { l: null as AnalyserNode | null, r: null as AnalyserNode | null, buf: new Float32Array(new ArrayBuffer(1024 * 4)) }
export function audioLevels(): { l: number; r: number } {
  if (!ctx || !g) return { l: 0, r: 0 }
  if (!meter.l) {
    const split = ctx.createChannelSplitter(2)
    g.out.connect(split)
    meter.l = ctx.createAnalyser()
    meter.r = ctx.createAnalyser()
    meter.l.fftSize = meter.r!.fftSize = 1024
    split.connect(meter.l, 0)
    split.connect(meter.r!, 1)
  }
  const peak = (a: AnalyserNode) => {
    a.getFloatTimeDomainData(meter.buf)
    let p = 0
    for (const x of meter.buf) p = Math.max(p, Math.abs(x))
    return p
  }
  return { l: peak(meter.l), r: peak(meter.r!) }
}

/** What the engine is doing right now, for the bench. */
export function audioStatus(): { state: AudioContextState | 'off'; music: MusicParams | null; intensity: number; bar: number; step: number; ringing: boolean } {
  return { state: ctx?.state ?? 'off', music: music.on ? music.params : null, intensity: music.intensity, bar: music.bar, step: music.step, ringing: ring.on }
}

// ---------- every frame: follow the state ----------

function frame(): void {
  if (!ctx || !g) return
  const s = getState()
  if (s !== seen) {
    seen = s
    mem = memoryFrom(s)
  }
  const nowMs = performance.now()
  const dt = Math.min(0.5, (nowMs - lastFrame) / 1000)
  lastFrame = nowMs
  if (ctx.state !== 'running') return
  const now = ctx.currentTime
  applyMix(mixFor({ ...listenerOf(s), ...audition?.listener }), now)
  pumpRing(s, now)
  pumpTicks(s, now)
  pumpMusic({ ...musicInputsOf(s), ...audition?.music }, now, dt)
}

const applied: Partial<Record<keyof Mix, { cutoff: number; gain: number }>> = {}
function applyMix(m: Mix, now: number): void {
  for (const k of Object.keys(m) as (keyof Mix)[]) {
    const want = m[k]
    const had = applied[k]
    if (had && Math.abs(had.cutoff - want.cutoff) < 5 && Math.abs(had.gain - want.gain) < 0.005) continue
    applied[k] = want
    g!.filters[k].frequency.setTargetAtTime(want.cutoff, now, 0.08)
    g!.levels[k].gain.setTargetAtTime(want.gain, now, 0.08)
  }
}

function dayRunning(s: GameState): boolean {
  return s.clock.phase === 'day' && !s.clock.paused && s.job.call === null
}

function pumpRing(s: GameState, now: number): void {
  const meeting = ringHeard(s)
  const want = audition?.ringing ?? (dayRunning(s) && meeting !== undefined)
  const gain = ring.gain!.gain
  if (!want) {
    if (ring.on) gain.setTargetAtTime(0, now, 0.04)
    ring.on = false
    return
  }
  if (!ring.on) {
    ring.on = true
    gain.cancelScheduledValues(now)
    gain.setValueAtTime(1, now)
    ring.next = now + 0.02
  }
  const late = audition?.ringLate ?? (meeting ? 1 - meeting.ringLeft / RING_SEC : 0)
  while (ring.next < now + LOOKAHEAD) {
    SOUNDS.ring.play({ ctx: ctx!, dest: ring.gain! }, ring.next, { v: late })
    ring.next += RING_PERIOD
    for (const l of playedListeners) l({ id: 'ring', side: 'work', p: { v: late } })
  }
}

function pumpTicks(s: GameState, now: number): void {
  const callout = s.work.meetings.find((m) => m.callout)?.callout ?? null
  const want = audition?.callout ?? (dayRunning(s) && callout !== null)
  if (!want) {
    tick.on = false
    return
  }
  if (!tick.on) {
    tick.on = true
    tick.next = now + 0.3 // after the "called on" sting
  }
  // The last 2.5 real seconds tick twice as fast: the sim's timeLeft runs slower typing the words (store simRate).
  const fast = callout !== null && callout.timeLeft / simRate() < 2.5
  while (tick.next < now + LOOKAHEAD) {
    SOUNDS.tick.play({ ctx: ctx!, dest: g!.sides.work }, tick.next, { n: tick.n++ })
    tick.next += fast ? 0.25 : 0.5
  }
}

function pumpMusic(inputs: MusicInputs, now: number, dt: number): void {
  const target = targetIntensity(inputs)
  const tau = target > music.intensity ? 2 : 6 // quick to panic, slow to calm down
  music.intensity += (target - music.intensity) * (1 - Math.exp(-dt / tau))
  const vol = g!.musicVol.gain
  const want = inputs.phase !== 'won' && inputs.phase !== 'lost'
  if (!want) {
    if (music.on) vol.setTargetAtTime(0, now, 0.3)
    music.on = false
    return
  }
  if (!music.on) {
    music.on = true
    vol.cancelScheduledValues(now)
    vol.setTargetAtTime(MUSIC_LEVEL, now, 0.4)
    music.next = 0
  }
  if (music.next < now - 0.2) {
    // Just started, or the clock ran ahead while we were away: start a fresh bar.
    music.next = now + 0.05
    music.step = 0
  }
  const out: Out = { ctx: ctx!, dest: g!.music }
  while (music.next < now + LOOKAHEAD) {
    if (music.step === 0 || !music.params) {
      const lift = Math.max(0, (music.liftUntil - music.next) / LIFT_SEC)
      music.params = musicParams(inputs, music.intensity, lift, music.params?.prog ?? null)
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

// Synth primitives: oscillators, filtered noise and FM bells with envelopes, scheduled on the audio clock.
// They take any BaseAudioContext, so the live engine and the offline level check render the same graph.

/** Where a voice plays: a context and the node it feeds. */
export interface Out {
  ctx: BaseAudioContext
  dest: AudioNode
}

const levels = new WeakMap<AudioNode, Map<number, GainNode>>()

/** The same place at another level: a whole score turned up or down in front of its bus. */
export function leveled(o: Out, level: number): Out {
  let made = levels.get(o.dest)
  if (!made) levels.set(o.dest, (made = new Map()))
  let g = made.get(level)
  if (!g) {
    g = o.ctx.createGain()
    g.gain.value = level
    g.connect(o.dest)
    made.set(level, g)
  }
  return { ctx: o.ctx, dest: g }
}

export const mtof = (m: number): number => 440 * 2 ** ((m - 69) / 12)

/** A small seeded generator (mulberry32): sound variations repeat exactly in offline renders. */
export function rng(seed: number): () => number {
  let a = seed | 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Attack, optional hold at the peak, then an exponential decay to silence. */
export interface Shape {
  a?: number
  hold?: number
  d: number
  peak: number
}

export interface FilterOpts {
  /** Lowpass cutoff, optionally sweeping to `lpTo` over the note. */
  lp?: number
  lpTo?: number
  /** Bandpass centre, optionally sweeping to `bpTo`. */
  bp?: number
  bpTo?: number
  hp?: number
  q?: number
}

export interface Placement {
  /** -1 left .. 1 right, on top of the bus's own pan. */
  pan?: number
  /** 0..1 sent to the bus's room reverb. */
  send?: number
}

const SILENT = 0.00001

function envelope(g: AudioParam, t: number, { a = 0.004, hold = 0, d, peak }: Shape): number {
  g.setValueAtTime(0, t)
  g.linearRampToValueAtTime(peak, t + a)
  if (hold > 0) g.setValueAtTime(peak, t + a + hold)
  const end = t + a + hold + d
  g.exponentialRampToValueAtTime(SILENT, end)
  g.setValueAtTime(0, end + 0.001)
  return end
}

function sweep(p: AudioParam, from: number, to: number | undefined, t: number, end: number): void {
  p.setValueAtTime(from, t)
  if (to !== undefined) p.exponentialRampToValueAtTime(Math.max(20, to), end)
}

function filters(ctx: BaseAudioContext, src: AudioNode, f: FilterOpts, t: number, end: number): AudioNode {
  let node = src
  const add = (type: BiquadFilterType, freq: number, to: number | undefined, q: number) => {
    const bq = ctx.createBiquadFilter()
    bq.type = type
    bq.Q.value = q
    sweep(bq.frequency, freq, to, t, end)
    node.connect(bq)
    node = bq
  }
  if (f.hp !== undefined) add('highpass', f.hp, undefined, 0.7)
  if (f.bp !== undefined) add('bandpass', f.bp, f.bpTo, f.q ?? 1)
  if (f.lp !== undefined) add('lowpass', f.lp, f.lpTo, f.bp !== undefined ? 0.7 : (f.q ?? 0.7))
  return node
}

const reverbs = new WeakMap<AudioNode, ConvolverNode>()

/** One shared room reverb per destination, created on first use. */
function reverbFor(o: Out): ConvolverNode {
  let cv = reverbs.get(o.dest)
  if (!cv) {
    cv = o.ctx.createConvolver()
    cv.buffer = impulse(o.ctx, 1.7)
    cv.connect(o.dest)
    reverbs.set(o.dest, cv)
  }
  return cv
}

/** A soft stereo room: decaying noise whose highs die first. */
function impulse(ctx: BaseAudioContext, sec: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * sec)
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    const r = rng(101 + ch)
    let y = 0
    for (let i = 0; i < len; i++) {
      const x = i / len
      const k = 0.85 - 0.75 * x // one-pole lowpass that closes as the tail goes on
      y += k * (r() * 2 - 1 - y)
      d[i] = y * Math.exp(-4.2 * x) * (i < ctx.sampleRate * 0.008 ? 0 : 1)
    }
  }
  return buf
}

function place(o: Out, node: AudioNode, p: Placement): void {
  let out: AudioNode = node
  if (p.pan) {
    const pn = o.ctx.createStereoPanner()
    pn.pan.value = Math.max(-1, Math.min(1, p.pan))
    node.connect(pn)
    out = pn
  }
  out.connect(o.dest)
  if (p.send) {
    const s = o.ctx.createGain()
    s.gain.value = p.send
    out.connect(s)
    s.connect(reverbFor(o))
  }
}

export interface ToneOpts extends Shape, FilterOpts, Placement {
  t: number
  f: number
  type?: OscillatorType
  /** Glide to this frequency over `glide` seconds (default: the whole note). */
  to?: number
  glide?: number
  detune?: number
  /** Vibrato: [rate Hz, depth cents]. */
  vib?: [number, number]
}

/** One oscillator through optional filters and an envelope. Returns when it falls silent. */
export function tone(o: Out, p: ToneOpts): number {
  const { ctx } = o
  const osc = ctx.createOscillator()
  osc.type = p.type ?? 'sine'
  const end = p.t + (p.a ?? 0.004) + (p.hold ?? 0) + p.d
  osc.frequency.setValueAtTime(p.f, p.t)
  if (p.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, p.to), p.t + (p.glide ?? end - p.t))
  if (p.detune) osc.detune.value = p.detune
  if (p.vib) {
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.frequency.value = p.vib[0]
    depth.gain.value = p.vib[1]
    lfo.connect(depth)
    depth.connect(osc.detune)
    lfo.start(p.t)
    lfo.stop(end + 0.02)
  }
  const g = ctx.createGain()
  g.gain.value = 0
  envelope(g.gain, p.t, p)
  filters(ctx, osc, p, p.t, end).connect(g)
  place(o, g, p)
  osc.start(p.t)
  osc.stop(end + 0.02)
  return end
}

const noiseBufs = new WeakMap<BaseAudioContext, AudioBuffer>()
/** Two seconds of white noise, made once per context. */
export function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  let b = noiseBufs.get(ctx)
  if (!b) {
    const len = Math.floor(ctx.sampleRate * 2)
    b = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = b.getChannelData(0)
    const r = rng(7)
    for (let i = 0; i < len; i++) d[i] = r() * 2 - 1
    noiseBufs.set(ctx, b)
  }
  return b
}

export interface NoiseOpts extends Shape, FilterOpts, Placement {
  t: number
}

/** White noise through filters and an envelope: clicks, whooshes, drums, knocks. */
export function noise(o: Out, p: NoiseOpts): number {
  const { ctx } = o
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  src.loop = true
  const end = p.t + (p.a ?? 0.002) + (p.hold ?? 0) + p.d
  const g = ctx.createGain()
  g.gain.value = 0
  envelope(g.gain, p.t, { ...p, a: p.a ?? 0.002 })
  filters(ctx, src, p, p.t, end).connect(g)
  place(o, g, p)
  // A different stretch of the noise each time, but the same one for the same start time.
  src.start(p.t, (p.t * 0.7371) % 1.5)
  src.stop(end + 0.02)
  return end
}

export interface BellOpts extends Shape, Placement {
  t: number
  f: number
  /** Modulator / carrier frequency ratio: 2 is an electric piano, 3.5 a glassy bell. */
  ratio?: number
  /** Brightness at the strike; it fades with the note. */
  index?: number
  lp?: number
}

/** A two-operator FM bell: the home laptop's glassy chimes. */
export function bell(o: Out, p: BellOpts): number {
  const { ctx } = o
  const end = p.t + (p.a ?? 0.003) + (p.hold ?? 0) + p.d
  const car = ctx.createOscillator()
  const mod = ctx.createOscillator()
  const depth = ctx.createGain()
  car.frequency.value = p.f
  mod.frequency.value = p.f * (p.ratio ?? 3.5)
  const idx = p.f * (p.index ?? 1.4)
  depth.gain.setValueAtTime(idx, p.t)
  depth.gain.exponentialRampToValueAtTime(Math.max(0.01, idx * 0.08), p.t + Math.max(0.05, p.d * 0.6))
  mod.connect(depth)
  depth.connect(car.frequency)
  const g = ctx.createGain()
  g.gain.value = 0
  envelope(g.gain, p.t, { ...p, a: p.a ?? 0.003 })
  let node: AudioNode = car
  if (p.lp !== undefined) node = filters(ctx, car, { lp: p.lp }, p.t, end)
  node.connect(g)
  place(o, g, p)
  car.start(p.t)
  mod.start(p.t)
  car.stop(end + 0.02)
  mod.stop(end + 0.02)
  return end
}

/** A marimba-ish mallet: a sine with a quick bright overtone. The office's idea of a cheerful chime. */
export function mallet(o: Out, p: { t: number; f: number; peak: number; d?: number } & Placement): number {
  const d = p.d ?? 0.45
  tone(o, { t: p.t, f: p.f * 4, d: d * 0.12, a: 0.001, peak: p.peak * 0.3, pan: p.pan })
  return tone(o, { t: p.t, f: p.f, d, a: 0.002, peak: p.peak, pan: p.pan, send: p.send })
}

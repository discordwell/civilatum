import type { Out } from '../../../ui/audio/synth'
import type { Painter } from '../types'
import { lettersThere } from './alp'
import { FPS, type Film } from './cut'
import { mp4, type PictureTrack, type Sample, type SoundTrack } from './mp4'
import type { Tape } from './memory'
import { reel, type Reel } from './reel'
import { soundtrack } from './sound'

// The film as a file. Where the browser lends its encoders (WebCodecs) it is made as fast as the machine can: picture by picture, never one left out, and put into an
// MP4 by mp4.ts. Where it does not, it is recorded while it plays, and that takes as long as it is. Nothing leaves the computer.

export interface Made { blob: Blob; name: string; /** Which way it was made, for whoever measures it. */ how: string }
export interface Easel { canvas: HTMLCanvasElement; painter: Painter }

/** Bits all of it may take: a little less than fifteen megabytes, sound and all; and no more than so many a second. */
const MOST = 13.6e6 * 8, RICH = 9e6, SOUND = 160e3
const RATE = 48000

/** Somebody has closed it. */
export class Stopped extends Error {}

/** Other things get their turn, but not later than they must: a timer of a page in the background waits a second. */
export const rest = (): Promise<void> => new Promise((go) => {
  const c = new MessageChannel()
  c.port1.onmessage = () => {
    c.port1.close()
    go()
  }
  c.port2.postMessage(0)
})

const slug = (text: string): string => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
/** What a file is called: the game, and what happened. */
export const fileName = ({ game }: Tape, what: string, ending: string): string => `${[(game?.title ?? 'Big Cheese').replace(/ (\(.*\)|[\d.]+)$/, ''), what].map(slug).filter(Boolean).join('-')}.${ending}`

export interface MakeHow {
  size: readonly [w: number, h: number]
  /** From 0 to 1. */
  done(u: number): void
  /** It is no longer wanted. */
  gone(): boolean
  /** The pictures alone: whoever asks puts the sound to them himself (scripts/reel.mjs, where a browser has no AAC). */
  mute?: boolean
  /** Somebody looks on while it is made: each picture stands on the canvas until this lets the next one come. */
  shown?(n: number, r: Reel): Promise<void>
  /** Then what one will hear in the file is worked out meanwhile, a little whenever this lets it. */
  slack?(): Promise<void>
  /** Where he hears it, when it is recorded: that goes by the clock of the sound, and nobody else plays it to him. */
  hears?: Out | null
  /** Of the film's sixty pictures a second it takes every one, or every second one. */
  each?: 1 | 2
}

export async function make(film: Film, easel: Easel, how: MakeHow): Promise<Made> {
  await lettersThere()
  const quick = await pictureEncoder(how.size, film.length / FPS, how.each)
  if (how.mute && quick) return encoded(film, easel, how, quick, null)
  const sound = quick && (await soundEncoder())
  // An MP4 without a sound that everybody can play is worse than one that took a while.
  if (quick && sound) return encoded(film, easel, how, quick, sound)
  return recorded(film, easel, how)
}

export async function pictureEncoder([width, height]: MakeHow['size'], seconds: number, each = 1): Promise<VideoEncoderConfig | null> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null
  const bitrate = Math.round(Math.min(RICH / each ** 0.6, MOST / seconds - SOUND))
  // High profile, then main, then whatever there is; level 4.2 is 1920 x 1080 sixty times a second.
  for (const codec of ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a', 'avc1.640033', 'avc1.42e033']) {
    const c: VideoEncoderConfig = { codec, width, height, bitrate, framerate: FPS / each, bitrateMode: 'variable', latencyMode: 'quality', avc: { format: 'avc' } }
    try {
      if ((await VideoEncoder.isConfigSupported(c)).supported) return c
    } catch {
      // It does not even know the name.
    }
  }
  return null
}
export async function soundEncoder(): Promise<AudioEncoderConfig | null> {
  if (typeof AudioEncoder === 'undefined' || typeof AudioData === 'undefined') return null
  const c: AudioEncoderConfig = { codec: 'mp4a.40.2', sampleRate: RATE, numberOfChannels: 2, bitrate: SOUND }
  try {
    return (await AudioEncoder.isConfigSupported(c)).supported ? c : null
  } catch {
    return null
  }
}

const bytesOf = (d: AllowSharedBufferSource | undefined): Uint8Array => !d ? new Uint8Array(0)
  : ArrayBuffer.isView(d) ? new Uint8Array(d.buffer.slice(d.byteOffset, d.byteOffset + d.byteLength) as ArrayBuffer) : new Uint8Array((d as ArrayBuffer).slice(0))
const PRIMARIES: Record<string, number> = { bt709: 1, bt470bg: 5, smpte170m: 6 }
const TRANSFER: Record<string, number> = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }
const MATRIX: Record<string, number> = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 }

async function encoded(film: Film, { canvas, painter }: Easel, { size: [w, h], done, gone, shown, slack, each = 1 }: MakeHow, config: VideoEncoderConfig, tone: AudioEncoderConfig | null): Promise<Made> {
  const failed: { error: Error | null } = { error: null }
  const error = (e: Error): void => void (failed.error ??= e)
  const picture: PictureTrack = { rate: 60000, samples: [], about: new Uint8Array(0), width: w, height: h }
  const pictures: Sample[] = [], unit = picture.rate / FPS
  /** A cut is a new picture altogether. */
  const news = new Set([...film.cuts, film.ticks.length].map((n) => Math.ceil(n / each) * each))
  const encoder = new VideoEncoder({
    error,
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      const about = meta?.decoderConfig
      if (about?.description) picture.about = bytesOf(about.description)
      const c = about?.colorSpace
      if (c?.matrix) picture.colours = { primaries: PRIMARIES[c.primaries ?? ''] ?? 1, transfer: TRANSFER[c.transfer ?? ''] ?? 1, matrix: MATRIX[c.matrix] ?? 1, full: !!c.fullRange }
      pictures.push({ data, key: chunk.type === 'key', at: Math.round((chunk.timestamp / 1e6) * FPS) * unit, long: unit * each })
    },
  })
  encoder.configure(config)
  try {
    Object.assign(canvas, { width: w, height: h })
    const r = reel(film), meanwhile = slack && tone ? soundtrack(film, slack, 4) : null
    // Whoever goes before the end does not wait for it.
    meanwhile?.catch(() => {})
    for (let n = 0; n < film.length; n += each) {
      if (gone()) throw new Stopped()
      if (failed.error) throw failed.error
      r.draw(painter, n, w, h, { look: { fine: true } })
      const frame = new VideoFrame(canvas, { timestamp: Math.round((n * 1e6) / FPS), duration: Math.round((each * 1e6) / FPS) })
      encoder.encode(frame, { keyFrame: n % (FPS * 2) === 0 || news.has(n) })
      frame.close()
      while (encoder.encodeQueueSize > 6 && !failed.error) await rest()
      if (shown) await shown(n, r)
      else if (n % 3 === 2) await rest()
      done(0.05 + (0.8 * n) / film.length)
    }
    const heard = meanwhile ?? (tone && soundtrack(film, rest))
    await encoder.flush()
    if (failed.error) throw failed.error
    const buffer = await heard
    done(0.95)
    const sound = buffer && tone && (await tones(buffer, tone))
    if (gone()) throw new Stopped()
    picture.samples = pictures
    return { blob: mp4(picture, sound), name: fileName(film.tape, film.card.line, 'mp4'), how: `${config.codec} ${tone?.codec ?? 'mute'}` }
  } finally {
    if (encoder.state !== 'closed') encoder.close()
  }
}

/** What an AAC encoder puts before the sound, in samples: Apple's, and everybody else's. */
const EARLY = { apple: 2112, other: 1024 }
async function tones(buffer: AudioBuffer, config: AudioEncoderConfig): Promise<SoundTrack> {
  const samples: Sample[] = []
  let about: Uint8Array = Uint8Array.from([0x11, 0x90]) // AAC LC, 48 kHz, two channels
  let failed: Error | null = null
  const encoder = new AudioEncoder({
    error: (e) => void (failed ??= e),
    output(chunk, meta) {
      const data = new Uint8Array(chunk.byteLength)
      chunk.copyTo(data)
      if (meta?.decoderConfig?.description) about = bytesOf(meta.decoderConfig.description)
      samples.push({ data, key: true, at: samples.length * 1024, long: 1024 })
    },
  })
  encoder.configure(config)
  const block = 4800
  const sides = [0, 1].map((c) => buffer.getChannelData(c))
  for (let at = 0; at < buffer.length; at += block) {
    const n = Math.min(block, buffer.length - at)
    const data = new Float32Array(n * 2)
    sides.forEach((s, c) => data.set(s.subarray(at, at + n), c * n))
    const piece = new AudioData({ format: 'f32-planar', sampleRate: RATE, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round((at * 1e6) / RATE), data })
    encoder.encode(piece)
    piece.close()
  }
  await encoder.flush()
  encoder.close()
  if (failed) throw failed
  return { codec: 'aac', channels: 2, rate: RATE, samples, about, early: /Mac|iPhone|iPad/.test(navigator.userAgent) ? EARLY.apple : EARLY.other }
}

/** A recorder takes about twice what it is told. */
const THRIFTY = 0.5
/** What a browser without encoders can record, the best first. */
const KINDS = ['video/mp4;codecs=avc1.64002a,mp4a.40.2', 'video/mp4;codecs=avc1.42e02a,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']

async function recorded(film: Film, { canvas, painter }: Easel, { size: [w, h], done, gone, hears }: MakeHow): Promise<Made> {
  const mimeType = typeof MediaRecorder === 'undefined' ? undefined : KINDS.find((k) => MediaRecorder.isTypeSupported(k))
  if (!mimeType) throw new Error('This browser can neither encode nor record a film.')
  const buffer = await soundtrack(film, rest)
  const ctx = new AudioContext({ sampleRate: RATE }), to = ctx.createMediaStreamDestination(), from = ctx.createBufferSource()
  from.buffer = buffer
  from.connect(to)
  Object.assign(canvas, { width: w, height: h })
  const r = reel(film)
  const first = (): void => void r.draw(painter, 0, w, h, { look: { waits: true } })
  first()
  const stream = canvas.captureStream(FPS)
  for (const t of to.stream.getAudioTracks()) stream.addTrack(t)
  const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: Math.min(RICH, MOST / (film.length / FPS) - SOUND) * THRIFTY, audioBitsPerSecond: SOUND })
  const parts: Blob[] = [], aloud = hears && buffer ? hears.ctx.createBufferSource() : null
  recorder.ondataavailable = (e) => parts.push(e.data)
  const ended = new Promise<void>((go, no) => ((recorder.onstop = () => go()), (recorder.onerror = () => no(new Error('The recorder broke off.')))))
  // Somebody calls, or he looks something up: it goes on where it was.
  const sees = (): void => {
    if (recorder.state === 'inactive') return
    if (document.hidden) void ctx.suspend(), recorder.pause()
    else void ctx.resume(), recorder.resume()
  }
  try {
    await ctx.resume()
    document.addEventListener('visibilitychange', sees)
    recorder.start(1000)
    from.start()
    if (aloud) Object.assign(aloud, { buffer }).connect(hears!.dest), aloud.start()
    const zero = ctx.currentTime
    // As the sound goes, for it cannot wait.
    for (;;) {
      const n = Math.floor((ctx.currentTime - zero) * FPS)
      if (gone()) throw new Stopped()
      if (n >= film.length) break
      r.draw(painter, n, w, h)
      done(n / film.length)
      await new Promise((go) => requestAnimationFrame(go))
    }
    recorder.stop()
    await ended
  } finally {
    if (recorder.state !== 'inactive') recorder.stop()
    aloud?.stop()
    document.removeEventListener('visibilitychange', sees)
    for (const t of stream.getTracks()) t.stop()
    void ctx.close()
  }
  const type = mimeType.split(';')[0]!
  return { blob: new Blob(parts, { type }), name: fileName(film.tape, film.card.line, type.endsWith('mp4') ? 'mp4' : 'webm'), how: `recorded ${mimeType}` }
}

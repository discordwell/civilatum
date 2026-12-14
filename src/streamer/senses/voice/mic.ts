// The voice meter on a real microphone. It opens the microphone only when asked, taps it with a tiny audio worklet
// that hands 20 ms blocks of samples to this page, and runs the analyser and meter here. Nothing it hears leaves the
// page: it makes no request, and keeps no audio past the 40 ms the pitch search looks at.
import { HopAnalyser, type Hop } from './dsp'
import { createEmitter, unavailable } from './events'
import { VoiceMeter } from './meter'
import type { Calibration, Processing, StartOptions, UnavailableReason, VoiceSense, VoiceStatus } from './types'

/** The browser processing asked for unless the caller says otherwise: none. Measured on the bench (bench/README.md):
 *  echo cancellation removes smooth game sound played from speakers, but cuts square-wave music only 8..12 dB and the
 *  gated residue it leaves reads as talk (a chiptune 47%, against 0% with it off); noise suppression turned a decaying
 *  chord into 10% talk; automatic gain turned quiet-then-normal talk into false yells. Headphones are the real fix. */
export const DEFAULT_PROCESSING: Processing = { echoCancellation: false, noiseSuppression: false, autoGainControl: false }

// The audio worklet, as source: a Blob URL needs no static file and no path that depends on where the site is served.
const TAP_NAME = 'streamer-voice-tap'
const TAP_SOURCE = `
class VoiceTap extends AudioWorkletProcessor {
  constructor() {
    super()
    this.size = Math.round(sampleRate / 50)
    this.buf = new Float32Array(this.size)
    this.n = 0
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]
    if (ch) {
      for (let i = 0; i < ch.length; i++) {
        this.buf[this.n++] = ch[i]
        if (this.n === this.size) {
          this.port.postMessage(this.buf, [this.buf.buffer])
          this.buf = new Float32Array(this.size)
          this.n = 0
        }
      }
    }
    return true
  }
}
registerProcessor('${TAP_NAME}', VoiceTap)
`

export interface MicOptions {
  /** Every hop as it is measured, with the meter's time: for measurement pages, not for the game. */
  readonly onHop?: (hop: Hop, atMs: number) => void
}

interface Session {
  ctx: AudioContext
  stream: MediaStream // ours to stop: the tracks we opened, or our clones of a stream handed in
  source: MediaStreamAudioSourceNode
  node: AudioWorkletNode
}

/** Why this page cannot listen, or null when it can. */
function unsupported(): string | null {
  if (typeof window === 'undefined') return 'This page cannot reach a microphone.'
  if (!window.isSecureContext) return 'The microphone needs a secure page (https).'
  if (!navigator.mediaDevices?.getUserMedia) return 'This browser cannot open a microphone.'
  if (typeof AudioContext === 'undefined' || typeof AudioWorkletNode === 'undefined') {
    return 'This browser cannot listen to a microphone here.'
  }
  return null
}

function refusal(err: unknown): UnavailableReason {
  const name = err instanceof Error || err instanceof DOMException ? err.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'no-device'
  if (name === 'NotReadableError' || name === 'AbortError' || name === 'TrackStartError') return 'busy'
  return 'failed'
}

function applied(track: MediaStreamTrack): Processing {
  const s = track.getSettings()
  return { echoCancellation: !!s.echoCancellation, noiseSuppression: !!s.noiseSuppression, autoGainControl: !!s.autoGainControl }
}

export function createMicVoice(options: MicOptions = {}): VoiceSense {
  const { subscribe, emit } = createEmitter()
  let status: VoiceStatus = { kind: 'off' }
  let meter = new VoiceMeter()
  let session: Session | null = null
  let generation = 0 // bumped by every start and stop, so a start that resolves after a stop knows to back out

  const setStatus = (next: VoiceStatus): VoiceStatus => {
    status = next
    emit({ type: 'status', status: next })
    return next
  }

  const teardown = () => {
    const s = session
    session = null
    if (!s) return
    s.node.port.onmessage = null
    s.source.disconnect()
    for (const t of s.stream.getTracks()) {
      t.onended = null
      t.stop()
    }
    s.ctx.close().catch(() => {})
  }

  const fail = (reason: UnavailableReason, message?: string): VoiceStatus => {
    teardown()
    return setStatus(unavailable(reason, message))
  }

  async function open(opts: StartOptions): Promise<VoiceStatus> {
    if (status.kind === 'running' || status.kind === 'asking') return status
    const mine = ++generation
    const why = unsupported()
    if (why) return fail('unsupported', why)

    // The context is made before the first await, inside the click, so the browser lets it run.
    let ctx: AudioContext
    try {
      ctx = new AudioContext({ latencyHint: 'interactive' })
      void ctx.resume().catch(() => {})
    } catch {
      return fail('unsupported')
    }
    const backOut = (stream?: MediaStream) => {
      stream?.getTracks().forEach((t) => t.stop())
      ctx.close().catch(() => {})
      return status
    }

    let stream: MediaStream
    const handed = opts.stream
    if (handed) {
      const track = handed.getAudioTracks().find((t) => t.readyState === 'live')
      if (!track) {
        backOut()
        return fail('no-device', 'The microphone stream handed over has no live audio track.')
      }
      stream = new MediaStream([track.clone()])
    } else {
      setStatus({ kind: 'asking' })
      const want = { ...DEFAULT_PROCESSING, ...opts.processing }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { ...want, channelCount: 1 } })
      } catch (err) {
        if (mine !== generation) return backOut()
        backOut()
        return fail(refusal(err))
      }
      if (mine !== generation) return backOut(stream)
    }

    try {
      const url = URL.createObjectURL(new Blob([TAP_SOURCE], { type: 'text/javascript' }))
      try {
        await ctx.audioWorklet.addModule(url)
      } finally {
        URL.revokeObjectURL(url)
      }
      if (mine !== generation) return backOut(stream)
      const source = ctx.createMediaStreamSource(stream)
      const node = new AudioWorkletNode(ctx, TAP_NAME, {
        numberOfInputs: 1,
        numberOfOutputs: 0,
        channelCount: 1,
        channelCountMode: 'explicit',
      })
      source.connect(node)
      const analyser = new HopAnalyser(ctx.sampleRate)
      const kept = meter.calibration
      meter = new VoiceMeter()
      meter.restore(kept)
      const onHop = options.onHop
      node.port.onmessage = (e: MessageEvent<Float32Array>) => {
        if (mine !== generation) return
        try {
          analyser.push(e.data, (hop) => {
            meter.push(hop)
            onHop?.(hop, meter.nowMs)
          })
          for (const event of meter.drain()) emit(event)
        } catch (err) {
          console.error('voice meter failed', err)
          generation++
          fail('failed')
        }
      }
      const track = stream.getAudioTracks()[0]
      track.onended = () => {
        if (mine !== generation) return
        generation++
        fail('ended')
      }
      session = { ctx, stream, source, node }
      return setStatus({ kind: 'running', source: handed ? 'shared' : 'microphone', processing: applied(track) })
    } catch (err) {
      console.error('voice meter could not start', err)
      if (mine !== generation) return backOut(stream)
      backOut(stream)
      return fail('failed')
    }
  }

  return {
    // Whatever goes wrong (a stream handed in that is not one, a browser quirk), the game gets a status, not a throw.
    start: (opts: StartOptions = {}) =>
      open(opts).catch((err: unknown) => {
        console.error('voice meter could not start', err)
        generation++
        return fail('failed')
      }),
    stop() {
      generation++
      teardown()
      if (status.kind !== 'off') setStatus({ kind: 'off' })
    },
    subscribe,
    status: () => status,
    reading: () => meter.reading,
    calibrate() {
      meter.calibrate()
      for (const event of meter.drain()) emit(event)
    },
    calibration: (): Calibration => meter.calibration,
    shareStream() {
      if (!session) return null
      return new MediaStream(session.stream.getAudioTracks().map((t) => t.clone()))
    },
  }
}

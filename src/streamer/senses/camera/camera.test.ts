// The camera sense's life cycle, with the browser's camera, worker and page stood in for: the game never waits on the
// camera, a refused or ignored prompt leaves everything working, and nothing it starts outlives stop().
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RESTING_FACE_KEY, serializeBaseline } from './calibration'
import { createCamera } from './camera'
import type { FromWorker, ToWorker } from './detect'
import { B, BLENDSHAPES, POPULATION_BASELINE } from './expression'
import type { CameraEvent, CameraSense } from './types'

class FakeWorker {
  static all: FakeWorker[] = []
  onmessage: ((e: { data: FromWorker }) => void) | null = null
  onerror: ((e: { preventDefault(): void }) => void) | null = null
  posted: ToWorker[] = []
  terminated = false
  constructor() {
    FakeWorker.all.push(this)
  }
  postMessage(m: ToWorker) {
    this.posted.push(m)
  }
  terminate() {
    this.terminated = true
  }
  reply(m: FromWorker) {
    this.onmessage?.({ data: m })
  }
}

function fakeStream() {
  const ended: (() => void)[] = []
  const track = { stop: vi.fn(), addEventListener: (_: 'ended', f: () => void) => ended.push(f) }
  const stream = { getTracks: () => [track], getVideoTracks: () => [track] } as unknown as MediaStream
  return { stream, track, end: () => ended.forEach((f) => f()) }
}

function deferred<T>() {
  let resolve!: (v: T) => void, reject!: (e: unknown) => void
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)))
  return { promise, resolve, reject }
}

const flush = () => new Promise((r) => setTimeout(r, 0))
let getUserMedia: ReturnType<typeof vi.fn>
let stored: Map<string, string>

function page({ secure = true } = {}) {
  FakeWorker.all = []
  stored = new Map()
  getUserMedia = vi.fn()
  vi.stubGlobal('window', { isSecureContext: secure })
  vi.stubGlobal('document', {
    baseURI: 'https://discordwell.com/civilatum/?game=streamer',
    createElement: () => ({ play: () => Promise.resolve(), readyState: 4, requestVideoFrameCallback: () => 0 }),
  })
  vi.stubGlobal('navigator', { mediaDevices: { getUserMedia } })
  vi.stubGlobal('Worker', FakeWorker)
  vi.stubGlobal('OffscreenCanvas', class {})
  vi.stubGlobal('createImageBitmap', () => new Promise(() => {}))
  vi.stubGlobal('requestAnimationFrame', () => 0)
}

function open() {
  const storage = { getItem: (k: string) => stored.get(k) ?? null, setItem: (k: string, v: string) => stored.set(k, v) }
  const camera = createCamera({ storage })
  const events: CameraEvent[] = []
  camera.subscribe((e) => events.push(e))
  const statuses = () => events.flatMap((e) => (e.type === 'status' ? [e.status] : []))
  return { camera, events, statuses }
}

const SMILE = new Float32Array(BLENDSHAPES.length).fill(0.02)
SMILE[B.mouthSmileLeft] = SMILE[B.mouthSmileRight] = 0.9
SMILE[B.eyeSquintLeft] = SMILE[B.eyeSquintRight] = 0.5
/** A relaxed face whose brows rest low: against a typical resting face, a full-strength scowl. */
const LOW_BROWS = new Float32Array(BLENDSHAPES.length).fill(0.02)
LOW_BROWS[B.browDownLeft] = LOW_BROWS[B.browDownRight] = 0.55
LOW_BROWS[B.mouthUpperUpLeft] = LOW_BROWS[B.mouthUpperUpRight] = 0.2

/** The camera frames' clock: detections carry the time their frame was sent, which only moves forward. */
let clock = 0

/** Plays `ms` of detections at 30 a second: a smile, another face, or (false) none. */
async function detections(worker: FakeWorker, ms: number, face: boolean | Float32Array) {
  const blend = face === true ? SMILE : face || null
  for (const end = clock + ms; clock < end; clock += 33.3)
    worker.reply({
      type: 'detection', d: { t: clock, inferMs: 10, blend, head: blend && { yaw: 0, pitch: 0, roll: 0 } },
    })
}

/** The mood events, each with the status the camera was in when it was sent. */
function moodsByStatus(events: CameraEvent[]) {
  let status = 'off'
  return events.flatMap((e) => {
    if (e.type === 'status') status = e.status
    return e.type === 'mood' ? [`${status}: ${e.mood}`] : []
  })
}

beforeEach(() => page())
afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the camera sense', () => {
  it('reports a page without camera support plainly, and never throws', () => {
    vi.unstubAllGlobals()
    const { camera, statuses } = open()
    expect(() => camera.start()).not.toThrow()
    expect(statuses()).toEqual(['unsupported'])
    expect(camera.snapshot().problem).toBe('no-support')
  })

  it('tells an insecure page that cameras need https', () => {
    page({ secure: false })
    const { camera } = open()
    camera.start()
    expect(camera.snapshot()).toMatchObject({ status: 'unsupported', problem: 'insecure' })
    expect(getUserMedia).not.toHaveBeenCalled()
  })

  it('never waits on an ignored prompt: start returns at once, stop works, and a late yes is let go', async () => {
    const prompt = deferred<MediaStream>()
    getUserMedia.mockReturnValue(prompt.promise)
    const { camera, events, statuses } = open()
    expect(camera.start()).toBeUndefined()
    expect(statuses()).toEqual(['asking'])
    camera.stop()
    expect(camera.snapshot().status).toBe('off')
    expect(FakeWorker.all[0].terminated).toBe(true)
    const { stream, track } = fakeStream()
    prompt.resolve(stream)
    await flush()
    expect(track.stop).toHaveBeenCalled()
    expect(statuses()).toEqual(['asking', 'off'])
    expect(events.filter((e) => e.type !== 'status')).toEqual([])
  })

  it('reports a refusal and a missing camera, and can be asked again', async () => {
    getUserMedia.mockRejectedValueOnce(new DOMException('no', 'NotAllowedError'))
    const { camera } = open()
    camera.start()
    await flush()
    expect(camera.snapshot()).toMatchObject({ status: 'refused', problem: 'denied' })
    expect(camera.snapshot().message).toBe('Camera access was refused.')
    expect(FakeWorker.all[0].terminated).toBe(true)
    getUserMedia.mockRejectedValueOnce(new DOMException('none', 'NotFoundError'))
    camera.start()
    await flush()
    expect(camera.snapshot()).toMatchObject({ status: 'refused', problem: 'no-camera' })
    getUserMedia.mockReturnValueOnce(new Promise(() => {}))
    camera.start()
    expect(camera.snapshot().status).toBe('asking')
  })

  it("loads the tracker from our site's subfolder, reads the resting face, then reports moods and poses", async () => {
    const { stream } = fakeStream()
    getUserMedia.mockResolvedValue(stream)
    const { camera, events, statuses } = open()
    camera.start()
    const worker = FakeWorker.all[0]
    expect(worker.posted[0]).toEqual({ type: 'init', base: 'https://discordwell.com/civilatum/streamer/face' })
    await flush()
    expect(camera.snapshot().preview).toBe(stream)
    worker.reply({ type: 'ready', delegate: 'GPU', ms: 300 })
    expect(statuses()).toEqual(['asking', 'loading', 'calibrating'])
    await detections(worker, 3000, true)
    expect(statuses().at(-1)).toBe('tracking')
    expect(camera.snapshot().calibration).toBe('measured')
    expect(stored.has(RESTING_FACE_KEY)).toBe(true)
    expect(events.filter((e) => e.type === 'pose').length).toBeGreaterThan(80)
    // The smile was the resting face, so it reads neutral; now the face leaves.
    await detections(worker, 1200, false)
    const moods = events.flatMap((e) => (e.type === 'mood' ? [e.mood] : []))
    expect(moods.at(-1)).toBe('away')
    expect(camera.snapshot().pose.present).toBe(false)
  })

  it('reads only neutral while it reads the resting face, as the fake does, then measures from it', async () => {
    // Measured against a typical face while the first resting face was read, low resting brows sent a full-strength
    // frustrated, seen in Chrome on the part page. A game built on the fake, which sends neutral, never saw one.
    getUserMedia.mockResolvedValue(fakeStream().stream)
    const { camera, events } = open()
    camera.start()
    await flush()
    const worker = FakeWorker.all[0]
    worker.reply({ type: 'ready', delegate: 'GPU', ms: 300 })
    await detections(worker, 4000, LOW_BROWS)
    expect(camera.snapshot()).toMatchObject({ status: 'tracking', calibration: 'measured', mood: 'neutral' })
    expect(moodsByStatus(events)).toEqual(['calibrating: neutral'])

    // Asked to read it again, the camera reads neutral until the new one is in, though the face now smiles.
    await detections(worker, 1500, true)
    expect(camera.snapshot().mood).toBe('happy')
    const before = events.length
    camera.recalibrate()
    await detections(worker, 3000, true)
    expect(moodsByStatus(events.slice(before))).toEqual(['calibrating: neutral'])
    expect(camera.snapshot()).toMatchObject({ status: 'tracking', mood: 'neutral' })
  })

  it('draws the cartoon at rest while it reads the resting face, and still blinks', async () => {
    // Measured from a typical face until the player's own was in, low resting brows drew a scowl for the whole 2.5 s of
    // calibration, seen in Chrome on the part page.
    getUserMedia.mockResolvedValue(fakeStream().stream)
    const { camera, events } = open()
    camera.start()
    await flush()
    const worker = FakeWorker.all[0]
    worker.reply({ type: 'ready', delegate: 'GPU', ms: 300 })
    const shut = LOW_BROWS.slice()
    shut[B.eyeBlinkLeft] = shut[B.eyeBlinkRight] = 0.9
    await detections(worker, 1000, LOW_BROWS)
    await detections(worker, 100, shut)
    await detections(worker, 900, LOW_BROWS)
    expect(camera.snapshot()).toMatchObject({ status: 'calibrating', calibration: 'measuring' })
    const poses = events.flatMap((e) => (e.type === 'pose' ? [e.pose] : []))
    expect(poses.length).toBeGreaterThan(50)
    for (const p of poses) {
      for (const k of ['turn', 'tilt', 'nod', 'mouthOpen', 'smile', 'browLeft', 'browRight'] as const)
        expect(Math.abs(p[k])).toBeLessThan(0.1)
      expect(p.present).toBe(true)
    }
    expect(Math.min(...poses.map((p) => p.eyeLeft))).toBeLessThan(0.3)
    expect(poses.at(-1)).toMatchObject({ eyeLeft: 1, eyeRight: 1 })
  })

  it('skips calibration when this browser kept a resting face', async () => {
    stored.set(RESTING_FACE_KEY, serializeBaseline(POPULATION_BASELINE))
    getUserMedia.mockResolvedValue(fakeStream().stream)
    const { camera, events } = open()
    camera.start()
    FakeWorker.all[0].reply({ type: 'ready', delegate: 'GPU', ms: 300 })
    await flush()
    expect(camera.snapshot()).toMatchObject({ status: 'tracking', calibration: 'stored' })
    await detections(FakeWorker.all[0], 1500, true)
    const moods = events.flatMap((e) => (e.type === 'mood' ? [[e.mood, e.strength > 0.5]] : []))
    expect(moods.at(-1)).toEqual(['happy', true])
  })

  it('fails plainly when the tracker cannot start or the camera stops, and lets the camera go', async () => {
    const first = fakeStream()
    getUserMedia.mockResolvedValue(first.stream)
    const { camera } = open()
    camera.start()
    await flush()
    FakeWorker.all[0].reply({ type: 'error', message: '404' })
    expect(camera.snapshot()).toMatchObject({ status: 'failed', problem: 'tracker' })
    expect(first.track.stop).toHaveBeenCalled()

    const second = fakeStream()
    getUserMedia.mockResolvedValue(second.stream)
    camera.start()
    await flush()
    FakeWorker.all[1].reply({ type: 'ready', delegate: 'CPU', ms: 900 })
    second.end()
    expect(camera.snapshot()).toMatchObject({ status: 'failed', problem: 'ended', message: 'The camera stopped.' })
  })

  it("keeps running when a listener throws, and refuses the tracker's metrics", async () => {
    getUserMedia.mockResolvedValue(fakeStream().stream)
    const { camera, events } = open() as { camera: CameraSense; events: CameraEvent[] }
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    camera.subscribe(() => {
      throw new Error('a buggy listener')
    })
    camera.start()
    await flush()
    const worker = FakeWorker.all[0]
    expect(() => worker.reply({ type: 'ready', delegate: 'GPU', ms: 300 })).not.toThrow()
    worker.reply({ type: 'blocked', url: 'https://odml.pa.googleapis.com/v1/log' })
    await detections(worker, 500, true)
    expect(events.some((e) => e.type === 'pose')).toBe(true)
    expect(camera.snapshot().refusedRequests).toBe(1)
    error.mockRestore()
  })
})

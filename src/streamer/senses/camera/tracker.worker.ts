// The face tracker, off the main thread: camera frames come in as ImageBitmaps, small detections go back.
import type { FaceLandmarker } from '@mediapipe/tasks-vision'
import { createLandmarker, detect, type FromWorker, type ToWorker } from './detect'
import { shutNetwork } from './offline'

const post = (m: FromWorker) => self.postMessage(m)

// Before anything else runs here: the tracker may read our files and nothing more.
shutNetwork(self, (url) => post({ type: 'blocked', url }))

let landmarker: FaceLandmarker | null = null

self.onmessage = async (e: MessageEvent<ToWorker>) => {
  const m = e.data
  if (m.type === 'init') {
    const t0 = performance.now()
    try {
      const made = await createLandmarker(m.base)
      landmarker = made.landmarker
      post({ type: 'ready', delegate: made.delegate, ms: performance.now() - t0 })
    } catch (err) {
      post({ type: 'error', message: err instanceof Error ? err.message : String(err) })
    }
    return
  }
  if (!landmarker) {
    m.bitmap.close()
    return
  }
  try {
    post({ type: 'detection', d: detect(landmarker, m.bitmap, m.t) })
  } catch (err) {
    post({ type: 'frame-error', t: m.t, message: err instanceof Error ? err.message : String(err) })
  } finally {
    m.bitmap.close()
  }
}

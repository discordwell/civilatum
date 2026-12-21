// Starts MediaPipe's Face Landmarker from our own site's files and reduces each result to what the game needs.
// Runs only in the tracker's worker.
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import type { Head } from './expression'
import { headOf } from './pose'

export type Delegate = 'GPU' | 'CPU'

/** One frame's result: the 52 blendshape scores and the head's angles, or nulls when no face was found. */
export type Detection = { t: number; inferMs: number; blend: Float32Array | null; head: Head | null }

export type ToWorker =
  /** `base` is the folder holding the wasm and the model, absolute, without a trailing slash. */
  | { type: 'init'; base: string }
  | { type: 'frame'; bitmap: ImageBitmap; t: number }

export type FromWorker =
  | { type: 'ready'; delegate: Delegate; ms: number }
  /** The tracker could not start. */
  | { type: 'error'; message: string }
  | { type: 'detection'; d: Detection }
  /** One frame could not be read; the next may be. */
  | { type: 'frame-error'; t: number; message: string }
  /** A request the network guard refused (offline.ts): MediaPipe's usage metrics. */
  | { type: 'blocked'; url: string }

/** The face model, MediaPipe's face_landmarker.task, kept in public/streamer/streamer/face/. */
export const MODEL_FILE = 'face_landmarker.task'

/** Starts the landmarker on the GPU, or on the CPU where WebGL in a worker is not available. */
export async function createLandmarker(base: string): Promise<{ landmarker: FaceLandmarker; delegate: Delegate }> {
  // A module worker cannot load classic scripts, so the fileset is the ES-module build of the wasm loader.
  const fileset = await FilesetResolver.forVisionTasks(base, true)
  let lastError: unknown
  for (const delegate of ['GPU', 'CPU'] as const) {
    try {
      const landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${base}/${MODEL_FILE}`, delegate },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: true,
        ...(delegate === 'GPU' ? { canvas: new OffscreenCanvas(1, 1) } : {}),
      })
      return { landmarker, delegate }
    } catch (err) {
      lastError = err
    }
  }
  throw lastError
}

export function detect(landmarker: FaceLandmarker, image: ImageBitmap, t: number): Detection {
  const t0 = performance.now()
  const r = landmarker.detectForVideo(image, t)
  const inferMs = performance.now() - t0
  const lm = r.faceLandmarks[0]
  const shapes = r.faceBlendshapes[0]
  const matrix = r.facialTransformationMatrixes[0]
  if (!lm || !shapes || !matrix) return { t, inferMs, blend: null, head: null }
  const blend = new Float32Array(52)
  for (const c of shapes.categories) blend[c.index] = c.score
  return { t, inferMs, blend, head: headOf(matrix.data, lm[33], lm[263], image.width / image.height) }
}

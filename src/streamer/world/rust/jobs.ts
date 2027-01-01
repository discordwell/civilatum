// What the crew can be asked for, by name: what it gets, what it gives. Each is a few lines round one call into the Rust, and runs in a worker, or in Node for a test.
import type { Machine } from './index'

export interface Jobs {
  /** Whether they are there, and how much memory the Rust in one of them holds. */
  'holds': { of: null; gives: number }
}

export const JOBS: { [K in keyof Jobs]: (m: Machine, of: Jobs[K]['of']) => Jobs[K]['gives'] } = {
  'holds': (m) => m.memory.buffer.byteLength,
}

/** What of an answer goes over for good and is not copied: every array in it that lies in a buffer of its own. */
export function buffers(of: unknown, into: ArrayBuffer[] = []): ArrayBuffer[] {
  if (ArrayBuffer.isView(of)) { if (of.buffer instanceof ArrayBuffer && !into.includes(of.buffer)) into.push(of.buffer) } else if (of && typeof of === 'object') for (const v of Object.values(of)) buffers(v, into)
  return into
}

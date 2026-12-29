import type { Sounds } from '../types'
import { put } from './shelf'
import type { Wave } from './dsp'

const cooked = new Set<string>()
/** Everything one game may want is made beforehand, beside the page: a worker works it out while the first picture is being built. */
export function cook(band: NonNullable<Sounds['band']>): void {
  if (cooked.has(band) || typeof Worker === 'undefined' || typeof window === 'undefined') return
  cooked.add(band)
  try {
    const w = new Worker(new URL('./kitchen.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = ({ data }: MessageEvent<{ name: string; w: Wave }[] | 'done'>) => {
      if (data === 'done') return w.terminate()
      for (const one of data) put(one.name, one.w)
    }
    // Without it every sound is made when it is first wanted.
    w.onerror = () => w.terminate()
    w.postMessage(band)
  } catch {
    // A browser that allows none.
  }
}

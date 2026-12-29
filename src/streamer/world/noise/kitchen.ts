import { put } from './shelf'
import type { Wave } from './dsp'

let cooks = false
/** Everything is made beforehand, once a page, beside it: a worker works it out while the first picture is being built. */
export function cook(): void {
  if (cooks || typeof Worker === 'undefined' || typeof window === 'undefined') return
  cooks = true
  try {
    const w = new Worker(new URL('./kitchen.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = ({ data }: MessageEvent<{ name: string; w: Wave }[] | 'done'>) => {
      if (data === 'done') return w.terminate()
      for (const one of data) put(one.name, one.w)
    }
    // Without it every sound is made when it is first wanted.
    w.onerror = () => w.terminate()
  } catch {
    // A browser that allows none.
  }
}

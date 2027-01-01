import { machine, type Machine } from './index'
import { buffers, JOBS, type Jobs } from './jobs'

let mine: Promise<Machine> | undefined
self.onmessage = async ({ data }: MessageEvent<WebAssembly.Module | { id: number; what: keyof Jobs; of: never }>) => {
  if (data instanceof WebAssembly.Module) { mine = machine(data); return }
  const { id, what, of } = data
  try {
    const gives = JOBS[what](await mine!, of)
    self.postMessage({ id, gives }, { transfer: buffers(gives) })
  } catch (e) {
    self.postMessage({ id, wrong: `${what}: ${e instanceof Error ? e.message : String(e)}` })
  }
}

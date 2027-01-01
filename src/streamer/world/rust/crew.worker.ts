import { machine, type Machine } from './index'
import { buffers, JOBS, RENEWS, type Jobs } from './jobs'

let mine: Promise<Machine> | undefined, plans: WebAssembly.Module
/** One thing after the other, also where one of them has to wait for something. */
let before: Promise<void> = Promise.resolve()
self.onmessage = ({ data }: MessageEvent<WebAssembly.Module | { id: number; what: keyof Jobs; of: never }>) => {
  if (data instanceof WebAssembly.Module) { mine = machine((plans = data)); return }
  before = before.then(() => does(data))
}
async function does({ id, what, of }: { id: number; what: keyof Jobs; of: never }): Promise<void> {
  try {
    const gives = await JOBS[what](await mine!, of)
    if (RENEWS(what, of)) mine = machine(plans)
    self.postMessage({ id, gives }, { transfer: buffers(gives) })
  } catch (e) {
    self.postMessage({ id, wrong: `${what}: ${e instanceof Error ? e.message : String(e)}` })
  }
}

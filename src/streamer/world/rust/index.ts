// The part of the finished game that is written in Rust (src/, made by scripts/rust.mjs): what is nothing but numbers, and so many of them that it would hold up a picture. It runs in the hands of a
// crew beside the page (crew.ts), each with a memory of its own. What is small, or has to ask the world something, stays in TypeScript: going over costs more than it saves.

const AT = new URL('./out/alp.wasm', import.meta.url)

/** What lib.rs gives away. Whoever adds something there writes it down here. */
export interface Machine {
  readonly memory: WebAssembly.Memory
  /** Room for so many bytes, and back again with the same number. Whatever takes room may move `memory.buffer`: make the array over it afterwards. */
  take(bytes: number): number
  give(at: number, bytes: number): void
  /** The world is laid into small blocks (blocks.rs): `room` six numbers, `gaps` seven for each box, `eyes` three for each place he may be at, `triangles` ten numbers each (lib.rs), `frames` fifteen each or none. */
  begin(room: number, gaps: number, many: number, eyes: number, seen: number): number
  lay(to: number, triangles: number, floats: number, frames: number, many: number): void
  land(to: number, heights: number, tint: number, side: number, cell: number, half: number, x0: number, z0: number, x1: number, z1: number): void
  /** All that is laid; or room for what somebody else has (`room`, and how many squares, pieces and patches). */
  settle(laying: number, eyes: number, many: number): number
  blank(room: number): number
  drop_settled(settled: number): void
  /** The world learnt, and the settled one is gone. 0: it is more than it has numbers for. */
  learn(settled: number, wishes: number, many: number, eyes: number, seen: number): number
  forget(hand: number): void
  /** These two give numbers away, `given` reads them: where the lists of what is settled lie, and where there are points in the air (points.rs). */
  lists(settled: number): number
  plan(hand: number): number
  done(given: number): void
  /** Bytes of a brick; and the light in `many` of them (light.rs). */
  brick(): number
  shine(hand: number, light: number, which: number, many: number, fine: number, out: number): void
}

let made: Promise<WebAssembly.Module> | undefined
/** Fetched once a page, and then handed to whoever works with it: a compiled module goes to a worker as it is. */
export function plans(): Promise<WebAssembly.Module> {
  return (made ??= AT.protocol === 'file:' ? fromDisk() : WebAssembly.compileStreaming(fetch(AT)))
}
/** A check or a test in Node. */
async function fromDisk(): Promise<WebAssembly.Module> {
  const { readFile } = (await import(/* @vite-ignore */ ['node:fs', 'promises'].join('/'))) as typeof import('node:fs/promises')
  return WebAssembly.compile(await readFile(AT))
}

export const machine = async (module: WebAssembly.Module): Promise<Machine> => (await WebAssembly.instantiate(module, {})).exports as unknown as Machine

/** Numbers the Rust has given away, in an array of their own. */
export function given(m: Machine, it: number): Uint32Array {
  const [at, many] = new Uint32Array(m.memory.buffer, it, 2), all = new Uint32Array(m.memory.buffer, at, many).slice()
  m.done(it)
  return all
}

/** An array brought over, for as long as `use` works with it. */
export function lent<T>(m: Machine, a: Float32Array | Uint32Array | Uint16Array | Uint8Array, use: (at: number) => T): T {
  const at = m.take(a.byteLength)
  new Uint8Array(m.memory.buffer, at, a.byteLength).set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength))
  try { return use(at) } finally { m.give(at, a.byteLength) }
}

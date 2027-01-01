// The part of the finished game that is written in Rust (src/, made by scripts/rust.mjs): what is nothing but numbers, and so many of them that it would hold up a picture. It runs in the hands of a
// crew beside the page (crew.ts), each with a memory of its own. What is small, or has to ask the world something, stays in TypeScript: going over costs more than it saves.

const AT = new URL('./out/alp.wasm', import.meta.url)

/** What lib.rs gives away. Whoever adds something there writes it down here. */
export interface Machine {
  readonly memory: WebAssembly.Memory
  /** Room for so many bytes, and back again with the same number. Whatever takes room may move `memory.buffer`: make the array over it afterwards. */
  take(bytes: number): number
  give(at: number, bytes: number): void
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

/** An array brought over, for as long as `use` works with it. */
export function lent<T>(m: Machine, a: Float32Array | Uint32Array | Uint16Array | Uint8Array, use: (at: number) => T): T {
  const at = m.take(a.byteLength)
  new Uint8Array(m.memory.buffer, at, a.byteLength).set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength))
  try { return use(at) } finally { m.give(at, a.byteLength) }
}

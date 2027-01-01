// rust.mjs: makes src/streamer/world/rust/out/alp.wasm from the Rust beside it, if it is not there or was made from something else. vite.config.ts calls it before a build, the dev server and the
// tests; `node scripts/rust.mjs` does it by hand. It wants cargo (https://rustup.rs); the right version and its wasm32 target come by themselves (rust-toolchain.toml).
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const HOME = fileURLToPath(new URL('../src/streamer/world/rust/', import.meta.url)), OUT = join(HOME, 'out'), MADE = join(OUT, 'alp.wasm'), FROM = join(OUT, 'from.txt')

/** What it is made of, as one number: the day on a file says nothing after a checkout. */
function sources() {
  const all = ['Cargo.toml', 'rust-toolchain.toml', '.cargo/config.toml', ...readdirSync(join(HOME, 'src'), { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.rs')).sort().map((f) => `src/${f}`)]
  const sum = createHash('sha256')
  for (const f of all) sum.update(f).update('\0').update(readFileSync(join(HOME, f))).update('\0')
  return sum.digest('hex')
}

export function rust() {
  const from = sources()
  if (existsSync(MADE) && existsSync(FROM) && readFileSync(FROM, 'utf8') === from) return MADE
  const began = Date.now(), env = { ...process.env, PATH: [process.env.PATH, join(homedir(), '.cargo/bin'), '/usr/local/cargo/bin'].join(':'), CARGO_TARGET_DIR: join(OUT, 'target') }
  try {
    execFileSync('cargo', ['build', '--release', '--quiet', '--target', 'wasm32-unknown-unknown'], { cwd: HOME, env, stdio: ['ignore', 'inherit', 'inherit'] })
  } catch (e) {
    throw new Error(e.code === 'ENOENT' ? 'The finished game has a part in Rust: install cargo from https://rustup.rs, then again' : 'The Rust in src/streamer/world/rust/ does not build (see above)')
  }
  mkdirSync(OUT, { recursive: true })
  // Two that build at once: whoever reads it finds the old one or the new one, never half of it.
  const mine = `${MADE}.${process.pid}`
  copyFileSync(join(OUT, 'target/wasm32-unknown-unknown/release/alp.wasm'), mine)
  renameSync(mine, MADE)
  writeFileSync(FROM, from)
  console.log(`rust: alp.wasm, ${(statSync(MADE).size / 1024).toFixed(1)} kB, in ${((Date.now() - began) / 1000).toFixed(1)} s`)
  return MADE
}

if (process.argv[1] === fileURLToPath(import.meta.url)) rust()

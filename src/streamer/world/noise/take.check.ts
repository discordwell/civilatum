// tsx src/streamer/world/noise/take.check.ts <folder> [names that match] [--chrome]: whole stretches of play, rendered faster than
// they last, as 44.1 kHz files for the ear (.drafts/streamer/tools/ear). WA is where node-web-audio-api lies: it is no part of the game.
//   ride.<place>   a minute of somebody who plays: he follows the roads, hurries, dawdles, jumps, squeaks
//   up  first  page  falls  saves  night  drop  storm  herd  duck  floor.<id>  under.<id>  game.<id>  one.<sound>
// `--chrome` renders the same in a browser without a window: what a player hears, to the decibel, where the other is only quicker to have.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire, registerHooks } from 'node:module'
import { fileURLToPath } from 'node:url'
import type { Take } from './takes'

const RATE = 44100
const [folder = '.', only = '^(ride|up|first|page|falls|saves|night|storm|drop|herd|duck)'] = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const TELL = Number(process.env.TELL || 0)

/** What a page or Node renders one of them with. */
interface Stage { TAKES: readonly Take[]; diary: { every: number; lines: string[] }; graph(ctx: BaseAudioContext): AudioNode }
interface Drawn { l: Float32Array; r: Float32Array; plays: number; renders: number; voices?: number; lines: string[] }
async function draw({ TAKES, diary, graph }: Stage, name: string, every: number, rate: number): Promise<Drawn> {
  const take = TAKES.find((t) => t.name === name)!
  Object.assign(diary, { every, lines: [] })
  const t0 = performance.now()
  const ctx = new OfflineAudioContext(2, Math.ceil(take.sec * rate), rate)
  const told = await take.draw({ ctx, dest: graph(ctx) })
  const t1 = performance.now()
  const buf = await ctx.startRendering()
  return { l: buf.getChannelData(0), r: buf.getChannelData(1), plays: t1 - t0, renders: performance.now() - t1, voices: told?.voices, lines: diary.lines }
}
function wav({ l, r }: Drawn): Buffer {
  const b = Buffer.alloc(44 + l.length * 4)
  b.write('RIFF', 0), b.writeUInt32LE(36 + l.length * 4, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(2, 22)
  b.writeUInt32LE(RATE, 24), b.writeUInt32LE(RATE * 4, 28), b.writeUInt16LE(4, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(l.length * 4, 40)
  for (let i = 0; i < l.length; i++) for (const [k, ch] of [l, r].entries()) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[i]!)) * 32767), 44 + i * 4 + k * 2)
  return b
}
function keep(name: string, d: Drawn): void {
  writeFileSync(`${folder}/${name}.wav`, wav(d))
  if (d.lines.length) console.log(d.lines.join('\n'))
  console.log(name, `${(d.plays / 1000).toFixed(1)} s to play, ${(d.renders / 1000).toFixed(1)} s to render`, d.voices ? `${d.voices} voices` : '')
}

async function inNode(): Promise<void> {
  // Some games bring a style sheet along; there is no page here to put it on. And what only a page fetches later (vite's `glob`) is not there.
  registerHooks({ load: (url, context, next) => {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true }
    const it = next(url, context), text = it.source && !url.includes('node_modules') ? String(it.source) : ''
    return text.includes('import.meta.glob') ? { ...it, source: text.replaceAll('import.meta.glob', '(() => ({}))') } : it
  } })
  const wa = createRequire(`${process.env.WA ?? `${process.env.HOME}/ear/wa`}/x.js`)('node-web-audio-api') as Record<string, unknown>
  for (const k of ['OfflineAudioContext', 'AudioBuffer', 'AudioContext']) (globalThis as Record<string, unknown>)[k] = wa[k]
  const [{ TAKES, diary }, { buildGraph }] = [await import('./takes'), await import('../../ui/audio/engine')]
  for (const { name } of TAKES.filter((t) => new RegExp(only).test(t.name))) keep(name, await draw({ TAKES, diary, graph: (ctx) => buildGraph(ctx).games }, name, TELL, RATE))
}

/** The same modules, bundled into one script on an empty page. */
async function inChrome(): Promise<void> {
  const [{ build }, { chromium }] = [await import('vite'), await import('playwright-core')]
  const [here, entry] = [fileURLToPath(new URL('.', import.meta.url)), '\0takes']
  const out = await build({
    configFile: false, logLevel: 'error', root: here, define: { 'process.env.NODE_ENV': '"production"' },
    plugins: [{ name: 'stage', resolveId: (id) => (id.endsWith('virtual:takes') ? entry : undefined), load: (id) => (id === entry
      ? `export { TAKES, diary } from '${here}takes'\nimport { buildGraph } from '${here}../../ui/audio/engine'\nexport const graph = (ctx) => buildGraph(ctx).games` : undefined) }],
    build: { write: false, minify: false, target: 'esnext', lib: { entry: 'virtual:takes', formats: ['iife'], name: 'stage' }, rollupOptions: { output: { inlineDynamicImports: true } } },
  })
  const code = [out].flat().flatMap((o) => ('output' in o ? o.output : [])).find((c) => c.type === 'chunk')!
  const cache = `${process.env.HOME}/.cache/ms-playwright`
  const found = process.platform === 'linux' && readdirSync(cache).filter((d) => /^chromium-\d+$/.test(d)).sort().at(-1)
  const browser = await chromium.launch({ executablePath: found ? `${cache}/${found}/chrome-linux64/chrome` : process.env.CHROME_BIN, headless: true, args: ['--mute-audio'] })
  try {
    const page = await browser.newPage()
    page.on('pageerror', (e) => console.log('page error', String(e)))
    // Without its helpers: everything is made when it is wanted, and nobody comes in late.
    await page.addInitScript('delete window.Worker')
    // (Some of it asks where it lies, and on a blank page there is no answer to that.)
    await page.route('http://ear/', (r) => r.fulfill({ contentType: 'text/html', body: '' }))
    await page.goto('http://ear/')
    await page.addScriptTag({ content: `const __name = (f) => f;\n${code.type === 'chunk' ? code.code : ''}\n${draw.toString()}\nwindow.draw = draw; window.stage = stage` })
    const names = await page.evaluate((of) => (window as unknown as { stage: Stage }).stage.TAKES.map((t) => t.name).filter((n) => new RegExp(of).test(n)), only)
    for (const name of names) {
      const d = await page.evaluate(async ([name, every, rate]) => {
        const at = window as unknown as { stage: Stage; draw: typeof draw }
        const d = await at.draw(at.stage, name, every, rate)
        const text = (x: Float32Array): string => {
          const u = new Uint8Array(x.buffer, x.byteOffset, x.byteLength)
          let s = ''
          for (let k = 0; k < u.length; k += 32768) s += String.fromCharCode(...u.subarray(k, k + 32768))
          return btoa(s)
        }
        return { ...d, l: text(d.l), r: text(d.r) }
      }, [name, TELL, RATE] as const)
      const back = (s: string): Float32Array => { const u = Buffer.from(s, 'base64'); return new Float32Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)) }
      keep(name, { ...d, l: back(d.l), r: back(d.r) })
    }
  } finally {
    await browser.close()
  }
}
mkdirSync(folder, { recursive: true })
await (process.argv.includes('--chrome') ? inChrome() : inNode())

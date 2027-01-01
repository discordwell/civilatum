// node scripts/lean.mjs <what> ...: what a page of Big Cheese asks of a friend's laptop, without a graphics card. Three numbers, each with its command:
//   memory [alp] [island] [show]      megabytes of array buffers a page keeps when he has been everywhere and nothing is left to do, the heap itself, and what the process takes; the show after Publish: the most it ever takes, and what is left
//                                     when it is over. --owners: who holds them, by the way one gets there (a heap snapshot). --over=4: from so many megabytes on.
//   build [alp] [island] [--n=5]      milliseconds of buildWorld in Node, each time in a process of its own: the best and the middle one, and the longest step. --parts: what takes them.
//   page [alp] [island]               the same in the browser: milliseconds from the address to the world, and how many of them it was at work.
//   levels [alp] [--level=0,1,2,3] [--at=yard.view,...] [--shots=<folder>]   triangles (with the shadows') and calls of each picture while he rolls on from each place, at each of the four qualities: the usual one and the
//                                     heaviest. --parts: what for. With --shots a picture of each instead.
// It builds the page by itself when something has changed (.shots/lean-dist, with the names still in it); --dist=<folder>: one that is built already. CHROME_BIN: another browser.
import { execFileSync, execFile } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { createRequire } from 'node:module'
import { homedir } from 'node:os'

const args = process.argv.slice(2), opt = (name, or) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or, has = (name) => args.includes(`--${name}`)
const [what, ...names] = args.filter((a) => !a.startsWith('--'))
/** Three rolled on for a second from where each place is looked at, and what one sees from there in play. */
const PLACES = opt('at', 'yard.view,garden.view,brook.view,rocks.view,meadow.view,wood.view,tree.view,hens.view,edge.view').split(',')
const MB = (n) => Math.round(n / 1048576)
const began = Date.now(), tell = (...a) => has('times') && console.log(`  ${((Date.now() - began) / 1000).toFixed(1)} s`, ...a)

// ---- in Node
if (what === 'build') {
  const n = Number(opt('n', 5))
  // Bundled as the page is: tsx gives every small function its name while it runs, and a world built with it took a fifth longer.
  const { build } = createRequire(createRequire(join(process.cwd(), 'package.json')).resolve('vite'))('esbuild')
  await build({ entryPoints: ['src/streamer/world/land/steps.check.ts'], bundle: true, platform: 'node', format: 'esm', outfile: '.shots/steps.mjs', logLevel: 'error', loader: { '.css': 'empty' } })
  const run = (id) => new Promise((done, no) => execFile(process.execPath, ['.shots/steps.mjs', id], { maxBuffer: 1e8 }, (e, out) => (e ? no(e) : done(JSON.parse(out)))))
  for (const id of names.length ? names : ['alp', 'island']) {
    const all = []
    for (let i = 0; i < n; i++) all.push(await run(id))
    all.sort((a, b) => a.ms - b.ms)
    const middle = all[all.length >> 1], longest = all.map((r) => r.longest[0].ms).sort((a, b) => a - b)[0]
    console.log(`${id}: best ${all[0].ms} ms, middle ${middle.ms} ms of ${n}; longest step ${longest} ms (the best of ${n}), ${all[0].over} steps over 8 ms`)
    if (has('parts')) {
      console.log(`  parts: ${all[0].parts.map(([at, ms]) => `${at} ${ms}`).join(', ')}`)
      console.log(`  steps: ${all[0].longest.map(({ at, ms }) => `${ms} ${at}`).join(', ')}`)
    }
  }
  process.exit()
}
if (!['memory', 'page', 'levels'].includes(what)) { console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').filter((l) => l.startsWith('//')).slice(0, 9).map((l) => l.slice(3)).join('\n')); process.exit(2) }

// ---- in a browser
const dist = opt('dist', '.shots/lean-dist'), git = (...a) => execFileSync('git', a, { maxBuffer: 1e9 })
const others = git('ls-files', '-o', '--exclude-standard', '--', 'src').toString().split('\n').filter(Boolean)
const now = createHash('md5').update(git('rev-parse', 'HEAD:src')).update(git('diff', 'HEAD', '--', 'src', 'index.html', 'streamer.html', 'vite.config.ts')).update(others.map((f) => readFileSync(f, 'utf8')).join()).digest('hex')
if (!opt('dist') && (!existsSync(`${dist}.of`) || readFileSync(`${dist}.of`, 'utf8') !== now)) {
  execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', dist, '--emptyOutDir', '--minify', 'false', '--logLevel', 'error'], { env: { ...process.env, VITE_GAME: 'streamer' }, stdio: 'inherit' })
  writeFileSync(`${dist}.of`, now)
}
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.webp': 'image/webp' }
const server = createServer((q, r) => {
  let p = join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/streamer/, ''))
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html')
  if (!existsSync(p)) return r.writeHead(404).end()
  r.writeHead(200, { 'content-type': T[extname(p)] ?? 'application/octet-stream' })
  createReadStream(p).pipe(r)
}).listen(0, '127.0.0.1')
await new Promise((go) => server.once('listening', go))
const { chromium } = createRequire(join(process.cwd(), 'package.json'))('playwright-core')
const shells = join(homedir(), '.cache/ms-playwright'), found = existsSync(shells) ? readdirSync(shells).filter((d) => d.startsWith('chromium-')).map((d) => join(shells, d, 'chrome-linux64/chrome')).find(existsSync) : undefined
const LAVA = '/usr/share/vulkan/icd.d/lvp_icd.json', lava = existsSync(LAVA)
if (lava) process.env.VK_DRIVER_FILES = process.env.VK_ICD_FILENAMES = LAVA
// A profile that stays, for the shaders: the second time nobody compiles them again. Each measurement has one of its own, so that several can run side by side.
const browser = await chromium.launchPersistentContext(`.shots/lean-profile/${opt('profile', [what, ...names].join('-') || 'all')}`, { executablePath: process.env.CHROME_BIN ?? found, headless: true, args: ['--mute-audio', '--js-flags=--expose-gc',
  ...(lava ? ['--use-gl=angle', '--use-angle=vulkan', '--enable-features=Vulkan', '--disable-vulkan-surface', '--ignore-gpu-blocklist', '--enable-gpu'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])] })
/** Pictures come only when they are asked for (`frame`), else a page that stands still draws one after the other, and without a card each takes seconds. */
const holds = () => {
  const real = window.requestAnimationFrame.bind(window), all = new Map()
  let n = 1e6
  window.requestAnimationFrame = (f) => { const id = ++n; all.set(id, f); if (!window.__hold) real((t) => { const g = all.get(id); if (g) { all.delete(id); g(t) } }); return id }
  window.cancelAnimationFrame = (id) => all.delete(id)
  window.__frame = () => new Promise((done) => real((t) => { const now = [...all.values()]; all.clear(); for (const f of now) f(t); real(() => done()) }))
}
/** Nothing is painted: what the painter counts and what the page keeps is the same without, and a picture that takes a card in software five seconds is there at once. --paints: as it is. */
const blind = () => {
  const P = WebGL2RenderingContext.prototype, ask = P.getExtension
  for (const f of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements', 'clear', 'blitFramebuffer', 'generateMipmap']) P[f] = () => {}
  P.getExtension = function (name) { const x = ask.call(this, name); return name === 'WEBGL_multi_draw' && x ? { multiDrawArraysWEBGL() {}, multiDrawElementsWEBGL() {} } : x }
}
const open = async (query, size = [480, 270]) => {
  const p = await browser.newPage()
  await p.setViewportSize({ width: size[0], height: size[1] })
  p.setDefaultTimeout(240000)
  await p.addInitScript(holds)
  if (!has('paints') && !opt('shots')) await p.addInitScript(blind)
  p.on('pageerror', (e) => console.log('PAGE ERROR', e.message.slice(0, 300)))
  p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 200)))
  await p.goto(`http://127.0.0.1:${server.address().port}/streamer/?${query}&voice=fake&speech=fake&camera=fake`)
  return p
}
const world = async (play, more = '', size = [480, 270]) => {
  const p = await open(`only=world&play=${play}&still=1&bare=1${more}`, size)
  await p.waitForFunction(() => window.world?.state?.())
  tell(play, 'is built')
  await p.waitForFunction(() => { window.world.run(1, ''); return window.world.cost().triangles > 0 }, null, { polling: 250 })
  // However long that took: the sun and whoever lives there are as far as on any other page.
  await p.evaluate(() => { window.__hold = true; window.world.run(Math.max(1, 1200 - window.world.state().tick), '') })
  tell(play, 'has its first picture')
  return p
}

/** What a page holds, after the browser has thrown away what nobody holds any more. */
const held = async (p) => {
  const c = await p.context().newCDPSession(p)
  await c.send('HeapProfiler.enable')
  for (let i = 0; i < 3; i++) await c.send('HeapProfiler.collectGarbage')
  const u = await c.send('Runtime.getHeapUsage')
  return { buffers: u.backingStorageSize, heap: u.usedSize, c }
}
/** What the process of the page takes, in kilobytes of memory that is its own. */
const process_ = async () => {
  const c = await browser.browser()?.newBrowserCDPSession(); if (!c) return 0
  const { processInfo } = await c.send('SystemInfo.getProcessInfo')
  const all = processInfo.filter((q) => q.type === 'renderer').map(({ id }) => { try { return Number(/Private_Dirty:\s+(\d+)/.exec(readFileSync(`/proc/${id}/smaps_rollup`, 'utf8'))?.[1] ?? 0) * 1024 } catch { return 0 } })
  return Math.max(0, ...all)
}
/** Who holds the large buffers: the shortest way from the page to each, added up by that way without its numbers. */
const owners = async (c, over) => {
  const parts = []
  c.on('HeapProfiler.addHeapSnapshotChunk', ({ chunk }) => parts.push(chunk))
  await c.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false })
  const { snapshot: { meta }, nodes, edges, strings } = JSON.parse(parts.join(''))
  const N = meta.node_fields.length, E = meta.edge_fields.length, nf = (f) => meta.node_fields.indexOf(f), ef = (f) => meta.edge_fields.indexOf(f), kinds = meta.edge_types[0], n = nodes.length / N
  const first = new Uint32Array(n + 1)
  for (let i = 0; i < n; i++) first[i + 1] = first[i] + nodes[i * N + nf('edge_count')]
  const from = new Int32Array(n).fill(-1), by = new Int32Array(n).fill(-1), queue = new Uint32Array(n)
  let [head, tail] = [0, 1]
  from[0] = 0
  while (head < tail) {
    const i = queue[head++]
    for (let e = first[i]; e < first[i + 1]; e++) {
      const kind = kinds[edges[e * E + ef('type')]], to = edges[e * E + ef('to_node')] / N
      if (kind === 'weak' || from[to] >= 0) continue
      // What the debugger itself holds is nobody's.
      from[to] = i
      by[to] = e
      queue[tail++] = to
    }
  }
  const nameOf = (e) => { const kind = kinds[edges[e * E + ef('type')]], x = edges[e * E + ef('name_or_index')]; return kind === 'element' || kind === 'hidden' ? '[]' : strings[x] }
  const sums = new Map()
  for (let i = 0; i < n; i++) {
    const size = nodes[i * N + nf('self_size')]
    if (size < 65536 || !/ArrayBufferData|backing_store/.test(strings[nodes[i * N + nf('name')]])) continue
    const way = []
    for (let k = i; k && way.length < 60; k = from[k]) way.push(nameOf(by[k]))
    const short = way.reverse().filter((w) => !/^(backing_store|buffer|context|previous|map|elements|properties|table|extension|\d+ \/ part of.*|__proto__|scope_info)$/.test(w)).slice(-9).join('.').replace(/\d{3,}/g, '#')
    const was = sums.get(short) ?? [0, 0]
    sums.set(short, [was[0] + size, was[1] + 1])
  }
  for (const [way, [size, many]] of [...sums].sort((a, b) => b[1][0] - a[1][0])) if (size > over * 1048576) console.log(`  ${String(MB(size)).padStart(5)} MB in ${String(many).padStart(5)}  ${way}`)
}
/** Until nothing is made in the spare moments any more, nor by the worker that makes the sounds: what it holds has been the same for five seconds. */
const quiet = async (p) => {
  let was = -1
  // (Longer than a sound stays awake after somebody has asked for it: noise/shelf.ts.)
  for (let same = 0, i = 0; same < 10 && i < 80; i++) {
    await p.evaluate(async () => { window.world?.run(2, ''); await window.__frame(); await new Promise((go) => setTimeout(go, 1000)) })
    const { buffers, c } = await held(p)
    await c.detach()
    same = Math.abs(buffers - was) < 3e5 ? same + 1 : 0
    was = buffers
    tell('holds', MB(buffers))
  }
}
/** He has been everywhere, and there is sound: what is only made when somebody comes near is made. */
const round = async (p, play) => {
  await p.keyboard.press('e')
  const spots = play === 'alp' ? PLACES : await p.evaluate(() => Object.keys(window.world.world.spots).filter((s) => /^[^.]+\.(gate|view)$/.test(s)))
  for (const at of spots) await p.evaluate(async (at) => {
    window.world.goto(at)
    for (let i = 0; i < 6; i++) { window.world.run(20, 'w'); await window.__frame(); await new Promise((go) => setTimeout(go, 60)) }
  }, at)
  tell('has been at', spots.length, 'spots')
}
const say = async (name, p) => {
  const { buffers, heap, c } = await held(p)
  console.log(`${name}: ${MB(buffers)} MB of array buffers, ${MB(heap)} MB of heap, the process ${MB(await process_())} MB`)
  if (has('owners')) await owners(c, Number(opt('over', 4)))
  await c.detach()
}

try {
  if (what === 'memory') for (const name of names.length ? names : ['alp', 'island', 'show']) {
    if (name !== 'show') {
      const play = name === 'island' ? 'bigCheese' : name, p = await world(play, '&quality=0')
      await round(p, play)
      await quiet(p)
      await say(name, p)
      await p.close()
      continue
    }
    const p = await open('only=launch&scene=show&at=0&solo')
    const c = await p.context().newCDPSession(p)
    let most = 0
    const look = async () => { most = Math.max(most, (await c.send('Runtime.getHeapUsage')).backingStorageSize) }
    const marked = (m) => p.evaluate((m) => performance.getEntriesByName(m).length > 0, m)
    while (!(await marked('launch.alp'))) { await look(); await p.waitForTimeout(250) }
    await quiet(p)
    await say('show, all three worlds ready', p)
    for (const t of [1, 12, 30, 60]) { await p.evaluate((t) => window.launchAt(t), t); await p.waitForTimeout(1500); await look() }
    await say('show, played', p)
    console.log(`show: ${MB(most)} MB of array buffers at the most, before anything was thrown away`)
    await p.close()
  }
  if (what === 'page') for (const name of names.length ? names : ['alp', 'island']) {
    const all = []
    for (let i = 0; i < Number(opt('n', 3)); i++) {
      const p = await open(`only=world&play=${name === 'island' ? 'bigCheese' : name}&still=1&bare=1`)
      await p.waitForFunction(() => window.world?.state?.(), null, { polling: 20 })
      all.push(await p.evaluate(() => ({ there: Math.round(performance.now()), ...window.world.cost().built })))
      await p.close()
    }
    const { there, all: ms, longest, slices } = all.sort((a, b) => a.there - b.there)[0]
    console.log(`${name}: ${there} ms from the address to the world, best of ${all.length}; at work ${Math.round(ms)} ms in ${slices} steps, the longest ${Math.round(longest)} ms`)
  }
  if (what === 'levels') {
    const shots = opt('shots'), levels = opt('level', '0,1,2,3').split(',').map(Number), play = names[0] ?? 'alp', table = new Map(), LONG = Number(opt('ride', 40))
    if (shots) mkdirSync(shots, { recursive: true })
    // A picture is made of all sixteen that lie a little beside each other (draw/steady.ts), or it would depend on how many came before it.
    const p = await world(play, `&quality=${Math.max(...levels)}${shots ? '&collect=16' : ''}`, opt('size', shots ? '960x540' : '1920x1080').split('x').map(Number))
    for (const level of levels) {
      // On the same page: the programs are the same for all four.
      await p.evaluate((level) => history.replaceState(null, '', location.href.replace(/quality=\d/, `quality=${level}`)), level)
      for (const at of PLACES) {
        if (shots) {
          // Every shadow is drawn in this picture, so that it is the same each time.
          await p.evaluate(async ([at, best]) => { if (best) window.__play = 1; else delete window.__play; window.world.goto(at); window.world.run(60, ''); for (let i = 0; i < (best ? 3 : Number(new URLSearchParams(location.search).get('settle') ?? 9)); i++) { await window.__frame(); window.world.run(1, '') } await window.__frame() }, [at, level === 0])
          await p.screenshot({ path: `${shots}/${at.replace('.view', '')}-${level}.jpg`, type: 'jpeg', quality: 92 })
          continue
        }
        // He rolls on for so many pictures, twenty a second, as one who plays on such a machine does: what is kept is kept, and what has to be drawn anew is. The first ones, after he has been set down there, say nothing: what far things need is made in them.
        table.set(`${at} ${level}`, await p.evaluate(async ([at, long]) => {
          window.world.goto(at)
          for (let i = 0; i < 40; i++) { window.world.run(1, ''); await window.__frame() }
          const all = []
          for (let i = 0; i < long; i++) { window.world.run(3, i % 30 < 22 ? 'w' : 'wd'); await window.__frame(); const { triangles, calls, parts, called } = window.world.cost(); all.push({ triangles, calls, parts, called }) }
          all.sort((a, b) => a.triangles - b.triangles)
          return { usual: all[all.length >> 1], most: all.at(-1), calls: Math.max(...all.map((c) => c.calls)), called: all.reduce((a, c) => (c.calls > a.calls ? c : a)).called }
        }, [at, LONG]))
      }
      tell('level', level)
    }
    await p.close()
    if (!shots) {
      const k = (n) => Math.round(n / 1000), col = (t) => String(t).padStart(22)
      console.log(`thousand triangles in a picture of a ride of ${LONG}: usually, at most; calls at most\n${' '.repeat(14)}${levels.map((l) => col(`level ${l}`)).join('')}`)
      for (const at of PLACES) console.log(at.padEnd(14) + levels.map((l) => { const c = table.get(`${at} ${l}`); return col(`${k(c.usual.triangles)}, ${k(c.most.triangles)}; ${c.calls}`) }).join(''))
      console.log('the most'.padEnd(14) + levels.map((l) => { const all = PLACES.map((at) => table.get(`${at} ${l}`)); return col(`${k(Math.max(...all.map((c) => c.usual.triangles)))}, ${k(Math.max(...all.map((c) => c.most.triangles)))}; ${Math.max(...all.map((c) => c.calls))}`) }).join(''))
      if (has('parts')) for (const at of PLACES) for (const l of levels) console.log(`${at} ${l} calls: ${Object.entries(table.get(`${at} ${l}`).called).sort((a, b) => b[1] - a[1]).filter(([, n]) => n > 5).map(([name, n]) => `${name} ${n}`).join(', ')}`)
      if (has('parts')) for (const at of PLACES) for (const l of levels) for (const which of ['usual', 'most']) console.log(`${at} ${l} ${which}: ${Object.entries(table.get(`${at} ${l}`)[which].parts).sort((a, b) => b[1] - a[1]).filter(([, n]) => n > 4000).map(([name, n]) => `${name} ${k(n)}`).join(', ')}`)
    }
  }
} finally {
  await browser.close()
  server.close()
}

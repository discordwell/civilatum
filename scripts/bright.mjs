// tsx scripts/bright.mjs <dist> <out folder> [--pics=1,5,24] [--only=places,near,strips,old] [--strips=jump] [--size=1600x900] [--query=&style=toy] [--own=moments.json]
// tsx scripts/bright.mjs --count <folder of forty pictures> <where.json>
// Is he the brightest thing there? The forty pictures nobody has chosen (eight ways in, the autopilot, the game's own camera, at 4, 8, 12, 16 and 20 seconds), the six portraits and the four strips, and for each of
// the forty: how bright his face is, the side of his wheel that one sees, and what stands behind his head, of 255, the middle one of many points each: so neither his strap and his whiskers count nor the holes in the cheese. `ok`: his face at least 1.3 times as bright as both. The skin of his face and the side of the cheese are
// thrown into the picture with the very frames he was drawn with, and what is he and what is not says the picture's own fourth number (film.ts). Where all that lies is kept in where.json: the moments are always the
// same, so the pictures of any other version can be counted with it too, without drawing them anew.
import { execFileSync } from 'node:child_process'
import { createReadStream, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { basename, extname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { cloth, Sculpt } from '../src/streamer/world/draw/sculpt'
import { portrait } from '../src/streamer/world/draw/portrait'
import { T } from '../src/streamer/roll/tuning'

// Points of the skin of his face, under the brim and in front, as it was sculpted, and not where his eyes and his nose are, for they are of black glass; and of the cheese: its two sides without the holes and the gap, and its tread.
const m = new Sculpt(2)
for (const _ of portrait(m));
const face = []
for (let i = 0; i < m.used; i += 12) {
  const [x, y, z] = m.p.slice(i, i + 3)
  if (m.p[i + 7] === cloth.Face && x > 0.16 && y < 0.17 && y > -0.52 && Math.hypot(y, Math.abs(z) - 0.367) > 0.23 && (x < 0.66 || Math.hypot(y + 0.114, z) > 0.17)) face.push([...m.p.slice(i, i + 6)])
}
const wheel = []
for (const z of [-1, 1]) for (let r = 0.2; r < 0.84; r += 0.09) for (let a = T.wedge + 0.1; a < 6.28 - T.wedge; a += 0.16 / r) wheel.push([Math.sin(a) * r, -Math.cos(a) * r, z * 0.485, 0, 0, z])
for (let z = -0.3; z <= 0.3; z += 0.1) for (let a = T.wedge + 0.1; a < 6.28 - T.wedge; a += 0.12) wheel.push([Math.sin(a), -Math.cos(a), z, Math.sin(a), -Math.cos(a), 0])

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' }
/** A built game under an address of its own. */
export async function serves(dist) {
  const server = createServer((q, r) => {
    let p = join(dist, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/streamer/, ''))
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html')
    if (!existsSync(p)) return r.writeHead(404).end()
    r.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream' })
    createReadStream(p).pipe(r)
  }).listen(0, '127.0.0.1')
  await new Promise((go) => server.once('listening', go))
  return { base: `http://127.0.0.1:${server.address().port}/streamer/`, close: () => server.close() }
}
/** Without a graphics card it needs minutes for its shaders at first, and then remembers them for as long as it lives. */
export const browses = () => createRequire(join(process.cwd(), 'package.json'))('playwright-core').chromium.launch({
  ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}), headless: true, args: ['--mute-audio', ...(process.env.GPU_ARGS?.split(' ') ?? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])],
})

/** Runs in the page before anything else: pictures only when asked for, and what the painter was told about him in the last one. */
const hook = ({ face, wheel }) => {
  const real = window.requestAnimationFrame.bind(window), q = new Map()
  let n = 1e6
  window.__hold = false
  window.requestAnimationFrame = (f) => { const id = ++n; q.set(id, f); if (!window.__hold) real((t) => { const g = q.get(id); if (g) { q.delete(id); g(t) } }); return id }
  window.cancelAnimationFrame = (id) => q.delete(id)
  const gl2 = WebGL2RenderingContext.prototype, matrix = gl2.uniformMatrix4fv, arrays = gl2.drawArrays, use = gl2.useProgram, where = gl2.getUniformLocation
  let vp = null, him = null, cheese = null, layer = null, program = null, gl = null, film = new WeakMap()
  gl2.useProgram = function (p) { program = p; return use.call(this, p) }
  gl2.uniformMatrix4fv = function (l, t, d, from, many) {
    if (from === undefined && d.length === 16) vp = d
    else if (many === 640) him = { vp: Float32Array.from(vp), f: d.slice(0, 640) }
    else if (many === 16) cheese = { vp: Float32Array.from(vp), f: d.slice(0, 16) }
    return matrix.apply(this, arguments)
  }
  gl2.drawArrays = function (...a) {
    if (program && !film.has(program)) film.set(program, !!where.call(this, program, 'rush'))
    if (program && film.get(program)) {
      gl = this
      const was = this.getParameter(this.ACTIVE_TEXTURE)
      this.activeTexture(this.TEXTURE1)
      layer = this.getParameter(this.TEXTURE_BINDING_2D)
      this.activeTexture(was)
    }
    return arrays.apply(this, a)
  }
  let w = 0, h = 0
  window.__frame = () => new Promise((done) => real((t) => {
    const all = [...q.values()]
    q.clear()
    layer = him = cheese = null
    for (const f of all) f(t)
    if (gl) [w, h] = [gl.canvas.width, gl.canvas.height]
    real(() => done())
  }))
  /** Where in the picture the skin of his face is, the side of his wheel, its tread, and what stands behind his head. */
  window.__where = () => {
    if (!layer || !him) return null
    const buf = gl.createFramebuffer(), mask = new Uint8Array(w * h * 4)
    gl.bindFramebuffer(gl.FRAMEBUFFER, buf)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, layer, 0)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, mask)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.deleteFramebuffer(buf)
    const his = (i) => mask[i * 4 + 3] < 100, near = (v) => Math.round(v * 1e4) / 1e4, spot = (x, y) => [near((x + 0.5) / w), near(1 - (y + 0.5) / h)]
    const row = (m, r, p) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]
    const put = ({ vp }, p) => { const d = row(vp, 3, p); return d < 0.3 ? null : [(0.5 + row(vp, 0, p) / d / 2) * w, (0.5 + row(vp, 1, p) / d / 2) * h, d] }
    const out_ = (f, b, q) => [0, 1, 2].map((k) => f[b * 16 + k] * q[0] + f[b * 16 + 4 + k] * q[1] + f[b * 16 + 8 + k] * q[2] + f[b * 16 + 12 + k])
    // Where the eye is: the point all four rows but the last one agree about. A step along the way it looks is enough to know what faces it.
    const faces = (it, p, n) => { const a = put(it, p), b = put(it, [p[0] + n[0] * 0.01, p[1] + n[1] * 0.01, p[2] + n[2] * 0.01]); return a && b ? (a[2] - b[2]) / 0.01 : -1 }
    // Each spot of the picture once, however many corners the sculptor has put there: round his mouth they are a hundred times as close as on his cheeks.
    const head = put(him, out_(him.f, 0, [0, 0, 0])), top = put(him, out_(him.f, 0, [0, 1, 0])), cell = head && top ? Math.max(1, Math.hypot(top[0] - head[0], top[1] - head[1]) / 22) : 1
    const read = (it, b, points, seen = new Set()) => points.flatMap((q) => {
      const p = out_(it.f, b, q), n = [0, 1, 2].map((k) => it.f[b * 16 + k] * q[3] + it.f[b * 16 + 4 + k] * q[4] + it.f[b * 16 + 8 + k] * q[5]), l = Math.hypot(...n) || 1
      if (faces(it, p, n.map((v) => v / l)) < 0.22) return []
      const s = put(it, p), [x, y] = s ? s.map(Math.floor) : []
      if (!s || x <= 0 || y <= 0 || x >= w - 1 || y >= h - 1 || !his(y * w + x)) return []
      const at = `${Math.floor(x / cell)} ${Math.floor(y / cell)}`
      return seen.has(at) ? [] : (seen.add(at), [spot(x, y)])
    })
    // Round his head from his collar up, wherever he is not.
    const at = put(him, out_(him.f, 0, [0, 0.12, 0])), up = put(him, out_(him.f, 0, [0, 1.12, 0])), r = at && up ? Math.max(6, Math.hypot(up[0] - at[0], up[1] - at[1])) : 0, behind = []
    const step = Math.max(1, r / 14)
    if (at) for (let y = at[1] - r * 0.7; y < at[1] + r * 1.7; y += step) for (let x = at[0] - r * 1.7; x < at[0] + r * 1.7; x += step) {
      const [i, j] = [Math.floor(x), Math.floor(y)]
      if (i < 0 || j < 0 || i >= w || j >= h || Math.hypot(x - at[0], y - at[1]) > r * 1.7 || mask[(j * w + i) * 4 + 3] < 200) continue
      behind.push(spot(i, j))
    }
    return { face: read(him, 0, face), side: cheese ? read(cheese, 0, wheel.filter((q) => q[5])) : [], tread: cheese ? read(cheese, 0, wheel.filter((q) => !q[5])) : [], behind }
  }
}
/** Brightness of a picture, a number a dot. */
function gray(file) {
  const [w, h] = execFileSync('identify', ['-format', '%w %h', file]).toString().split(' ').map(Number)
  const d = execFileSync('convert', [file, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 28 }), g = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) g[i] = 0.2126 * d[i * 3] + 0.7152 * d[i * 3 + 1] + 0.0722 * d[i * 3 + 2]
  return { w, h, g }
}
/** Counts every picture of a folder whose name `where` knows. */
export function count(folder, where, say) {
  const all = [], v = (x) => String(Math.round(x)).padStart(4)
  for (const f of readdirSync(folder).filter((f) => f.endsWith('.jpg')).sort()) {
    const id = basename(f, '.jpg'), it = where[id]
    if (!it) continue
    const { w, h, g } = gray(join(folder, f)), mid = (points) => points.map(([x, y]) => g[Math.min(h - 1, Math.floor(y * h)) * w + Math.min(w - 1, Math.floor(x * w))]).sort((a, b) => a - b)[points.length >> 1] ?? 0
    const bins = new Uint32Array(256)
    for (const l of g) bins[Math.round(l)]++
    let dark = 0
    for (let c = 0; dark < 255 && (c += bins[dark]) < g.length * 0.02; dark++);
    const one = { id, face: mid(it.face), wheel: mid(it.side.length > 12 ? it.side : it.tread), behind: mid(it.behind), dark, seen: it.face.length }
    one.ok = one.face >= 1.3 * one.wheel && one.face >= 1.3 * one.behind
    all.push(one)
    say([id.padEnd(15), 'face', v(one.face), ' wheel', v(one.wheel), ' behind', v(one.behind), '  times', (one.face / one.wheel).toFixed(2), (one.face / one.behind).toFixed(2), '  darkest', v(dark), ' points', v(one.seen), it.air ? ' air' : '', one.ok ? ' ok' : ''].join(' '))
  }
  say(`${all.filter((o) => o.ok).length} of ${all.length}; 1.3 times the wheel ${all.filter((o) => o.face >= 1.3 * o.wheel).length}, 1.3 times what is behind him ${all.filter((o) => o.face >= 1.3 * o.behind).length}`)
  return all
}

/** One round of pictures of the game at `base`. */
export async function round(browser, base, out, args, told) {
const opt = (name, or) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const where = {}, began = Date.now(), say = (...a) => told(`${((Date.now() - began) / 1000).toFixed(0)}s ${a.join(' ')}`)
const only = opt('only', opt('pics') ? 'places' : opt('strips') ? 'strips' : opt('own') ? '' : 'places,near,strips').split(','), pics = opt('pics')?.split(',').map(Number)
const strips = opt('strips')?.split(','), [W, H] = opt('size', '1600x900').split('x').map(Number), query = opt('query', ''), contexts = []
const open = async (more = '', play = 'bigCheese') => {
  const context = await browser.newContext({ viewport: { width: W, height: H } })
  contexts.push(context)
  await context.addInitScript(hook, { face, wheel })
  const p = await context.newPage()
  p.setDefaultTimeout(400000)
  p.on('pageerror', (e) => say('PAGE ERROR', e.message.slice(0, 300)))
  p.on('console', (e) => e.type() === 'error' && say('console', e.text().slice(0, 300)))
  await p.goto(`${base}?only=world${more}&play=${play}&still=1&mute=1&bare=1&quality=0${query}&voice=fake&speech=fake&camera=fake`)
  await p.waitForFunction(() => window.world?.state?.(), null)
  await p.waitForFunction(() => { world.run(1, ''); return world.cost().triangles > 0 }, null, { polling: 1000 })
  await p.evaluate(() => {
    window.__hold = true
    // An eye beside him: ahead of him, to his right, up; and what it looks at, the same way.
    window.close_ = ([a, s, u], [x, z, y], wide) => {
      const st = world.state(), r = st.ride, f = [Math.cos(r.yaw), -Math.sin(r.yaw)], g = [Math.sin(r.yaw), Math.cos(r.yaw)], o = st.fall?.him?.at ?? r.at
      const to = (i, j, k) => [o[0] + f[0] * i + g[0] * j, o[1] + k, o[2] + f[1] * i + g[1] * j]
      world.look({ at: to(a, s, u), aim: to(x, z, y), up: [0, 1, 0], wide, on: to(0, 0, 1.6) })
    }
  })
  // The picture that was already under way: else it would take the place of the first one asked for.
  await p.evaluate(() => window.__frame())
  return p
}
const shot = async (p, name, measured = false) => {
  await p.evaluate(() => window.__frame())
  const b = measured ? await p.evaluate(() => window.__where()) : null
  const f = join(out, `${name}.jpg`)
  mkdirSync(join(f, '..'), { recursive: true })
  await p.screenshot({ path: f, type: 'jpeg', quality: 92 })
  return b
}
const PLACES = ['heap', 'plate', 'trail', 'exit', 'coast', 'flips', 'rally', 'runner']
const places = async (p, i) => {
  const wanted = [1, 2, 3, 4, 5].map((k) => i * 5 + k).filter((n) => !pics || pics.includes(n)), last = Math.max(...wanted)
  await p.evaluate((g) => world.goto(g), `${PLACES[i]}.gate`)
  for (let k = 1; i * 5 + k <= last; k++) {
    const n = i * 5 + k, id = `${String(n).padStart(2, '0')}-${PLACES[i]}-${k * 4}s`
    const at = await p.evaluate(() => { world.run(240, 'bot'); const s = world.state(); return [s.ride.air, !!s.fall] })
    if (!wanted.includes(n)) continue
    const b = await shot(p, `forty/${id}`, true)
    if (b) where[id] = { air: at[0], ...b }
    say(id, at[0] ? `air ${at[0]}` : '', at[1] ? 'FALL' : '')
  }
}
const near = async (p, tower) => {
  if (!tower) {
    await p.evaluate(() => { world.goto('start'); world.run(176, 'w'); close_([3.5, 2.1, 2.5], [0, 0, 1.95], 0.72) }); await shot(p, 'near/1-awake')
    await p.evaluate(() => { world.goto('ring.bell'); world.run(120, 'w'); world.run(338, 'wd'); close_([3.3, 1.6, 2.4], [0, 0, 2.0], 0.8) }); await shot(p, 'near/2-frightened')
    await p.evaluate(() => { world.run(16, 'wd'); close_([3.2, 1.8, 1.2], [0, 0, 0.1], 0.85) }); await shot(p, 'near/3-falling')
    await p.evaluate(() => { world.goto('flips.gate'); world.run(480, 'bot'); close_([3.4, 1.9, 2.5], [0, 0, 1.95], 0.75) }); await shot(p, 'near/4-happy')
    return say('four portraits')
  }
  await p.evaluate(() => { world.goto('ring.bell'); world.run(240, 'w'); close_([5.6, 2.6, 2.4], [0, 0, 3.3], 0.85) }); await shot(p, 'near/5-tower-front')
  await p.evaluate(() => { world.run(60, 'wa'); close_([-5.6, 2.8, 2.9], [0, 0, 3.0], 0.9) }); await shot(p, 'near/6-tower-behind')
  say('two towers')
}
const STRIPS = [['save', 'start', [[180, 'w']], 'w'], ['jump', 'flips.gate', [[240, 'bot']], 'bot'], ['fall', 'ring.bell', [[120, 'w'], [300, 'wd']], 'wd'], ['passenger', 'trail.duckling', [], 'bot']]
const strip = async (p, [name, spot, before, keys]) => {
  await p.setViewportSize({ width: 800, height: 450 })
  await p.evaluate(([s, b]) => { world.goto(s); for (const [n, k] of b) world.run(n, k) }, [spot, before])
  for (let i = 0; i < 20; i++) {
    await p.evaluate(([k, i]) => { if (i) world.run(6, k) }, [keys, i])
    await shot(p, `strips/${name}-${String(i).padStart(2, '0')}`)
  }
  say('strip', name)
  await p.setViewportSize({ width: W, height: H })
}
try {
  const jobs = []
  if (only.includes('places')) for (let i = 0; i < 8; i++) if (!pics || pics.some((n) => Math.ceil(n / 5) === i + 1)) jobs.push((p) => places(p, i))
  if (only.includes('near')) jobs.push((p) => near(p, false))
  if (only.includes('strips')) for (const s of STRIPS) if (!strips || strips.includes(s[0])) jobs.push((p) => strip(p, s))
  if (only.includes('near')) {
    const p = await open('&hats=duck,cowboy,teapot,pancakes,viking,crown,propeller')
    await near(p, true)
    await p.context().close()
  }
  // The seven deleted games, each in its own look, twelve seconds in and thirty.
  if (only.includes('old')) for (const play of ['trailWest', 'carGame', 'coneRally', 'flipLot', 'lastExit', 'mouseGame', 'bigCheeseBeta']) {
    const p = await open('', play)
    for (const [i, ticks] of [720, 1080].entries()) {
      await p.evaluate((n) => { world.run(n, 'bot') }, ticks)
      await shot(p, `old/${play}-${i + 1}`)
    }
    await p.context().close()
    say(play)
  }
  // Moments of one's own: a file with [name, more for the address, what to do on the page (close_ is an eye beside him), size] for each.
  if (opt('own')) for (const [name, more, does, size] of JSON.parse(readFileSync(resolve(opt('own')), 'utf8'))) {
    const p = await open(more, /&play=(\w+)/.exec(more)?.[1])
    if (size) await p.setViewportSize({ width: size[0], height: size[1] })
    await p.evaluate(does)
    await shot(p, `own/${name}`)
    await p.context().close()
    say(name)
  }
  if (jobs.length) {
    const p = await open()
    say('ready')
    for (const j of jobs) await j(p)
  }
} finally {
  for (const c of contexts) await c.close().catch(() => {})
}
if (Object.keys(where).length) {
  writeFileSync(join(out, 'where.json'), JSON.stringify(where))
  writeFileSync(join(out, 'bright.json'), JSON.stringify(count(join(out, 'forty'), where, told), null, 1))
}
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2), [a, b] = args.filter((x) => !x.startsWith('--')).map((p) => resolve(p))
  if (!a || !b) console.log(readFileSync(process.argv[1], 'utf8').split('\n').slice(0, 2).join('\n'))
  else if (args.includes('--count')) count(a, JSON.parse(readFileSync(b, 'utf8')), console.log)
  else {
    const [browser, at] = [await browses(), await serves(a)]
    for (const e of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(e, () => browser.close().catch(() => {}).finally(() => process.exit(1)))
    try { await round(browser, at.base, b, args, console.log) } finally {
      await browser.close()
      at.close()
    }
  }
}

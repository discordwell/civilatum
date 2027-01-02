// What a picture of the alp costs, without a card: the whole painter in Node draws for one that does nothing, and says how many triangles go to it, and for what.
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/draw/cost.check.ts [spot,spot+ticks,...]   standing there, or after so many ticks of the ride by itself from there
//   node node_modules/tsx/dist/cli.mjs src/streamer/world/draw/cost.check.ts ride [every] [stops]     along the ride, every so many ticks
// At 3456 points across, quality 0. Nothing is hidden behind anything here (hidden.ts needs a card), and our own time is not that of a page: names are kept, and this card answers at once.
import { Sink } from '../../deadwatch/ending/mesh'
import type { Input, State } from '../types'

const own: Record<string, unknown> = {
  isContextLost: () => false, drawArrays() {}, drawElements() {}, drawArraysInstanced() {}, drawElementsInstanced() {},
  // As far as this card sees there is nothing in the way.
  getBufferSubData: (_kind: number, _from: number, to: Float32Array) => void to.fill(1e9),
  getExtension: (name: string) => (name === 'WEBGL_multi_draw' ? many : name === 'WEBGL_debug_renderer_info' ? { UNMASKED_RENDERER_WEBGL: 37446 } : { COMPLETION_STATUS_KHR: 1 }),
  getParameter: (what: number) => (what === 37446 ? 'Apple, or so it says' : 16384), getProgramParameter: () => true, getShaderParameter: () => true, getProgramInfoLog: () => '', getShaderInfoLog: () => '', getError: () => 0,
  getActiveUniform: () => ({ name: 'x', size: 1, type: 1 }), getSyncParameter: () => 1, clientWaitSync: () => 1,
}
const many = Object.create({ multiDrawArraysWEBGL() {}, multiDrawElementsWEBGL() {}, multiDrawElementsInstancedWEBGL() {} }) as object
/** Whatever it is asked for is there: a number for a name in capitals, something new for whoever makes something, and else nothing. What has been asked once is a plain property from then on. */
function card(): object {
  const it: Record<string, unknown> = {}
  return Object.setPrototypeOf(it, new Proxy({}, {
    has: () => true,
    get: (_, k) => (typeof k !== 'string' ? undefined : (it[k] = k in own ? own[k] : /^[A-Z0-9_]+$/.test(k) ? 1 : /^(create|get)/.test(k) ? () => ({}) : () => {})),
  })) as object
}
/** And a sheet of paper, for what is written on things. */
const paper = (): object => new Proxy({}, { set: () => true, get: (_, k) => (k === 'canvas' ? { width: 1, height: 1 } : /ImageData$/.test(String(k)) ? (_x: number, _y: number, w = 1, h = 1) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) : () => ({ addColorStop() {}, width: 10, actualBoundingBoxAscent: 5, actualBoundingBoxDescent: 2 })) })
/** What waits for an idle moment of the browser. */
const idle: ((d: { didTimeout: boolean; timeRemaining(): number }) => void)[] = []
Object.assign(globalThis, {
  window: globalThis, location: { search: '?quality=0', href: 'http://x/' }, addEventListener() {}, removeEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }), localStorage: { getItem: () => null, setItem() {} },
  document: { visibilityState: 'visible', addEventListener() {}, createElement: () => ({ getContext: paper, style: {}, width: 1, height: 1 }) },
  OffscreenCanvas: class { width = 1; height = 1; getContext = paper }, Path2D: class { constructor() { return new Proxy(this, { get: () => () => {} }) } },
  requestIdleCallback: (f: (typeof idle)[number]) => idle.push(f),
})

const [{ painter }, { buildNow }, { create, eyeOf, step }, { game }, { live }, { lens }] = await Promise.all([import('./paint'), import('../land/build'), import('../ride'), import('../games/alp'), import('../land/stage'), import('../land/lens')])
const [W, H] = [3456, 1944], canvas = { width: W, height: H, clientWidth: W, clientHeight: H, getContext: card, addEventListener() {}, removeEventListener() {} } as unknown as HTMLCanvasElement
const w = buildNow(game.map), p = painter(canvas), sink = new Sink(), NOTHING: Input = { drive: 0, lean: 0, jump: false, squeak: false }
type Played = State & { game: Parameters<typeof game.step>[0] }
const begin = (spot: string): Played => { const s = create(w, { seed: 1, ride: 'wheel', at: w.spots[spot]! }); s.game = game.begin(s, w, 0, undefined); return s as Played }
const eye = (s: Played) => eyeOf(w, s, W / H, false, (from) => game.eye!(s.game, s, w, from, W / H))
function rides(s: Played, ticks: number, bot: boolean): void {
  for (let i = 0; i < ticks; i++) {
    const keys = game.input!(s.game, s, w, bot ? game.bot(s.game, s, w) : NOTHING)
    step(w, s, keys)
    game.step(s.game, s, w, keys)
    if (i % 2) eye(s)
  }
}
function draws(s: Played): typeof p.cost {
  const from = eye(s), hero = live(sink, w, s, lens(from, W, H), (m, _, shot) => game.draw!(s.game, m, s, w, shot), (m, _, shot) => game.hero!(s.game, m, s, w, shot), 'alp')
  p.draw(w, s, from, sink, hero, { ...game.look!(s.game, s, w), style: 'alp' })
  for (const f of idle.splice(0)) f({ didTimeout: false, timeRemaining: () => 500 })
  return p.cost
}
const thousands = (n: number): string => String(Math.round(n / 1000))
function says(name: string, s: Played, bot: boolean): number {
  // A few more, a tick apart: what is kept for some metres and what is made in between is there then.
  for (let i = 0; i < 8; i++) { rides(s, 1, bot); draws(s) }
  const { triangles, calls, parts } = p.cost
  console.log(name.padEnd(16), thousands(triangles).padStart(5), 'thousand in', String(calls).padStart(4), 'calls:', Object.entries(parts).sort((a, b) => b[1] - a[1]).filter(([, n]) => n > 1500).map(([what, n]) => `${what} ${thousands(n)}`).join(' | '))
  return triangles
}
const [what = 'rocks.view,brook.view,yard.view,meadow.view', every = '300', stops = '30'] = process.argv.slice(2), first = begin('start')
rides(first, 200, true)
// On a card that has drawn nothing yet one program joins after the other.
for (let i = 0; i < 90; i++) draws(first)
if (what === 'ride') {
  const all: number[] = []
  for (let i = 0; i < Number(stops); i++) { rides(first, Number(every) - 8, true); all.push(says(`tick ${first.tick}`, first, true)) }
  console.log('on average', thousands(all.reduce((a, b) => a + b, 0) / all.length), 'the dearest', thousands(Math.max(...all)))
} else for (const it of what.split(',')) {
  const [spot, ticks] = it.split('+'), s = begin(spot!)
  rides(s, Number(ticks ?? 90), !!ticks)
  says(it, s, !!ticks)
}
process.exit(0)

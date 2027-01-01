import { drawsGl } from '../builds/drawsGl'
import type { Loaded } from '../builds/worldGame'
import { load, loadedAny } from '../builds/worldLoad'

// Three of the show's pictures are of whole worlds: the button on top of his island, that island with everything on it loose, and the finished game. All of it is got ready from the moment everything is tested,
// while the last stamps fall and he looks at Publish, the last two with canvases of their own, so that nothing has to be waited for afterwards. Where it is not there, or cannot be drawn, the drawn pictures run
// (steam/Drawn.tsx).

type Live = typeof import('./steam/Live')
export interface Ready { g: Loaded; Live: Live['Live']; button: ReturnType<Live['bare']> | null; slop: ReturnType<Live['cluttered']>; alp: ReturnType<Live['finished']> | null }
let ready: Ready | null = null
let getting: Promise<void> | null = null

const rest = (): Promise<void> => new Promise((go) => setTimeout(go))
/** Bit by bit, `ms` at a time: the game in the window goes on meanwhile. */
async function bits<T>(work: Generator<unknown, T, void>, ms: number): Promise<T> {
  for (let since = performance.now(); ;) {
    const x = work.next()
    if (x.done) return x.value
    if (performance.now() - since < ms) continue
    await rest()
    since = performance.now()
  }
}

async function get(level: number): Promise<void> {
  const [{ Live, bare, cluttered, finished }, { slopSet }, g] = await Promise.all([import('./steam/Live'), import('./steam/slop/set'), load('bigCheese', level, rest)])
  const mine: Ready = ready = { g, Live, button: alone ? bare(g) : null, slop: cluttered(await bits(slopSet(g), 6)), alp: null }
  // No game is in a window there whose canvas it could have. It is the first of them, for at the press everybody looks at it.
  if (mine.button) await onCard(mine, 'button', mine.button)
  await onCard(mine, 'slop', mine.slop)
  const [{ REVEALS }, { buildWorld }] = await Promise.all([import('./steam/Reveal'), import('../builds/worldEngine')])
  const world = await bits(buildWorld(await REVEALS.map()), 6)
  if (ready !== mine) return
  performance.mark('launch.alp.built')
  mine.alp = finished(world, g.create)
  await onCard(mine, 'alp', mine.alp)
}
/** Whatever a picture leaves over, and a quarter of it at the least, whether those take 16 milliseconds or 200: a machine that is slow had never got it done. What is not done when he presses is done during the show
 * (steam/Live.tsx). */
async function onCard(mine: Ready, name: string, { on }: { on: { done: boolean; work(until: number, share: number): void } }): Promise<void> {
  for (let last = performance.now(); !on.done && ready === mine; ) {
    const left = await idle(), now = performance.now()
    // The show itself gives it a share of each picture (steam/Live.tsx).
    on.work(now + (alone ? MOST : Math.min(MOST, Math.max(shows ? 0 : LEAST, left - 1, shows ? 0 : (now - last) / 4))), alone ? 0 : shows ? Infinity : 1)
    last = now
  }
  if (on.done && ready === mine) performance.mark(`launch.${name}`)
}
/** Milliseconds at a time. */
const LEAST = 3, MOST = 50
/** How many milliseconds nobody else wants now. */
const idle = (): Promise<number> => new Promise((go) => {
  if (alone || typeof requestIdleCallback === 'undefined') setTimeout(() => go(0))
  else requestIdleCallback((d) => go(d.timeRemaining()), { timeout: 60 })
})
/** The show runs (steam/Pictures.tsx). */
let shows = false
export const showing = (on: boolean): void => void (shows = on)
/** Nothing else is on the page (part.tsx). */
let alone = false
export const hurry = (): void => void (alone = true)

/** To be called as soon as he can publish: then the show goes on in the picture in which he does. `level`: the round of it he plays. */
export function prepareShow(level = 0): Promise<void> {
  wanted = true
  return (getting ??= whole(level).finally(() => (getting = null)))
}
let wanted = false, broken = false
/** Nothing of it has to be waited for any more: all of it is there, or never will be. */
export const showReady = (): boolean => !!isReady()?.alp?.on.done || broken || !drawsGl()
/** He may have left the window and come back while it was at it: then it begins once more. */
async function whole(level: number): Promise<void> {
  broken = false
  try {
    while (wanted && drawsGl() && !isReady()?.alp?.on.done) await get(level)
  } catch (e) {
    broken = true
    throw e
  }
}
/** He does something else after all, or it is over: a world on the graphics card is nothing to keep for later. */
export function dropShow(): void {
  wanted = false
  ready?.button?.on.dispose()
  ready?.slop.on.dispose()
  ready?.alp?.on.dispose()
  ready = null
}

/** What is there of it now. The island in the window is another one as soon as he has played another round. */
export const isReady = (): Ready | null => (ready && loadedAny('bigCheese') === ready.g ? ready : null)

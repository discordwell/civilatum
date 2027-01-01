// The show after Publish on the real page, from a run that is really saved, with a real mouse: both its buttons are pressed by a click, a reload in the middle of a wait comes back paused at its second and goes on, and after
// it comes Streamr.tv. On 2026-12-31 a layer over the page had swallowed every click, and only the keys had been tried.
//
//   VITE_GAME=streamer npx vite build --outDir .shots/dist
//   npx tsx src/streamer/launch/show.check.ts .shots/dist
//
// It takes a minute, and longer on a machine that has other things to do: the show runs in its own time. The pictures are drawn, not painted (no WebGL is asked for), so it runs anywhere.
import { createReadStream, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join } from 'node:path'
import { chromium, type Page } from 'playwright-core'
import { dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { CHANNEL_KEY } from '../identity/record'
import type { GameState } from '../sim/types'
import { SAVE_KEY, saveGame } from '../ui/save'
import { launch } from './timing'

const dist = process.argv[2] ?? '.shots/dist'
const problems: string[] = []
const wants = (ok: boolean, what: string): void => {
  console.log(ok ? 'ok     ' : 'WRONG  ', what)
  if (!ok) problems.push(what)
}

/** A run saved so many seconds into its show, as the page itself saves it. */
function saved(sec: number): string {
  const kept = new Map<string, string>()
  Object.assign(globalThis, { location: { search: '' }, localStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } })
  const s = fixtureState('ready')
  dispatch(s, { type: 'build/publish' })
  for (let i = 0; i < sec * 10; i++) step(s)
  saveGame(s)
  return kept.get(SAVE_KEY)!
}

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2' }
const server = createServer((q, r) => {
  let file = join(dist, new URL(q.url!, 'http://x').pathname.replace(/^\/streamer/, ''))
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  if (!existsSync(file)) return void r.writeHead(404).end()
  r.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(r)
}).listen(0, '127.0.0.1')
await new Promise((go) => server.once('listening', go))
const url = `http://127.0.0.1:${(server.address() as { port: number }).port}/streamer/`
const browser = await chromium.launch({ executablePath: process.env.CHROME_BIN, headless: true, args: ['--mute-audio'] })

async function open(sec: number): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage(), save = saved(sec)
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`))
  await page.addInitScript(([key, save, channel]) => {
    if (localStorage.getItem(key!) === null) localStorage.setItem(key!, save!)
    localStorage.setItem(channel!, JSON.stringify({ name: 'Checker', loggedIn: true, played: true, server: { checker: null } }))
    const get = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...a: unknown[]) { return kind.startsWith('webgl') ? null : get.call(this, kind, ...a) } as never
  }, [SAVE_KEY, save, CHANNEL_KEY])
  // The nickname server is somebody else's.
  await page.route((u) => u.hostname !== '127.0.0.1', (route) => route.abort())
  await page.goto(url)
  return page
}
const paused = (page: Page): Promise<boolean> => page.getByText('Paused', { exact: true }).isVisible()
const shows = (page: Page, text: string, ms: number): Promise<boolean> => page.getByText(text, { exact: true }).first().waitFor({ timeout: ms }).then(() => true, () => false)

async function byMouse(): Promise<void> {
  const page = await open(launch.asks - 1)
  await page.locator('.st-page').first().waitFor()
  wants(await paused(page), 'a saved show comes back paused')
  await page.keyboard.press('Escape')
  for (const [name, then] of [['Take it out', '.st-left'], ['Release', '.st-empty']] as const) {
    // It waits until the button stands still, and does not click where something else lies over it. Too late is not pressed: the save says so, below.
    const button = page.locator('.st-press:not([disabled])', { hasText: name })
    await button.waitFor({ timeout: 60_000 })
    await button.click({ timeout: 8000 }).catch(() => {})
    await page.locator(then).waitFor({ timeout: 60_000 })
  }
  wants(await shows(page, 'Browse', 120_000), 'after the show comes Streamr.tv')
  await page.reload()
  wants(await shows(page, 'Browse', 30_000), 'and a reload comes back to it')
  // By itself the show goes on too. What has been pressed stands in the save, and that is the same on a machine that has a lot to do.
  const l = await page.evaluate((key) => (JSON.parse(localStorage.getItem(key)!) as { state: GameState }).state.build.launch, SAVE_KEY)
  wants(typeof l?.take === 'number', 'a click has pressed Take it out')
  wants(typeof l?.release === 'number', 'a click has pressed Release')
}

async function reloaded(): Promise<void> {
  const page = await open(launch.take + 1)
  await page.locator('.st-page').first().waitFor()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(700)
  await page.reload()
  await page.locator('.st-page').first().waitFor()
  wants(await paused(page), 'a reload while the show waits comes back paused')
  await page.waitForTimeout(1500)
  wants(await page.locator('.st-press', { hasText: 'Take it out' }).isVisible(), 'the button still stands there')
  await page.keyboard.press('Escape')
  await page.keyboard.press('Enter')
  await page.locator('.st-left').waitFor({ timeout: 20_000 }).then(() => wants(true, 'and Enter presses it'), () => wants(false, 'and Enter presses it'))
}

await Promise.all([byMouse(), reloaded()]).catch((e: Error) => problems.push(e.message))
await browser.close()
server.close()
console.log(problems.length ? `${problems.length} WRONG:\n${problems.join('\n')}` : 'all well')
process.exit(problems.length ? 1 : 0)

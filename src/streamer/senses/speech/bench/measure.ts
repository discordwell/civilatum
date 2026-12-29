// Drives the speech part page in Chrome: the model download through the page's own button, screenshots of each state,
// and the shout-out measurement on a generated recording.
//
//   npx tsx src/streamer/senses/speech/bench/measure.ts install --shots <dir>
//       a Chrome profile with the on-device model, downloaded by clicking the page's Download button
//   npx tsx …/measure.ts run --audio <wav> --plan <plan.json> --label <name> --out <dir>
//                            [--names corpus] [--arrive 1] [--set-names names.json]
//       plays the recording into the page's track and scores the shout-outs the sense fired against the plan
//       (the spike's run.wav and plan.json, or gen-audio.ts's rainbow.wav with its plan and names)
//   npx tsx …/measure.ts shots --shots <dir>
//       the pretend browser's states, and the real page listening to a recording
//
// The dev server must run: npx vite --port 5482 --host 127.0.0.1 (or set ORIGIN). Profiles live in SPEECH_PROFILES
// (default: the system temp folder). Chrome is launched the way the on-device engine needs, as the spike measured:
// Chrome's sandbox on (Playwright turns it off by default; without it the engine hears speech but returns nothing),
// and without Playwright's --disable-component-update (with it, Chrome cannot see the downloaded model).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { chromium, type BrowserContext, type Page } from 'playwright-core'
import { DEFAULT_TOPICS, topicOf, words } from '../match'
import { NAMES } from '../corpus'
import type { SpeechEvent, SpokenName } from '../types'

const ORIGIN = process.env.ORIGIN ?? 'http://127.0.0.1:5482'
const PROFILES = process.env.SPEECH_PROFILES ?? `${tmpdir()}/streamer-speech-bench`
const MODEL = `${PROFILES}/model`
const PAGE = `${ORIGIN}/?game=streamer&only=senses-speech`

interface Utterance {
  readonly kind: 'name' | 'talk'
  readonly text: string
  readonly nameId?: string
  readonly tier?: number
  readonly topic?: string | null
  readonly nameStart?: number
  readonly nameEnd?: number
  readonly start: number
  readonly end: number
}
interface Plan {
  readonly duration: number
  readonly utterances: readonly Utterance[]
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

async function launch(profile: string, o: { headed?: boolean } = {}): Promise<BrowserContext> {
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROME_BIN,
    headless: !o.headed,
    chromiumSandbox: true,
    ignoreDefaultArgs: ['--disable-component-update'],
    viewport: { width: 1440, height: 900 },
    args: ['--autoplay-policy=no-user-gesture-required', ...(o.headed ? ['--window-position=-2400,-2400'] : [])],
  })
  await ctx.grantPermissions(['microphone'], { origin: ORIGIN })
  return ctx
}

/**
 * A throwaway copy of the model profile, so runs can go side by side. On-device availability is kept per site: a
 * profile that installed the model at one origin reports 'downloadable' at another (measured: 127.0.0.1:5482
 * 'available', 127.0.0.1:5483 and localhost:5483 'downloadable'; install() there took 16 ms, the files being on disk).
 * So the bench must use the origin the model was installed from.
 */
function copyOfModel(label: string): string {
  if (!existsSync(MODEL)) throw new Error('no model profile yet: run `measure.ts install` first')
  const p = `${PROFILES}/${label}`
  rmSync(p, { recursive: true, force: true })
  cpSync(MODEL, p, { recursive: true })
  rmSync(`${p}/SingletonLock`, { force: true })
  return p
}

async function open(ctx: BrowserContext, query: string, routes: Record<string, string> = {}): Promise<Page> {
  const page = await ctx.newPage()
  page.on('pageerror', (e) => console.log('page error:', e.message))
  for (const [path, file] of Object.entries(routes))
    await page.route(`**/${path}`, (r) => r.fulfill({ path: file, contentType: 'audio/wav' }))
  await page.goto(`${PAGE}${query}`)
  await page.waitForSelector('[data-support]')
  return page
}

const supportOf = (page: Page) => page.getAttribute('[data-support]', 'data-support')

function flags(argv: string[]): Record<string, string> {
  const o: Record<string, string> = {}
  for (let i = 0; i < argv.length; i++)
    if (argv[i].startsWith('--')) o[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '1'
  return o
}

// ---------- install: the download, through the page ----------

async function install(f: Record<string, string>) {
  mkdirSync(PROFILES, { recursive: true })
  const fresh = !existsSync(MODEL)
  const ctx = await launch(MODEL)
  try {
    const page = await open(ctx, '&names=corpus')
    await page.waitForFunction(() => !document.querySelector('[data-support=checking]'))
    const before = await supportOf(page)
    console.log(`profile ${fresh ? 'new' : 'reused'}; on-device support: ${before}`)
    if (f.shots) await page.screenshot({ path: `${f.shots}/install-1-${before}.png` })
    if (before !== 'downloadable') return
    const t0 = Date.now()
    await page.click('[data-act=install]')
    await page.waitForSelector('[data-support=downloading]', { timeout: 5000 })
    await sleep(1200)
    if (f.shots) await page.screenshot({ path: `${f.shots}/install-2-downloading.png` })
    await page.waitForFunction(() => !document.querySelector('[data-support=downloading]'), null, { timeout: 600_000 })
    const after = await supportOf(page)
    console.log(`after the click: ${after}, ${((Date.now() - t0) / 1000).toFixed(1)} s`)
    if (f.shots) await page.screenshot({ path: `${f.shots}/install-3-${after}.png` })
  } finally {
    await ctx.close()
  }
}

// ---------- run: the measurement ----------

interface Logged {
  events: SpeechEvent[]
  fileStart: number
  starts: { at: number; phrases: number; processLocally: boolean }[]
}

/** Counts each recognition session the page starts, with its phrase count, without touching the sense's code. */
const COUNT_SESSIONS = () => {
  const w = window as unknown as {
    SpeechRecognition?: { prototype: { start: (t?: unknown) => void } }
    benchStarts: { at: number; phrases: number; processLocally: boolean }[]
  }
  w.benchStarts = []
  const proto = w.SpeechRecognition?.prototype
  if (!proto) return
  const start = proto.start
  proto.start = function (this: { phrases?: unknown[]; processLocally?: boolean }, t?: unknown) {
    const phrases = this.phrases?.length ?? 0
    w.benchStarts.push({ at: performance.now(), phrases, processLocally: !!this.processLocally })
    return start.call(this, t)
  }
}

async function run(f: Record<string, string>) {
  const plan: Plan = JSON.parse(readFileSync(f.plan, 'utf8'))
  const label = f.label ?? 'run'
  const profile = copyOfModel(label)
  const ctx = await launch(profile, { headed: f.headed === '1' })
  try {
    await ctx.addInitScript(COUNT_SESSIONS)
    // With --arrive, each name joins the list 6 s before it is first said, as names arrive in chat: new names reach
    // the recognizer only by the sense's restart at a quiet moment.
    const arrive = f.arrive === '1'
    // --set-names <json>: the names on screen come from a file, set before listening starts (by a click).
    const given = f['set-names'] ? (JSON.parse(readFileSync(f['set-names'], 'utf8')) as SpokenName[]) : null
    const query = `&names=${f.names ?? 'corpus'}${given ? '' : '&auto=1'}&audio=bench-audio/recording.wav`
    const page = await open(ctx, query, { 'bench-audio/recording.wav': f.audio })
    if (given) {
      await page.waitForSelector('[data-support=ready]')
      await page.evaluate((list) => window.speechPart!.setNames(list), given)
      // Drawn means the page's effect has handed the names to the sense.
      await page.waitForSelector(`[data-name="${given[0].id}"]`)
      await page.click('[data-act=start]')
    }
    await page.waitForFunction(() => window.speechPart?.fileStart != null, null, { timeout: 30_000 })
    const fileStart = (await page.evaluate(() => window.speechPart!.fileStart))!
    if (arrive) await page.evaluate(() => window.speechPart!.setNames([]))
    const firstSaid = new Map<string, number>()
    for (const u of plan.utterances) if (u.nameId && !firstSaid.has(u.nameId)) firstSaid.set(u.nameId, u.start)
    const joins = [...firstSaid].map(([id, at]) => ({ id, at: Math.max(0, at - 6) })).sort((a, b) => a.at - b.at)
    const end = fileStart + plan.duration * 1000
    let shot = false
    for (;;) {
      const now = await page.evaluate(() => performance.now())
      if (now >= end) break
      if (arrive) {
        const t = (now - fileStart) / 1000
        const ids = new Set(joins.filter((j) => j.at <= t).map((j) => j.id))
        await page.evaluate((list) => window.speechPart!.setNames(list), NAMES.filter((n) => ids.has(n.id)))
      }
      if (f.shots && !shot && now - fileStart > 60_000) {
        await page.screenshot({ path: `${f.shots}/bench-${label}.png` })
        shot = true
      }
      await sleep(Math.min(1000, end - now))
    }
    await sleep(1500)
    const logged: Logged = await page.evaluate(() => ({
      events: window.speechPart!.events,
      fileStart: window.speechPart!.fileStart!,
      starts: (window as unknown as { benchStarts: Logged['starts'] }).benchStarts,
    }))
    mkdirSync(f.out, { recursive: true })
    const report = score(plan, logged)
    const saved = { label, audio: f.audio, arrive, ...report, log: logged }
    writeFileSync(`${f.out}/${label}.json`, JSON.stringify(saved, null, 1))
    print(label, report)
  } finally {
    await ctx.close()
    rmSync(profile, { recursive: true, force: true })
  }
}

const median = (xs: number[]) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor((xs.length - 1) / 2)] : NaN)
const p90 = (xs: number[]) =>
  xs.length ? [...xs].sort((a, b) => a - b)[Math.min(xs.length - 1, Math.floor(0.9 * xs.length))] : NaN

/** The utterance a detection at page time t belongs to: the last one begun, or the one before if it fits it better. */
function owner(plan: Plan, fileStart: number, t: number, fits: (u: Utterance) => boolean): number {
  const at = (sec: number) => fileStart + sec * 1000
  const U = plan.utterances
  let k = -1
  for (let i = 0; i < U.length; i++) if (at(U[i].start) <= t) k = i
  if (k > 0 && !fits(U[k]) && fits(U[k - 1]) && t <= at(U[k - 1].end) + 3000) return k - 1
  return k
}

function score(plan: Plan, logged: Logged) {
  const at = (sec: number) => logged.fileStart + sec * 1000
  const U = plan.utterances
  const shouts = logged.events.filter((e): e is Extract<SpeechEvent, { type: 'shoutout' }> => e.type === 'shoutout')
  const byUtt = U.map(() => [] as typeof shouts)
  for (const s of shouts) {
    const k = owner(plan, logged.fileStart, s.at, (u) => u.nameId === s.id)
    if (k >= 0) byUtt[k].push(s)
  }
  const hits: { id: string; tier: number; delay: number; viaInterim: boolean; heard: string }[] = []
  const misses: { id: string; said: string }[] = []
  const falseAlarms: { onTalk: boolean; said: string; id: string; heard: string }[] = []
  for (const [k, u] of U.entries()) {
    for (const s of byUtt[k])
      if (s.id !== u.nameId) falseAlarms.push({ onTalk: u.kind === 'talk', said: u.text, id: s.id, heard: s.heard })
    if (u.kind !== 'name') continue
    const first = byUtt[k].find((s) => s.id === u.nameId)
    if (!first) misses.push({ id: u.nameId!, said: u.text })
    else
      hits.push({
        id: u.nameId!,
        tier: u.tier ?? 0,
        delay: first.at - at(u.nameEnd!),
        viaInterim: !first.final,
        heard: first.heard,
      })
  }
  // Each line's settled text, and the topic the sense's keyword spotting gives it.
  type Caption = Extract<SpeechEvent, { type: 'caption' }>
  const finals = logged.events.filter((e): e is Caption => e.type === 'caption' && e.final)
  const lineText = U.map(() => [] as string[])
  for (const c of finals) {
    const k = owner(plan, logged.fileStart, c.at, () => false)
    if (k >= 0) lineText[k].push(c.text)
  }
  const talk = U.map((u, k) => ({ u, said: lineText[k].join(' ') })).filter((x) => x.u.kind === 'talk')
  const topicRight = talk.filter((x) => topicOf(words(x.said), DEFAULT_TOPICS) === (x.u.topic ?? null)).length
  const delays = hits.map((h) => h.delay)
  return {
    mentions: U.filter((u) => u.kind === 'name').length,
    talkLines: talk.length,
    hits,
    misses,
    falseAlarms,
    delayMedian: Math.round(median(delays)),
    delayP90: Math.round(p90(delays)),
    topicRight,
    sessions: logged.starts.length,
    phrasesAtStart: logged.starts.map((s) => s.phrases),
    allOnDevice: logged.starts.every((s) => s.processLocally),
    listening: logged.events.filter((e) => e.type === 'listening'),
  }
}

function print(label: string, r: ReturnType<typeof score>) {
  const tiers = [1, 2, 3, 4].map((t) => `${r.hits.filter((h) => h.tier === t).length}`).join(' / ')
  console.log(
    `${label}: hits ${r.hits.length}/${r.mentions} (tiers ${tiers}), ` +
      `via interim ${r.hits.filter((h) => h.viaInterim).length}, ` +
      `false alarms ${r.falseAlarms.length} (on talk ${r.falseAlarms.filter((x) => x.onTalk).length}), ` +
      `delay median ${r.delayMedian} ms p90 ${r.delayP90} ms, topic ${r.topicRight}/${r.talkLines}, ` +
      `sessions ${r.sessions} (phrases ${r.phrasesAtStart.join(',')}), on device ${r.allOnDevice}`,
  )
  for (const m of r.misses) console.log(`  miss ${m.id}: ${m.said}`)
  for (const x of r.falseAlarms) console.log(`  false ${x.id} heard "${x.heard}" in: ${x.said}`)
}

// ---------- shots: the pretend browser's states ----------

async function shots(f: Record<string, string>) {
  const dir = f.shots
  mkdirSync(dir, { recursive: true })
  mkdirSync(PROFILES, { recursive: true })
  const ctx = await launch(`${PROFILES}/shots`)
  try {
    const cases: [string, string, (p: Page) => Promise<void>][] = [
      ['fake-listening', '&fake=1&auto=1', () => sleep(13_500)],
      ['fake-listening-later', '&fake=1&auto=1', () => sleep(27_000)],
      ['fake-downloadable', '&fake=1&fake-browser=downloadable', () => sleep(500)],
      [
        'fake-downloading',
        '&fake=1&fake-browser=downloadable',
        async (p) => {
          await p.click('[data-act=install]')
          await sleep(2500)
        },
      ],
      ['fake-unsupported', '&fake=1&fake-browser=prefixed-only', () => sleep(500)],
      ['fake-no-api', '&fake=1&fake-browser=no-api', () => sleep(500)],
      [
        'fake-mic-refused',
        '&fake=1&fake-mic=deny',
        async (p) => {
          await p.click('[data-act=start]')
          await sleep(500)
        },
      ],
      ['phone', '&fake=1&auto=1', () => sleep(9000)],
    ]
    for (const [name, query, act] of cases) {
      const page = await open(ctx, query)
      if (name === 'phone') await page.setViewportSize({ width: 390, height: 844 })
      await act(page)
      await page.screenshot({ path: `${dir}/${name}.png`, fullPage: name === 'phone' })
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      const listening = await page.getAttribute('[data-listening]', 'data-listening')
      const support = await supportOf(page)
      console.log(`${name}: support ${support}, listening ${listening}, horizontal overflow ${overflow}px`)
      await page.close()
    }
  } finally {
    await ctx.close()
  }
}

const [cmd, ...rest] = process.argv.slice(2)
const f = flags(rest)
if (cmd === 'install') await install(f)
else if (cmd === 'run') await run(f)
else if (cmd === 'shots') await shots(f)
else console.log('usage: measure.ts install|run|shots [--shots dir] [--audio wav --plan json --label L --out dir]')

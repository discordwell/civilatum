// The rainbow names bench (SPEC 11): every rainbow name in the content, said alone with no cue word by three macOS
// voices, into Chrome's on-device recognizer through the names bench page, with that name showing in the game's chat;
// then ordinary streamer talk with a name showing, for the wrong fires. The game's own matcher (chat's match.ts)
// decides each shout-out, live in the page and again here from the captions, so a change to the matcher is scored
// without running Chrome again.
//
//   npx tsx src/streamer/ui/senses/bench/names.ts audio <dir> [viewer ids...]   the recordings (say + sox)
//   PROFILE=<chrome profile with the speech model> ORIGIN=http://127.0.0.1:5451 \
//     npx tsx src/streamer/ui/senses/bench/names.ts run <dir> [viewer ids...]   -> <dir>/run.json
//   npx tsx src/streamer/ui/senses/bench/names.ts score <dir>/run.json [...]    the table, and the misses
//   npx tsx src/streamer/ui/senses/bench/names.ts table <dir>/run.json [...]    -> content/rainbowHeard.ts
//
// The dev server must serve ORIGIN. The profile is one that holds Chrome's on-device speech model (measure.ts install
// makes one); Chrome keeps the model per site, and the page's own Install button fetches it for this origin from disk.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { RAINBOW_VIEWERS } from '../../../content/chat'
import { TALK } from '../../../senses/speech/corpus'
import { editDistance, namesViewer } from '../../../sim/systems/chat/match'
import { soundKey } from '../../../sim/systems/senses'

/** Three voices, three accents: the rule is two of three (owner, 2026-12-14; SPEC 11). */
export const VOICES = ['Samantha', 'Daniel', 'Karen'] as const

/** Streamer talk beside the speech corpus's: lines that say words the rainbow names use, for the wrong fires. */
const MORE_TALK = [
  'I need another coffee, chat, this is a Monday',
  'the pizza is here, give me one second',
  'this car is turbo now, look at it go',
  'who is piloting this thing, it is a disaster',
  'okay the agents are cooking, the map is almost done',
  'that was a royal mess, let me try that again',
  'the build is paper thin, one bug and it falls over',
  'I am so lazy today, I just want to spin',
]

/** The line recognition warms up on before the first clip: the first talk line (talk/0.wav). */
const WARM_UP = TALK[0]!.text

interface Clip {
  kind: 'name' | 'talk'
  /** The viewer on screen while it plays. */
  viewer: string
  voice: string
  text: string
  file: string
}

function clips(dir: string, only: string[]): Clip[] {
  const viewers = RAINBOW_VIEWERS.filter((v) => only.length === 0 || only.includes(v.id))
  const out: Clip[] = []
  for (const v of viewers)
    for (const voice of VOICES)
      out.push({ kind: 'name', viewer: v.id, voice, text: v.say, file: join(dir, 'names', `${v.id}-${voice}.wav`) })
  if (only.length === 0)
    [...TALK.map((t) => t.text), ...MORE_TALK].forEach((text, i) =>
      out.push({
        kind: 'talk',
        viewer: RAINBOW_VIEWERS[i % RAINBOW_VIEWERS.length]!.id,
        voice: VOICES[i % VOICES.length]!,
        text,
        file: join(dir, 'talk', `${i}.wav`),
      }),
    )
  return out
}

function audio(dir: string, only: string[]): void {
  mkdirSync(join(dir, 'names'), { recursive: true })
  mkdirSync(join(dir, 'talk'), { recursive: true })
  for (const c of clips(dir, only)) {
    if (existsSync(c.file)) continue
    const aiff = `${c.file}.aiff`
    execFileSync('say', ['-v', c.voice, '-o', aiff, c.text])
    // 48 kHz mono, a breath of silence either side, as a microphone would hand it over.
    execFileSync('sox', [aiff, '-r', '48000', '-c', '1', '-b', '16', c.file, 'pad', '0.25', '0.5'])
    execFileSync('rm', [aiff])
  }
}

interface Logged {
  at: number
  kind: string
  text: string
  final?: boolean
}
interface Played extends Clip {
  /** When it began to play, on the page's clock. */
  playAt: number
  captions: { text: string; final: boolean }[]
  /** The page's sim shouted the shown viewer out while this clip played. */
  fired: boolean
}

/**
 * Each clip's captions: from its start to the next clip's. While a new name's session takes over, the old session
 * still reports an earlier clip's line, late, inside this clip's time. A caption that has a word of one of the last
 * three clips' lines and none of this clip's is theirs; a mishearing of this clip, which has neither, stays.
 */
function attribute(clips: (Clip & { playAt: number })[], log: Logged[]): Played[] {
  const wordsOf = (x: string) => x.toLowerCase().split(/[^a-z0-9']+/).filter((w) => w.length > 0)
  // The warm-up line plays before the first clip.
  const lines = [WARM_UP, ...clips.map((c) => c.text)]
  return clips.map((c, i) => {
    const end = clips[i + 1]?.playAt ?? Infinity
    // Words of four letters or more, found anywhere in the caption: the recognizer runs a name's words together.
    const own = wordsOf(c.text).filter((w) => w.length >= 4)
    const earlier = lines.slice(Math.max(0, i - 2), i + 1).flatMap(wordsOf).filter((w) => w.length >= 4 && !own.includes(w))
    const stale = (text: string) => {
      const run = text.toLowerCase().replace(/[^a-z0-9]/g, '')
      return earlier.some((w) => run.includes(w)) && !own.some((w) => run.includes(w))
    }
    const mine = log.filter((l) => l.at >= c.playAt && l.at < end)
    const captions = mine
      .filter((l) => l.kind === 'caption' && !stale(l.text))
      .map((l) => ({ text: l.text, final: !!l.final }))
    return { ...c, captions, fired: mine.some((l) => l.kind === 'shoutout') }
  })
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

async function run(dir: string, only: string[]): Promise<void> {
  const origin = process.env.ORIGIN ?? 'http://127.0.0.1:5451'
  const profile = process.env.PROFILE
  if (!profile) throw new Error('PROFILE must name a Chrome profile that holds the on-device speech model')
  // As the speech bench found: Chrome's sandbox on (else the engine returns nothing), component updates allowed (else
  // Chrome cannot see the model).
  const ctx = await chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROME_BIN,
    headless: true,
    chromiumSandbox: true,
    ignoreDefaultArgs: ['--disable-component-update'],
    viewport: { width: 1000, height: 700 },
    args: ['--autoplay-policy=no-user-gesture-required'],
  })
  try {
    const page = await ctx.newPage()
    page.on('pageerror', (e) => console.log('page error:', e.message))
    await page.route('**/bench-audio/**', (r) => {
      const file = decodeURIComponent(new URL(r.request().url()).pathname.replace(/^\/bench-audio\//, ''))
      return r.fulfill({ path: file, contentType: 'audio/wav' })
    })
    await page.goto(`${origin}/?game=streamer&only=ui-senses-bench`)
    await page.waitForFunction(() => window.namesBench && window.namesBench.support().kind !== 'checking')
    const support = await page.evaluate(() => window.namesBench!.support().kind)
    console.log(`on-device speech: ${support}`)
    if (support === 'downloadable') {
      await page.click('[data-act=install]')
      await page.waitForFunction(() => window.namesBench!.support().kind === 'ready', null, { timeout: 600_000 })
    }
    // Recognition begins once sound arrives on the track: start it, and warm it up on a line that is not scored.
    await page.evaluate(() => void window.namesBench!.start())
    await page.evaluate((u) => window.namesBench!.play(u), `/bench-audio/${encodeURIComponent(join(dir, 'talk', '0.wav'))}`)
    await sleep(6000)
    const listening = await page.evaluate(() => window.namesBench!.log.some((l) => l.kind === 'listening' && l.text === 'on'))
    if (!listening) throw new Error('recognition did not start')
    const timed: (Clip & { playAt: number })[] = []
    const all = clips(dir, only)
    for (const [i, c] of all.entries()) {
      await page.evaluate((v) => window.namesBench!.show(v), c.viewer)
      // A new name reaches the recognizer in a second session, which takes over between sentences.
      await sleep(1800)
      const playAt = await page.evaluate(() => performance.now())
      const sec = await page.evaluate((u) => window.namesBench!.play(u), `/bench-audio/${encodeURIComponent(c.file)}`)
      await sleep(sec * 1000 + 3000)
      timed.push({ ...c, playAt })
      const log: Logged[] = await page.evaluate((t) => window.namesBench!.log.filter((l) => l.at >= t), playAt)
      const words = log.filter((l) => l.kind === 'caption').at(-1)?.text ?? ''
      const fired = log.some((l) => l.kind === 'shoutout')
      const sessions = log.filter((l) => l.kind === 'listening').map((l) => l.text).join(',')
      console.log(`${i + 1}/${all.length} ${c.kind} ${c.viewer} ${c.voice}: ${fired ? 'FIRED' : '-'} "${words}"` +
        (sessions ? ` [listening ${sessions}]` : ''))
    }
    await sleep(2000)
    if (only.length === 0 || process.env.SHOTS) await page.screenshot({ path: join(dir, 'bench-page.png') })
    const log: Logged[] = await page.evaluate(() => window.namesBench!.log)
    const played = attribute(timed, log)
    writeFileSync(join(dir, only.length ? `run-${only.join('-')}.json` : 'run.json'), JSON.stringify({ origin, played, log }, null, 1))
  } finally {
    await ctx.close()
  }
}

/** What the sim does with a caption: its words as sound keys, then chat's matcher against the name's spoken form. */
const fires = (caption: string, say: string): boolean =>
  namesViewer(
    caption.split(/\s+/).map(soundKey).filter((w) => w.length > 0),
    say,
  )

const sayOf = (viewer: string): string => RAINBOW_VIEWERS.find((v) => v.id === viewer)?.say ?? viewer

/**
 * The stricter reading: the recognizer got the whole name, said as one word or several, with at most one letter off in
 * four. A shout-out also fires on one word of the name; this asks whether the model picked up the name itself.
 */
const wholeName = (caption: string, say: string): boolean => {
  const heard = caption.split(/\s+/).map(soundKey).filter((w) => w.length > 0)
  const full = say.split(' ').map(soundKey).join('')
  const slack = Math.max(1, Math.floor(full.length / 4))
  for (let i = 0; i < heard.length; i++)
    for (let n = 1; n <= 4 && i + n <= heard.length; n++) {
      const joined = heard.slice(i, i + n).join('')
      if (Math.abs(joined.length - full.length) <= slack && editDistance(joined, full) <= slack) return true
    }
  return false
}

function score(files: string[]): void {
  const played: Played[] = files.flatMap((f) => {
    const run = JSON.parse(readFileSync(f, 'utf8')) as { played: Played[]; log: Logged[] }
    return attribute(run.played, run.log)
  })
  const names = played.filter((p) => p.kind === 'name')
  const talk = played.filter((p) => p.kind === 'talk')
  const heard = (p: Played): boolean => p.captions.some((c) => fires(c.text, sayOf(p.viewer)))
  /** What the recognizer made of the clip: its settled line, or its last word on it. */
  const finalText = (p: Played): string =>
    p.captions.filter((c) => c.final).at(-1)?.text ?? p.captions.at(-1)?.text ?? ''
  const whole = (p: Played): boolean => p.captions.some((c) => wholeName(c.text, sayOf(p.viewer)))
  console.log('| name | spoken | ' + VOICES.join(' | ') + ' | fired | whole name |')
  console.log('|---|---|' + VOICES.map(() => '---|').join('') + '---|---|')
  const viewers = [...new Set(names.map((p) => p.viewer))]
  const rows = viewers.map((id) => {
    const v = RAINBOW_VIEWERS.find((x) => x.id === id)
    const byVoice = VOICES.map((voice) => names.find((p) => p.viewer === id && p.voice === voice))
    const ok = byVoice.filter((p) => p && heard(p)).length
    const strict = byVoice.filter((p) => p && whole(p)).length
    const cells = byVoice.map((p) => (p ? `${heard(p) ? 'yes' : 'no'}: ${finalText(p) || '(nothing)'}` : '-'))
    console.log(`| ${v?.name ?? id} | ${sayOf(id)} | ${cells.join(' | ')} | ${ok} of ${VOICES.length} | ${strict} |`)
    return { id, ok, strict }
  })
  const hits = names.filter(heard).length
  const live = names.filter((p) => p.fired).length
  console.log(`\nnames: ${hits} of ${names.length} said alone fired the shout-out (live in the page: ${live})`)
  console.log(`names heard by fewer than two of three voices: ${rows.filter((r) => r.ok < 2).map((r) => r.id).join(', ') || 'none'}`)
  console.log(`names whose whole name fewer than two of three voices got: ${rows.filter((r) => r.strict < 2).map((r) => r.id).join(', ') || 'none'}`)
  console.log(`whole name got: ${names.filter(whole).length} of ${names.length}`)
  if (talk.length > 0) {
    const liveWrong = talk.filter((p) => p.fired)
    let pairs = 0
    let wrong = 0
    const which: string[] = []
    for (const p of talk)
      for (const v of RAINBOW_VIEWERS) {
        pairs++
        const on = p.captions.find((c) => fires(c.text, v.say))
        if (on) {
          wrong++
          which.push(`${v.id} on "${on.text}" (said: "${p.text}")`)
        }
      }
    console.log(`talk: ${liveWrong.length} of ${talk.length} lines fired the name on screen (live)`)
    console.log(`talk against every name: ${wrong} of ${pairs} line-and-name pairs fire (${((100 * wrong) / pairs).toFixed(1)}%)`)
    for (const w of which) console.log(`  wrong fire: ${w}`)
  }
}

/**
 * Writes the table of what Chrome heard beside the names (content/rainbowHeard.ts), from run files in order: a later
 * run's row for a viewer replaces an earlier one, so a re-run of replaced names updates only their rows.
 */
function table(files: string[]): void {
  const played = files.flatMap((f) => {
    const run = JSON.parse(readFileSync(f, 'utf8')) as { played: Played[]; log: Logged[] }
    return attribute(run.played, run.log).filter((p) => p.kind === 'name')
  })
  const rows = new Map<string, Played[]>()
  for (const p of played) rows.set(p.viewer, [...(rows.get(p.viewer) ?? []).filter((x) => x.voice !== p.voice), p])
  const q = (x: string) => `'${x.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
  const lines = RAINBOW_VIEWERS.filter((v) => rows.has(v.id)).map((v) => {
    const voices = VOICES.map((voice) => rows.get(v.id)!.find((p) => p.voice === voice)).filter((p) => p !== undefined)
    const cells = voices.map((p) => {
      const firedOn = p.captions.find((c) => fires(c.text, v.say))?.text
      const heard = p.captions.filter((c) => c.final).at(-1)?.text ?? p.captions.at(-1)?.text ?? ''
      const whole = p.captions.some((c) => wholeName(c.text, v.say))
      return `{ voice: ${q(p.voice)}, heard: ${q(heard)}, whole: ${whole}, firedOn: ${firedOn === undefined ? 'null' : q(firedOn)} }`
    })
    return `  ${v.id}: { say: ${q(v.say)}, voices: [\n    ${cells.join(',\n    ')},\n  ] },`
  })
  const out = `// What Chrome's on-device recognizer heard when each rainbow name was said alone, with no cue word, by three macOS
// voices, with that name showing in the game's chat. \`heard\` is the line as the recognizer settled it; \`whole\` says
// it got the whole name, one letter in four aside; \`firedOn\` is the first caption the game's matcher shouted the name
// out on (null: it never did). A name heard by fewer than two of the three is replaced (SPEC 11).
// Written by ui/senses/bench/names.ts (table), measured ${new Date().toLocaleDateString('en-CA')} in Chrome ${process.env.CHROME_VERSION ?? ''} on macOS;
// notes/build-wire-w3.md has the run.
// (user, 2026-12-14) "make sure that the users with special names should sound like real Twitch usernames but they
// should also be something you can say and the model can pick up."

export interface HeardRow {
  say: string
  voices: { voice: string; heard: string; whole: boolean; firedOn: string | null }[]
}

export const RAINBOW_HEARD: Record<string, HeardRow> = {
${lines.join('\n')}
}
`
  writeFileSync(new URL('../../../content/rainbowHeard.ts', import.meta.url), out)
  console.log(`wrote ${lines.length} rows`)
}

const [cmd, ...rest] = process.argv.slice(2)
if (cmd === 'audio') audio(rest[0]!, rest.slice(1))
else if (cmd === 'run') await run(rest[0]!, rest.slice(1))
else if (cmd === 'score') score(rest)
else if (cmd === 'table') table(rest)
else console.log('usage: names.ts audio <dir> [ids] | run <dir> [ids] | score <run.json ...> | table <run.json ...>')

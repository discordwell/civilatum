// The voice meter's scorecard: one table of the four defects verify-voice-r3 left open and the earlier cases that must
// not regress, each with its goal and a pass or a fail. It runs the meter over verify-voice-r3's clips straight from
// the files (the analyser and meter the browser runs, with no browser), so the whole table takes seconds.
//
//   node src/streamer/senses/voice/bench/clips-r3.mjs <clips dir> <downloads dir>   # once: builds the clips
//   npx tsx src/streamer/senses/voice/bench/table.ts <clips dir>
//
// The browser run that confirms it is measure.mjs's job (or verify-voice-r3's run.mjs); this is the tuning loop.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { HopAnalyser, type Hop } from '../dsp'
import { VoiceMeter } from '../meter'

const DIR = resolve(process.argv[2] ?? 'voice-clips-r3')
if (!existsSync(join(DIR, 'v3-speech.json'))) {
  console.error(`No verify-voice-r3 clips in ${DIR}. Build them with bench/clips-r3.mjs first.`)
  process.exit(2)
}

interface Segment {
  readonly start: number
  readonly end: number
  readonly kind: string
  readonly what?: string
  readonly voice?: string
}
interface Manifest {
  readonly seconds: number
  readonly segments: readonly Segment[]
}
/** What the meter said about one clip, in the clip's own seconds. */
interface Heard {
  readonly readings: readonly { t: number; talking: boolean }[]
  readonly starts: readonly number[]
  readonly yells: readonly number[]
}

const hopCache = new Map<string, Hop[]>()
function hopsOf(clip: string): Hop[] {
  const cached = hopCache.get(clip)
  if (cached) return cached
  const file = join(DIR, `${clip}.wav`)
  const raw = execFileSync('sox', [file, '-t', 'f32', '-c', '1', '-'], { maxBuffer: 1 << 30 })
  const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4)
  const rate = Number(execFileSync('soxi', ['-r', file]).toString().trim())
  const hops: Hop[] = []
  new HopAnalyser(rate).push(pcm, (h) => hops.push(h))
  hopCache.set(clip, hops)
  return hops
}
const manifestOf = (clip: string): Manifest => JSON.parse(readFileSync(join(DIR, `${clip}.json`), 'utf8'))

/** Runs a fresh meter over hops; `calibrateAtHop` starts "say hi to chat" there, as the part page's &calibrate=1. */
function listen(hops: readonly Hop[], calibrateAtHop?: number, offsetSec = 0): Heard {
  const meter = new VoiceMeter()
  const readings: { t: number; talking: boolean }[] = []
  const starts: number[] = []
  const yells: number[] = []
  hops.forEach((h, i) => {
    if (i === calibrateAtHop) meter.calibrate()
    meter.push(h)
    for (const e of meter.drain()) {
      if (e.type === 'reading') readings.push({ t: e.reading.atMs / 1000 + offsetSec, talking: e.reading.talking })
      else if (e.type === 'talk-start') starts.push(e.atMs / 1000 + offsetSec)
      else if (e.type === 'yell') yells.push(e.atMs / 1000 + offsetSec)
    }
  })
  return { readings, starts, yells }
}
const run = (clip: string, calibrate = false) => ({ m: manifestOf(clip), h: listen(hopsOf(clip), calibrate ? 0 : undefined) })

const inSeg = (t: number, s: Segment) => t >= s.start && t < s.end
/** Share of readings inside these segments that read talking. */
function talkShare(h: Heard, segs: readonly Segment[]): number {
  let n = 0
  let talk = 0
  for (const r of h.readings) {
    if (!segs.some((s) => inSeg(r.t, s))) continue
    n++
    if (r.talking) talk++
  }
  return n ? talk / n : 0
}
const YELL_LATE = 0.3 // a yell event up to 0.3 s after its segment still belongs to it
const yellsIn = (h: Heard, s: Segment) => h.yells.filter((t) => t >= s.start && t < s.end + YELL_LATE)
function yellScore(clip: string, calibrate = false) {
  const { m, h } = run(clip, calibrate)
  const yellSegs = m.segments.filter((s) => s.kind === 'yell')
  const caught = yellSegs.filter((s) => yellsIn(h, s).length > 0).length
  const falseYells = h.yells.filter((t) => !yellSegs.some((s) => t >= s.start && t < s.end + YELL_LATE)).length
  return { caught, of: yellSegs.length, falseYells }
}
/** Delay from each spoken segment that follows half a second of quiet to its talk-start; Infinity when missed. */
function onsets(m: Manifest, h: Heard, kinds: readonly string[]): number[] {
  const out: number[] = []
  let lastEnd = -Infinity // the end of the last sound before this segment (the sync beep counts)
  for (const s of m.segments) {
    if (kinds.includes(s.kind) && s.start - lastEnd >= 0.5) {
      const t = h.starts.find((x) => x >= s.start - 0.2 && x < s.end)
      out.push(t === undefined ? Infinity : Math.round((t - s.start) * 1000))
    }
    if (s.kind !== 'pause' && s.kind !== 'gap') lastEnd = s.end
  }
  return out
}
const clipsLike = (re: RegExp) =>
  readdirSync(DIR)
    .filter((f) => f.endsWith('.json') && re.test(f.slice(0, -5)))
    .map((f) => f.slice(0, -5))
    .sort()

// The table: a row is a label, its goal, what the meter did, and whether that meets the goal.
interface Row {
  readonly id: string
  readonly label: string
  readonly goal: string
  readonly result: string
  readonly pass: boolean
}
const rows: Row[] = []
const row = (id: string, label: string, goal: string, result: string, pass: boolean) => rows.push({ id, label, goal, result, pass })
const pct = (x: number) => `${(100 * x).toFixed(1)}%`

// Before calibration a level meter must guess the microphone's gain. The band of gains (every hop shifted, in dB from
// the clips as made) over which it catches every yell of the ordinary-mic clips and raises none on quiet-then-loud
// talk or on the real talkers' plain conversation shows what the guess serves.
const louder = (hops: readonly Hop[], db: number): Hop[] =>
  hops.map((h) => ({ ...h, db: h.db + db, peak: Math.min(1, h.peak * 10 ** (db / 20)) }))
function uncalibratedBand(speakerHops: readonly (readonly Hop[])[]): string {
  const gains = Array.from({ length: 13 }, (_, i) => -12 + 2 * i)
  const ordinary = ['v3-yell-kathy', 'v3-yell-junior', 'v3-yell-tara-hot']
  const qn = clipsLike(/^v3-qn\d+-/)
  const allCaught = (g: number) =>
    ordinary.every((c) => {
      const m = manifestOf(c)
      const h = listen(louder(hopsOf(c), g))
      return m.segments.filter((s) => s.kind === 'yell').every((s) => yellsIn(h, s).length > 0)
    })
  const quiet = (hs: readonly Hop[], g: number) => listen(louder(hs, g)).yells.length === 0
  const from = gains.find(allCaught)
  const qnTo = gains.filter((g) => qn.every((c) => quiet(hopsOf(c), g))).at(-1)
  const realTo = gains.filter((g) => speakerHops.every((hs) => quiet(hs, g))).at(-1)
  const sign = (g: number | undefined) => (g === undefined ? 'none' : `${g > 0 ? '+' : ''}${g}`)
  return `all yells from ${sign(from)} dB; no false yell to ${sign(qnTo)} (quiet then loud), ${sign(realTo)} (real talkers)`
}

// D1: music that opens on a soft melodic lead read as talking for its first seconds (a cold start).
{
  const alone = ['v3-m-linesofcode-loud2', 'v3-m-linesofcode-loud2-again'].filter((c) => existsSync(join(DIR, `${c}.json`)))
  const shares = alone.map((c) => {
    const { m, h } = run(c)
    return talkShare(h, m.segments.filter((s) => s.kind === 'music'))
  })
  row('D1', 'Lines of Code @117 s alone (a soft lead from cold)', 'talking < 10%', shares.map(pct).join(', '), shares.every((x) => x < 0.1))
  const { m, h } = run('v3-then-linesofcode')
  const after = talkShare(h, m.segments.filter((s) => s.kind === 'music'))
  row('D1', 'the same, 0.5 s after a spoken line', 'talking < 10%', pct(after), after < 0.1)
}

// Each real speaker on their own: their part of the real clips after the clip's own 2 s of room, into a fresh meter.
interface Speaker {
  readonly who: string
  readonly hops: readonly Hop[]
  readonly offsetSec: number // add to the meter's time for the clip's time
  readonly speech: readonly Segment[]
}
const speakers: Speaker[] = []
for (const clip of ['v3-real1', 'v3-real2', 'v3-real3']) {
  const hops = hopsOf(clip)
  const by = new Map<string, Segment[]>()
  for (const s of manifestOf(clip).segments) if (s.what) by.set(s.what, [...(by.get(s.what) ?? []), s])
  for (const [who, segs] of by) {
    const a = Math.round(segs[0].start * 100)
    const b = Math.round(segs[segs.length - 1].end * 100)
    speakers.push({ who: who.replace(/@.*/, ''), hops: [...hops.slice(0, 200), ...hops.slice(a, b)], offsetSec: segs[0].start - 2, speech: segs.filter((s) => s.kind === 'speech') })
  }
}
// D2: before calibration, yells at a quiet microphone were missed.
{
  const quiet = ['v3-yell-tara', 'v3-yell-junior-low', 'v3-yell-kathy-low'].map((c) => yellScore(c))
  const caught = quiet.reduce((a, q) => a + q.caught, 0)
  const of = quiet.reduce((a, q) => a + q.of, 0)
  row('D2', 'uncalibrated yells, quiet mic (Tara -22, Junior -26, Kathy -28 dBFS)', `caught ${of}/${of}`, `${caught}/${of} (${quiet.map((q) => q.caught).join(', ')})`, caught === of)
  row('D2', '  uncalibrated, by microphone gain', '', uncalibratedBand(speakers.map((s) => s.hops)), true)
}

// D3: calibrated, a line spoken 6 dB louder raised a yell on its stressed word; real talkers' stressed words too.
const yellClips = ['v3-yell-kathy', 'v3-yell-junior', 'v3-yell-tara', 'v3-yell-tara-hot', 'v3-yell-kathy-low', 'v3-yell-junior-low']
{
  let lean = 0
  for (const c of yellClips) {
    const { m, h } = run(c, true)
    lean += m.segments.filter((s) => s.kind === 'lean').reduce((a, s) => a + yellsIn(h, s).length, 0)
  }
  row('D3', 'calibrated, a line 6 dB louder: yells (6 runs)', '0', String(lean), lean === 0)
}

{
  const falseYells = speakers.map((s) => listen(s.hops, 200, s.offsetSec).yells.length)
  const total = falseYells.reduce((a, b) => a + b, 0)
  const who = speakers.filter((_, i) => falseYells[i] > 0).map((s, i) => `${s.who} ${falseYells.filter((x) => x > 0)[i]}`)
  row('D3', 'calibrated real talkers, plain conversation: yells (11)', '0', `${total}${who.length ? ` (${who.join(', ')})` : ''}`, total === 0)
  const uncal = speakers.reduce((a, s) => a + listen(s.hops, undefined, s.offsetSec).yells.length, 0)
  row('G', 'uncalibrated real talkers, plain conversation: yells (11)', '0', String(uncal), uncal === 0)
}

// D4: real speakers read as talking under 90% of their speech (labelled by voicing, not by the meter).
{
  const shares = speakers.map((s) => ({ who: s.who, share: talkShare(listen(s.hops, undefined, s.offsetSec), s.speech) }))
  const low = shares.filter((s) => s.share < 0.9)
  const sorted = [...shares].sort((a, b) => a.share - b.share)
  row('D4', 'real speakers talking, each (11 BBC voices)', 'each >= 90%', `${low.length} under, lowest ${sorted[0].who} ${pct(sorted[0].share)}`, low.length === 0)
  row('D4', '  per speaker', '', sorted.map((s) => `${s.who} ${Math.round(100 * s.share)}`).join(' '), true)
}

// Guards: the earlier cases that must not regress.
{
  let n = 0
  let talk = 0
  let starts = 0
  for (const c of ['v3-typing', 'v3-typing-hum']) {
    const { m, h } = run(c)
    const segs = m.segments.filter((s) => s.kind === 'typing')
    n += segs.length
    talk = Math.max(talk, talkShare(h, segs))
    starts += h.starts.filter((t) => segs.some((s) => inSeg(t, s))).length
  }
  row('G', `typing alone (${n} stretches, real and generated keyboards)`, '0% and no talk start', `${pct(talk)}, ${starts} starts`, talk === 0 && starts === 0)
}
{
  const music = clipsLike(/^v3-m-.*-(loud|loud2|quiet|room)$/).map((c) => {
    const { m, h } = run(c)
    return { c, share: talkShare(h, m.segments.filter((s) => s.kind === 'music')) }
  })
  const over = music.filter((x) => x.share >= 0.1)
  const worst = [...music].sort((a, b) => b.share - a.share)
  row('G', `game music alone (${music.length} excerpts)`, 'each < 10%', `${over.length} over; worst ${worst.slice(0, 3).map((x) => `${x.c.replace('v3-m-', '')} ${pct(x.share)}`).join(', ')}`, over.length === 0)
  const zero = music.filter((x) => x.share === 0).length
  row('G', '  of which read 0%', '', `${zero} of ${music.length}`, true)
}
{
  const then = clipsLike(/^v3-then-/).map((c) => {
    const { m, h } = run(c)
    return { c, share: talkShare(h, m.segments.filter((s) => s.kind === 'music')) }
  })
  const worst = [...then].sort((a, b) => b.share - a.share)
  const over = then.filter((x) => x.share >= 0.1)
  row('G', `game music 0.5 s after a spoken line (${then.length})`, 'each < 10%', `${over.length} over; worst ${worst.slice(0, 2).map((x) => `${x.c.replace('v3-then-', '')} ${pct(x.share)}`).join(', ')}`, over.length === 0)
}
{
  const { m, h } = run('v3-speech')
  const share = talkShare(h, m.segments.filter((s) => s.kind === 'speech'))
  row('G', 'generated speech (16 voices, 13 languages)', '> 90%', pct(share), share > 0.9)
  const on = onsets(m, h, ['speech']).sort((a, b) => a - b)
  const within = on.filter((x) => x <= 200).length
  row('G', 'talk start after a pause (the same 16 lines)', `${on.length}/${on.length} within 200 ms`, `${within}/${on.length}, median ${on[on.length >> 1]} ms, max ${on[on.length - 1]} ms`, within === on.length)
  const short = run('v3-short')
  row('G', '  short exclamations (12), talking', '', pct(talkShare(short.h, short.m.segments.filter((s) => s.kind === 'short'))), true)
}
{
  const qn = clipsLike(/^v3-qn\d+-/)
  const yells = qn.reduce((a, c) => a + run(c).h.yells.length, 0)
  row('G', `quiet talk, then 12/18/24 dB louder, uncalibrated (${qn.length} runs)`, '0 yells', String(yells), yells === 0)
  const cal = run('v3-calquiet', true)
  row('G', 'calibrated, 25 s of quiet talk, then the normal voice', '0 yells', String(cal.h.yells.length), cal.h.yells.length === 0)
}
{
  let caught = 0
  let of = 0
  let falseYells = 0
  for (const c of yellClips) {
    const y = yellScore(c, true)
    caught += y.caught
    of += y.of
    falseYells += y.falseYells
  }
  row('G', 'calibrated yells caught (6 runs x 4)', `${of}/${of}`, `${caught}/${of}`, caught === of)
  row('G', 'calibrated false yells anywhere (the same 6 runs)', '0', String(falseYells), falseYells === 0)
  const hot = ['v3-yell-kathy', 'v3-yell-junior', 'v3-yell-tara-hot'].map((c) => yellScore(c))
  const hc = hot.reduce((a, y) => a + y.caught, 0)
  const hf = hot.reduce((a, y) => a + y.falseYells, 0)
  row('G', 'uncalibrated yells, ordinary mic (Kathy -20, Junior -18, Tara -14)', `12/12, 0 false`, `${hc}/12, ${hf} false`, hc === 12 && hf === 0)
}
{
  const { m, h } = run('v3-silence')
  const segs = m.segments.filter((s) => s.kind === 'silence')
  const starts = h.starts.filter((t) => segs.some((s) => inSeg(t, s))).length
  row('G', 'a room with a fan, 50 Hz hum and coil whine', 'no talk start', `${starts} starts, ${pct(talkShare(h, segs))} talking`, starts === 0)
}

const w = [4, Math.max(...rows.map((r) => r.label.length)), Math.max(...rows.map((r) => r.goal.length))]
console.log(`Voice meter bench: verify-voice-r3 clips in ${DIR}, offline\n`)
for (const r of rows) {
  const mark = r.goal ? (r.pass ? 'pass' : 'FAIL') : ''
  console.log(`${r.id.padEnd(w[0])}${r.label.padEnd(w[1] + 2)}${r.goal.padEnd(w[2] + 2)}${mark.padEnd(6)}${r.result}`)
}
const goals = rows.filter((r) => r.goal)
console.log(`\n${goals.filter((r) => r.pass).length} of ${goals.length} goals met`)

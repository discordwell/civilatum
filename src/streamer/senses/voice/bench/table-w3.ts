// The voice meter's scorecard on verify-voicefix-w3-r1's fresh clips: the four defects that check left (short real
// shouts missed, keyboards read as talk, false yells on plain talk into a hot microphone, real speakers under 85%) and
// the cases beside them, each with its goal and a pass or a fail. Offline, like table.ts.
//
// The browser's 10 ms hops start wherever its audio does, and a voice near a threshold reads a few points differently
// on another hop grid (a breathy talker 76.8 to 87.0% talking). So every clip is read on four grids, the audio
// delayed 0, 3, 5 and 7 ms (PHASES=0,5 for fewer), and a goal passes only on all of them.
//
//   node src/streamer/senses/voice/bench/clips-w3.mjs <clips dir> <downloads dir>   # once; downloads: sources-w3.txt
//   npx tsx src/streamer/senses/voice/bench/table-w3.ts <clips dir>
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { HopAnalyser, type Hop } from '../dsp'
import { VoiceMeter } from '../meter'

const DIR = resolve(process.argv[2] ?? 'voice-clips-w3')
if (!existsSync(join(DIR, 'f-speech.json'))) {
  console.error(`No verify-voicefix-w3-r1 clips in ${DIR}. Build them with bench/clips-w3.mjs first.`)
  process.exit(2)
}

interface Segment {
  readonly start: number
  readonly end: number
  readonly kind: string
  readonly what?: string
  readonly over?: number
  readonly dur?: number
}
const manifestOf = (clip: string): { segments: Segment[] } =>
  JSON.parse(readFileSync(join(DIR, `${clip}.json`), 'utf8'))
const PHASES = (process.env.PHASES ?? '0,3,5,7').split(',').map(Number)
let phaseMs = 0 // the delay of the clip's audio in the run being scored
const hopCache = new Map<string, Hop[]>()
function hopsOf(clip: string): Hop[] {
  const key = `${clip}@${phaseMs}`
  const cached = hopCache.get(key)
  if (cached) return cached
  const file = [`${clip}.wav`, `${clip}.flac`].map((f) => join(DIR, f)).find(existsSync)!
  const raw = execFileSync('sox', [file, '-t', 'f32', '-c', '1', '-'], { maxBuffer: 1 << 30 })
  const rate = Number(execFileSync('soxi', ['-r', file]).toString().trim())
  const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4)
  const hops: Hop[] = []
  const analyser = new HopAnalyser(rate)
  analyser.push(new Float32Array(Math.round((rate * phaseMs) / 1000)), () => {})
  analyser.push(pcm, (h) => hops.push(h))
  hopCache.set(key, hops)
  return hops
}
/** A fresh meter over a whole clip, calibrating from its start when asked (the part page's &calibrate=1). */
function listen(clip: string, calibrate = false) {
  const meter = new VoiceMeter()
  if (calibrate) meter.calibrate()
  const readings: { t: number; talking: boolean }[] = []
  const starts: number[] = []
  const yells: number[] = []
  const at = (ms: number) => (ms - phaseMs) / 1000 // the clip's own seconds
  for (const h of hopsOf(clip)) {
    meter.push(h)
    for (const e of meter.drain()) {
      if (e.type === 'reading') readings.push({ t: at(e.reading.atMs), talking: e.reading.talking })
      else if (e.type === 'talk-start') starts.push(at(e.atMs))
      else if (e.type === 'yell') yells.push(at(e.atMs))
    }
  }
  return { readings, starts, yells }
}
type Heard = ReturnType<typeof listen>
const inSeg = (t: number, s: { start: number; end: number }) => t >= s.start && t < s.end
const talkShare = (h: Heard, segs: readonly { start: number; end: number }[]) => {
  const xs = h.readings.filter((r) => segs.some((s) => inSeg(r.t, s)))
  return xs.length ? xs.filter((r) => r.talking).length / xs.length : 0
}
const YELL_LATE = 0.3 // a yell event up to 0.3 s after its segment still belongs to it
const yellIn = (h: Heard, s: Segment) => h.yells.some((t) => t >= s.start && t < s.end + YELL_LATE)
const clipsLike = (re: RegExp) =>
  readdirSync(DIR)
    .filter((f) => f.endsWith('.json') && re.test(f.slice(0, -5)))
    .map((f) => f.slice(0, -5))
    .sort()
const pct = (x: number) => `${(100 * x).toFixed(1)}%`
let rows: { id: string; label: string; goal: string; result: string; pass: boolean }[] = []
const row = (id: string, label: string, goal: string, result: string, pass: boolean) =>
  rows.push({ id, label, goal, result, pass })

function score() {
  // 1. Calibrated yells: real voice-acted shouts (0.3..0.45 s, and held cries over a second) and generated ones.
  {
    let short = 0, shortOf = 0, long = 0, longOf = 0, lean = 0, other = 0
    for (const c of clipsLike(/^f-ryell-soldier/)) {
      const m = manifestOf(c), h = listen(c, true)
      const ys = m.segments.filter((s) => s.kind === 'yell')
      for (const s of ys.filter((s) => (s.over ?? 0) >= 14)) {
        if ((s.dur ?? s.end - s.start) < 0.5) (shortOf++, (short += +yellIn(h, s)))
        else (longOf++, (long += +yellIn(h, s)))
      }
      lean += m.segments.filter((s) => s.kind === 'lean' && yellIn(h, s)).length
      const marked = m.segments.filter((s) => s.kind === 'yell' || s.kind === 'lean')
      other += h.yells.filter((t) => !marked.some((s) => t >= s.start && t < s.end + YELL_LATE)).length
    }
    const shouts = 'calibrated real shouts under 0.5 s, 14..20 dB over normal'
    row('1', shouts, '80%, as 04f8665', `${short}/${shortOf}`, short >= 0.8 * shortOf)
    row('1', 'calibrated real yells over a second', 'all', `${long}/${longOf}`, long === longOf)
    const louder = `${lean} on louder lines, ${other} elsewhere`
    row('1', 'calibrated real lines 6 dB louder, and elsewhere: yells', '0', louder, lean + other === 0)
    let tts = 0, ttsOf = 0, ttsFalse = 0
    for (const c of clipsLike(/^f-yell-/)) {
      const m = manifestOf(c), h = listen(c, true)
      const ys = m.segments.filter((s) => s.kind === 'yell')
      ttsOf += ys.length
      tts += ys.filter((s) => yellIn(h, s)).length
      ttsFalse += h.yells.filter((t) => !ys.some((s) => t >= s.start && t < s.end + YELL_LATE)).length
    }
    const label = `calibrated generated yells (${clipsLike(/^f-yell-/).length} runs)`
    row('1', label, 'all, 0 false', `${tts}/${ttsOf}, ${ttsFalse} false`, tts === ttsOf && ttsFalse === 0)
  }

  // 2. Keyboards: alone, and right after a line (the player says something, then types the prompt).
  {
    let n = 0, talk = 0, starts = 0
    const per: string[] = []
    for (const c of ['f-typing', 'f-typing3'].filter((c) => existsSync(join(DIR, `${c}.json`)))) {
      const m = manifestOf(c), h = listen(c)
      for (const s of m.segments.filter((s) => s.kind === 'typing')) {
        const xs = h.readings.filter((r) => inSeg(r.t, s))
        const k = xs.filter((r) => r.talking).length
        const st = h.starts.filter((t) => inSeg(t, s)).length
        n += xs.length
        talk += k
        starts += st
        if (k || st) per.push(`${s.what} ${pct(k / xs.length)}`)
      }
    }
    const result = `${pct(talk / n)}, ${starts} starts${per.length ? `: ${per.join(', ')}` : ''}`
    const keyboards = 'fresh keyboards alone (Commons recordings, -12 and -4 dBFS)'
    row('2', keyboards, '0%, no talk start', result, talk === 0 && starts === 0)
    if (existsSync(join(DIR, 'f-talktype.json'))) {
      const m = manifestOf('f-talktype'), h = listen('f-talktype')
      const ty = m.segments.filter((s) => s.kind === 'typing')
      const late = ty.map((s) => ({ start: s.start + 0.5, end: s.end }))
      const st = h.starts.filter((t) => ty.some((s) => inSeg(t, s))).length
      const after = `${pct(talkShare(h, late))} talking, ${st} talk starts`
      row('2', '  typing 0.3 s after a line, past its first 0.5 s', '', after, true)
    }
  }

  // 3. Before calibration: plain talk whose level jumps (16 voices, peaks cycling -6, -10, -14, -20 dBFS), quiet talk
  // then the normal voice; and yells at an ordinary microphone.
  {
    const h = listen('f-speech')
    const jumps = 'uncalibrated plain talk, peaks cycling -6..-20 dBFS: yells'
    row('3', jumps, '0', String(h.yells.length), h.yells.length === 0)
    const qn = clipsLike(/^f-qn/)
    const qy = qn.reduce((a, c) => a + listen(c).yells.length, 0)
    row('3', `uncalibrated quiet talk, then 12/18/24 dB louder (${qn.length} runs): yells`, '0', String(qy), qy === 0)
    if (existsSync(join(DIR, 'f-calquiet.json'))) {
      const y = listen('f-calquiet', true).yells.length
      row('3', 'calibrated, 25 s of quiet talk, then the normal voice: yells', '0', String(y), y === 0)
    }
    const ord = clipsLike(/^f-yell-.*-(24|30)$/)
    let c = 0, of = 0
    for (const clip of ord) {
      const m = manifestOf(clip), hh = listen(clip)
      const ys = m.segments.filter((s) => s.kind === 'yell')
      of += ys.length
      c += ys.filter((s) => yellIn(hh, s)).length
    }
    row('3', '  uncalibrated generated yells, normal voice at -24 and -30 dB RMS', '', `${c}/${of}`, true)
  }

  // 4. Real speakers (12 BBC voices), each read whole into a fresh meter; and the generated speech.
  {
    const per: { who: string; share: number }[] = []
    let falseYells = 0
    for (const c of clipsLike(/^f-real\d$/)) {
      const m = manifestOf(c), h = listen(c)
      falseYells += listen(c, true).yells.length + h.yells.length
      const by = new Map<string, Segment[]>()
      for (const s of m.segments) if (s.kind === 'speech' && s.what) by.set(s.what, [...(by.get(s.what) ?? []), s])
      for (const [who, segs] of by) per.push({ who: who.replace(/@.*/, ''), share: talkShare(h, segs) })
    }
    per.sort((a, b) => a.share - b.share)
    const under = per.filter((p) => p.share < 0.85)
    const lowest = `${under.length} under, lowest ${per[0].who} ${pct(per[0].share)}`
    row('4', `real speakers talking, each (${per.length} BBC voices)`, 'each >= 85%', lowest, under.length === 0)
    row('4', '  per speaker', '', per.map((p) => `${p.who} ${Math.round(100 * p.share)}`).join(' '), true)
    row('4', 'real speakers, plain talk, calibrated and not: yells', '0', String(falseYells), falseYells === 0)
    const m = manifestOf('f-speech'), h = listen('f-speech')
    const share = talkShare(h, m.segments.filter((s) => s.kind === 'speech'))
    row('4', 'generated speech (16 voices)', '> 90%', pct(share), share > 0.9)
  }

}

// Each phase's rows, then one row per goal: its results on every grid, passing only if all pass.
const runs = PHASES.map((p) => {
  phaseMs = p
  rows = []
  score()
  return rows
})
rows = runs[0].map((r, i) => ({
  ...r,
  result: runs.map((rs) => rs[i].result).join(' | '),
  pass: runs.every((rs) => rs[i].pass),
}))
const w = [3, Math.max(...rows.map((r) => r.label.length)), Math.max(...rows.map((r) => r.goal.length))]
console.log(`Voice meter bench: verify-voicefix-w3-r1 clips in ${DIR}, offline, delayed ${PHASES.join(', ')} ms\n`)
for (const r of rows) {
  const mark = r.goal ? (r.pass ? 'pass' : 'FAIL') : ''
  console.log(`${r.id.padEnd(w[0])}${r.label.padEnd(w[1] + 2)}${r.goal.padEnd(w[2] + 2)}${mark.padEnd(6)}${r.result}`)
}
const goals = rows.filter((r) => r.goal)
console.log(`\n${goals.filter((r) => r.pass).length} of ${goals.length} goals met`)

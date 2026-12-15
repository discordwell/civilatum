// Makes the fake-microphone clips the voice meter is measured on, each with a manifest of what is where in time.
// macOS `say` speaks; sox cuts, synthesizes (keys, clicks, music, room) and mixes. Needs macOS with sox installed.
//
//   node src/streamer/senses/voice/bench/clips.mjs <out dir>
//
// Every clip opens with 1 s of room tone, a 1 kHz beep (0.1 s) and 1.9 s more room: the measurement finds the beep in
// the meter's hops to line the page's clock up with the file's, since Chrome starts the file when the device opens.
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const OUT = resolve(process.argv[2] ?? 'voice-clips')
const TMP = join(OUT, 'tmp')
const SR = 48000
export const BEEP_AT = 1.0
rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })

let n = 0
const tmp = (ext = 'wav') => join(TMP, `${n++}.${ext}`)
const sox = (...a) => execFileSync('sox', a.flat().map(String), { stdio: ['ignore', 'ignore', 'pipe'] })
const len = (f) => Number(execFileSync('soxi', ['-D', f]).toString().trim())
const mono = ['-r', SR, '-c', 1, '-b', 16]
let seed = 11
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const pick = (xs) => xs[Math.floor(rnd() * xs.length)]

/** Speech, trimmed of its leading and trailing silence, peak-normalized to `peakDb` (normal talk is -6). */
function speak(text, voice, { rate, peakDb = -6, cents = 0, drive = 0 } = {}) {
  const aiff = tmp('aiff')
  execFileSync('say', ['-v', voice, ...(rate ? ['-r', String(rate)] : []), '-o', aiff, text])
  const wav = tmp()
  const fx = [
    ...(cents ? ['pitch', cents] : []),
    ...(drive ? ['overdrive', drive] : []),
    'silence', 1, 0.01, '0.3%', 'reverse', 'silence', 1, 0.01, '0.3%', 'reverse', 'gain', '-n', peakDb,
  ]
  sox(aiff, ...mono, wav, ...fx)
  return wav
}
const silence = (sec) => {
  const f = tmp()
  sox('-n', ...mono, f, 'trim', 0, sec)
  return f
}
const concat = (parts) => {
  const f = tmp()
  sox(parts, f)
  return f
}
const mix = (...files) => {
  const f = tmp()
  sox('-m', ...files.map((x) => ['-v', 1, x]), f)
  return f
}

/** A mechanical keyboard: per key a sharp click, a low thock from the case (a short damped tone, which is the hard
 *  part: it is periodic for a few milliseconds) and a quieter release click. Bursts at a typist's pace. */
function keyboard(sec, { peakDb = -10, keysPerSec = 9 } = {}) {
  const key = () => {
    const click = tmp()
    sox('-n', ...mono, click, 'synth', 0.006, 'whitenoise', 'highpass', 1800, 'fade', 0, 0.006, 0.005)
    const thock = tmp()
    const hz = 140 + Math.round(rnd() * 160)
    sox('-n', ...mono, thock, 'synth', 0.045, 'sine', hz, 'fade', 'l', 0, 0.045, 0.04, 'gain', -4)
    const thud = tmp()
    sox('-n', ...mono, thud, 'synth', 0.03, 'brownnoise', 'lowpass', 700, 'fade', 0, 0.03, 0.028, 'gain', -2)
    const ping = tmp()
    sox('-n', ...mono, ping, 'synth', 0.03, 'sine', 3000 + Math.round(rnd() * 1500), 'fade', 'l', 0, 0.03, 0.03, 'gain', -16)
    const press = mix(click, thock, thud, ping)
    const rel = tmp()
    sox(click, rel, 'gain', -9)
    return concat([press, silence(0.05 + rnd() * 0.04), rel])
  }
  const keys = Array.from({ length: 6 }, key)
  const parts = []
  let t = 0
  while (t < sec) {
    // A word: 3 to 7 keys, then a space-bar pause; now and then a longer think.
    const word = 3 + Math.floor(rnd() * 5)
    for (let i = 0; i < word && t < sec; i++) {
      const gap = Math.max(0, 1 / keysPerSec - 0.1 + rnd() * 0.06)
      parts.push(pick(keys), silence(gap))
      t += 0.1 + gap
    }
    const think = rnd() < 0.15 ? 0.6 + rnd() * 0.8 : 0.08 + rnd() * 0.1
    parts.push(silence(think))
    t += think
  }
  const f = tmp()
  sox(concat(parts), f, 'trim', 0, sec, 'gain', '-n', peakDb)
  return f
}

/** A mouse: press and release ticks 60 to 110 ms apart, a click or a double click every half second or so. */
function mouse(sec, { peakDb = -14 } = {}) {
  const tick = tmp()
  sox('-n', ...mono, tick, 'synth', 0.004, 'whitenoise', 'highpass', 2500, 'fade', 0, 0.004, 0.003)
  const parts = []
  let t = 0
  while (t < sec) {
    const dbl = rnd() < 0.3
    const one = [tick, silence(0.06 + rnd() * 0.05), tick]
    const seq = dbl ? [...one, silence(0.08), ...one] : one
    const pause = 0.25 + rnd() * 0.6
    parts.push(...seq, silence(pause))
    t += (dbl ? 0.35 : 0.12) + pause
  }
  const f = tmp()
  sox(concat(parts), f, 'trim', 0, sec, 'gain', '-n', peakDb)
  return f
}

const note = (hz, sec, wave = 'square', db = -6) => {
  const f = tmp()
  sox('-n', ...mono, f, 'synth', sec, wave, hz, 'fade', 'q', 0.005, sec, 0.02, 'gain', db)
  return f
}
const hz = (name) => {
  const m = name.match(/^([A-G])(#?)(\d)$/)
  const semis = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 }[m[1]] + (m[2] ? 1 : 0) + (Number(m[3]) - 4) * 12
  return 440 * 2 ** (semis / 12)
}

/** Game audio: the chord bed the prototype read as talk 28% of the time, a chiptune melody over a bass, a slot jingle
 *  with coins, gunfire, and a held synth pad. Each piece is a few seconds; returns [file, label] pairs. */
function gameAudio() {
  const bed = tmp()
  sox('-n', ...mono, bed, 'synth', 8, 'pluck', 'C3', 'pluck', 'E3', 'pluck', 'G3', 'tremolo', 3, 60, 'gain', '-n', -8)
  const tune = ['E4', 'G4', 'A4', 'G4', 'E4', 'D4', 'C4', 'D4', 'E4', 'E4', 'D4', 'C4', 'A3', 'C4', 'D4', 'E4']
  const lead = concat(Array.from({ length: 2 }, () => tune.map((x) => note(hz(x), 0.25, 'square', -10))).flat())
  const bass = concat(Array.from({ length: 8 }, (_, i) => note(hz(['C2', 'G2', 'A2', 'F2'][i % 4]), 1, 'triangle', -8)))
  const chip = tmp()
  sox(mix(lead, bass), chip, 'trim', 0, 8, 'gain', '-n', -8)
  const arp = ['C5', 'E5', 'G5', 'C6', 'G5', 'E5']
  const jingleNotes = Array.from({ length: 4 }, () => arp.map((x) => note(hz(x), 0.09, 'triangle', -8))).flat()
  const coin = concat([note(988, 0.08, 'square', -12), note(1319, 0.25, 'square', -12)])
  const jingle = tmp()
  sox(concat([...jingleNotes, coin, silence(0.3), coin, silence(0.2), ...jingleNotes, coin]), jingle, 'gain', '-n', -8)
  const shot = tmp()
  sox('-n', ...mono, shot, 'synth', 0.25, 'brownnoise', 'synth', 0.25, 'whitenoise', 'mix', 'fade', 'l', 0, 0.25, 0.24, 'gain', '-n', -6)
  const guns = concat(Array.from({ length: 10 }, () => [shot, silence(0.1 + rnd() * 0.4)]).flat())
  const pad = tmp()
  sox('-n', ...mono, pad, 'synth', 5, 'sawtooth', 'A2', 'sawtooth', 'E3', 'sawtooth', 'A3', 'lowpass', 900, 'gain', '-n', -10)
  // A held organ chord with a tremolo: steady music that does not decay the way the plucked bed does.
  const organ = tmp()
  sox('-n', ...mono, organ, 'synth', 6, 'sine', 'C3', 'sine', 'E3', 'sine', 'G3', 'sine', 'C4', 'tremolo', 5, 40, 'gain', '-n', -8)
  return [[bed, 'chord-bed'], [chip, 'chiptune'], [jingle, 'slot-jingle'], [guns, 'gunfire'], [pad, 'synth-pad'], [organ, 'organ']]
}

/** A timeline of pieces with labelled spans. */
class Track {
  constructor() {
    this.files = []
    this.t = 0
    this.segments = []
  }
  add(file, label) {
    const d = len(file)
    if (label) this.segments.push({ start: +this.t.toFixed(3), end: +(this.t + d).toFixed(3), ...label })
    this.files.push(file)
    this.t += d
    return this
  }
  gap(sec, label) {
    return this.add(silence(sec), label)
  }
  /** Writes `<name>.wav` (room tone mixed under everything) and `<name>.json`. */
  write(name, { room = -62, hum = false } = {}) {
    const dry = tmp()
    sox(this.files, dry)
    const d = len(dry)
    const floor = tmp()
    sox('-n', ...mono, floor, 'synth', d, 'pinknoise', 'gain', room)
    const beds = [floor]
    if (hum) {
      // Mains hum and its harmonics, steady at 60 Hz: periodic, in the voice's range, and never a voice.
      const h = tmp()
      sox('-n', ...mono, h, 'synth', d, 'sine', 60, 'synth', d, 'sine', 'mix', 120, 'synth', d, 'sine', 'mix', 180, 'gain', -52)
      beds.push(h)
    }
    const out = join(OUT, `${name}.wav`)
    sox('-m', dry, ...beds, '-b', 16, out)
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ file: `${name}.wav`, seconds: +d.toFixed(3), beepAt: BEEP_AT, segments: this.segments }, null, 1))
    console.log(`${name}.wav  ${d.toFixed(1)} s  ${this.segments.length} segments`)
  }
}

function lead() {
  const beep = tmp()
  sox('-n', ...mono, beep, 'synth', 0.1, 'sine', 1000, 'gain', -8)
  return new Track().gap(BEEP_AT).add(beep, { kind: 'beep' }).gap(1.9)
}

const VOICES = ['Samantha', 'Daniel', 'Fred', 'Rocko (English (US))', 'Karen', 'Reed (English (US))', 'Eddy (English (US))',
  'Flo (English (UK))', 'Albert', 'Ralph', 'Sandy (English (US))', 'Grandpa (English (US))']
const LINES = [
  'okay chat, one more spin on the gacha', 'the agent is writing the lobby script right now',
  'wait wait wait, read the error, read it', 'I am prompting it to build the island first',
  'roblox studio keeps crashing on me, unbelievable', 'that is actually so clean, look at this code',
  'we are gonna deploy it right now, no testing', 'why is the car flying, what is going on',
  'chat, should I spin again or go back to coding', 'the prompt was too long, it forgot everything',
  'okay the leaderboard works, the leaderboard actually works', 'give me one second, I am reading the inbox',
]
const GREETING = "hi chat, what's up, welcome in, how are we doing today"

// 1. Speech: the greeting, then twelve lines by twelve voices at a normal level, some fast, with pauses between.
{
  const tr = lead()
  tr.add(speak(GREETING, 'Samantha'), { kind: 'speech', text: GREETING, voice: 'Samantha' }).gap(1.5, { kind: 'pause' })
  LINES.forEach((text, i) => {
    const voice = VOICES[i % VOICES.length]
    tr.add(speak(text, voice, { rate: i % 3 === 2 ? 250 : undefined }), { kind: 'speech', text, voice })
    tr.gap(1 + (i % 4) * 0.5, { kind: 'pause' })
  })
  tr.write('speech')
}

// 2. Yelling: the greeting at a normal level (the calibration), then normal lines, a loud-but-not-yelling line
// (+5 dB), quiet lines, and yells: pitched up and driven into clipping, as a voice is when it yells.
{
  const tr = lead()
  tr.add(speak(GREETING, 'Rocko (English (US))'), { kind: 'speech', text: GREETING }).gap(1.5, { kind: 'pause' })
  const YELLS = ['LETS GO', 'NO WAY CHAT', 'WHAT ARE YOU DOING', 'ARE YOU KIDDING ME', 'JACKPOT JACKPOT']
  YELLS.forEach((y, i) => {
    const normal = LINES[i]
    tr.add(speak(normal, 'Rocko (English (US))'), { kind: 'speech', text: normal }).gap(1.2, { kind: 'pause' })
    if (i === 1) tr.add(speak(LINES[6], 'Rocko (English (US))', { peakDb: -1 }), { kind: 'loud', text: LINES[6] }).gap(1.2, { kind: 'pause' })
    if (i === 3) tr.add(speak(LINES[7], 'Rocko (English (US))', { peakDb: -18 }), { kind: 'quiet', text: LINES[7] }).gap(1.2, { kind: 'pause' })
    tr.add(speak(y, 'Rocko (English (US))', { rate: 230, cents: 300 + 50 * i, drive: 10, peakDb: -0.5 }), { kind: 'yell', text: y })
    tr.gap(1.5, { kind: 'pause' })
  })
  tr.write('yell')
}

// 3. Typing: a mechanical keyboard right by the microphone, a fast burst, then mouse clicks; nobody talks.
{
  const tr = lead()
  tr.add(keyboard(12), { kind: 'typing', what: 'keyboard' }).gap(1, { kind: 'pause' })
  tr.add(keyboard(6, { keysPerSec: 14, peakDb: -6 }), { kind: 'typing', what: 'fast keyboard' }).gap(1, { kind: 'pause' })
  tr.add(mouse(8), { kind: 'typing', what: 'mouse' }).gap(1, { kind: 'pause' })
  tr.write('typing')
}

// 4. Music and game sound from speakers, nobody talking.
{
  const tr = lead()
  for (const [file, what] of gameAudio()) tr.add(file, { kind: 'music', what }).gap(1, { kind: 'pause' })
  tr.write('music')
}

// 5. Silence: a room with mains hum, nobody there.
{
  const tr = lead()
  tr.gap(20, { kind: 'silence' })
  tr.write('silence', { hum: true })
}

// 6. Quiet then normal (18 dB louder), no calibration: the prototype read the jump as yelling for 3.5 s. One player
// is one voice, so each clip keeps to one: a higher one and a lower one.
for (const [name, voice] of [['quiet-normal', 'Samantha'], ['quiet-normal-low', 'Daniel']]) {
  const tr = lead()
  const q = (text) => tr.add(speak(text, voice, { peakDb: -24 }), { kind: 'quiet', text }).gap(1, { kind: 'pause' })
  const nm = (text) => tr.add(speak(text, voice), { kind: 'speech', text }).gap(1, { kind: 'pause' })
  ;[0, 1, 2].forEach((i) => q(LINES[i]))
  ;[3, 4, 5].forEach((i) => nm(LINES[i]))
  q(LINES[6])
  ;[7, 8].forEach((i) => nm(LINES[i]))
  tr.write(name)
}

// 7. Talking over things: lines over the game music, then lines while typing (two-track play).
{
  const tr = lead()
  const [[bed], [chip]] = gameAudio()
  const over = (text, voice, under) => {
    const s = speak(text, voice)
    const d = len(s)
    const u = tmp()
    sox(under, u, 'trim', 0, d + 0.8, 'gain', -6)
    const padded = concat([silence(0.4), s, silence(0.4)])
    tr.add(silence(0.01))
    const start = tr.t
    tr.add(mix(padded, u))
    tr.segments.push({ kind: 'speech', text, under: 'music', start: +(start + 0.4).toFixed(3), end: +(start + 0.4 + d).toFixed(3) })
    tr.gap(1, { kind: 'pause' })
  }
  over(LINES[0], 'Samantha', bed)
  over(LINES[1], 'Daniel', chip)
  over(LINES[9], 'Fred', bed)
  const k = keyboard(30, { peakDb: -12 })
  let at = 0
  for (const [text, voice] of [[LINES[3], 'Samantha'], [LINES[10], 'Daniel'], [LINES[11], 'Karen']]) {
    const s = speak(text, voice)
    const d = len(s)
    const u = tmp()
    sox(k, u, 'trim', at, d + 0.8)
    at += d + 1
    const start = tr.t
    tr.add(mix(concat([silence(0.4), s, silence(0.4)]), u))
    tr.segments.push({ kind: 'speech', text, under: 'typing', start: +(start + 0.4).toFixed(3), end: +(start + 0.4 + d).toFixed(3) })
    tr.gap(1, { kind: 'pause' })
  }
  tr.write('talk-over')
}
// 8. Echo: the player talks while the game's music plays from speakers. `echo-mic` is what the microphone hears (the
// voice over the music); `echo-play` is the music alone on the same timeline, for the page to play (bench/echo.mjs),
// so the browser's echo canceller has the sound it should take out.
{
  const [, [chip], [jingle], , , [organ]] = gameAudio()
  const tr = lead()
  const voices = ['Samantha', 'Daniel', 'Karen', 'Rocko (English (US))', 'Fred', 'Flo (English (UK))']
  tr.gap(2, { kind: 'music', what: 'alone' })
  voices.forEach((voice, i) => {
    tr.add(speak(LINES[i], voice), { kind: 'speech', under: 'music', text: LINES[i] })
    tr.gap(2.5, { kind: 'music', what: 'alone' })
  })
  const bedFile = tmp()
  sox(concat([chip, jingle, organ, chip, jingle, organ]), bedFile, 'trim', 0, tr.t - 3 + 0.01)
  const play = join(OUT, 'echo-play.wav')
  sox(concat([silence(3), bedFile]), '-b', 16, play)
  const quieter = tmp()
  sox(play, quieter, 'gain', -6)
  tr.files = [mix(concat(tr.files), quieter)]
  tr.write('echo-mic')
}
rmSync(TMP, { recursive: true, force: true })

// verify-voice-r3's clips (copied from its scratch tools unchanged in logic), from material none of the builder,
// verify-r1/r2 or fix-r1/r2 tuned on or held out: macOS voices speaking their own languages (de, fr, it, nl, es, pt, ru,
// pl, ja, ko, sv, hi, ar) and three lightly used English voices on new lines; real speech from the BBC voice project on
// Wikimedia Commons; game music from OpenGameArt (sources-r3.txt); real typing recordings. table.ts scores them.
// Each clip: 1 s room, a 1 kHz beep, 1.9 s room, then labelled segments. <name>.wav (48 kHz mono 16-bit) + .json.
//   node clips-r3.mjs <out> <downloads dir>
// The downloads dir holds music/ (sources-r3.txt), real/ and real-b/ (one BBC voice project .flac per speaker: bailey,
// brand, french, mack, minchin, skinner, tate; brydon, evans, robinson, whittaker), typing/ (wav recordings).
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const [outArg, dlArg] = process.argv.slice(2)
const OUT = resolve(outArg), DL = resolve(dlArg)
const TOOLS = new URL('.', import.meta.url).pathname
const only = process.env.ONLY ? process.env.ONLY.split(',') : null
const TMP = join(OUT, 'tmp')
rmSync(TMP, { recursive: true, force: true })
mkdirSync(TMP, { recursive: true })
const SR = 48000
const mono = ['-r', SR, '-c', 1, '-b', 16]
let n = 0
const tmp = (ext = 'wav') => join(TMP, `${n++}.${ext}`)
const sox = (...a) => execFileSync('sox', a.flat().map(String), { stdio: ['ignore', 'ignore', 'pipe'] })
const len = (f) => Number(execFileSync('soxi', ['-D', f]).toString().trim())
const silence = (sec) => { const f = tmp(); sox('-n', ...mono, f, 'trim', 0, sec); return f }
const vad = (f) => JSON.parse(execFileSync('python3', ['-I', join(TOOLS, 'vad.py'), f]).toString())

function speak(text, voice, { rate, peakDb = -8, cents = 0, drive = 0 } = {}) {
  const aiff = tmp('aiff')
  execFileSync('say', ['-v', voice, ...(rate ? ['-r', String(rate)] : []), '-o', aiff, text])
  const wav = tmp()
  sox(aiff, ...mono, wav, ...(cents ? ['pitch', cents] : []), ...(drive ? ['overdrive', drive] : []),
    'silence', 1, 0.01, '0.3%', 'reverse', 'silence', 1, 0.01, '0.3%', 'reverse', 'gain', '-n', peakDb)
  return wav
}
function excerpt(file, from, sec, peakDb = -10, fx = []) {
  const f = tmp()
  sox(file, ...mono, f, 'remix', '-', 'trim', from, sec, ...fx, 'gain', '-n', peakDb)
  return f
}

class Track {
  constructor() { this.files = []; this.t = 0; this.segments = [] }
  add(file, label) {
    const d = len(file)
    if (label) this.segments.push({ start: +this.t.toFixed(3), end: +(this.t + d).toFixed(3), ...label })
    this.files.push(file); this.t += d; return this
  }
  // A real recording: its own speech regions become 'speech' segments and the gaps between them 'pause'.
  addReal(file, what) {
    const d = len(file)
    let last = 0
    for (const [a, b] of vad(file)) {
      if (a > last) this.segments.push({ start: +(this.t + last).toFixed(3), end: +(this.t + a).toFixed(3), kind: 'pause', what })
      this.segments.push({ start: +(this.t + a).toFixed(3), end: +(this.t + b).toFixed(3), kind: 'speech', what })
      last = b
    }
    if (d > last) this.segments.push({ start: +(this.t + last).toFixed(3), end: +(this.t + d).toFixed(3), kind: 'pause', what })
    this.files.push(file); this.t += d; return this
  }
  gap(sec, label = { kind: 'pause' }) { return this.add(silence(sec), label) }
  write(name, { room = -60, extra = [] } = {}) {
    const dry = tmp(); sox(this.files, dry)
    const d = len(dry)
    const floor = tmp(); sox('-n', ...mono, floor, 'synth', d, 'pinknoise', 'gain', room)
    const beds = [floor]
    for (const make of extra) beds.push(make(d))
    const out = join(OUT, `${name}.wav`)
    sox('-m', dry, ...beds, '-b', 16, out)
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ file: `${name}.wav`, seconds: +d.toFixed(3), beepAt: 1.0, segments: this.segments }, null, 1))
    console.log(`${name}.wav ${d.toFixed(1)} s, ${this.segments.length} segments`)
  }
}
const lead = () => { const b = tmp(); sox('-n', ...mono, b, 'synth', 0.1, 'sine', 1000, 'gain', -8); return new Track().gap(1.0, null).add(b, { kind: 'beep' }).gap(1.9, null) }
const want = (name) => !only || only.includes(name)

// 1. Speech: voices nobody used, most in their own language; peaks -6..-20 dBFS; some fast.
const INTL = [
  ['Anna', 'Okay Leute, jetzt bauen wir das Auto noch einmal neu, das ist doch verrückt.'],
  ['Thomas', "Attends, attends, regarde ça, la voiture vole encore une fois, c'est incroyable."],
  ['Alice', "Ragazzi, guardate questo codice, non ho idea di cosa stia facendo l'agente."],
  ['Xander', 'Oké chat, we gaan nu de wagen repareren, nog één keer proberen.'],
  ['Mónica', 'No puede ser, otra vez se ha caído el juego, de verdad no lo entiendo.'],
  ['Luciana', 'Gente, olha isso aqui, o carro está andando de lado no meio da estrada.'],
  ['Milena', 'Подождите, подождите, я сейчас всё исправлю, дайте мне одну секунду.'],
  ['Zosia', 'Czekajcie, zaraz to naprawię, to jest naprawdę śmieszne.'],
  ['Kyoko', 'ちょっと待って、このゲーム、また壊れちゃったよ、信じられない。'],
  ['Yuna', '잠깐만요, 이 코드 좀 보세요, 진짜 말도 안 돼요.'],
  ['Alva', 'Vänta lite, titta på det här, bilen flyger igen, det är helt sjukt.'],
  ['Lekha', 'रुको रुको, यह देखो, गाड़ी फिर से उड़ रही है, कमाल है।'],
  ['Majed', 'انتظروا قليلا، سأصلح هذه المشكلة الآن، لا تقلقوا.'],
  ['Kathy', 'alright chat, give me two minutes, the planner is still thinking about the wheels'],
  ['Junior', 'nah nah nah, that is not a bug, that is a feature, trust me on this one'],
  ['Tara (English (India))', 'who sent the twenty gifted subs, thank you so much, welcome in everybody'],
]
if (want('v3-speech')) {
  const tr = lead()
  INTL.forEach(([voice, text], i) => {
    tr.add(speak(text, voice, { rate: i % 4 === 1 ? 260 : undefined, peakDb: [-6, -10, -14, -20][i % 4] }), { kind: 'speech', text, voice })
    tr.gap(1.1 + (i % 3) * 0.6)
  })
  tr.write('v3-speech')
}
// 2. Short exclamations, pitch-shifted so even the English voices are new.
const SHORT = [['Kathy', 'oh my god', -200], ['Junior', 'dude', 300], ['Tara (English (India))', 'insane', 0], ['Anna', 'nein', 0],
  ['Thomas', 'quoi', 0], ['Junior', 'stop', -300], ['Kathy', 'go go go', 200], ['Xander', 'ja', 0], ['Luciana', 'nossa', 0],
  ['Tara (English (India))', 'why', 300], ['Milena', 'да', 0], ['Kathy', 'no shot', 0]]
if (want('v3-short')) {
  const tr = lead()
  SHORT.forEach(([voice, text, cents], i) => {
    tr.add(speak(text, voice, { cents, peakDb: [-8, -14][i % 2] }), { kind: 'short', text, voice: `${voice}${cents ? ` ${cents}c` : ''}` })
    tr.gap(1.4)
  })
  tr.write('v3-short')
}
// 3. Real speech: BBC voice project clips (Commons), each whole, at its own peak; speech regions labelled by vad.py.
if (want('v3-real')) {
  const dir = join(DL, 'real')
  const files = readdirSync(dir).filter((f) => f.endsWith('.flac')).sort()
  const halves = [files.slice(0, Math.ceil(files.length / 2)), files.slice(Math.ceil(files.length / 2))]
  halves.forEach((part, h) => {
    const tr = lead()
    part.forEach((f, i) => {
      const peak = [-6, -12, -18][i % 3]
      const w = tmp(); sox(join(dir, f), ...mono, w, 'remix', '-', 'trim', 0, 24, 'gain', '-n', peak)
      tr.addReal(w, `${f.replace('.flac', '')}@${peak}`)
      tr.gap(1.5)
    })
    tr.write(`v3-real${h + 1}`)
  })
}
// 4. Music alone: each piece its own clip (a fresh meter), loud, quiet and through a small room.
const MUSIC = existsSync(join(DL, 'music')) ? readdirSync(join(DL, 'music')).filter((f) => /\.(ogg|oga|flac|opus|mp3|wav)$/.test(f)).sort() : []
for (const f of MUSIC) {
  const name = f.replace(/\.[^.]+$/, '')
  const d = len(join(DL, 'music', f))
  const from = Math.min(30, Math.max(0, d / 3))
  const later = Math.max(from + 14, Math.min(d - 15, d * 0.6))
  for (const [tag, at, peak, fx] of [['loud', from, -10, []], ['loud2', later, -10, []], ['quiet', from, -24, []], ['room', from, -10, ['reverb', 70, 50, 60]]]) {
    const clip = `v3-m-${name}-${tag}`
    if (!want(clip) && !want('v3-music')) continue
    const tr = lead()
    tr.add(excerpt(join(DL, 'music', f), at, 14, peak, fx), { kind: 'music', what: `${name}:${tag}@${at.toFixed(0)}` })
    tr.gap(1)
    tr.write(clip)
  }
}
// 5. Typing alone: fresh recordings, ordinary and hot, plus one over mains hum.
const TYPING = existsSync(join(DL, 'typing')) ? readdirSync(join(DL, 'typing')).filter((f) => /\.(ogg|oga|flac|opus|mp3|wav)$/.test(f)).sort() : []
if (want('v3-typing') && TYPING.length) {
  const tr = lead()
  for (const f of TYPING) {
    const d = len(join(DL, 'typing', f))
    const sec = Math.min(14, d - 1)
    tr.add(excerpt(join(DL, 'typing', f), 0.5, sec, -10), { kind: 'typing', what: `${f}:-10` }).gap(1)
    tr.add(excerpt(join(DL, 'typing', f), Math.max(0.5, d - sec - 0.5), sec, -3), { kind: 'typing', what: `${f}:-3` }).gap(1)
  }
  tr.write('v3-typing')
  const tr2 = lead()
  for (const f of TYPING) {
    const d = len(join(DL, 'typing', f))
    tr2.add(excerpt(join(DL, 'typing', f), 0.5, Math.min(12, d - 1), -8), { kind: 'typing', what: `${f}+hum50` }).gap(1)
  }
  tr2.write('v3-typing-hum', { extra: [(d) => { const f = tmp(); sox('-n', ...mono, f, 'synth', d, 'sine', 50, 'synth', d, 'sine', 'mix', 100, 'synth', d, 'sine', 'mix', 150, 'gain', -38); return f }] })
}
// 6. Silence and the silence counter: a room with a fan, 50 Hz hum and a PC's coil whine, with two lines in it.
if (want('v3-silence')) {
  const tr = lead()
  tr.gap(9, { kind: 'silence' })
  tr.add(speak('okay chat, I am back, what did I miss', 'Kathy', { peakDb: -10 }), { kind: 'speech', voice: 'Kathy' })
  tr.gap(7, { kind: 'silence' })
  tr.add(speak('Na gut, weiter geht es.', 'Anna', { peakDb: -12 }), { kind: 'speech', voice: 'Anna' })
  tr.gap(12, { kind: 'silence' })
  tr.write('v3-silence', { room: -52, extra: [
    (d) => { const f = tmp(); sox('-n', ...mono, f, 'synth', d, 'brownnoise', 'lowpass', 400, 'gain', -44); return f },
    (d) => { const f = tmp(); sox('-n', ...mono, f, 'synth', d, 'sine', 50, 'synth', d, 'sine', 'mix', 100, 'synth', d, 'sine', 'mix', 150, 'gain', -46); return f },
    (d) => { const f = tmp(); sox('-n', ...mono, f, 'synth', d, 'sine', 2400, 'gain', -62); return f },
  ] })
}
// 7. Yells among normal talk, for the calibrated and uncalibrated meter: three normal lines first (calibration hears
// them), then normal lines, yells (+12..+18 dB, pitched up 3..6 semitones, a little drive), a +6 dB lean-in that is not
// a yell, and a one-word yell.
function yellClip(name, voice, normalPeak) {
  const tr = lead()
  const N = (text, label = 'normal', peak = normalPeak) => tr.add(speak(text, voice, { peakDb: peak }), { kind: label === 'normal' ? 'normal' : label, text, voice })
  const Y = (text, over, cents) => tr.add(speak(text, voice, { peakDb: normalPeak + over, cents, drive: 6 }), { kind: 'yell', text, voice, over })
  N('hi chat, what is up, welcome in everybody'); tr.gap(0.6)
  N('today we are finishing the car game for real'); tr.gap(0.6)
  N('first let me check what the agents did overnight'); tr.gap(1.5)
  N('okay so the build is loading right now'); tr.gap(1.2)
  Y('what did it just do', 14, 400); tr.gap(1.5)
  N('let me read the error message carefully'); tr.gap(1.2)
  tr.add(speak('this part is actually kind of good', voice, { peakDb: normalPeak + 6 }), { kind: 'lean', voice }); tr.gap(1.5)
  Y('no', 16, 500); tr.gap(1.5)
  N('alright alright we can fix that'); tr.gap(1.2)
  Y('are you serious right now chat', 12, 300); tr.gap(1.5)
  N('the planner says it needs ten more minutes'); tr.gap(1.2)
  Y('stop it stop it', 18, 600); tr.gap(1.5)
  N('okay we are fine, everything is fine'); tr.gap(1.5)
  tr.write(name)
}
if (want('v3-yell-kathy')) yellClip('v3-yell-kathy', 'Kathy', -20)
if (want('v3-yell-junior')) yellClip('v3-yell-junior', 'Junior', -18)
if (want('v3-yell-tara')) yellClip('v3-yell-tara', 'Tara (English (India))', -22)
// The same yells with the talker 8 dB hotter or quieter at the microphone: does the uncalibrated meter depend on it?
if (want('v3-yell-tara-hot')) yellClip('v3-yell-tara-hot', 'Tara (English (India))', -14)
if (want('v3-yell-kathy-low')) yellClip('v3-yell-kathy-low', 'Kathy', -28)
if (want('v3-yell-junior-low')) yellClip('v3-yell-junior-low', 'Junior', -26)
// 8. Quiet talk, then the normal voice 12/18/24 dB louder, no calibration: the normal lines must not read as yells.
function qn(name, voice, lines, jump) {
  const tr = lead()
  lines.slice(0, 3).forEach((t) => { tr.add(speak(t, voice, { peakDb: -14 - jump }), { kind: 'quiet', text: t, voice }); tr.gap(0.9) })
  tr.gap(0.6)
  lines.slice(3).forEach((t) => { tr.add(speak(t, voice, { peakDb: -14 }), { kind: 'normal', text: t, voice }); tr.gap(1.1) })
  tr.write(name)
}
const QN = {
  Anna: ['ich bin ganz leise, der Chat schläft noch', 'wir warten auf den Agenten', 'noch eine Minute', 'so, jetzt geht es los, alle wach', 'das Auto fährt endlich geradeaus', 'und jetzt die Strecke testen'],
  Thomas: ['je parle tout doucement', "l'agent travaille encore", 'encore une minute', "bon, c'est parti, tout le monde", 'la voiture roule enfin droit', 'et maintenant on teste la route'],
  Kathy: ['I am talking quietly, chat is asleep', 'we are waiting on the agent', 'one more minute', 'okay here we go, everybody up', 'the car finally drives straight', 'now we test the whole trail'],
  Xander: ['ik praat heel zachtjes', 'we wachten op de agent', 'nog één minuut', 'oké daar gaan we, iedereen wakker', 'de auto rijdt eindelijk rechtdoor', 'en nu testen we de route'],
}
for (const [voice, lines] of Object.entries(QN)) for (const jump of [12, 18, 24]) {
  const name = `v3-qn${jump}-${voice.toLowerCase()}`
  if (want(name) || want('v3-qn')) qn(name, voice, lines, jump)
}
// 9. Calibrated, a long quiet stretch (about 25 s of quiet talk), then the calibrated normal voice: not a yell.
if (want('v3-calquiet')) {
  const tr = lead()
  const v = 'Junior'
  ;['hi chat, welcome in, good to see you all', 'today is the day we ship the car game'].forEach((t) => { tr.add(speak(t, v, { peakDb: -14 }), { kind: 'normal', text: t, voice: v }); tr.gap(0.8) })
  const quiet = ['shh, the agents are thinking', 'I will keep it down for a bit', 'just reading the logs here', 'nothing much happening', 'still waiting on the tester', 'quiet stream for a moment', 'we are almost there', 'one more check', 'okay okay', 'reading reading reading']
  quiet.forEach((t) => { tr.add(speak(t, v, { peakDb: -32 }), { kind: 'quiet', text: t, voice: v }); tr.gap(1.0) })
  ;['alright we are back, normal voice again', 'the build passed, look at that', 'let us play test it now'].forEach((t) => { tr.add(speak(t, v, { peakDb: -14 }), { kind: 'normal', text: t, voice: v }); tr.gap(1.1) })
  tr.write('v3-calquiet')
}
// 10. A line, then 0.5 s later the game's music alone for 10 s (the player clicks over to a game): music 6 dB under
// the voice's peak, as speakers heard from a desk are.
const THEN = [['chipsong', 20], ['greatboss', 30], ['happyadv', 16], ['linesofcode', 117], ['pixelriver', 60], ['orbital', 50], ['rainingbits', 60], ['talkingchip', 40], ['journey', 40], ['cyberpunk-moonlight-sonata', 30]]
if (want('v3-then-music')) {
  const lines = ['okay chat let me check the slots real quick', 'alright back to the game, here we go', 'watch this, watch this', 'let me spin a few times']
  THEN.forEach(([piece, at], i) => {
    const f = readdirSync(join(DL, 'music')).find((x) => x.startsWith(piece + '.'))
    const tr = lead()
    const text = lines[i % lines.length]
    tr.add(speak(text, ['Kathy', 'Junior', 'Tara (English (India))'][i % 3], { peakDb: -12 }), { kind: 'speech', text })
    tr.gap(0.5, { kind: 'gap' })
    tr.add(excerpt(join(DL, 'music', f), at, 10, -18), { kind: 'music', what: `${piece}@${at}:after-talk` })
    tr.gap(1)
    tr.write(`v3-then-${piece}`)
  })
}
// 11. One whole piece alone, start to end.
if (want('v3-m-linesofcode-full')) {
  const f = join(DL, 'music', 'linesofcode.mp3')
  const tr = lead()
  tr.add(excerpt(f, 0, len(f), -10), { kind: 'music', what: 'linesofcode:full' })
  tr.gap(1)
  tr.write('v3-m-linesofcode-full')
}
// 12. Four more BBC voice project speakers (three women), downloaded after the first two clips ran.
if (want('v3-real3')) {
  const dir = join(DL, 'real-b')
  const tr = lead()
  readdirSync(dir).filter((f) => f.endsWith('.flac')).sort().forEach((f, i) => {
    const peak = [-6, -12, -18][i % 3]
    const w = tmp(); sox(join(dir, f), ...mono, w, 'remix', '-', 'trim', 0, 24, 'gain', '-n', peak)
    tr.addReal(w, `${f.replace('.flac', '')}@${peak}`)
    tr.gap(1.5)
  })
  tr.write('v3-real3')
}

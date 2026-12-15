// verify-voicefix-w3-r1's clips (written by that check, 2026-12-14; the typing-after-a-line clip added by
// fix-voicefix-w3-r1): material none of the earlier builders used. Same manifest shape as verify-voice-r3 (1 s room, a
// 1 kHz beep at 1.0 s, 1.9 s room, then labelled segments). Levels of yells are set on active RMS over the same
// talker's normal lines, not on peaks. table-w3.ts scores them; the downloads are listed in sources-w3.txt.
//   node clips-w3.mjs <out> <downloads>      ONLY=name,name to build some
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

const [outArg, dlArg] = process.argv.slice(2)
const OUT = resolve(outArg), DL = resolve(dlArg)
const TOOLS = new URL('.', import.meta.url).pathname
const only = process.env.ONLY ? process.env.ONLY.split(',') : null
const want = (name) => !only || only.some((o) => name.startsWith(o))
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
const vad = (f) => JSON.parse(execFileSync('python3', ['-I', join(TOOLS, 'vad.py'), f]).toString()) // bench/vad.py
/** Active RMS in dB: the power mean of 50 ms frames within 25 dB of the loudest. */
function activeRms(f) {
  const out = execFileSync('python3', ['-I', '-c', `
import wave, sys, numpy as np
w = wave.open(sys.argv[1]); x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(float) / 32768
fr = w.getframerate() // 20; k = len(x) // fr
e = 10 * np.log10(np.mean(x[:k * fr].reshape(k, fr) ** 2, 1) + 1e-12); a = e[e > e.max() - 25]
print(10 * np.log10(np.mean(10 ** (a / 10))))`, f]).toString()
  return Number(out)
}
/** Scales a file so its active RMS is `db`. */
function toRms(f, db) {
  const g = db - activeRms(f)
  const o = tmp(); sox(f, o, 'gain', g.toFixed(2)); return o
}
function say(text, voice, { rate, cents = 0, drive = 0, stretch = 0 } = {}) {
  const aiff = tmp('aiff')
  execFileSync('say', ['-v', voice, ...(rate ? ['-r', String(rate)] : []), '-o', aiff, text])
  const wav = tmp()
  sox(aiff, ...mono, wav, ...(cents ? ['pitch', cents] : []), ...(stretch ? ['stretch', stretch] : []), ...(drive ? ['overdrive', drive] : []),
    'silence', 1, 0.01, '0.3%', 'reverse', 'silence', 1, 0.01, '0.3%', 'reverse', 'gain', '-n', -3)
  return wav
}
const peakTo = (f, peakDb) => { const o = tmp(); sox(f, o, 'gain', '-n', peakDb); return o }
function cut(file, from, sec, fx = []) {
  const f = tmp()
  sox(file, ...mono, f, 'remix', '-', 'trim', from, sec, ...fx)
  return f
}

class Track {
  constructor() { this.files = []; this.t = 0; this.segments = [] }
  add(file, label) {
    const d = len(file)
    if (label) this.segments.push({ start: +this.t.toFixed(3), end: +(this.t + d).toFixed(3), ...label })
    this.files.push(file); this.t += d; return this
  }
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
  write(name, { room = -62, extra = [] } = {}) {
    const dry = tmp(); sox(this.files, dry)
    const d = len(dry)
    const floor = tmp(); sox('-n', ...mono, floor, 'synth', d, 'pinknoise', 'gain', room)
    const beds = [floor, ...extra.map((make) => make(d))]
    const out = join(OUT, `${name}.wav`)
    sox('-m', dry, ...beds, '-b', 16, out)
    writeFileSync(join(OUT, `${name}.json`), JSON.stringify({ file: `${name}.wav`, seconds: +d.toFixed(3), beepAt: 1.0, segments: this.segments }, null, 1))
    console.log(`${name}.wav ${d.toFixed(1)} s, ${this.segments.length} segments`)
  }
}
const lead = () => { const b = tmp(); sox('-n', ...mono, b, 'synth', 0.1, 'sine', 1000, 'gain', -8); return new Track().gap(1.0, null).add(b, { kind: 'beep' }).gap(1.9, null) }

// 1. Generated speech: 16 voices no earlier round used, normal level -6..-20 dBFS peaks, some fast.
const SPEECH = [
  ['Daniel', 'right chat, the tester just flagged three bugs in the drift physics, let me look'],
  ['Samantha', 'okay so the wheels are spinning but the car is not moving, classic'],
  ['Moira', 'give it a second, the planner is writing the whole plan out again'],
  ['Rishi', 'thank you for the five gifted subs, you are an absolute legend'],
  ['Karen', 'we are so close to the beta, honestly one more build and we ship it'],
  ['Fred', 'I asked it to fix the trailer and it deleted the whole map'],
  ['Ralph', 'chat is this real, the frame rate just doubled out of nowhere'],
  ['Eddy (English (US))', 'swarm it, swarm it, put eight workers on the inventory screen'],
  ['Amélie', "attendez, je regarde ce que l'agent a écrit dans le fichier"],
  ['Paulina', 'a ver chat, vamos a probar la nueva pista otra vez'],
  ['Carmit', 'רגע רגע, אני בודק מה הסוכן עשה עכשיו'],
  ['Satu', 'odottakaa hetki, testaan tätä uutta rakennusta nyt'],
  ['Yelda', 'bir dakika bekleyin, şimdi bu hatayı düzeltiyorum'],
  ['Ioana', 'stați puțin, mă uit la ce a scris agentul în cod'],
  ['Tingting', '等一下，我看看这个代码到底在做什么'],
  ['Shelley (English (UK))', 'brilliant, the cones are finally where they should be'],
]
if (want('f-speech')) {
  const tr = lead()
  SPEECH.forEach(([voice, text], i) => {
    tr.add(peakTo(say(text, voice, { rate: i % 4 === 2 ? 250 : undefined }), [-6, -10, -14, -20][i % 4]), { kind: 'speech', text, voice })
    tr.gap(1.0 + (i % 3) * 0.7)
  })
  tr.write('f-speech')
}

// 2. Real speech: fresh BBC voice project speakers, 24 s each at -6/-12/-18 dBFS peaks, labelled by voicing (vad.py).
if (want('f-real')) {
  const dir = join(DL, 'real')
  const files = readdirSync(dir).filter((f) => f.endsWith('.flac')).sort()
  for (let h = 0; h * 4 < files.length; h++) {
    const tr = lead()
    files.slice(h * 4, h * 4 + 4).forEach((f, i) => {
      const peak = [-6, -12, -18][i % 3]
      const w = tmp(); sox(join(dir, f), ...mono, w, 'remix', '-', 'trim', 2, 24, 'gain', '-n', peak)
      tr.addReal(w, `${f.replace('.flac', '')}@${peak}`)
      tr.gap(1.5)
    })
    tr.write(`f-real${h + 1}`)
  }
}

// 3. Music alone, each excerpt its own clip (a fresh meter): from the piece's start (cold), a third in, 60% in; loud,
// and the third-in excerpt quiet (-24) and through a room.
const MUSIC = existsSync(join(DL, 'music')) ? readdirSync(join(DL, 'music')).filter((f) => /\.(ogg|mp3|wav)$/.test(f)).sort() : []
for (const f of MUSIC) {
  const name = f.replace(/\.[^.]+$/, '')
  const d = len(join(DL, 'music', f))
  const third = Math.min(60, d / 3)
  for (const [tag, at, peak, fx] of [['start', 0, -10, []], ['third', third, -10, []], ['late', d * 0.6, -10, []], ['quiet', third, -24, []], ['room', third, -10, ['reverb', 60, 50, 70]]]) {
    const clip = `f-m-${name}-${tag}`
    if (!want(clip)) continue
    const tr = lead()
    tr.add(peakTo(cut(join(DL, 'music', f), at, Math.min(14, d - at - 0.2), fx), peak), { kind: 'music', what: `${name}:${tag}@${at.toFixed(0)}` })
    tr.gap(1)
    tr.write(clip)
  }
}

// 4. A line, 0.5 s, then a piece's music for 10 s (6 dB under the voice), as when the player clicks over to a game.
const THEN = [['flutedoodle', 0.33], ['ocarina', 0.33], ['forgottenviolin', 0.33], ['violintheme', 0.33], ['jazzflute', 0.33], ['lament', 0.33], ['autumnlullaby', 0.33], ['calmtheme', 0.33]]
for (const [piece, frac] of THEN) {
  const clip = `f-then-${piece}`
  if (!want(clip)) continue
  const f = MUSIC.find((x) => x.startsWith(piece + '.'))
  if (!f) continue
  const at = Math.min(60, len(join(DL, 'music', f)) * frac)
  const tr = lead()
  const voices = ['Daniel', 'Samantha', 'Moira', 'Rishi']
  const text = ['okay chat, let me spin a couple of times', 'alright, back to the game now', 'watch this one, watch this', 'let me check the slots real quick'][THEN.findIndex((x) => x[0] === piece) % 4]
  tr.add(peakTo(say(text, voices[THEN.findIndex((x) => x[0] === piece) % 4]), -12), { kind: 'speech', text })
  tr.gap(0.5, { kind: 'gap' })
  tr.add(peakTo(cut(join(DL, 'music', f), at, 10), -18), { kind: 'music', what: `${piece}@${at.toFixed(0)}:after-talk` })
  tr.gap(1)
  tr.write(clip)
}

// 5. Typing alone: fresh recordings, ordinary (-12) and hot (-4) peaks.
const TYPING = existsSync(join(DL, 'typing')) ? readdirSync(join(DL, 'typing')).filter((f) => /\.(ogg|wav|flac)$/.test(f)).sort() : []
if (want('f-typing') && TYPING.length) {
  const tr = lead()
  for (const f of TYPING) {
    const d = len(join(DL, 'typing', f))
    const sec = Math.min(12, d - 0.5)
    tr.add(peakTo(cut(join(DL, 'typing', f), 0.2, sec), -12), { kind: 'typing', what: `${f}:-12` }).gap(1)
    tr.add(peakTo(cut(join(DL, 'typing', f), Math.max(0.2, d - sec - 0.2), sec), -4), { kind: 'typing', what: `${f}:-4` }).gap(1)
  }
  tr.write('f-typing')
}

// 6. Yells among talk, generated voices. Normal lines at active RMS `normal`; yells pitched up 4..7 semitones with a
// little drive at normal + 14/16/18/20 dB RMS; a held yell (a stretched vowel, 1.2 s) at +18; a one-word yell at +16;
// a line 6 dB louder (lean-in) that is not a yell.
function yellTts(name, voice, normal) {
  const tr = lead()
  const N = (text) => tr.add(toRms(say(text, voice), normal), { kind: 'normal', text, voice })
  const Y = (text, over, cents, opts = {}) => tr.add(toRms(say(text, voice, { cents, drive: 8, ...opts }), normal + over), { kind: 'yell', text, voice, over })
  N('hey chat, good evening, welcome to the stream'); tr.gap(0.6)
  N('we are building the trail game again tonight'); tr.gap(0.6)
  N('the agents have been cooking for an hour now'); tr.gap(1.4)
  N('so let us open up the latest build'); tr.gap(1.2)
  Y('no way, no way', 16, 500); tr.gap(1.4)
  N('hold on, the log says something about the wheels'); tr.gap(1.2)
  tr.add(toRms(say('honestly this looks pretty decent so far', voice), normal + 6), { kind: 'lean', voice }); tr.gap(1.4)
  Y('what is it doing', 14, 400); tr.gap(1.4)
  N('fine, fine, we can fix that later'); tr.gap(1.2)
  Y('noooo', 18, 600, { stretch: 2.5 }); tr.gap(1.4)
  N('the tester wants another pass on the map'); tr.gap(1.2)
  Y('why', 16, 500); tr.gap(1.4)
  N('okay, the bridge is holding up now'); tr.gap(1.2)
  Y('let us go, chat, let us go', 20, 700); tr.gap(1.4)
  N('alright, that is the stream for now'); tr.gap(1.4)
  tr.write(name)
}
// Normal voice levels (active RMS dBFS): -24 is a hot mic (peaks near -10), -30 ordinary, -36 and -40 quiet laptop mics.
for (const [voice, tag] of [['Daniel', 'daniel'], ['Samantha', 'samantha'], ['Moira', 'moira'], ['Fred', 'fred']]) {
  for (const normal of [-24, -30, -36, -40]) {
    const name = `f-yell-${tag}${normal}`
    if (want(name)) yellTts(name, voice, normal)
  }
}

// 7. Real voice-acted yells (OpenGameArt): each talker's calmer lines as the normal voice, their recorded yells set
// `over` dB RMS over those lines (the packs normalize each file, so the level is ours; the shape and pitch are theirs).
function realYell(name, normalFiles, yellFiles, normal, overs) {
  const tr = lead()
  const segsOf = (f) => vad(f).map(([a, b]) => cut(f, Math.max(0, a - 0.05), b - a + 0.1))
  const normals = normalFiles.flatMap(segsOf)
  const yells = yellFiles.flatMap(segsOf)
  // Calibration hears the first 1.5 s of talk: three normal utterances first.
  let k = 0
  const N = () => { const f = normals[k++ % normals.length]; tr.add(toRms(f, normal), { kind: 'normal' }); tr.gap(0.7) }
  N(); N(); N(); tr.gap(0.8)
  yells.forEach((f, i) => {
    const over = overs[i % overs.length]
    tr.add(toRms(f, normal + over), { kind: 'yell', over, dur: +len(f).toFixed(2) }); tr.gap(1.2)
    N(); tr.gap(0.5)
    if (i % 3 === 2) { tr.add(toRms(normals[(k++) % normals.length], normal + 6), { kind: 'lean' }); tr.gap(1.0) }
  })
  tr.write(name)
}
const SOLDIER = join(DL, 'yell-soldier'), NV = join(DL, 'yell-nv')
const wavOf = (f) => { const o = tmp(); sox(f, ...mono, o, 'remix', '-'); return o }
if (existsSync(SOLDIER)) {
  for (const normal of [-26, -32, -38]) for (const [tag, overs] of [['a', [14, 18]], ['b', [12, 16, 20]]]) {
    const name = `f-ryell-soldier${normal}${tag}`
    if (want(name)) realYell(name, ['aknowledgement.ogg', 'unitselection.ogg'].map((f) => wavOf(join(SOLDIER, f))), [wavOf(join(SOLDIER, 'battlecries.ogg'))], normal, overs)
  }
}
if (existsSync(NV)) {
  const calm = ['oh_alright.ogg', 'answer_me_1.ogg', 'not_so_fast.ogg'].map((f) => wavOf(join(NV, f)))
  const loud = ['are_you_crazy.ogg', 'come_on_lets_run.ogg', 'female_exasperated_yell.ogg', 'what_no_no_that_cant_happen.ogg', 'female_distressed_no_no_no.ogg'].map((f) => wavOf(join(NV, f)))
  for (const normal of [-26, -32, -38]) for (const [tag, overs] of [['a', [14, 18]], ['b', [12, 16, 20]]]) {
    const name = `f-ryell-nv${normal}${tag}`
    if (want(name)) realYell(name, calm, loud, normal, overs)
  }
}

// 8. Quiet talk, then the normal voice 12/18/24 dB louder, no calibration: the louder lines are not yells.
const QN = {
  Daniel: ['keeping it down, chat is half asleep', 'the agent is still thinking', 'one more minute here', 'right, here we go, everyone up', 'the car finally turns left', 'let us test the whole road'],
  Samantha: ['just whispering for a second', 'waiting on the planner', 'almost done', 'okay we are back, full volume', 'the bridge finally works', 'now the long drive'],
  Paulina: ['hablo muy bajito ahora', 'el agente sigue pensando', 'un minuto más', 'bueno, vamos, todos despiertos', 'el coche ya gira bien', 'ahora probamos la ruta'],
}
for (const [voice, lines] of Object.entries(QN)) for (const jump of [12, 18, 24]) {
  const name = `f-qn${jump}-${voice.toLowerCase()}`
  if (!want(name)) continue
  const tr = lead()
  lines.slice(0, 3).forEach((t) => { tr.add(toRms(say(t, voice), -26 - jump), { kind: 'quiet', text: t, voice }); tr.gap(0.9) })
  tr.gap(0.6)
  lines.slice(3).forEach((t) => { tr.add(toRms(say(t, voice), -26), { kind: 'normal', text: t, voice }); tr.gap(1.1) })
  tr.write(name)
}

// 9. Calibrated, then 25 s of quiet talk, then the calibrated voice again: no yell.
if (want('f-calquiet')) {
  const tr = lead()
  const v = 'Rishi'
  ;['hello chat, welcome in, good to have you', 'today we finally ship the trail game'].forEach((t) => { tr.add(toRms(say(t, v), -28), { kind: 'normal', text: t, voice: v }); tr.gap(0.8) })
  ;['shh, the swarm is working', 'quiet for a bit', 'reading the test results', 'nothing to see here yet', 'still going', 'keep it down chat', 'almost', 'one more check here', 'mm hmm', 'reading reading'].forEach((t) => { tr.add(toRms(say(t, v), -46), { kind: 'quiet', text: t, voice: v }); tr.gap(1.0) })
  ;['and we are back, normal voice', 'the build passed, look at that', 'let us play test it'].forEach((t) => { tr.add(toRms(say(t, v), -28), { kind: 'normal', text: t, voice: v }); tr.gap(1.1) })
  tr.write('f-calquiet')
}

// 5b. Short typing recordings (OpenGameArt "Keyboard Typing", CC-BY-SA 4.0): each played three times with 0.3 s
// between, as bursts of typing are, at ordinary (-12) and hot (-4) peaks.
if (want('f-typing2') && TYPING.some((f) => f.startsWith('oga-'))) {
  const files = TYPING.filter((f) => f.startsWith('oga-'))
  const tr = lead()
  for (const peak of [-12, -4]) for (const f of files) {
    const one = peakTo(cut(join(DL, 'typing', f), 0, len(join(DL, 'typing', f))), peak)
    const g = silence(0.3)
    const burst = tmp(); sox(one, g, one, g, one, burst)
    tr.add(burst, { kind: 'typing', what: `${f}:${peak}` }).gap(1)
  }
  tr.write('f-typing2')
}

// 10. Talk over game audio from speakers: eight lines (generated voices) over a music bed whose active RMS sits `rel`
// dB under the voice's, as a player without headphones has it. Speech segments are the lines.
for (const [piece, rel] of [['flutebass', 0], ['flutebass', -6], ['flutebass', -12], ['crystalcaves', 0], ['crystalcaves', -6], ['crystalcaves', -12], ['jazzflute', -6], ['sleepytown', -6]]) {
  const clip = `f-over-${piece}${rel}`
  if (!want(clip)) continue
  const f = MUSIC.find((x) => x.startsWith(piece + '.'))
  if (!f) continue
  const tr = lead()
  const lines = SPEECH.slice(0, 8)
  lines.forEach(([voice, text]) => { tr.add(toRms(say(text, voice), -28), { kind: 'speech', text, voice }); tr.gap(1.2) })
  const d = tr.t - 3
  const bed = toRms(cut(join(DL, 'music', f), 5, d), -28 + rel)
  tr.write(clip, { extra: [(total) => { const o = tmp(); sox(silence(3), bed, silence(Math.max(0.01, total - 3 - len(bed))), o); return o }] })
}

// 11. Long held yells (2.5 to 3.5 s: "noooo", "let's goooo") after three normal lines, for talk held through a yell.
for (const [voice, tag] of [['Daniel', 'daniel'], ['Samantha', 'samantha'], ['Fred', 'fred']]) {
  const clip = `f-held-${tag}`
  if (!want(clip)) continue
  const tr = lead()
  ;['hey chat, good evening, welcome in', 'we are building the trail game again', 'the agents have been cooking for a while'].forEach((t) => { tr.add(toRms(say(t, voice), -30), { kind: 'normal', text: t, voice }); tr.gap(0.7) })
  tr.gap(0.8)
  tr.add(toRms(say('no', voice, { cents: 600, drive: 8, stretch: 8 }), -12), { kind: 'yell', text: 'no x8', over: 18 }); tr.gap(1.5)
  tr.add(toRms(say('okay okay, we can fix it', voice), -30), { kind: 'normal' }); tr.gap(1.2)
  tr.add(toRms(say('lets go', voice, { cents: 500, drive: 8, stretch: 5 }), -14), { kind: 'yell', text: 'lets go x5', over: 16 }); tr.gap(1.5)
  tr.write(clip)
}

// 5c. More fresh typing (Commons: Keychron V1 Ultra CC-BY 4.0, Laptop keyboard PD, Soft laptop keyboard CC0) and the
// middle of "Computer keyboard" (PD): 12 s stretches at -12 and -4 dBFS peaks.
if (want('f-typing3')) {
  const tr = lead()
  const parts = [['keychron.wav', 1], ['laptop.ogg', 5], ['laptop.ogg', 40], ['softlaptop.wav', 0], ['computer.ogg', 30], ['computer.ogg', 50]]
  for (const peak of [-12, -4]) for (const [f, at] of parts) {
    const p = join(DL, 'typing', f)
    const sec = Math.min(12, len(p) - at - 0.1)
    tr.add(peakTo(cut(p, at, sec), peak), { kind: 'typing', what: `${f}@${at}:${peak}` }).gap(1)
  }
  tr.write('f-typing3')
}

// 12. A line, then typing 0.3 s after it (the player says something, then types the prompt): the typing after the
// hangover must not read as talk. Each keyboard after a male and a female voice, at -12 dBFS peaks.
if (want('f-talktype')) {
  const tr = lead()
  const kb = [['computer.ogg', 50], ['softlaptop.wav', 0], ['laptop.ogg', 5], ['keychron.wav', 1], ['computer.ogg', 10]]
  const lines = [['Daniel', 'okay chat, let me write the prompt for the trailer'], ['Samantha', 'right, typing it out now, give me a second'], ['Fred', 'fix the wheels and do not touch the map'], ['Moira', 'one more prompt and we ship it tonight']]
  let k = 0
  for (const [f, at] of kb) for (const [voice, text] of lines.slice(0, 2).map((l, i) => lines[(k + i) % 4])) {
    tr.add(peakTo(say(text, voice), -12), { kind: 'speech', text, voice })
    tr.gap(0.3, { kind: 'gap' })
    const p = join(DL, 'typing', f)
    const sec = Math.min(5, len(p) - at - 0.1)
    tr.add(peakTo(cut(p, at, sec), -12), { kind: 'typing', what: `${f}@${at} after ${voice}` })
    tr.gap(1.5)
    k++
  }
  tr.write('f-talktype')
}

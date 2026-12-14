// Builds a recording of rainbow-name shout-outs and plain talk, with its timing plan, from macOS `say` and sox. It
// measures the owner's generous rule (SPEC 6): a rainbow name fires on the full name with a cue word, on the full
// name without one, and on one of its words alone.
//
//   npx tsx src/streamer/senses/speech/bench/gen-audio.ts <out dir>
//       writes <out>/rainbow.wav, <out>/rainbow.plan.json and <out>/rainbow.names.json
//
// The recording opens with 2.5 s of lead-in. Each mention is spoken in pieces (before the name, the name, after it)
// and joined, so the end of the name is known to the sample. Same voices and gaps as the spike's recording.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { TALK } from '../corpus'
import type { SpokenName } from '../types'

const RATE = 48000
const out = process.argv[2]
if (!out) throw new Error('usage: gen-audio.ts <out dir>')
const cache = `${out}/pieces/`
mkdirSync(cache, { recursive: true })

/** Rainbow names as SPEC 6 has them: common words run together, digits and underscores written and never said. */
export const RAINBOW_BENCH: readonly SpokenName[] = [
  ['quietwaffle', 'quiet waffle'],
  ['grandmaster_click44', 'grandmaster click'],
  ['MoonDad', 'moon dad'],
  ['ToasterPete', 'toaster pete'],
  ['PickleBaron', 'pickle baron'],
  ['sleepy_otter7', 'sleepy otter'],
  ['CactusJoe', 'cactus joe'],
  ['biscuittank', 'biscuit tank'],
  ['LlamaLarry', 'llama larry'],
  ['DiscoBeaver', 'disco beaver'],
  ['muffinmayor99', 'muffin mayor'],
  ['SockGoblin', 'sock goblin'],
  ['BagelBandit', 'bagel bandit'],
  ['jellyranger', 'jelly ranger'],
  ['HamsterPilot', 'hamster pilot'],
  ['frogduke', 'frog duke'],
  ['NachoNinja', 'nacho ninja'],
  ['GooseColonel', 'goose colonel'],
  ['PretzelPunch', 'pretzel punch'],
  ['tofu_tornado', 'tofu tornado'],
].map(([display, say]) => ({ id: display.toLowerCase().replace(/[^a-z]/g, ''), display, say, rainbow: true }))

const VOICES = ['Samantha', 'Daniel', 'Karen', 'Eddy (English (US))', 'Moira', 'Reed (English (US))', 'Rishi', 'Tessa']
const WITH_CUE: readonly [string, string][] = [
  ['yo shout out to', 'thank you for the sub'],
  ['thanks for the five gifted', ''],
  ["what's up", 'how are you doing'],
  ['big love to', 'for the raid'],
]
const NO_CUE: readonly [string, string][] = [
  ['', 'is in the building'],
  ['oh look,', 'is here'],
  ['', 'came through again'],
  ['I see you', 'in there'],
]

function readWav(path: string): Float32Array {
  const b = readFileSync(path)
  let o = 12
  while (o < b.length) {
    const id = b.toString('ascii', o, o + 4)
    const size = b.readUInt32LE(o + 4)
    if (id === 'data') {
      const pcm = new Float32Array(size / 2)
      for (let i = 0; i < pcm.length; i++) pcm[i] = b.readInt16LE(o + 8 + i * 2) / 32768
      return pcm
    }
    o += 8 + size + (size & 1)
  }
  throw new Error(`no data chunk in ${path}`)
}

function writeWav(path: string, pcm: Float32Array) {
  const b = Buffer.alloc(44 + pcm.length * 2)
  b.write('RIFF', 0)
  b.writeUInt32LE(36 + pcm.length * 2, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(1, 22)
  b.writeUInt32LE(RATE, 24)
  b.writeUInt32LE(RATE * 2, 28)
  b.writeUInt16LE(2, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(pcm.length * 2, 40)
  for (let i = 0; i < pcm.length; i++) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, pcm[i])) * 32767), 44 + i * 2)
  writeFileSync(path, b)
}

/** One piece of speech, trimmed of the silence `say` leaves around it. Cached by voice and text. */
function speak(text: string, voice: string): Float32Array {
  const key = createHash('sha1').update(`${voice}|${text}`).digest('hex').slice(0, 12)
  const wav = `${cache}${key}.wav`
  if (!existsSync(wav)) {
    const aiff = `${cache}${key}.aiff`
    execFileSync('say', ['-v', voice, '-o', aiff, text])
    const trim = ['silence', '1', '0.01', '0.5%']
    execFileSync('sox', [aiff, '-r', String(RATE), '-c', '1', '-b', '16', wav, ...trim, 'reverse', ...trim, 'reverse'])
  }
  return readWav(wav)
}

const silence = (sec: number) => new Float32Array(Math.round(sec * RATE))
function concat(parts: Float32Array[]): Float32Array {
  const all = new Float32Array(parts.reduce((n, p) => n + p.length, 0))
  let o = 0
  for (const p of parts) {
    all.set(p, o)
    o += p.length
  }
  return all
}
function normalize(pcm: Float32Array, peak = 0.7): Float32Array {
  let m = 0
  for (const x of pcm) m = Math.max(m, Math.abs(x))
  return m ? pcm.map((x) => (x * peak) / m) : pcm
}
function shuffle<T>(list: readonly T[], seed: number): T[] {
  let s = seed
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** 1: full name with a cue word. 2: full name, no cue. 3: one word of the name, no cue. */
type Item =
  | { kind: 'name'; tier: 1 | 2 | 3; name: SpokenName; said: string; frame: readonly [string, string]; voice: string }
  | { kind: 'talk'; text: string; topic: string | null; voice: string }

const items = shuffle<Item>(
  [
    ...RAINBOW_BENCH.flatMap((n, i): Item[] => {
      const word = n.say.split(' ')[i % 2]
      return [
        { kind: 'name', tier: 1, name: n, said: n.say, frame: WITH_CUE[i % 4], voice: VOICES[i % 8] },
        { kind: 'name', tier: 2, name: n, said: n.say, frame: NO_CUE[i % 4], voice: VOICES[(i + 3) % 8] },
        { kind: 'name', tier: 3, name: n, said: word, frame: NO_CUE[(i + 2) % 4], voice: VOICES[(i + 5) % 8] },
      ]
    }),
    ...TALK.map((t, i): Item => ({ kind: 'talk', text: t.text, topic: t.topic, voice: VOICES[(i + 5) % 8] })),
  ],
  20261214,
)

const GAP = 1.8
const parts: Float32Array[] = [silence(2.5)]
let t = 2.5
const utterances = []
for (const item of items) {
  if (item.kind === 'talk') {
    const pcm = normalize(speak(item.text, item.voice))
    const dur = pcm.length / RATE
    const { text, topic, voice } = item
    utterances.push({ kind: 'talk', text, topic, voice, start: +t.toFixed(3), end: +(t + dur).toFixed(3) })
    parts.push(pcm, silence(GAP))
    t += dur + GAP
    continue
  }
  const [before, after] = item.frame
  const pieces: Float32Array[] = []
  if (before) pieces.push(speak(before, item.voice), silence(0.07))
  const nameStart = pieces.reduce((n, p) => n + p.length, 0) / RATE
  const name = speak(item.said, item.voice)
  pieces.push(name)
  const nameEnd = nameStart + name.length / RATE
  if (after) pieces.push(silence(0.12), speak(after, item.voice))
  const pcm = normalize(concat(pieces))
  const dur = pcm.length / RATE
  utterances.push({
    kind: 'name',
    text: [before, item.said, after].filter(Boolean).join(' '),
    voice: item.voice,
    nameId: item.name.id,
    tier: item.tier,
    nameStart: +(t + nameStart).toFixed(3),
    nameEnd: +(t + nameEnd).toFixed(3),
    start: +t.toFixed(3),
    end: +(t + dur).toFixed(3),
  })
  parts.push(pcm, silence(GAP))
  t += dur + GAP
}
parts.push(silence(6))
const all = concat(parts)
writeWav(`${out}/rainbow.wav`, all)
const duration = +(all.length / RATE).toFixed(3)
writeFileSync(`${out}/rainbow.plan.json`, JSON.stringify({ rate: RATE, duration, utterances }, null, 1))
writeFileSync(`${out}/rainbow.names.json`, JSON.stringify(RAINBOW_BENCH, null, 1))
console.log(`${utterances.length} utterances, ${(all.length / RATE).toFixed(1)} s -> ${out}/rainbow.wav`)

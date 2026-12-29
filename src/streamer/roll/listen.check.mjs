// What Big Cheese sounds like, for somebody who cannot hear it: renders the tune, a climb of the bot with everything in it,
// every short sound and the title through the desk's own graph, prints what can be said of them in numbers, and writes them
// as 44.1 kHz files for somebody who can. Exits 1 when a number is wrong.
//
//   npx vite --port 5482 &
//   node src/streamer/roll/listen.check.mjs http://127.0.0.1:5482/ <folder for the .wav files> [seed of the climb]
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { chromium } from 'playwright-core'

const base = process.argv[2] ?? 'http://127.0.0.1:5482/'
const folder = process.argv[3] ?? '.'
const seed = Number(process.argv[4] ?? 9)
mkdirSync(folder, { recursive: true })
const cache = `${homedir()}/.cache/ms-playwright`
const found =
  process.platform === 'linux' &&
  readdirSync(cache)
    .filter((d) => /^chromium-\d+$/.test(d))
    .sort()
    .at(-1)
const browser = await chromium.launch({
  args: ['--mute-audio'],
  ...(found ? { executablePath: `${cache}/${found}/chrome-linux64/chrome` } : { executablePath: process.env.CHROME_BIN }),
})
const page = await browser.newPage()
page.on('pageerror', (e) => console.log('page error', String(e)))
await page.goto(`${base}?game=streamer&only=ui-audio`)

let failed = 0
const say = (ok, what) => {
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`)
}
const line = (name, m) =>
  console.log(
    `     ${name.padEnd(44)} peak ${m.peak.toFixed(2)}  loudest third of a second ${m.loudDb.toFixed(1)} dB  all of it ${m.rmsDb.toFixed(1)} dB  ${m.length.toFixed(1)} s`,
  )

await page.evaluate(async () => {
  const [L, G, C] = await Promise.all(
    ['roll/listen', 'ui/audio/engine', 'ui/audio/check'].map((f) => import(`/src/streamer/${f}.ts`)),
  )
  const RATE = 44100
  window.render = async (sec, draw) => {
    const ctx = new OfflineAudioContext(2, Math.ceil(sec * RATE), RATE)
    const g = G.buildGraph(ctx)
    draw({ ctx, dest: g.games })
    return ctx.startRendering()
  }
  window.L = L
  window.measure = C.measure
  /** 16 bits a sample, two channels, as base64. */
  window.wav = (buf, sec) => {
    const n = Math.min(buf.length, Math.ceil(sec * RATE))
    const v = new DataView(new ArrayBuffer(44 + n * 4))
    const text = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0)))
    text(0, 'RIFF'),
      v.setUint32(4, 36 + n * 4, true),
      text(8, 'WAVEfmt '),
      v.setUint32(16, 16, true),
      v.setUint16(20, 1, true),
      v.setUint16(22, 2, true)
    v.setUint32(24, RATE, true),
      v.setUint32(28, RATE * 4, true),
      v.setUint16(32, 4, true),
      v.setUint16(34, 16, true),
      text(36, 'data'),
      v.setUint32(40, n * 4, true)
    const [l, r] = [buf.getChannelData(0), buf.getChannelData(1)]
    for (let i = 0; i < n; i++)
      v.setInt16(44 + i * 4, Math.max(-1, Math.min(1, l[i])) * 32767, true),
        v.setInt16(46 + i * 4, Math.max(-1, Math.min(1, r[i])) * 32767, true)
    const bytes = new Uint8Array(v.buffer)
    let s = ''
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768))
    return btoa(s)
  }
  /** The first and last hundredth of a second of what sounds, and the biggest step from one sample to the next. */
  window.edges = (buf, from, to) => {
    const x = buf.getChannelData(0)
    const max = (a, b) => {
      let m = 0
      for (let i = Math.floor(a * RATE); i < Math.min(x.length, b * RATE); i++) m = Math.max(m, Math.abs(x[i]))
      return m
    }
    let bad = 0
    for (const v of x) if (!Number.isFinite(v)) bad++
    return { first: Math.abs(x[Math.floor(from * RATE)] ?? 0), end: max(to, to + 0.02), bad }
  }
})
const save = (name, b64) => writeFileSync(`${folder}/${name}.wav`, Buffer.from(b64, 'base64'))

// ---------- the tune ----------
const tune = await page.evaluate(async () => {
  const heard = []
  let sec = 0
  const buf = await render(75, (o) => {
    sec = L.tune(o, 0.05, (e) => heard.push(e))
  })
  return { heard, sec, m: measure(buf), wav: wav(buf, sec + 0.05), e: edges(buf, 0, sec) }
})
save('1-tune', tune.wav)
console.log('The tune')
line('from the foot to the button', tune.m)
const notes = tune.heard.filter((e) => e.midi !== null)
say(
  notes.every((e) => [0, 2, 4, 5, 7, 9, 11].includes(e.midi % 12)),
  `${notes.length} notes, all of them in C major`,
)
say(
  tune.e.bad === 0 && tune.e.end < 0.002 && !tune.m.clipped,
  `no clipping, silent at its end (${tune.e.end.toFixed(4)})`,
)
// A bar is 1.595 s at the top speed; bar 1 begins at the first thunk.
const BAR = (2 * Math.PI) / 3.94
const zero = 0.05 - 1.19 / 3.94
const bars = []
for (const e of tune.heard) {
  const at = (e.t - zero) / BAR
  const k = Math.floor(at + 0.01)
  ;(bars[k] ??= []).push(`${Math.round((at - k) * 16)}${e.by}${e.midi ?? ''}`)
}
const whole = bars.slice(1, 41).map((b) => (b ?? []).sort().join(' '))
let soonest = Infinity
whole.forEach((b, i) => {
  const j = whole.indexOf(b, i + 1)
  if (j > 0 && b) soonest = Math.min(soonest, j - i)
})
say(
  soonest * BAR > 12,
  `the same bar with the same players comes again after ${Number.isFinite(soonest) ? `${soonest} bars, ${(soonest * BAR).toFixed(0)} s` : 'never in a climb'}`,
)
const names = [
  ['plate', 0, 5],
  ['trail', 5, 11],
  ['road', 11, 19],
  ['ramps', 19, 29],
  ['family', 29, 35],
  ['storm', 35, 38],
  ['tower', 38, 41],
]
for (const [name, a, b] of names) {
  const n = bars.slice(a, b).flat().length
  console.log(
    `     ${name.padEnd(8)} ${(n / (b - a)).toFixed(1)} notes a bar, ${(n / (b - a) / BAR).toFixed(1)} a second`,
  )
}

// ---------- a climb ----------
const climb = await page.evaluate(async (seed) => {
  const heard = []
  const words = []
  let sec = 0
  let last = 0
  const buf = await render(200, (o) => {
    sec = L.climb(o, 0.05, { seed }, { heard: (e) => heard.push(e) }, (s, t) => {
      if (s.falls.length > last) words.push(`${(t - 0.05).toFixed(1)} s ${s.falls.at(-1).kind}`)
      last = s.falls.length
    })
  })
  return { heard, sec, words, m: measure(buf), wav: wav(buf, sec + 0.05), e: edges(buf, 0, sec) }
}, seed)
save('2-climb', climb.wav)
console.log(
  `\nA climb of the bot, seed ${seed}: ${climb.sec.toFixed(0)} s, falls at ${climb.words.join(', ') || 'none'}`,
)
line('everything', climb.m)
say(!climb.m.clipped && climb.e.bad === 0, 'does not clip')
// The last one is on the button, and the button is the beat.
const button = climb.heard.find((e) => e.by === 'goal')?.t ?? Infinity
const thunks = climb.heard.filter((e) => e.by === 'thunk1' && e.t < button - 0.05).map((e) => e.t)
const played = climb.heard
  .filter((e) => !/^(thunk|land|save|fall|bonk|boing|up|honk|splash|cone|case|gust|rail|goal)/.test(e.by))
  .map((e) => e.t)
const off = thunks.map((t) => Math.min(...played.map((p) => Math.abs(p - t)))).sort((a, b) => a - b)
const near = off.filter((d) => d < 0.1)
say(
  near.length > thunks.length * 0.6 && near.at(-1) < 0.02,
  `${near.length} of ${thunks.length} thunks have a first beat under them, the furthest ${(near.at(-1) * 1000).toFixed(1)} ms off`,
)

// ---------- one after the other ----------
const singles = await page.evaluate(async () => {
  const list = L.singles()
  const out = []
  for (const s of list) {
    const buf = await render(4.5, (o) => s.play(o, 0.05))
    out.push({ name: s.name, m: measure(buf), e: edges(buf, 0, 4.4) })
  }
  let t = 0.3
  const at = out.map(({ m }) => {
    const here = t
    t += m.length + 1
    return here
  })
  const buf = await render(t + 1, (o) => list.forEach((s, i) => s.play(o, at[i])))
  return { out, at, wav: wav(buf, t), m: measure(buf) }
})
save('3-sounds', singles.wav)
console.log('\nThe short ones, with the second at which each is in the file')
singles.out.forEach(({ name, m }, i) => line(`${singles.at[i].toFixed(1).padStart(5)}  ${name}`, m))
say(
  singles.out.every(({ m, e }) => !m.clipped && !e.bad && e.end < 0.002 && m.peak > 0.04),
  'each can be heard, none clips, each ends in silence',
)

const creak = await page.evaluate(async () => {
  const { ear } = await import('/src/streamer/roll/sound.ts')
  const { create } = await import('/src/streamer/roll/engine.ts')
  const out = []
  for (const lean of [0.2, 0.35, 0.5, 0.65, 0.8, 0.95]) {
    const buf = await render(1.2, (o) => {
      const s = create({ seed: 5 })
      const listens = ear({ tune: false })
      for (let i = 0; i < 60; i++) {
        Object.assign(s, { tick: s.tick + 1, lean })
        listens.tick(s, o, 0.05 + i / 60)
      }
      listens.hush(1.05)
    })
    // How high it is: how often it crosses nought a second.
    const x = buf.getChannelData(0)
    let zero = 0
    for (let i = 8820; i < 44100; i++) if (x[i - 1] < 0 !== x[i] < 0) zero++
    out.push({ lean, rms: measure(buf).rmsDb, hz: zero / 2 / 0.8 })
  }
  return out
})
console.log(
  `     the creak by the lean: ${creak.map((c) => `${c.lean} ${c.rms < -90 ? 'silent' : `${c.rms.toFixed(0)} dB ${Math.round(c.hz)} Hz`}`).join(', ')}`,
)
say(
  creak.every((c, i) => i < 2 || (c.rms > creak[i - 1].rms && c.hz > creak[i - 1].hz)),
  'the creak gets louder and higher with the lean',
)

// ---------- the title ----------
const title = await page.evaluate(async () => {
  let sec = 0
  const buf = await render(40, (o) => {
    sec = L.title(o, 0.05, 31)
  })
  return { sec, m: measure(buf), wav: wav(buf, sec) }
})
save('4-title', title.wav)
console.log('\nThe title for 31 s, then a key')
line('title', title.m)

// ---------- beside everything else ----------
const rows = await page.evaluate(async () => (await window.streamerAudioCheck()).rows)
const row = (name) => rows.find((r) => r.name.startsWith(name))
console.log('\nBeside the rest of the desk')
for (const name of [
  'Bed: off stream',
  'Bed: a slow stream',
  'Bed: a hyped stream',
  'Gacha: jackpot',
  "Stack: Gacha's big win, jackpot",
  'Stack: a match of Deadwatch won',
])
  line(name, row(name))
say(
  climb.m.loudDb < row("Stack: Gacha's big win, jackpot").loudDb && climb.m.loudDb < row('Gacha: jackpot').loudDb,
  "a climb's loudest moment is under a jackpot's",
)
for (const r of rows.filter((r) => r.problems.length && /Cheese/.test(r.name)))
  say(false, `${r.name}: ${r.problems.join(', ')}`)
await browser.close()
console.log(failed ? `\n${failed} wrong` : '\nall good')
process.exit(failed ? 1 : 0)

// Runs the meter over the bench clips straight from the files, with no browser: the fast loop for tuning. The
// browser run (measure.mjs) is the one that counts; this one shows what the meter does with the audio as written.
//
//   npx tsx src/streamer/senses/voice/bench/offline.ts <clips dir> [clip ...] [--calibrate]
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { HopAnalyser } from '../dsp'
import { VoiceMeter } from '../meter'
// @ts-expect-error: a plain .mjs module with no types
import { score, table } from './score.mjs'

const args = process.argv.slice(2)
const dir = args[0]
const calibrate = args.includes('--calibrate')
const clips = args.slice(1).filter((a) => !a.startsWith('--'))
const ALL = ['speech', 'yell', 'typing', 'music', 'silence', 'quiet-normal', 'quiet-normal-low', 'talk-over']

for (const name of clips.length ? clips : ALL) {
  const manifest = JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'))
  const raw = execFileSync('sox', [join(dir, `${name}.wav`), '-t', 'f32', '-c', '1', '-'], { maxBuffer: 1 << 30 })
  const pcm = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4)
  const rate = Number(execFileSync('soxi', ['-r', join(dir, `${name}.wav`)]).toString().trim())
  const analyser = new HopAnalyser(rate)
  const meter = new VoiceMeter()
  if (calibrate) meter.calibrate()
  const readings: { t: number; talking: boolean; yelling: boolean }[] = []
  const starts: number[] = []
  const yells: number[] = []
  const notes: string[] = []
  analyser.push(pcm, (hop) => {
    meter.push(hop)
    for (const e of meter.drain()) {
      if (e.type === 'reading') readings.push({ t: e.reading.atMs / 1000, talking: e.reading.talking, yelling: e.reading.yelling })
      else if (e.type === 'talk-start') starts.push(e.atMs / 1000)
      else if (e.type === 'yell') yells.push(e.atMs / 1000)
      else if (e.type === 'calibration' && e.calibration.phase !== 'listening') notes.push(`calibration ${JSON.stringify(e.calibration)}`)
    }
  })
  console.log(table(name, score(manifest, { readings, starts, yells })))
  for (const n of notes) console.log(`  ${n}`)
}

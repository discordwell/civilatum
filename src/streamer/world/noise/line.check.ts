// tsx src/streamer/world/noise/line.check.ts <folder> [exit|trail] : the tune of a line alone (noise/line.ts), as a file for the ear: a piece every five seconds, the plug pulled once,
// taken up again, and the last chord. WA is where node-web-audio-api lies, which is no part of the game (as in take.check.ts).
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { buildGraph } from '../../ui/audio/engine'
import type { Sounds } from '../types'
import type { Mood } from './band'
import { line } from './line'
import { mixer } from './mixer'

const RATE = 44100
const wa = createRequire(`${process.env.WA}/x.js`)('node-web-audio-api') as Record<string, unknown>
for (const k of ['OfflineAudioContext', 'AudioBuffer', 'AudioContext']) (globalThis as Record<string, unknown>)[k] = wa[k]
const [folder = '.', only] = process.argv.slice(2)
mkdirSync(folder, { recursive: true })

/** [second, bars, plug pulled, won] */
const plan = (of: number): readonly (readonly [at: number, got: number, off?: boolean, won?: boolean])[] => [
  [0.3, 1], [4.8, 2], [9.6, 3], [14.6, 4], [18.9, 4, true], [21.8, 3], [25.5, 4], [30.2, 5], [35.4, 6], [40.6, 7], ...(of > 8 ? [[45.2, 8] as const] : []), [50, of, false, true]]
for (const [voice, of] of [['exit', 8], ['trail', 9]] as const) {
  if (only && only !== voice) continue
  const ctx = new OfflineAudioContext(2, 57 * RATE, RATE)
  const mx = mixer({ ctx, dest: buildGraph(ctx).games })
  const band = line(mx)
  let h: NonNullable<Sounds['line']> = { voice, got: 0, of, came: 0, off: 0, won: 0, seed: 1 }
  const steps = [...plan(of)]
  for (let tick = 1; tick < 56 * 60; tick++) {
    const t = tick / 60
    if (steps[0] && t >= steps[0][0]) {
      const [, got, off, won] = steps.shift()!
      h = off ? { ...h, off: tick } : won ? { ...h, got, won: tick, off: 0 } : { ...h, got, came: tick, off: 0 }
    }
    const m: Mood = { speed: 5, danger: 0, lean: 0, air: 0, high: 0, near: {}, rush: 0, lost: 0, night: 0, line: h, tick }
    band.look!(t + 0.05, m)
  }
  const buf = await ctx.startRendering()
  const [l, r] = [buf.getChannelData(0), buf.getChannelData(1)]
  const b = Buffer.alloc(44 + l.length * 4)
  b.write('RIFF', 0), b.writeUInt32LE(36 + l.length * 4, 4), b.write('WAVEfmt ', 8), b.writeUInt32LE(16, 16), b.writeUInt16LE(1, 20), b.writeUInt16LE(2, 22)
  b.writeUInt32LE(RATE, 24), b.writeUInt32LE(RATE * 4, 28), b.writeUInt16LE(4, 32), b.writeUInt16LE(16, 34), b.write('data', 36), b.writeUInt32LE(l.length * 4, 40)
  for (let i = 0; i < l.length; i++) for (const [k, ch] of [l, r].entries()) b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, ch[i]!)) * 32767), 44 + i * 4 + k * 2)
  writeFileSync(`${folder}/line.${voice}.wav`, b)
  console.log(`${folder}/line.${voice}.wav`, `${mx.most()} voices at most`)
}

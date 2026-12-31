import { buildGraph } from '../ui/audio/engine'
import { launchScore } from './sound'
import { launch } from './timing'

const RATE = 48000
/** It is made in pieces of so many seconds, each with what still rings after it: all of its voices in one are more than a browser gets done in minutes. */
const PIECE = 2, RINGS = 6
/** All of the show's sound, both buttons pressed at once, as a .wav in base64: for the film of it, and for whoever wants to look at what he cannot hear. */
export async function tape(): Promise<string> {
  const n = RATE * (launch.end + 1), [left, right] = [new Float32Array(n), new Float32Array(n)], score = launchScore()
  for (let from = 0; from < launch.end; from += PIECE) {
    const ctx = new OfflineAudioContext(2, RATE * (PIECE + RINGS), RATE), { games } = buildGraph(ctx)
    for (const { t, play } of score) if (t >= from && t < from + PIECE) play({ ctx, dest: games }, t - from + 0.01)
    const sound = await ctx.startRendering()
    ;[left, right].forEach((to, k) => sound.getChannelData(k).forEach((v, i) => { if (from * RATE + i < n) to[from * RATE + i]! += v }))
  }
  const bytes = new Uint8Array(44 + n * 4), d = new DataView(bytes.buffer)
  const text = (at: number, s: string): void => [...s].forEach((c, i) => d.setUint8(at + i, c.charCodeAt(0)))
  text(0, 'RIFF'), d.setUint32(4, 36 + n * 4, true), text(8, 'WAVEfmt '), d.setUint32(16, 16, true), d.setUint16(20, 1, true), d.setUint16(22, 2, true)
  d.setUint32(24, RATE, true), d.setUint32(28, RATE * 4, true), d.setUint16(32, 4, true), d.setUint16(34, 16, true), text(36, 'data'), d.setUint32(40, n * 4, true)
  for (let i = 0; i < n; i++) [left, right].forEach((c, k) => d.setInt16(44 + i * 4 + k * 2, Math.max(-1, Math.min(1, c[i]!)) * 32767, true))
  let out = ''
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(out)
}

import type { Out } from '../../../ui/audio/synth'
import { rng } from '../../../ui/audio/synth'
import { add, drive, ends, env, hiss, hump, level, make, pass, push, RATE, ring, shape, TAU, trimmed, wave, type Wave } from './dsp'
import { mixer } from './mixer'
import { say } from './mouth'

type Dice = () => number
const v: Record<string, [label: string, (d: Dice) => Wave]> = {}
const cattle = 'Moo|Cattle, bovinae'
const mm = (f: number[], size: number, words: string, rough: number, tight: number, breath = 0.05, shake: [number, number] = [3, 20]) => () => say(words, { pitch: [[0, f[0]], [0.3, f[1]], [0.7, f[2]], [1, f[3]]], size, rough, tight, breath, shake })
v['moo f'] = [cattle, mm([120, 185, 170, 110], 0.85, 'm:350 U:150 a:750 O:300', 0.25, 1)]
v['moo g'] = [cattle, mm([110, 150, 145, 90], 1, 'm:400 O:900 u:350', 0.1, 1, 0.1)]
v['moo h'] = [cattle, mm([170, 240, 220, 150], 0.9, 'm:250 u:200 a:800 u:300', 0.45, 1, 0.12)]
v['moo i'] = [cattle, mm([90, 118, 112, 80], 0.8, 'm:500 u:900 O:500 m:200', 0.5, 0.9, 0.05)]
v['moo j'] = [cattle, mm([140, 200, 190, 120], 0.75, 'm:350 A:200 a:900 a:200', 0.6, 1, 0.2, [7, 60])]
v['moo k'] = [cattle, mm([125, 165, 160, 100], 0.65, 'm:350 a:1100 O:300', 0.1, 1, 0.02)]
const dog = 'Bark|Dog'
const bk = (f: number[], size: number, words: string, rough: number, breath: number, gap = 0.36) => (d: Dice) => { const one = say(words, { pitch: [[0, f[0]], [0.3, f[1]], [1, f[2]]], size, rough, tight: 1, breath, seed: 1 + Math.floor(d() * 99) }); const out = wave(1.6); for (let i = 0; i < 3; i++) add(out, one, i * gap); return out }
v['bark e'] = [dog, bk([500, 700, 420], 1.05, 'a:110', 0.95, 0.5)]
v['bark f'] = [dog, bk([330, 480, 280], 1, 'A:60 a:70', 1, 0.3)]
v['bark g'] = [dog, bk([700, 1000, 600], 1.35, 'A:90', 0.6, 0.6, 0.25)]
v['bark h'] = [dog, bk([220, 330, 180], 0.85, 'a:130 O:40', 1, 0.8, 0.5)]
const gu = 'Gull, seagull|Bird'
const cry = (f: number, n: number, sec: number, gap: number, harm: number[]) => (d: Dice) => { const out = wave(2.4); let at = 0; for (let i = 0; i < n; i++) { let p = 0; const k = f * (1 - 0.03 * i) * (0.97 + 0.06 * d()); add(out, make(sec, (t) => { const u = t / sec; p += (TAU * k * (0.72 + 0.55 * Math.sin(Math.PI * Math.min(1, u * 1.5 + 0.12)) - 0.25 * u) * (1 + 0.02 * (d() - 0.5))) / RATE; let y = 0; for (const [j, h] of harm.entries()) y += h * Math.sin(p * (j + 1) + j); return y * hump(u ** 0.6) ** 0.7 }), at, 1 - 0.1 * i); at += gap } return out }
v['gull e'] = [gu, cry(1300, 4, 0.3, 0.42, [0.5, 1, 0.8, 0.5, 0.3])]
v['gull f'] = [gu, cry(900, 3, 0.5, 0.62, [0.3, 0.8, 1, 0.8, 0.5, 0.3])]
v['gull g'] = [gu, cry(2100, 5, 0.2, 0.3, [1, 0.8, 0.3])]
const sn = 'Snoring|Snort'
v['snore e'] = [sn, () => { const out = wave(3.4); const one = say('R:900 h:200', { pitch: [[0, 60], [0.5, 90], [1, 60]], size: 0.8, rough: 1, tight: 1, flutter: 31, breath: 0.9 }); add(out, one, 0); return add(out, one, 1.9) }]
v['snore f'] = [sn, () => { const out = wave(3.4); const one = say('n:120 E:900 h:160', { pitch: [[0, 46], [0.5, 58], [1, 44]], size: 0.75, rough: 0.8, tight: 1, breath: 1.4 }); add(out, one, 0); return add(out, one, 1.9) }]
const sp = 'Splash, splatter|Water|Liquid'
const splash = (n: number, sec: number, hp: number, slap: number) => (d: Dice) => {
  const out = wave(sec + 0.5)
  const grain = pass(hiss(0.4, d), 'high', hp)
  for (let i = 0; i < n; i++) { const g = grain.slice(Math.floor(d() * 12000), Math.floor(d() * 12000) + 13000); const k = d() ** 3; const len = 0.004 + 0.03 * d(); add(out, ends(g.slice(0, Math.round(len * RATE)), 0.0005, len * 0.8), 0.02 + sec * d() ** 1.4, k * (1 - 0.5 * d())) }
  add(out, shape(pass(hiss(0.5, d), 'low', (t) => 5200 * Math.exp(-t * 7) + 400), (t) => Math.min(1, t * 150) * Math.exp(-t * 10)), 0, slap)
  for (let i = 0; i < n / 8; i++) { const [f, t] = [500 + 1800 * d(), 0.02 + 0.03 * d()]; let p = 0; add(out, make(t, (s) => ((p += (TAU * f * (1 + s / t)) / RATE), Math.sin(p) * Math.exp((-4 * s) / t))), 0.1 + sec * d(), 0.12 * d()) }
  return out
}
v['splash e'] = [sp, splash(300, 1.1, 1200, 0.7)]
v['splash f'] = [sp, splash(900, 1.6, 1800, 0.5)]
const mw = 'Horse|Clip-clop'
void mw
export const takes = Object.entries(v).map(([name, [label, f]]) => ({ name, label, sec: 5.2, draw: (o: Out) => void mixer(o).play(trimmed(ends(level(f(rng(5)), -25, 0.5))), 0.02) }))
void env
void ring

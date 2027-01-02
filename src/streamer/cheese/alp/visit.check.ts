// A first visit to the finished game, without a card: which program draws for the first time in which picture, what had to wait for that, and when he is awake.
//   node node_modules/tsx/dist/cli.mjs src/streamer/cheese/alp/visit.check.ts [all] [first]     all: the pictures with one first drawing too, and not only those with more, or after he is awake; first: only until there is one
// Our own work takes as long as it takes here (or a part of that: QUICK), and the card as long as the owner's Mac about did (world/draw/card.ts): which one comes in which picture is right, a second is not.
import { card, page } from '../../world/draw/card'
import type { Picture } from './visit'

Object.assign(globalThis, page())
/** Our own work takes the owner's Mac so much of the time it takes here: `QUICK=0.45` on the builders' machines (the first part of the land, 2027-01-02). */
const QUICK = Number(process.env.QUICK ?? 1)
const now = performance.now.bind(performance), real = (): number => now() * QUICK, began = real()
let skipped = 0
performance.now = () => real() - began + skipped
// What it takes to read shaders is not the page's time.
const aside = <T>(f: () => T): T => { const from = real(), x = f(); skipped -= real() - from; return x }
/** What the lower halves are called of which there are several (kit.ts). The others say by themselves where they are made. */
const [he, toys, soil, surface, heaven, motes, film, stuck, snowed, waves] = await Promise.all([import('../../world/draw/alp/he'), import('../../world/draw/toys'), import('../../world/draw/soil'), import('../../world/draw/surface'), import('../../world/draw/alp/sky'), import('../../world/draw/motes'), import('../../world/draw/film'), import('../../world/draw/alp/stuck'), import('../../world/draw/alp/snowed'), import('../../world/draw/waves')])
const called = new Map([[he.COAT_FRAGMENT, 'he'], [toys.TOY_FRAGMENT, 'toys'], [soil.LAND_FRAGMENT, 'land'], [surface.FRAGMENT, 'stuffs'], [surface.NOTHING, 'dark'], [heaven.ALP_HEAVEN, 'sky'], [motes.MOTE_FRAGMENT, 'motes'], [film.FILM, 'film'], [stuck.STUCK_FRAGMENT, 'stuck'], [snowed.SNOWED_FRAGMENT, 'snowed'], [waves.WATER_FRAGMENT, 'water']])
/** `SEE=alp/brook` says by whom that one was drawn for the first time; `WARM=1`: the card has all of them from another day. */
const on = card({ knew: !!process.env.WARM, aside, called, sees: (f) => { if (process.env.SEE && f.who.includes(process.env.SEE)) console.log(f.who, f.what, (new Error().stack ?? '').split('\n').slice(3, 16).join('\n')) } })
const { visit } = await import('./visit'), from = performance.now()
const args = process.argv.slice(2), pictures: Picture[] = []
/** So many seconds he goes on after he is out of the door. */
const RIDES = 6
let out = 0, waiting: string[] | null = null
for await (const p of visit(on, { now: () => performance.now(), skip: (ms) => { skipped += ms } })) {
  pictures.push(p)
  if (p.shown && p.is !== 'sleeps') waiting ??= on.waiting()
  if (p.is === 'out') out ||= p.at
  if (args.includes('first') ? p.shown : out && p.at > out + RIDES * 1000) break
}
const s = (at: number): string => ((at - from) / 1000).toFixed(1).padStart(5), firm = (p: Picture) => p.firsts.filter((f) => f.kind !== 'layout')
let faults = 0
for (const [i, p] of pictures.entries()) {
  // (Of the first one nobody has seen anything before.)
  const those = firm(p), wrong = !!pictures[i - 1]?.shown && (p.is === 'sleeps' ? those.length > 1 : those.length > 0)
  if (wrong) faults++
  if (wrong || (args.includes('all') && (those.length || !p.shown))) console.log(`${s(p.at)} s ${wrong ? '!' : ' '} ${p.shown ? p.is.padEnd(6) : p.is === 'warms' || p.is === 'builds' ? p.is.padEnd(6) : 'dark  '} ${String(Math.round((pictures[i + 1]?.at ?? p.at) - p.at)).padStart(5)} ms (ours ${String(Math.round(p.own)).padStart(3)})  ${those.map((f) => `${f.who} [${f.kind === 'state' ? f.what : 'new'}]`).join(' ; ')}`)
}
const shown = pictures.filter((p) => p.shown), at = (f: (p: Picture) => boolean): string => { const p = shown.find(f); return p ? `${s(p.at).trim()} s` : 'never' }
const gaps = shown.slice(1).map((p, i) => p.at - shown[i]!.at), late = gaps.filter((g) => g > 45), all = pictures.flatMap(firm)
const dark = pictures.filter((p) => p.at < (shown[0]?.at ?? 0))
console.log(`before the first picture ${Math.round((pictures.find((p) => p.is !== 'builds') ?? pictures[0]!).at - from)} ms until there is land, ${Math.round(dark.reduce((n, p) => n + p.own, 0))} ms of our own, ${dark.length} turns`)
console.log(`what moves in the cellar is there after ${shown.find((p) => p.has === 'all' || p.has > 0)?.tick} ticks`)
console.log(`first picture ${at(() => true)}, everything has joined ${at((p) => p.has === 'all')}, all of the world ${at((p) => p.whole)}, awake ${at((p) => p.is !== 'sleeps')}, out ${at((p) => p.is === 'out')}`)
console.log(`${all.filter((f) => f.kind === 'program').length} programs and ${all.filter((f) => f.kind === 'state').length} more states of them, ${(all.reduce((n, f) => n + f.ms, 0) / 1000).toFixed(1)} s of the card; ${late.length} pictures came late, the longest ${Math.round(Math.max(0, ...gaps))} ms; ${faults} with more than they may have`)
if (on.refused.length) console.log(`a browser refuses: ${on.refused.join('; ')}`)
if (waiting?.length) console.log(`and as he woke ${waiting.length} had not drawn yet: ${waiting.join(', ')}`)
process.exit(faults || waiting?.length || on.refused.length ? 1 : 0)

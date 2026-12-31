// tsx src/streamer/world/isle/first/hands.check.ts [seeds] [hand] [seed]: eight pairs of hands on the page of its own, each in its first ninety seconds: when somebody has got on and who, how
// far that one wants to go, when he is there, when the window over the mountain has come, when it asks "clip that?", the longest time in which nothing answered, and whether anybody was in the
// sea. Seconds from the opening of the page; whoever stands first has pressed once and let go. With a hand and a seed: that one ride, line by line.
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { begun, tick } from '../../../cheese/run'
import { cheese } from '../../../cheese/game'
import { worth } from '../../film/worth'
import { forget, remember } from '../../film/memory'
import { bigCheese } from '../../games/bigCheese'
import { buildNow } from '../../land/build'
import { diceOf } from '../../ride/dice'
import { person, type Route } from '../../ride/people'
import { wrap } from '../../ride/tuning'
import type { Input, State, V3, World } from '../../types'
import { cursorOf } from '../cursor'
import { liftsOf, meOf } from '../lift'
import { speaker } from '../pile'
import { onTheWay } from '../route'
import { storyOf } from '../story/story'
import { answers } from './answers'
import { firstOf } from './state'

const HANDS = ['W alone', 'beginner', 'phone', 'taps', 'off the road', 'stands first', 'circles', 'goes back', 'circles on', 'only looks'] as const
type Hand = (typeof HANDS)[number]
const SECONDS = 90
interface Ride { hand: Hand; seed: number; on?: number; who?: string; metres?: number; there?: number; window?: number; clip?: number; hat?: number; sea: number; falls: number; quiet: number; next?: string; more: string[]; log: string[] }

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** What each of them does; with somebody on top most of them go where he points after a while. */
function hands(hand: Hand, seed: number, w: World): (s: State) => Input {
  const dice = diceOf(seed, `first ${hand}`), wakes = 100 + Math.floor(dice() * 80), route: Route = { points: [[0, 0]], leaps: [], loop: false }, side = seed % 2 ? 1 : -1
  let aim: V3 | null = null, on = 0, yaw: number | null = null, place: V3 | null = null
  let [until, keys]: [number, Input] = [0, {}]
  const goes = person('beginner', seed + 1, route, false, (s) => (aim ? -wrap(Math.atan2(s.ride.at[2] - aim[2], aim[0] - s.ride.at[0]) - s.ride.yaw) : 0))
  /** Where whoever has the word points; else out into the open, somewhere before him. */
  const follows = (s: State): Input => {
    const word = speaker(w, s), { at } = s.ride
    if (word) (aim = onTheWay(w, at, word.goal, 20)), (place = null)
    else {
      if (!place || flat(at, place) < 6) { const a = s.ride.yaw + (dice() - 0.5) * 1.2, far = 30 + dice() * 30; place = [at[0] + Math.cos(a) * far, 0, at[2] - Math.sin(a) * far] }
      aim = place
    }
    route.points = [[aim[0], aim[2]]]
    return goes(s)
  }
  const turnedTo = (s: State, to: number): Input => { const off = wrap(to - s.ride.yaw); return { drive: 1, lean: Math.abs(off) < 0.15 ? 0 : -Math.sign(off) } }
  return (s) => {
    const t = s.tick - wakes, r = s.ride
    if (hand === 'only looks') return s.tick < 60 * 12 ? {} : follows(s)
    if (t < 0) return {}
    yaw ??= r.yaw
    if (speaker(w, s)) on ||= s.tick
    const led = on > 0 && s.tick - on > 60 * 2.5
    switch (hand) {
      case 'W alone': return { drive: 1 }
      case 'beginner': return follows(s)
      case 'phone': {
        // A thumb that is never quite straight, and corrects in small bits.
        const k = follows(s), wobble = 0.2 * Math.sin(s.tick / 37 + seed)
        return { drive: 1, lean: Math.max(-1, Math.min(1, (k.lean ?? 0) * 0.55 + (Math.abs(wobble) > 0.12 ? wobble - Math.sign(wobble) * 0.12 : 0))) }
      }
      case 'taps': {
        if (s.tick > until) [until, keys] = [s.tick + 15 + dice() * 60, { drive: dice() < 0.8 ? 1 : dice() < 0.5 ? 0 : -1, lean: dice() < 0.5 ? 0 : dice() < 0.5 ? -1 : 1, jump: dice() < 0.25, squeak: dice() < 0.08 }]
        return keys
      }
      case 'off the road': return led ? follows(s) : t < 60 * 3.5 ? { drive: 1 } : turnedTo(s, yaw - side * 1.3)
      case 'stands first': return t < 12 ? { drive: 1 } : t < 60 * 10 ? {} : follows(s)
      case 'circles': return led && t > 60 * 20 ? follows(s) : { drive: 1, lean: side }
      case 'circles on': return { drive: 1, lean: side }
      case 'goes back': return led ? follows(s) : t < 60 ? { drive: 1 } : turnedTo(s, yaw + Math.PI)
    }
  }
}

function ride(w: World, hand: Hand, seed: number): Ride {
  const s = begun(w, 0), go = hands(hand, seed, w), out: Ride = { hand, seed, sea: 0, falls: 0, quiet: 0, more: [], log: [] }, was = new Map<string, string>()
  const say = (text: string): void => void out.log.push(`${(s.tick / 60).toFixed(1).padStart(5)} s  ${s.ride.at.map(Math.round).join(',').padEnd(14)} ${text}`)
  forget()
  let since = 0, shown = false, played = false
  while (s.tick < SECONDS * 60) {
    const keys = go(s)
    tick(w, s, keys)
    remember(w, cheese, s, { drive: 0, lean: 0, jump: false, squeak: false, ...keys })
    const now = Math.round(s.tick / 6) / 10, story = storyOf(s)
    const said = worth()
    if (said?.what && out.clip === undefined) (out.clip = now), say(`clip that? (${said.what})`)
    for (const a of liftsOf(w)) {
      const does = meOf(s, a.id)?.does ?? 'waits', before = was.get(a.id) ?? 'waits'
      if (does === before) continue
      was.set(a.id, does)
      if (does === 'rides' && out.on === undefined) Object.assign(out, { on: now, who: a.id, metres: Math.round(speaker(w, s)?.far ?? 0) })
      if (does === 'there') out.there ??= now
      if (does === 'rides' || does === 'there' || does === 'comes') say(`${a.id} ${does}${does === 'rides' ? `, ${Math.round(speaker(w, s)?.far ?? 0)} m` : ''}`)
      if (out.there !== undefined && does === 'rides' && a.id !== out.who) out.next ??= `${a.id} ${now} s ${Math.round(speaker(w, s)?.far ?? 0)} m`
    }
    if (!!story?.show !== shown) (shown = !shown), say(shown ? `window: ${story!.show!.text}` : 'the window has gone')
    if (shown) out.window ??= now
    if (!!cursorOf(s)?.play !== played) (played = !played), played && say('the arrow does something')
    if (s.found.length && out.hat === undefined) (out.hat = now), say(`hat ${s.found[0]}`)
    if (process.env.BOX && s.tick % 30 === 0) { const b = s.cast['first.box'] as { does: string; at: V3; v: number }, c = s.cast.carton as { does: string; at: V3 }; say(`yaw ${s.ride.yaw.toFixed(2)} to ${(s.ride as { to?: { id: string } }).to?.id} own ${(s.ride as { own?: number }).own} back ${!!(s.ride as { back?: unknown }).back} drawn ${(s.ride as { drawn?: { was: string } }).drawn?.was} meant ${(s.ride as { meant?: number }).meant} box ${b.does} ${b.at.map((x) => x.toFixed(1))} v ${b.v.toFixed(1)}, ${flat(b.at, s.ride.at).toFixed(1)} m; carton ${c.does} ${flat(c.at, s.ride.at).toFixed(0)} m; stage ${firstOf(s)?.stage} since ${(((firstOf(s)?.due ?? 0)) / 60).toFixed(1)} had ${Object.keys(firstOf(s)?.had ?? {}).length}; aim ${s.aim?.id} ${s.aim?.left.toFixed(0)} / ${s.aim?.far.toFixed(0)}`) }
    let answered = false
    for (const m of s.moments) if (m.tick === s.tick) {
      if (m.kind === 'fall') out.falls++, say(`falls: ${s.fall?.kind}`)
      if (m.kind === 'place') say(`place ${m.what}`)
      if (/cheer|glory|allbars|flock|brink|shoved|chomp|topples|splash|startled/.test(m.kind)) say(m.kind)
      answered ||= answers(m, s.ride.at)
    }
    if (s.ride.kind === 'wheel' && s.ride.wet > 0.5) out.sea++
    since = answered || s.fall || s.held || s.rail || shown || played ? 0 : since + 1
    if (s.tick < 3600) out.quiet = Math.max(out.quiet, since / 60)
  }
  out.sea = Math.round(out.sea / 60)
  return out
}

const [many, one, seed] = [Number(process.argv[2] ?? 3), process.argv[3] as Hand | undefined, Number(process.argv[4] ?? 0)]
if (process.argv[2] === 'worker') {
  const w = buildNow(bigCheese.map)
  process.stdout.write(JSON.stringify((JSON.parse(process.argv[3]!) as { hand: Hand; seed: number }[]).map((j) => ride(w, j.hand, j.seed))))
} else if (one) {
  const r = ride(buildNow(bigCheese.map), one, seed)
  console.log(r.log.join('\n'))
  console.log(JSON.stringify({ ...r, log: undefined }))
} else {
  const jobs = HANDS.flatMap((hand) => Array.from({ length: many }, (_, i) => ({ hand, seed: i }))), TAKES = 4
  const all = (await Promise.all(Array.from({ length: TAKES }, (_, k) => new Promise<Ride[]>((done, fail) => {
    const p = spawn(process.execPath, [...process.execArgv, fileURLToPath(import.meta.url), 'worker', JSON.stringify(jobs.filter((_, i) => i % TAKES === k))], { stdio: ['ignore', 'pipe', 'inherit'] })
    let text = ''
    p.stdout.on('data', (d) => { text += d })
    p.on('exit', (code) => (code ? fail(new Error(`it stopped with ${code}`)) : done(JSON.parse(text) as Ride[])))
  })))).flat()
  const n = (x?: number): string => (x === undefined ? '-' : x.toFixed(0)).padStart(8)
  console.log(`${'hand'.padEnd(16)}${['on', 'metres', 'there', 'window', 'hat', 'clip?', 'quiet', 'sea', 'falls'].map((x) => x.padStart(8)).join('')}  who, and the next one`)
  for (const hand of HANDS) for (const r of all.filter((x) => x.hand === hand).sort((a, b) => a.seed - b.seed)) console.log(`${`${hand} ${r.seed}`.padEnd(16)}${[r.on, r.metres, r.there, r.window, r.hat, r.clip, r.quiet, r.sea, r.falls].map(n).join('')}  ${r.who ?? '-'}${r.next ? `; ${r.next}` : ''}`)
  // The eight of the sheet; the last two are there to see what it does for somebody who never does anything.
  const eight = all.filter((r) => HANDS.indexOf(r.hand) < 8), share = (f: (r: Ride) => boolean): string => `${eight.filter(f).length} of ${eight.length}`
  console.log(`somebody on by 20 s: ${share((r) => (r.on ?? 99) <= 20)}, there by 60 s: ${share((r) => (r.there ?? 99) <= 60)}, the window by 35 s: ${share((r) => (r.window ?? 99) <= 35)}, "clip that?" before 40 s: ${share((r) => (r.clip ?? 99) < 40)}, in the sea: ${share((r) => r.sea > 0)}, quiet for more than 8 s: ${share((r) => r.quiet > 8)}`)
}

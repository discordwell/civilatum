import { add, atIn, box, clamp, cross, hex, mul, Sink, smooth, stamp, sub, unit, WORLD } from '../../deadwatch/ending/mesh'
import { nearOf } from '../draw/light'
import { CARS } from '../ride/cars'
import { AT as BAR } from '../isle/cursor/bar'
import { confetti } from '../isle/finds'
import { KINDS, LETTER, ROW } from '../places/plate/title'
import { towerHigh } from '../ride/hats'
import { newWheel } from '../ride/state'
import { INK, letter, measure, RED, write } from '../signs'
import { heightAt } from '../solid'
import { STUFF, type CarModel, type Eye, type Frame, type Game, type Look, type Moment, type RGB, type State, type V3, type World } from '../types'
import { alpEye, alpState, onAlp } from './alp'
import type { Great } from './best'
import { filled, highOf, whoIn, wholes } from './coarse'
import { sunOf } from './track'

// The end of a film: a shelf of cardboard up in the sky over the place where it happened. The letters of the game's title fall onto it, each with its note, he comes
// down on top of them, and on the edge of the shelf stands what it was, and where one can play.

/** Where one can play it: Big Cheese has a page of its own, the others live in Streamer Mode. */
const SITE = 'discordwell.com/streamer'
export const whereOf = (game: Game<any> | null): string => (game?.ride === 'wheel' || !game ? `${SITE}/cheese` : SITE)

export interface Card {
  /** Its foot, in the middle of the shelf: x to the right in the picture, z to whoever looks. */
  at: Frame
  /** How it is set in a picture that lies, and in one that stands. */
  lies: Setting
  stands: Setting
  /** How high he is, with all he has on his head, and how far to each side of him he reaches. */
  tall: number
  broad: number
  /** What was funny about it. */
  line: string
  /** It is 1985, with a hundred and fifty rows of points and sixteen colours: the shelf is of one of them, or one reads its pattern and not the address. */
  old: boolean
  /** How much there is of each place's light where it stands. The camera is so far from it, with a tower of hats and upright, that the sun of the next place had shone on the backs of the letters: brown on brown (a stranger at
   * the cliff of the desert, 2026-12-31). */
  lit: Readonly<Record<string, number>>
  /** Whom of the island's one does not see on it: they would be behind the letters. */
  without: string[]
  /** It is the alp's: the sky, the title and the address, and nothing of a shelf (alp.ts). */
  alp?: true
}
/** All of it in metres. He is as large as he is: the letters are cut to him. */
interface Setting {
  title: Stands[]
  /** Where he comes down, how wide and high the letters are, and the front of the shelf. */
  his: V3
  wide: number
  high: number
  front: number
  /** What is written on that: how high a line is, where its top is, and from which picture on. */
  lines: { text: string; high: number; top: number; from: number; colour: RGB }[]
}
interface Stands { draw(s: Sink): void; k: number; at: V3; turn: number; id: string }

/** Pictures: each letter falls so long, one after the other; then he; then the shelf turns its front to us. */
const FALLS = 15, NEXT = 4, HIS = 58, TELLS = 66

/** The same for what the places, the hats and the bugs say with a high number (ride/moments.ts `say`), by the word they use for it, or by that and what it was of, or what he rides. In a tired voice. */
const THINGS: Readonly<Record<string, string>> = {
  // The plate, and the ring road.
  title: 'the title was in the way.', slam: 'the title came back.', burst: 'straight through.', strike: 'all ten.', tadaa: 'fun: done.', paddle: 'the shark missed.', 'plop green': 'it fainted.',
  toss: 'thrown by an ox.', ding: 'rang the bell.', tune: 'played every note.', 'rail ring.rainbow': 'the rainbow held.', 'crash old-car': 'hit by a car. kept rolling.', 'clack dummy': 'brought the dummy back.', fold: 'that was a cardboard floor.',
  // The stunt park, and the coast.
  tens: 'ten. ten. ten.', 'bridge-closed': 'it was closed.', 'rail rally.tow': 'took the lift.', 'rail rally.slide': 'slid off a cone.', roof: 'parked on a car. up there.', bucket: 'landed in a bucket.', tock: 'met a flamingo.', squeakback: 'all of them squeaked back.', shiphorn: 'asked a flamingo. it answered.',
  creak: 'the big one fell over.', flop: 'the big one fell over.', 'rail coast.neck': 'slid down a flamingo.', sneeze: 'bless you.', 'switch off': 'switched off the sky.', 'switch on': 'switched the sky back on.',
  // The trail, the exit, and the mountain.
  'slam hotel': 'the hotel fell over.', disk: 'it is 1985 in there.', free: 'no more oxen up there.', howdy: 'the town got up for him.', crash: 'it came from above.', whirl: 'taken by the wind.', swallowed: 'swallowed by a storm.',
  flat: 'flat for two seconds.', twang: 'launched by a ruler.', zip: 'wound in by a tape measure.', tak: 'launched by a tape measure.', drum: 'that part is not finished.', hamster: 'somebody lives in there.',
  'over wheel': 'took the short way down.', tonk: 'took the short way down.', boomp: 'rode down on a receipt.', beep: 'rode down on a receipt.', top: 'made it to the top.',
  // On his way anywhere.
  hang: 'held on by his paws.', crumple: 'the box took it.', ringUp: 'a swimming ring did that.', sits: 'the ox rides too.', boing: 'boing.', nom: 'nom.', escaped: 'got away from the arrow.', hunts: 'chased by an arrow.', party: 'there was cake.',
  'paw-off': 'there is no cat in this game.',
  'race-won': 'beat five ducks.', pitstop: 'new wheel. same cheese.', 'race-lost': 'lost to a duck.', 'race-go': 'racing five ducks.',
  // The car games, and their bugs.
  gone: 'the road was not there.', wheels: 'all four wheels left.', space: 'gone to space.', floats: 'gravity is off.', apart: 'it landed. in pieces.', yeet: 'the roof is empty now.', 'gran.off': 'grandma got off.',
  'over family': 'a somersault. in a family car.', trampoline: 'bounced off a tree.', spat: 'the storm spat them out.', handbag: 'hit a storm with a handbag.', 'bonk family': 'hit a storm with a handbag.', roar: 'the storm is coming too.', postcard: 'home.',
}
/** Of the small things only these have words. */
const SMALL = /^race-/
const wordsOf = ({ name = '', which, small }: Great, ride?: State['ride']): string => {
  if (small && !SMALL.test(name)) return ''
  return THINGS[`${name} ${which}`] ?? THINGS[`${name} ${ride?.kind === 'car' ? ride.model : 'wheel'}`] ?? THINGS[name] ?? ''
}
/** Whether there are words for a small thing. */
export const tells = (g: Great): boolean => !!g.small && wordsOf(g) !== ''
/** What he flew so far on. */
const RIDES: Readonly<Record<CarModel, string>> = { wagon: 'in a wagon', card: 'in a cardboard box', racer: 'in a race car', stunt: 'on purpose', family: 'in a family car' }
/** What was funny about it, in a tired person's words; and if nothing was, that. */
export function lineOf(g: Great, s: State): string {
  const m = Math.round(g.metres ?? 0), hats = s.hats.length
  if (g.name === 'thrown' && s.ride.kind === 'car') return m < 2 ? 'the car stopped. he did not.' : `flew ${m} m. the car did not.`
  const lost = `${hats ? `${hats} ${hats === 1 ? 'hat' : 'hats'}, 0 lost` : 'helmet: ok'}.`
  switch (g.what) {
    case 'fall': return `fell ${m} m. ${lost}`
    case 'tip': return g.name === 'bonk' ? 'the cheese stopped. he did not.' : m < 1 ? 'fell off. no reason.' : `fell ${m} m. ${lost}`
    case 'splash': return m > 3 ? `fell ${m} m. the cheese floats.` : 'the cheese floats.'
    case 'jump': return m > 2 ? `${m} m. ${s.ride.kind === 'car' ? RIDES[s.ride.model] : 'on a cheese'}.` : 'a small hop.'
    case 'cannon': return `${m} m by cannon. ${lost}`
    case 'save': return 'did not fall.'
    case 'hat': return hats > 1 ? `hats: ${hats}. at once.` : 'found a hat.'
    case 'thing': case 'ride': return wordsOf(g, s.ride) || (g.what === 'ride' || g.small ? 'nothing much happened.' : 'something happened.')
  }
}

type Titled = Pick<Setting, 'title' | 'his' | 'wide' | 'high'>
/** The title in the letters of its world, on a shelf whose middle is the origin, and where on it he has room: `u` times as large as it was drawn. */
function titled(game: Game<any> | null, upright: boolean, u: number): Titled {
  if (!game || game.ride === 'wheel') {
    // The logo's own nine, a little closer together. In a picture that lies BIG stands to the left, and he beside it, on CHEESE; in one that stands it is as wide
    // as CHEESE, and he on top of all of it.
    const k = (3.5 / LETTER.high) * u, big = upright ? k * 1.85 : k
    const title = ROW.map(({ across, up, turn }, i): Stands => ({
      draw: KINDS[i]!.draw, k: up ? big : k, id: KINDS[i]!.id, turn: turn * 1.6,
      at: !up ? [across * k, (LETTER.high / 2) * k, 0] : upright ? [(across - 0.15) * big, LETTER.high * (k + big / 2), 0] : [(across - 6.3) * k, LETTER.high * 1.5 * k, 0],
    }))
    return upright ? { title, his: [-0.05 * big, LETTER.high * (k + big), 0], wide: 26 * k, high: LETTER.high * (k + big) }
      : { title, his: [6.4 * k, LETTER.high * k, 0], wide: 26 * k, high: 2 * LETTER.high * k }
  }
  const rows = game.title.replace(/ \(\d+\)$/, '').toUpperCase().split(' ')
  const high = 3 * u
  const title = rows.flatMap((row, r) => {
    const kinds = [...row].map((c, i) => letter(c, 'card', 3, i + r * 20))
    const all = kinds.reduce((w, l) => w + l.half[2] * 2 + 0.1, 0)
    let x = -all / 2
    return kinds.map((l): Stands => {
      x += l.half[2] * 2 + 0.1
      return { draw: l.draw, k: u, id: l.id, turn: 0, at: [(x - l.half[2] - 0.05) * u, (rows.length - 1 - r) * high + high / 2, 0] }
    })
  })
  const wide = Math.max(...title.map((t) => t.at[0])) - Math.min(...title.map((t) => t.at[0])) + high
  return { title, his: [0, rows.length * high, 0], wide, high: rows.length * high }
}

/** The shelf is a little wider than the letters, on each side. */
const OVER = 0.7
const half = (c: Setting): number => c.wide / 2 + OVER

/** All of it for one shape of picture. The smaller he is, the smaller are the letters: one is to know him on a telephone. */
function setting(game: Game<any> | null, tall: number, upright: boolean, line: string, where: string): Setting {
  const u = clamp(upright ? tall / 13 : tall / 7, upright ? 0.5 : 0.7, 1), cheese = !game || game.ride === 'wheel', own = titled(game, upright, u)
  // The address is what the card is for. Short titles stand on a shelf that is wide enough for it.
  const reads = cheese ? 0.88 : 1.6, t = cheese || upright ? own : { ...own, wide: Math.max(own.wide, measure(where, { high: reads * u }).w + 1.5 * u - 2 * OVER) }
  const w = (t.wide / 2 + OVER) * 2
  // On a telephone it is two short lines for one long one.
  const site = where.indexOf('/')
  const says: readonly (readonly [text: string, high: number, colour: RGB])[] = upright ? [[line, 1.45, RED], [where.slice(0, site), 1.7, INK], [where.slice(site), 1.7, INK]]
    : [[line, 0.95, RED], [where, reads, INK]]
  const lines: Setting['lines'] = []
  let [y, from] = [upright ? -0.62 * u : -0.42 * u, TELLS]
  for (const [text, high, colour] of says) if (text) {
    // What is too long for the shelf is written smaller.
    const h = high * u * Math.min(1, (w - 1.4 * u) / measure(text, { high: high * u }).w)
    lines.push({ text, high: h, top: y, from, colour })
    y -= h * 1.5 + 0.1 * u
    from += colour === RED ? 18 : Math.ceil(text.length / 1.6)
  }
  return { ...t, front: -y + 0.45 * u, lines }
}

/** How squarely the light falls on the letters, 1 is right into their face: then they are white, and at 0 they are dark. */
const LIT = 0.6
/** What a mountain that fills all of the sky would cost: a hundredth of it, at the edge, is as bad as light that falls a good deal worse. */
const BESIDE = 12
/** Lying and upright, when he is down on it and at its very end: the eye goes a good way round it, and one place is good for all of it. */
const SEEN = ([16 / 9, 9 / 16] as const).flatMap((shape) => [HIS, 222].map((n) => ({ n, shape })))
/** Where the light comes from the side and from before, and only the sky is behind it: as high up as it needs to have nothing behind it, and in the background the sea rather than the mountain. */
function* stage(w: World, game: Game<any> | null, s: State, c: Omit<Card, 'at' | 'lit' | 'without'>): Generator<void, Frame, void> {
  const near = s.ride.at
  const land = (x: number, z: number): number => Math.max(heightAt(w.land, x, z) || 0, w.map.sea ?? -99)
  const title = w.loose.find((l) => l.kind === KINDS[2])?.at
  // The basket on the mountain, and the scroll bar far out in the sea: thin, and so hardly any of a picture, but one looks there and not at the letters.
  const heap = w.map.places.find((p) => p.id === 'heap'), basket = heap ? [[-24, 0], [24, 0], [0, -24], [0, 24]].map(([x, z]): V3 => [heap.x + x!, 58, heap.z + z!]) : []
  const bar = [4, 26, 48, 70, 92].map((y): V3 => [BAR[0], y, BAR[2]])
  const all: { at: Frame; cost: number }[] = []
  const out = Math.hypot(near[0], near[2]) || 1, mid = c.lies.high / 2
  const eyes = (at: Frame): { e: Eye; shape: number }[] => SEEN.map(({ n, shape }) => ({ e: cardEye({ ...c, at }, n, shape), shape }))
  let i = 0
  for (const away of [0, 45]) for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.1, -1.1, 1.4, -1.4]) for (const up of [30, 45, 62, 85, 120]) {
    const x = near[0] * (1 + away / out), y = near[2] * (1 + away / out), o: V3 = [x, land(x, y) + up, y]
    const sun = sunOf(w, game, s, o), noon = Math.atan2(sun[2], sun[0]), low = Math.hypot(sun[0], sun[2])
    const z: V3 = [Math.cos(noon + turn), 0, Math.sin(noon + turn)]
    const at: Frame = { o, x: cross([0, 1, 0], z), y: [0, 1, 0], z }
    if (w.solid.touch(add(at.o, [0, 1, 0], mid), Math.max(mid, c.lies.wide / 2)).length) continue
    let [behind, words, wire] = [0, 0, 0]
    for (const { e, shape } of eyes(at)) {
      if (e.at[1] < land(e.at[0], e.at[2]) + 6) behind += 1
      // The island has the same title on it, larger.
      if (title && inPicture(e, title, shape)) words = 0.25
      if (basket.some((p) => inPicture(e, p, shape, 500)) || bar.some((p) => inPicture(e, p, shape, 900))) wire = 0.7
    }
    all.push({ at, cost: behind * 6 + words + wire + Math.abs(Math.cos(turn) * low - LIT) * 1.2 + Math.abs(up - 45) * 0.004 + away * 0.002 })
    if (++i % 12 === 0) yield
  }
  // What stands behind it is dear to find out, and only makes it worse: the best without that first, until none that is left can be better. Solid things, and what no rule calls solid too.
  all.sort((a, b) => a.cost - b.cost)
  const still = wholes(w)
  let [best, least] = [all[0]?.at, Infinity]
  for (const { at, cost } of all) {
    if (cost >= least) break
    let now = cost
    for (const { e, shape } of eyes(at)) if (now < least) now += (6 * behindIt(w, e, shape)) / SEEN.length
    for (const { e, shape } of eyes(at)) if (now < least) now += (BESIDE / 2) * filled(e, still, shape, ABOVE)
    if (now < least) [best, least] = [at, now]
    yield
  }
  return best ?? { o: [near[0], 140, near[2]], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }
}
const across = (e: Eye): { z: V3; x: V3; y: V3; tan: number } => {
  const z = unit(sub(e.aim, e.at)), x = unit(cross(z, e.up))
  return { z, x, y: cross(x, z), tan: Math.tan(e.wide / 2) }
}
/** How much of the sky over the shelf is none: there the letters stand, and he. */
function behindIt(w: World, e: Eye, shape: number): number {
  const { x, y, z, tan } = across(e)
  let [n, hits] = [0, 0]
  // To the sides of the shelf nothing tall either, down to the horizon.
  for (const v of [-0.34, -0.15, 0.1, 0.35, 0.6, 0.85]) for (const u of [-0.95, -0.65, -0.35, 0, 0.35, 0.65, 0.95]) {
    if (v < -0.3 && Math.abs(u) < 0.9) continue
    n++
    if (w.solid.ray(e.at, add(e.at, unit(add(add(z, x, u * tan * shape), y, v * tan)), 420), false, true)) hits++
  }
  return hits / n
}
const inPicture = (e: Eye, p: V3, shape: number, most = 260): boolean => {
  const { x, y, z, tan } = across(e), d = sub(p, e.at), deep = d[0] * z[0] + d[1] * z[1] + d[2] * z[2]
  const on = (a: V3): number => Math.abs(d[0] * a[0] + d[1] * a[1] + d[2] * a[2]) / deep / tan
  return deep > 0 && deep < most && on(x) < shape * 1.2 && on(y) < 1.2
}

const NOWHERE: Setting = { title: [], his: [0, 0, 0], wide: 0, high: 0, front: 0, lines: [] }
/** So much of the picture, from its top down, is sky. */
const ABOVE = 0.67

/** `g` null: somebody has directed it (reels/), and nothing is said about it. */
export function* carded(w: World, game: Game<any> | null, s: State, g: Great | null): Generator<void, Card, void> {
  if (onAlp(w)) return { at: WORLD, lies: NOWHERE, stands: NOWHERE, tall: 0, broad: 0, line: '', old: false, lit: {}, without: [], alp: true }
  const wheel = s.ride.kind === 'wheel', line = g ? lineOf(g, s) : '', where = whereOf(game)
  // His arms are up, and he has just jumped onto it.
  const tall = s.ride.kind === 'wheel' ? 4.3 + towerHigh(s) : Math.max(4.6, highOf(w, game, s, new Sink())), broad = s.ride.kind === 'wheel' ? 1.7 : Math.abs(CARS[s.ride.model].wheels[0]![0]) + 1.8
  const c = { tall, broad, line, old: game?.style === '1985', lies: setting(game, wheel ? tall : 7, false, line, where), stands: setting(game, wheel ? tall : 13, true, line, where) }
  const at = yield* stage(w, game, s, c), card = { ...c, at, lit: Object.fromEntries(w.map.places.filter((p) => p.light).map((p) => [p.id, nearOf(p, at.o)])) }
  // Whoever flies about there, an arrow, a window, a flamingo of thirty metres: the title is not the place for them.
  const without: string[] = []
  for (const { n, shape } of SEEN) {
    yield
    without.push(...whoIn(w, s, cardEye(card, n, shape), shape, ABOVE))
  }
  return { ...card, without }
}
export const settingOf = (c: Pick<Card, 'lies' | 'stands'>, shape: number): Setting => (shape < 1 ? c.stands : c.lies)

const DEEP = 1.7, ANGLE = 0.5
/** What lights it at night: a warm lamp before it and over it. */
export function cardLamp(c: Pick<Card, 'at' | 'lies' | 'stands'>, shape: number, night: number): Look['lamp'] {
  const { wide, high } = settingOf(c, shape), far = Math.max(wide, high)
  return { at: atIn(c.at, [-far * 0.16, high * 0.9, far * 0.62]), hue: [9 * night, 7.4 * night, 5.2 * night], reach: far * 2.6 }
}
/** One looks up at it a little: then there is nothing behind it but the sky. And from the side at first. */
const LOW = 0.11, SIDE = [0.2, 0.05] as const
/** So much of the picture it may fill, across and up. */
const FILLS = [0.92, 0.93] as const
/** From how far one sees all of it: the front of the shelf is nearer than the letters, and its near end nearer than the far one. */
function farOf({ tall, broad }: Pick<Card, 'tall' | 'broad'>, c: Setting, shape: number): number {
  const top = Math.max(c.high, c.his[1] + tall), mid = (top - c.front) / 2, tan = Math.tan(ANGLE / 2)
  const all: V3[] = [[c.his[0] - broad, top, 0], [c.his[0] + broad, top, 0], ...[-1, 1].flatMap((k): V3[] => [[k * half(c), -c.front, DEEP + 0.2], [k * half(c), 0, DEEP], [k * (c.wide / 2), c.high, 0.8]])]
  let far = 0
  for (const turn of SIDE) {
    const z = unit([Math.sin(turn), -LOW, Math.cos(turn)]), x = unit(cross([0, 1, 0], z)), y = cross(z, x)
    for (const p of all) {
      const [a, b, near] = [x, y, z].map((v) => p[0] * v[0] + (p[1] - mid) * v[1] + p[2] * v[2]) as [number, number, number]
      far = Math.max(far, near + Math.abs(a) / tan / shape / FILLS[0], near + Math.abs(b) / tan / FILLS[1])
    }
  }
  return far
}
export function cardEye(card: Omit<Card, 'lit' | 'without'>, n: number, shape: number): Eye {
  if (card.alp) return alpEye(n, shape)
  const { at, tall } = card, c = settingOf(card, shape)
  // All of it fits, he with all his hats too; and it comes a little nearer while one reads.
  const far = farOf(card, c, shape) * (1.05 - 0.05 * smooth(n / 200))
  const mid = (Math.max(c.high, c.his[1] + tall) - c.front) / 2, turn = SIDE[0] + (SIDE[1] - SIDE[0]) * smooth(n / 220)
  const eye = add(add(add(at.o, at.z, far * Math.cos(turn)), at.x, far * Math.sin(turn)), [0, 1, 0], mid - far * LOW)
  return { at: eye, aim: add(at.o, [0, 1, 0], mid), up: [0, 1, 0], wide: ANGLE, on: add(at.o, [0, 1, 0], c.high), talk: 0 }
}

const G = 60
/** How high something still is `t` pictures before it is down, and what it does after that: twice a small hop. */
function drop(left: number): number {
  if (left > 0) return (G / 2) * (left / 60) ** 2 * 2.4
  const t = -left / 60
  return t < 0.2 ? 0.45 * Math.sin((t / 0.2) * Math.PI) : t < 0.31 ? 0.12 * Math.sin(((t - 0.2) / 0.11) * Math.PI) : 0
}
const landed = (i: number): number => 3 + FALLS + i * NEXT

/** He, on the card's picture `n`: what of the state is another one for it. The rest is the last of the film. */
export function cardState(card: Card, s: State, n: number, shape = 16 / 9): State {
  if (card.alp) return alpState(s, n)
  const { at } = card, { his, title } = settingOf(card, shape)
  const left = HIS - n
  const flat = add(mul(at.x, -0.72), at.z, 0.69)
  const yaw = Math.atan2(-flat[2], flat[0])
  // A car stands behind the front of the letters with all of it: its shadow had made two words of TRAIL.
  const [x, , z] = s.ride.kind === 'car' ? CARS[s.ride.model].wheels[0]! : [0, 0, 0], back = x ? (Math.abs(x) + 1) * 0.69 + (Math.abs(z) + 0.3) * 0.72 - 0.8 : 0
  const spot = add(atIn(at, [his[0], his[1], his[2] - back]), [0, 1, 0], Math.max(0, left > 0 ? drop(left) : drop(left) * 0.8))
  const crouch = left > 0 ? 0 : 0.75 * Math.exp(left / 5)
  const ride: State['ride'] = s.ride.kind === 'wheel'
    ? { ...newWheel({ at: spot, yaw }), radius: s.ride.radius, turn: 1.05, air: left > 0 ? 30 : 0, vy: left > 0 ? -8 : 0, crouch }
    : { ...s.ride, at: spot, yaw, pitch: 0, roll: 0, v: 0, side: 0, vy: 0, steer: 0, crouch, air: left > 0 ? 20 : 0, over: 0, burst: 0, drift: 0, ox: undefined }
  const tick = s.tick + n + 1
  const say = (when: number, kind: string, power: number, what?: string): Moment => ({ tick: s.tick + 1 + when, kind, weight: 3, at: spot, power, ...(what === undefined ? null : { what }) })
  const moments = [
    ...title.map((_, i) => say(landed(i), 'letter', 0.55, String(i))), say(HIS, 'land', 0.9), say(HIS + 5, 'enough', 0.8), say(TELLS, 'box', 0.5),
  ].filter((m) => m.tick <= tick)
  // His balloon is over him there too, and not where he had it last: its string had hung down behind the title.
  const gifts = s.gifts?.float ? { ...s.gifts, float: { ...s.gifts.float, at: add(add(spot, at.x, 1.9 + 0.16 * Math.sin(n / 17)), [0, 1, 0], 4.5), v: [0, 0, 0] as V3 } } : s.gifts
  return {
    ...s, tick, ride, moments, ...(gifts && { gifts }), fall: null, rail: null, held: null, foot: null, rider: null, load: null, acting: undefined, act: left > 0 ? null : { kind: 'cheer', tick: s.tick + 1 + HIS },
    sway: s.sway.map(([a, b]) => [a * 0.3 * Math.max(0, left / HIS), b * 0.3 * Math.max(0, left / HIS)]), slick: undefined,
  }
}

const parts = new Map<string, Sink>()
const partOf = ({ id, draw }: Stands): Sink => {
  let p = parts.get(id)
  if (!p) parts.set(id, (p = new Sink())), draw(p)
  return p
}
const BROWN = hex(0xd8a066), DARK = hex(0xb97f49), SAND = hex(0xf8da4e)

/** The letters, the shelf and what is written on it. */
export function drawCard(card: Card, sink: Sink, s: State, n: number, shape: number): void {
  const { at } = card, c = settingOf(card, shape), { title, front, lines } = c, [side, stuff] = card.old ? [SAND, STUFF.flat] as const : [BROWN, STUFF.card] as const
  // The letters look along their own x.
  title.forEach((t, i) => {
    const left = landed(i) - n
    if (left > FALLS + 6) return
    const [a, b] = [Math.cos(t.turn), Math.sin(t.turn)]
    const f: Frame = { o: add(atIn(at, t.at), [0, 1, 0], drop(left)), x: add(mul(at.z, a), at.x, b), y: at.y, z: add(mul(at.x, -a), at.z, b) }
    const flat = left <= 0 ? 1 - 0.13 * Math.exp(left / 4) * Math.cos(left / 2.2) : 1.05
    stamp(sink, partOf(t), { ...f, y: mul(f.y, flat) }, t.k)
  })
  const long = half(c)
  // Two boxes, one put over the other's end, and the front folded down.
  box(sink, { ...at, o: atIn(at, [0, -0.12, 0]) }, [long, 0.12, DEEP], BROWN, STUFF.card)
  const swing = 1 - smooth(clamp((n - 6) / 16)) * (1 + 0.12 * Math.sin(clamp((n - 6) / 30) * Math.PI * 3) * (1 - clamp((n - 6) / 30)))
  const a = swing * 1.45
  const down: Frame = { o: atIn(at, [0, -0.2, DEEP]), x: at.x, y: add(mul(at.y, Math.cos(a)), at.z, -Math.sin(a)), z: add(mul(at.z, Math.cos(a)), at.y, Math.sin(a)) }
  box(sink, { ...down, o: atIn(down, [0, -front / 2, 0]) }, [long, front / 2, 0.09], side, stuff)
  box(sink, { ...down, o: atIn(down, [0, -front + 0.12, 0.02]) }, [long - 0.1, 0.1, 0.09], DARK, stuff)
  // Written letter by letter, as he does it.
  for (const { text, high, top, from, colour } of lines) {
    const now = text.slice(0, Math.max(0, Math.ceil((n - from) * 1.6)))
    if (now.trim()) write(sink, { ...down, o: atIn(down, [-measure(text, { high }).w / 2, top, 0.1]) }, now, { high, colour, middle: false, seed: 4, wobble: card.old ? 0 : 0.7, fat: card.old ? 0.72 : 0.62, stuff: STUFF.flat })
  }
  confetti(sink, add(s.ride.at, [0, 1, 0], 4.2), clamp((n - HIS) / 110), 11, 34)
}

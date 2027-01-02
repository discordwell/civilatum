// Puts the world on a canvas: the shadows, the world from above, everything that stands and moves with him in the middle of it, and the passes that make a
// picture of the light.
import { add, dot, len, mul, sub, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { FAMILIES, OTHERS, REST, WOODS } from './alp/families'
import { worn } from './alp/worn'
import type { Worm } from '../alp/worms'
import { besideThem, hazes, lampsOf } from './alp/lamps'
import { conesOf } from './cones'
import { herdsOf } from './crowd'
import type { Piece } from './cuts'
import { cooled } from '../alp/passes'
import type { Block, Eye, Look, Painter, Shot, State, Style, World } from '../types'
import { aside, NEAR, planes, shotOf, viewOf, type View } from './eye'
import { foams } from './foam'
import { bindTexture, compiled, drawnWith, floats, firstPictures, forNobody, holds, inTurn, isAble, isFirm, isSoft, LATER, learns, piecemeal, steps, together, whole, type GL, type Pass } from './gpu'
import { kit, mapped, type Kit, type Later, type Programs } from './kit'
import { CONTACT } from './alp/contact'
import type { Hides } from './hidden'
import { rays, type Lens } from './lens'
import { dusk } from './dusk'
import { exposure, weather, type Seen } from './light'
import { drawMotes } from './motes'
import { TINY } from './moving'
import { ROWS } from './old'
import { BEST, BEST_ALP, easing, shareOf } from './pace'
import { below, cropped } from './pools'
import { reads, type Writing } from './reading'
import { floorOf, type Layer, type Part } from './rims'
import { rushing, type Rush } from './rush'
import { drowned } from '../ride/water'
import { CRISP, FOUR, SIXTEEN } from './steady'
import { AT_ONCE, PARTS, shadows, TEXELS } from './shadows'
import { SLOTS } from './slots'
import { ANYWHERE, begins, seenOf, strips } from './strip'
import { FAR, OVER, PLAINER, type Counted, type Drawing, type Much } from './still'
import { grows, middle } from './tufts'
import type { Turn } from './turns'
import { goings, SOFTLY } from './way'

/** Ticks after which the programs that can cut the world are made, where there is somebody who does that. */
const READY = 300
/** So many pictures lie between two of them that draw for the first time: when the arrow is there already, while he stands or lies there, and while he rides; and he rides without them so long. The
 * arrow comes after a minute. */
const TRIES = { cuts: 3, stands: 12, rides: 130, from: 2300 }
/** Those that are not the same in both sets (kit.ts), what one sees first of it first. */
const HEAVING = ['land', 'still', 'copy', 'live', 'grass', 'flowers', 'hem'] as const, CUTTING = ['land', 'still', 'copy', 'live', 'film', 'grass', 'toy', 'water', 'flowers', 'hem', 'above'] as const satisfies readonly (keyof Programs)[]
/** Metres from the eye at which nothing is sharp through a lens wide open (Eye.soft). In the climb he is fifteen away, and what is close behind him twenty to thirty. */
const BLURS = 34
/** From so many metres in front of him something hides him; and how much of him one sees through it. */
const THROUGH = 1.3, GHOST = 0.42
/** In the stencil he is 1, and what covers him this. */
const COVERS = 2
/** And which part of the picture it lies in (strip.ts): one more of these for each. */
const STRIP = 0x20, STRIPS = 0x60
/** The line round him: 0 thin and in his own colours (cream in a tile), 1 none, 2 cream paper. `&edge=` in the address tries the others. */
export const DEFAULT_EDGE = 0
const EDGE = Number(new URLSearchParams(location.search).get('edge') ?? DEFAULT_EDGE)

/** The light outside, packed as light is (shade.ts). */
const DAYLIGHT = [0.8, 0.75, 0.68] as const

/** Pixels that two corners are apart at the most if nobody can tell them from one (still.ts). */
const GRAIN = 1.6
/** So many times as many on the alp, by how weak the machine is; but in a small window, or where few rows are drawn for a large one, no more than in so many rows: what is there is as large for him as ever. */
const COARSE = [1, 2.6, 3.5, 5] as const, ROWS_ = 700
/** `&collect=1` in the address: on a page that stands still each picture is as it would be while one plays, and not made of sixteen (steady.ts); or of any other number. */
const COLLECTS = Number(new URLSearchParams(location.search).get('collect') ?? 0)
/** How large the picture in the puddles is, of the whole one, at each fineness. */
const PUDDLE = [0.3, 0.4, 0.5] as const

/** What it cost to draw the last picture: our own time in it, and how far the painter has had to go down with its quality. */
export interface Cost extends Counted {
  ms: number
  level: number
  /** The calls by what they were for. */
  called: Record<string, number>
  /** The triangles by what they were drawn for. The wide shadow and the cover of the grass are kept for some metres: a picture without them is cheaper. */
  parts: Record<string, number>
}

/** Where a point is in the picture, from 0 to 1, and how large he is there; nothing if it is behind one's back or far out of sight. */
function whereIs(p: V3, { vp, high }: View): [x: number, y: number, large: number] {
  const row = (r: number) => vp[r]! * p[0] + vp[4 + r]! * p[1] + vp[8 + r]! * p[2] + vp[12 + r]!
  const deep = row(3)
  if (deep < NEAR) return [0, 0, 0]
  const [x, y] = [0.5 + row(0) / deep / 2, 0.5 + row(1) / deep / 2]
  return Math.abs(x - 0.5) > 1 || Math.abs(y - 0.5) > 1 ? [0, 0, 0] : [x, y, Math.min(0.9, Math.max(0.16, 2 / deep / high))]
}

/** How low the ground is that a shadow near him can fall on, and a little lower: under the hut there is none. */
function lowest({ land: { y, side, cell, half } }: World, [x, , z]: V3): number {
  const on = (v: number): number => Math.round((v + half) / cell), step = Math.max(1, Math.round(6 / cell)), far = Math.ceil(54 / cell)
  let low = Infinity
  for (let j = Math.max(0, on(z) - far); j < Math.min(side, on(z) + far); j += step) for (let i = Math.max(0, on(x) - far); i < Math.min(side, on(x) + far); i += step) if (y[j * side + i]! < low) low = y[j * side + i]!
  return low < Infinity ? low - 4 : -100
}

/** Turns the world back to where he sits still in it, so that the pattern on what he drives stays put. */
function heldBy({ ride }: State): Float32Array {
  const [sy, cy] = [Math.sin(ride.yaw), Math.cos(ride.yaw)]
  const x: V3 = [cy, 0, -sy], z: V3 = [sy, 0, cy], { at } = ride
  return new Float32Array([x[0], 0, z[0], 0, x[1], 1, z[1], 0, x[2], 0, z[2], 0, -dot(x, at), -at[1], -dot(z, at), 1])
}

export function painter(canvas: HTMLCanvasElement): Painter & {
  /** Everything that takes a while, bit by bit: painting the strokes, sending the map. Without it the first picture does it all at once. `indoors`: one sees nothing of the sky, the ground and what grows there yet, and it is
   * not waited for: `opens` has it ready while he is still inside. For the style `alp`. */
  warm(w: World, style?: Style, indoors?: boolean): Generator<unknown, void>
  /** All of that which needs no world, for whoever is still building one: the programs are asked for, and the card paints its tiles meanwhile. For the style `alp`, `indoors`; `warm` goes on from there. */
  begins(): Generator<unknown, void>
  /** What `warm` has left for later, until so late, or as much as is good for one picture. */
  /** So many milliseconds went into something else between two pictures, and the next one comes later for that and not for the card: how good a picture it can keep up with is found out without them. Infinity: nobody knows how many. */
  busy(ms: number): void
  /** True: there is more of it that can be done now. */
  opens(until: number): boolean
  /** All of it is there. */
  readonly opened: boolean
  /** What of it is, for whoever measures. */
  readonly parts: readonly string[] | 'all'
  /** What the card has against any program there is (kit.ts). */
  tries(w: World): string[]
  /** All that is written on the island, as it is now, for whoever checks it (scripts/signs.mjs). */
  signs(w: World): Writing[]
  /** The same for the island with more on it, while the one before is still shown: afterwards the first picture of `w` costs no more than any other. */
  grow(w: World): Generator<unknown, void, void>
  cost: Cost
  /** For who gets a world ready while something else is to be seen: of the time for which the card heard nobody, this share the page has to itself before it goes on. */
  share: number
  /** The card is at its first pictures, or the page has its turn. */
  rests(): boolean
  /** Somebody in the last picture is still coarser than he should be there (troupe.ts): whoever shows one picture and then, at once, another asks before he shows it. */
  lacks(): boolean
  /** What was compiled for them, and for how many milliseconds the card heard nobody. */
  firsts: readonly [programs: string, ms: number][]
  /** This browser has no WebGL2: it draws nothing, ever. */
  none?: boolean
} {
  const cost: Cost = { triangles: 0, calls: 0, ms: 0, level: 0, parts: {}, called: {} }
  let told = 0, rung = 0
  /** All that has been drawn since the last time was for this. */
  const was = (what: string) => {
    if (cost.triangles > told) cost.parts[what] = (cost.parts[what] ?? 0) + cost.triangles - told
    told = cost.triangles
    if (cost.calls > rung) cost.called[what] = (cost.called[what] ?? 0) + cost.calls - rung
    rung = cost.calls
  }
  const maybe = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' })
  if (!maybe) return { draw: () => null, dispose() {}, *begins() {}, *warm() {}, *grow() {}, busy() {}, opens: () => false, opened: true, parts: 'all', tries: () => [], signs: () => [], rests: () => false, lacks: () => false, share: 0, firsts: [], cost, none: true }
  const gl: GL = maybe
  /** So many are laid over each other on a page that stands still: without a card nobody waits for sixteen. */
  const stills = COLLECTS || (isSoft(gl) ? FOUR : SIXTEEN)
  const pace = easing(isFirm(gl), isAble(gl)), rush = rushing(), goes = goings()
  /** What stands still and is not there in this picture (Still.there). */
  let gone: readonly Block[] = []
  /** The glow-worms in this picture. */
  let worms: readonly Worm[] = []
  /** Where in the last picture something lay like glass over what is behind it. */
  let rimmed: Part | null = null
  const falls = dusk()
  let all: Kit | null = null
  /** What `grow` has made ready and nobody has seen yet. */
  let next: ReturnType<typeof mapped> | null = null
  /** The maps of which everything is on the card. */
  const there = new WeakSet<NonNullable<Kit['map']>>()
  /** All of it now, however long it takes, for whoever has not had it made before (`warm`). The apple tree was in no film: its leaves are made by nobody but `warm`, and the page of the films asks for pictures only (2027-01-01). */
  function makes(w: World, style: Style): void {
    const k = ready(w), alp = style === 'alp'
    opening = joined = null
    for (const work of [k.load(undefined, alp), ...(alp ? [k.alp().load(), k.carve(), k.skin.coats(), k.meadow.load(w)] : []), k.map!.load(), k.pools.load(w)]) for (const _ of work);
    there.add(k.map!)
  }
  let share = 0
  const turn = (): number => share
  /** Our own work, in which the card paints something now and then. */
  const own = (work: Generator<unknown, unknown, void>) => piecemeal(gl, work, turn, true)
  /** Of what comes later all that has joined the picture already, as long as not everything has; and the work on the rest. */
  let joined: Set<Later> | null = null, opening: Generator<unknown, void> | null = null
  const out = (part: Later): boolean => !joined || joined.has(part)
  /** One after the other, and never two in one picture: a card has a program ready only when it has drawn with it. */
  function* rest(k: Kit): Generator<unknown, void> {
    /** The world as it is by then: the other places may have come meanwhile (`grow`), and who still asked for the one before got that built anew, and for three seconds there was no picture at all (2027-01-02). */
    const here = (): World => k.map!.w
    for (const [part, needs] of k.later(k.style('alp'))) {
      for (const p of needs) p.ask()
      if (part === 'toys') yield* k.troupe.load()
      if (part === 'sky') yield* k.alp().load(turn)
      if (part === 'meadow') k.meadow.tries()
      if (part === 'dust') {
        k.puffs.ready()
        k.spray().tries()
        k.pools.program('alp', false)
      }
      // The ground reads what grows on it, and how that lies: without that the card had nothing to do with it, and there was none (2027-01-01).
      if (part === 'land') {
        // Until then the card is given whatever does not need it.
        yield* ahead(null)
        // What grows there only the places themselves say (alp/flora/grows.ts).
        while (here().map.places.some((p) => p.later)) yield LATER
        yield* own(k.map!.ground.load())
        yield* own(k.meadow.load(here()))
      }
      yield* compiled(gl)
      if (part === 'above') k.above.forget()
      joined?.add(part)
      fresh = true
      // Whoever draws with a new program stands behind all that are still being made: so the next ones are asked for when these have drawn.
      while (fresh) yield LATER
    }
    yield* own(k.pools.load(here()))
    there.add(k.map!)
    joined = null
    // What needs nothing of outside is made ready while that is still being built.
    yield* ahead(null)
    if (!here().map.places.some((p) => p.later)) yield* ahead()
  }
  /** The last picture there was: whoever looks ahead sees what lies there in the same light. */
  let lately: { eye: Eye; s: State; look: Look; sky: Parameters<Kit['air']['set']>[3]; dark: ReturnType<typeof shadows> } | null = null
  /**
   * Whatever has a program draws once while he is still asleep, small and for nobody, one new thing to a picture: a card has a program ready only when it has drawn with it, and stands still for that, from a tenth of a second to half of
   * one. Where nobody had ever seen the alp twenty of them had fallen into the two seconds in which he rolls out of the door (2027-01-01). `from`: what only the other places have is looked at from there (`MapDef.ahead`); null: from where
   * he sits, and whoever has nothing to show there draws a triangle of something (gpu.ts, `forNobody`).
   */
  function* ahead(from: readonly string[] | null = all!.map!.w.map.ahead ?? []): Generator<unknown, void> {
    const eyes = from?.flatMap((id) => all!.map!.w.spots[id] ?? []).map(({ at: [x, y, z], yaw }): Eye => {
      const [ax, az] = [Math.cos(yaw), -Math.sin(yaw)]
      return { at: [x - ax * 9, y + 5, z - az * 9], aim: [x + ax * 20, y + 3, z + az * 20], up: [0, 1, 0], wide: 1.1 }
    })
    for (const eye of eyes ?? [null]) {
      for (let whole = false; !whole; ) {
        // Not beside something that joins by itself, and not before the card is done with the last one.
        while (!entire || fresh || !lately || first.rests(share)) yield LATER
        yield* inTurn(gl)
        whole = first.tries(() => peek(eye ?? lately!.eye))
        yield LATER
      }
    }
  }
  function peek(eye: Eye): void {
    const k = all!, w = k.map!.w, { s, look, sky, dark } = lately!, set = k.style('alp'), [width, height] = [192, 108], view = viewOf(eye, width / height), had = { ...cost, parts: { ...cost.parts }, called: { ...cost.called } }
    k.alp().other(look.hour?.at ?? 0, s.tick / 60, eye.at)
    k.air.turns(null)
    k.air.set(w, s, look, sky, eye, dark.sharp, dark.wide, { texels: dark.texels, pixel: (2 * view.high) / height, fine: 2, over: k.above.over })
    const much = { ...BEST_ALP.much, holes: true }
    scene(k, 'alp', set, s, view, k.small, width, height, 0, 2, much, false, false)
    rims(k, set, { ...view, strips: ANYWHERE }, k.small, much)
    const begin = (p: Pass): void => {
      p.use()
      dressed(k)(p)
    }
    k.map!.brook?.draw('alp', s, view, k.small, 2, begin, cost)
    k.map!.grove?.air(s, view, k.small, pace.level(), begin, cost)
    k.spray().draw(k, s, view, k.small, cost, true)
    k.puffs.draw(k, s, view, k.small, [], true, true)
    k.meadow.shade(w, (p, vp) => { begin(p); gl.uniformMatrix4fv(p.at('vp'), false, vp); k.map!.ground.bind(p, 4) }, view, sky.sun, pace.level(), k.cover, cost, false)
    k.dim.begin(64, 64)
    gl.enable(gl.DEPTH_TEST)
    k.snowed.shadow(view.vp, cost)
    k.map!.crown.draw('low', (p) => { begin(p); gl.uniformMatrix4fv(p.at('vp'), false, view.vp); k.wind.calm(p); k.map!.ground.bind(p, 4) }, planes(view.vp), view.at, much, false, cost)
    gl.bindFramebuffer(gl.FRAMEBUFFER, k.small.frame)
    gl.viewport(0, 0, width, height)
    k.pools.draw('alp', () => false, (p) => { begin(p); gl.uniformMatrix4fv(p.at('vp'), false, view.vp) }, view, width, height, s, cost)
    k.steady.tries(k.faint, k.small, view, (p, begins) => {
      begins(p.copy, [0, 0])
      // (Its two pictures too: what lies in a slot by chance may be a shadow, and then the browser refuses the drawing, and nothing has been made ready.)
      for (const [slot, name] of [[3, 'frames'], [4, 'frames0']] as const) { bindTexture(gl, slot, k.map!.copies.frames()); p.copy.int(name, slot) }
      k.map!.blocks.token()
      k.troupe.went(p.toy, begins, cost)
      k.snowed.went(begins, cost)
    })
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    Object.assign(cost, had)
  }
  // When the graphics card has forgotten everything, the next picture makes it anew.
  const lost = (e: Event) => e.preventDefault()
  const back = () => {
    all = next = opening = joined = begun = null
    first.anew()
    tried.clear()
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', back)

  /** Everything that a picture of this world needs has drawn once. */
  let entire = false
  const first = firstPictures(gl)
  /** Something has joined, and not all of it has drawn yet: each picture has one program more. */
  let fresh = false
  const forgets = (k: Kit): void => {
    k.wide.forget()
    k.near.forget()
    k.cover.forget()
    k.above.forget()
  }
  const ready = (w: World): Kit => {
    all ??= kit(gl)
    if (all.map?.w !== w) {
      const more = next?.w === w ? next : null
      all.map?.dispose(!more)
      all.map = more ?? mapped(gl, w)
      all.troupe.lives(w.map.id)
      next = null
      // What the alp has got ready beside it joins the picture that is there; another world begins its own.
      if (more && w.map.id === 'alp') {
        fresh = true
        // As long as not all parts have joined, that goes on, and looks ahead when it is done (`rest`).
        if (isFirm(gl) && !joined) opening = ahead()
      } else {
        entire = false
        first.begins()
      }
      forgets(all)
    }
    return all
  }

  /** Which of the programs that can cut have had a picture of their own, by style and name; and how many pictures ago the last one was. */
  const tried = new Set<string>()
  let rests = 0
  /**
   * A card has a program ready only when it has drawn with it: on a card that knew none of them the first click of the arrow stopped the picture for 0.6 s, and for seven where the machine had other
   * things to do (2026-12-30). So each of them draws one ordinary picture before the arrow comes, one after the other, while nothing is cut: that looks the same, and each takes only its own moment,
   * the first ones while he stands still. And where the arrow is quicker (`cuts`) they join in one by one: a wave runs through the lawn some pictures before it runs through the flowers.
   */
  function tries(k: Kit, style: Style, plain: Programs, s: State, cuts: boolean, waits = false): Programs {
    const can = k.style(style, true)
    if (waits) return cuts ? can : plain
    const had = (n: keyof Programs): boolean => tried.has(`${style} ${n}`)
    // A click lets the ground heave, and a figure knows nothing of that.
    const next = (cuts && !k.cuts.boxes() ? HEAVING : CUTTING).find((n) => can[n] && !had(n))
    if (!next && (!cuts || k.cuts.boxes())) return cuts ? can : plain
    const set: Programs = { ...plain }
    if (cuts) for (const n of CUTTING) if (had(n)) Object.assign(set, { [n]: can[n] })
    const stands = !!s.fall || Math.abs(s.ride.v) < 0.5, p = next && can[next]
    if (++rests < (cuts ? TRIES.cuts : stands ? TRIES.stands : s.tick < TRIES.from ? Infinity : TRIES.rides) || !p || !('use' in p ? [p] : Object.values(p)).every((q) => q.ready())) return set
    tried.add(`${style} ${next}`)
    rests = 0
    return { ...set, [next!]: p }
  }

  /** All that stands still, for one matrix; and crowds, if they are wanted. `what` it is for. */
  /** `soft`: what goes thin is there in some of a pixel's samples and not in others, from now on, or nothing is. */
  const soft = (on: boolean): void => { if (on) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); else gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE) }
  function standing(what: string, k: Kit, set: { still: Pass; copy: Pass; land?: Pass; families?: Programs['families'] }, vp: Float32Array, eye: V3, much: Much, crowds: boolean, dress: (p: Pass) => void, piece?: Piece, see = piece?.see ?? planes(vp), how: Pick<Drawing, 'goes' | 'veil' | 'part' | 'zone' | 'starts' | 'hides' | 'falls'> & { /** What stands still for good, or what may not. */ only?: 'stays' | 'stirs'; /** What goes thin does so sample by sample. */ thins?: boolean; /** Without the ground and the crown of the tree, or nothing but those. */ ground?: 'without' | 'only'; /** The how manieth part of the picture this is (strip.ts), and 0 is all of it. */ nth?: number } = {}) {
    const map = k.map!
    if (piece) eye = piece.eye
    const begin = (p: Pass) => {
      p.use()
      k.cuts.only(p, piece?.n ?? 0)
      gl.uniformMatrix4fv(p.at('vp'), false, vp)
      dress(p)
    }
    const dark = what.includes('shadow'), { part, only, thins, ground, nth = 0 } = how, last = !part || part.i === part.of - 1, { families } = set
    // What goes thin does so sample by sample (surface.ts). On the alp only the rest can, what belongs to no family: of all others the card may ask first who is in front.
    const firm = (on: boolean): void => { if (thins) soft(!on) }
    const frames = (tex: WebGLTexture | null, p = set.copy) => {
      bindTexture(gl, 9, tex)
      p.int('frames', 9)
    }
    /** Makes the program of a family ready, or the one for the rest: each draws copies, and what stands there once. */
    const own = families && ((family: number, tex: WebGLTexture | null): Pass => {
      const p = family < REST && (family !== OTHERS || out('stuffs')) ? families[family]! : set.copy
      begin(p)
      frames(tex, p)
      firm(family < REST)
      return p
    })
    firm(false)
    if (only !== 'stirs' && ground !== 'only') {
      if (!own) begin(set.still)
      how.veil?.(false)
      map.blocks.draw(set.still, see, eye, much, cost, { dark, gone, part, zone: how.zone, starts: how.starts, hides: how.hides, falls: how.falls, of: own ? (f) => own(f, map.copies.frames()) : undefined })
    }
    if (!own && ground !== 'only') begin(set.copy)
    // What can be knocked over comes with the last part of what stands for good, or by itself.
    if (ground !== 'only') for (const c of [...(only === 'stirs' ? [] : [map.copies]), ...(only === 'stays' || !last ? [] : [map.loose])]) {
      if (!own) frames(c.frames())
      const stays = c === map.copies
      c.draw(set.copy, see, eye, much, cost, { ...how, dark, above: what === 'from above', part: stays ? part : undefined, once: stays && much.leaner ? () => (begin(set.still), how.veil?.(false), set.still) : undefined, begun: () => {
        begin(set.copy)
        frames(c.frames())
      }, of: own ? (f, once) => {
        if (once) how.veil?.(false)
        return own(f, c.frames())
      } : undefined, panes: what === 'what stands' && much.holes ? nth : undefined })
    }
    // In a picture for nobody each family has something (gpu.ts).
    if (own && what.startsWith('what stands') && ground !== 'only' && forNobody(gl)) {
      how.starts?.()
      for (let f = 0; f <= REST; f++) {
        own(f, map.copies.frames())
        map.blocks.token()
      }
    }
    if (crowds && ground !== 'only') {
      if (own) own(REST, null)
      map.crowds.draw(set.copy, see, eye, much, cost, { ...how, dark }, frames)
    }
    was(what)
    if (only === 'stirs' || ground === 'without') return
    // A tree of the alp: its wood and its leaves. It is as large as a house: he is seen through it. For the light from above it is not there, for a crown is no roof: what stood under it had been black.
    how.veil?.(false)
    firm(false)
    if (what !== 'from above') map.crown.draw(dark ? 'dark' : what === 'cover of the grass' ? 'low' : 'look', begin, see, eye, much, what === 'what stands', cost, part, how.zone, how.hides)
    was(`${what}: tree`)
    if (!set.land || !last || (!dark && !out('land'))) return
    firm(!!families)
    how.veil?.(false)
    begin(set.land)
    map.ground.bind(set.land, 4)
    map.ground.draw(see, eye, cost)
    was(`${what}: land`)
  }

  /** What every pass that shades something has to be told. */
  const dressed = (k: Kit) => (p: Pass) => {
    // First: some bind to whatever slot was used last.
    k.wind.bind(p)
    k.tread.bind(p)
    k.meadow.bind(p)
    if (p.at('woody')) k.map!.grove?.bind(p)
    bindTexture(gl, 0, k.tiles(), gl.TEXTURE_2D_ARRAY)
    bindTexture(gl, 1, k.sharp.depth)
    bindTexture(gl, 2, k.wide.shown.depth)
    bindTexture(gl, 3, k.moving.depth)
    for (const [i, name] of ['marks', 'nearShade', 'wideShade', 'liveShade'].entries()) p.int(name, i)
    if (p.at('relief')) {
      bindTexture(gl, SLOTS.relief, k.relief(), gl.TEXTURE_2D_ARRAY)
      p.int('relief', SLOTS.relief)
    }
    if (p.at('alpine')) {
      bindTexture(gl, SLOTS.alpine, k.alpine(), gl.TEXTURE_2D_ARRAY)
      p.int('alpine', SLOTS.alpine)
    }
    if (p.at('nearDeep')) {
      bindTexture(gl, SLOTS.metres, k.sharp.depth)
      p.int('nearDeep', SLOTS.metres)
    }
    if (p.at('clouded_')) k.alp().laps(p)
    if (p.at('bounced')) k.bounce.bind(p)
    if (p.at('bristles')) {
      bindTexture(gl, SLOTS.bristles, k.skin.bristles())
      p.int('bristles', SLOTS.bristles)
    }
    if (p.at('above')) {
      bindTexture(gl, 12, k.above.picture)
      p.int('above', 12)
    }
  }

  /** The world as one eye sees it, into a picture with its depth. */
  function scene(k: Kit, style: Style, set: Programs, s: State, view: View, screen: Kit['screen'], width: number, height: number, samples: number, fine: number, much: Much, meadow: boolean, old: boolean, wires: (() => void) | null = null, hides: Hides | null = null) {
    const dress = dressed(k)
    const begin = (p: Pass, piece = 0) => {
      p.use()
      k.cuts.only(p, piece)
      gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
      dress(p)
    }
    /** There is a meadow in this picture (alp/meadow.ts), and what makes its programs ready. */
    const grassed = style === 'alp' && !wires && out('meadow'), sown = (p: Pass): void => {
      begin(p)
      k.map!.ground.bind(p, 4)
    }
    /** What the wood wants besides: where somebody has gone through what grows. */
    const wooded = (p: Pass): void => { sown(p); k.meadow.bind(p) }
    const pieces = k.cuts.pieces(view.at)
    screen.begin(width, height, samples)
    gl.enable(gl.DEPTH_TEST)
    // As long as there is no sky it is light outside all the same, for whoever looks at the door from the dark: a beam of the sun had come out of a black gap (a stranger, 2027-01-01).
    const [r, g, b] = out('sky') ? [0, 0, 0] as const : DAYLIGHT
    gl.clearColor(r, g, b, 0)
    gl.clearStencil(0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
    // What covers him, and he is not seen through it: whatever is there many times, and whoever lives. All of that is either small, or it goes. Only through what is as large as a house, and what stands there once, one sees him.
    const veil = (covers: boolean): void => gl.stencilFunc(gl.ALWAYS, covers ? COVERS : 0, COVERS)
    gl.enable(gl.STENCIL_TEST)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE)
    gl.stencilMask(COVERS)
    veil(false)
    const moves = (): void => {
      if (!k.live.some() || !out('moves')) return
      begin(set.live)
      if (samples && !old) soft(true)
      k.live.seen(planes(view.vp), view.at, TINY.seen * much.plain, cost)
      k.skin.show(set.skin, begin, false, view, height, cost)
      if (out('toys')) k.troupe.show(set.toy, begin, false, cost, { everybody: screen === k.small, veil })
      was('what moves')
    }
    // The order on the alp: first whatever is whole, the blades with it, and then what may leave points out (the floor cut out of what stands round him, hair and feathers, leaves cut from a strip, the ground with its holes). As long as everything is whole the
    // chip asks who is in front and paints only him; at the first program that may leave a point out it has to paint all it has by then, and again after each. In another order it painted the yard three times over (on the owner's Mac, 2027-01-02).
    if (!grassed) moves()
    /** What is left for after the blades. */
    const then: (() => void)[] = []
    // What goes thin before him is there in some of a pixel's samples and not in others; and so is the glass of a window.
    if (samples && !old) soft(true)
    const how = { goes: screen === k.screen ? goes : undefined, thins: samples > 0 && !old, hides }
    if (view.strips) {
      // Each part of the picture by itself, and in the one where he is things begin right before him (strip.ts). Whether he is seen through them nobody asks here.
      gl.stencilMask(STRIPS)
      gl.enable(gl.SCISSOR_TEST)
      for (const [i, { left, right, low, top }] of view.strips.entries()) {
        const [x0, x1, y0, y1] = [(left + 1) * width, (right + 1) * width, (low + 1) * height, (top + 1) * height].map((v) => Math.round(v / 2)) as [number, number, number, number]
        gl.scissor(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0))
        gl.clearStencil(i * STRIP)
        gl.clear(gl.STENCIL_BUFFER_BIT)
      }
      gl.disable(gl.SCISSOR_TEST)
      gl.clearStencil(0)
      gl.stencilMask(0)
      // Most of what there is lies behind all of that, and is drawn once for the whole picture.
      const zone = { ahead: view.ahead, upto: Math.max(...view.strips.map((s) => s.near)) }
      standing('what stands', k, set, view.vp, view.at, much, true, dress, undefined, undefined, { ...how, ground: 'without', zone: { ...zone, nearer: false } })
      for (const [i, { left, right, low, top, near }] of view.strips.entries()) {
        // Nothing is seen of a part that has another one all over it.
        const over = view.strips[i + 1]
        if (over && over.left <= left && over.right >= right && over.low <= low && over.top >= top) continue
        const { vp, from } = begins(view, near)
        gl.stencilFunc(gl.EQUAL, i * STRIP, STRIPS)
        gl.depthRange(from, 1)
        standing('what stands', k, set, vp, view.at, much, true, dress, undefined, planes(i ? cropped(vp, [left, low, right, top]) : vp), { ...how, ground: 'without', nth: i + 1, zone: { ...zone, nearer: true } })
        // And the floor he rolls on, as far as it comes.
        const floor = floorOf(gl, view, i, width, height)
        const lays = (): void => {
          if (!floor) return
          gl.stencilFunc(gl.EQUAL, i * STRIP, STRIPS)
          gl.depthRange(floor.from, floor.to)
          before(k, set, view, much, floor, 4)
        }
        if (grassed) then.push(lays)
        else lays()
      }
      gl.depthRange(0, 1)
      gl.stencilMask(COVERS)
    } else if (grassed) standing('what stands', k, set, view.vp, view.at, much, true, dress, undefined, undefined, { ...how, veil, ground: 'without' })
    if (grassed) {
      // What of it stands before him hides him, and he is not seen through it: a mouse in the grass is no glass. On the line to him it lies down (alp/glsl.ts, `sight`).
      veil(true)
      k.meadow.draw(k.map!.w, sown, view, pace.level(), k.cover, cost, was, hides)
      k.map!.grove?.firs(view, pace.level(), wooded, cost)
      was('the wood')
      gl.stencilMask(0)
      for (const lays of then) lays()
      gl.depthRange(0, 1)
      gl.stencilMask(COVERS)
      veil(false)
      moves()
      veil(false)
    }
    standing('what stands', k, set, view.vp, view.at, much, true, dress, undefined, undefined, { ...how, veil, ...((view.strips || grassed) && { ground: 'only' }) })
    gl.stencilMask(0xff)
    gl.disable(gl.STENCIL_TEST)
    // And every piece the arrow has in its hand, with whatever lives on it.
    for (const p of pieces) {
      standing('what is carried', k, set, view.vp, view.at, much, true, dress, p)
      if (!k.live.some()) continue
      begin(set.live, p.n)
      k.live.seen(p.see, p.eye, TINY.seen, cost)
      k.troupe.show(set.toy, (q) => begin(q, p.n), false, cost, { everybody: true })
    }
    soft(false)
    const { ground } = k.map!, below = drowned(k.map!.w, s, view.at)
    // In the black room there is no sea, and no grass: they are a mile below it.
    const sea = (): void => {
      if (wires || !ground.wet() || !out('land')) return
      begin(set.water)
      gl.uniform1f(set.water.at('ends'), k.map!.w.map.ends ? k.map!.w.map.half : 0)
      foams(gl, set.water, s)
      ground.bind(set.water, 4)
      ground.flood(cost)
    }
    // From below the sea hides whatever stands over it, but not him, whose head is still out: how far off it is it says only when he is there (at the end).
    if (!below) sea()
    if (out('sky')) heaven(k, set, begin, view)
    if (below) {
      gl.depthMask(false)
      sea()
    }
    const bay = (far = false): void => k.map!.bay.draw(s, k.cuts.at, planes(view.vp), view.at, (p) => {
      begin(p)
      gl.uniform1f(p.at('ends'), k.map!.w.map.ends ? k.map!.w.map.half : 0)
      foams(gl, p, s)
      ground.bind(p, 4)
    }, cost, far)
    bay()
    gl.depthMask(true)
    if (screen === k.screen) k.pools.draw(style, k.cuts.at, begin, view, width, height, s, cost)
    if (meadow) for (const part of [null, ...pieces]) for (const p of [set.grass, fine ? set.flowers : null]) if (p) {
      begin(p, part?.n)
      const from = part ? k.cuts.carried(view, part) : view
      ground.bind(p, 4)
      bindTexture(gl, 9, k.cover.depth)
      p.int('cover', 9)
      gl.uniform4f(p.at('covered'), ...k.cover.at)
      if (p === set.grass) k.grass.draw(p, from, fine, ground.lawn, cost)
      else k.grass.flowers(p, from, ground.lawn, cost)
    }
    was('grass and water')
    if (grassed) {
      gl.enable(gl.STENCIL_TEST)
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE)
      gl.stencilMask(COVERS)
      veil(true)
      k.meadow.lies(sown, view, pace.level(), k.cover, cost, was, hides)
      k.map!.grove?.draw(s, view, pace.level(), wooded, cost, hides)
      was('the wood')
      gl.stencilMask(0xff)
      gl.disable(gl.STENCIL_TEST)
    }
    // What is fading before him or before the lens, laid over whatever one sees through it like glass: of its many leaves the nearest at each point, and that once. So first how far off they are, and then the colour.
    if (much.holes) for (const c of [k.map!.copies, k.map!.loose]) for (const [i, strip] of [null, ...(view.strips ?? [])].entries()) if (c.fades(i)) {
      begin(set.copy)
      bindTexture(gl, 9, c.frames())
      set.copy.int('frames', 9)
      if (strip) {
        const { vp, from } = begins(view, strip.near)
        gl.uniformMatrix4fv(set.copy.at('vp'), false, vp)
        gl.depthRange(from, 1)
        gl.enable(gl.STENCIL_TEST)
        gl.stencilMask(0)
        gl.stencilFunc(gl.EQUAL, (i - 1) * STRIP, STRIPS)
      }
      gl.colorMask(true, true, true, false)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      // (alp/kin.ts: of 2.25 there is only the depth.)
      gl.uniform1f(set.copy.at('glass'), 2.25)
      c.glass(set.copy, i, cost)
      gl.uniform1f(set.copy.at('glass'), 2)
      gl.depthFunc(gl.EQUAL)
      gl.depthMask(false)
      c.glass(set.copy, i, cost)
      gl.depthMask(true)
      gl.depthFunc(gl.LESS)
      gl.disable(gl.BLEND)
      gl.colorMask(true, true, true, true)
      gl.uniform1f(set.copy.at('glass'), 0)
      gl.depthRange(0, 1)
      gl.stencilMask(0xff)
      gl.disable(gl.STENCIL_TEST)
    }
    was('what fades')
    // On the weakest machines the edge that is painted has to do.
    if (set.hem && fine && !wires) for (const part of [null, ...pieces]) {
      const from = part ? k.cuts.carried(view, part) : view
      begin(set.hem, part?.n)
      ground.bind(set.hem, 4)
      ground.hem(set.hem, part?.see ?? planes(view.vp), from.at, cost)
    }
    was('grass and water')
    if (k.live.glass()) {
      // Glass: over whatever one sees through it.
      begin(set.live)
      gl.uniform1f(set.live.at('panes'), 1)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.colorMask(true, true, true, false)
      k.live.panes(cost)
      gl.colorMask(true, true, true, true)
      gl.disable(gl.BLEND)
      gl.uniform1f(set.live.at('panes'), 0)
    }
    // He comes last: then the picture knows where one sees him, and where not.
    if (k.live.he()) {
      if (screen === k.screen) k.over.clear(view, old ? 0 : 1)
      gl.enable(gl.STENCIL_TEST)
      gl.stencilFunc(gl.ALWAYS, 1, 1)
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE)
      he(k, set, begin, s, view, height, 0)
      // On the alp he is never seen through a thing: that makes way for him (strip.ts).
      if (!old && style !== 'alp') he(k, set, begin, s, view, height, GHOST)
      gl.stencilFunc(gl.EQUAL, 0, 1)
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP)
      k.skin.pale(set.skin, begin, view, height, cost)
      gl.disable(gl.STENCIL_TEST)
    }
    if (below) {
      gl.colorMask(false, false, false, false)
      sea()
      bay(true)
      gl.colorMask(true, true, true, true)
    }
    // (A weaker machine has no dust in the light. But it has the glow-worms: under the spruces they are what shows the way.)
    if (set.motes && (fine > 1 || worms.length) && out('dust')) {
      begin(set.motes)
      gl.colorMask(true, true, true, false)
      drawMotes(gl, set.motes, view, cost, style === 'alp' ? k.alp().swarm(s.ride.at) : undefined, worms, fine > 1)
      gl.colorMask(true, true, true, true)
    }
    was('he')
    wires?.()
    was('wires')
    screen.settle()
  }

  /** What stands nearer than things begin in a part of the picture (strip.ts), with the program of the rest, which alone may leave points out. `glass`: what of it (surface.ts). */
  function before(k: Kit, set: Programs, view: View, much: Much, { vp, see, upto, tell, starts }: Layer, glass: number): void {
    const { copy, wooden } = set, dress = dressed(k), both = wooden ? [copy, wooden] : [copy]
    for (const p of both) {
      p.use()
      dress(p)
      // What stands there once asks nothing of this one, but the card will not have the picture itself lie there, as the water has left it.
      bindTexture(gl, 9, k.map!.copies.frames())
      p.int('frames', 9)
      tell(p)
      gl.uniform1f(p.at('glass'), glass)
    }
    standing('what stands before him', k, { ...set, still: copy, families: wooden && FAMILIES.map((_, i) => (i === WOODS ? wooden : copy)) }, vp, view.at, much, true, dress, undefined, see, { goes, ground: 'without', zone: { ahead: view.ahead, upto, nearer: true }, starts })
    for (const p of both) {
      p.use()
      gl.uniform1f(p.at('glass'), 0)
    }
  }
  /** What was left out before him comes back round the free place (rims.ts). Gives the part of the picture in which there was any. */
  const rims = (k: Kit, set: Programs, view: View, screen: Kit['screen'], much: Much): Part | null => (out('moves') ? k.rims.draw(view, screen, (layer) => before(k, set, view, much, layer, 3)) : null)

  /** The sky, behind everything there is already. */
  function heaven(k: Kit, set: Programs, begin: (p: Pass) => void, view: View) {
    begin(set.sky)
    if (set.sky.at('clouded_')) k.alp().dress(set.sky)
    if (set.sky.at('wool')) {
      bindTexture(gl, 9, k.wool(), gl.TEXTURE_2D_ARRAY)
      set.sky.int('wool', 9)
    }
    gl.uniformMatrix3fv(set.sky.at('rays'), false, rays(view))
    gl.depthFunc(gl.LEQUAL)
    whole(gl)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.depthFunc(gl.LESS)
  }

  /** The world as the puddles see it (pools.ts): from under the water, plainer and smaller than it is, and with what is only down there. */
  function mirrored(k: Kit, set: Programs, w: World, s: State, view: View, shot: Shot, width: number, height: number, fine: number, samples: number) {
    // Only so much of the picture is wanted as there is water in it.
    const [x0, y0, x1, y1] = k.pools.part, dress = dressed(k)
    // And only so far: what is farther off is a hand's breadth high in there.
    const far = fine ? 125 : 75, { ahead: [ax, ay, az], at } = view, see = new Float64Array([...planes(cropped(view.vp, k.pools.part)), -ax, -ay, -az, dot(view.ahead, at) + far])
    const begin = (p: Pass) => {
      p.use()
      k.cuts.only(p, 0)
      gl.uniformMatrix4fv(p.at('vp'), false, view.vp)
      dress(p)
    }
    k.pools.picture.begin(width, height, samples)
    gl.enable(gl.SCISSOR_TEST)
    gl.scissor(Math.floor((x0 * 0.5 + 0.5) * width), Math.floor((y0 * 0.5 + 0.5) * height), Math.ceil(((x1 - x0) / 2) * width) + 1, Math.ceil(((y1 - y0) / 2) * height) + 1)
    gl.enable(gl.DEPTH_TEST)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT)
    begin(set.live)
    k.pools.more(cost, s, shot, w)
    if (k.live.some()) {
      k.live.seen(see, view.at, TINY.seen / (fine ? 9 : 24), cost)
      k.skin.show(set.skin, begin, false, view, height, cost)
      if (fine) k.troupe.show(set.toy, begin, false, cost, { plain: true })
    }
    was('puddles: what moves')
    standing('puddles', k, set, view.vp, view.at, PLAINER, false, dress, undefined, see)
    heaven(k, set, begin, view)
    if (k.live.he()) he(k, set, begin, s, view, height, 0)
    was('puddles: he')
    gl.disable(gl.SCISSOR_TEST)
    k.pools.picture.settle()
  }

  /** He, in the world like everything else; and with `ghost` what one sees of him through the things that hide him, each point once. */
  function he(k: Kit, set: Programs, begin: (p: Pass) => void, s: State, view: View, height: number, ghost: number) {
    begin(set.him)
    gl.uniformMatrix4fv(set.him.at('held'), false, heldBy(s))
    gl.uniform1f(set.him.at('ghost'), ghost)
    gl.uniform1f(set.him.at('behind'), ghost ? THROUGH : 0)
    if (ghost) {
      gl.stencilFunc(gl.EQUAL, 0, 1 | COVERS)
      gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR)
      gl.depthFunc(gl.GREATER)
      gl.depthMask(false)
      gl.enable(gl.CULL_FACE)
      gl.enable(gl.BLEND)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA)
      gl.colorMask(true, true, true, false)
    }
    k.live.hero(cost)
    k.skin.show(set.skin, begin, true, view, height, cost, ghost, THROUGH)
    const wheel = set.stuck && !ghost && out('dirt') ? k.skin.wheel(view, height) : null
    if (wheel) {
      begin(set.stuck!)
      k.stuck.draw(set.stuck!, wheel.frame, wheel.px, cost)
    }
    if (set.snowed && !ghost && out('dirt')) k.snowed.draw(set.snowed, begin, cost)
    if (out('toys')) k.troupe.show(set.toy, begin, true, cost, { ghost, behind: ghost && THROUGH })
    if (!ghost) return
    gl.colorMask(true, true, true, true)
    gl.disable(gl.CULL_FACE)
    gl.disable(gl.BLEND)
    gl.depthFunc(gl.LESS)
    gl.depthMask(true)
  }

  /** Makes a picture of the light, wherever is being drawn to: its lower left corner lies at (x, y). `film`: all of it, or one of its halves (steady.ts). */
  function finish(k: Kit, set: Programs, view: View, screen: Kit['screen'], { at, has, touches }: Lens, him: readonly [number, number, number], rush: Rush, width: number, height: number, x = 0, y = 0, film: Pass = set.film, tell: () => void = () => {}) {
    gl.viewport(x, y, width, height)
    gl.disable(gl.DEPTH_TEST)
    whole(gl)
    film.use()
    const all = { layer: screen.color, depth: screen.depth, corners: k.lens.corners(), soft: k.lens.soft(), halo: k.lens.halo() }
    for (const [i, [name, tex]] of Object.entries(all).entries()) if (film.at(name)) {
      bindTexture(gl, i + 1, tex)
      film.int(name, i + 1)
    }
    gl.uniform2f(film.at('size'), width, height)
    gl.uniform1f(film.at('near'), NEAR)
    gl.uniform4f(film.at('lens'), ...at)
    // On the alp he stands in the light like everything else, and nobody draws a line round him.
    gl.uniform4f(film.at('has'), ...has, set.skin.at('fewer') ? 1 : EDGE)
    if (film.at('touches')) gl.uniform1f(film.at('touches'), touches ? 1 + +CONTACT.alone : 0)
    gl.uniform3f(film.at('him'), ...him)
    gl.uniform3f(film.at('rush'), ...rush)
    gl.uniformMatrix3fv(film.at('rays'), false, rays(view))
    tell()
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  function* written(k: Kit): Generator<Writing> {
    yield* k.map!.blocks.says()
    yield* k.map!.copies.says()
    yield* k.map!.loose.says(0.9)
    yield* k.map!.crowds.says()
    yield* k.live.says()
  }

  function draw(w: World, s: State, eye: Eye, live: Sink, hero: number, look: Look): Shot | null {
    if (gl.isContextLost() || !canvas.width || !canvas.height) return null
    // From nowhere one sees nothing, and everything is drawn for it: then the picture before this one stays. (Nobody should ever ask for that: ride/level.test.ts.)
    if (![...eye.at, ...eye.aim, eye.wide].every(Number.isFinite)) return null
    const begun = performance.now(), knew = drawnWith(gl)
    const alpish = look.style === 'alp', step = look.fine ? (alpish ? BEST_ALP : BEST) : pace.now(begun, alpish)
    const { samples, mixes = false, fine, much: how } = step, scale = shareOf(step, canvas.width, canvas.height)
    Object.assign(cost, { triangles: told = 0, calls: rung = 0, level: pace.level(), parts: {}, called: {} })
    const k = ready(w)
    if (alpish) k.hidden.arrives()
    const style = look.style ?? 'trash'
    /** How weak the machine is, 1 to 3, where things are made easier for it: on the alp, and where nobody wants the best picture there is. */
    const eased = style === 'alp' && !look.fine ? pace.level() : 0
    // (And what is drawn in parts is not finished for the place one has just left.)
    if (look.cut && (eased || [k.wide, k.cover.map, k.above.map].some((t) => t?.busy))) forgets(k)
    const away = w.blocks.filter((b) => b.there && !b.there(s))
    if (away.length !== gone.length || away.some((b, i) => b !== gone[i])) for (const shade of [k.wide, k.near]) eased ? (shade.old = true) : shade.forget()
    gone = away
    const old = style === '1985'
    k.cuts.set(s, canvas.height * scale)
    // How many pixels of the canvas one of the picture covers.
    const pixel = old ? Math.max(2, Math.round(Math.min(canvas.width, canvas.height) / ROWS)) : 1 / scale
    const width = Math.ceil(canvas.width / pixel), height = Math.ceil(canvas.height / pixel)
    const view = viewOf(eye, width / height)
    if (style === 'alp') view.strips = strips(eye, seenOf(s, live, hero), width / height, w.solid.under(...eye.at)?.y)
    const grain = old ? 0 : (GRAIN * 2 * view.high) / height
    const blurs = (eye.soft ?? 0) > 1 ? BLURS : undefined
    /** Whether the last pictures are mixed into this one (steady.ts); and how many are drawn for it at once. */
    const steadies = mixes && floats(gl) && !!k.style(style).halves
    /** A picture that goes on from the one before, as in a film: that knows most of it already. */
    const goesOn = steadies && !look.waits && k.steady.follows(w, s.tick, view, canvas.width, canvas.height)
    /** So many are drawn for this one: as they pass by, or all of the same. */
    const many = !steadies ? 1 : look.waits ? stills : !look.fine ? 1 : goesOn ? FOUR : SIXTEEN, collects = many > 1 && !goesOn
    /** So many points of the canvas are there for each that is drawn: the paint is as fine as the canvas. */
    const finer = steadies ? canvas.height / height : 1
    k.air.turns(steadies ? k.steady.n + 1 : null, finer)
    const much: Much = { ...how, grain: [0, eased ? Math.min(grain, (GRAIN * 2 * view.high) / ROWS_) * COARSE[eased]! : grain], blurs, leaner: eased, holes: steadies }
    const here = weather(w, eye.at, look, s.night, s), lit = look.fine ? here : falls(w, s, eye.at, style, here)
    // A cloud before the sun of the alp (alp/passes.ts).
    const sky = style === 'alp' && floats(gl) ? cooled(lit, look.hour?.at ?? 0, s.tick / 60, eye.at) : lit
    k.map!.bay.wear(style)
    // Whatever is painted once is painted before a program is put on: painted in between, by a program of its own, the numbers meant for the first one went to that and were remembered as told. Without `warm`, which has done it all
    // before, the wood had done so, and no film had a bell, a wire or a door in it (2027-01-01).
    k.tiles()
    if (style === 'alp') {
      k.alpine()
      k.map!.grove?.ready()
    } else if (k.style(style).sky.at('wool')) k.wool()
    if (out('land')) k.map!.ground.finish()
    k.map!.loose.follow(s, eye.at)
    k.map!.crowds.follow(w, s, look.many)
    k.wind.follow(w, s, eye.at)
    k.tread.follow(w, s)
    if (style === 'alp' && out('land')) k.meadow.follow(w, s)
    k.map!.crown.follow(s)
    k.live.fill(live, hero, steadies)
    k.skin.fill(k.live.skins, k.live.otherSkins(), s.ride.kind === 'wheel' && !s.fall && !s.held ? s.ride.v / s.ride.radius : 0, style === 'alp' ? worn(w, s) : undefined)
    if (style === 'alp' && out('dirt')) {
      k.stuck.follow(s)
      k.snowed.follow(s, k.skin.cheese())
    }
    goes.look(s.tick, shotOf(eye, view, width, height), style === 'alp' ? SOFTLY : undefined)
    const always = '__play' in window
    const pool = old || joined || style === 'grey' || style === 'card' ? null : k.pools.look(w, view)
    // (In a mirror one sees what is beside the picture.)
    const worth = style === 'alp' && !eased && !always && !look.inset ? { sees: [view, ...(pool ? [below(view, pool.at[1])] : [])].map(({ vp }) => planes(vp)), by: mul(sky.sun, -1), low: lowest(w, s.ride.at) } : null
    k.troupe.fill(k.live.ones, k.live.others(), { goes, view, see: planes(view.vp), height, him: s.ride.at, sun: sky.sun, slow: pace.level() >= 2, blurs, waits: look.fine || look.waits, falls: worth }, herdsOf(w, s))
    k.over.fill(look.over, shotOf(eye, view, width, height), view)
    // Only the programs with CUT know glass that stands in the world (isle/finale). The others stay as cheap as they are.
    const cuts = k.cuts.busy(), plain = k.style(style), all = cuts || (s.cast.cursor && s.tick > READY) ? tries(k, style, plain, s, cuts, look.waits || look.fine) : plain
    // The water of the puddles too, before somebody sees one.
    if (s.tick > READY && !joined && w.map.places.some((p) => p.pools)) k.pools.program(style, false)
    const set = k.live.glass() ? { ...all, live: k.style(style, true).live } : all
    // On the alp a weaker machine has some things made easier for it; but not where somebody wants this one picture, whole.
    const easy = always ? 0 : eased, turn: Turn = { who: [k.near, k.cover.map, k.wide, k.above.map].find((t) => t?.busy) ?? null }
    const parts = style !== 'alp' || always || look.fine || look.waits || look.cut ? AT_ONCE : PARTS[easy]!
    const dark = shadows(gl, k, sky, view, s.ride.at, fine, cost, !!look.well, easy, parts, turn, worth)
    if (style === 'alp') lately = { eye, s, look, sky, dark }
    const [x, z] = middle(eye.at, view.ahead)
    const [ax, az] = [eye.at[0] + view.ahead[0] * 22, eye.at[2] + view.ahead[2] * 22]
    // It shows the light: when that has turned or the colour has run on, it looks again.
    if (!out('above')) k.above.lid(ax, s.ride.at[1], az)
    const again = out('above') && k.above.stale(ax, s.ride.at[1], az, [style, ...sky.sun.map((v) => v.toFixed(look.well ? 1 : 2)), (s.night ?? 0).toFixed(1), ...Object.values(look.finish ?? {}).map((v) => v.toFixed(1)), Math.round((look.tide?.r ?? 999) / 40), k.cuts.gone()].join(), always, dark.wider, parts.above, turn)
    // The old games have a writing on everything, and that is their joke: only here it is one at a time.
    const reading = style === 'trash' ? reads(w, s, view, () => written(k)) : undefined
    const seen: Seen = { texels: dark.texels, pixel: (2 * view.high) / height / finer, fine, over: k.above.over, reading }
    k.air.set(w, s, look, sky, eye, dark.sharp, dark.wide, seen)
    const alp = style === 'alp' ? k.alp() : null, hour = look.hour?.at ?? 0
    alp?.back(...k.bounce.much())
    alp?.stands(s)
    const lamps = alp ? lampsOf(w, s) : []
    worms = alp?.worms(w, s, eye.at) ?? []
    alp?.lamps(hour, hazes(lamps, goes), k.live.skins, besideThem(w, s, lamps), alp.shines(worms, s.fall?.him.at ?? s.ride.at))
    alp?.other(hour, s.tick / 60, eye.at)
    // In its shadow a thing is no finer than it is itself.
    dark.draw((what, vp, how, moving, { piece, ...only } = {}) => standing(what, k, dark.flat, vp, eye.at, { ...how, grain: [how.grain?.[0] ?? 0, grain] }, moving, k.wind.calm, piece, undefined, only), was)
    if (set.above) {
      const dress = dressed(k)
      k.above.draw((vp, part) => standing('from above', k, set.above!, vp, eye.at, { ...OVER, leaner: easy }, false, (p) => {
        dress(p)
        k.map!.ground.bind(p, 4)
      }, undefined, undefined, { part }))
    }
    const meadow = !!set.grass && !look.wires && grows(w.land, x, z)
    if (meadow || (style === 'alp' && out('meadow') && grows(w.land, x, z))) {
      k.cover.look(x, s.ride.at[1], z, always, dark.wider || again, parts.cover, turn, (vp, part) => standing('cover of the grass', k, k.cover, vp, eye.at, { ...FAR, leaner: easy }, false, (p) => {
        k.wind.calm(p)
        k.map!.ground.bind(p, 4)
      }, undefined, undefined, { part }))
    }
    if (pool) {
      const down = below(view, pool.at[1]), part = PUDDLE[fine]!
      const [pw, ph] = [Math.ceil(width * part), Math.ceil(height * part)]
      const from: Eye = { ...eye, at: down.at, on: undefined }
      k.air.set(w, s, look, sky, from, dark.sharp, dark.wide, { ...seen, pixel: (2 * view.high) / ph, fine: Math.min(fine, 1) })
      // In as many samples as the picture itself: for another number a card makes every program ready once more, and whoever came to the first puddle stood still for that.
      mirrored(k, set, w, s, down, shotOf(eye, view, width, height), pw, ph, fine, steadies ? 0 : fine > 1 ? 4 : 0)
      k.air.set(w, s, look, sky, eye, dark.sharp, dark.wide, seen)
    } else k.pools.on = null
    if (style === 'alp' && !look.wires && out('meadow')) {
      const dress = dressed(k)
      k.meadow.shade(w, (p, vp) => {
        p.use()
        gl.uniformMatrix4fv(p.at('vp'), false, vp)
        dress(p)
        k.map!.ground.bind(p, 4)
      }, view, sky.sun, pace.level(), k.cover, cost, !!(look.fine || look.waits || look.cut))
      was('shadow of what grows')
    }
    const him = whereIs(add(s.fall?.him.at ?? s.ride.at, [0, 1.7, 0]), view)
    const by = rush(s, view), streaks: Rush = fine && !look.calm ? by : [0, 0, 0]
    /** All that stands between the light and the lens, as this eye sees it. */
    const leaves = style === 'alp' && !old && !look.fine && !look.waits && !collects
    const seenBy = (view: View): Lens => {
      if (out('sky')) alp?.look(view, sky.disc ?? sky.sun, hour, s.tick / 60, width, height, fine, k.screen.depth, !!(look.fine || look.waits || (look.cut && pace.level() < 2)), rimmed)
      if (steadies) [k.screen, k.spare] = [k.spare, k.screen]
      const hides = leaves ? k.hidden.for(view) : null
      scene(k, style, set, s, view, k.screen, width, height, old ? 0 : samples, fine, much, meadow, old,
        look.wires && (() => k.wire.draw(look.wires, view, width, height, 1 / exposure(sky, look), cost)), hides)
      // (Before the water: what lies in a brook is seen through it.)
      if (leaves) k.hidden.looks(k.screen, view)
      // Water that runs downhill lies over all of that, and shows it.
      if (style === 'alp') k.map!.brook?.draw(style, s, view, k.screen, fine, (p) => {
        p.use()
        dressed(k)(p)
      }, cost, hides)
      if (style === 'alp') k.map!.grove?.air(s, view, k.screen, pace.level(), (p) => {
        p.use()
        dressed(k)(p)
      }, cost)
      // What he throws up there is its own (alp/spray.ts).
      if (style === 'alp' && out('dust')) k.spray().draw(k, s, view, k.screen, cost, !entire)
      // Dust, spray, wind, smears: into the light, before the lens looks at it.
      if (!old && out('dust')) k.puffs.draw(k, s, view, k.screen, conesOf(w, s), steadies, style === 'alp')
      if (style === 'alp') rimmed = rims(k, set, view, k.screen, much)
      return k.lens.through(k.screen, k.wide.shown.depth, view, old || style === 'grey' ? 0 : fine, len(sub(eye.on ?? s.ride.at, eye.at)), alp ? (eye.soft ?? alp.opens(Math.abs(s.ride.v), s.tick)) + (eye.softer ?? 0) : eye.soft, !!eye.near && !eye.both, alp && { level: look.fine ? 0 : pace.level(), nearShade: k.sharp.depth, nth: k.steady.n })
    }
    if (steadies) {
      const { lights, prints } = plain.halves!, { steady } = k, [cw, ch] = [canvas.width, canvas.height]
      let through: Lens | null = null, whole_ = k.screen, leans = view, first: Cost | null = null
      for (let i = 0; i < many; i++) {
        leans = aside(view, steady.place(width, height))
        k.air.turns(steady.n, finer)
        through = seenBy(leans)
        // Who moves has done so before the first of them.
        if (!collects) steady.goes(k.goes, k.screen, w, i ? NaN : s.tick, leans, cw, ch, (p, begin) => {
          if (out('moves')) k.live.went(p.live, begin, cost)
          const see = planes(leans.vp), px = height / (2 * view.high)
          k.map!.loose.went(p.copy, begin, see, view.at, px, cost)
          k.map!.crowds.went(p.copy, begin, see, view.at, px, cost)
          k.skin.went(p, begin, leans, height, cost)
          k.snowed.went(begin, cost)
          if (out('toys')) k.troupe.went(p.toy, begin, cost)
          was('how far they have gone')
        })
        const last = k.spare.w === width && k.spare.h === height ? k.spare.depth : null
        if (k.spare.w !== width || k.spare.h !== height) k.spare.begin(width, height)
        steady.opens(k.spare)
        finish(k, set, leans, k.screen, through, him, streaks, width, height, 0, 0, lights, () => steady.told(lights, leans, 6, last, k.goes.color))
        whole_ = steady.mixes(w, s.tick, leans, k.spare, cw, ch, collects ? i : undefined)
        // What it costs is what one of them does.
        first ??= { ...cost, parts: { ...cost.parts }, called: { ...cost.called } }
      }
      Object.assign(cost, first)
      k.lens.glows(whole_, fine, exposure(sky, look), cw / width > 1.25 ? 4 : 2)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      finish(k, set, view, whole_, through!, him, streaks, cw, ch, 0, 0, prints, () => {
        bindTexture(gl, 6, k.spare.color)
        prints.int('marks_', 6)
        gl.uniform3f(prints.at('drawn_'), leans.off![0] / 2, leans.off![1] / 2, collects ? CRISP / 2 : CRISP)
      })
    } else {
      const through = seenBy(view)
      k.lens.glows(k.screen, old || style === 'grey' ? 0 : fine, exposure(sky, look))
      if (set.colours && set.tube) {
        k.done.begin(width, height)
        finish(k, set, view, k.screen, through, him, streaks, width, height)
        k.few.begin(width, height)
        set.colours.use()
        bindTexture(gl, 1, k.done.color)
        set.colours.int('layer', 1)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        gl.viewport(0, 0, canvas.width, canvas.height)
        set.tube.use()
        bindTexture(gl, 1, k.few.color)
        set.tube.int('layer', 1)
        gl.uniform1f(set.tube.at('pixel'), pixel)
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      } else {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        finish(k, set, view, k.screen, through, him, streaks, canvas.width, canvas.height)
      }
    }
    if (alpish) for (const those of [k.skin, k.snowed, k.map!.loose, k.map!.crowds]) those.remembers()
    if (!steadies) k.steady.forget()
    k.over.lay(view, old ? 0 : 1, k.screen.color, canvas.width, canvas.height)
    const css = canvas.clientWidth || canvas.width
    if (drawnWith(gl) > knew) pace.news()
    if (look.inset) mirror(k, set, w, s, look, sky, dark, canvas.width / css)
    if (alp) k.bounce.follow(w, s, look, k.map!.crown.grown)
    cost.ms = performance.now() - begun
    return shotOf(eye, view, css, canvas.clientHeight || canvas.height)
  }

  /** A second, small picture over the first, the wrong way round as mirrors have it. It borrows the shadows. */
  function mirror(k: Kit, set: Programs, w: World, s: State, look: Look, sky: ReturnType<typeof weather>,
    dark: ReturnType<typeof shadows>, dots: number) {
    if (look.style === 'alp') k.alp().other(look.hour?.at ?? 0, s.tick / 60, look.inset!.eye.at)
    const { eye, ...at } = look.inset!
    const [width, height] = [Math.max(8, Math.round(at.w * dots)), Math.max(8, Math.round(at.h * dots))]
    const view = viewOf(eye, width / height)
    for (let i = 0; i < 16; i += 4) view.vp[i]! *= -1
    view.right = mul(view.right, -1)
    k.air.turns(null)
    k.air.set(w, s, look, sky, eye, dark.sharp, dark.wide, { texels: TEXELS, pixel: (2 * view.high) / height, fine: 1, over: k.above.over })
    scene(k, look.style ?? 'trash', set, s, view, k.small, width, height, look.style === 'alp' ? 0 : 4, 1, FAR, false, look.style === '1985')
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    finish(k, set, view, k.small, { at: [9, 0, 0, 0], has: [0, 0, 0] }, [0, 0, 0], [0, 0, 0], width, height, Math.round(at.x * dots), canvas.height - Math.round(at.y * dots) - height)
  }

  /** What a first picture indoors wants before there is a world (`warm`). */
  let begun: Generator<unknown, void> | null = null
  function* readies(): Generator<unknown, void> {
    // All programs are asked for at once, and by the time they are there our own work is done (gpu.ts, `pacing`).
    holds(gl, true)
    const k = (all ??= kit(gl)), mixes = floats(gl) && !!pace.step(true).mixes
    for (const p of k.indoors(k.style('alp'), mixes)) p.ask()
    holds(gl, false)
    if (mixes) k.steady.ready()
    yield* together(gl, k.load(turn, true, true), k.carve(turn), own(k.skin.coats()))
  }

  return {
    cost, firsts: learns(gl).all,
    get share() { return share },
    set share(to) { share = to },
    rests: () => first.rests(share),
    lacks: () => !!all?.troupe.lacks(),
    /** Until its first picture is whole there is none (null), unless somebody asks for this one and no other: a film, a strip of pictures. */
    draw(w, s, eye, live, hero, look) {
      if (gl.isContextLost()) return null
      const asks = look.fine || look.waits
      if (!there.has(ready(w).map!) && (asks || !joined)) makes(w, look.style ?? 'trash')
      // (As long as there is something to come every picture is one of these. Afterwards each is whole, whatever it takes: who changes its quality sees no picture without half of what is in it.)
      if (entire && (fresh || joined || opening) && !asks) {
        const { shot, missed } = first.joins(() => draw(w, s, eye, live, hero, look))
        // What is drawn for some pictures to come (a shadow, the picture from above) may have been drawn without them.
        if (missed && all) forgets(all)
        fresh = missed
        return shot
      }
      if (entire || asks) {
        const shot = draw(w, s, eye, live, hero, look)
        // Whoever has waited for this one goes on from it.
        entire ||= !!shot
        return shot
      }
      if (first.rests(share)) return null
      const shot = first.draw(() => draw(w, s, eye, live, hero, look))
      // What only the second one draws with (steady.ts, how far everybody has gone since the first) comes one at a time too.
      if (shot) entire = fresh = true
      else {
        if (all) forgets(all)
        pace.news()
      }
      return shot
    },
    begins: () => (begun ??= readies()),
    *warm(w, style = w.map.id === 'alp' ? 'alp' : 'trash', indoors = false) {
      if (gl.isContextLost()) return
      const alp = style === 'alp', later = alp && indoors
      if (later) begun ??= readies()
      const k = ready(w)
      k.map!.bay.wear(style)
      if (later) {
        yield* together(gl, begun!, own(k.map!.load(true)))
        begun = null
        joined = new Set()
        opening = rest(k)
        return yield* compiled(gl)
      }
      if (w.map.places.some((p) => p.pools)) k.pools.program(style, false)
      if (alp) {
        k.map!.brook?.wear(style)
        k.meadow.tries()
        k.spray().tries()
        k.steady.ready()
        k.rims.program()
      } else void k.holed
      yield* together(gl, k.load(turn, alp), ...(alp ? [k.alp().load(turn), k.carve(turn), own(k.skin.coats()), own(k.meadow.load(w))] : []), own(k.map!.load()), own(k.pools.load(w)))
      there.add(k.map!)
      // A machine that is known to be a weaker one gets what it will want there now: most of this time it waits for its programs.
      if (alp && pace.level(alp)) for (const part of [k.map!.blocks, k.map!.copies, k.map!.crown]) yield* own(part.leaner())
      yield* compiled(gl)
      if (alp && isFirm(gl)) opening = ahead()
    },
    busy: (ms) => pace.busy(ms),
    opens(until) {
      // Not before the first picture is whole: the card has its hands full with that.
      if (!entire || !opening) return false
      const done = steps(opening, until)
      if (done) opening = null
      // `grow` may have its turn right after this, and nobody writes into what another one has left bound.
      gl.bindVertexArray(null)
      return !done && performance.now() >= until
    },
    get opened() { return !joined && !opening },
    get parts() { return joined ? [...joined] : 'all' },
    tries: (w) => ready(w).tries(),
    signs: (w) => [...written(ready(w))],
    *grow(w) {
      if (gl.isContextLost() || !all?.map || all.map.w.land !== w.land) return
      next = mapped(gl, w, all.map)
      // Whoever came along with it has no net yet, and without one he would not be seen.
      // And what grows there is worked out before anybody asks: with the first tick some rule wants to know all of it at once (alp/flora/grows.ts), and that was nearly half a second.
      for (const work of [next.load(), all.troupe.load(), w.map.flora?.(w) ?? []]) for (const step of work) {
        gl.bindVertexArray(null)
        yield step
      }
      there.add(next)
      // And what only its new places are painted with is made before it is shown.
      if (w.map.id === 'alp') {
        next.brook?.wear('alp')
        next.grove?.tries()
        next.crown.tries()
        yield* compiled(gl)
      }
    },
    dispose() {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', back)
      if (!gl.isContextLost()) {
        next?.dispose(false)
        all?.dispose()
      }
      all = next = null
    },
  }
}

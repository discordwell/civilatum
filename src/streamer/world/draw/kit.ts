// Everything the painter keeps on the graphics card: the programs of a style, what is new in every picture, and the parts
// of one map.
import type { V3 } from '../../deadwatch/ending/mesh'
import type { Style, World } from '../types'
import { above, fromAbove } from './above'
import { FAMILIES, WOODS } from './alp/families'
import { alpine } from './alp'
import { bounced } from './alp/bounce/later'
import { triangles } from './alp/bounce/triangles'
import { crowns } from './alp/crown'
import { ALP_HEAVEN } from './alp/sky'
import { meadow } from './alp/meadow'
import { brooks } from './alp/brook'
import { tiles as carved } from './alp/tiles'
import { COAT_FRAGMENT, COAT_VERTEX } from './alp/he'
import { steady } from './steady'
import { spray } from './alp/spray'
import { snowed, SNOWED_FRAGMENT, SNOWED_VERTEX } from './alp/snowed'
import { stuck, STUCK_FRAGMENT, STUCK_VERTEX } from './alp/stuck'
import { groves } from './alp/grove'
import { clouds } from './clouds'
import { cover } from './cover'
import { crowd } from './crowd'
import { CUT_GROUND, CUT_SHADOW, cutter } from './cuts'
import { FILM } from './film'
import { FULL, pass, piecemeal, readyWhole, target, together, troubles, type GL, type Pass } from './gpu'
import { ground } from './ground'
import { lens } from './lens'
import { hidden } from './hidden'
import { bays } from './bay'
import { AIR, air } from './light'
import { marks } from './marks'
import { MOTE_FRAGMENT, MOTE_VERTEX } from './motes'
import { over } from './over'
import { reliefs } from './relief'
import { FINER } from './paintwork'
import { OLD_COLOURS, OLD_SCREEN } from './old'
import { pools } from './pools'
import { puffs } from './puffs'
import { rims } from './rims'
import { skin } from './skin'
import { TOY_FRAGMENT, TOY_VERTEX } from './toys'
import { troupe } from './troupe'
import { FIT } from './fit'
import { moving, stream } from './moving'
import { FELT } from './felt'
import { SKY, SKY_VERTEX } from './sky'
import { SLOTS } from './slots'
import { LAND_FRAGMENT, LAND_VERTEX } from './soil'
import { keepsRough } from './shapes'
import { blocks, copies, loose } from './still'
import { FRAGMENT, NOTHING, STYLES, styled, VERTEX } from './surface'
import { tread } from './tread'
import { byTurns } from './turns'
import { TUFT_FRAGMENT, TUFT_VERTEX, tufts } from './tufts'
import { wind } from './wind'
import { WATER_FRAGMENT, WATER_VERTEX } from './waves'
import { wire } from './wire'

/** Of what a shadow was drawn: for which sun, round where, with what matrix, and what had been cut out of the world. */
export interface Shaded { sun: V3; middle: V3; vp: Float32Array; gone: string }

/** A hobby room, a plan and a home computer have no grass, and the alp has its own (alp/). */
const BARE: readonly Style[] = ['grey', 'card', '1985', 'alp']

export interface Programs {
  still: Pass; copy: Pass; live: Pass; skin: Pass; toy: Pass; him: Pass; land: Pass; water: Pass; sky: Pass; film: Pass
  /** On the alp: for each family of stuffs its own, and `still` and `copy` are for the rest (alp/families.ts). */
  families: readonly Pass[] | null
  /** That of the wood once more, for what stands before him: the one for the rest does not know how a trunk is painted, and beside the log a blue pane had hung in the picture (three people, 2027-01-01). */
  wooden: Pass | null
  /** The film in two halves, where the last pictures are mixed in between them (steady.ts): on the alp. */
  halves: { lights: Pass; prints: Pass } | null
  /** What sticks to his cheese, on the alp (alp/stuck.ts). */
  stuck: Pass | null
  /** And the snow he has rolled himself into (alp/snowed.ts). */
  snowed: Pass | null
  /** Not in every style, nor on every card. */
  grass: Pass | null; flowers: Pass | null; hem: Pass | null; motes: Pass | null; above: ReturnType<typeof fromAbove>; colours: Pass | null; tube: Pass | null
}
/** All programs of one style; with the `plain` ones those that know what the arrow does to the world (cuts.ts). He, the sky and the dust in the air know nothing of that: theirs are the same, and
 * his are the longest there are. */
function programs(gl: GL, style: Style, plain?: Programs): Programs {
  const s = plain ? [...styled(style), 'CUT'] : styled(style), both = style === 'alp' && !plain ? pass(gl, VERTEX, FRAGMENT, [...s, 'COPY', 'BOTH']) : null
  return {
    still: both ?? pass(gl, VERTEX, FRAGMENT, s),
    copy: both ?? pass(gl, VERTEX, FRAGMENT, [...s, 'COPY']),
    families: both && FAMILIES.map((_, i) => pass(gl, VERTEX, FRAGMENT, [...s, `OF ${i + 1}`, 'COPY', 'BOTH'])),
    wooden: both && pass(gl, VERTEX, FRAGMENT, [...s, `OF ${WOODS + 1}`, 'COPY', 'BOTH', 'WAY']),
    live: pass(gl, VERTEX, FRAGMENT, [...s, 'LIVE']),
    skin: plain?.skin ?? (style === 'alp' ? pass(gl, COAT_VERTEX, COAT_FRAGMENT, s) : pass(gl, FIT, FELT, s)),
    toy: pass(gl, TOY_VERTEX, TOY_FRAGMENT, s),
    stuck: plain ? plain.stuck : style === 'alp' ? pass(gl, STUCK_VERTEX, STUCK_FRAGMENT, s) : null,
    snowed: plain ? plain.snowed : style === 'alp' ? pass(gl, SNOWED_VERTEX, SNOWED_FRAGMENT, s) : null,
    him: plain?.him ?? pass(gl, VERTEX, FRAGMENT, [...s, 'LIVE', 'HERO']),
    land: pass(gl, LAND_VERTEX, LAND_FRAGMENT, s),
    water: pass(gl, WATER_VERTEX, WATER_FRAGMENT, s),
    grass: BARE.includes(style) ? null : pass(gl, TUFT_VERTEX, TUFT_FRAGMENT, s),
    flowers: BARE.includes(style) ? null : pass(gl, TUFT_VERTEX, TUFT_FRAGMENT, [...s, 'FLOWER']),
    hem: BARE.includes(style) ? null : pass(gl, TUFT_VERTEX, TUFT_FRAGMENT, [...s, 'HEM']),
    sky: plain?.sky ?? pass(gl, SKY_VERTEX, style === 'alp' ? ALP_HEAVEN : SKY, s),
    motes: plain ? plain.motes : ['grey', '1985'].includes(style) ? null : pass(gl, MOTE_VERTEX, MOTE_FRAGMENT, s),
    film: pass(gl, FULL, FILM, s),
    halves: plain ? plain.halves : style === 'alp' ? { lights: pass(gl, FULL, FILM, [...s, 'LIGHTS']), prints: pass(gl, FULL, FILM, [...s, 'PRINTS']) } : null,
    above: fromAbove(gl, s, FINER),
    colours: plain ? plain.colours : style === '1985' ? pass(gl, FULL, OLD_COLOURS) : null,
    tube: plain ? plain.tube : style === '1985' ? pass(gl, FULL, OLD_SCREEN) : null,
  }
}

/** The parts that one map needs. `was`: the same island before some of it had come (land/build.ts `grown`). It has the same ground and the same sea, and they are handed on. */
export function mapped(gl: GL, w: World, was?: { ground: ReturnType<typeof ground>; bay: ReturnType<typeof bays>; brook: ReturnType<typeof brooks>; grove: ReturnType<typeof groves> }) {
  // For the light that comes back from them (alp/bounce/).
  keepsRough(w.map.id === 'alp' ? triangles : null)
  const parts = { ground: was?.ground ?? ground(gl, w), blocks: blocks(gl, w.blocks, w.map.id === 'alp'), copies: copies(gl, w.copies, true, w.map.lays, w.map.id === 'alp'), loose: loose(gl, w), bay: was?.bay ?? bays(gl, w), crown: crowns(gl, w) }
  const crowds = crowd(gl, w.map.lays), brook = was?.brook ?? brooks(gl, w), grove = was?.grove ?? groves(gl, w)
  return {
    ...parts, crowds, brook, grove, w,
    /** `indoors`: of the ground there is only its shadow (paint.ts `rest`). Without that the sun had shone into the cellar right through the hill (a stranger, 2027-01-01). */
    *load(indoors = false): Generator<unknown, void, void> {
      // (Side by side: while one waits for the card the others go on.)
      yield* together(gl, ...[...Object.values(parts), ...(brook ? [brook] : []), ...(grove ? [grove] : [])].map((p) => (p === parts.ground ? parts.ground.load(indoors) : p.load())))
      if (was) yield* parts.ground.fills(w.waters)
    },
    dispose(ground = true) {
      for (const p of Object.values(parts)) if (ground || (p !== parts.ground && p !== parts.bay)) p.dispose()
      crowds.dispose()
      if (ground) brook?.dispose()
      if (ground) grove?.dispose()
    },
  }
}

/** So many families of stuffs there are in a cellar (alp/families.ts has them in this order). */
const INDOORS = 3
/** What is not there yet when whoever plays begins indoors, in the order in which it comes: first whatever moves, what the small ones are made of, the dirt on his wheel, and all other stuffs, the longest programs there are, while
 * he sleeps in the dark; then the sky and what is in the air; and what wants the land at last, for that is still being built. */
export type Later = 'moves' | 'toys' | 'dirt' | 'stuffs' | 'sky' | 'dust' | 'land' | 'meadow' | 'above'

export function kit(gl: GL) {
  readyWhole(gl)
  const styles = new Map<string, Programs>()
  const flat = {
    still: pass(gl, VERTEX, NOTHING), copy: pass(gl, VERTEX, NOTHING, ['COPY']), live: pass(gl, VERTEX, NOTHING, ['LIVE', 'DARK', 'SHADOW']),
    land: pass(gl, LAND_VERTEX, NOTHING),
  }
  /** The same of a world out of which something has been cut; asked for with the others (`hole`), so that the first one does not wait for them. In the alp nothing ever is. */
  let holed_: typeof flat | null = null
  const holed = (): typeof flat => holed_ ??= {
    still: pass(gl, VERTEX, AIR + CUT_SHADOW, ['CUT']), copy: pass(gl, VERTEX, AIR + CUT_SHADOW, ['CUT', 'COPY']), live: pass(gl, VERTEX, AIR + CUT_SHADOW, ['CUT', 'LIVE', 'DARK', 'SHADOW']),
    land: pass(gl, LAND_VERTEX, AIR + CUT_GROUND, ['CUT']),
  }
  // The near shadow is read twice over: as an answer, and as metres.
  const plain = gl.createSampler()!
  gl.samplerParameteri(plain, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.samplerParameteri(plain, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.samplerParameteri(plain, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.samplerParameteri(plain, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.bindSampler(SLOTS.metres, plain)
  const drawing = marks(gl), baking = reliefs(gl)
  let spinning: ReturnType<typeof clouds> | null = null
  let wool: WebGLTexture | null = null
  let alp: ReturnType<typeof alpine> | null = null, sprays: ReturnType<typeof spray> | null = null
  let tiles: WebGLTexture | null = null, relief: WebGLTexture | null = null, bare = false
  /** Only where the alp is drawn: nobody else pays for them. */
  let alps: WebGLTexture | null = null, carving: ReturnType<typeof carved> | null = null
  const he = skin(gl)
  const parts = {
    skin: he, stuck: stuck(gl), snowed: snowed(gl), troupe: troupe(gl, he.yarn), air: air(gl), cuts: cutter(gl), live: moving(gl), grass: tufts(gl), meadow: meadow(gl), cover: cover(gl), wind: wind(gl), tread: tread(gl), above: above(gl), bounce: bounced(gl), lens: lens(gl), hidden: hidden(gl), puffs: puffs(gl), wire: wire(gl), over: over(gl), pools: pools(gl, stream(gl), stream(gl)),
    sharp: target(gl, 'shadow'), moving: target(gl, 'shadow'),
    /** Kept for some metres; `near` is what stands still in the sharp one, and only on a weaker machine (shadows.ts). */
    wide: byTurns<Shaded>(() => target(gl, 'shadow')), near: byTurns<Shaded>(() => target(gl, 'shadow')),
    screen: target(gl, 'picture'),
    /** Where the last pictures are mixed in, the two change places in each: its depth is that of the picture before, and its colours take what the first half of the film makes. */
    spare: target(gl, 'picture'), steady: steady(gl), goes: target(gl, 'ways'), rims: rims(gl),
    // The mirror's own, so that nothing is made anew when the size changes twice a picture.
    small: target(gl, 'picture'),
    /** And one as small for whoever has gone somewhere, in a picture for nobody (paint.ts, `peek`). */
    faint: target(gl, 'ways'),
    // For 1985, which makes something of the finished picture.
    done: target(gl, 'colour'), few: target(gl, 'colour'),
  }
  return {
    ...parts, flat,
    get holed() { return holed() },
    /** What a first picture is drawn with in which there is only a cellar, the largest first (of the stuffs those of timber, stone and earth, and the rest: a cheese is in none); `mixes`: the last pictures are mixed into it; and what joins it later, one after the other (paint.ts `opens`), with what each needs. */
    indoors(set: Programs, mixes: boolean): readonly Pass[] {
      const film = mixes && set.halves ? [set.halves.lights, set.halves.prints] : [set.film]
      return [set.copy, ...(set.families?.slice(0, INDOORS) ?? [set.still]), set.him, set.skin, ...film, ...parts.lens.passes(!!set.halves), flat.still, flat.copy, flat.live, flat.land, parts.skin.dark, parts.troupe.dark]
    },
    later(set: Programs): readonly (readonly [part: Later, needs: readonly Pass[]])[] {
      return [['moves', [set.live, parts.rims.program()]], ['toys', [set.toy]], ['dirt', set.stuck && set.snowed ? [set.stuck, set.snowed, parts.snowed.dark, parts.snowed.goes] : []], ['stuffs', [set.copy, ...(set.families?.slice(INDOORS) ?? []), ...(set.wooden ? [set.wooden] : [])]], ['sky', [set.sky]], ['dust', set.motes ? [set.motes] : []], ['land', [set.land, set.water]], ['meadow', [parts.cover.still, parts.cover.copy]], ['above', Object.values(set.above ?? {})]]
    },
    /** The stack of strokes, once it is painted. `share`: whoever has time for it says how much of it the page needs (gpu.ts, `piecemeal`). `alp`: without what only the island has, its cotton wool and the black room under it.
     * `indoors`: without what a first picture of a cellar does not ask for, the small ones and the relief of their stuffs; all of it comes when it is asked for again. */
    *load(share?: () => number, alp = false, indoors = false): Generator<unknown, void, void> {
      if (!alp) {
        parts.puffs.ready()
        parts.wire.ready()
      }
      yield* parts.skin.load()
      if (!indoors) yield* parts.troupe.load()
      while (!tiles) {
        const next = drawing.next()
        if (next.done) tiles = next.value
        else yield
      }
      bare = indoors && !relief
      // Somebody else may have asked for all of it meanwhile, and has it.
      if (!relief && !indoors) {
        const all = yield* piecemeal(gl, baking, share)
        relief ??= all
      }
      if (spinning && !wool) {
        const all = yield* piecemeal(gl, spinning, share)
        wool ??= all
      }
    },
    /** The clouds that stand in the sky of everything but the alp, which has a sea of them. */
    wool(): WebGLTexture {
      spinning ??= clouds(gl)
      if (!wool) for (const _ of this.load(undefined, true));
      return wool!
    },
    /** What only the alp has (draw/alp/), made when somebody first asks for it. */
    alp: () => (alp ??= alpine(gl)),
    spray: () => (sprays ??= spray(gl)),
    relief: () => relief,
    /** What the things of the alp are made of (alp/tiles.ts): asked for the first time it is painted, in slices or at once. */
    *carve(share?: () => number): Generator<unknown, WebGLTexture, void> {
      if (!alps) {
        const all = yield* piecemeal(gl, (carving ??= carved(gl)), share)
        alps ??= all
      }
      return alps
    },
    alpine(): WebGLTexture {
      const all = this.carve()
      let next = all.next()
      while (!next.done) next = all.next()
      return next.value
    },
    /** Who is drawn has been made by then, in pieces (paint.ts, `warm`, `makes`, `grow`): to ask for it here as well was a tenth of a second in one of the first pictures, for somebody who was not to be seen for long. */
    tiles() {
      if (!tiles || (!relief && !bare)) for (const _ of this.load(undefined, true));
      return tiles
    },
    style(id: Style, cut = false): Programs {
      const key = cut ? `${id} cut` : id
      if (!styles.has(key)) styles.set(key, programs(gl, id, cut ? this.style(id) : undefined))
      if (id !== 'alp') spinning ??= clouds(gl)
      return styles.get(key)!
    },
    /** Makes every program there is, also those that one moment of the game needs and no other, and says what the card has against any of them. When the arrow came, the water had two things of
     * the same name in it, and nobody had seen the arrow over the sea (2026-12-30). For scripts/smoke-page.mjs. */
    tries(): string[] {
      for (const style of Object.keys(STYLES) as Style[]) {
        for (const cut of [false, true]) {
          this.style(style, cut)
          parts.pools.program(style, cut)
        }
        this.map?.bay.tries(style)
        if (style === 'alp') this.map?.brook?.wear(style)
        if (style === 'alp') this.map?.grove?.tries()
        if (style === 'alp') this.spray().tries()
      }
      this.map?.crown.tries()
      parts.meadow.tries()
      return troubles(gl)
    },
    map: null as ReturnType<typeof mapped> | null,
    /** The far shadow of what moves: whether there is none, and for how many pictures it will still do. */
    stirred: { empty: true, waits: 0 },
    dispose() {
      this.map?.dispose()
      alp?.dispose()
      sprays?.dispose()
      gl.deleteTexture(tiles)
      gl.deleteTexture(wool)
      gl.deleteTexture(relief)
      gl.deleteTexture(alps)
      gl.deleteSampler(plain)
      for (const p of Object.values(parts)) p.dispose()
      for (const p of [...Object.values(flat), ...Object.values(holed_ ?? {}), ...[...styles.values()].flatMap(({ above: a, families: o, halves: h, ...s }) => [...Object.values(s), ...Object.values(a ?? {}), ...(o ?? []), ...Object.values(h ?? {})])]) p?.dispose()
    },
  }
}
export type Kit = ReturnType<typeof kit>

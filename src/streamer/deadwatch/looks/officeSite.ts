// The citizens' office in Codex's paint: nicotine and gloss paint, tubes that hum, linoleum worn by feet that have stopped.
import { BOARDS, BOARD_W, COUNTER, HEAD, LUNCH, OFFICE, WICKETS, WINDOWS } from '../office'
import { FLAPS, FLIP_SEC } from '../queue'
import type { Frame } from '../look'
import {
  X, Y, alloy, brass, builder, cream, dark, oak, glyph, ink, iron, min, mul, ochre, red, rgb, sat, sides, smooth, tar, v, wood,
  type Builder, type Parts, type RGB, type V,
} from './kit'
import type { Quads } from './gl'
import { printOf, prints } from './officePrints'
import { plant } from './plant'
import type { PrintId } from './officePrints'
import type { Site } from './site'

const { cols: COLS, rows: ROWS, ceiling: CEILING } = OFFICE
const MID = 11.5
const lamps = [
  [5, 3, 0], [MID, 2.2, 0], [18, 3, 0], [5, 7.6, 0], [MID, 8.7, 0], [18, 7.6, 0], [6.4, 15, 1], [16.6, 15, 1],
] as const
const pine = rgb(0xb98650)
const gloss = rgb(0x4c6a56)

/** One bench from x0 to x1, its back to the north. */
function bench({ box, pipe }: Builder, x0: number, x1: number, z: number) {
  const x = (x0 + x1) / 2
  const w = x1 - x0
  for (let i = 0; i < 3; i++) box(x, .435, z + .2 + i * .165, w, .036, .145, i % 2 ? oak : pine, 5)
  for (let i = 0; i < 2; i++) box(x, .66 + i * .17, z + .08 - i * .012, w, .14, .034, i ? pine : oak, 5)
  for (const a of [x0 + .16, x, x1 - .16]) {
    pipe(v(a, 0, z + .54), v(a, .43, z + .54), .045, iron)
    pipe(v(a, 0, z + .06), v(a, .92, z + .055), .045, iron)
    box(a, .41, z + .3, .05, .03, .5, iron)
  }
}

/** A tall window onto the night, on the west or the east wall. */
function night({ panel }: Builder, x: number, z: number, nx: number) {
  const f = panel(x, z, nx, 0)
  f.slab(0, 2.4, .005, 1.5, 2.1, .02, ink, 20)
  for (const s of sides) f.slab(s * .75, 2.4, .02, .09, 2.2, .07, cream, 5)
  for (const y of [1.33, 2.4, 3.47]) f.slab(0, y, .02, 1.6, .08, .08, cream, 5)
  f.slab(0, 2.4, .02, .05, 2.1, .05, cream, 5)
  f.slab(0, 1.27, .09, 1.7, .05, .2, cream, 5)
  // The radiator under it.
  for (let i = -5; i <= 5; i++) f.slab(i * .115, .5, .12, .08, .66, .13, cream, 6)
  f.slab(0, .2, .12, 1.3, .05, .06, iron)
}

type Sign = (f: ReturnType<Builder['panel']>, u: number, y: number, t: number, w: number, id: PrintId) => void

/** What people who sit in one room for forty years put up in it. */
function staffRoom({ box, pipe, panel }: Builder, sign: Sign) {
  const wall = panel(MID, 18, 0, -1)
  // Pigeonholes, and in most of them a paper nobody has asked for.
  const [w, h] = [3.6, 1.5]
  wall.slab(0, 1.75, .1, w + .1, h + .1, .2, dark, 5)
  for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
    const [u, y] = [(i - 4) * w / 9, 1.75 + (j - 2) * h / 5]
    wall.slab(u, y, .19, w / 9 - .04, h / 5 - .04, .05, ink, 5)
    const papers = (i * 7 + j * 5) % 4
    for (let k = 0; k < papers; k++) wall.slab(u, y - h / 10 + .05 + k * .028, .22, w / 9 - .1 - .02 * k, .02, .06, k % 2 ? cream : ochre, 5)
  }
  sign(wall, -3.5, 2.3, .05, 1.5, 'night')
  // The same one, five years running.
  sign(wall, 4.05, 2.78, .05, 2.3, 'year')
  for (let i = 0; i < 4; i++) sign(wall, 3.2 + i * .57, 2.25, .05, .5, 'portrait')
  // Coats that have not been fetched.
  wall.slab(-6.6, 1.86, .05, 1.7, .1, .06, oak, 5)
  ;[gloss, rgb(0x6b3f4f), rgb(0x8a6a3c)].forEach((c, i) => {
    const u = -7.1 + i * .52
    wall.slab(u, 1.83, .12, .03, .03, .12, brass)
    wall.slab(u, 1.34, .14, .36, .9, .13, c, 5)
    wall.slab(u, 1.76, .14, .24, .12, .15, c, 5)
  })
  // Water, a kettle, and the cups the others took to lunch are missing.
  pipe(v(14.6, 0, 17.5), v(14.6, .95, 17.5), .36, cream, 6)
  pipe(v(14.6, .95, 17.5), v(14.6, 1.42, 17.5), .3, rgb(0x6fa8bd), 3)
  box(14.6, .78, 17.3, .1, .06, .06, red)
  for (const x of [4.2, 18.8]) {
    pipe(v(x + .55, .78, 15.4), v(x + .55, 1.12, 15.4), .03, brass)
    pipe(v(x + .55, 1.1, 15.4), v(x + .55, 1.22, 15.4), .26, gloss)
    pipe(v(x + .55, 1.09, 15.4), v(x + .55, 1.1, 15.4), .2, [2.4, 1.5, .7], 4)
  }
  const side = panel(1, 14.5, 1, 0)
  sign(side, 0, 2.35, .05, .95, 'clock')
  sign(panel(22, 15.6, -1, 0), 0, 2.1, .05, 1, 'turn')
  // Beside window 3, for whoever is behind it.
  sign(panel(14.5, 13, 0, 1), 0, 1.75, .02, .55, 'smile')
}

function station(q: Quads) {
  const kit = builder(q, prints)
  const { box, pipe, panel } = kit
  const sign = (f: ReturnType<typeof panel>, u: number, y: number, t: number, w: number, id: PrintId) => {
    const p = prints[printOf(id)]
    f.sign(u, y, t, w, w * p.h / p.w, printOf(id))
  }
  box(COLS / 2, -.05, ROWS / 2, COLS + 6, .1, ROWS + 6, rgb(0x8d9070), 1)
  box(COLS / 2, CEILING + .05, ROWS / 2, COLS, .1, ROWS, rgb(0x8a8468), 0)
  for (const b of LUNCH.solids) if (b.kind === 'wall' || b.kind === 'lintel') q.box(b, rgb(0xb9b48f), 0)
  // The skirting, and the picture rail.
  for (const [x, z, w, d] of [[MID, 1.02, 21, .04], [1.02, 6.5, .04, 11], [21.98, 6.5, .04, 11]])
    for (const [y, h] of [[.08, .16], [3.62, .07]]) box(x, y, z, w, h, d, y < 1 ? dark : oak, 5)

  for (const b of OFFICE.seats.filter((s) => s.id % 5 === 0)) bench(kit, Math.floor(b.x), Math.floor(b.x) + 5, b.z - .36)

  // The way in, and it is shut.
  const door = panel(MID, 1, 0, 1)
  door.slab(0, 1.2, -1, 3, 2.4, .05, ink, 20)
  for (const s of sides) door.slab(s * 1.58, 1.24, .02, .16, 2.5, .1, dark, 5)
  door.slab(0, 2.47, .02, 3.3, .16, .1, dark, 5)
  sign(door, 0, 2.77, .08, .92, 'exit')

  const back = panel(MID, 1, 0, 1)
  sign(back, 6.6, 2.55, .05, 2.6, 'noRunning')
  sign(back, 3.1, 2.55, .05, 1, 'clock')
  sign(back, -3.15, 2.45, .05, 1.05, 'portrait')
  sign(back, -6.4, 2.6, .05, 2.4, 'quiet')
  sign(back, -8.9, 1.95, .04, .95, 'turn')
  // Where one takes a number: the machine, and the last of its roll hanging out.
  back.slab(2.25, 1.32, .16, .46, .58, .3, red, 6)
  back.slab(2.25, .5, .12, .1, 1.05, .1, iron)
  back.slab(2.25, 1.2, .33, .2, .05, .04, tar)
  back.slab(2.25, 1.06, .34, .15, .26, .008, cream)
  sign(back, 2.25, 1.76, .16, 1.05, 'take')

  for (const z of [2.6, 5.6, 8.6]) {
    night(kit, 1, z, 1)
    night(kit, 22, z, -1)
  }

  // Under the tubes: a frame of thin rails, and the panels lie in it.
  for (let x = 1; x < COLS; x += 3.5) box(x, CEILING - .02, 6.5, .06, .05, 11, dark, 5)
  for (let z = 1.4; z < 12; z += 1.8) box(MID, CEILING - .02, z, 21, .05, .06, dark, 5)
  lamps.forEach(([x, z, hue], i) => {
    const y = hue ? 3.56 : 3.98
    for (const s of sides) pipe(v(x + s * .6, y, z), v(x + s * .6, CEILING, z), .025, iron)
    box(x, y, z, 1.72, .07, .34, cream, 6)
    for (const s of sides) {
      const light: RGB = hue ? [3, 1.8, .8] : [2.5, 2.8, 2]
      pipe(v(x - .78, y - .07, z + s * .09), v(x + .78, y - .07, z + s * .09), .075, light, i === FAILS ? 8 : 4)
    }
  })

  // The windows, seen from both sides.
  const names: PrintId[] = ['one', 'two', 'three', 'four', 'five']
  WICKETS.forEach(([x0, x1], i) => {
    const x = (x0 + x1) / 2
    const w = x1 - x0
    box(x, COUNTER / 2, WINDOWS + .72, w, COUNTER, .56, oak, 5)
    for (let k = 0; k < w * 2; k++) box(x0 + .25 + k * .5, .5, WINDOWS + .435, .42, .66, .02, pine, 5)
    box(x, COUNTER + .02, WINDOWS + .68, w + .02, .05, .74, rgb(0xa9713f), 5)
    box(x, COUNTER + .035, WINDOWS + .33, w, .03, .05, brass)
    // Its underside hangs a little below the wall's: at one height the two break up into stripes over his head.
    box(x, HEAD + .02, WINDOWS + .7, w, .16, .74, dark, 5)
    for (const s of sides) box(x + s * (w / 2 - .03), (COUNTER + HEAD) / 2, WINDOWS + .7, .06, HEAD - COUNTER, .74, dark, 5)
    const hall = panel(x, WINDOWS + .4, 0, -1)
    sign(hall, 0, 3.12, .06, .56, names[i])
    const notes: (PrintId | null)[] = ['back5', 'lunch', null, 'see5', 'see4']
    if (notes[i]) sign(hall, .1 * (i % 3 - 1), 1.75, .02, .62, notes[i])
  })
  // The bell nobody rings, the stamps, the pen on its chain.
  const top = COUNTER + .045
  pipe(v(13.35, top, 12.62), v(13.35, top + .02, 12.62), .16, dark)
  pipe(v(13.35, top + .02, 12.62), v(13.35, top + .075, 12.62), .13, brass)
  pipe(v(13.35, top + .07, 12.62), v(13.35, top + .1, 12.62), .025, alloy)
  for (let i = 0; i < 3; i++) {
    box(9.3 + i * .13, top + .03, 12.75, .07, .05, .05, i === 1 ? red : dark, 5)
    pipe(v(9.3 + i * .13, top + .05, 12.75), v(9.3 + i * .13, top + .15, 12.75), .035, wood)
  }
  box(9.95, top + .02, 12.7, .34, .035, .24, tar)
  box(9.95, top + .045, 12.7, .29, .02, .2, cream)

  // The door for staff, open; the pier beside it says so on both sides.
  const doorX = 21.5
  for (const s of sides) box(doorX + s * .47, 1.1, WINDOWS + .5, .07, 2.2, 1.04, dark, 5)
  const pier = panel(doorX, WINDOWS, 0, -1)
  sign(pier, 0, 2.52, .05, .86, 'staff')
  sign(panel(doorX, WINDOWS + 1, 0, 1), 0, 2.52, .05, .86, 'staff')

  // Your side of it.
  for (const b of OFFICE.solids) {
    const [x, z, w, d] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.z1 - b.z0]
    if (b.kind === 'desk') {
      box(x, .74, z, w + .1, .06, d + .06, pine, 5)
      for (const s of sides) box(x + s * (w / 2 - .22), .36, z, .4, .7, d - .1, oak, 5)
      box(x - .3, .84, z, .46, .16, .36, gloss, 6)
      box(x - .3, .95, z - .08, .4, .08, .14, tar)
      box(x + .5, .8, z + .05, .3, .07, .4, cream)
    } else if (b.kind === 'cabinet') {
      for (let i = 0; i < w; i++) {
        box(b.x0 + i + .5, b.y1 / 2, z, .94, b.y1, d - .05, gloss, 6)
        for (let k = 0; k < 4; k++) {
          box(b.x0 + i + .5, .2 + k * .33, b.z0 + .02, .84, .29, .03, rgb(0x5d7d67), 6)
          box(b.x0 + i + .5, .26 + k * .33, b.z0 - .005, .2, .03, .03, brass)
        }
      }
    }
  }
  staffRoom(kit, sign)
  for (const o of OFFICE.openings) if (o.dz < 0) {
    const f = panel(o.x, o.z - .5, 0, -1)
    f.slab(0, 1.2, -.3, 1, 2.4, .06, oak, 5)
    f.slab(0, 1.7, -.26, .4, .4, .02, ochre, 4)
    for (const s of sides) f.slab(s * .55, 1.24, .02, .12, 2.5, .08, dark, 5)
    f.slab(0, 2.46, .02, 1.22, .12, .08, dark, 5)
    sign(f, 0, 2.72, .04, .95, 'canteen')
  }

  // The two boards: a case of black tin, the flaps in it are drawn as they turn.
  for (const [at, w] of [[BOARDS.hall, BOARD_W], [BOARDS.desk, 2.9]] as const) {
    const h = w * .3
    box(at.x, at.y, at.z, w + .14, h + .14, .2, tar, 2)
    for (const s of sides) box(at.x, at.y + s * (h / 2 + .09), at.z, w + .26, .05, .26, iron)
    for (const s of sides) box(at.x + s * (w / 2 + .1), at.y, at.z, .05, h + .2, .26, iron)
    if (at === BOARDS.hall) for (const s of sides) pipe(v(at.x + s * 1.4, at.y + h / 2, at.z), v(at.x + s * 1.4, CEILING, at.z), .05, iron)
  }
}
/** The tube that has had enough. */
const FAILS = 3

/** The flaps: each tile runs through the letters and stops, one after the other. */
function board(b: Parts, f: Frame, at: V, w: number, s: 1 | -1) {
  const { board: say } = f.s.queue!
  const cell = w / FLAPS
  const pad = (t: string) => ' '.repeat(Math.floor((FLAPS - t.length) / 2)) + t
  const [now, was] = [pad(say.text), pad(say.was)]
  const t = f.now - say.at
  for (let i = 0; i < FLAPS; i++) {
    const end = FLIP_SEC * (.35 + .65 * (i + 1) / FLAPS)
    const [to, from] = [now[i] ?? ' ', was[i] ?? ' ']
    const runs = t < end && (to !== from || to !== ' ')
    const ch = runs ? String.fromCharCode(65 + Math.floor(t * 34 + i * 7) % 26) : to
    const x = at.x + s * (i - (FLAPS - 1) / 2) * cell
    const fold = runs ? .5 + .5 * Math.abs(Math.cos(t * 100 + i)) : 1
    b.card.push(mul(X, s * cell * .93), mul(Y, cell * 1.86 * fold), v(0, 0, s), v(x, at.y, at.z + s * .11), tar, glyph(ch))
    // The gap the flap falls through.
    b.box.push(mul(X, cell * .95), mul(Y, .012), v(0, 0, .01), v(x, at.y, at.z + s * .113), ink, 0)
  }
}

/** Seconds a shutter takes, and how long before the first number window 3's goes up. */
const SHUTTER_SEC = .8
const SLAT = .1

/** `up`: 0 down, 1 rolled up. */
function shutter(b: Parts, x0: number, x1: number, up: number) {
  const foot = COUNTER + .05 + (HEAD - COUNTER) * up
  for (let y = HEAD; y > foot; y -= SLAT) {
    const h = min(SLAT, y - foot)
    b.bevel.push(v(x1 - x0 - .1, 0, 0), v(0, h * .92, 0), v(0, 0, .05), v((x0 + x1) / 2, y - h / 2, WINDOWS + .5), alloy, 2)
  }
}

/** The front doors, two leaves with the night behind their panes: they stand open while the next ones come in. */
function doors(b: Parts, since: number) {
  const open = smooth(sat(since / .35)) * (1 - smooth(sat((since - 3.4) / .5)))
  for (const s of sides) {
    const a = open * 1.35
    const along = v(-s * Math.cos(a), 0, -Math.sin(a))
    const n = v(-s * Math.sin(a) * s, 0, Math.cos(a))
    const at = (u: number, y: number, t: number) => v(MID + s * 1.48 + along.x * u + n.x * t, y, .6 + along.z * u + n.z * t)
    const slab = (u: number, y: number, t: number, w: number, h: number, d: number, c: RGB, m: number) => b.box.push(mul(along, w), mul(Y, h), mul(n, d), at(u, y, t), c, m)
    slab(.74, .47, 0, 1.44, .94, .07, oak, 5)
    slab(.74, 2.28, 0, 1.44, .17, .07, oak, 5)
    for (const u of [.11, .74, 1.37]) slab(u, 1.57, 0, u === .74 ? .05 : .22, 1.26, .07, oak, 5)
    slab(1.34, 1.1, .06, .05, .42, .05, brass, 2)
  }
}

function moving(b: Parts, f: Frame) {
  const q = f.s.queue
  if (!q) return
  doors(b, f.now - q.doorAt)
  board(b, f, BOARDS.hall, BOARD_W, 1)
  board(b, f, BOARDS.hall, BOARD_W, -1)
  board(b, f, BOARDS.desk, 2.9, -1)
  const lunch = f.s.ground === 'lunch' ? smooth(sat((f.now - q.lunchAt) / SHUTTER_SEC)) : 0
  WICKETS.forEach(([x0, x1], i) => shutter(b, x0, x1, i === 2 ? smooth(sat((f.now - q.openAt) / SHUTTER_SEC)) : lunch))
}

export const officeSite: Site = {
  ground: OFFICE,
  reads: { at: BOARDS.hall, w: BOARD_W + .3, h: BOARD_W * .3 + .3 },
  lamps,
  lampY: 3.86,
  hues: [[2.5, 2.45, 1.75], [2.6, 1.4, .56]],
  fails: FAILS,
  shade: [.27, .27, .21],
  haze: [.2, .2, .13],
  prints,
  // Gloss paint to the height of a shoulder, a brown line, and over it what was once cream. Forty years of smoke hang under the ceiling.
  wall: `      if(an.y>.5){
        vec2 grid=P.xz/vec2(1.75,.9);
        float seam=joint(grid,fwidth(grid),.008);
        float damp=smoothstep(.6,.8,texture(grain,P.xz*.05).r);
        base*=(.55+.45*seam)*(1.-.4*damp);
      }else{
        float low=1.-step(1.28,P.y);
        vec3 paint=mix(vec3(.86,.75,.5),vec3(.22,.36,.29),low);
        paint=mix(paint,vec3(.3,.17,.1),step(abs(P.y-1.3),.035));
        float patchy=texture(grain,uv*vec2(.31,.17)).r;
        base=paint*(.86+.24*patchy);
        // What has run down it in all that time: broad, pale and soft.
        float runs=smoothstep(.5,.85,texture(grain,uv*vec2(.5,.04)).r);
        base*=1.-.34*smoothstep(3.,4.4,P.y)-.13*runs*smoothstep(1.4,3.2,P.y)*(1.-low);
        // Rubbed by shoulders, kicked by shoes.
        base*=1.+low*(.22*smoothstep(.62,.8,fleck)-.4*(1.-smoothstep(.1,.5,P.y))*(.4+fleck));
        shine=mix(.03,.34,low);
        bounce=.8+.3*an.x;
      }`,
  // Two colours of linoleum, worn pale where everybody has walked, and a line to wait behind.
  floor: `      vec2 grid=uv*1.25;
      vec2 aa=fwidth(grid);
      float seam=joint(grid,aa*.7,.008);
      vec2 tile=floor(grid);
      float blur=smoothstep(.25,.8,max(aa.x,aa.y));
      float odd=mix(mod(tile.x+tile.y,2.),.5,blur);
      base=mix(vec3(.62,.5,.32),vec3(.2,.28,.22),odd)*(.72+.28*seam);
      float worn=1.-smoothstep(.4,1.9,abs(P.x-11.5));
      worn=max(worn,1.-smoothstep(.2,1.2,abs(P.z-10.9)))*step(P.z,12.6);
      base=mix(base,vec3(.56,.48,.34),worn*(.25+.45*grit.r));
      float line=step(abs(P.z-10.3),.05)*step(abs(P.x-11.5),2.6);
      base=mix(base,vec3(.93,.7,.2),line*smoothstep(.2,.45,fleck));
      shine=.3+.25*grit.r;
      r=normalize(r+(grit-.5)*.08);`,
  station,
  air() {},
  moving,
  figure(b, g, f) {
    if (g.plant) plant(b, g, f)
    return !!g.plant
  },
  others: (f) => f.s.queue?.waiting ?? [],
}

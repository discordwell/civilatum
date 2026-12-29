// The baths in Codex's paint: white tiles, green water with lamps in it, and a hall that echoes.
import { BATHS, CHAIR, EDGE, LANES, POOL, RIM, WATER } from '../baths'
import type { Frame } from '../look'
import { DUCK_SEC, duckNow } from '../swim'
import {
  X, Y, Z, alloy, brass, builder, cream, dark, ink, iron, lettered, max, mul, notice, oak, red, rgb, sides, sin, v, type Parts, type RGB,
} from './kit'
import { drowned } from './drowned'
import type { Quads } from './gl'
import type { Site } from './site'

const { cols: COLS, rows: ROWS, ceiling: CEILING, solids } = BATHS
const MID = COLS / 2
const lamps = [
  [4, 3.4, 0], [16, 3.4, 0], [4, 9, 0], [16, 9, 0], [4, 14.6, 0], [16, 14.6, 0], [MID, 1.6, 1], [MID, 15.6, 1],
] as const
const white = rgb(0xe8ece2)
const sea = rgb(0x2f9a98)
const navy = rgb(0x25486b)
const steel = rgb(0xb9c4c4)

const RULES = ['1  NO RUNNING', '2  NO DIVING', '3  CAPS ONLY', '4  SHOWER FIRST', '5  FINISH YOUR LENGTHS']
const prints = [
  notice(RULES, '#f4f1de', '#1f4a66', 470, 330),
  lettered('MEN', '#1f4a66', '#f4f1de', 220, 84),
  lettered('WOMEN', '#1f4a66', '#f4f1de', 220, 84),
  notice(['NO LIFEGUARD', 'ON DUTY'], '#c23220', '#fff4dc', 330, 190),
  ...[1, 2, 3, 4, 5].map((n) => lettered(String(n), '#1f4a66', '#f4f1de', 110, 110, .35)),
  lettered('DEEP', '#f4f1de', '#c23220', 220, 84),
  lettered('ALSO DEEP', '#f4f1de', '#c23220', 330, 84),
  lettered('CLOSED ON SUNDAYS', '#2f9a98', '#f4f1de', 480, 70),
]

function station(q: Quads) {
  const { box, pipe, panel } = builder(q, prints)
  const sign = (f: ReturnType<typeof panel>, u: number, y: number, t: number, w: number, i: number) => f.sign(u, y, t, w, w * prints[i].h / prints[i].w, i)
  box(COLS / 2, -.05, ROWS / 2, COLS + 6, .1, ROWS + 6, white, 1)
  box(COLS / 2, CEILING + .05, ROWS / 2, COLS, .1, ROWS, rgb(0xc4d6cc), 0)
  for (const b of solids) if (b.kind === 'wall' || b.kind === 'lintel') q.box(b, white, 0)
  // The pool: a kerb of tiles all round, and the water in it.
  const [cx, cz, w, d] = [(POOL.x0 + POOL.x1) / 2, (POOL.z0 + POOL.z1) / 2, POOL.x1 - POOL.x0, POOL.z1 - POOL.z0]
  for (const s of sides) {
    box(cx + s * (w / 2 - .16), EDGE / 2, cz, .32, EDGE, d, white, 0)
    box(cx, EDGE / 2, cz + s * (d / 2 - .16), w, EDGE, .32, white, 0)
    box(cx + s * (w / 2 - .16), EDGE + .012, cz, .36, .03, d + .04, sea, 2)
    box(cx, EDGE + .012, cz + s * (d / 2 - .16), w + .04, .03, .36, sea, 2)
  }
  const [x0, x1, z0, z1] = [POOL.x0 + RIM, POOL.x1 - RIM, POOL.z0 + RIM, POOL.z1 - RIM]
  q.quad(v(x0, WATER, z0), v(x1, WATER, z0), v(x1, WATER, z1), v(x0, WATER, z1), Y, sea, 23)
  // Ropes between the lanes, with floats on them.
  for (let i = 1; i < LANES; i++) {
    const x = POOL.x0 + (w / LANES) * i
    for (let k = 0; k < 34; k++) {
      const z = z0 + .1 + k * (z1 - z0 - .2) / 33
      pipe(v(x, WATER + .01, z - .1), v(x, WATER + .01, z + .1), .12, k % 6 < 3 ? red : white)
    }
  }
  // A block to start from at the far end of each lane; its number stands at yours.
  for (let i = 0; i < LANES; i++) {
    const x = POOL.x0 + (w / LANES) * (i + .5)
    box(x, .58, POOL.z0 + .16, .62, .26, .3, white, 0)
    box(x, .73, POOL.z0 + .16, .66, .05, .38, navy, 2)
    sign(panel(x, POOL.z1, 0, 1), 0, .22, .03, .3, 4 + i)
  }
  // Doors one walks through, one for them and one for them.
  BATHS.openings.forEach((o, i) => {
    const f = panel(o.x, o.z + .5, 0, 1)
    f.slab(0, 1.2, -1.1, 3, 2.4, .05, rgb(0x33514f), 0)
    for (const s of sides) f.slab(s * .56, 1.22, .02, .14, 2.46, .1, navy, 6)
    f.slab(0, 2.46, .02, 1.26, .14, .1, navy, 6)
    sign(f, 0, 2.78, .04, .95, 1 + i)
  })
  const back = panel(MID, 1, 0, 1)
  sign(back, 0, 2.55, .05, 2.7, 0)
  sign(back, -6.6, 2.5, .05, 1.2, 9)
  sign(panel(MID, ROWS - 1, 0, -1), 0, 2.6, .05, 3, 11)
  sign(panel(MID, ROWS - 1, 0, -1), 5.4, 2.1, .05, 1.5, 10)
  // High windows, and the night in them.
  for (const s of sides) {
    const f = panel(s < 0 ? 1 : COLS - 1, 9, -s, 0)
    for (let i = -2; i <= 2; i++) {
      f.slab(i * 2.9, 3.6, .005, 2.3, 1.9, .02, ink, 20)
      for (const e of [-1.15, 0, 1.15]) f.slab(i * 2.9 + e, 3.6, .02, .08, 1.96, .07, white, 6)
      for (const y of [2.62, 3.6, 4.56]) f.slab(i * 2.9, y, .02, 2.38, .08, .07, white, 6)
    }
  }
  for (let z = 2; z < ROWS - 1; z += 3) box(MID, CEILING - .16, z, COLS - 2, .32, .22, white, 6)
  lamps.forEach(([x, z, hue]) => {
    pipe(v(x, 4.35, z), v(x, CEILING, z), .04, iron)
    pipe(v(x, 4.2, z), v(x, 4.4, z), .56, steel)
    pipe(v(x, 4.12, z), v(x, 4.2, z), .5, hue ? [3, 2.1, 1.1] : [2.7, 2.9, 2.6], 4)
  })
  // The high chair. It is empty, and a sign says so.
  for (const a of sides) for (const c of sides) pipe(v(CHAIR.x + a * .3, 0, CHAIR.z + c * .32), v(CHAIR.x + a * .2, 1.75, CHAIR.z + c * .26), .06, white)
  box(CHAIR.x, 1.75, CHAIR.z, .56, .06, .62, oak, 5)
  box(CHAIR.x + .26, 2.1, CHAIR.z, .06, .7, .62, oak, 5)
  for (let i = 1; i < 6; i++) box(CHAIR.x - .27, i * .29, CHAIR.z, .05, .04, .56, white, 6)
  sign(panel(CHAIR.x - .34, CHAIR.z, -1, 0), 0, 1.25, .03, .9, 3)
  // The buoy on the wall that has never been thrown.
  const ring = panel(COLS - 1, 12.6, -1, 0)
  ring.disc(0, 1.7, .02, .72, .1, red)
  ring.disc(0, 1.7, .03, .4, .1, white)
  for (const b of solids) if (b.kind === 'bench') {
    const [x, z] = [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]
    box(x, .45, z, b.x1 - b.x0, .06, b.z1 - b.z0, oak, 5)
    for (const s of sides) box(x, .21, z + s * 1.2, .4, .42, .08, dark, 5)
    // Towels, folded, and slippers in pairs: they mean to come back.
    ;[red, sea, cream].forEach((c, i) => {
      box(x, .53, z - .9 + i * .85, .42, .1, .38, c, 5)
      for (const s of sides) box(x + (x < MID ? .52 : -.52), .03, z - .9 + i * .85 + s * .07, .26, .05, .1, c, 5)
    })
  }
  // The shower by the doors: it drips.
  const shower = panel(1, 2.2, 1, 0)
  shower.slab(0, 2.3, .16, .05, .05, .34, alloy)
  shower.disc(0, 2.24, .28, .2, .05, alloy)
  shower.slab(0, 1.5, .03, .04, 1.6, .04, brass)
}

function moving(b: Parts, f: Frame) {
  // Foam where somebody swims, and what he pushes aside.
  for (const g of f.s.ghouls) {
    if (g.act !== 'swim') continue
    const k = .7 + .3 * sin(g.gait * 8)
    const fz = g.swim!.south ? 1 : -1
    b.soft.push(mul(X, 1.1), mul(Z, 1.1), Y, v(g.x, WATER + .015, g.z + fz * .1), foam(k * .3))
    b.soft.push(mul(X, .8), mul(Z, 2.2), Y, v(g.x, WATER + .012, g.z - fz * 1.1), foam(.13))
  }
  // The duck. Shot, it is flat for a moment, and then it goes up, twice round itself.
  const up = Math.min(1, (f.now - (f.s.pool?.duckAt ?? -99)) / DUCK_SEC), hop = up < 1 ? sin(up * Math.PI) : 0, turn = up < 1 ? up * 4 * Math.PI : 0, flat = up < .12 ? .55 : 1 + .25 * hop
  const { x, y, z } = duckNow(f.now), at = v(x, y + 1.1 * hop, z), [sx, cx] = [sin(turn), Math.cos(turn)]
  const U = v(cx, 0, -sx), W = v(sx, 0, cx), ahead = (d: number, h: number) => v(at.x + W.x * d, at.y + h * flat, at.z + W.z * d)
  const yellow = rgb(0xf6c93a)
  b.oval.push(mul(U, .2 * (2 - flat)), mul(Y, .14 * flat), mul(W, .27 * (2 - flat)), at, yellow)
  b.oval.push(mul(U, .13), mul(Y, .13 * flat), mul(W, .13), ahead(.08, .12), yellow)
  b.box.push(mul(U, .07), mul(Y, .025), mul(W, .07), ahead(.17, .11), rgb(0xe8702a))
}
const foam = (k: number): RGB => [.75 * k, .95 * k, .9 * max(0, k)]

export const bathsSite: Site = {
  ground: BATHS,
  lamps,
  lampY: 4.1,
  hues: [[3.3, 3.45, 2.9], [3.6, 2.4, 1.2]],
  fails: 2,
  shade: [.3, .43, .42],
  haze: [.24, .42, .41],
  prints,
  // Small tiles as high as one can reach, a band of green ones, and plaster that peels in the wet.
  wall: `      vec2 tile=uv*5.;
      vec2 aa=fwidth(tile);
      if(an.y>.5){
        base*=.62+.38*texture(grain,P.xz*.07).r;
      }else if(P.y<2.45){
        float seam=joint(tile,aa*.7,.035);
        float band=step(1.0,P.y)*step(P.y,1.4)+step(2.2,P.y);
        float odd=step(.72,texture(grain,floor(tile)*.137).b);
        base=mix(vec3(.86,.89,.82),vec3(.12,.47,.46),min(1.,band));
        base*=(.9+.1*odd)*(.6+.4*seam);
        shine=.5;
        // What the water throws back at the walls.
        float web=1.-smoothstep(0.,.1,abs(texture(grain,uv*.13+vec2(clockTime*.013,clockTime*.017)).r-texture(grain,uv*.17-vec2(clockTime*.019,0.)).r));
        glow+=vec3(.05,.19,.17)*web*web*(1.-smoothstep(.4,2.4,P.y));
      }else{
        float peel=smoothstep(.58,.66,texture(grain,uv*vec2(.6,.45)).g);
        base=mix(vec3(.78,.83,.74),vec3(.6,.66,.6),peel*.7);
        base*=1.-.2*smoothstep(.5,.85,texture(grain,uv*vec2(.7,.05)).r);
      }
      if(an.y<.5) bounce=.9+.3*an.x;`,
  // Wet tiles, and the lamps lie in them.
  floor: `      vec2 tile=uv*3.2;
      vec2 aa=fwidth(tile);
      float seam=joint(tile,aa*.7,.03);
      float puddle=smoothstep(.42,.62,texture(grain,uv*.21).r);
      float blur=smoothstep(.3,.9,max(aa.x,aa.y));
      float odd=mix(step(.5,fract((floor(tile.x)+floor(tile.y))*.5)),.5,blur);
      base=mix(vec3(.66,.74,.68),vec3(.5,.61,.57),odd)*(.7+.3*seam);
      base*=1.-.3*puddle;
      shine=.35+.6*puddle;
      r=normalize(r+(grit-.5)*mix(.09,.02,puddle));`,
  station,
  air() {},
  moving,
  figure: drowned,
}

// The depot in Codex's paint: the last service. Cold glazed brick, red enamel and islands of tungsten in the rain.
import { DEPOT } from '../depot'
import { Quads } from './gl'
import {
  X, Y, Z, PI, abs, add, alloy, brass, builder, cos, green, ink, iron, ivory, lettered, ochre, red, rgb, sides, sin, tar, v, wood,
  type RGB, type V,
} from './kit'
import type { Site } from './site'

const { cols: COLS, rows: ROWS, solids: SOLIDS, openings: OPENINGS, ceiling: CEILING } = DEPOT
const lamps = [
  [8.2, 10.8, 1], [16.7, 6.7, 0], [4, 5.7, 0], [11.8, 3.2, 1],
  [22.6, 6.5, 1], [24, 12, 0], [5.7, 16.6, 1], [17.5, 16.5, 0],
] as const
const prints = ['07  NIGHT LINE', 'DEPOT', 'WORKS  ›', 'NO EXIT', '07', 'MIND THE STEP', 'B', '←  HALL'].map((text, i) =>
  lettered(text, i === 3 ? '#922d19' : '#0a1b20', i ? '#fff1c9' : '#ffc664', 512, 96, i ? .28 : .75))

function station(q: Quads) {
  const { box, pipe, panel } = builder(q, prints)
  // Track bed, double flanged rails and inspection studs.
  box(COLS / 2, -.052, ROWS / 2, COLS + 6, .1, ROWS + 6, rgb(0x53616a), 1)
  box(14, CEILING + .051, 10, 28, .1, 20, rgb(0x404c56), 0)
  for (const s of sides) {
    const z = 7.5 + s * .93
    box(10, .001, z, 18, .006, .205, tar)
    box(10, .006, z, 18, .011, .086, alloy)
    for (let i = 1; i < 19; i++) {
      box(i, .007, z + s * .1, .089, .012, .09, iron)
      box(i, .002, 7.5 + s * 1.91, .32, .005, .058, ochre, 6)
    }
  }
  for (const b of SOLIDS) {
    const w = b.x1 - b.x0
    const d = b.z1 - b.z0
    const x = b.x0 + w / 2
    const z = b.z0 + d / 2
    const h = b.y1
    if (b.kind === 'tram') {
      box(x, .32, z, w - .05, .64, d - .08, ink)
      box(x, .994, z, w, .756, d, red, 6)
      box(x, 2.085, z, w, 1.43, d, ivory, 6)
      box(x, 2.88, z, w - .02, .24, d - .025, green, 6)
      for (const s of sides) {
        for (const end of [false, true]) {
          const width = end ? d : w
          const f = end ? panel(x + s * w / 2, z, s, 0) : panel(x, z + s * d / 2, 0, s)
          const { slab, disc, sign, point } = f
          slab(0, .627, .01, width, .107, .045, iron)
          slab(0, .764, .009, width, .027, .023, ochre)
          slab(0, 1.294, .008, width, .047, .024, ivory, 6)
          slab(0, 1.397, .011, width, .066, .03, red, 6)
          slab(0, 2.744, .018, width, .071, .045, iron)
          const window = (u: number, span: number, y: number, height: number) => {
            slab(u, y, .013, span, height, .033, ink)
            slab(u, y, .031, span - .064, height - .072, .008, green, 3)
            slab(u, y + height * .25, .041, span - .018, .028, .018, iron)
            slab(u, y - height / 2, .034, span + .02, .037, .035, alloy)
          }
          if (end) {
            for (const side of sides) {
              window(.676 * side, 1.274, 1.98, .99)
              disc(side * .99, 1.044, .01, .335, .032, ink)
              disc(side * .99, 1.044, .04, .255, .022, alloy)
              disc(side * .99, 1.044, .06, .2, .008, rgb(0x59584d))
              pipe(point(side * .33, 1.5, .049), point(side * .92, 1.96, .049), .032, ink)
            }
            sign(0, 2.607, .039, 1.42, .209, 0)
            sign(0, 1, .031, .565, .256, 4)
            slab(0, .49, .04, 2.62, .16, .055, iron)
          } else {
            for (let i = -2; i <= 2; i++) window(i * 1.084, .986, 2.02, 1.113)
            sign(0, 2.631, .052, 1.71, .214, 0)
            sign(0, 1.047, .034, .61, .275, 4)
            for (const side of sides) {
              const u = side * 3.531
              slab(u, 1.437, .012, 1.422, 2.377, .037, ink)
              for (const a of sides) {
                const at = u + a * .349
                slab(at, 1.47, .032, .656, 2.24, .021, green, 6)
                slab(at, 2.01, .047, .51, .95, .012, ink)
                slab(at, 2.01, .055, .443, .88, .009, green, 3)
                slab(u + a * .076, 1.15, .058, .025, .37, .038, brass)
                slab(at, .455, .05, .62, .066, .02, ochre, 7)
                const wheel = side * 2.04 + a * .45
                disc(wheel, .317, -.035, .623, .054, tar)
                disc(wheel, .317, .018, .49, .022, iron)
                disc(wheel, .317, .04, .236, .024, ink)
                disc(wheel, .317, .063, .146, .009, brass)
              }
              sign(side * 1.81, 1.02, .035, 1.32, .173, 5)
              for (let k = 0; k < 8; k++) {
                slab(side * (.51 + k * .055), 1.001, .015, .031, .255, .023, ink)
              }
            }
            for (let k = -10; k <= 10; k++) disc(k * .26, .834, .001, .024, .013, brass)
          }
        }
      }
    } else if (b.kind === 'crate') {
      const layers = h > 2 ? 2 : 1
      for (let i = b.x0 + .5; i < b.x1; i++) for (let j = b.z0 + .5; j < b.z1; j++) {
        for (let l = 0; l < layers; l++) {
          const dh = h / layers
          const y = dh * (l + .5)
          box(i, y, j, .955, dh - .035, .955, ink)
          for (let k = -2; k <= 2; k++) {
            box(i, y + k * dh / 5, j, .977, dh / 5 - .014, .977, (k + i + j) % 3 ? wood : rgb(0xb08053), 5)
          }
          for (const a of sides) {
            box(i, y + a * (dh / 2 - .066), j, 1, .126, 1, rgb(0xbc8856), 5)
            for (const s of sides) box(i + .428 * a, y, j + .428 * s, .15, dh - .02, .15, wood, 5)
            box(i + a * .293, y, j, .042, dh, 1.01, iron)
            box(i, y, j + a * .289, 1.01, dh, .042, iron)
          }
        }
      }
    } else if (b.kind === 'bench') {
      box(x, .455, z, w, .91, d, green, 6)
      box(x, .904, z, w + .03, .092, d + .03, wood, 5)
      for (const a of sides) for (let i = b.x0 + .5; i < b.x1; i++) {
        const f = panel(i, z + d * a / 2, 0, a)
        for (let j = 0; j < 3; j++) {
          f.slab(0, .26 + .23 * j, .01, .932, .21, .02, iron)
          f.slab(0, .28 + .23 * j, .029, .3, .038, .025, alloy)
        }
      }
    } else if (b.kind === 'pillar') {
      q.box(b, green, 21)
      for (const y of [.19, 1.07, 3.72]) box(x, y, z, 1.06, .24, 1.06, y === 1.07 ? ochre : iron, y === 1.07 ? 7 : 2)
      for (const s of sides) {
        panel(x, z + s * .5, 0, s).sign(0, 2.22, .03, .77, .62, 6)
        box(x + .48 * s, 2, z, .08, 4, 1.028, iron, 21)
      }
    } else {
      q.box(b, rgb(0x86908b), 0)
      if (!b.y0) box(x, .094, z, w + .032, .188, d + .032, iron, 22)
      if (h === CEILING) box(x, 3.49, z, w + .054, .127, d + .054, iron)
    }
  }
  for (const o of OPENINGS) {
    const f = panel(o.x, o.z, o.dx, o.dz)
    f.slab(0, 1.74, -2.4, 6, 4.8, .05, ink, 20)
    f.slab(0, .794, 0, 1.05, .06, 1.08, alloy)
    f.slab(0, 2.59, .5, 1.23, .15, .07, ochre, 7)
    for (const s of sides) f.slab(.502 * s, 1.66, .494, .047, 1.72, .064, iron)
  }
  panel(9, 14, 0, -1).sign(0, 2.64, .04, 3.7, .68, 1)
  panel(19, 8.94, -1, 0).sign(0, 2.31, .04, 2.56, .53, 2)
  panel(20, 9, 1, 0).sign(0, 2.31, .04, 2.56, .53, 7)
  panel(14, 19, 0, -1).sign(0, 2.02, .04, 1.81, .42, 3)
  panel(10, 1, 0, 1).sign(0, 2.46, .04, 3.8, .71, 1)
  for (let x = 2; x <= 26; x += 3) {
    box(x, 3.937, 10, .147, .129, 18, iron)
    box(x, 3.864, 10, .243, .046, 18, green)
  }
  for (const z of [3.7, 9.7, 13.28, 17.6]) {
    for (let i = 0; i < 3; i++) {
      const at = z + i * .204
      pipe(v(1, 3.743, at), v(27, 3.743, at), i ? .103 : .219, i === 1 ? red : iron)
    }
    for (let x = 2; x < 26; x += 3) {
      box(x, 3.68, z + .177, .082, .074, .649, alloy)
      let prev = v(x, 3.661, z)
      for (let j = 1; j <= 6; j++) {
        const next = v(x + j * .5, 3.661 - sin(j * PI / 6) * (.25 + .11 * cos(x)), z + .09 * sin(j))
        pipe(prev, next, .023, ink)
        prev = next
      }
    }
  }
  lamps.forEach(([x, z, warm], i) => {
    for (const s of sides) pipe(v(x + s * .45, 3.633, z), v(x + s * .45, 4, z), .027, iron)
    box(x, 3.622, z, 1.39, .142, .39, iron)
    box(x, 3.529, z, 1.48, .059, .464, ink)
    for (const s of sides) {
      const light: RGB = warm ? [3, 1.48, .57] : [1.28, 2.43, 3]
      pipe(v(x - .635, 3.474, z + s * .108), v(x + .635, 3.474, z + s * .108), .086, light, i === 1 ? 8 : 4)
    }
  })
}

// One immutable mesh for the dust, leaking pipes and their expanding rings. No per-frame particle list.
function air(q: Quads) {
  function sprite(p: V, phase: number, c: RGB, kind: number) {
    q.quad(v(-1, -1, phase), v(1, -1, phase), v(1, 1, phase), v(-1, 1, phase), p, c, kind)
  }
  lamps.forEach(([x, z, warm], i) => {
    const tint: RGB = warm ? [.61, .4, .18] : [.26, .52, .64]
    for (let j = 0; j < 32; j++) {
      const a = j * 2.4 + i
      const r = .18 + 1.27 * ((j * .73) % 1)
      sprite(v(x + r * cos(a), 3.14 - .08 * j, z + r * sin(a)), a * 4.7, tint, i === 1 ? 1 : 0)
    }
  })
  for (const [x, z, phase] of [[4.68, 3.7, .4], [12.51, 9.7, 2.3], [17.18, 9.7, 5.6],
    [6.24, 13.28, 1.2], [21.86, 13.28, 3.8], [15.61, 17.6, 4.7]]) {
    const source = v(x, 3.625, z)
    sprite(source, phase, [.43, .68, .79], 2)
    sprite(source, phase, [.18, .34, .43], 3)
  }
}


export const depotSite: Site = {
  ground: DEPOT,
  lamps,
  lampY: 3.37,
  hues: [[.49, 1.34, 1.83], [2.45, 1.17, .48]],
  fails: 1,
  shade: [.15, .215, .29],
  haze: [.098, .19, .245],
  prints,
  wall: `      float stripe=step(1.42,P.y)-step(1.53,P.y);
      bool glazed=P.y<1.59 && an.y<.5;
      vec2 tile=uv*(glazed?vec2(2.7,5.):vec2(1.94,4.));
      vec2 aa=fwidth(uv)*vec2(1.6,3.);
      tile.x+=.5*mod(floor(tile.y),2.);
      float seam=joint(tile,aa,glazed?.022:.013);
      if(glazed){
        base=mix(vec3(.14,.33,.35),vec3(.8,.62,.32),stripe);
        shine=.24;
      }
      // Worn glaze on the lips of the bricks, rust washing out under the steel cornice.
      float lip=seam-joint(tile,aa,.049);
      if(an.y<.5) bounce=(.62+.43*an.x+.44*smoothstep(.14,1.8,P.y))*(1.+1.5*lip);
      base*=1.-(glazed?.51:.23)*(1.-seam)+lip*.32*smoothstep(.49,.67,fleck);
      float rust=runnel*smoothstep(2.66,3.47,P.y);
      base*=1.-rust*vec3(.21,.39,.5);
      base*=1.-.42*smoothstep(3.26,4.,P.y)-.36*(1.-smoothstep(.12,.68,P.y))*(.5+fleck);`,
  floor: `      vec2 grid=uv*.64;
      vec2 aa=fwidth(grid)*.6;
      float seam=joint(grid,aa,.006);
      float wet=1.-joint(grid,aa,.08+.077*(grit.r-.5));
      base*=(1.-.12*wet)*(.62+.38*seam);
      float track=abs(P.z-7.5);
      float yellow=step(abs(track-2.05),.046)*step(P.x,19.);
      yellow+=step(abs(P.x-18.38),.046)*step(P.z,14.);
      yellow+=step(abs(P.z-15.53),.045)*step(.35,fract(P.x*.88));
      base=mix(base,vec3(.87,.56,.19),min(yellow,1.)*smoothstep(.22,.5,fleck));
      shine=.22+wet*.6;
      r=normalize(r+(grit-.5)*.095);`,
  station,
  air,
}

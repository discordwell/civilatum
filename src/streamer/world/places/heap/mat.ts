import { add, box, hex, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { write } from '../../signs'
import { STUFF, type Site, type V3 } from '../../types'

const coir = hex(0xb58343), dark = hex(0x7a4f25), ink = hex(0x3a2414)
/** Half as long and as deep as it lies there: across the wide way where the asphalt ends in steps of the land's grid. */
const LONG = 8.6, DEEP = 3, THICK = 0.1

/** A doormat before a mountain of rubbish. */
export function mat(site: Site): void {
  const [x, z] = [12.2, 95.1]
  const y = Math.max(...[-6, 0, 6].flatMap((a) => [-2, 2].map((b) => site.land(x + a, z + b)))) - 0.02
  site.draw((s) => {
    const f = turned([x, y, z], 0.03)
    box(s, f, [LONG, THICK, DEEP], coir, STUFF.cloth)
    for (const side of [-1, 1]) {
      box(s, { ...f, o: add(f.o, f.z, side * (DEEP - 0.42)) }, [LONG - 0.36, THICK + 0.012, 0.13], dark, STUFF.cloth)
      box(s, { ...f, o: add(f.o, f.x, side * (LONG - 0.42)) }, [0.13, THICK + 0.012, DEEP - 0.36], dark, STUFF.cloth)
      // Its bristles stand out at both ends, no two alike.
      for (let i = 0; i < 26; i++) {
        const at: V3 = add(add(f.o, f.x, side * (LONG + 0.1)), f.z, -DEEP + 0.12 + (i / 25) * (DEEP * 2 - 0.24))
        box(s, turned(at, 0.03 + Math.sin(i * 7.3 + side) * 0.3),
          [0.16 + 0.12 * Math.abs(Math.sin(i * 3.1)), 0.03, 0.05], i % 3 ? coir : dark, STUFF.cloth)
      }
    }
    const top: Frame = { o: add(f.o, f.y, THICK + 0.02), x: f.x, y: [-f.z[0], -f.z[1], -f.z[2]], z: f.y }
    write(s, top, 'PLEASE WIPE YOUR CHEESE', { high: 1.75, wide: LONG * 2 - 1.8, tall: DEEP * 2 - 1.5, lines: 2, seed: 4, colour: ink, fat: 0.85 })
  }, { seen: 170 })
}

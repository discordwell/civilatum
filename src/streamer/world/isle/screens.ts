import type { RGB } from '../types'
import { hex } from '../../deadwatch/ending/mesh'

// What is on the machines' screens: each deleted game in 40 by 25 squares, four little scenes that take turns. A scene is
// a function of time that paints a picture; the picture is numbers of colours, row by row.

export const WIDE = 40, HIGH = 25
const PAINTS = [0x120c1e, 0xfff5d7, 0xef273a, 0xffbd17, 0x1dc471, 0x2374de, 0xff6018, 0xff6882, 0x8247b5, 0x7a4a2a, 0xcb824d, 0x6b7390, 0xb9e9ff, 0xf5c257, 0x3a3f5c, 0x0a9b9a].map(hex)
export const paintOf = (i: number): RGB => PAINTS[i]
const [BLACK, WHITE, RED, GOLD, GREEN, BLUE, ORANGE, PINK, VIOLET, BROWN, CARD, GREY, SKY, WHEAT, SLATE, TEAL] = PAINTS.keys()

export class Picture {
  at = new Uint8Array(WIDE * HIGH)
  all(c: number): void { this.at.fill(c) }
  box(x: number, y: number, w: number, h: number, c: number): void {
    for (let j = Math.max(0, Math.round(y)); j < Math.min(HIGH, Math.round(y) + h); j++)
      for (let i = Math.max(0, Math.round(x)); i < Math.min(WIDE, Math.round(x) + w); i++) this.at[j * WIDE + i] = c
  }
  ball(x: number, y: number, r: number, c: number): void {
    for (let j = -Math.ceil(r); j <= r; j++) for (let i = -Math.ceil(r); i <= r; i++) if (i * i + j * j <= r * r + 0.6) this.box(x + i, y + j, 1, 1, c)
  }
  /** Rows of characters: a dot is nothing, anything else a colour of `by`. */
  put(x: number, y: number, rows: readonly string[], by: Record<string, number>): void {
    rows.forEach((row, j) => [...row].forEach((k, i) => { if (k in by) this.box(x + i, y + j, 1, 1, by[k]) }))
  }
}

const CAR = ['..rrrr....', '.rwrwwr...', 'rrrrrrrrrr', 'rrrrrrrrrr', '.oo....oo.']
const WAGON = ['.wwwwwww..', 'wwwwwwwww.', 'wwwwwwwww.', 'bbbbbbbbb.', '.oo...oo..']
const OX = ['.....h.h', 'bbbbbbbb', 'bbbbbbbb', 'b.b..b.b']
const DUCK = ['..yy.', '..yyo', 'yyyy.', '.yyy.']
const CONE = ['..o..', '..o..', '.www.', '.ooo.', 'ooooo']
const BIRD = ['..ppp.', '..pwpo', '..p..o', '..p...', 'pppp..', 'pppp..', '.pp...', '.k.k..', '.k.k..']
const MOUSE = ['.yyy..', 'byyyb.', '.bbbbk', '.bbb..', '.bbb..', '.p.p..']
const by = { r: RED, w: WHITE, o: BLACK, b: BROWN, h: WHITE, y: GOLD }

type Scene = (p: Picture, t: number) => void
const hills = (p: Picture, t: number, c: number, y: number): void => { for (let i = 0; i < WIDE; i++) p.box(i, y + Math.sin((i + t * 4) / 5) * 1.6, 1, HIGH, c) }

const SCENES: Record<string, readonly Scene[]> = {
  trailWest: [
    (p, t) => { p.all(BLUE); p.ball(31, 6, 3, GOLD); hills(p, t, WHEAT, 15); p.put(3, 11 + (Math.floor(t * 4) % 2), WAGON, by); p.put(15, 13, OX, by) },
    (p, t) => { p.all(SKY); p.box(0, 14, 40, 11, BLUE); for (let i = 0; i < 6; i++) p.box((i * 9 + t * 5) % 44 - 3, 16 + (i % 3) * 3, 4, 1, WHITE); p.put(13, 9 + Math.sin(t * 3), WAGON, by) },
    (p, t) => { p.all(BLACK); p.box(3, 4, 22, 1, GREEN); p.box(3, 7, 30, 1, GREEN); p.box(3, 10, 17, 1, GREEN); if (t % 1 < 0.5) p.box(3, 13, 2, 2, GREEN) },
    (p, t) => { p.all(WHEAT); p.box(0, 0, 40, 9, SKY); for (let i = 0; i < 3; i++) p.put(4 + i * 12, 12 + Math.floor((t * 3 + i) % 2), OX, by) },
  ],
  carGame: [
    (p, t) => { p.all(SKY); p.box(0, 18, 40, 7, GREY); const hit = t > 1.1; for (let i = 0; i < 12; i++) p.box(24 + (i % 3) * 5 + (hit ? (t - 1.1) * (4 + (i * 7) % 9) : 0),
      6 + Math.floor(i / 3) * 3 - (hit ? Math.sin((t - 1.1) * 2.4) * (3 + (i * 5) % 7) : 0), 4, 2, CARD); p.put(Math.min(30, 2 + t * 11), 14, CAR.map((r) => r.replace(/r/g, 'c')), { ...by, c: CARD }) },
    (p, t) => { p.all(GREY); p.box(0, 11, 40, 9, BLUE); const x = (t * 8) % 48 - 6; for (let i = 0; i < 5; i++) p.box(x + i, 11 - i, 1, i + 1, CARD); p.put(16, 5, CAR.map((r) => r.replace(/r/g, 'c')), { ...by, c: CARD }) },
    (p, t) => { p.all(SKY); p.box(0, 19, 40, 6, GREY); const k = Math.floor(Math.abs(Math.sin(t * 4)) * 4); p.box(16, 11 - k, 8, 8, GREEN); p.box(16, 11 - k, 8, 1, WHITE) },
    (p, t) => { p.all(GOLD); p.box(14, 4, 3, 17, BLACK); p.box(23, 4, 3, 17, BLACK); if (t % 1 < 0.6) p.box(10, 20, 20, 1, BLACK) },
  ],
  coneRally: [
    (p, t) => { p.all(GREEN); p.box(0, 9, 40, 9, SLATE); for (let i = 0; i < 6; i++) p.box((i * 8 - t * 26) % 48 + 44, 13, 4, 1, WHITE); p.put(13 + Math.sin(t * 2) * 3, 11, CAR, { ...by, r: BLUE }); p.put(29 + Math.sin(t * 1.4) * 4, 8, DUCK, { ...by, o: ORANGE }) },
    (p, t) => { p.all(SKY); p.box(0, 19, 40, 6, GREEN); for (let i = 0; i < 6; i++) p.put(1 + i * 7, 14 - (Math.floor(t * 5 + i) % 2) * 2, CONE, { ...by, o: ORANGE }) },
    (p, t) => { p.all(SLATE); for (let i = 0; i < 40; i++) for (let j = 0; j < 6; j++) if ((Math.floor((i + t * 8) / 3) + Math.floor(j / 3)) % 2) p.box(i, j, 1, 1, WHITE); p.put(18, 12, CONE, { ...by, o: GOLD }) },
    (p, t) => { p.all(SKY); p.box(0, 15, 40, 10, GREEN); for (let i = 0; i < 5; i++) p.put(33 - i * 7 + Math.sin(t * 6 + i) * 0.6, 14, DUCK, { ...by, o: ORANGE }) },
  ],
  flipLot: [
    (p, t) => { p.all(PINK); p.ball(9, 17, 6, GOLD); p.box(0, 19, 40, 6, VIOLET); const a = Math.floor(t * 5) % 4; const y = 14 - Math.sin(Math.min(1, t / 2.4) * Math.PI) * 11; p.put(8 + t * 9, y, a % 2 ? ['orr', 'rrr', 'rwr', 'rrr', 'orr'] : CAR, by) },
    (p, t) => { p.all(VIOLET); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283; p.box(20 + Math.cos(a) * 10, 12 + Math.sin(a) * 10, 2, 2, BLACK) } p.box(19 + Math.cos(t * 4) * 7, 11 + Math.sin(t * 4) * 7, 3, 3, RED) },
    (p, t) => { p.all(ORANGE); for (let i = 0; i < 3; i++) { p.put(4 + i * 12, 14, DUCK, { ...by, o: RED }); const up = t > i * 0.5 + 0.3 ? 6 : 11; p.box(4 + i * 12, up, 7, 6, WHITE); if (i < 2) { p.box(5 + i * 12, up + 1, 1, 4, BLACK); p.box(7 + i * 12, up + 1, 3, 4, BLACK); p.box(8 + i * 12, up + 2, 1, 2, WHITE) } else { p.box(29, up + 1, 3, 4, RED); p.box(30, up + 2, 1, 2, WHITE) } } },
    (p, t) => { p.all(PINK); p.box(0, 20, 40, 5, BLUE); const k = Math.abs(Math.sin(t * 2.6)); p.box(10, 20, 20, 1 + Math.round((1 - k) * 2), ORANGE); p.put(15, 14 - k * 11, CAR, by) },
  ],
  lastExit: [
    (p, t) => { p.all(ORANGE); p.box(0, 0, 40, 5, VIOLET); for (let j = 0; j < 14; j++) p.box(20 - j * 1.2, 11 + j, 1 + j * 2.4, 1, SLATE); for (let j = 0; j < 5; j++) { const y = (j * 3 + t * 9) % 14; p.box(20, 11 + y, 1 + Math.floor(y / 6), 2, GOLD) } p.put(15, 17, CAR, { ...by, r: TEAL }) },
    (p, t) => { p.all(SKY); p.box(0, 19, 40, 6, WHEAT); p.put(15, 15, CAR, { ...by, r: TEAL }); const n = Math.min(5, Math.floor(t * 2)); for (let i = 0; i < n; i++) p.box(17 + (i % 2), 13 - i * 2, 6 - (i % 3), 2, [RED, BLUE, GOLD, VIOLET, GREEN][i]) },
    (p, t) => { p.all(VIOLET); p.box(0, 19, 40, 6, SLATE); for (let i = 0; i < 9; i++) p.ball(2 + (i * 5) % 26, 4 + (i * 3) % 13, 4, i % 2 ? SLATE : GREY); if (t % 1.3 < 0.2) for (let j = 0; j < 9; j++) p.box(24 + (j % 3), 6 + j, 2, 1, GOLD); p.put(29, 15, CAR, { ...by, r: TEAL }) },
    (p, t) => { p.all(WHEAT); p.ball(20, 13, 7, GOLD); p.box(20, 13, 8, 4, WHEAT); p.ball(17, 11, 1, ORANGE); p.ball(22, 9, 1, ORANGE); if (t % 1 < 0.6) p.box(8, 23, 24, 1, BROWN) },
  ],
  flamingo: [
    (p, t) => { p.all(TEAL); p.box(0, 16, 40, 9, WHEAT); for (let i = 0; i < 6; i++) p.put(1 + i * 7, 10 + (Math.floor(t * 3 + i) % 2), BIRD, { ...by, p: PINK, k: BLACK, o: ORANGE }) },
    (p, t) => { p.all(SKY); p.box(0, 18, 40, 7, WHEAT); p.put(17, 7, BIRD, { ...by, p: PINK, k: BLACK, o: ORANGE }); p.ball(19, 19, 4, GOLD); p.box(16 + Math.round(Math.cos(t * 5) * 2), 18 + Math.round(Math.sin(t * 5) * 2), 2, 2, ORANGE) },
    (p, t) => { p.all(TEAL); p.box(0, 15, 40, 10, WHEAT); for (let i = 0; i < 6; i++) p.put(1 + i * 7, 12, MOUSE, { ...by, p: PINK, k: BLACK }); if (t % 1 < 0.5) p.box(18, 3, 4, 4, WHITE) },
  ],
}
/** Seconds each scene stays. */
const STAYS = 3
const picture = new Picture()
export function screenOf(game: string, t: number): Uint8Array {
  const all = SCENES[game] ?? SCENES.carGame
  const n = Math.floor(t / STAYS)
  all[((n % all.length) + all.length) % all.length](picture, t - n * STAYS)
  // Between two of them it flickers once, as an old one does.
  if (t - n * STAYS < 0.07) picture.all(SLATE)
  return picture.at
}

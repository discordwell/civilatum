import { MARKS, taken } from './glyphs'

// The letters of 1985: seven dots wide and nine high, with feet, each row two digits. The seven of TRAIL WEST are the title's own
// (builds/titles/TrailWest.tsx). A U with feet above is an O from where he stands.
export const BITS: Record<string, string> = {
  A: '1c363663637f636363', B: '7e3333333e3333337e', C: '3e636060606060633e', D: '7c363333333333367c', E: '7f6360607c6060637f', F: '7f6360607c60606070',
  G: '3e6360606f6363633e', H: '776363637f63636377', I: '3e1c1c1c1c1c1c1c3e', J: '1f060606060666663c', K: '73666c7870786c6673', L: '78606060606060637f',
  M: '63777f7f6b63636363', N: '6373737b7b6f676763', O: '3e636363636363633e', P: '7e3333333e30303078', Q: '3e63636363636f663f', R: '7e3333333e36363373',
  S: '3f6360703e0703637e', T: '7f7f5d1c1c1c1c1c3e', U: '63636363636363633e', V: '6363636336361c1c08', W: '636363636b6b7f7736', X: '6363361c1c1c366363',
  Y: '776336361c1c1c1c3e', Z: '7f63060c183060637f', 0: '3e6367676b7373633e', 1: '18387818181818187e', 2: '3e6303060c1830637f',
  3: '3e6303031e0303633e', 4: '0e1e3666667f06060f', 5: '7f60607e030303633e', 6: '1e3060607e6363633e', 7: '7f630306060c0c1818', 8: '3e6363633e6363633e', 9: '3e6363633f0303063c',
  '(': '0c183030303030180c', ')': '180c06060606060c18', '!': '1c1c1c1c1c08001c1c', '?': '3e6303060c0c000c0c', '.': '000000000000001818', ':': '000018180000181800', '-': '000000003e3e000000',
  "'": '0c0c18000000000000', ',': '000000000000181830',
  '%': '6163060c1830604303', '&': '386c6c383d6f666f3b', '/': '030306060c18183030', '"': '363636000000000000', ';': '000c0c00000c0c1800', '=': '00003e3e003e3e0000', '+': '000c0c3f3f0c0c0000',
  '*': '00361c7f1c36000000', '#': '36367f3636367f3636', $: '083e6b683e0b6b3e08', '€': '1e33307c307c30331e', '_': '000000000000007f7f', '@': '3e636f6b6b6f60633e',
}
/** What stands over a letter: one row of dots. */
const OVER: Record<string, number> = { dots: 0x36, acute: 0x0c, grave: 0x18, roof: 0x1c, caron: 0x36, wave: 0x3b, ring: 0x1c }
/** A letter with a mark goes without two of its own rows for it. */
function marked(c: string): string | undefined {
  const t = taken(c), base = t && BITS[t.base]?.match(/../g)
  const over = t && OVER[MARKS[t.mark][0]]
  return base ? (over ? [over.toString(16).padStart(2, '0'), '00', ...base.filter((_, i) => i !== 2 && i !== 6)].join('') : base.join('')) : undefined
}
/** Its dots, row by row from above. */
export const dots = (c: string): boolean[][] =>
  (BITS[c.toUpperCase()] ?? marked(c.toUpperCase()) ?? BITS['?']).match(/../g)!.map((r) => [...parseInt(r, 16).toString(2).padStart(7, '0')].map((b) => b === '1'))

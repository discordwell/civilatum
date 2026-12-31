// The nine letters of the logo, as they are cut (Logo.tsx).

// 600 wide. Rounded, irregular punches cut into the same soft shapes as the wheel.
const B = `M7 9Q77 -12 94 12C110 34 94 55 82 61C120 74 113 138 43 133L10 131Q4 131 4 120L-1 21Q-2 11 7 9Z
  M42 33L43 52Q63 54 62 40Q61 29 42 33Z M45 80L46 102Q70 108 69 90Q68 77 45 80Z`
const I = `M120 5L158 1Q166 0 165 10L161 117Q161 130 150 130L125 130Q117 130 117 122L112 15Q111 6 120 5Z`
const G = `M286 26L269 44Q266 48 258 42C233 25 215 45 216 69Q217 100 245 96L246 81L237 81Q231 81 231 75
  L231 61Q231 55 237 55L279 52Q289 51 288 61L286 113C268 143 173 150 173 69C173 -8 250 -14 284 15Q290 20 286 26Z`
export const big = B + I + G

const e = `M7 2L77 -1Q85 -1 85 6L83 29Q83 35 75 35H40L41 47L68 46Q77 46 76 55L75 72Q75 79 66 79H40V94
  L77 92Q84 92 84 99L84 123Q84 131 76 130L10 128Q4 128 4 121L-1 10Q-1 3 7 2Z`
export const cheese = [
  'M98 18L84 43Q81 49 74 44C35 21 31 106 73 87Q81 81 85 89L99 110C96 137 0 159 0 67C0 -16 93 -9 98 18Z',
  'M5 4L32 2Q41 1 41 10V46L60 45L61 8Q61 1 68 1H94Q101 1 101 10L99 123Q99 131 91 131H67Q59 131 59 123'
    + 'L60 82L41 84V125Q41 131 35 131L12 132Q3 133 3 126L-2 12Q-2 4 5 4Z',
  e, e,
  'M95 20L80 43Q76 49 71 44C52 28 27 37 60 49C123 70 88 161 6 122Q-1 118 2 110L12 89Q15 84 22 88'
    + 'C50 104 73 96 38 83C-29 60 6 -26 90 10Q99 14 95 20Z',
  e,
]
/** One by one, for a word on the picture (roll/letters.tsx): how wide each is, and where it starts in its own drawing. */
export const LETTERS = {
  B: { w: 106, d: B, from: 0 }, I: { w: 54, d: I, from: 112 }, G: { w: 116, d: G, from: 173 },
  C: { w: 98, d: cheese[0], from: 0 }, H: { w: 101, d: cheese[1], from: 0 }, E: { w: 85, d: e, from: 0 }, S: { w: 98, d: cheese[4], from: 0 },
}

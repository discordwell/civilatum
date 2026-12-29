// The logo's letters, for a word on the picture: soft slabs of cheese with a dark crust and a milk edge, none quite
// straight. B, I, G, C, H, E and S are the logo's own (builds/titles/Logo.tsx); the others are cut to match them. All
// stand 131 high. In the open world they stand about as tall as houses (world/signs/outline.ts reads them here).
import { memo, useId } from 'react'
import { LETTERS as LOGO } from '../builds/titles/Logo'
import { Wash } from '../builds/titles/frame'

/** A shape through these corners, each taken off round. */
function cut(corners: string, r = 9) {
  const ps = corners.split(' ').map((p) => p.split(',').map(Number) as [number, number])
  const n = ps.length
  const toward = ([x, y]: [number, number], [u, v]: [number, number]) => {
    const d = Math.hypot(u - x, v - y)
    const k = Math.min(0.5, r / d)
    return `${(x + (u - x) * k).toFixed(1)} ${(y + (v - y) * k).toFixed(1)}`
  }
  return (
    ps
      .map((p, i) => `${i ? 'L' : 'M'}${toward(p, ps[(i + n - 1) % n])}Q${p[0]} ${p[1]} ${toward(p, ps[(i + 1) % n])}`)
      .join('') + 'Z'
  )
}
interface Letter {
  w: number
  d: string
  from: number
}
const solid = (w: number, ...shapes: string[]): Letter => ({ w, d: shapes.map((s) => cut(s)).join(''), from: 0 })

/** Capitals, digits, and what a title needs besides. */
export const LETTERS: Record<string, Letter> = {
  ...LOGO,
  A: solid(112, '36,1 78,-1 113,130 71,132 66,109 45,108 39,131 -2,129', '49,77 62,78 56,46'),
  K: solid(108, '2,2 40,0 41,44 64,1 106,4 77,62 109,129 66,132 42,86 41,131 2,130'),
  L: solid(84, '3,2 41,0 42,95 85,92 83,132 3,131'),
  M: solid(118, '2,2 36,0 59,46 84,1 116,3 118,130 81,132 80,74 59,108 37,72 37,132 1,130'),
  N: solid(102, '2,1 37,0 66,60 64,3 101,1 102,130 69,132 38,72 40,131 3,129'),
  O: solid(
    110,
    '30,0 78,-2 106,24 111,66 104,110 76,133 32,133 6,108 0,66 5,22',
    '44,37 38,66 45,94 65,94 72,66 65,37',
  ),
  P: solid(102, '3,4 62,-1 94,14 103,46 90,78 62,91 42,90 42,131 3,130', '42,32 60,31 66,46 58,61 42,61'),
  R: solid(
    106,
    '3,4 60,-1 92,14 100,42 90,68 78,77 107,128 64,132 46,90 42,89 42,131 3,130',
    '42,31 57,30 63,43 56,57 42,58',
  ),
  T: solid(98, '1,3 98,-1 97,36 68,37 66,131 29,129 31,38 1,40'),
  U: solid(102, '2,2 40,0 41,82 47,95 58,95 64,82 62,1 102,3 100,90 88,121 54,134 15,121 1,90'),
  0: solid(98, '26,0 70,-2 94,24 99,66 92,110 68,133 28,133 5,108 0,66 5,22', '42,37 37,66 43,94 56,94 61,66 56,37'),
  1: solid(62, '24,2 60,-1 61,131 20,130 21,46 3,52 -1,18'),
  2: solid(94, '2,30 18,6 48,-2 82,9 93,40 80,68 58,92 94,91 93,131 3,132 1,98 50,56 53,42 46,35 38,46 6,46'),
  3: solid(92, '6,2 88,1 88,32 66,50 86,64 93,92 78,122 42,134 2,122 10,87 36,97 52,90 49,79 24,76 23,46 40,37 5,38'),
  4: solid(98, '46,0 84,1 82,71 99,71 98,104 82,104 83,131 46,130 46,105 0,104 0,70', '47,72 47,42 30,72'),
  5: solid(92, '8,1 88,2 86,37 43,36 42,46 64,45 87,60 93,90 78,122 42,134 2,122 10,87 36,97 53,88 49,77 36,76 7,82'),
  6: solid(
    94,
    '52,-1 84,3 78,33 54,34 44,49 66,46 88,60 95,92 80,122 48,134 16,122 0,88 8,42 26,12',
    '40,90 49,79 59,90 49,102',
  ),
  7: solid(92, '3,2 90,0 92,34 54,131 10,130 46,39 2,40'),
  8: solid(
    94,
    '46,-2 80,8 88,36 77,60 95,92 80,122 47,134 14,122 0,92 17,60 7,36 15,8',
    '47,28 38,38 47,48 56,38',
    '47,78 36,91 47,103 58,91',
  ),
  9: solid(
    94,
    '42,133 10,129 16,99 40,98 50,83 28,86 6,72 -1,40 14,10 46,-2 78,10 94,44 86,90 68,120',
    '54,42 45,53 35,42 45,30',
  ),
  '−': solid(66, '1,48 65,46 66,85 0,86'),
  D: solid(108, '3,3 60,-1 92,16 107,50 105,86 88,117 56,132 3,130', '42,34 58,34 68,52 68,80 56,96 42,97'),
  F: solid(84, '3,3 84,-1 83,34 41,36 42,52 76,50 75,84 42,84 41,131 1,131'),
  J: solid(80, '36,1 78,-1 79,88 66,120 38,134 11,125 -1,101 22,80 33,95 38,88'),
  Q: solid(116, '30,0 78,-2 106,24 111,66 105,96 119,120 94,141 78,130 32,133 6,108 0,66 5,22', '44,37 38,66 45,94 65,94 72,66 65,37'),
  V: solid(108, '-2,2 38,-1 54,78 70,0 110,2 76,131 32,132'),
  W: solid(142, '-2,2 36,0 44,68 58,20 84,20 98,68 106,0 144,2 124,131 86,132 71,84 56,132 18,131'),
  X: solid(108, '0,2 42,-1 54,34 68,0 108,3 78,64 110,130 68,132 54,98 40,132 -2,129 30,66'),
  Y: solid(104, '-2,2 38,-1 52,42 66,0 106,3 72,78 71,131 32,132 33,80'),
  Z: solid(96, '4,3 94,-1 95,32 52,94 95,92 94,131 1,132 0,98 44,37 4,38'),
  '(': solid(54, '24,-10 53,-4 40,30 37,66 41,102 55,136 26,143 5,108 0,66 5,24'),
  ')': solid(54, '30,-10 1,-4 14,30 17,66 13,102 -1,136 28,143 49,108 54,66 49,24'),
  '!': solid(40, '3,0 39,-2 35,84 8,85', '5,98 35,97 36,131 4,132'),
  '?': solid(90, '2,34 16,8 46,-3 78,8 89,38 78,62 60,76 59,88 24,88 25,66 46,48 50,38 44,32 36,40 34,50 2,48', '24,99 58,98 58,131 24,132'),
  '.': solid(38, '3,96 37,95 38,131 2,132'),
  ':': solid(38, '3,34 36,33 37,67 2,68', '3,96 37,95 38,131 2,132'),
  ',': solid(38, '4,94 38,94 36,130 14,152 0,144 8,128'),
  '-': solid(60, '1,48 59,46 60,82 0,83'),
  "'": solid(34, '3,-2 34,-2 28,44 8,44'),
  '+': solid(86, '28,30 58,30 58,52 84,51 84,82 58,82 58,108 27,108 27,83 2,83 2,53 28,52'),
  '=': solid(80, '2,32 78,29 79,58 1,60', '2,76 78,74 79,103 1,105'),
  '/': solid(80, '50,0 82,2 30,132 -2,130'),
  '"': solid(68, '2,-1 31,-2 27,44 7,45', '38,-2 67,-1 62,45 42,44'),
  ';': solid(38, '3,34 36,33 37,67 2,68', '4,94 38,94 36,130 14,152 0,144 8,128'),
  '*': solid(86, '43,0 54,24 82,20 65,42 83,64 54,61 43,85 32,61 3,65 21,42 4,20 32,24'),
  '#': solid(116, '28,2 54,0 53,28 68,28 69,1 95,2 92,28 114,28 113,54 90,54 89,77 114,76 113,102 87,102 85,130 59,131 62,102 47,102 45,131 19,130 22,102 0,103 1,77 24,77 26,54 1,54 2,28 27,28',
    '51,53 49,78 64,78 66,53'),
  '%': solid(130, '26,-2 46,6 54,30 46,54 26,62 8,54 0,30 8,6', '27,20 20,30 27,41 34,30', '97,0 127,2 34,132 4,130', '104,68 122,76 130,100 122,124 104,133 86,124 78,100 86,76', '104,89 97,100 104,111 111,100'),
  '&': solid(116, '46,-2 76,6 86,30 75,52 64,61 80,82 87,66 113,74 101,102 118,130 78,132 70,123 46,133 14,124 0,98 9,73 27,59 17,33 25,8', '50,25 42,34 50,45 58,35', '43,82 35,94 46,105 58,98'),
  $: solid(98, '38,-6 58,-7 59,8 90,18 82,46 50,36 42,44 58,52 88,64 97,90 86,116 59,125 58,139 38,138 38,125 2,114 10,84 40,96 54,92 48,82 18,74 4,46 14,18 38,8'),
  '€': solid(108, '66,-1 104,12 94,46 74,36 60,46 84,46 81,64 53,64 53,72 80,72 77,90 58,90 72,98 96,88 106,122 72,134 38,126 18,90 0,90 3,72 13,72 13,64 0,64 3,46 17,46 34,12'),
}

/** Nobody set them straight: degrees, and how far off the line. */
const CROOKED = [
  [-4, 0],
  [3, -5],
  [-2, 3],
  [4, -3],
  [-3, 2],
  [2, -4],
] as const
const GAP = 7
const AIR = 30
/** The deep side under each letter, as in the logo. */
const DROP = 'translate(-3 15)'

const INKS = {
  /** What happened. */
  cheese: ['#fff672', '#ffd529', '#ffb313', '#ff8a14'],
  /** What it cost. */
  milk: ['#ffffff', '#fffdee', '#ffe5ab'],
}

/** How wide a word stands beside its height of 1. */
export const spread = (text: string) =>
  ([...text].reduce((w, c) => w + (LETTERS[c]?.w ?? 50) + GAP, -GAP) + 2 * AIR) / 131
/** All of its box, edge and deep side with it, in heights of a letter. */
export const TALL = (131 + 2 * AIR + 12) / 131

/** A word, filling its box: spread(text) by TALL. */
export const Word = memo(function Word({ text, ink = 'cheese' }: { text: string; ink?: keyof typeof INKS }) {
  const id = useId()
  let x = 0
  const letters = [...text].map((c, i) => {
    const l = LETTERS[c]
    if (!l) return null
    const at = x
    const [turn, y] = CROOKED[(i + text.length) % CROOKED.length]
    x += l.w + GAP
    return <path key={i} d={l.d} transform={`translate(${at - l.from} ${y}) rotate(${turn} ${l.from + l.w / 2} 66)`} />
  })
  const all = `#${id}all`
  return (
    <svg
      viewBox={`${-AIR} ${-AIR} ${x - GAP + 2 * AIR} ${131 + 2 * AIR + 12}`}
      width="100%"
      height="100%"
      overflow="visible"
      strokeLinejoin="round"
      fillRule="evenodd"
      aria-hidden
    >
      <defs>
        <Wash id={id + 'wash'} colors={INKS[ink]} />
        <g id={id + 'all'}>{letters}</g>
      </defs>
      <use href={all} stroke="#fffbe3" strokeWidth="44" transform={DROP} />
      <use href={all} stroke="#fffbe3" strokeWidth="44" />
      <use href={all} stroke="#50182a" strokeWidth="28" transform={DROP} />
      <use href={all} stroke="#e0431a" strokeWidth="13" transform={DROP} />
      <use href={all} stroke="#50182a" strokeWidth="24" />
      <use href={all} fill={`url(#${id}wash)`} />
    </svg>
  )
})

// The logo's letters, for a word on the picture: soft slabs of cheese with a dark crust and a milk edge, none quite
// straight. B, I, G, C, H, E and S are the logo's own (builds/titles/Logo.tsx); the others are cut to match them. All
// stand 131 high.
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

const LETTERS: Record<string, Letter> = {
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

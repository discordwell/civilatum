// Draws what moves on Big Cheese's page until its first picture is there, from the game's own title card (builds/titles/Rider.tsx), into cheese.html between
// its two marks. Three pictures of their own, so that the browser can move each without the page's help: that is busy building an island. Again after he has
// changed there:
//
//   node node_modules/tsx/dist/cli.mjs scripts/boot-cheese.tsx
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { renderToStaticMarkup } from 'react-dom/server'
import { Mouse, Paint } from '../src/streamer/builds/titles/Rider'

const INK = '#411e2d', IVORY = '#fffadf'
const HOLES = [[-62, -52, 27], [-6, -88, 15], [58, -62, 22], [-88, 14, 12], [-34, 0, 11], [22, -30, 10], [-46, 58, 24], [6, 92, 13], [12, 40, 8], [-74, 52, 7], [90, -20, 9]] as const

/** The wheel from its side, whole turns of it, and what turns with it: a wedge is missing at the right. */
const wheel = <svg className="wheel" viewBox="-150 -150 300 300" xmlns="http://www.w3.org/2000/svg">
  <g strokeLinejoin="round">
    <path d="M134 -26A137 137 0 1 0 84 108L0 0Z" fill={IVORY} stroke={IVORY} strokeWidth="20" />
    <path d="M134 -26A137 137 0 1 0 84 108L0 0Z" fill="#ff2436" stroke={INK} strokeWidth="7" />
    <path d="M118 -23A120 120 0 1 0 74 95L0 0Z" fill="#ffb92a" stroke="#eb5513" strokeWidth="4" />
    {HOLES.map(([x, y, r]) => <g key={`${x} ${y}`}><circle cx={x} cy={y} r={r + 3} fill="#ffe25c" /><circle cx={x} cy={y} r={r} fill="#d8640f" /></g>)}
  </g>
</svg>

const mouse = <svg className="mouse" viewBox="-215 -300 390 330" xmlns="http://www.w3.org/2000/svg">
  <Paint id="he" />
  <Mouse id="he" at={2.4} run />
</svg>

const file = fileURLToPath(new URL('../cheese.html', import.meta.url))
const [from, till] = ['<!-- scripts/boot-cheese.tsx draws him -->', '<!-- him -->']
const page = readFileSync(file, 'utf8')
if (!page.includes(from) || !page.includes(till)) throw new Error(`cheese.html has lost ${from} or ${till}`)
const short = (s: string): string => s.replace(/\s*\n\s*/g, ' ')
writeFileSync(file, page.slice(0, page.indexOf(from) + from.length) + short(renderToStaticMarkup(<>{wheel}{mouse}</>)) + page.slice(page.indexOf(till)))

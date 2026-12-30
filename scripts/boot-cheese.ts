// Draws what moves on Big Cheese's page until its first picture is there, into cheese.html between its two marks: him as he is in the game, felt and glossy eyes, on his cheese, and
// behind him the light of that first picture, so that it comes alive and does not change. The browser moves all of it by itself: the page is busy building an island. Again after he or
// the first picture has changed:
//
//   node node_modules/tsx/dist/cli.mjs scripts/boot-cheese.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

type Stop = readonly [at: number, colour: string]
const stops = (list: readonly Stop[]): string => list.map(([at, c]) => `<stop offset="${at}" stop-color="${c}"/>`).join('')
/** Light from the upper right. */
const round = (id: string, x: number, y: number, r: number, ...list: Stop[]): string => `<radialGradient id="${id}" cx="${x}" cy="${y}" r="${r}">${stops(list)}</radialGradient>`
const down = (id: string, ...list: Stop[]): string => `<linearGradient id="${id}" x2="0" y2="1">${stops(list)}</linearGradient>`
const oval = (x: number, y: number, a: number, b: number, fill: string, more = ''): string => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}"${more && ' ' + more}/>`
const line = (d: string, stroke: string, wide: number, more = ''): string => `<path d="${d}" stroke="${stroke}" stroke-width="${wide}"${more && ' ' + more}/>`
const turned = (by: number, x: number, y: number): string => `transform="rotate(${by} ${x} ${y})"`

// ---- the cheese: slices of it one behind the other, each a whole wheel that turns, so that the browser turns a thick thing with a wedge missing

const C = 'M98-19A100 100 0 1 0 61 79L0 0Z'
const HOLES = [[-52, -42, 17], [-6, -70, 11], [44, -52, 15], [-72, 12, 10], [-26, 2, 9], [20, -26, 9], [-36, 46, 16], [6, 72, 12], [10, 30, 7], [-60, 46, 6], [-28, -78, 6]] as const
const slice = (id: string, fill: string, more = ''): string => `<symbol id="${id}" viewBox="-100 -100 200 200"><path d="${C}" fill="${fill}"/>${more}</symbol>`
const spot = (x: number, y: number, r: number): string => oval(x, y, r, r, '#9c6a06')
const slices = [
  slice('front', '#df1a12', `<path d="M86-17A88 88 0 1 0 54 69L0 0Z" fill="url(#cheese)"/>${HOLES.map(([x, y, r]) => oval(x, y, r, r, '#ffe05a') + oval(x - 1.5, y - 1.5, r - 1.5, r - 1.5, '#a87208') + oval(x + 1, y + 1.5, r - 4, r - 4, '#c98d10')).join('')}`),
  slice('rind', '#c8120c'), slice('crumb', '#e9b407'), slice('back', '#a60d09'),
  // A hole in the rolling side goes through some of them, and is widest in the middle.
  ...[0.6, 0.9, 1].map((k, i) => slice(`hole${i}`, '#e9b407', spot(-93, 34, 13 * k) + spot(28, -96, 11 * k) + spot(-62, -78, 9 * k))),
]
/** From the one at the back to the one in front, as far as it is thick. */
const THICK = ['back', 'back', 'back', ...Array.from({ length: 15 }, (_, i) => (i > 4 && i < 10 ? `hole${2 - Math.abs(i - 7)}` : 'crumb')), 'rind', 'rind', 'rind', 'front']
const wheel = `<div class="wheel">${THICK.map((id, i) => `<b style="--i:${i - THICK.length + 1}"><svg><use href="#${id}"/></svg></b>`).join('')}</div>`

// ---- he

const FUR = 'url(#fur)', PINK = 'url(#pink)', CREAM = 'url(#cream)'
const paw = (x: number, y: number, r: number, by: number): string => `<g ${turned(by, x, y)}>${oval(x, y, r, r * 0.86, PINK)}${[-0.62, 0, 0.62].map((a) => oval(x + r * Math.cos(a) * 0.95, y + r * Math.sin(a) * 1.05, r * 0.42, r * 0.36, PINK)).join('')}</g>`
const foot = (x: number, y: number, by: number): string => `<g ${turned(by, x, y)}>${oval(x, y, 27, 14, PINK)}${[-7, 1, 9].map((d) => oval(x + 23, y + d - 2, 10, 6.5, PINK)).join('')}</g>`
const ear = (x: number, y: number, a: number, b: number, by: number): string => `<g ${turned(by, x, y)}>${oval(x, y, a, b, FUR)}${oval(x, y, a - 8, b - 8, 'url(#ear)')}${oval(x, y, a - 6, b - 6, 'none', 'stroke="#f0cda0" stroke-width="7" stroke-dasharray="1.8 9"')}</g>`
const eye = (x: number, y: number, a: number, b: number): string => oval(x, y, a + 2.5, b + 2.5, '#4a2412') + oval(x, y, a, b, 'url(#eye)') + oval(x - a * 0.3, y - b * 0.42, a * 0.27, b * 0.25, '#fff')
const TAIL = 'M-44-34C-88-8-134-22-152-58S-168-122-140-140'
const mouse = `<svg class="mouse" viewBox="-190 -335 360 355"><defs>
${round('fur', 0.62, 0.3, 0.8, [0, '#c58a55'], [0.45, '#9c5f34'], [1, '#4d2713'])}
${round('cream', 0.6, 0.3, 0.8, [0, '#fbeed6'], [0.6, '#dcc7a6'], [1, '#a9845f'])}
${round('pink', 0.6, 0.25, 0.85, [0, '#f7a79c'], [0.55, '#dd756c'], [1, '#9c3d3f'])}
${round('ear', 0.55, 0.55, 0.6, [0, '#a93c46'], [0.55, '#cf5a5c'], [1, '#e2857c'])}
${round('hat', 0.36, 0.22, 0.95, [0, '#fffbd0'], [0.12, '#ffe93c'], [0.5, '#f5c80c'], [1, '#9a6c00'])}
${round('eye', 0.5, 0.85, 0.75, [0, '#56657a'], [0.4, '#161a26'], [1, '#040409'])}
<filter id="felt" x="-.1" y="-.1" width="1.2" height="1.2"><feTurbulence type="fractalNoise" baseFrequency=".32" numOctaves="2"/><feDisplacementMap in="SourceGraphic" scale="6"/></filter></defs>
<g fill="none" stroke-linecap="round">${line(TAIL, '#a34547', 15)}${line(TAIL, '#dc7a72', 11)}${line(TAIL, '#f3aca0', 11, 'stroke-dasharray="3 9" stroke-linecap="butt"')}</g>
${foot(-54, -24, 40)}
<g filter="url(#felt)">${ear(100, -222, 37, 50, 26)}
<path d="M34-88Q70-84 92-66" stroke="#8d532c" stroke-width="24" stroke-linecap="round" fill="none"/>
<path d="M-50-56C-52-112 46-116 48-60S26-6-4-6-49-18-50-56Z" fill="${FUR}"/>${oval(16, -48, 28, 38, CREAM)}
${ear(-84, -230, 60, 62, -12)}
<path d="M-80-168C-84-256 114-260 114-170 114-112 70-88 18-88S-78-108-80-168Z" fill="${FUR}"/>
<path d="M0-116C0-156 26-170 44-170S96-156 96-122 70-88 44-88 0-92 0-116Z" fill="${CREAM}"/></g>
<path d="M-38-84Q-68-78-86-50" stroke="#7d4623" stroke-width="24" stroke-linecap="round" fill="none" filter="url(#felt)"/>
${paw(102, -58, 15, 30)}${paw(-92, -40, 16, 118)}${foot(14, -8, 0)}
${oval(-46, -132, 18, 10, '#d9705f', 'opacity=".45"')}
${eye(-10, -168, 27, 30)}${eye(74, -168, 20, 27)}
<path d="M-30-212Q-12-224 6-215M60-216Q76-223 90-213" stroke="#2b140a" stroke-width="8" stroke-linecap="round" fill="none"/>
<path d="M16-122Q34-105 48-118 63-105 77-121" stroke="#22100c" stroke-width="4" stroke-linecap="round" fill="none"/>
<rect x="41" y="-115" width="14" height="17" rx="5" fill="#fffaf0"/>
${oval(48, -142, 19, 14, '#0b0a12')}${oval(42, -147, 7, 3.4, '#c9d3e2')}
<path d="M-4-128L-74-142M-2-120L-80-118M0-112L-72-94M92-128L146-142M94-120L152-118M92-112L142-96" stroke="#1d0f0a" stroke-width="1.8" stroke-linecap="round"/>
<g transform="translate(-2 -22) rotate(-3 14 -200)"><path d="M-72-196C-74-318 98-326 108-206 60-190-24-184-72-196Z" fill="url(#hat)"/>
<path d="M-80-196C-88-208-72-210-62-205-20-192 58-196 100-213 112-218 120-206 112-199 72-176-40-174-80-196Z" fill="#e0ae05"/><path d="M-74-201Q14-182 108-208" stroke="#ffee7a" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M-44-250Q-31-274-8-283" stroke="#fffde2" stroke-width="9" stroke-linecap="round" fill="none" opacity=".8"/>
<g transform="translate(42 -248) rotate(8) scale(.92 1)"><circle r="25" fill="#e32015" stroke="#fff6e4" stroke-width="3.500"/><path d="M4-17L-11 3H-2L-6 17 11-4H2L9-17Z" fill="#fffaf0"/></g></g></svg>`

// ---- where: what lies behind him in the first picture, as far out of focus as it is there. 1920 by 1080, and of an upright one the middle

const tree = (x: number, y: number, r: number, gold = false): string => oval(x, y + r * 0.55, r * 1.05, r * 0.75, '#4c8a26') + oval(x + r * 0.1, y - r * 0.15, r * 0.95, r * 0.85, gold ? '#dcae2a' : '#93b531')
const place = `<svg class="place" viewBox="0 0 1920 1080" preserveAspectRatio="xMidYMax slice"><defs>
${down('sky', [0, '#3b86c4'], [0.5, '#8dc0e4'], [0.78, '#dbe6dd'], [1, '#e9e3b8'])}
${down('road', [0, '#6c6873'], [0.35, '#474659'], [1, '#2a2b42'])}${down('bank', [0, '#b9cf45'], [0.4, '#74a02a'], [1, '#33570f'])}
<filter id="far" x="-.2" y="-.2" width="1.4" height="1.4"><feGaussianBlur stdDeviation="16"/></filter><filter id="near" x="-.1" y="-.1" width="1.2" height="1.2"><feGaussianBlur stdDeviation="5"/></filter></defs>
<path d="M0 0H1920V760H0Z" fill="url(#sky)"/>
<g filter="url(#far)"><g fill="#eef0ee" opacity=".9">${oval(120, 190, 260, 150, '#dfe4ea')}${oval(330, 320, 170, 90, '#dfe4ea')}${oval(900, 470, 230, 130, '#f1efe9')}${oval(740, 560, 200, 90, '#e6e8ea')}${oval(1090, 580, 160, 70, '#f1efe9')}${oval(1450, 130, 420, 40, '#a9cde8')}</g>
<path d="M0 690Q500 660 960 700T1920 640V800H0Z" fill="#b9bd46"/>${tree(420, 520, 190, true)}${tree(610, 640, 80)}${tree(1290, 640, 80, true)}${tree(1480, 590, 110, true)}${tree(1740, 520, 150)}${tree(1890, 610, 90, true)}</g>
<path d="M0 730Q420 716 800 738L1090 736 1500 1080H0Z" fill="url(#road)"/>
<g filter="url(#near)"><path d="M-20 716Q300 704 700 738 420 770 180 830T-20 890Z" fill="url(#bank)"/><path d="M1084 736Q1400 690 1940 600V1100H1500Q1330 960 1160 850 1090 800 1084 736Z" fill="url(#bank)"/></g></svg>`

const file = fileURLToPath(new URL('../cheese.html', import.meta.url))
const page = readFileSync(file, 'utf8')
const put = (page: string, name: string, what: string): string => {
  const [from, till] = [`<!-- ${name}: scripts/boot-cheese.ts -->`, `<!-- /${name} -->`]
  if (!page.includes(from) || !page.includes(till)) throw new Error(`cheese.html has lost ${from} or ${till}`)
  return page.slice(0, page.indexOf(from) + from.length) + what.replace(/\n/g, '').replace(/\.500"/g, '.5"') + page.slice(page.indexOf(till))
}
writeFileSync(file, put(put(page, 'where', place), 'he', `<svg width="0" height="0">${round('cheese', 0.6, 0.3, 0.9, [0, '#ffd92e'], [0.6, '#f3c00a'], [1, '#c48c00'])}${slices.join('')}</svg>${wheel}${mouse}`))

// Every word the game-inside-the-game says. All invented; nothing here names a real game, studio or person.

export interface EmpireDef {
  name: string
  color: string // borders, tokens
  ink: string // text and outlines on top of `color`
  cities: string[] // capital first, in founding order
  lines: string[] // diplomacy pings, shortest that still lands
}

/** Index 0 is the player. */
export const EMPIRES: EmpireDef[] = [
  {
    name: 'Civilatum',
    color: '#e0592a',
    ink: '#fff6d8',
    cities: ['Novum Ledgerium', 'Port Prompt', 'Hotfix Harbor', 'Lower Refactoria', 'Fort Rollback', 'Yamlford'],
    lines: [],
  },
  {
    name: 'Reply-All Republic',
    color: '#3a8fd6',
    ink: '#eef7ff',
    cities: ['Commitopolis', 'Per My Last', 'Cc-on-Sea'],
    lines: [
      'Reply-All Republic has CC’d you on a war.',
      'Reply-All: per our last treaty, see below.',
      'Reply-All proposes a meeting about meetings.',
      'Reply-All wants your river. Thoughts? Thx.',
    ],
  },
  {
    name: 'Beige Directorate',
    color: '#e4ddcc',
    ink: '#1b2f55',
    cities: ['Form 27-B', 'Memo Falls', 'Upper Compliance'],
    lines: [
      'Beige Directorate requests Form 27-B for that hill.',
      'Directorate: your borders are not in the approved font.',
      'Beige Directorate denounces your vibes.',
      'Directorate offers 2 Gold for one (1) forest.',
    ],
  },
]

/** Tier 4 asks a placeholder name of the newest city before the agent remembers names exist. */
export const PLACEHOLDER_CITY = (n: number): string => (n === 1 ? 'city_1' : `New City (${n})`)

export const TECHS: Record<number, string[]> = {
  4: ['Agile Pottery', 'Bronze Standups', 'Monorepo Masonry', 'Feudalism as a Service'],
  5: ['Steam-Powered Linting', 'Railroad-Driven Dev', 'The Spreadsheet Engine'],
  6: ['Future Tech'],
}

/** Tier 0: the dev server's error overlay, one error per third of the tier. */
export interface DevError {
  count: string
  title: string
  file: string
  frame: { n: number | null; text: string }[]
  stack: string[]
}
export const DEV_ERRORS: DevError[] = [
  {
    count: '3 errors',
    title: 'Failed to resolve import "./world" from "src/main.ts". Does the file exist?',
    file: 'src/main.ts:3:24',
    frame: [
      { n: 1, text: "import { createGame } from './game'" },
      { n: 2, text: '// TODO: the whole game' },
      { n: 3, text: "import { World } from './world'" },
      { n: null, text: '                       ^' },
      { n: 4, text: 'createGame(new World()).start()' },
    ],
    stack: ['at resolveImport (hmr/resolve.js:88:11)', 'at transform (hmr/transform.js:41:7)'],
  },
  {
    count: '2 errors',
    title: "TypeError: Cannot read properties of undefined (reading 'hexes')",
    file: 'src/world.ts:12:28',
    frame: [
      { n: 10, text: 'export class World {' },
      { n: 11, text: '  draw() {' },
      { n: 12, text: '    for (const h of this.map.hexes) {' },
      { n: null, text: '                             ^' },
      { n: 13, text: '      drawHex(h) // this should work now' },
    ],
    stack: ['at World.draw (src/world.ts:12:28)', 'at Game.start (src/game.ts:9:16)', 'at src/main.ts:4:25'],
  },
  {
    count: '1 error',
    title: 'RangeError: Maximum call stack size exceeded',
    file: 'src/hex.ts:4:10',
    frame: [
      { n: 3, text: 'export function drawHex(h: Hex) {' },
      { n: 4, text: '  return drawHex(h) // draws the hex' },
      { n: null, text: '         ^' },
      { n: 5, text: '}' },
    ],
    stack: ['at drawHex (src/hex.ts:4:10)', 'at drawHex (src/hex.ts:4:10)', 'at drawHex (src/hex.ts:4:10)', '... 9,998 more drawHex'],
  },
]
export const DEV_ERROR_FOOTER = 'Fix the code to dismiss this overlay. Claude says it is fixed.'

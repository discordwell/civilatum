import { atIn, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { at, block, line, puff } from '../../../roll/props/kit'
import { bunting, paddle } from '../../../roll/props'
import { lathe, piece, stroke } from '../../cast/paint'
import { find } from '../../isle/finds'
import { machine } from '../../isle/machine'
import { sign, write } from '../../signs'
import { hopping } from '../../signs/hop'
import { boards } from '../../draw/kept'
import { STUFF, type Actor, type Prop, type Site, type State } from '../../types'
import { GATES } from '../ring/gates'
import { battered } from './letters'
import { BOARD, CANVAS, F, LETTERS, LOOP, MACHINE, PIPE, PIPE_HIGH, PIPE_LIP, UP } from './plan'
import { beatOf, hopAt } from './quake'
import { C, lattice, slab, strut } from './shapes'
import { AERIAL } from './sky-car'

// What is written here, what hangs here, and what came to lie here.

const flags: Prop = { id: 'flips.bunting', draw: (s) => bunting(s), seen: 160 }

export function setScenery(site: Site): void {
  // From the gate to the deck.
  for (let i = 0; i < 4; i++) site.put(flags, UP.x1 + 0.3, UP.z0 - 3.4 - i * 6, { abs: true, y: F + 2.4 + i * 1.83, yaw: Math.PI / 2, tilt: [0, 0.3] })
  site.draw((s) => {
    const [px, pz] = [UP.x1 + 0.3, UP.z0 - 0.35]
    strut(s, [px, F - 0.4, pz], [px, F + 3.95, pz], 0.09, C.white)
    puff(s, turned([px, F + 4.02, pz], 0), [0.17, 0.17, 0.17], C.orange, 9, STUFF.gloss)
  }, { seen: 160 })
  sign(site, 'KEEP GOING', 'yellow', LOOP.x - 12, LOOP.z0 - 5.4, { yaw: Math.PI, seed: 4 })
  site.draw((s) => {
    // On top of the pipe's two outer walls, for whoever comes along the lane and for whoever comes along the rim: on the wall itself NOT A RAMP stood before it and cut it in two.
    for (const k of [-1, 1]) {
      const f = at(turned([PIPE.x0 + 13, F + PIPE_HIGH + 2.7, PIPE.z + k * (PIPE_LIP + PIPE.deck + 0.42)], k > 0 ? 0 : Math.PI), [0, 0, 0])
      block(s, f, [6.4, 1.25, 0.1], C.white, 0.05)
      for (const x of [-4.6, 0, 4.6]) block(s, at(f, [x, -1.9, -0.18]), [0.11, 1.7, 0.09], C.blue, 0.03)
      write(s, at(f, [0, 0, 0.12]), 'PIPE (half)', { high: 1.6, wide: 11.6, middle: true })
    }
    // At the foot of its slope: at its upper edge it had been inside of that, and nobody had ever read it.
    const f = turned([CANVAS.x + 9.2, F + 0.52, CANVAS.z + CANVAS.half[1] + CANVAS.edge + 0.16], 0, -0.12)
    block(s, f, [3.1, 0.5, 0.05], C.white, 0.03)
    write(s, at(f, [0, 0, 0.07]), 'MAX 1 CAR', { high: 0.62, wide: 5.6, middle: true })
  }, { seen: 260 })
  frame(site)
}

/** The board on the rim behind the pins: its posts and its edge. What it says is the board's own actor's. */
function frame(site: Site): void {
  const { x, z, wide, high, foot } = BOARD
  site.draw((s) => {
    for (const k of [-1, 1]) slab(s, x + 0.2, x + 0.9, F - 4, F + foot + high, z + k * (wide / 2 - 1.2) - 0.35, z + k * (wide / 2 - 1.2) + 0.35, C.blue)
    lattice(s, [x + 0.55, z - wide / 2 + 1.2], [x + 0.55, z + wide / 2 - 1.2], F, F + foot, 3, 1)
    slab(s, x - 0.2, x + 0.2, F + foot, F + foot + high, z - wide / 2, z + wide / 2, C.ink)
  }, { solid: true, floor: 'metal', seen: 500 })
}

/** BEST JUMP: its name and its points. A game writes them; on the island three games later they still stand there. */
export interface BoardState {
  name: string
  points: number
  lit: number
  /** How far its blind is down, 0 to 1: while a game writes over it. By games/flipLot. */
  shut?: number
}
export const bestBoard: Actor<BoardState> = {
  id: 'flips.board', at: [BOARD.x, F + BOARD.foot, BOARD.z], wakes: 400, seen: 330,
  begin: () => ({ name: 'DOUBLE FRONTFLIP, BOING BOING, BUCKET', points: 12480, lit: -999 }),
  step() {},
  draw(me, s, state) {
    const f = turned([BOARD.x - 0.24, F + BOARD.foot + BOARD.high / 2, BOARD.z], -Math.PI / 2)
    const [w, h] = [BOARD.wide / 2, BOARD.high / 2]
    const flash = state.tick - me.lit < 120 && Math.floor((state.tick - me.lit) / 8) % 2
    boards(s, () => panel(s, f, w - 0.35, h - 0.35, flash ? C.yellow : C.white))
    // Written once, until somebody jumps better.
    const text = `${me.name} ${me.points}`
    if (written.text !== text) written = { text, draw: piece((sink, g) => {
      write(sink, at(g, [0, h - 1.35, 0.05]), 'BEST JUMP', { high: 1.5, wide: 13.5, middle: true, seed: 2 })
      line(sink, g, [-w + 1, h - 2.55, 0.05], [w - 1, h - 2.45, 0.05], 0.06, C.ink, 4)
      write(sink, at(g, [0, -0.35, 0.05]), me.name, { high: 1.15, wide: 14, tall: 3.2, lines: 3, middle: true })
      write(sink, at(g, [0, -h + 1.35, 0.05]), String(Math.round(me.points)), { high: 1.5, wide: 13, middle: true, colour: C.red })
    }) }
    const shut = me.shut ?? 0
    if (shut < 1) written.draw(s, f)
    // A roller blind, with a weight at its foot.
    const low = h - 0.3 - (2 * h - 0.65) * shut
    if (shut) {
      s.quad(atIn(f, [-w + 0.35, low, 0.1]), atIn(f, [w - 0.35, low, 0.1]), atIn(f, [w - 0.35, h - 0.35, 0.1]), atIn(f, [-w + 0.35, h - 0.35, 0.1]), f.z, C.white, 0)
      block(s, at(f, [0, low, 0.14]), [w - 0.3, 0.16, 0.1], C.red, 0.04)
    }
    block(s, at(f, [0, h - 0.2, 0.2]), [w - 0.1, 0.22, 0.22], C.blue, 0.1)
  },
}
let written: { text: string; draw(s: Sink, f: ReturnType<typeof turned>): void } = { text: '', draw() {} }
const panel = (s: Sink, f: ReturnType<typeof turned>, w: number, h: number, c: typeof C.white): void =>
  s.quad(atIn(f, [-w, -h, 0]), atIn(f, [w, -h, 0]), atIn(f, [w, h, 0]), atIn(f, [-w, h, 0]), f.z, c, 0)
export function best(s: State, name: string, points: number): void {
  const me = s.cast[bestBoard.id] as BoardState | undefined
  if (me && points > me.points) Object.assign(me, { name, points, lit: s.tick })
}

/** What sticks out of the folder one comes in through: two marks on their sticks, a drawing of him without a car, and a wheel that nobody has missed yet. */
function sticksOut(site: Site): void {
  const [, , x, z] = GATES.find(([id]) => id === 'flips')!, f = turned([x, (site.land(x, z) || F) + 9.2, z], Math.atan2(z, -x) + Math.PI / 2)
  site.draw((s) => {
    paddle(s, at(f, [5.6, 0.3, 0.05], 0, 0, -0.16), 10)
    paddle(s, at(f, [3.9, -0.5, -0.1], 0, 0, 0.1), 0)
    // It looks both ways.
    for (const k of [0, Math.PI]) {
      const g = at(f, [-0.6, 1.3, 0], k, 0, k ? 0.09 : -0.09)
      block(s, at(g, [0, 0, 0.03]), [1.25, 1.5, 0.02], C.white, 0.01, STUFF.paper)
      write(s, at(g, [0, 0.95, 0.06]), 'plan', { high: 0.42, middle: true })
      for (const l of [[[-0.8, 0.1], [-0.2, 0.3], [0.2, 0.3], [0.8, 0.15]], [[-0.05, 0.3], [0.05, -0.15], [-0.3, -0.75]], [[0.05, -0.15], [0.45, -0.7]]]) stroke(s, at(g, [0, 0, 0.06]), l, 0.09, C.ink)
      lathe(s, { ...at(g, [0, 0.52, 0.055]), y: g.z, z: g.y }, [[0, 0.21], [0.01, 0.01]], C.ink, 14, STUFF.paper, 'none')
    }
    const w = at(f, [-4.6, 1.5, 0], 0, 0, 0.3)
    lathe(s, { ...w, y: w.z, z: w.y }, [[-0.34, 0.75], [-0.34, 1.18], [-0.2, 1.32], [0.2, 1.32], [0.34, 1.18], [0.34, 0.75]], C.ink, 22, STUFF.rubber, 'none')
    lathe(s, { ...w, y: w.z, z: w.y }, [[-0.22, 0.01], [-0.26, 0.5], [-0.32, 0.78], [0.32, 0.78], [0.26, 0.5], [0.22, 0.01]], C.red, 16, STUFF.gloss, 'none')
  }, { seen: 220 })
}

/** What is only there years later, on the island: the letters where they came down, the machine, the hats. */
export function setLater(site: Site): void {
  sticksOut(site)
  const kinds = LETTERS.map(([c], i) => battered(c, i + 1))
  // Two of them have been carried out of the way: whoever comes in at the gate shall see the lot, and the sun in the loop.
  const stand = LETTERS.map(([c, ...at], i) => { const [x, z] = i === 0 ? [168, -103.5] : i === 1 ? [157, -173.5] : at; return { c, kind: kinds[i], at: [x, F + kinds[i].half[1], z] as const, yaw: Math.PI + ((i * 2.7) % 1.6) - 0.8 } })
  site.actor(hopping('flips.letters', stand.filter((l) => l.c !== 'O'), (s, [x, , z]) => hopAt(beatOf(s), x, z, 0.8).up))
  // The O stands, sunk in a little: one rolls through it.
  const o = stand.find((l) => l.c === 'O')!
  site.put({ id: 'flips.O', draw: o.kind.draw, solid: true, floor: 'rubber' }, o.at[0], o.at[2], { abs: true, y: o.at[1] - 1.12, yaw: Math.PI / 2 })
  machine(site, 'flipLot', MACHINE.x, MACHINE.z, MACHINE.yaw)

  find(site, 'goggles', LOOP.x, (LOOP.z0 + LOOP.z1) / 2, { abs: true, y: F + LOOP.r * 2 - 1.1 })
  find(site, 'anvil', 0, 0, { on: 'flips.seesaws', at: [5.1, 0.12, 0] })
  // On the car's aerial, so high that nobody gets it who only stands beside it when it lands.
  find(site, 'propeller', 0, 0, { on: 'flips.car', at: [-1.2, AERIAL, 0] })
}

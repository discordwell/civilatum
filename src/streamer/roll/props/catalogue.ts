import { add, turned, type Sink, type Frame, type V3 } from '../../deadwatch/ending/mesh'
import * as P from './index'
import { cheese } from '../cheese'
import { create } from '../engine'
import { mouse } from '../mouse'

type Builder = (s: Sink, f: Frame, ...args: number[]) => void
type Control = [name: string, initial?: number, max?: number]
export interface Sample {
  name: string
  build: Builder
  knobs: Control[]
  yaw: number
  pitch: number
  group?: boolean
}

const item = (name: string, build: Builder, knobs: Control[] = [], yaw = 0.36, pitch = 0.36): Sample =>
  ({ name, build, knobs, yaw, pitch })
const pile = (name: string, build: Builder, pitch = 0.38, yaw = 0): Sample =>
  ({ ...item(name, build, [], yaw, pitch), group: true })

function plate(s: Sink) {
  for (let i = 0; i < 5; i++) P.brick(s, turned([(i % 2) * 2.7 - 1, (i >> 1) * 1.08, 0], i * 0.24 - 0.3), i)
  P.brickBar(s, turned([0, 0, 2.38], 1.57))
}

export const sections: Record<string, Sample[]> = {
  Collection: [pile('Everything', portrait, 0.73)],
  Plate: [
    item('Brick', P.brick, [['Colour', 0, 4]]), item('Hurdle', P.brickBar, [], -1.04),
    item('Chalk car', P.chalkCar, [], -0.07, 0.93), pile('Plate pile', plate),
  ],
  Trail: [item('Covered wagon', P.coveredWagon, [['Sag']], -0.48, 0.42),
    item('Ox', P.ox, [['Chew', 0.42], ['Toss', 0.23]], 0.38, 0.22), item('Plank', P.plank, [], 0.46, 0.71),
    item('Barrel', P.barrel), item('Wagon wheel', P.wagonWheel), pile('Trail pile', trail)],
  Road: [item('Box car', P.boxCar, [['Sag'], ['Honk'], ['Wheels']], 0.59), item('Cone', P.cone),
    item('Helmet cone', P.helmetCone), item('Tyre', P.tyre), item('Tyre stack', P.tyreStack, [['Squash']]),
    item('Road sign', P.roadSign, [['Model', 0, 2]]), pile('Road pile', road)],
  Ramps: [item('Kicker', P.kicker, [], 0.39, 0.57), item('Strut', P.strut), item('Bunting', P.bunting, [], 0.14),
    item('Duck', P.duck, [['Lift', 1], ['Score', 10, 10], ['Model', 0, 2]]),
    item('Jury', P.jury, [['Left', 1], ['Middle', 1], ['Right', 1],
      ['A', 10, 10], ['B', 9, 10], ['C', 0, 10]], 0.12, 0.2),
    pile('Ramps pile', ramps)],
  Family: [item('Family trip', family, [['Wave', 1], ['Lift'], ['Throw'], ['Look', 0.76]], 0.46, 0.23),
    item('Station wagon', P.stationWagon), item('Grandma', P.grandma, [['Wave', 1], ['Lift'], ['Throw']], -0.09, 0.22),
    item('Dog', P.dog, [['Look', 0.16]], 0.73), item('Suitcase', P.suitcase, [['Model', 0, 2]]),
    item('Mattress', P.mattress, [['Squash']], 0.35, 0.55), item('Tent', P.tent),
    item('Deck chair', P.deckChair, [['Model', 0, 1]], 0.86), pile('Family pile', campsite)],
  Storm: [item('Cloud', P.cloud, [['Flash']], 0.16, 0.17), item('Umbrella', P.umbrella, [['Open', 1]])],
  Tower: [item('Door', P.door, [['Bend']], 0.29, 0.77), item('Ladder', P.ladder, [['Bend']], 0.52, 0.73),
    item('Tower sign', P.towerSign, [['Bend']], 0.34, 0.75), item('Surfboard', P.surfboard, [['Bend']], 0.46, 0.76),
    pile('Top pile', topPile, 0.44, 0.32)],
  Summit: [item('Publish', P.summit, [['Lit', 1], ['Pressed']], -0.14, 0.59), item('Green pad', P.greenPad),
    item('Button', P.publishButton, [['Lit', 1], ['Pressed']], -0.24, 0.57)],
  Heap: [item('Folder', P.folder), item('Screen', P.screen), item('Carton', P.carton),
    item('Crumpled paper', P.paperBall, [['Seed', 1, 20]]), item('Basket', P.wastebasket), pile('Office pile', office)],
  Bugs: [item('Flamingo', P.flamingo), item('Helmet flamingo', P.helmetFlamingo),
    item('Missing mouse', P.missingMouse, [], 0.12), item('Jump plank', P.jumpPlank, [], 0.22)],
}
export const samples = Object.values(sections).flat()

function trail(s: Sink) {
  for (const i of [0, 1, 2, 3, 4])
    P.plank(s, turned([-1.34, i * 0.25, 0.64], i % 2 ? 0.34 : -0.08))
  P.barrel(s, turned([1, 0, -0.17], 0))
  P.barrel(s, turned([-0.4, 1.25, 0.09], 0, 0, -0.17))
  P.wagonWheel(s, turned([1.92, 0, 1.33], 0.4, -0.33))
  P.wagonWheel(s, turned([-2.12, 1.19, 0.44], -0.52))
}

function road(s: Sink) {
  for (let i = 0; i < 3; i++) {
    P.roadSign(s, turned([(i - 1) * 2, 0, -0.92], 0.3 - i * 0.3, 0, (1 - i) * 0.13), i)
    P.tyre(s, turned([0.08 * i, 0.63 * i, 0.53], 0))
    P.cone(s, turned([(i - 1) * 1.82, i === 1 ? 1.88 : 0, 1.1], i))
  }
  P.tyre(s, turned([-1.01, 0.03, -0.15], 0.17))
}

function ramps(s: Sink) {
  for (let i = 0; i < 2; i++) P.strut(s, turned([i * 3.04 - 1.52, 0, 0.01], 0))
  P.strut(s, turned([0, 2.42, 0], 0.22))
  P.bunting(s, turned([0, 1.22, 1.24], 0.11))
  P.bunting(s, turned([0, 3.17, 0.86], 0.22))
}

function campsite(s: Sink) {
  P.tent(s, turned([0, 0, -1.66], 0.11))
  P.deckChair(s, turned([-2.15, 0, 0.14], -0.91))
  P.deckChair(s, turned([2.07, 0, 0.14], -2.1), 1)
  for (const i of [0, 1, 2]) P.suitcase(s, turned([0.48 - i * 0.46, i * 0.74, 1.38], i * 0.4 - 0.25), [2, 0, 1][i])
}

function family(s: Sink, f: Frame, wave: number, lift: number, toss: number, look: number) {
  P.stationWagon(s, f)
  P.dog(s, P.driverSeat(f), look)
  P.grandma(s, P.roofSeat(f), wave, lift, toss)
}

function office(s: Sink) {
  P.carton(s, turned([0.74, 0, -0.66], -0.3))
  P.carton(s, turned([-1.33, 0, 0.37], 0.22))
  P.folder(s, turned([0.91, 0, 1.36], 0.15, -0.28))
  P.screen(s, turned([0, 1.84, -0.47], 0.12))
  P.screen(s, turned([3.14, 0.19, -0.2], -0.32, 0, -0.24))
  P.folder(s, turned([-1.61, 1.8, 0.65], -0.5, 0, 0.34))
  for (let i = 0; i < 3; i++) P.paperBall(s, turned([1.84 - 2 * i, i ? 0 : 1.8, i ? 2 : 0.32], i), i)
}

function topPile(s: Sink) {
  P.door(s, turned([0.61, 0, 0.66], 0.17))
  P.ladder(s, turned([0.56, 0.36, 0.42], -0.17))
  P.towerSign(s, turned([0.63, 0.74, 0.35], 0.1))
  P.surfboard(s, turned([0.53, 1.44, 0.33], 0.45, 0, -0.19))
  P.umbrella(s, turned([-2.23, 0.05, -0.92], 0, 0, 0.47))
  P.cloud(s, turned([0.64, 3.22, -1.75], 0.33), 0.48)
}

const missingAt: V3 = [-5.59, 0.705, -0.41]
const jumpAt: V3 = [-5.7, 0.705, 5.04]
export function signLocations(item: Sample) {
  if (item.build === P.missingMouse) return [{ center: P.missingText, missing: true }]
  if (item.build === P.jumpPlank) return [{ center: P.jumpText, missing: false }]
  if (item.build === portrait) return [
    { center: add(missingAt, P.missingText), missing: true },
    { center: add(jumpAt, P.jumpText), missing: false },
  ]
  return []
}

// A class photo on the floor of the basket, all at playing scale.
function portrait(s: Sink) {
  P.wastebasket(s)
  const place = (build: Builder, x: number, z: number, yaw = 0, y = 0, ...args: number[]) =>
    build(s, turned([x, y + 0.705, z], yaw), ...args)
  place(family, -1.2, -12, 0.12, 0, 1, 0.22, 0, 0.81)
  P.cloud(s, turned([6.62, 6.075, -12.8], -0.09, -0.51), 0.75)
  place(P.tent, 5.95, -12.1, -0.21)
  place(P.deckChair, 8.7, -12, -2.16, 0, 1)
  place(P.deckChair, 3.86, -11, -0.8)
  place(P.mattress, 6.2, -8.52)
  for (let i = 0; i < 3; i++) place(P.suitcase, 4.03 + i * 1.92, 5.52, 0.39 - i * 0.28, 0, i)
  place(P.coveredWagon, -10.11, -7.27, -0.57)
  place(P.ox, -10.49, -0.22, -0.14, 0, 0.71, 0.31)
  place(P.barrel, -14.22, -3.5)
  place(P.wagonWheel, -12.66, -2.68, -0.35)
  place(P.plank, -13.55, -1.07, -0.28)
  place(P.umbrella, 11.51, -9)
  place(P.flamingo, 14.29, -8.91)
  place(P.jury, -1.48, -5.21)
  place(P.strut, 4.48, -4.8)
  place(P.strut, 7.56, -4.8)
  place(P.bunting, 6.02, -4.32, 0, 0.88)
  place(P.kicker, 12.19, -4.79, 0.24)
  place(P.tyreStack, 16.39, -3.3)
  place(P.tyre, 16.76, -0.68)
  place(P.cone, 16.75, -0.72, -0.36, 0.63)
  place(P.boxCar, 11.35, 2.88, 0.37, 0, 0, 0.8)
  place(P.helmetCone, 11.4, 2.86, 0.1, 2.892)
  for (let i = 0; i < 3; i++) place(P.roadSign, i * 1.88 + 10.07, -1.11, 0.21 - i * 0.2, 0, i)
  place(P.summit, 3.97, 0.39)
  P.missingMouse(s, turned(missingAt, 0))
  P.jumpPlank(s, turned(jumpAt, 0))
  place(P.chalkCar, -0.21, 5.6, -0.04)
  for (let i = 0; i < 5; i++) place(P.brick, -14.6 + i % 2 * 2.92, 3.5, i * 0.16, (i >> 1) * 1.13, i)
  place(P.brickBar, -12.28, 5.98, 1.57)
  place(P.folder, -16.6, -2.27)
  place(P.carton, -17.11, 1.29)
  place(P.screen, -17.81, 1.44, -0.59, 1.84)
  place(P.paperBall, -16.08, 5.13)
  place(P.helmetFlamingo, -17.69, 1.61, 0, 4.07)
  place(P.door, -8.98, 9.09, -0.4)
  place(P.ladder, -2.97, 10.13, -0.07)
  place(P.towerSign, 3.16, 9.94, 0.06)
  place(P.surfboard, 9.1, 8.76, 0.37, 0.7)
  place(P.cone, 14.9, 4.4, 0.26)
  place(P.cone, 13.3, 5.77)
  cheese(s, turned([-1.82, 1.72, 0], -0.12, 0, 1.04), false)
  mouse(s, turned([-1.82, 2.71, 0], -0.12), create())
}

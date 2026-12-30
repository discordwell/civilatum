import { MIDDLE, type Scene } from './lay'

// Somebody emptied his drawer here a week ago. Each is composed like a still of a film: ?game=streamer&only=world-small&scene=plate
// On the plate small things lie in the middle of a stud: whole numbers.

export const SCENES: Readonly<Record<string, Scene>> = {
  plate: { ...MIDDLE.plate, him: [-0.9, -0.8, -0.75], from: [0.4, 1.35, 6.9], to: [0.25, 1.35, 0], wide: 0.98, things: [
    ['can', 3.4, 1.6, -0.3], ['crushedCan', -4.6, 0.4, 2.8], ['mug', -3.6, -3.4, 0.5], ['headphones', 4.8, -3.4, 0.6], ['computerMouse', 1.9, -2.4, 0.3],
    ['pencil', -2.6, 2.9, -0.35], ['spectacles', 3.1, 3.3, -0.5], ['noteFix', -3.2, 1.5, 0.45], ['clothesPeg', 1.2, 0.8, 0.5], ['die', 0, 3, 0.75],
    ['paperClip', 0, 4, 0.5], ['coin', 0, 2, 0.2], ['keyW', -1, 2, 0.3], ['keyEsc', 2, 2, -0.3], ['match', -1, 4, 0.4], ['buttonRed', 1, 4, 2.6], ['drawingPin', 1, 2, 2.2],
    ['battery', -2, 0, 0.4], ['crayon', -3, 4, 0.2], ['screw', 1, 3, 2.4], ['crumbs', -2, 2, 0], ['cerealRing', -3, 3, 0], ['keyOnBack', 2, 4, 0.4], ['rubber', -4, 3.2, 0.7],
  ] },
  grass: { ...MIDDLE.grass, him: [0.2, -0.9, -0.6], from: [0.2, 0.95, 6.2], to: [0.2, 1.5, 0], wide: 0.95, things: [
    ['crushedCan', 2.7, 1.5, 0.4], ['mug', -3.2, -0.6, 0.6], ['headphones', 4.2, -3, 0.4], ['pencil', -1.9, 2.6, 0.32, { y: 0.1, tilt: [0, 0.03] }], ['noteClaude', 1.1, 1.9, -0.3, { y: 0.14 }], ['spectacles', -3.1, 2.8, 0.7, { y: 0.04 }],
    ['clothesPeg', 1.9, 0.1, 0.3, { y: 0.09 }], ['batteryLying', -1.7, 1.1, -0.3, { y: 0.07 }], ['die', 0.05, 2.75, 0.75, { y: 0.14 }], ['rubber', 1.3, 3.15, 0.3, { y: 0.12 }], ['coin', -0.5, 2, 0.3, { y: 0.16, tilt: [0.35, 0.1] }], ['keyW', -0.75, 1.45, 0.4, { y: 0.09, tilt: [0.25, 0.1] }], ['can', -5.4, -2.6, 0.2],
  ] },
  road: { ...MIDDLE.road, him: [-0.4, -0.2, -0.5], from: [0.6, 1.15, 5.9], to: [0.3, 1.35, 0], wide: 0.95, things: [
    ['can', -3.1, 1.3, 0.5], ['computerMouse', 2.6, 0.4, 0.35], ['pencilStub', -1, 2.6, 0.5], ['shaving', 0.1, 2.3, 0.2], ['noteEggs', 1.55, 2.85, -0.25], ['priceTag', -0.4, 3.5, 0.3], ['memoryStick', 2.9, 2.9, 0.4],
    ['burntMatch', 0.4, 4, 2.4], ['match', 0.8, 4.1, 0.6], ['nut', -1.7, 3.6, 0.2], ['screw', -1.5, 4, 2.8], ['elasticBand', 1.9, 1.7, 0.4], ['penLid', -2.4, 2.7, 1.1], ['buttonBlue', 0.1, 4.6, 0], ['bentClip', 1.2, 4.6, 0.3], ['cracker', -2.4, 0.2, 0.6], ['cheeseCrumb', 0.7, 1.3, 0], ['crumbs', -1.7, 1.2, 0.4], ['crushedCan', 5, -2.2, 0.8],
  ] },
}

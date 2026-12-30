import { MIDDLE, type Scene } from './lay'

// Somebody emptied his drawer here a week ago. Each is composed like a still of a film: ?game=streamer&only=world-small&scene=plate
// Where they lie on the plate is only said roughly: each finds the studs that hold it by itself (things/small/lying.ts).

export const SCENES: Readonly<Record<string, Scene>> = {
  plate: { ...MIDDLE.plate, him: [-0.9, -0.8, -0.75], from: [0.4, 1.35, 6.9], to: [0.25, 1.35, 0], wide: 0.98, things: [
    ['can', 3, 1, -0.5], ['crushedCan', -4.6, 0.4, 2.8], ['mug', -4.5, -3.5, 0.6], ['headphones', 7.5, -4.5, 0.6], ['computerMouse', 1.9, -2.4, 0.3],
    ['pencil', -2.5, 2.5, -0.32], ['spectacles', 3, 2.5, -0.5], ['noteFix', -2.5, 1, 0.45], ['clothesPeg', 1.5, 1, 0.5], ['die', 0, 3, 0.75],
    ['paperClip', 0, 4, 0.5], ['coin', 1, 2, 0.2], ['keyW', -1, 2, 0.3], ['match', -1.5, 4, 0.4], ['buttonRed', 1, 4, 2.6], ['drawingPin', 2, 2, 2.2],
    ['battery', -2, 0, 0.4], ['screw', 1, 3, 2.4], ['cheeseCrumb', 0, 1, 0], ['cerealRing', -3, 3, 0], ['keyOnBack', 2, 4, 0.4],
  ] },
  grass: { ...MIDDLE.grass, him: [0.2, -0.9, -0.6], from: [0.2, 1.05, 6.2], to: [0.2, 1, 0], wide: 0.95, things: [
    ['crushedCan', 2.7, 1.5, 0.4], ['mug', -3.2, -0.6, 0.6], ['headphones', 4.2, -3.6, 0.2], ['can', -5.4, -2.6, 0.2], ['pencil', -1.6, 1.4, 0.32], ['noteClaude', 0.65, 1.7, 0], ['spectacles', -3.05, 0.6, 0.5],
    ['clothesPeg', 1.5, 0, 0.1], ['batteryLying', -1.3, 0.7, -0.3], ['die', 1.6, 0.85, 0.75], ['rubber', -0.45, 2.15, 0.3], ['coin', -0.28, 1.45, 0.3], ['keyW', -0.75, 1.45, 0.4],
  ] },
  road: { ...MIDDLE.road, him: [-0.4, -0.2, -0.5], from: [0.6, 1.15, 5.9], to: [0.3, 1.35, 0], wide: 0.95, things: [
    ['can', -3.1, 1.3, 0.5], ['computerMouse', 2.4, 1.05, 0.3], ['pencilStub', -1, 2.6, 0.5], ['shaving', 0.1, 2.3, 0.2], ['noteEggs', 1.55, 2.85, -0.25], ['priceTag', -0.4, 3.25, 0.3], ['memoryStick', 3.1, 2.1, 0.4], ['stickCap', 3.2, 2.75, -0.8],
    ['burntMatch', 0.45, 3.2, 2.6], ['nut', -1.5, 3.15, 0.2], ['elasticBand', 1, 2.05, 0.4], ['penLid', -2.25, 2.7, 1.1], ['buttonBlue', 0.55, 2.75, 0], ['bentClip', 2.42, 3.4, 0.3],
    ['cracker', -2.4, 0.2, 0.6], ['cheeseCrumb', 0.7, 1.3, 0], ['crumbs', -1.95, 1.2, 0.4], ['crumbs', -1.45, 1.3, 2.1], ['crushedCan', 5, -2.2, 0.8],
  ] },
}

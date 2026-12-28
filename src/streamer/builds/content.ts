import type { CarBuild, CardDef, CargoDef } from './types'

// The words and things inside the car prototypes: what goes in the trunk and the stop cards. All original.

/** What can go in the trunk in Last Exit. Sizes are trunk cells; "a human is 4 blocks". */
export const CARGO: readonly CargoDef[] = [
  { id: 'gas', name: 'Gas can', w: 1, h: 2, color: [0.85, 0.15, 0.12], gives: 'fuel', quip: 'more road' },
  { id: 'gas2', name: 'Gas can', w: 1, h: 2, color: [0.85, 0.15, 0.12], gives: 'fuel', quip: 'even more road' },
  { id: 'tape', name: 'Duct tape', w: 1, h: 1, color: [0.6, 0.6, 0.62], gives: 'repair', quip: 'fixes anything' },
  { id: 'tools', name: 'Toolbox', w: 2, h: 1, color: [0.15, 0.35, 0.75], gives: 'repair', quip: 'for the doors' },
  { id: 'snacks', name: 'Snack crate', w: 2, h: 2, color: [0.95, 0.7, 0.15], gives: 'snacks', quip: 'morale' },
  { id: 'water', name: 'Water jugs', w: 2, h: 1, color: [0.4, 0.75, 0.95], gives: 'snacks', quip: 'hydrated' },
  { id: 'tent', name: 'Tent', w: 3, h: 1, color: [0.3, 0.6, 0.3], gives: 'junk', quip: 'camping. in this?' },
  { id: 'lamp', name: 'Floor lamp', w: 1, h: 3, color: [0.95, 0.9, 0.7], gives: 'junk', quip: "it's a nice lamp" },
  { id: 'tv', name: 'The good TV', w: 3, h: 2, color: [0.1, 0.1, 0.12], gives: 'junk', quip: 'priorities' },
  { id: 'dog', name: 'Dog crate', w: 2, h: 2, color: [0.65, 0.45, 0.25], gives: 'family', quip: 'good boy secured' },
]

/** familyInTrunk packs these first, as cargo. */
export const PEOPLE_CARGO: readonly CargoDef[] = [
  { id: 'mom', name: 'Mom', w: 2, h: 2, color: [0.8, 0.25, 0.4], gives: 'person' },
  { id: 'kid', name: 'Kid', w: 2, h: 2, color: [0.95, 0.75, 0.2], gives: 'person' },
  { id: 'grandma', name: 'Grandma', w: 2, h: 2, color: [0.6, 0.45, 0.75], gives: 'person' },
]

export const cargoDef = (id: string): CargoDef | undefined =>
  CARGO.find((c) => c.id === id) ?? PEOPLE_CARGO.find((c) => c.id === id)

export const CARDS: Record<string, CardDef> = {
  bridge: {
    id: 'bridge',
    place: 'Dry Fork',
    text: 'The bridge is out. Drive through the shallows, or detour 400 m?',
    choices: [
      { label: 'The shallows', result: 'Into the river we go' },
      { label: 'Detour', wait: 4, fuel: -0.08, result: 'The detour had a river too' },
    ],
  },
  yarn: {
    id: 'yarn',
    place: 'Big Twine',
    text: "Grandma wants to see the world's second largest ball of twine. Stop, or keep driving?",
    choices: [
      { label: 'Stop and look', wait: 3, snacks: -0.1, result: 'It was the third largest' },
      { label: 'Keep driving', result: 'Grandma will remember this' },
    ],
  },
  gasStation: {
    id: 'gasStation',
    place: 'Last Gas',
    text: 'A gas station with the lights still on. Fill up, or keep ahead of the storm?',
    choices: [
      { label: 'Fill up', storm: 20, fuel: 0.4, result: 'Full tank. The storm is closer' },
      { label: 'Keep going', result: 'Not stopping' },
    ],
  },
  strayDog: {
    id: 'strayDog',
    place: 'Exit 12',
    text: 'A dog is running beside the car. Open the door, or keep driving?',
    choices: [
      { label: 'Open the door', wait: 1, dog: true, result: 'New family member' },
      { label: 'Keep driving', result: 'The kid is not speaking to you' },
    ],
  },
}

/** Where each highway build's stops are (metres from home) and which card each one opens. A stop with no card is
 * the destination. */
export const STOPS: Partial<Record<CarBuild, { at: number[]; cards: string[] }>> = {
  // The second is at the water's edge, so the shallows are the next thing you see.
  trailWest: { at: [230, 532, 800], cards: ['yarn', 'bridge'] },
  lastExit: { at: [430, 1000], cards: ['strayDog', 'gasStation'] },
}

/** Trail West's last stop, where the trip ends: it has no card. */
export const DESTINATION = 'Fort Sundown'

/** z of the river crossing on the highway. */
export const RIVER_Z = 560

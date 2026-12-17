import type { BugId, BuildId, CardDef, CargoDef, PassengerName } from './types'

// The words and things inside the builds: what goes in the trunk, the stop cards, the family's lines. All original.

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
      { label: 'The shallows', morale: -0.05, result: 'Into the river we go' },
      { label: 'Detour', wait: 4, fuel: -0.08, result: 'The detour had a river too' },
    ],
  },
  yarn: {
    id: 'yarn',
    place: 'Big Twine',
    text: "Grandma wants to see the world's second largest ball of twine. Stop, or keep driving?",
    choices: [
      { label: 'Stop and look', wait: 3, morale: 0.3, snacks: -0.1, result: 'It was the third largest' },
      { label: 'Keep driving', morale: -0.25, result: 'Grandma will remember this' },
    ],
  },
  hitchhiker: {
    id: 'hitchhiker',
    place: 'Mile 40',
    text: 'A man with a gas can waves you down. Give him a ride, or drive on?',
    choices: [
      { label: 'Give him a ride', fuel: 0.25, snacks: -0.2, result: 'He paid in gas and ate all the chips' },
      { label: 'Drive on', morale: -0.1, result: 'He waves. Kind of angrily' },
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
      { label: 'Open the door', wait: 1, morale: 0.35, dog: true, result: 'New family member' },
      { label: 'Keep driving', morale: -0.3, result: 'The kid is not speaking to you' },
    ],
  },
}

/** Where each highway build's stops are (metres from home) and which card each one opens. A stop with no card is
 * the destination. */
export const STOPS: Partial<Record<BuildId, { at: number[]; cards: string[] }>> = {
  trailWest: { at: [300, 760, 1140], cards: ['bridge', 'yarn'] },
  lastExitBeta: { at: [430, 1000], cards: ['gasStation', 'hitchhiker'] },
  lastExit: { at: [430, 1000], cards: ['strayDog', 'gasStation'] },
}

/** Trail West's last stop, where the trip ends: it has no card. */
export const DESTINATION = 'Fort Sundown'

/** z of the river crossing on the highway. */
export const RIVER_Z = 560

export const VOICE_LINES: readonly { who: PassengerName; line: string }[] = [
  { who: 'Kid', line: 'are we there yet' },
  { who: 'Grandma', line: 'in my day the apocalypse was shorter' },
  { who: 'Mom', line: 'eyes on the road' },
  { who: 'Dad', line: 'nobody touch the radio' },
  { who: 'Kid', line: 'i can see it in the mirror' },
  { who: 'Grandma', line: 'did anyone pack my good chair' },
  { who: 'Mom', line: 'that was a red light' },
  { who: 'Dog', line: 'woof' },
]

/** What the family says the moment a quiet bug of the release shows, so a stream can catch what a player might not. */
export const HINT_LINES: Partial<Record<BugId, { who: PassengerName; line: string }>> = {
  nightNeverEnds: { who: 'Mom', line: "shouldn't the sun be up by now" },
  headlightsOff: { who: 'Grandma', line: 'why are the headlights off' },
}

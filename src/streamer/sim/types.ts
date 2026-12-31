// Streamer Mode's whole state and every way to change it, composed from the systems' own declarations.
// The sim is pure and deterministic: no DOM, no Date, no Math.random, no timers. The UI reads GameState and sends
// Actions; it takes Events from the outbox for sound and juice. Each system owns one slice and declares it, with its
// actions and events, in systems/<name>/types.ts. A system writes only its own slice and reaches the others through
// the functions their systems/<name>/index.ts exports.

/** The fixed sim step, in real seconds. */
export const TICK_SEC = 0.1

/**
 * What a system declares: its slice, the actions the player can send it and the events it raises. Every action and
 * event type starts with the system's prefix ('desk/air'), so builders working in parallel never pick the same name:
 * a declaration that breaks the rule does not compile here.
 */
interface Declares<P extends string> {
  slice: object
  action: { type: `${P}/${string}` }
  event: { type: `${P}/${string}` }
}
type Owned<P extends string, T extends Declares<P>> = T

/** Every system, keyed by its slice's name in GameState. Adding a system is one line here and one in core's SYSTEMS. */
interface Systems {
  clock: Owned<'clock', import('./systems/clock/types').ClockTypes>
  desk: Owned<'desk', import('./systems/desk/types').DeskTypes>
  senses: Owned<'stream', import('./systems/senses/types').SensesTypes>
  audience: Owned<'audience', import('./systems/audience/types').AudienceTypes>
  money: Owned<'money', import('./systems/money/types').MoneyTypes>
  chat: Owned<'chat', import('./systems/chat/types').ChatTypes>
  gacha: Owned<'gacha', import('./systems/gacha/types').GachaTypes>
  deadwatch: Owned<'deadwatch', import('./systems/deadwatch/types').DeadwatchTypes>
  inbox: Owned<'inbox', import('./systems/inbox/types').InboxTypes>
  guests: Owned<'guests', import('./systems/guests/types').GuestsTypes>
  build: Owned<'build', import('./systems/build/types').BuildTypes>
  agents: Owned<'agents', import('./systems/agents/types').AgentsTypes>
  happening: Owned<'happening', import('./systems/happening/types').HappeningTypes>
  lights: Owned<'lights', import('./systems/lights/types').LightsTypes>
  intro: Owned<'intro', import('./systems/intro/types').IntroTypes>
  stuff: Owned<'stuff', import('./systems/stuff/types').StuffTypes>
  shop: Owned<'shop', import('./systems/shop/types').ShopTypes>
}

export type SystemId = keyof Systems
export type Action = Systems[SystemId]['action']
export type GameEvent = Systems[SystemId]['event']
type Slices = { [K in SystemId]: Systems[K]['slice'] }

export interface GameState extends Slices {
  version: number
  seed: number
  rng: number // mulberry32 state (rng.ts)
  nextId: number // for ids of runtime entities
  pending: GameEvent[] // raised this tick or action, delivered to the systems when it ends
  outbox: GameEvent[] // delivered, and not yet taken by the UI
}

/** One system = one slice. The core calls these in SYSTEMS order. */
export interface System {
  id: SystemId
  init(s: GameState): void // set your slice for a new run
  onDayStart?(s: GameState): void // day `clock.day` begins, off stream: roll yesterday into the record, reset today
  onGoLive?(s: GameState): void // the stream starts: clock.sec is 0
  tick?(s: GameState, dt: number): void // dt real seconds; only while live and not paused
  handle?(s: GameState, a: Action): boolean // true if the action was yours
  onEvent?(s: GameState, ev: GameEvent): void
  onDayEnd?(s: GameState): void // the stream ended (clock.endedBy says how): close today's records
}

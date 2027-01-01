import { mtof } from '../../../ui/audio/synth'
import { clamp } from '../../deadwatch/ending/mesh'
import type { Moment } from '../types'
import type { Heard, Memory } from './moments'
import { FAR, isSound, sound } from './sounds'
import { NOTES } from './tune'

// What the places and the games say, by the word they use for it, and what one hears then: names out of sounds.ts, how loud,
// how much faster, how many seconds later. A word that is itself a name needs no line here.

type Part = readonly [id: string, gain?: number, rate?: number, after?: number]
const KINDS: Record<string, readonly Part[]> = {
  // ---- the ring, and what stands on it
  plank: [['plank', 0.5]], board: [['plank', 0.9, 0.8]], tune: [['save'], ['cheer', 0.5, 1, 0.2]], wash: [['water', 0.8], ['hiss', 0.5, 0.8, 0.1]], brush: [['flap', 0.6, 1.3]],
  topple: [['box'], ['box', 0.8, 0.9, 0.12], ['box', 0.9, 1.1, 0.27], ['sack', 0.8, 0.8, 0.4]], burst: [['box', 1.2], ['box', 1, 0.85, 0.05], ['box', 0.9, 1.15, 0.11], ['crump', 1, 1, 0.08], ['box', 0.7, 0.95, 0.22], ['box', 0.5, 1.2, 0.36]],
  pins: [['pin'], ['pin', 0.9, 1.06, 0.05], ['pin', 0.9, 0.93, 0.11], ['pin', 0.8, 1.1, 0.19], ['pin', 0.7, 0.97, 0.3], ['pin', 0.6, 1.03, 0.46]], strike: [['cheer', 1, 1, 0.1], ['wedding', 0.7, 1, 0.15]], totter: [['creak', 0.5, 1.4]],
  ding: [['tonk', 0.9, 2.6], ['bell', 0.9, 0.8, 0.02]], clink: [['coin', 0.7, 1.15]], strikes: [['tape', 0.4, 1.9], ['hiss', 0.7, 1.5, 0.05]], buzz: [['hiss', 0.22, 2.1]], revs: [['tape', 0.7, 1.3], ['tape', 0.7, 1.6, 0.12], ['hiss', 0.4, 1.5, 0.22]], can: [['can', 0.7]], party: [['cork'], ['cheer', 1, 1, 0.1], ['wedding', 0.8, 1, 0.25]], machine: [['insert', 1.2]],
  'lift-on': [['hop', 1], ['yay', 0.55, 1.15, 0.15]], 'lift-home': [['tadaa', 0.9, 1.06, 0.04], ['cheer', 0.9, 1, 0.2], ['wedding', 0.5, 1, 0.3]], warm: [['plop', 0.8, 1.3], ['yay', 0.7, 1.25, 0.12]], 'lift-comes': [['hup', 0.7, 1.2], ['hop', 0.4, 1.4, 0.2], ['hop', 0.4, 1.5, 0.36], ['hop', 0.4, 1.6, 0.5]], 'lift-full': [['uhoh', 0.7, 1.35]],
  jellyGoes: [['boing', 1.1, 0.8], ['whoosh', 1, 1.1, 0.04], ['whee', 0.6, 1.3, 0.08]], jellyThere: [['plop', 1, 0.8], ['tadaa', 0.8, 1.1, 0.05]], ducklingUp: [['quack', 0.7, 1.1], ['whee', 0.5, 1.5, 0.05]], kiss: [['plop', 0.6, 1.7]],
  'lift-back': [['plop', 0.6, 1.25]], 'lift-climbs': [['hup', 0.6, 1.25], ['tonk', 0.35, 1.6, 0.26]], 'lift-falls': [['aaah', 0.4, 1.4], ['oof', 0.45, 1.25, 0.6]], 'lift-lost': [['uhoh', 1, 0.88], ['uhoh', 0.7, 1.15, 0.42]], 'lift-wrong': [['uhoh', 0.6, 1.1]], 'lift-right': [['yay', 0.5, 1.2]],
  // ---- the ride
  brink: [['gasp', 0.55, 1.25], ['creak', 0.7, 1.5, 0.02]], carve: [['whoosh', 0.45, 1.25]], swoop: [['whoosh', 0.9, 1.1], ['whee', 0.4, 1.15, 0.05]], now: [['tk', 0.8, 1.7]], cocked: [['tk', 1.2, 0.95], ['coin', 0.22, 1.9, 0.03]],
  twirl: [['whoosh', 0.8, 1.7], ['whoosh', 0.5, 2.1, 0.16]], twirled: [['tonk', 0.8, 1.6], ['whee', 0.5, 1.25, 0.04]], across: [['creak', 0.9, 0.9], ['oof', 0.6, 1.1, 0.03]],
  ring: [['balloon', 0.6, 1.5], ['plop', 1, 0.7, 0.5]], ringOff: [['cork'], ['hiss', 0.7, 1, 0.1]], ringUp: [['boing', 0.7, 1.3]], shot: [['bang', 1.1]], caught: [['sack', 1.1, 0.8], ['boing', 0.6, 1.2, 0.04]], pump: [['hop', 0.7, 0.6]],
  gone: [['cork', 0.8], ['whoosh', 1, 1.2, 0.05]], sky: [['whoosh', 1.3, 0.7], ['whee', 0.6, 0.9, 0.45]], space: [['whoosh', 1.4, 0.55], ['whee', 0.7, 1, 0.1]], floats: [['whoosh', 0.8, 0.6]], spins: [['whoosh', 1, 1.2]],
  meets: [], flutter: [['flap', 1.1, 1.3], ['flap', 0.9, 1.5, 0.06], ['peep', 0.7, 1.2, 0.09], ['peep', 0.6, 1.4, 0.2]], bursts: [['bang', 0.6, 1.5], ['gasp', 0.6, 1.2, 0.05]],
  topples: [['gasp', 0.7, 1.1], ['whoosh', 0.6, 1.3]], hang: [['sack', 1.1, 0.8], ['creak', 1, 0.8, 0.05], ['uhoh', 0.7, 1.15, 0.35], ['creak', 0.6, 1.2, 0.7]], haul: [['hup', 0.9, 1.05], ['sack', 0.6, 1.1, 0.25], ['tonk', 0.7, 1.2, 0.62]],
  slip: [['peep', 0.7, 1.3], ['creak', 0.6, 1.4, 0.03]], lid: [['pot', 0.9, 1.35], ['tonk', 0.7, 1.9, 0.02], ['tonk', 0.4, 2, 0.16], ['tonk', 0.25, 2.1, 0.29], ['tonk', 0.15, 2.15, 0.39]],
  pancake: [['sack', 1.5, 0.7], ['flap', 1, 0.7, 0.01], ['plank', 0.8, 0.6, 0.01]], peel: [['flap', 0.7, 1.4], ['creak', 0.5, 1.7, 0.08]], rounds: [['cork', 0.9, 1.1]],
  imprint: [['sack', 1.5, 0.6], ['crump', 1, 0.8, 0.01]], through: [['box', 1.3, 0.7], ['box', 1, 0.9, 0.05], ['flap', 0.8, 0.8, 0.09], ['uhoh', 0.7, 1, 0.75]],
  // ---- the alp
  canRoll: [['can', 0.8, 0.45], ['thunder', 0.25, 1.9, 0.02]], canOut: [['can', 1.1, 0.6], ['whoosh', 0.8, 1.2, 0.03]], leafThrows: [['flap', 1, 0.7], ['boing', 0.45, 0.8, 0.03], ['whoosh', 0.8, 1.1, 0.06]], caw: [['creak', 1.1, 0.62], ['creak', 0.9, 0.58, 0.3]], drips: [['plop', 0.25, 1.9], ['plop', 0.2, 2.3, 0.09]], rustle: [['flap', 0.3, 1.9], ['hiss', 0.2, 1.7, 0.02]],
  puffs: [['hiss', 0.22, 1.5], ['whoosh', 0.4, 1.8, 0.03], ['whoosh', 0.22, 0.8, 0.25]],
  // Those who live there (alp/folk/), until each has a voice of his own.
  'frog-hops': [['whoosh', 0.35, 1.5]], 'frog-lands': [['plop', 0.7, 0.8]], ouch: [['peep', 0.5, 1.25]], grasshopper: [['hiss', 0.14, 2.2]], trout: [['whoosh', 0.3, 1.6]], nestlings: [['peep', 0.35, 1.5], ['peep', 0.3, 1.6, 0.07], ['peep', 0.35, 1.45, 0.15], ['peep', 0.3, 1.65, 0.24]],
  'marmot-whistles': [['peep', 1, 1.9], ['peep', 0.7, 1.85, 0.17]], jackdaw: [['peep', 0.8, 0.62], ['tk', 0.7, 0.8, 0.02]], 'jackdaw-wings': [['flap', 0.9, 0.7], ['flap', 0.8, 0.72, 0.36], ['flap', 0.7, 0.7, 0.72]], 'jackdaw-sets-down': [['sack', 0.5, 1.1], ['flap', 0.7, 0.8, 0.1]],
  // The high meadow (alp/places/meadow).
  clocks: [['whoosh', 0.7, 0.55, 0.1], ['gasp', 0.4, 1.2, 0.3]], lofted: [['flap', 0.8, 1.3], ['whoosh', 0.9, 0.8, 0.04], ['whee', 0.5, 1.1, 0.25]], silk: [['flap', 0.4, 1.6]], hayed: [['hiss', 0.14, 0.9], ['flap', 0.2, 1.7]],
  lark: [['peep', 0.1, 1.9], ['peep', 0.1, 2.2, 0.09], ['peep', 0.09, 2, 0.17], ['peep', 0.1, 2.4, 0.26], ['peep', 0.08, 2.1, 0.35], ['peep', 0.09, 2.3, 0.44]],
  noses: [['plop', 0.4, 1.5]], rake: [['plank', 0.9, 0.7]],
  // Its hats (alp/hats/live.ts): the calf's bell, the flower's tongue, spores, a drop, five peas; and a leaf that turns over as he takes one.
  dingle: [['bell', 0.26, 2.3], ['tonk', 0.16, 3.1]], tinkles: [['bell', 0.07, 4.4], ['bell', 0.05, 5.3, 0.07]], spores: [['hiss', 0.12, 0.7]], peas: [['tk', 0.35, 0.8], ['plop', 0.2, 2.1, 0.05], ['plop', 0.16, 2.4, 0.11]], turns: [['flap', 0.22, 1.9], ['flap', 0.14, 1.5, 0.12]],
  // ---- prairie and river
  free: [['wedding'], ['moo', 0.6, 1.2, 0.3]], slam: [['plank', 1.6, 0.55], ['sign', 0.9, 0.7, 0.02], ['sack', 1, 0.7, 0.03]], canvas: [['flap', 1], ['sack', 0.8]], queue: [['paddle', 0.4, 1.3]], peg: [['plank', 0.7, 1.7], ['oof', 0.35, 1.5, 0.05]],
  bell: [['bell', 0.7]], sold: [['bell', 0.7, 1.2], ['coin', 0.7, 1, 0.2]], halt: [['creak', 0.8], ['moo', 0.8, 1, 0.3]], west: [['wedding'], ['cheer', 0.5, 1, 0.3]], jerk: [['creak', 0.6, 1.2]], howdy: [['cheer', 0.5, 1.1, 0.1]], sees: [['moo', 0.5, 1.2]], types: [], disk: [['disk']],
  // ---- the beach
  plonk: [['plank', 1.1, 0.7], ['boing', 0.5, 1.4, 0.03]], gulp: [['gulp']], shiphorn: [['shiphorn']], toss: [['whoosh', 1.2], ['boing', 0.6, 1.1]], squeakback: [['peep', 0.9, 0.7], ['peep', 0.9, 0.8, 0.03], ['peep', 0.9, 0.9, 0.07], ['peep', 0.9, 1, 0.1]],
  // ---- the Heap
  top: [['wedding', 1.2], ['cheer', 1, 1, 0.2]], climb: [], kicked: [['sack', 1.5, 0.75], ['crump', 1.2, 0.8, 0.01], ['whoosh', 1.4, 0.8, 0.05]], boomp: [['sack', 1.5, 0.6], ['boing', 0.5, 0.8, 0.02]], over: [['whee', 0.8]],
  // Paper that opens, and that crumples up again; all of it at once; and what the old mouse on its back answers.
  fwip: [['flap', 1.2, 1.1], ['box', 0.4, 1.7, 0.05]], leaf: [['flap', 0.5, 1.7]], crrk: [['crump', 0.5, 1.8], ['box', 0.3, 2, 0.06]], bloom: [['whoosh', 1.3, 0.6], ['flap', 1.2, 1, 0.12], ['flap', 1, 1.3, 0.3], ['flap', 0.9, 1.1, 0.46], ['flap', 0.7, 1.5, 0.66]],
  answers: [['peep', 0.6, 0.4, 0.25], ['peep', 0.5, 0.36, 0.75], ['tk', 0.6, 0.6, 1.2]],
  // ---- the way up it: its seven acts
  act: [], edge: [['aaah', 0.5, 1.15, 0.02]], gust: [['whoosh', 1.7, 0.55], ['whoosh', 1.2, 0.75, 0.25], ['flap', 0.9, 0.9, 0.05], ['flap', 0.8, 1.1, 0.3]], thump: [['box', 0.8, 0.55], ['boing', 0.18, 0.7, 0.01]],
  marble: [['tk', 1.2, 0.8], ['pin', 0.5, 1.4, 0.02], ['tk', 0.7, 1.2, 0.12]],
  purr: [['thunder', 0.5, 1.7], ['peep', 0.8, 0.6, 0.12], ['peep', 0.8, 0.75, 0.3]],
  // ---- the desert, and the storm that never left
  flump: [['sack', 1.2, 0.75], ['spring', 0.7, 0.8, 0.03]], toots: [['beep', 1, 0.42], ['beep', 1, 0.5]], backs: [['beep', 0.35, 1.3]], opens: [['creak', 0.9], ['door', 0.6, 0.9, 0.7]], pigeon: [['flap', 1, 1.2], ['coo', 0.6, 1.1]], zap: [['crack', 0.5, 1.5], ['hiss', 0.5, 1.4, 0.02]],
  whirl: [['whoosh', 1.4, 0.7], ['whoosh', 1.4, 0.9, 0.7], ['whoosh', 1.4, 1.15, 1.4]], whirled: [['whee', 0.8], ['whoosh', 1.2]], swallowed: [['swallow']], tickle: [['sigh', 1, 0.6], ['sigh', 1, 0.85, 0.6]],
  sneeze: [['bang', 1.1, 0.8], ['whoosh', 1.4, 0.7], ['cough', 1.2, 0.5], ['thunder', 0.7, 1, 0.2]], 'storm-looks': [['sigh', 1, 0.5]], 'storm-scratches': [['crack', 0.7], ['thunder', 0.5, 1.4, 0.05]],
  // ---- the stunt lot
  loaded: [['door', 1, 0.8], ['balloon', 0.4, 1.3, 0.15]], letterBoing: [['boing', 0.38, 1.2]], gotOut: [['hup', 0.9]], backIn: [['door', 1], ['save', 0.8, 1, 0.1]], title: [], trick: [['save', 0.8]], sun: [['hiss', 0.5, 0.6]], beat: [], lookUp: [['curious', 0.8]],
  ending: [], enough: [['tadaa', 0.8, 1.12], ['cheer', 0.7, 1.05, 0.2]], won: [['tadaa', 1.1], ['cheer', 1, 1, 0.3]], whack: [['box', 1.1]], go: [],
  // ---- the plate, and the pointer over it
  big: [], snap: [['bite', 0.9]], tack: [['tk', 0.9, 0.75]], glug: [['gulp', 0.5]], faint: [['relieved', 0.7, 0.8], ['sack', 0.4, 1.2, 0.35]], rises: [['water', 0.5, 0.8], ['whoosh', 0.8, 0.6]], 'motor off': [['cough', 0.5]], green: [['plop', 1], ['happy', 0.6, 1.2, 0.05]],
  // ---- a ride one can send (places/runner/rival): socks onto a line, cardboard on a stick
  'runner-down': [['plank', 0.5, 1.9], ['plank', 0.5, 2.1, 0.08], ['plank', 0.4, 2.4, 0.17], ['plank', 0.55, 1.8, 0.25], ['bell', 0.5, 1.4, 0.3]], cardboard: [['box', 0.5, 1.5], ['flap', 0.5, 1.2, 0.02]], clack: [['plank', 1.4, 1.15], ['box', 1, 1.2, 0.01], ['plank', 0.5, 1.5, 0.11]],
  'runner-won': [['tadaa', 0.9, 1.1], ['cheer', 0.7, 1, 0.15]], 'runner-lost': [['uhoh', 0.8, 0.95]],
  // ---- the window over the mountain (isle/story)
  window: [['bar', 0.5, 1], ['bar', 0.45, 1.335, 0.07], ['bar', 0.4, 0.749, 0.0]], 'window-shut': [['flap', 0.35, 1.5]],
  // ---- the black room (places/under): it hardly makes a sound
  'cat-wakes': [['flap', 0.22, 0.6]], 'cat-soft': [['sack', 0.45, 0.7]], paw: [['sack', 0.5, 1.35]], 'paw-shoves': [['creak', 0.7, 0.62], ['creak', 0.5, 0.8, 0.7]], 'paw-off': [['whoosh', 0.9, 0.75], ['uhoh', 0.7, 1.15, 0.12]],
  // ---- the old apple tree (alp/places/tree): what it has until the alp has sounds of its own
  'swing-on': [['creak', 0.7, 0.7], ['hup', 0.6, 1.2, 0.1]], 'swing-end': [['creak', 0.5, 0.55]], 'swing-off': [['whoosh', 1.1, 0.8], ['whee', 0.6, 1.05, 0.1]],
  'twig-bends': [['creak', 0.9, 0.9], ['creak', 0.7, 1.3, 0.25]], 'twig-throws': [['spring', 0.9, 0.8], ['whoosh', 1.1, 1, 0.03], ['whee', 0.6, 1.15, 0.1]], apple: [['flap', 0.5, 1.4]],
  basket: [['sack', 1.2, 0.8], ['creak', 0.8, 1.2, 0.05]], pours: [['creak', 0.9, 0.8], ['sack', 0.7, 0.9, 0.1]], honey: [['plop', 0.5, 0.6]], bees: [['hiss', 0.6, 1.9], ['balloon', 0.3, 1.7, 0.05]], hum: [['hiss', 0.12, 2.2]], owl: [['coo', 0.5, 0.7]],
  // ---- the race, and the family
  'bridge-closed': [['plank', 0.9, 0.7], ['water', 0.8, 0.9, 0.12], ['cheer', 0.6, 1.1, 0.3]],
  dropped: [['quack', 0.8, 1.2], ['case', 0.6, 1.3, 0.05]], hooked: [['clack', 0.8, 1.4], ['whoosh', 0.5, 1.3, 0.04]], 'hat-back': [['plop', 0.8, 1.2], ['save', 0.4, 1.3, 0.06]], cakeGoes: [['cork', 1, 0.8], ['tadaa', 0.7, 1.2, 0.05]],
  pitstop: [['whoosh', 0.9, 1.25], ['creak', 0.6, 1.9, 0.02], ['cheer', 0.9, 1.1, 0.12]], 'race-go': [['cheer', 0.8, 1.1]], 'race-won': [['tadaa', 1.1], ['cheer', 1.1, 1, 0.15], ['cheer', 0.9, 1.1, 1.2], ['cheer', 0.8, 0.95, 2.3]], 'race-lost': [['cheer', 0.7], ['uhoh', 0.6, 1, 0.5]],
  'race-in': [['cheer', 0.9, 1.05], ['save', 0.6, 0.9, 0.1]], 'race-up': [['balloon', 0.4, 1.5], ['save', 0.7, 1.15, 0.05]], 'race-down': [['balloon', 0.5, 0.75], ['uhoh', 0.4, 1.2, 0.06]],
  'race-flag': [['peep', 1, 1.5], ['peep', 1, 1.5, 0.16], ['quack', 0.8, 1.1, 0.34]], 'race-right': [['quack', 0.7, 1.3], ['yay', 0.5, 1.2, 0.1]],
  shoved: [['boing', 1.1, 0.7], ['whoosh', 1.2, 0.8, 0.02], ['sigh', 0.9, 0.5, 0.9]],
  light: [['cone', 0.9]], spill: [['water', 0.7]], bucket: [['can', 1.1, 0.7]], clunk: [['case', 0.7]], slips: [['creak', 0.9, 0.8]], handbrake: [['creak', 1, 1.8], ['balloon', 0.5, 0.8, 0.05]], 'hendersons.gone': [['gulp', 1, 0.6]],
  // ---- in the gap of the cheese (isle/pocket/), and at work on top of his head (hats/works/)
  chomp: [['bite', 0.9], ['plop', 0.8, 0.8, 0.09]], popOut: [['cork', 1], ['boing', 0.4, 1.5, 0.04]], works: [['bell', 0.45, 1.5], ['save', 0.35, 1.3]],
  sproing: [['spring', 0.55, 1.15]], kadunk: [['brick', 1], ['crump', 0.7, 0.8, 0.02]], rub: [['balloon', 0.16, 1.25]], scribble: [['tape', 0.2, 1.7]], fizz: [], dry: [['tape', 0.4, 0.6]],
  fuse: [['hiss', 0.9, 1.2]], rocket: [['whoosh', 1.3, 1.25], ['hiss', 0.9, 0.9, 0.05], ['crump', 0.6, 1.4]], rocketLast: [['whoosh', 1.4, 1.1], ['whee', 0.7, 1.2, 0.05], ['crump', 0.9, 1.2]],
  crackers: [['bang', 0.75, 0.9], ['crack', 0.4, 1.3, 0.12], ['crack', 0.35, 1.6, 0.22], ['crack', 0.3, 1.4, 0.31], ['crack', 0.25, 1.9, 0.42], ['cheer', 0.5, 1, 0.2]], whizz: [['balloon', 1, 1.9], ['whoosh', 0.7, 1.7]],
  chop: [['flap', 0.28, 1.9]], clang: [['pot', 1.1, 0.5], ['bell', 0.5, 0.45, 0.01], ['crump', 1.1, 0.7]], crumple: [['box', 1.3, 0.8], ['box', 1, 1.1, 0.06], ['relieved', 0.7, 1, 0.3]], unfold: [['box', 0.5, 1.4]], bubble: [['gulp', 0.3, 1.4]],
  slipsOn: [['creak', 0.9, 1.9], ['whee', 1, 1.1, 0.04], ['whoosh', 1.1, 1.4, 0.06]], freeze: [['crack', 0.6, 1.2], ['whoosh', 0.7, 1.6, 0.05]], toot: [['balloon', 0.5, 0.75], ['beep', 0.5, 0.5], ['whoosh', 1.2, 1.1, 0.04]], clickOn: [['tk', 1.6, 0.8]], clickOff: [['tk', 1.6, 1.1]], hopBeat: [['tock', 0.4, 0.8]],
  waits: [], redLight: [['bell', 0.7, 1.4], ['creak', 1, 1.7, 0.1], ['creak', 0.8, 1.4, 0.22]], greenLight: [['bell', 0.6, 1.9]],
  // ---- the arrow, and what it does to the world (isle/cursor)
  arrow: [['whoosh', 0.8, 1.7], ['tk', 0.9, 1, 0.18]], clicked: [['tk', 1.3], ['bang', 0.55, 0.55], ['boing', 0.35, 0.5, 0.04], ['whoosh', 0.9, 0.5, 0.06]], heaved: [['boing', 0.6, 0.85]], cleared: [['save', 0.9]],
  tick: [['tk', 0.45, 1.5]], marked: [['tk', 1, 1.2], ['plop', 0.7, 0.7, 0.05]], erased: [['tk', 1.2], ['cork', 0.9, 0.55, 0.01], ['whoosh', 1.2, 0.4, 0.05]], nothing: [['aaah', 0.9], ['whoosh', 1.2, 0.35, 0.2]], depths: [['whoosh', 0.8, 0.22]],
  lifts: [['tk', 1], ['creak', 1, 0.5], ['crump', 0.9, 0.6, 0.05]], setdown: [['sack', 1.5, 0.55], ['crump', 1.1, 0.6, 0.02], ['tk', 1, 1, 0.12]], putback: [['plop', 1, 0.7], ['sack', 0.8, 0.9, 0.04], ['tk', 0.8, 1, 0.1]],
  letgo: [['tk', 1, 0.8], ['whee', 0.35, 0.7, 0.05]], felled: [['plank', 1.4, 0.6], ['flap', 1.2, 0.7, 0.02], ['sack', 1.3, 0.6, 0.02]], wreck: [['sign', 1.3, 0.6], ['glass', 0.9, 1, 0.03], ['can', 1.2, 0.6, 0.09], ['can', 0.7, 0.8, 0.5]],
  grand: [['bar', 1.4, 0.3], ['bar', 1.3, 0.318], ['bar', 1.2, 0.424, 0.01], ['bar', 1, 0.6, 0.02], ['plank', 1.4, 0.5], ['bar', 0.6, 0.9, 0.34], ['bar', 0.5, 1.34, 0.6]],
  menu: [['tk', 1.2, 0.8], ['tape', 0.8, 1.3, 0.02]], slammed: [['plank', 1.6, 0.5], ['sign', 1, 0.6, 0.01], ['sack', 1.2, 0.6, 0.02]], line: [['tk', 1, 1.1], ['bar', 0.7, 0.9]], springs: [['boing', 1.1, 0.9], ['tadaa', 0.6, 1.1, 0.1]],
  scrolls: [['creak', 1.1, 0.6], ['whoosh', 1.3, 0.6, 0.02], ['tk', 1]], frozen: [['tock', 1.4, 0.7], ['tock', 1.2, 0.7, 0.5], ['tock', 1.1, 0.7, 1], ['tock', 1, 0.7, 1.5], ['tock', 1, 0.7, 2]], thaws: [['gasp', 1], ['tk', 1.1, 1, 0.2]],
  startled: [['tk', 0.8, 1.6], ['peep', 0.6, 0.6, 0.02]], hunts: [['whoosh', 1.7, 0.4], ['thunder', 0.6, 1.2, 0.3]], bites: [['tk', 1.3], ['bite', 1, 0.7, 0.01], ['cork', 0.5, 0.6, 0.4]], unfolds: [['flap', 1.2, 0.6], ['crump', 1, 0.8, 0.02]],
  shuts: [['flap', 1.3, 0.5], ['plank', 1.2, 0.6, 0.24]], misses: [['tk', 1.2], ['plop', 0.5, 0.8, 0.01]], tugs: [['creak', 0.9, 0.8], ['flap', 0.6, 0.7, 0.12]], splat: [['sack', 1.6, 0.5], ['tape', 1.2, 0.5, 0.01], ['crump', 1, 0.6, 0.01], ['boing', 0.9, 0.55, 0.02], ['boing', 0.5, 0.7, 0.3]], escaped: [['tadaa', 1], ['cheer', 1, 1, 0.2]],
  // ---- the last window, and what comes of it (isle/finale)
  lastWindow: [['bar', 1.1, 0.5], ['bar', 1, 0.667, 0.07], ['bar', 1, 0.375, 0], ['bar', 0.8, 0.794, 0.16], ['whoosh', 1.2, 0.4, 0.02], ['crump', 0.9, 0.5, 0.04]], lastFolds: [['flap', 1.4, 0.5], ['whoosh', 1.6, 0.45, 0.05], ['bar', 0.9, 1, 0.2], ['bar', 0.9, 1.26, 0.3], ['bar', 0.9, 1.498, 0.4], ['bar', 1, 2, 0.52]],
  knob: [['tk', 1.1, 0.8], ['boing', 0.25, 1.5, 0.02]], squeegee: [['balloon', 0.42, 1.5]], cork: [['cork', 1.3, 0.7]], bolts: [['peep', 1.2, 0.45], ['whoosh', 1.8, 0.7, 0.02], ['whee', 0.9, 1, 0.15]], swerves: [['whoosh', 1.3, 0.9]], rolls: [['whoosh', 1.7, 0.6], ['whee', 0.9, 1.1, 0.1]],
  givesUp: [['balloon', 0.7, 0.55], ['sigh', 0.9, 0.55, 0.2]], phew: [['relieved', 0.8]], canceled: [['tk', 1.6, 0.9], ['bar', 1, 1, 0.02], ['bar', 0.9, 1.335, 0.09]],
  // ---- the way round the alp (alp/places/alp): roots under the wheel, each a little higher than the last; the gate, and its stone on a chain; a tin mug on a nail
  'alp-root0': [['tonk', 0.75, 0.62], ['sack', 0.35, 0.8]], 'alp-root1': [['tonk', 0.75, 0.74], ['sack', 0.35, 0.9]], 'alp-root2': [['tonk', 0.75, 0.93], ['sack', 0.3, 1]],
  'alp-gate-opens': [['creak', 0.7, 0.7], ['creak', 0.4, 0.95, 0.4]], 'alp-gate-shuts': [['plank', 1.1, 0.6], ['coin', 0.25, 0.6, 0.02], ['plank', 0.5, 0.66, 0.22], ['plank', 0.25, 0.7, 0.38]], 'alp-mug': [['can', 0.6, 1.5], ['bell', 0.3, 2.4, 0.01]],
  // ---- the small ones beside the path of the alp (alp/places/alp): goldfinches tinkle like a bunch of tiny keys
  'finches-up': [['flap', 0.9, 1.7], ['flap', 0.8, 2, 0.05], ['flap', 0.7, 1.8, 0.11], ['peep', 0.5, 2.3, 0.02], ['peep', 0.45, 2.7, 0.09], ['peep', 0.5, 2.1, 0.16], ['peep', 0.4, 2.9, 0.22], ['peep', 0.4, 2.4, 0.31], ['bar', 0.12, 3.6, 0.05], ['bar', 0.1, 4.2, 0.17]],
  'finch-twitters': [['peep', 0.3, 2.5], ['peep', 0.26, 2.9, 0.08], ['peep', 0.24, 2.2, 0.17]], 'finch-chats': [['peep', 0.26, 2.2], ['peep', 0.2, 2.6, 0.12], ['peep', 0.22, 2.35, 0.2], ['peep', 0.16, 3, 0.31]],
  'finch-scolds': [['peep', 0.34, 1.7], ['balloon', 0.08, 2.4, 0.06], ['peep', 0.3, 1.6, 0.16], ['peep', 0.3, 1.75, 0.29]], 'finch-hops': [['flap', 0.35, 2.2], ['flap', 0.25, 2.4, 0.09]], 'finch-pulls': [['tk', 0.25, 2.1]],
  'finch-lands': [['flap', 0.6, 1.8], ['tonk', 0.35, 2.6, 0.06], ['peep', 0.3, 2.3, 0.3]], 'finch-knocks': [['tonk', 0.7, 2.3]],
  // And a weasel in the wall: one hears next to nothing of it, but its answer.
  'weasel-out': [['flap', 0.14, 2.4], ['tk', 0.12, 2.4, 0.03]], 'weasel-squeaks': [['peep', 0.75, 1.28], ['peep', 0.4, 1.5, 0.06]], 'weasel-snaps': [['whoosh', 0.7, 1.9], ['flap', 0.3, 2.2, 0.12]],
  wave: [['water', 0.4]], dive: [['whoosh', 0.8]], breath: [['gasp', 0.8]],
}

/** What a place's or a game's own word sounds like; null where nobody has said. */
export function kindOf(m: Moment, mem: Memory, take: number): Heard[] | null {
  const p = clamp(m.power || 1)
  if (m.kind === 'letter') {
    // Each letter of a title is a note, and all of them together the first line of the tune; while a band plays, a run up the chord it is on.
    const i = /^\d+$/.test(m.what ?? '') ? Number(m.what) : (mem.row = m.tick - mem.row.tick < 60 ? { tick: m.tick, n: mem.row.n + 1 } : { tick: m.tick, n: 0 }).n
    const key = mem.keys ? mem.keys[i % 3]! + 12 * (Math.floor(i / 3) % 2) : NOTES[i % NOTES.length]! - 12
    return [{ w: sound('box', take, 0.6)!, kind: 'knock', gain: 0.4 + 0.4 * p }, { w: sound('bar', take)!, kind: 'knock', gain: 0.9, rate: mtof(key) / 523.25, weight: 2 }]
  }
  // One good move after another: each a step up the chord.
  if (m.kind === 'flow') return [{ w: sound('bar', take)!, kind: 'knock', gain: 0.3 + 0.25 * p, rate: mtof([67, 72, 76, 79, 84][Math.round(p * 4)]!) / 523.25, after: 0.04, weight: 1 }]
  // Somebody stands by the road and wants to come along.
  if (m.kind === 'lift-calls') return m.what?.includes('grandma') ? [{ w: sound('yoohoo', take)!, kind: 'mouth', far: 0.4, weight: 2 }] : m.what?.includes('duckling') ? [{ w: sound('peep', take)!, kind: 'mouth', far: 0.3 }] : []
  if (m.kind === 'flew') return m.power > 12 ? [{ w: sound('cheer', take)!, kind: 'mouth', gain: 0.7, far: 0.5 }] : []
  if (m.kind === 'sits') return [{ w: sound('sack', take)!, kind: 'knock' }, { w: sound('moo', take)!, kind: 'mouth', gain: 0.7, rate: 2 ** ([0, 2, 4, 5, 7, 9, 11, 12][Math.max(0, Math.round(m.power) - 1) % 8] / 12), after: 0.1 }]
  const list = KINDS[m.kind]
  if (!list) return null
  return list.flatMap(([id, gain = 1, rate = 1, after = 0]) => {
    const w = isSound(id) ? sound(id, take, p) : null
    return w ? [{ w, kind: 'knock' as const, gain: gain * (0.6 + 0.4 * p), rate, after, far: FAR[id], weight: 0.6 + 0.4 * m.weight }] : []
  })
}

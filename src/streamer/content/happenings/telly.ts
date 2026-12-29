// Telly's: static. ░ is drawn as snow (ui/windows/chat/Line.tsx), a letter wide each, and it asks, answers and swears. Once,
// when he speaks to them, all of it stops, and then every one of them says one clear word.
import { BEAT, OPENS } from './script'
import type { Item, Raid } from './script'

const snow = ['░░░░░░', '░░░ ░░░░', '░░', '░░░░░░░░░', '░ ░░░░░', '░░░░ ░░ ░░░']

const wow: readonly Item[] = [
  { hush: 1.1 },
  { wall: snow, n: 5 },
  ['c', 'WHAT WAS THAT'],
]

export const telly: Raid = {
  name: 'Telly',
  names: [
    'channel_3', 'no_signal_nina', 'antenna_anton', 'rabbit_ears', 'uhf_ulf', 'late_night_movie', 'CRT_carl', 'remote_lost_1994',
    'vcr_vera', 'testpattern', 'couch_dent', 'two_am_tom', 'static_fan_2', 'volume_two',
  ],
  word: '░░░░ goodnight ░░',
  likes: ['else', 'terminal'],
  repeats: 'word',
  script: [
    OPENS,
    { wall: snow, n: 9, sec: 2 },
    BEAT,
    ['c', 'what'],
    ['c', 'is my screen broken'],
    ['c', 'i hit my monitor'],
    ['=', 'it didnt help'],
    BEAT,
    ['r', '░░░░░ ░░ ░░░░.'],
    ['c', 'hi?'],
    ['r', '░░░░?'],
    ['c', 'it asked me something'],
    BEAT,
    ['c', 'do you speak english'],
    ['r', '░.'],
    ['c', 'he said a little'],
    BEAT,
    ['r1', '░░░ ░░░░░ ░░!'],
    ['c', 'what did he say'],
    ['c', 'he said ░░░░'],
    ['c', 'DUDE'],
    ['c', 'there are kids in here'],
    BEAT,
    ['r2', '░░ ░░░░ ░░ ░░░'],
    ['c1', 'i think that one likes me'],
    ['r2', '░.'],
    ['c1', 'ok its going well'],
    { ask: 'closes' },
    ['r', '░░░ rain on thursday ░░░'],
    ['c', 'did they just do the weather'],
    ['c', 'im taking an umbrella'],
    { wall: ['░░', '░', '░'], n: 5, sec: 1.6 },
    ['r', '·'],
    { hush: 0.9 },
    ['c', 'somebody turned them off'],
    ['c', 'who had the remote'],
    ['c', 'it was in the couch'],
  ],
  asked: {
    from: 'Telly',
    text: '░░░░ goodnight ░░',
    t: 'line',
    does: 'say hello',
    ready: 'hello',
    choices: [{ id: 'hello', say: 'hello?' }],
  },
  answers: {
    hello: [{ hush: 2.4 }, { wall: ['hello'], n: 11, sec: 0.9 }, ...wow, ['c', 'they said hello'], ['c', 'ALL OF THEM'], ['c', 'ok i cried']],
    own: [{ hush: 2.4 }, { wall: ['{said}'], n: 11, sec: 0.9 }, ...wow, ['c', 'THEY LEARNED A WORD'], ['r', '░░░ {said} ░░'], ['c', 'he taught them {said}'], ['c', 'ok i cried']],
    none: [['r', 'is this thing on'], ['c', 'WHO SAID THAT'], { wall: snow, n: 5 }, ['c', 'one of them can talk'], ['c', 'they are PRETENDING']],
  },
  later: [['r', '░'], ['c', 'theres still one in here'], ['c', 'shhh. let him sleep']],
  morning: [['c', 'it rained btw'], ['r', '░░░.'], ['c', 'he says told you'], ['c1', 'i met its parents. so loud']],
}

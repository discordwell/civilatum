// BigSpinDave's: they whisper, in brackets, because he is asleep and it keeps winning. Capitals wake him, nearly.
import { BEAT, OPENS } from './script'
import type { Item, Raid } from './script'

const hush: Item = { wall: ['(shhh)', '(shhhh)', '(SHH)', '(shh)'], n: 8, sec: 1.2 }
const forehead: readonly Item[] = [
  ['BigSpinDave', 'hhhhhhhhhhhhhhhhhhhhjjjjj', 1.6],
  ['r', '(that was his forehead)'],
]

export const slots: Raid = {
  name: 'BigSpinDave',
  names: [
    'tiptoe_tina', 'sock_feet', 'shhhteve', 'nightlight_ned', 'blanket_bob', 'pillow_paul', 'library_liz', 'yawning_yuri',
    'hushed_harry', 'soft_slippers', 'dim_the_lights', 'mute_mia', 'indoor_voice', 'warm_milk',
  ],
  word: 'zzzzzzzzz (he rolled onto the raid button)',
  likes: ['gacha'],
  script: [
    OPENS,
    ['r', '(dave is asleep)'],
    { wall: ['(hi)', '(hello)', '(evening)', '(hi)'], n: 9, sec: 2 },
    ['r', '(we have to whisper)'],
    BEAT,
    ['c1', 'WHO IS DAVE'],
    hush,
    ['c1', 'sorry'],
    ['r', '(in brackets please)'],
    ['c1', '(sorry)'],
    BEAT,
    ['r', '(he fell asleep at the machine on monday)'],
    ['r', '(he is up 41 thousand)'],
    ['c', 'HE IS WHAT'],
    hush,
    BEAT,
    {
      seen: {
        gacha: [['r', '(oh look at it)'], ['r', '(it has a face. ours has no face)'], ['r', '(may we touch the glass)']],
        deadwatch: [['r', '(could he shoot a bit softer)'], ['r', '(maybe with a pillow)'], ['c', '(there is no pillow gun)']],
        else: [['r', '(we heard you have a machine)'], ['r', '(could we see it)'], ['r', '(we brought slippers)']],
      },
    },
    BEAT,
    ['r', '(who is eating chips)'],
    ['c', 'me'],
    ['r', '(chew slower)'],
    { ask: 'closes' },
    ['r', '(somebody has to go and tuck him in)'],
    { wall: ['(goodnight)', '(goodnight)', '(night)'], n: 9, sec: 2 },
    ['c', 'GOODNIGHT'],
    hush,
    ['r', '(sorry. that was the door)', 1.8],
  ],
  asked: {
    from: 'BigSpinDave',
    text: 'zzzzzzzzz',
    t: 'line',
    does: 'whisper hi',
    ready: 'hi',
    choices: [{ id: 'hi', say: '(hi)' }],
  },
  answers: {
    hi: [['r', '(he whispered)'], ['r', '(what a nice quiet boy)'], ['c', '(he has never been quiet in his life)'], ...forehead, ['r', '(he won again)'], { wall: ['(yay)'], n: 7, sec: 1.4 }],
    own: [['r', '(he said {said})'], ['r', '(in front of a sleeping man)'], ...forehead, ['r', '(he dreams of {said} now)'], ['r', '(he won again)']],
    loud: [
      ['r', '(NO)'],
      ['r', '(no no no no)'],
      ['r', '(he moved)'],
      { hush: 1.6 },
      ...forehead,
      ['r', '(he turned over)'],
      ['r', '(ONTO THE LEVER)'],
      { wall: ['(!!!)', '(!!)'], n: 8, sec: 1.4 },
      ['r', '(four thousand)'],
      ['c', 'HE WON ASLEEP??'],
      hush,
    ],
    none: [['r', '(he says nothing)'], ['r', '(finally a professional)'], ...forehead, ['r', '(he won again)']],
  },
  later: [['c', '(can we talk normal again)'], ['c', '(i think so)'], ['c', '(you go first)']],
  morning: [['c', '(good morning)'], ['c', '(why are we still whispering)'], ['r', '(he is up 52 thousand)'], ['r', '(he sneezed)']],
}

// Big Tony's: they know a guy. What he says he needs, he gets.
import { BEAT } from './script'
import type { Asked, Item, Raid } from './script'

const did = (what: string): readonly Item[] => [['a_guy', 'its done'], ['c', 'what is'], ['a_guy', what], ['c', 'WHAT DID U DO']]

const seen: readonly Item[] = [['r', 'he can see us'], ['r', 'everybody act like statues'], ['statue_steve', 'finally']]
const greet: Asked = {
  from: 'Big Tony',
  text: 'I was never here',
  t: 'line',
  does: 'greet them',
  ready: 'evening',
  choices: [{ id: 'evening', say: 'evening, gentlemen' }],
  answers: { evening: seen, own: [['r', 'who is he saying {said} to'], ...seen], none: [] },
}

export const bigTony: Raid = {
  name: 'Big Tony',
  names: [
    'two_crumbs', 'little_sal', 'leftwing_lou', 'rooftop_vinny', 'statue_steve', 'a_guy', 'some_guy', 'bench_benny', 'his_cousin',
    'window_sill_bill', 'nobody_important', 'fountain_frank', 'bread_eddie', 'chimney_chuck',
  ],
  word: 'I was never here',
  likes: ['gacha', 'else'],
  repeats: 'wish',
  script: [
    { ask: 'opens', asked: greet },
    ['r', 'nice stream'],
    ['r', 'nice chat you got here'],
    ['r', 'be a shame if somebody subscribed'],
    ['r', 'we was never here'],
    ['r', 'how did we get here? we flew'],
    ['r', 'he means we drove'],
    { ask: 'closes' },
    { ask: 'opens' },
    ['c', 'my wifi is so slow'],
    ['r1', 'i know a guy'],
    ['c', 'i need a haircut'],
    ['r1', 'i know a guy'],
    BEAT,
    ['c', 'is it the same guy'],
    ['r1', 'its always the same guy'],
    ['c', 'what does he charge'],
    ['r1', 'bread'],
    BEAT,
    ['r', 'coo'],
    ['c', 'did somebody coo'],
    ['r', 'nobody cooed'],
    ['r', 'he coughed'],
    { ask: 'closes' },
    ['r', 'nobody saw us'],
    ['r', 'especially the tall one'],
    ['r', 'dog', 1.4],
    { look: 'off' },
    { wall: ['DOG', 'DOG', 'DOG DOG', 'EVERYBODY UP'], n: 13, sec: 1.4 },
    { hush: 1.8 },
    ['c', 'where did they go'],
    ['c', 'theres a feather in my keyboard'],
  ],
  asked: {
    from: 'little_sal',
    text: 'what do you need. anything. say the word',
    t: 'line',
    does: 'say it',
    ready: 'nothing',
    choices: [{ id: 'nothing', say: "nothing. I'm good", hears: 'nothing nah nope im+good im+fine were+good all+good no+thanks dont+need' }],
  },
  answers: {
    nothing: [['r', 'he needs nothing'], ['r', 'you heard him. NOTHING'], ['r1', 'i know a guy with nothing'], ['r', 'consider it done']],
    own: [['r', '{said}'], ['r', 'he needs {said}'], ['r1', 'i know a guy'], ['r', 'somebody write down {said}'], ['r', 'we dont write nothing down'], ['r', 'consider it done']],
    none: [['r', 'he didnt say nothing'], ['r', 'smart'], ['r', 'we take care of it anyway'], ['c', 'of what'], ['r', 'of IT']],
  },
  later: { nothing: did('nothing'), own: did('{said}'), none: did('IT') },
  morning: {
    nothing: [['c', 'a guy came by. my wifi works'], ['c', 'mine had a beak'], ['c', 'my fridge is empty'], ['=', 'he brought the nothing']],
    own: [['c', 'a guy came by. my wifi works'], ['c', 'mine had a beak'], ['c', 'theres {said} on my balcony'], ['a_guy', 'wrong balcony. sorry']],
    none: [['c', 'a guy came by. my wifi works'], ['c', 'mine had a beak'], ['c', 'he fixed IT'], ['c', 'what was it'], ['c', 'i dont know but its gone']],
  },
}

// Gary's: three viewers. An aunt, a man who is looking for a webinar about gutters, and Boss, who is looking for Gary.
import { BEAT } from './script'
import type { Asked, Item, Raid } from './script'

const LAMP = 'notgary_99'

/** Before Boss has said a word. */
const greet: Asked = {
  from: 'Gary',
  text: 'take them. quick',
  t: 'line',
  does: 'greet them',
  ready: 'welcome',
  choices: [{ id: 'welcome', say: 'welcome, all three of you' }],
  answers: {
    welcome: [['garys_aunt', 'Thank you, dear. I brought soup.'], ['gutter_walt', 'three? i count two'], ['c', 'who is the third one']],
    own: [['garys_aunt', 'He said {said}. What a nice boy.'], ['gutter_walt', 'there are three of us?'], ['c', 'who is the third one']],
    none: [],
  },
}

export const gary: Raid = {
  name: 'Gary',
  names: ['garys_aunt', 'gutter_walt', 'Boss', LAMP],
  word: 'boss is typing. take them. quick',
  likes: ['terminal', 'roblox'],
  script: [
    { ask: 'opens', asked: greet },
    ['garys_aunt', 'Oh. It is very big in here.', 1],
    ['c', 'THREE'],
    ['c', 'a raid of THREE'],
    ['c', 'hi 1'],
    ['c', 'hi 2'],
    ['c', 'hi 3'],
    BEAT,
    ['gutter_walt', 'is this the webinar about gutters'],
    ['c', 'yes'],
    ['c', 'YES come in'],
    { ask: 'closes' },
    ['Boss', 'Good afternoon.', 1.4],
    { hush: 1 },
    ['c', 'why did it get cold'],
    ['Boss', 'Is Gary here?'],
    { wall: ['no', 'NO', 'no', 'who', 'whats a gary', 'nope'], n: 8, by: 'c', sec: 1.6 },
    [LAMP, 'gary isnt here. im a lamp'],
    ['Boss', 'The lamp types like Gary.'],
    { ask: 'opens' },
    ['c', 'say NOTHING'],
    ['c', 'be cool be cool'],
    [LAMP, '{ch} please. i have a family. theyre in a bag'],
    ['Boss', 'I am waiting.', 3],
    ['c', 'my palms are wet and i dont even work there'],
    { ask: 'closes' },
    ['garys_aunt', 'I like this boy. He also looks tired.'],
    ['gutter_walt', 'so do i clean them in spring or fall'],
    ['c', 'fall'],
    ['c', 'after the leaves walt'],
    ['gutter_walt', 'best webinar so far'],
  ],
  asked: {
    from: 'Boss',
    text: 'You. With the headset. Have you seen Gary?',
    t: 'now',
    does: 'answers',
    ready: 'ferry',
    choices: [
      { id: 'snitch', say: 'he was here a second ago', hears: 'yes yeah here lamp second there' },
      { id: 'what', say: "what's a Gary", hears: 'no nope never who what' },
      { id: 'ferry', say: 'the ferry? it leaves at nine', hears: 'ferry nine boat' },
    ],
  },
  answers: {
    snitch: [['Boss', 'Thank you.'], ['c', 'SNITCH'], ['c', 'HE TOLD HIM'], [LAMP, 'i am going out now. as lamps do'], ['Boss', 'Found him.'], ['c', 'o7 lamp']],
    what: [['Boss', 'He is a potato. About this tall.'], ['c', 'HE IS A WHAT'], ['c', 'his employee is a POTATO'], [LAMP, 'never saw one in my life. im a lamp'], ['Boss', 'I will wait.']],
    ferry: [['Boss', 'From where?'], ['c', 'HES BUYING IT'], ['c', 'the harbour'], ['c', 'YES nine. dont be late'], ['Boss', 'I will get my coat.'], { hush: 0.8 }, [LAMP, 'i love you {ch}']],
    own: [['Boss', '{said}. I see.'], ['Boss', 'I am writing that down.'], ['c', 'HE WROTE DOWN {SAID}'], [LAMP, 'thank you {ch}'], ['Boss', 'That goes in the file.']],
    none: [['Boss', 'I will wait.'], { hush: 1.8 }, ['c', 'is he still here'], ['Boss', 'Yes.'], ['c', 'ok']],
  } satisfies Record<string, readonly Item[]>,
  later: {
    ferry: [['Boss', 'I am at the harbour. Which ferry?'], ['c', 'the big one'], ['Boss', 'Thank you.']],
    else: [['Boss', 'How do I make the little potato cry?'], ['c', 'type sadE'], ['Boss', 'sadE'], ['c', 'he did it'], ['Boss', 'It looks like Gary.']],
  },
  morning: {
    ferry: [['Boss', 'Good morning from Norway.'], ['c', 'HE IS IN NORWAY'], ['Boss', 'It is nice here. Tell Gary he can have Monday off.'], ['c', 'W GARY']],
    else: [['gutter_walt', 'did the gutters'], ['c', 'W WALT'], ['Boss', 'Good morning. I am at work.'], ['c', 'so is gary'], ['Boss', 'Is he?']],
  },
}

// The wrong meeting: four people from a company nobody has heard of are on the stream. They take him for Martin, his game for the
// slide, and whatever he says for a plan.
import type { Asked, Item, Show } from './script'

const slide = (sees: string, is: string): readonly Item[] => [
  { on: 'birgit', says: 'I am sharing my screen. What do you see?' },
  { on: 'dennis', says: sees },
  { on: 'birgit', says: is },
  ['c', 'SHE THINKS ITS HER SLIDE'],
]

/** He may say to them what he likes, before they tell him. */
const muted: readonly Item[] = [{ on: 'dennis', says: 'Martin is moving his mouth.' }, { on: 'birgit', says: 'Good for him.' }, ['c', 'THEY CANT HEAR HIM']]
const early: Asked = {
  from: 'Birgit',
  text: 'Good morning, everybody.',
  t: 'line',
  does: 'talk',
  seen: true,
  ready: 'who',
  choices: [{ id: 'who', say: 'who are you people' }],
  answers: { who: muted, own: muted, none: [] },
}

export const meeting: Show = {
  asked: {
    from: 'Birgit',
    text: 'Martin? You are on mute.',
    t: 'line',
    does: 'unmute',
    seen: true,
    ready: 'circle',
    choices: [
      { id: 'circle', say: "let's circle back to that", hears: 'circle' },
      { id: 'martin', say: "I'm not Martin", hears: 'martin wrong' },
    ],
  },
  script: [
    { look: 'join' },
    { ask: 'opens', asked: early },
    { on: 'birgit', says: 'Good morning, everybody.' },
    ['c', 'who'],
    ['c', 'its not morning'],
    { on: 'dennis', says: 'Can you hear me?' },
    { on: 'birgit', says: 'Yes, Dennis.' },
    { on: 'dennis', says: 'Can you hear me now?' },
    ['c', 'he is in somebodys MEETING'],
    {
      seen: {
        gacha: slide('Balls. They fall down.', 'That is the budget.'),
        deadwatch: slide('Dead people.', 'That is the sales team.'),
        roblox: slide('It is falling over.', 'That is the plan for spring.'),
        terminal: slide('An orange man. He never stops.', 'That is the intern.'),
        else: slide('A big face.', 'That is Martin.'),
      },
    },
    { ask: 'closes' },
    { on: 'birgit', says: 'Martin? You are on mute.' },
    { ask: 'opens' },
    ['c', 'WHO IS MARTIN'],
    ['c', 'i think hes martin'],
    { wall: ['MARTIN', 'MARTIN UNMUTE', 'martin'], n: 9, by: 'c' },
    ['c', 'say something about numbers'],
    ['c', 'they are WAITING martin'],
    { hush: 1.5 },
    { ask: 'closes' },
    { on: 'birgit', says: 'Good. Then Martin runs it.' },
    ['c', 'RUNS WHAT'],
    ['c', 'HE GOT PROMOTED'],
    { on: 'dennis', says: 'Bye.' },
    { on: 'birgit', says: 'Bye.' },
    { look: 'bye' },
    { on: 'ipad', says: 'Bye bye. How do I leave?' },
    ['c', 'the red one paul'],
    { on: 'ipad', says: 'Bye.' },
    { hush: 1.6 },
    ['c', 'he is still there'],
    ['c', 'paul'],
    { look: '' },
  ],
  answers: {
    circle: [{ on: 'birgit', says: 'Thank you, Martin. Finally somebody with a plan.' }, { on: 'dennis', says: 'I wrote it down.' }, ['c', 'HES A NATURAL'], ['c', 'he has never had a job']],
    martin: [
      { on: 'birgit', says: 'None of us is Martin today. That is the problem.' },
      { on: 'dennis', says: 'I am Martin.' },
      { on: 'ipad', says: 'I am Martin.' },
      { wall: ['I AM MARTIN', 'im martin', 'I AM MARTIN'], n: 9, by: 'c' },
      ['c', 'my name is actually martin'],
    ],
    own: [
      { on: 'birgit', says: '{said}. Can we put a number on {said}?' },
      ['c', '{SAID}'],
      { on: 'dennis', says: 'It is up four percent.' },
      { on: 'ipad', says: 'I need {said} by Friday.' },
      ['c', '{SAID} BY FRIDAY'],
    ],
    none: [{ on: 'birgit', says: 'He is thinking. I respect that.' }, { on: 'dennis', says: 'I have never seen him so strong.' }, ['c', 'he hasnt moved'], ['c', 'thats leadership']],
  },
  later: [['Birgit_K', 'Martin, is this the offsite?'], ['c', 'yes birgit'], ['Birgit_K', 'Which one is Deadwatch? Is that Legal?'], ['c', 'yes']],
  morning: [['c', 'good morning martin'], ['Birgit_K', 'Martin has the corner office now.'], ['c', 'W MARTIN'], ['Birgit_K', 'He is never in it. That is how good he is.']],
}

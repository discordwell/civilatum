// "Your computer will restart to install updates." Later works three times, each time for less long. Then it is later.
import { BEAT } from './script'
import type { Asked, Item, Show } from './script'

const now: readonly Item[] = [
  ['c', 'HE PRESSED NOW'],
  ['c', 'nobody has ever pressed now'],
  ['c', 'i didnt know that button worked'],
]

const asked = (n: 1 | 2 | 3, text: string, say: string): Asked => ({
  from: 'Your computer',
  text,
  t: 'now',
  does: 'yells LATER',
  seen: true,
  ready: `later${n}`,
  choices: [
    { id: `later${n}`, say, hears: 'later wait not no stop don dont' },
    { id: 'now', say: 'ok. now', hears: 'now yes yeah ok okay fine restart go' },
  ],
})

/** Ten seconds of a circle, and chat has never been so close. Then one more thing. */
const circle: readonly Item[] = [
  { look: 'circle' },
  ['c', 'o7', 0.9],
  ['c', 'its so round'],
  ['c', 'go circle'],
  { wall: ['GO CIRCLE', 'go circle', 'CIRCLE'], n: 7, by: 'c', sec: 1.3 },
  ['c', 'wait we can still hear him'],
  ['c', 'he doesnt know we can hear him'],
  ['c', 'SHHH'],
  ['c', 'best game so far'],
  ['c', '99%'],
  { hush: 0.7 },
  { look: 'back' },
  ['c', 'NOOO THE CIRCLE'],
  ['c', 'what did it update'],
  ['c', 'the button that says later'],
  { look: 'more' },
  { wall: ['NO', 'NO', 'nope', 'LATER'], n: 8, by: 'c', sec: 1.3 },
  { look: '' },
]

export const restart: Show = {
  asked: asked(1, 'Your computer will restart to install updates.', 'LATER'),
  script: [
    { look: 'dialog1' },
    { ask: 'opens', sec: 18 },
    BEAT,
    ['c', 'oh no'],
    ['c', 'not NOW'],
    ['c1', 'i pressed later on MY computer'],
    ['c', 'and'],
    ['c1', 'it worked. for me'],
    { wall: ['LATER', 'LATER', 'press later'], n: 7, by: 'c' },
    ['c', 'mine did this during my exam'],
    ['c', 'mine did it at my wedding'],
    ['c', 'he hasnt updated since he bought it'],
    ['c', 'HURRY'],
    { ask: 'closes' },
  ],
  answers: {
    later1: [
      { look: '' },
      ['c', 'phew'],
      ['c', 'saved'],
      ['c', 'it always comes back'],
      { hush: 4.5 },
      { look: 'dialog2' },
      { ask: 'opens', sec: 10, asked: asked(2, 'Your computer will restart. You said Later.', 'LATER. LATER!') },
      ['c', 'IT CAME BACK'],
      ['c', 'it remembers'],
      ['c', 'the button got smaller'],
      ['c', 'say it LOUDER'],
      { wall: ['LATER', 'LATER'], n: 6, by: 'c' },
      { ask: 'closes' },
    ],
    later2: [
      { look: '' },
      ['c', 'how many laters does he have'],
      { hush: 3 },
      { look: 'dialog3' },
      { ask: 'opens', sec: 6, asked: asked(3, 'It is nearly Later.', 'I SAID LATER') },
      ['c', 'WHERE IS THE BUTTON'],
      ['c', 'i can see it. its like one pixel'],
      ['c', 'ITS AT THE BOTTOM'],
      { ask: 'closes' },
    ],
    later3: [
      { look: '' },
      ['c', 'ok that was the last one i think'],
      { hush: 1.4 },
      { look: 'dialog4' },
      ['c', 'IT IS LATER'],
      ['c', 'it said it is later'],
      ['c', 'it was nice knowing u'],
      ...circle,
    ],
    now: [{ look: '' }, ...now, ...circle],
    none: [{ look: '' }, ['c', 'TOO LATE'], ...circle],
    own: [], // everything he says is one or the other, or nothing to a computer
  },
  later: [['c', 'can we see the circle again'], ['c', 'i miss him'], ['c', 'who'], ['c', 'the circle']],
  morning: [['c1', 'my pc restarted overnight. i thought of him'], ['c', 'i made the circle my wallpaper'], ['c', 'does it move'], ['=', 'no. im still waiting']],
}

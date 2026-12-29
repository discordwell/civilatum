// The door rings while his hands are full. What he shouts at it decides who it was.
import { BEAT, OPENS } from './script'
import type { Item, Show } from './script'

/** She lives behind the wall, and the wall has no delay. */
const olsen: readonly Item[] = [
  { on: 'olsen', says: 'I hear you through the wall. Four seconds before they do.' },
  ['c', 'SHE IS AHEAD OF US'],
  ['c', 'she lives in the FUTURE'],
  ['c', 'ask her what happens next'],
  { on: 'olsen', says: 'Next, somebody writes WHAT.' },
  { hush: 0.5 },
  ['c', 'WHAT'],
  ['c', 'SHES GOOD'],
  {
    owns: 'gong',
    then: [{ on: 'olsen', says: 'And it is about the gong.' }, ['c', 'uh oh'], { on: 'olsen', says: 'A little louder, please.' }],
    else: [{ on: 'olsen', says: 'Good night. You will say it louder in a minute.' }],
  },
]

/** Whoever had the parrot before him. */
const salty: readonly Item[] = [
  { became: 'bird' },
  { look: 'salty' },
  { on: 'salty', says: 'I lost a parrot.' },
  ['c', 'HIDE THE BIRD'],
  ['c', 'ITS ON HIS SHOULDER'],
  { on: 'salty', says: 'Green. He repeats everything.' },
  ['c', 'nobody say anything'],
  ['c', 'he can HEAR it'],
  { on: 'salty', says: 'Is he with you? Good. Keep him.' },
  { look: 'left' },
  ['c', 'he RAN'],
  ['c', 'i have never seen a man run like that'],
]
const parcel: readonly Item[] = [
  { look: 'parcel' },
  { on: 'post', says: 'Good. Parcel for Nobody.' },
  ['c', 'ITS FOR NOBODY'],
  ['c', 'so its his'],
  { on: 'post', says: 'Sign here, Mr. Body.' },
  ['c', 'MR BODY'],
  ['c', 'whats in it whats in it'],
  { look: 'open' },
  ['c', 'its empty', 1.6],
  ['c', 'who sends nobody nothing'],
  ['c', 'nobody'],
]

export const door: Show = {
  asked: {
    from: 'DING DONG',
    text: 'somebody is at the door',
    t: 'line',
    does: 'shout back',
    seen: true,
    ready: 'nobody',
    choices: [
      { id: 'pizza', say: 'LEAVE IT AT THE DOOR', hears: 'leave outside pizza food hungry eat drop' },
      { id: 'olsen', say: "COMING! WHO IS IT", hears: 'who coming come open moment' },
      { id: 'nobody', say: "NOBODY'S HOME", hears: 'nobody home away gone out' },
    ],
  },
  script: [
    { look: 'ring' },
    OPENS,
    BEAT,
    ['c', 'door'],
    ['c', 'is that mine or his'],
    ['c1', 'my dog is at MY door'],
    ['c', 'mine too'],
    ['c', 'mine is barking at the speaker'],
    ['c1', 'there is nobody there. he looks so sad'],
    { look: 'ring again' },
    ['c', 'AGAIN'],
    ['c', 'is it pizza'],
    ['c', 'its never pizza'],
    { look: 'ring and ring' },
    ['c', 'they are leaning on it'],
    ['c', 'SAY SOMETHING'],
    ['c', 'he is pretending to be out. he is LIVE'],
    { ask: 'closes' },
  ],
  answers: {
    pizza: [
      { look: 'pizza' },
      { on: 'courier', says: 'All forty?' },
      ['c', 'FORTY WHAT'],
      { on: 'courier', says: 'Forty pizzas. It says: from chat.' },
      ['c', 'i ordered him one'],
      ['c', 'no I ordered him one'],
      ['c', 'WE ALL ORDERED HIM ONE'],
      ['c', 'who got pineapple'],
      { look: 'pizzas' },
      { on: 'courier', says: 'I left them at the door. I am also at the door.' },
      ['c', 'HE IS BEHIND THE PIZZAS'],
      ['c', 'EAT HIM FREE'],
    ],
    olsen: [{ look: 'olsen' }, { on: 'olsen', says: 'Mrs. Olsen. From the wall.' }, ['c', 'from the WHAT'], ...olsen],
    own: [{ look: 'olsen' }, { on: 'olsen', says: 'You need not shout. I heard {said} the first time.' }, ['c', 'who is that'], ...olsen],
    nobody: [{ owns: 'parrot', then: salty, else: parcel }],
    none: [
      { look: 'card' },
      { hush: 1.4 },
      ['c', 'they put a card under the door'],
      ['c', 'READ IT'],
      ['c', '"we could hear you"'],
      ['c', 'they were WATCHING'],
      ['c', 'its with the neighbor now'],
      ['mrs_olsen_4b', 'It is heavy. I am keeping it.'],
      ['c', 'who is that'],
    ],
  },
  later: {
    pizza: [['c', 'the pizzas are still out there'], ['c', 'so is he'], ['c', 'is he ok'], ['courier_carl', 'im eating my way to the stairs']],
    bird: [['old_salty', 'tell him good night'], ['c', 'who'], ['old_salty', 'the bird'], ['c', 'he said it back'], ['old_salty', 'he does that']],
    nobody: [['c', 'did nobody call about the parcel'], ['c', 'yes'], ['c', 'nobody called']],
    none: [['mrs_olsen_4b', 'I opened it. It is a doorbell.'], ['c', 'KEEP IT']],
    else: [['mrs_olsen_4b', 'Oh. That was loud. Wait for it.'], ['c', 'WAIT FOR WHAT'], ['mrs_olsen_4b', 'There.']],
  },
  morning: {
    pizza: [['c', 'cold pizza for breakfast'], ['c', '31 left'], ['courier_carl', 'good morning. i can see the lift']],
    bird: [['old_salty', 'good morning. i slept'], ['c', 'and'], ['old_salty', 'first time in eleven years']],
    nobody: [['c', 'who sent nobody a parcel'], ['c', 'thats the saddest question i ever heard'], ['c', 'nobody cares'], ['c', 'exactly']],
    else: [['mrs_olsen_4b', 'He is up. He cannot find the other sock.'], ['c', 'GOOD MORNING MRS OLSEN'], ['mrs_olsen_4b', 'Found it.']],
  },
}

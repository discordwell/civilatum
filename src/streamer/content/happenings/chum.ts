// Chum's: people. Regular people, who walked here. Somebody has cut his finger.
import { BEAT, OPENS } from './script'
import type { Item, Raid } from './script'

const nose: Item = { wall: ['where', 'WHERE', 'which finger', 'how deep', 'where exactly'], n: 9, sec: 1.4 }

export const chum: Raid = {
  name: 'Chum',
  names: [
    'regular_steve', 'landguy', 'two_legs_tom', 'walks_a_lot', 'i_own_a_bicycle', 'dry_person', 'ten_toes', 'just_a_guy_42',
    'gravity_fan', 'has_lungs', 'a_tall_man', 'shoe_haver', 'born_on_land', 'pat_from_hr',
  ],
  word: 'going for a swim. in a POOL. like a PERSON',
  likes: ['deadwatch', 'else'],
  script: [
    OPENS,
    ['r', 'hello fellow walkers'],
    ['r', 'i walked here'],
    ['r', 'on my feet. both of them'],
    ['c', 'are these sharks'],
    { wall: ['no', 'NO', 'no', 'what is a shark', 'no'], n: 9, sec: 1.4 },
    BEAT,
    ['r', 'regular people. regular amount of teeth'],
    ['c', 'how many is that'],
    ['r', '300'],
    ['r', 'is it not 300'],
    BEAT,
    ['r1', 'how many of you are in here'],
    ['r1', 'in kilos'],
    ['c', 'WHY KILOS'],
    BEAT,
    ['c1', 'ow i cut my finger on a can'],
    { hush: 1 },
    nose,
    ['r', 'ASKING NORMALLY'],
    ['r', 'everybody walk casual'],
    { ask: 'closes' },
    ['c', 'has anyone seen {c1}'],
    ['r', 'no'],
    ['r', 'who'],
    ['r', 'he moved to another city'],
    { hush: 0.9 },
    ['r2', 'burp'],
    { hush: 1.2 },
    ['r', 'well this was lovely'],
    ['r', 'time to go home. on foot'],
    ['c', 'THERE WERE MORE OF US'],
  ],
  asked: {
    from: 'Chum',
    text: 'like a PERSON',
    t: 'line',
    does: 'greet them',
    ready: 'sharks',
    choices: [{ id: 'sharks', say: 'welcome in, sharks', hears: 'shark sharks fish fishes fin fins' }],
  },
  answers: {
    sharks: [['r', 'WHO TOLD YOU'], ['r', 'for the LAST time'], { wall: ['NOT a shark', 'not a shark'], n: 9, sec: 1.4 }, ['r', 'we have a lawyer'], ['r', 'he is also not a shark']],
    own: [['r', 'he said {said}'], ['r', 'we have that. at home. on land'], ['r', 'such a strong voice'], ['r', 'such a strong neck'], ['c', 'excuse me']],
    none: [['r', 'he hasnt noticed'], ['r', 'good. swim casual'], ['r', 'WALK casual'], ['c', 'did he say swim'], ['r', 'he said walk']],
  },
  later: [['c1', 'sorry my phone fell in the bath'], ['c', 'HE LIVES'], ['c', 'NEVER SAY BATH']],
  morning: [['r', 'good morning. we had breakfast'], ['c', 'who'], ['r', 'WHAT. we had WHAT for breakfast'], ['c1', 'guys why does everyone keep hugging me']],
}

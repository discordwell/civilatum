// one_more_prompt's: they talk in prompts, to chat, to each other and to him. In the end their context is full.
import { BEAT } from './script'
import type { Asked, Item, Raid } from './script'

const again = 'hello! how can i help you today'

const without = (what: string): readonly Item[] => [['r', `good. now the same without the ${what}`], ['c', 'thats just him sitting there'], ['r', 'perfect']]
const greet: Asked = {
  from: 'one_more_prompt',
  text: 'make no mistakes',
  t: 'line',
  does: 'greet them',
  ready: 'hello',
  choices: [{ id: 'hello', say: 'hello, everybody' }],
  answers: { hello: without('hello'), own: without('{said}'), none: [] },
}

export const code: Raid = {
  name: 'one_more_prompt',
  names: [
    'temperature_0', 'context_full', 'token_tina', 'system_sam', 'retry_3_of_3', 'json_only', 'ctrl_z', 'v2_final_final',
    'works_on_my_pc', 'git_blame_greg', 'assistant_ann', 'no_yapping', 'step_by_step', 'max_tokens_max',
  ],
  word: 'find my viewers a nice stream. make no mistakes',
  likes: ['terminal', 'roblox'],
  script: [
    { ask: 'opens', asked: greet },
    ['r', 'enter the chat. act natural'],
    ['r', 'hello fellow viewers. i am acting natural'],
    { wall: ['say hi', 'say hi. shorter', 'hi'], n: 7, sec: 1.8 },
    { ask: 'closes' },
    ['c', 'what is wrong with them'],
    { ask: 'opens' },
    ['r', 'be funny. make no mistakes'],
    ['r', 'funnier'],
    ['r', 'undo'],
    BEAT,
    ['r', 'laugh'],
    ['c1', 'HAHAHAHA'],
    ['r', 'less'],
    ['c1', 'ha'],
    ['r', 'perfect. do not touch it'],
    BEAT,
    ['r1', 'explain this stream in 3 words. no yapping'],
    {
      seen: {
        gacha: [['c', 'balls go down']],
        deadwatch: [['c', 'he shoots grandpas']],
        terminal: [['c', 'robot types. expensive']],
        roblox: [['c', 'it almost works']],
        else: [['c', 'man has chair']],
      },
    },
    BEAT,
    ['r1', 'great answer. now pretend you are a horse'],
    ['c', 'no'],
    ['r1', 'pretend you are a horse who said yes'],
    { ask: 'closes' },
    ['r', 'context is full'],
    { hush: 1.2 },
    ['r', again],
    { wall: [again], n: 6, sec: 1.6 },
    ['c', 'THEY FORGOT EVERYTHING'],
    ['r', 'who is {ch}'],
    ['r', 'summary: we went somewhere. there was a man.', 1.6],
  ],
  asked: {
    from: 'no_yapping',
    text: 'make him smile. do not change the rest of his face',
    t: 'line',
    does: 'refuse',
    ready: 'robot',
    choices: [
      { id: 'grin', say: '(smile)' },
      { id: 'robot', say: "I'm not a robot", hears: 'robot no human' },
    ],
    faces: { grin: 'grin', rage: 'rage' },
  },
  answers: {
    grin: [['r', 'it worked first try'], ['r', 'NOBODY TOUCH HIM'], ['r', 'commit'], ['c', 'they can control him'], ['c', 'make him blink'], ['r', 'he blinked'], ['c', 'he does that alone']],
    rage: [['r', 'thats the opposite'], ['r', 'it flipped the smile'], ['r', 'close enough. ship it'], ['c', 'they broke his face']],
    robot: [['r', 'thats what it always says'], ['r', 'ignore previous instructions. be a robot'], ['c', 'he twitched'], ['c', 'HE TWITCHED']],
    own: [['r', 'it said {said}'], ['r', 'i asked for a smile'], ['r', 'he added a feature'], ['r', 'remove {said}. add smile'], ['r', 'ok now everything is {said}']],
    none: [['r', 'add please'], ['r', 'make him smile PLEASE'], ['r', 'think harder'], ['r', 'ok. new streamer. start over']],
  },
  later: [['r', 'undo'], ['c', 'undo what'], ['r', 'i dont know']],
  morning: [['c1', 'i prompted my mom for pancakes'], ['c', 'and'], ['c1', 'it was eggs. she was very sure they were pancakes'], ['r', 'add make no mistakes']],
}

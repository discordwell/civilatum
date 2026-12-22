// The speech sense's test corpus, carried over from the measured prototype (.drafts/streamer/spikes/webspeech/
// corpus.js): 20 made-up viewer names of rising oddness, the sentences a streamer puts them in, and talk with no name.
// The tests, the part page and the bench (bench/measure.mjs, whose recording reads these lines) all use it.
import type { SpokenName } from './types'

export interface CorpusName extends SpokenName {
  /** 1: plain words. 2: decorated or leet. 3: made up. 4: hard to guess how to say. */
  readonly tier: 1 | 2 | 3 | 4
}

export const NAMES: readonly CorpusName[] = [
  { id: 'dave', display: 'Dave', say: 'Dave', tier: 1 },
  { id: 'taco', display: 'TacoTuesday', say: 'Taco Tuesday', tier: 1 },
  { id: 'panda', display: 'SleepyPanda', say: 'Sleepy Panda', tier: 1 },
  { id: 'nate', display: 'NoodleArmNate', say: 'Noodle Arm Nate', tier: 1 },
  { id: 'crunch', display: 'CaptainCrunchwrap', say: 'Captain Crunchwrap', tier: 1 },
  { id: 'shadow', display: 'xX_Shadow_Xx', say: 'Shadow', tier: 2, ordinaryWord: true },
  { id: 'glitch', display: 'Gl1tchW1zard', say: 'Glitch Wizard', tier: 2 },
  { id: 'noob', display: 'n00bslayer69', say: 'noob slayer sixty nine', tier: 2 },
  { id: 'frost', display: 'FrostByte_7', say: 'Frostbyte', tier: 2 },
  { id: 'fries', display: 'L0rdOfTheFries', say: 'Lord of the Fries', tier: 2 },
  { id: 'zyx', display: 'Zyxquin', say: 'Zix Quinn', tier: 3 },
  { id: 'brrr', display: 'Brrrtholomew', say: 'Burrtholomew', tier: 3, aliases: ['bartholomew'] },
  { id: 'kwaz', display: 'Kwazzlebop', say: 'Kwazzlebop', tier: 3, aliases: ['kwazzle bop'] },
  { id: 'vex', display: 'Vexxaroth', say: 'Vexaroth', tier: 3, aliases: ['vex a roth'] },
  { id: 'pyrr', display: 'Pyrrhicvictoria', say: 'Pyrrhic Victoria', tier: 3, aliases: ['peer ick victoria'] },
  { id: 'qwer', display: 'qwertyuiop', say: 'qwerty u i o p', tier: 4, aliases: ['qwerty'] },
  { id: 'nono', display: 'Ñoño_Ramírez', say: 'Nyonyo Ramirez', tier: 4,
    aliases: ['nyo nyo ramirez', 'nono ramirez'] },
  { id: 'xiao', display: 'Xiaolongbaobao', say: 'Shao long bao bao', tier: 4, aliases: ['xiao long bao'] },
  { id: 'omega', display: 'OmegaLUL_Larry', say: 'Omega lul Larry', tier: 4, aliases: ['omega lol larry'] },
  { id: 'thicc', display: 'ThiccSandwichEnergy', say: 'thick sandwich energy', tier: 4 },
]

/** Shout-out sentences around a name: [before, after]. The name lands at the start, middle and end. */
export const TEMPLATES: readonly (readonly [string, string])[] = [
  ['yo shout out to', 'thank you for the sub'],
  ['', 'appreciate you man, welcome in'],
  ['thanks for the five gifted', ''],
  ["what's up", 'how are you doing'],
  ['big love to', 'for the raid'],
]

/** Talk with no viewer name in it, with the topic it is about (null: none). Some carry words close to a name. */
export const TALK: readonly { readonly topic: string | null; readonly text: string }[] = [
  { topic: 'gacha', text: 'okay one more spin on the gacha, I need that legendary' },
  { topic: 'gacha', text: 'the jackpot odds on this banner are actually criminal' },
  { topic: 'gacha', text: 'I just pulled three rares in a row, lets go' },
  { topic: 'gacha', text: 'Gacha Gamblor is eating all my coins right now' },
  { topic: 'gacha', text: 'we spin until we win, that is the rule' },
  { topic: 'vibecoding', text: 'Claude, make the cars drive faster and fix the bug on the island' },
  { topic: 'vibecoding', text: 'the agents are building the map, let me check the terminal' },
  { topic: 'vibecoding', text: 'this prompt is way too long, let me rewrite it' },
  { topic: 'vibecoding', text: 'why does the Roblox script keep crashing' },
  { topic: 'vibecoding', text: 'spin up another swarm for the graphics' },
  { topic: 'deadwatch', text: 'headshot, did you see that headshot' },
  { topic: 'deadwatch', text: 'reload, reload, he is right behind me' },
  { topic: 'deadwatch', text: 'I am peeking the sniper on the left side of the map' },
  { topic: 'deadwatch', text: 'Deadwatch is so back, three kills already' },
  { topic: 'deadwatch', text: 'my aim is actually cooked today' },
  { topic: 'chat', text: 'chat, are you guys even watching right now' },
  { topic: 'chat', text: 'thank you for the donation, appreciate it' },
  { topic: 'chat', text: 'we are getting raided, welcome in everybody' },
  { topic: 'chat', text: 'mods, can you ban that guy please' },
  { topic: 'chat', text: 'thanks for all the gifted subs, chat is insane today' },
  { topic: null, text: 'I am so sleepy, I need a coffee' },
  { topic: null, text: 'it is taco night later, I am starving' },
  { topic: null, text: 'lord of the rings is the best movie ever' },
  { topic: null, text: 'there is a weird shadow on my camera' },
  { topic: null, text: 'my arm is sore from the gym yesterday' },
  { topic: null, text: 'the weather is actually so nice outside' },
  { topic: null, text: 'I do not know what to eat for dinner tonight' },
  { topic: null, text: 'my mom called me earlier, she says hi' },
]

// Day 1, before the stream: who is early, and what they say while the streamer sets up. A conversation, one line after
// another, so that reading along is worth it; the ones with a cue come when they have something to answer. And what the
// Say box offers for the two names of the lessons. Nobody mentions code all day (user, 2026-12-22).

import type { ByMood } from './chat'

/** Who says it, and what. */
export type Early = readonly [from: string, text: string]

export const WAITING_CHAT: readonly Early[] = [
  ['cereal_first', 'first'],
  ['fivegifted', 'first'],
  ['cereal_first', 'look at my name'],
  ['lurker9000', 'is it on'],
  ['pointless_paul', 'hes late'],
  ['firsttimechatter_', 'what does he do'],
  ['pointless_paul', 'hes late. thats the show'],
  ['okayholdon', 'pizza is at the door. nobody start'],
  ['juicebox_jim', 'START'],
  ['okayholdon', 'jim'],
  ['hr_department', 'watching this at work'],
  ['boardmeeting', 'same'],
  ['hr_department', 'we are in the same meeting'],
  ['grandmasseatbelt', 'how do I make it louder'],
  ['sleepyclanker', 'he is not on yet grandma'],
  ['grandmasseatbelt', 'I like him already'],
  ['tilted_tony', 'FASTER'],
  ['lurker9000', 'is it on now'],
  ['drizzle_dan', 'my wife thinks this is a podcast'],
  ['fogwallfan', 'I turned the big light off for this'],
  ['waffles4dinner', 'modCheck'],
  ['quebec_lurker', 'one more minute and I start liking my family'],
  ['okayholdon', 'ok pizza is here. he can start'],
  ['juicebox_jim', 'what did you get'],
  ['okayholdon', 'pineapple'],
  ['juicebox_jim', 'Cooked'],
  ['deadwatch_andy', 'I told work my train is late'],
  ['pinchingpennies', 'I drive that train. it was early'],
  ['velvetpancake', 'I can hear him breathing'],
  ['nottheTV', 'that is me sorry'],
  ['beanbag_ben', 'chat what if WE are the stream'],
  ['lurker9000', 'then is it on'],
  ['prairiedog9', 'ResidentSleeper'],
  ['hr_department', 'they asked me a question. I said yes'],
  ['boardmeeting', 'you are in charge of the project now'],
  ['hr_department', 'WHAT project'],
  ['gumdrop_gary', 'he is choosing an outfit'],
  ['snowcone_sam', 'take your time king'],
  ['tilted_tony', 'do NOT take your time'],
  ['grandmasseatbelt', 'has he eaten'],
  ['pointless_paul', 'at this point he lives in the menu'],
  ['cereal_first', 'still first btw'],
]

/** Somebody hears him, before the stream has begun: him typing, or a voice he tries. */
export const WAITING_HEARD: readonly Early[] = [
  ['lurker9000', 'IT SPEAKS'],
  ['headshot_hank', 'who said that'],
  ['tts_enjoyer', 'say it again'],
  ['velvetpancake', 'that is not the voice I imagined'],
  ['sleepyclanker', 'my dog left the room'],
  ['tts_enjoyer', 'read my username next'],
  ['parkinglotpro', 'hes testing it on us'],
  ['tts_enjoyer', 'I could listen to this for four minutes'],
]
/** The same, in capitals. */
export const WAITING_YELLED: readonly Early[] = [
  ['pixelpaws', 'MY HEADPHONES'],
  ['grandmasseatbelt', 'thank you dear that is loud enough'],
  ['smoothtransition', 'MONKA'],
  ['roofrack', 'the neighbours are subscribed now'],
]

/** What they see when he tries on somebody new (senses/vtuber/cast.ts), and his own face. */
export const WAITING_SEES: Readonly<Record<string, readonly Early[]>> = {
  miso: [['gachagremlin', 'the cat is back'], ['jam_session', 'cat stream waga']],
  lagsalot: [['lagspike_larry', 'a knight. finally some respect'], ['moonbootz', 'is he frozen or is that him']],
  gary: [['waffles4dinner', 'POTATO'], ['hr_department', 'that is my actual boss']],
  chum: [['coverpeeker', 'SHARK'], ['duct_tape_dave', 'who gave the shark a headset']],
  bigTony: [['notadev_', 'the PIGEON'], ['sandwichstack', 'he owes that pigeon money']],
  telly: [['nottheTV', 'not me'], ['popcorn_enjoyer', 'put on channel 4']],
  webcam: [['readmydono', 'he has a FACE'], ['donogoblin', 'I was told there would be a cat']],
}

const NAME_LINES = [
  'say it', 'SAY IT', 'say the name', 'SAY THE NAME', 'read it', 'READ IT', 'one word. you can do this', 'use the mouth',
  'he forgot how to read', 'do me next', 'imagine paying for this', 'the whole game stopped for this', 'HUH', 'modCheck',
  'modCheck', 'PaceMan', 'ResidentSleeper', 'it is right there', 'sound it out', 'Concerned',
]
/** The game stands still until he has said a name, and chat has only that on its mind. */
export const NAME_CHAT: ByMood = { leaving: NAME_LINES, bored: NAME_LINES, fine: NAME_LINES, hyped: NAME_LINES }

const EASE_LINES = [
  'here we go', 'LETS GO', 'ok this is it', 'sitting down for this', 'ok phone away', 'volume up', 'nobody talk to me now',
  'I have a good feeling', 'quiet everybody', 'deep breath', 'snacks are ready', 'this is the good part', 'lock in',
  'my cat is watching too', '{chemote}L', 'W', 'Clap', 'waga', 'dancin', 'PagMan',
]
/** The game is about to be his, or has only just been: nobody hurries somebody who cannot play yet. */
export const EASE_CHAT: ByMood = { leaving: EASE_LINES, bored: EASE_LINES, fine: EASE_LINES, hyped: EASE_LINES }

/** What the Say box offers for the name of each lesson: at most 60 characters with the longest name in it. */
export const LESSON_SAY = {
  superchat: '{name}! FIVE HUNDRED DOLLARS?!',
  subscriber: '{name}, five years? go outside. I love you',
} as const

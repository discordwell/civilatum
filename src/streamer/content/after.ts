// What is said once his game is out and he goes on (sim/afterwards.ts): chat about the finished game, about its page in the shop and about whoever lies in a
// deck chair; what they ask him; what a guest says; the title of his stream and the nights. How chat is written: content/chat.ts. In these days it is proud of
// him, spoiled, and as rude as ever. Whatever elsewhere speaks of making it is silent (sim/systems/chat/needs.ts `ofMaking`), and nothing here does.
// Pure data: no imports but types, so the sim may read it (sim/purity.test.ts).
import type { AskDef } from './asks'
import type { ByMood, MomentChat } from './chat'

/** With his hands on it. It is what they came for, and they all have it at home. */
const HYPED: readonly string[] = [
  'I HAVE THIS AT HOME', 'thats my game too', 'LOOK AT HIM GO', 'my mom has this now', 'he is so small i cant', 'THE MOUSE THE MOUSE', 'THE HELMET', 'WW MOUSE',
  'i have more hats than him', 'i am better at his own game than him', 'EVERYBODY IS PLAYING THIS', 'this looks expensive', 'GO LITTLE GUY', 'NAHH THE WOBBLE',
  'hes so good when he isnt talking', 'Cinema', 'PagMan', 'OOOO', 'WICKED', 'EZ',
]
const FINE: readonly string[] = [
  'i got further than this', 'thats not how i do it', 'go left', 'go left i know something', 'my uncle is stuck there', 'he plays like somebody gave it to him',
  'my brother has all the hats', 'stop i want to look at the grass', 'i paid for this and im watching it for free', 'who is better him or my sister',
  'i did this part with my feet', 'go back there was a hat', 'that hill took me a whole sunday', 'squeak', 'SQUEAK', 'the cheese sounds expensive', 'say hi to greg',
  'dont fall dont fall', 'he always falls there', 'ive seen him fall so often im not even looking', 'my screensaver is moving', 'he went past the good bit',
  'pay attention {ch} the mouse is trying', 'the mouse has better posture than all of us', 'mhm', 'Clueless', 'LO',
]
/** It drives itself on the stream. */
const WATCHED: readonly string[] = [
  'PLAY IT', 'play it', 'is he even playing', 'the mouse is doing fine without u', 'thats the mouse. where are u', 'he made it and he wont touch it',
  'let the professional do it', 'the mouse is better when he isnt there', 'give me the keyboard', 'millionaire wont press W', 'press W {ch}', 'its one key',
  'i have this open twice now', 'the mouse deserves a break', 'who is steering', 'MONKA', 'Waiting', 'modCheck',
]
const PLAYED_OUT: readonly string[] = ['yes its pretty', 'we know the mouse', 'do the one where u fall', 'im going to play it myself', 'mine is already further', 'i can see my own from here', 'Bedge', 'PaceMan']
const OFF_TO_PLAY: readonly string[] = ['im off to play it', 'bye the mouse needs me', 'he can keep the cheese', 'mine is waiting', 'o7', 'Aware']

export const AFTER_GAME: ByMood = { hyped: [...HYPED, ...FINE], fine: [...FINE, ...HYPED.slice(0, 6)], bored: [...PLAYED_OUT, ...FINE.slice(0, 8)], leaving: OFF_TO_PLAY }
export const AFTER_WATCHED: ByMood = { hyped: WATCHED, fine: WATCHED, bored: [...WATCHED, ...PLAYED_OUT], leaving: OFF_TO_PLAY }

/** The alp, the first time they see it, and at its end. */
export const ALP_FIRST: readonly string[] = [
  'WHERE ARE WE', 'THE CLOUDS', 'is that the same mouse', 'NAHH LOOK AT IT', 'thats a hen', 'THAT IS A HEN', 'the hen is HUGE', 'its so pretty shut up', 'who painted this',
  'i want to live there', 'no hes just small', 'i can smell the grass', 'Cinema', 'PagMan', 'OOOO', 'everybody be quiet',
]
/** He has jumped as the tab of the wax came round: there is no gap in this cheese, and nothing thunks. */
export const ALP_SLAP = {
  warm: ['OOOO', 'IT FLIES', 'WHAT A JUMP', 'AIR CHEESE', 'BIG AIR', 'HE JUMPED ON THE SLAP', 'perfect slap', 'slap. slap. SLAP', 'mouse in space', 'LOOK HOW HIGH', 'a hen just looked up', 'he can see his house', 'the wax held', 'tell my wife i saw this'],
  cold: ['OOOO', 'nice jump', 'ok that was high', 'high. ok', 'fine. slap', 'i heard it', 'he jumped. the cheese jumped'],
} as const
export const ALP_GOAL: readonly string[] = ['ALL OF THEM', 'the whole mountain is ringing', 'my dog left the room', 'WW MOUSE', 'im on a bus and im crying', 'he did it', 'Cinema', 'DING']

/** The shop's page is on the stream. */
export const SHOP_CHAT: ByMood = (() => {
  const all = [
    'READ MINE', 'read mine', 'i wrote one', 'mine is the good one', 'who gave it a thumbs down', 'who is allergic', 'that one is my dad', 'overwhelmingly LO',
    'scroll up', 'hes reading his own reviews', 'no shame', 'read the one about the soup', 'i have 300 hours and im proud', 'i have 400', 'go outside', 'no', 'read it in a voice',
    'the numbers are moving', 'he is looking at the numbers', 'one of those is me', 'mhm', 'hesRight', 'LOL',
  ]
  return { hyped: all, fine: all, bored: [...all, 'back to the mouse', 'yes u are popular', 'ok we get it'], leaving: ['show us the mouse', 'we know what it says we wrote it', 'o7', 'Aware'] }
})()

/** Claude is, in his deck chair. */
export const CHAIR_CHAT: ByMood = (() => {
  const all = [
    'who is that', 'LEAVE HIM ALONE', 'he is off duty', 'he has a DRINK', 'he earned it', 'i want that chair', 'he isnt doing anything', 'look at his little feet', 'let him sleep',
    'is he getting paid for this', 'he looks so happy', 'ask him something', 'same', 'thats me on sunday', 'does he ever turn over', 'wrong side is getting done', 'HUH', 'Bedge', 'LOL',
  ]
  return { hyped: all, fine: all, bored: [...all, 'hes lying down. now what', 'we are watching a nap'], leaving: ['nap stream', 'im going to lie down too', 'o7', 'Bedge'] }
})()

/** Whatever is on. */
export const AFTER_ANYTIME: readonly string[] = [
  'i was here when it was a cube', // (user's lead, 2026-12-31)
  'i was here when it was a floor', 'i was here before the mouse', 'nobody at work believes that i know him', 'he was on the news and he looked like THAT',
  'rich and still in that chair', 'u can afford a better mic now', 'buy us something', 'where is our cut', 'we helped', 'WE did this', 'i typed FASTER for days. youre welcome',
  'now what', 'is this ur job now', 'he could just stop and he is still here', 'my teacher has the mouse on her bag', 'theres a kid on my bus with the helmet', 'somebody got it tattooed',
  'it was me i got it tattooed', 'all that money and that hair', 'remember when nobody was here', 'do u even need us', 'he still doesnt know my name', 'his mom wrote a review',
  'my cat is called greg now', 'somebody in here bought it 4 times', 'he owes me a hat', 'dont get weird now that ur rich', 'he got weird', 'he was always weird', 'eat something {ch}',
  'my grandpa plays it in the bath', 'im on hour 90 pray for me', 'the mouse has more fans than him', 'my boss asked for a hint', 'im telling my kids i was here',
  'i liked him before it was cool', 'it was never cool',
]

/** The morning after his game came out, and the ones after that. */
export const AFTER_FIRST_MORNING: readonly string[] = [
  'HE IS BACK', 'he came BACK', 'why is he here', 'u won. go home', 'i thought it was over', 'so what do we do now', 'did he sleep', 'he has the same shirt on', 'MILLIONAIRE STREAM',
  'good morning but only to the mouse', 'i didnt sleep i was playing', 'he could be on a boat', 'WW CHAT WE DID IT',
]
export const AFTER_MORNING: readonly string[] = [
  'did the mouse sleep', 'how rich did he get over night', 'i played it until just now. hi', 'my eyes are round', 'still number one', 'same chair. new money', 'he slept??', 'im early', 'DAY {day} LETS GO',
]

/** A round number has gone by, {n} of them. */
export const SOLD_CHAT: Readonly<Record<'copies' | 'reviews', MomentChat>> = {
  copies: {
    warm: ['{n} COPIES', '{n}', '{n} PEOPLE HAVE THE MOUSE', 'thats more people than my country', 'thats a lot of mice', 'buy a boat', 'buy ME a boat', 'i bought two of those', 'one of those is me', 'we want a cut', 'WW', 'OOOO', 'PagMan'],
    cold: ['{n} copies. ok', 'u can stop now', 'buy a new chair', 'mhm', 'W'],
  },
  reviews: {
    warm: ['{n} REVIEWS', '{n}', 'who has time to write', 'and nobody said anything useful', 'read all of them', 'i can spell overwhelmingly now', 'mine is in there', 'OVERWHELMINGLY', 'WW', 'OOOO'],
    cold: ['{n} reviews and not one is mine', 'nobody read them', 'mhm', 'W'],
  },
}

/** A bell on the alp. */
export const BELL_CHAT: MomentChat = {
  warm: ['DING', 'THE BELL', 'DING DONG', 'the mountain said it back', 'thats a good one', 'ring it again', 'my dog is barking', 'how many are there', 'i felt that in my teeth', 'goosebumps and im in a bus', 'WW BELL', 'OOOO', 'Cinema'],
  cold: ['ding i guess', 'a bell. ok', 'my dog hates this', 'W'],
}

/** What he calls out over it (T). */
export const AFTER_CALLOUTS: readonly string[] = [
  'LOOK AT THE MOUSE CHAT', 'GO GO GO GO GO', 'STAY ON THE CHEESE', 'NO NO NO NO NO', 'lean lean LEAN', 'okay okay okay OKAY', 'I made this chat. ME', 'clip that. CLIP THAT',
  'he is FINE. he is fine', 'nobody saw that. NOBODY', 'look how SMALL he is', 'I know a way. WATCH', 'who put that there. WHO',
]

/** {day} is the stream day. */
export const AFTER_TITLES: readonly string[] = [
  '🧀LIVE🧀BIG CHEESE🧀I MADE THIS🧀DAY {day}🧀PULL UP🧀',
  '🐭LIVE🐭THE MOUSE🐭HE IS FINE🐭DAY {day}🐭COME SIT DOWN🐭',
  '👍LIVE👍OVERWHELMINGLY👍POSITIVE👍DAY {day}👍READ THEM👍',
  '🐂LIVE🐂GREG IS HERE🐂GACHA🐂NO PLANS🐂DAY {day}🐂PULL UP🐂',
]

/** What they ask him about it. Three answers to each, as in content/asks.ts. */
export const AFTER_QUESTIONS: readonly AskDef[] = [
  {
    text: 'are u rich now', keys: 'rich money yes no poor',
    honest: ['I bought a second spoon', 'look at him. two spoons'],
    bluff: ['I was always rich. in friends', 'so its new'],
    misheard: ['am I Rich? no. Rich moved out in may', 'who is rich', 'rich moved out in may'],
  },
  {
    text: 'what do u do all day now', keys: 'this nothing play day',
    honest: ['this', 'me too'],
    bluff: ['meetings. very big meetings', 'u are in a hoodie'],
    misheard: ['what do I CHEW all day? gum. the same one', 'DO. wait the same one', 'the same gum all day'],
  },
  {
    text: 'whos better u or the mouse', keys: 'me mouse better him',
    honest: ['the mouse. look at him sit', 'he does sit nice'],
    bluff: ['me. I can open jars', 'he could if he wanted'],
    misheard: ["who's bitter? the coffee. I'm fine", 'are u tho', 'the coffee is bitter. he is fine'],
  },
  {
    text: 'did u read my review', keys: 'read review yes no all',
    honest: ['I read all of them. hi', 'WHICH ONE IS MINE THEN'],
    bluff: ['it changed me', 'it said ok'],
    misheard: ['did I feed your nephew? he said he had eaten', 'he always says that', 'he said he had eaten'],
  },
  {
    text: 'can u sign my cheese', keys: 'sign cheese yes no pen',
    honest: ['bring it. it has to be cold', 'its in my bed'],
    bluff: ['I only sign big ones', 'its as big as me'],
    misheard: ['sign your knees? ok. one word each', 'CHEESE. but ok', 'one word on each knee'],
  },
  {
    text: 'why does he wear a helmet', keys: 'helmet head safe fall',
    honest: ['he has seen how I play', 'smart mouse'],
    bluff: ['it came with the head', 'makes sense actually'],
    misheard: ["why does he share an omelette? he's generous", 'HELMET. but i believe it', 'he is generous with the omelette'],
  },
  {
    text: 'can the ox do anything', keys: 'ox greg chew yes no',
    honest: ['he can chew', 'thats something'],
    bluff: ['he is saving it', 'for WHAT'],
    misheard: ['can the SOCKS do anything? they keep the feet in', 'thats true', 'the socks keep the feet in'],
  },
  {
    text: 'will there be a second one', keys: 'second two no yes',
    honest: ['a second what', 'ok he is not ready'],
    bluff: ['there are two already. look again', 'im looking'],
    misheard: ['a second bun? I would not say no', 'u never do', 'he would not say no to a second bun'],
  },
  {
    text: 'do u still talk to us now that ur famous', keys: 'talk famous yes who',
    honest: ['what was the question', 'wow'],
    bluff: ['who said that', 'WOW'],
    misheard: ["now that I'm fangless? I have all my teeth. look", 'FAMOUS. nice teeth', 'he has all his teeth'],
  },
  {
    text: 'whats it like now that its finished', keys: 'quiet good strange finished',
    honest: ["it's quiet. I don't like it", 'turn the music up'],
    bluff: ["I'm never finished. I'm medium", 'go lie down'],
    misheard: ["what's it like in Finnish? very long words", 'say one', 'very long words'],
  },
  {
    text: 'can i call my son after the mouse', keys: 'son name mouse yes no',
    honest: ["he's called the mouse", 'then the mouse it is'],
    bluff: ['I asked him. he is honored', 'tell him thanks'],
    misheard: ["call the SUN? it has a name. it's the sun", 'my SON', 'it has a name. its the sun'],
  },
  {
    text: 'how many hats does he have', keys: 'hats many one all',
    honest: ['more than me', 'u have one and its on backwards'],
    bluff: ['all of them', 'i have one of them'],
    misheard: ['how many CATS? none. and if you see one, no', 'what does that mean', 'if you see one, no'],
  },
]

/** What they shout while something else is on: they have come for the mouse. */
export const AFTER_DEMANDS: readonly AskDef[] = [
  {
    text: 'PUT THE MOUSE ON', keys: 'mouse later soon minute',
    honest: ['in a minute. he is asleep', 'then WAKE him'],
    bluff: ['he is on. look closer', 'that is a different animal'],
    misheard: ["put the HOUSE on? it's a rental", 'MOUSE. ...ok', 'its a rental'],
  },
  {
    text: 'where is the mouse', keys: 'mouse here soon under',
    honest: ['under this window', 'i can hear him'],
    bluff: ['on a boat', 'he hates boats'],
    misheard: ['where is the MOOSE? canada. mostly', 'MOUSE', 'canada mostly'],
  },
  {
    text: 'PLAY THE GOOD ONE', keys: 'good one soon later',
    honest: ['soon. this one has my money', 'then leave it there'],
    bluff: ['they are all good', 'one is gooder'],
    misheard: ['play the WOOD one? the flute? not since school', 'GOOD. but wow', 'not since school'],
  },
  {
    text: 'mouse??', keys: 'mouse yes soon no',
    honest: ['yes. soon', 'mouse'],
    bluff: ['bless you', 'mouse.'],
    misheard: ['house? two rooms and a balcony', 'mouse', 'two rooms and a balcony'],
  },
]

/** The night's one line, where nothing bigger defined the day (ui/screens/SummaryScreen.tsx): one after the other. {copies} sold that day. */
export const AFTER_NIGHTS: readonly string[] = [
  '{copies} people bought a mouse today. You were in a chair.',
  'Nothing was made today. It went very well.',
  'You played your own game for money. So did everybody else, the other way round.',
  'A normal day. {copies} strangers have your mouse now.',
  'Claude has turned over once.',
  'Chat came, chat stayed. The ox did not move either.',
]
/** And where one of these did. */
export const AFTER_NIGHT_OF = {
  died: 'Chat left. The mouse stayed on.',
  guests: '{guest} dropped by. Nobody asked them for anything.',
} as const

/** The clip of the day, by the day: what has no other name, and where he came to in his game. */
export const AFTER_CLIPS: Readonly<Record<string, readonly string[]>> = {
  wow: ['Whatever that was', 'You had to be there', 'Nobody can explain it', 'That, again'],
  place: ['He went to look at something', 'A walk', 'He knows a place', 'The long way round'],
}

/** At the foot of the night's slip. */
export const AFTER_FOOTERS: readonly string[] = ['NO REFUNDS ON CHEESE', "IT'S A WRITE-OFF", 'THE MOUSE THANKS YOU', 'DO NOT EAT THE WAX', 'SEE YOU TOMORROW AT 12 PM']

// ---------- guests ----------

/**
 * Whoever comes in these days asks about what he sees, and says nothing of his own (user, 2026-12-15: "A guest may say a line the research shows that person
 * said on the call, and otherwise only neutral talk about the player's game"). So these are for any of them, and go on from one visit to the next.
 */
export interface NeutralLine {
  readonly id: string
  readonly text: string
  readonly keywords: string
  readonly replies: readonly [honest: string, bluff: string, misheard: string]
  readonly quote: string
  readonly chat: readonly string[]
}
export const NEUTRAL_LINES: readonly NeutralLine[] = [
  { id: 'jump', text: 'how do you jump?', keywords: 'jump space hold', replies: ['hold Space. let go. hope', 'you ask him nicely', 'how do I dump? not on stream'], quote: 'not on stream', chat: ['SPACE', 'its the big key', 'we all know this one'] },
  { id: 'ox', text: "what's the ox called?", keywords: 'greg ox called', replies: ['Greg. he is an ox', 'he never told us', 'the box? we never named the box'], quote: 'we never named the box', chat: ['GREG', 'thats GREG', 'he doesnt know greg??'] },
  { id: 'hats', text: 'how many hats are there?', keywords: 'hats hat many', replies: ['more than he has. less than he wants', 'one for each day I was late', 'how many cats? officially none'], quote: 'officially none', chat: ['i have all of them', 'he does not', 'count them'] },
  { id: 'where', text: 'where are we going?', keywords: 'going up down there', replies: ['down. we always go down', 'up. watch this', 'where are we towing? nobody parked here'], quote: 'nobody parked here', chat: ['DOWN', 'he has no idea', 'we never know'] },
  { id: 'letgo', text: 'what happens if you let go of everything?', keywords: 'nothing falls feet go', replies: ['he finds his feet. I do not', 'then the stream is over', 'let go of Everett? I never held Everett'], quote: 'i never held everett', chat: ['do it', 'DO IT', 'who is everett'] },
  { id: 'lean', text: 'is he supposed to lean that much?', keywords: 'lean yes good', replies: ['he leans. I lean. everybody leans', 'that is the good lean', 'to CLEAN that much? he is a tidy mouse'], quote: 'he is a tidy mouse', chat: ['im leaning too', 'the whole bus is leaning', 'LEAN'] },
  { id: 'try', text: 'can i try?', keywords: 'try no yes keyboard', replies: ['there is one keyboard and I am holding it', 'you would be better. so no', 'can you FRY? it is cheese. it would melt'], quote: 'it would melt', chat: ['LET THEM TRY', 'he will never let go of it', 'share {ch}'] },
  { id: 'sound', text: "what's that sound?", keywords: 'sound slap wax chair', replies: ['the wax. it slaps once a turn', 'that is my chair', "what's that POUND? two dollars, about"], quote: 'two dollars about', chat: ['it SLAPS', 'its his chair', 'slap'] },
  { id: 'after', text: 'what do you do after this?', keywords: 'this sleep after', replies: ['this', 'sleep. for business reasons', 'after Chris? nobody comes after Chris'], quote: 'nobody comes after chris', chat: ['this', 'he does this', 'more this'] },
  { id: 'name', text: 'does he have a name?', keywords: 'name mouse yes', replies: ['yes. the mouse', 'several. none on paper', 'does he have a GAME? he is IN it'], quote: 'he is in it', chat: ['its the mouse', 'steve', 'HIS NAME IS THE MOUSE'] },
  { id: 'chat', text: 'what does chat think?', keywords: 'chat thinks faster', replies: ['chat thinks FASTER', 'chat does not think. look', 'what does Kat drink? tea. with three sugars'], quote: 'tea with three sugars', chat: ['FASTER', 'we think hes loud', 'mhm'] },
  { id: 'today', text: 'how long have you been at it today?', keywords: 'noon long hours', replies: ['since noon. it opens at noon', 'I just sat down. ask nobody', 'a bat? no. a mouse. look at the ears'], quote: 'look at the ears', chat: ['since NOON', 'he never leaves', 'too long'] },
  { id: 'view', text: 'show us the view.', keywords: 'view look show', replies: ['look. LOOK. okay back to falling', 'I am the view', 'show you the FEW? that is all of us. we are few'], quote: 'we are few', chat: ['OOOO', 'he is not the view', 'the view is great'] },
  { id: 'deckchair', text: 'who is that in the deck chair?', keywords: 'chair claude him', replies: ['he is on a break. a long one', 'my lawyer', 'in the HEN chair? the hens have no chairs'], quote: 'the hens have no chairs', chat: ['leave him alone', 'he EARNED it', 'thats the little guy'] },
]
export const NEUTRAL_BYE = { id: 'out-bye', text: 'i have to go. bye chat', chat: ['bye', 'o7', 'come back tomorrow'] } as const

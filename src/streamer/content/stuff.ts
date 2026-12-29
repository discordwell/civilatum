// What he can buy for the stream: a thing comes by itself, on trial, does what it does, and he keeps it or he does not. Its
// name on the till slip and its price, and what chat says of it. The drawings are senses/stuff, the rules sim/systems/stuff.
//
// {said} and {SAID} in a line are the bird's words, which only the page knows (sim/systems/stuff/bird.ts).

/** In the order they are first offered. The horse comes early: it is what one saves for. */
export const STUFF_IDS = ['parrot', 'hat', 'violin', 'gong', 'fish', 'horse', 'sign', 'lamp', 'cardboard', 'fog'] as const
export type StuffId = (typeof STUFF_IDS)[number]

export interface Good {
  /** As a till prints it. */
  name: string
  price: number
  /** Chat when it comes, when he keeps it, and when he lets it go. */
  came: readonly string[]
  kept: readonly string[]
  gone: readonly string[]
}

export const GOODS: Record<StuffId, Good> = {
  parrot: {
    name: 'PARROT',
    price: 3_500,
    came: ['BIRD', 'is that a bird', 'THERES A BIRD ON HIM', 'nobody move', 'whose bird is that', 'why is it looking at him like that', 'it lives there now'],
    kept: ['HE KEPT THE BIRD', 'W BIRD', 'the bird is staying', 'he will never finish a sentence again', 'best money he ever spent', 'BIRD BIRD BIRD', 'does the bird take questions'],
    gone: ['the bird called him cheap', 'LMAO CHEAP', 'he lost the bird', 'even the bird left', 'come back bird', 'the bird has standards'],
  },
  hat: {
    name: 'PROPELLER HAT',
    price: 5_000,
    came: ['the hat', 'does it spin', 'IT SPINS', 'who let him have a hat', 'he looks 8', 'nice hat grandpa', 'propeller OOOO', 'it goes faster when we type'],
    kept: ['HAT', 'W HAT', 'type faster make it spin', 'the hat stays ON', 'he is one of us now', 'ok who is holding him down'],
    gone: ['the hat flew off', 'he had one good thing', 'bald', 'the hat didnt like the stream', 'bye hat'],
  },
  violin: {
    name: 'VERY SMALL VIOLIN',
    price: 6_500,
    came: ['is that a cricket', 'why is he in a suit', 'there is a cricket in a suit', 'whats the cricket for', 'he brought an instrument', 'the smallest violin LMAO'],
    kept: ['HE HIRED THE CRICKET', 'full time cricket', 'does the cricket get paid', 'W CRICKET', 'now lose something', 'play freebird'],
    gone: ['the cricket has other gigs', 'he took the violin with him', 'its so quiet now', 'cricket noises. no wait', 'he left in the middle of a song'],
  },
  fish: {
    name: 'GOLDFISH',
    price: 8_000,
    came: ['FISH', 'thats a fish', 'its looking at the game', 'HE IS WATCHING THE STREAM', 'hi fish', 'he looks worried', 'the fish saw that'],
    kept: ['FISH FISH FISH', 'W FISH', 'he has a viewer who never leaves', 'whats his name', 'name him steve', 'the fish is a mod now'],
    gone: ['he took his castle and left', 'the fish forgot why he came', 'he will not remember this', 'rip fish (alive)', 'bye steve'],
  },
  gong: {
    name: 'GONG',
    price: 10_000,
    came: ['is that a gong', 'why is it so small', 'dont hit it', 'HIT IT', 'who is the little hammer', 'this is a terrible idea', 'oh no'],
    kept: ['HE BOUGHT A GONG', 'my neighbors are going to love this', 'W GONG', 'ok who has a thousand dollars', 'volume warning', 'donate. donate now'],
    gone: ['finally', 'my ears say thank you', 'the hammer looks sad', 'coward', 'it was just getting good'],
  },
  sign: {
    name: 'NEON SIGN',
    price: 12_000,
    came: ['OH he has a SIGN', 'big time streamer', 'neon OOOO', 'wow it says his name', 'it buzzes', 'is it used', 'one letter is flickering'],
    kept: ['W SIGN', 'he can read his own name', 'real streamer now', 'that letter is not going to make it', 'no refunds on that sign'],
    gone: ['they took his name back', 'who is he now', 'lights out', 'the sign got a better offer'],
  },
  fog: {
    name: 'FOG MACHINE',
    price: 14_000,
    came: ['what is that box', 'is it smoking', 'FOG MACHINE', 'the drama', 'is this a concert', 'its looking at me', 'who gave him a fog machine'],
    kept: ['HE KEPT THE FOG', 'open the inbox. do it', 'every email is an event now', 'W FOG', 'i cant breathe and im at home'],
    gone: ['the fog has left the building', 'no more drama', 'who opened a window', 'it left without any fog. rude'],
  },
  cardboard: {
    name: 'CARDBOARD YOU',
    price: 17_000,
    came: ['theres two of him', 'which one is he', 'the left one', 'why does he look better', 'hes so quiet today', 'finally some acting', 'he hasnt blinked'],
    kept: ['so what did he buy', 'he bought something? i didnt see it', 'he looks well rested', 'did he get a haircut'],
    gone: ['did something change', 'he looks thicker', 'wait there were two??', 'i liked the calm one'],
  },
  lamp: {
    name: 'LAVA LAMP',
    price: 20_000,
    came: ['lamp', 'ooooh', 'look at it go', 'i forgot what we were doing', 'move ur head we cant see the lamp', 'the purple one is my favorite', 'LAMP'],
    kept: ['W LAMP', 'keep the lamp on tonight', 'i will stay for the lamp', 'lamp stream when', 'dont turn it off when u sleep'],
    gone: ['what were we watching', 'the LAMP', 'bring it back', 'i was watching that', 'ok i have to go to work i guess'],
  },
  horse: {
    name: 'VERY SMALL HORSE',
    price: 60_000,
    came: ['horse', 'HORSE', 'horse.', 'its a horse', 'very small horse'],
    kept: ['horse', 'HORSE', 'horse horse horse', 'he bought the horse', 'the best sixty thousand dollars i have ever seen'],
    gone: ['horse', 'come back horse', 'the horse left. the horse', 'horse...'],
  },
}

/** The bird has said his last two words. */
export const BIRD_CHAT: readonly string[] = [
  '{SAID}', '{SAID} LMAO', 'the bird said {said}', '{said}. thank u bird', 'LET THE BIRD TALK', 'bird gets it', 'clip the bird',
  'who taught it that', 'you taught it that', 'the bird does him better than him', 'bird for mod', 'ok now both of you',
  'he has a bird that agrees with him', 'the bird has better comedic timing', '{SAID} {SAID} {SAID}', 'its catching up',
  'i only listen to the bird', 'bird tts when', 'the bird is in his ear', 'say it again bird',
]
/** Something went wrong, and the bird remembered what he had said about that. */
export const BIRD_OLD_CHAT: readonly string[] = [
  'NOT NOW BIRD', 'THE BIRD REMEMBERS', 'he did say that', '{SAID} LMAOOO', 'THE TIMING', 'bird 1 streamer 0', 'it waited for this',
  'it has been holding that all day', 'the bird keeps receipts', 'who needs a clip channel', 'betrayed by a bird', '{said} huh',
  'that bird is a witness', 'he trained his own hater', 'LMAO the bird was there',
]

/** What chat says when each does what it is for. */
export const STUFF_CHAT = {
  /** Interest over eighty: the hat takes him with it. And down again. */
  liftOff: ['HE IS TAKING OFF', 'hold his feet', 'WHOS HOLDING THE DESK', 'his chair is still there', 'KEEP TYPING', 'higher', 'do not stop typing he will fall', 'NASA', 'mom he is flying', 'air traffic control'],
  landed: ['and hes down', 'we stopped typing', 'soft landing. no', 'the desk caught him', 'gravity diff'],
  violin: ['play it again', 'sad cricket noises', 'the cricket saw everything', 'its for you {ch}', 'im crying (from laughing)', 'he even closed his eyes', 'the cricket works harder than him', 'who is cutting onions', 'smallest concert in the world', 'he is good tho'],
  violinLong: ['HE IS STILL PLAYING', 'the FULL VERSION', 'theres a second verse', 'everyone take ur hat off', 'he prepared this', 'standing ovation for the cricket', 'let him finish'],
  fishHides: ['the fish knows', 'even the fish is hiding', 'THE FISH LEFT', 'fish is smarter than him', 'he left the fish alone with them', 'all i see is two eyes'],
  fishOut: ['its over the fish came out', 'the fish checked first', 'fish says its safe', 'welcome back fish'],
  fishJumps: ['THE FISH JUMPED', 'FISH POG', 'he has never been this happy', 'catch him', 'did u see the fish', 'the fish wants half'],
  gong: ['GONG', 'GONG', 'GOOONG', 'my ears', 'again', 'AGAIN', 'i have a headache. again', 'who did that', 'my dog left', 'that hammer lives for this', 'worth every dollar', 'the neighbors'],
  /** Somebody pays to hear it. The {n} is a sum. */
  signOut: ['another one', 'ur sign', '{SAID}??', 'it says {said} now', 'who is {said}', 'hi {said}', 'good morning {said}', '{said} is live', 'the {said} era', 'welcome to the {said} channel', 'he should fix that', 'dont fix it'],
  fog: ['WHAT AN ENTRANCE', 'the DRAMA', 'i cant see anything', 'who is it', 'its so foggy in here', 'cough', 'LADIES AND GENTLEMEN'],
  fogMail: ['ALL THAT FOR AN EMAIL', 'ladies and gentlemen. his inbox', 'the email has entrance music', 'is the mail wearing a cape'],
  fogCough: ['the fog machine is not impressed', 'pfft', 'even the fog is over this game', 'it coughed at him', 'the machine said meh'],
  /** The one of cardboard holds his place. Nobody notices. */
  cardboard: ['he is so focused today', 'finally some calm gameplay', 'great listener', 'he looks good today', 'no notes', 'he never interrupts', 'best stream in weeks', 'i love when he looks at the camera like that', 'he gets it', 'very professional', 'he hasnt yelled in a minute im worried and happy', 'eye contact king', 'he is really thinking about it'],
  cardboardFalls: ['wait', 'WAIT', 'HE FELL OVER', 'is he flat', 'THAT WAS CARDBOARD??', 'how long', 'HOW LONG WAS THAT', 'i told him about my divorce', 'i donated to that', 'put the other one back'],
  lampNight: ['i watched the lamp all night', 'the lamp did 9 hours straight', 'the lamp raided somebody', 'lamp stream was better', 'you missed it at 4am the blobs touched', 'the lamp has better hours than him', 'morning. did the lamp eat', 'i subbed for the lamp'],
  lamp: ['ooh', 'the lamp', 'look', 'shh', 'its doing it', 'i forgot what stream this is', 'he is looking at it too'],
} as const satisfies Record<string, readonly string[]>

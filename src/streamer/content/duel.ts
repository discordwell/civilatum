// Left or right: what chat shouts while he calls Gamblor's balls (sim/systems/gacha/duel.ts, chat/duel.ts), what it believes
// about them, and what it says as Gamblor hides, loses, shuts his shop and comes back as somebody else. Nobody here explains
// the game: somebody notices something, once, and everybody else has a theory. Written as content/chat.ts is.
import type { Side } from '../gacha/types'

/** Before the ball: both sides, at once. */
export const SHOUTS: Readonly<Record<Side, readonly string[]>> = {
  [-1]: [
    'LEFT', 'left', 'LEFT LEFT LEFT', 'its left', 'left left', 'go left', 'L E F T', 'left trust', 'LEFT. final answer', 'leeeeft', 'left pls',
    'left. my knee says left', 'left or im out', 'LEFT I SWEAR', 'left again', 'easy left', '@{ch} LEFT', 'left (im good at this)', 'uhhh left', 'left left left no wait. left',
  ],
  [1]: [
    'RIGHT', 'right', 'RIGHT RIGHT RIGHT', 'its right', 'right right', 'go right', 'R I G H T', 'right trust', 'RIGHT. final answer', 'riiiight', 'right pls',
    'right. dont ask', 'right or i unsub', 'RIGHT I SWEAR', 'right again', 'easy right', '@{ch} RIGHT', 'right (i play the piano)', 'uhhh right', 'right right right no wait. right',
  ],
}

/** After it: whoever had shouted the side it went to, and whoever had not. */
export const SHOUTED = {
  right: [
    'told you', 'i said {side}', '{SIDE}. thank you', 'called it', 'ez', 'i should be the streamer', 'pay me', 'scroll up', 'that was me', 'listen to me next time', 'never wrong',
    'who said {side}. me', 'screenshot that', '{side} gang', 'im a genius actually', 'you are welcome',
  ],
  wrong: [
    'i meant the other {side}', 'lag', 'i never said that', 'ok the next one', 'my {side} not your {side}', 'that was my cat', 'dont scroll up', 'it was a test', 'i had it until the fourth peg', 'typo',
    'the ball is wrong', 'autocorrect',
  ],
} as const

/**
 * Everybody has a theory. One says it, and the answers follow (as content/chat.ts EXCHANGES: `<` is the first one again).
 * Nothing in them is true.
 */
export const THEORIES: readonly (readonly string[])[] = [
  ['left is due'],
  ['it went left four times so its right. i do maths', 'what maths', '<all of it'],
  ['my uncle has a system. he lives with us now'],
  ['always the side with more left'],
  ['its never the same side twice in a row', 'it was just twice in a row', '<then its always the same side'],
  ['left right left right right. thats the pattern', 'and now', '<the pattern is resting'],
  ['on even days its right', 'is today even', '<nobody knows'],
  ['its the moon'],
  ['i flipped a coin for this one', 'and', '<its under the fridge'],
  ['pick the side ur chair leans to'],
  ['my dog looked left', 'good dog', '<that was where the food is'],
  ['whatever i say its the other one', 'then say the other one', '<i did'],
  ['blue ones go right', 'theres no blue one', '<yes. they already went'],
  ['balls are left handed'],
  ['if ur australian its the other side', 'im australian. its the same'],
  ['the left side is closer to my house'],
  ['it goes where nobody is looking', 'EVERYBODY LOOK RIGHT'],
  ['im writing them down. its l l r l r r l', 'so whats next', '<the pen ran out'],
  ['my wife always says left', 'and is it left', '<we got lost'],
  ['left has more pegs', 'its the same amount', '<did you count', 'yes. twice'],
  ['i have a spreadsheet for this', 'what does it say', '<maybe'],
  ['ask the spreadsheet about my marriage'],
  ['never go left on a full stomach'],
  ['it can hear us. type the wrong one', 'LEFT', '<not like that'],
  ['my grandma won a ham like this', 'which side', '<the kitchen'],
  ['follow the pink balls', 'the pink ones lie'],
  ['its 50 50. so like 80 20'],
  ['im 0 for 11 and im due', '@{to} ur what', '<0 for 12'],
  ['i went to school for this', 'which school', '<the big one'],
  ['its decided by the pegs in the back', 'theres no pegs in the back', '<exactly'],
  ['sit on ur left hand and see what happens', 'nothing happened', 'my hand is asleep'],
  ['its rigged but in our favor'],
  ['tilt ur monitor', 'ok it fell'],
  ['the wind is from the left', 'what wind', '<ok not anymore'],
  ['my horoscope said avoid the right', 'mine said soup'],
  ['if u pause the stream its obvious', 'and?', '<its a ball'],
  ['i lost a tooth. the left one. think about it', 'im thinking about it'],
  ['three rights make a left'],
  ['i asked my kid. he said left', 'how old is he', '<he can only say left'],
  ['close one eye', 'which one', '<the other one'],
  ['the ball remembers'],
  ['heavy balls right light balls left', 'which one is this', '<medium'],
  ['i only know its left when its too late'],
  ['left is for closers'],
  ['if he smells it its right', 'smells what'],
  ['i always say right. im right half the time', 'thats all of us'],
  ['it went right on my birthday', 'happy birthday', '<that was in march'],
  ['im a pilot. right is the one with the wing', 'they both have a wing', '<not on mondays'],
  ['listen to the pegs. they go plink on the left', 'they go plink on both sides', '<listen HARDER'],
  ['my printer only prints the left side. coincidence?'],
  ['i have a degree in left', 'show it', '<its on the left'],
  ['ok new rule. if i sneeze its right', 'did u sneeze', '<im trying'],
  ['i do the opposite of what my ex would do', 'what would she do', '<win'],
  ['left. because of the shape of the room'],
  ['its never been wrong if u dont look'],
  ['roses are red. right', 'thats not how that goes', '<it went right didnt it'],
  ['the ball wants to be asked nicely', 'please go left', 'pls'],
  ['i see it in a dream every night', 'which side', '<theres a horse'],
  ['stand up. sit down. now its left'],
  ['im letting my cat pick', 'and', '<he picked the lamp'],
  ['right is just left with more steps'],
  ['i know a guy who knows the ball'],
]

/**
 * What somebody notices. Each once a day at most, when it has just cost him a ball or stands there for the first time, and
 * never again once he plainly knows.
 */
export const NOTICED = {
  eyes: ['he looks where it goes', 'look at the smiley not the ball', 'WATCH HIS EYES'],
  teeth: ['he showed his TEETH. he was lying', 'never trust that smile', 'when he smiles like that its the other one'],
  shades: ['theres a light in the left one', 'his glasses blinked', 'the glasses LMAO. one of them shines'],
  back: ['his HAND', 'why is he pointing', 'does he know we can see his hands'],
  crossed: ['crossed fingers dont count', 'his fingers were CROSSED'],
  darts: ['where did he look LAST', 'the last one counts right', 'follow his eyes. im dizzy'],
} as const
export type Noticed = keyof typeof NOTICED

/** The first time he comes out with it. */
export const HIDES = {
  shades: ['SUNGLASSES', 'he put on SUNGLASSES', 'its night and indoors', 'he thinks hes so cool', 'mr hollywood over here', 'who gave him those'],
  back: ['HE TURNED AROUND', 'he cant even look at him', 'thats his back', 'rude', 'is he crying', 'so thats what the back looks like'],
  nerves: ['HES SWEATING', 'somebody get him a towel', 'can balls sweat', 'he is LEAKING', 'he wants to go home', 'hes thinking about his kids'],
} as const

/** So many right in a row: a run has its own noise, louder with every ball. */
export const RUN: Readonly<Record<number, readonly string[]>> = {
  2: ['two', 'ok', 'lucky'],
  3: ['THREE', '3 in a row', 'wait', 'ok hes good at this', 'thats three'],
  4: ['FOUR', '4', 'hes reading him', 'HOW', 'ok i believe now', 'stop. keep going'],
  5: ['FIVE', 'FIVE IN A ROW', 'WHO IS THIS GUY', 'he sees the FUTURE', 'call the police', 'he can never go to a casino again', 'im standing up'],
  6: ['SIX', 'SIX??', 'nobody touch him', 'i called my brother in here', 'he is INSIDE that smileys head', 'stop blinking {ch}'],
  7: ['SEVEN', 'SEVEN IN A ROW', 'i cant feel my hands', 'OH MY GOD', 'MOM COME HERE', 'the smiley is DONE', 'nobody say anything now'],
  8: ['EIGHT', 'shh', 'SHHH', 'nobody type', 'im holding my breath'],
  9: ['nine', '...'],
}
/** At eight nobody dares to say anything. Somebody always has to. */
export const HUSH: readonly string[] = ['...', '.', 'shhh', 'i cant look', 'dont', 'nobody breathe', 'my hands', 'who typed that', 'stop typing', 'sorry', 'was that a cough']

/** A run of three or more, and there it goes. */
export const BROKEN: readonly string[] = [
  'NOOO', 'NOOOOO', 'AND ITS GONE', 'down the pegs with it', 'he was RIGHT THERE', 'it was the other one', 'back to zero', 'we had {n}', '{n} and then THAT', 'hes laughing at us', 'look at him laugh', 'i blinked',
  'it was the wind', 'who typed left', 'who typed right', 'im going outside', 'rip {n}', 'that smiley is evil', 'we dont talk about that one', 'ok. ok. again',
]

/** Nobody can call the middle wrong. */
export const MIDDLE: readonly string[] = [
  'MIDDLE. does that count', 'IT COUNTS', 'who called MIDDLE', 'thats not a side', 'middle is both', 'middle is neither', 'i said middle on tuesday', 'left AND right', 'the judges say yes', 'it went straight. NOBODY said straight',
]

/** He has closed the shop. */
export const CLOSED = {
  first: ['HE CLOSED', 'HE CLOSED THE SHOP', 'CLOSED LMAO', 'GO HOME', 'TEN'],
  lines: [
    'HE CLOSED', 'CLOSED', 'GO HOME', 'TEN IN A ROW', 'LMAO', 'OOOO', 'HE TOLD US TO GO HOME', 'we ARE home', 'he beat a slot machine with his EYES', 'you broke him', 'can he do that', 'is that legal',
    'I PAID FOR THAT BALL', 'knock on it', 'he is moving furniture in there', 'i heard something fall', 'somebody check on him', 'he took it so personally', 'thats the loudest door i ever heard', 'my cat left the room',
    'theres EYES in there', 'HE IS LOOKING', 'dont look at him', 'WE CAN SEE YOU', 'he saw us', 'i want to speak to the manager', 'worst casino. five stars', 'nobody has ever done this', 'frame that shutter',
    'he drove him out of his OWN SHOP', 'what do we do now', 'we wait', 'is it lunch', 'refund the smiley', 'he has to feed a family of balls',
  ],
} as const

/** Somebody new behind the glass, for the rest of the day. */
export const NEW_GUY = {
  moustache: {
    first: ['who is that', 'oh its a new guy', 'UNDER NEW MANAGEMENT', 'new guy seems nice', 'nice moustache'],
    lines: [
      'new guy seems nice', 'he has the same teeth', 'thats HIM', 'no the old one had no moustache', 'never seen that man before', 'the old one was better', 'where did the old guy go', 'Gomblor. ok', 'welcome Gomblor',
      'Gomblor is from out of town', 'the moustache is coming off', 'dont tell him', 'it moved', 'the moustache is lying too', 'he sweats like the other guy', 'my uncle had that moustache. it was also not his',
      'does he know the old guy', 'they are brothers', 'they are ROUND thats not the same', 'i trust Gomblor', 'why does he look away when i say Gamblor', 'he answered to Gamblor',
    ],
  },
  wig: {
    first: ['WHO IS THAT', 'oh hello', 'new management again', 'the HAIR', 'she seems lovely'],
    lines: [
      'the HAIR', 'Gamblora has the same teeth', 'thats a lot of hair for a ball', 'where was that hair five minutes ago', 'is she single', 'thats HIM', 'no Gomblor had a moustache', 'its on backwards',
      'i liked Gomblor', 'what happened to Gomblor', 'he had a family', 'Gamblora runs a clean shop', 'the hair is a second behind', 'somebody hold her hair', 'third owner today', 'this shop is cursed',
      'she sweats just like the other two', 'i know a wig when i see one', 'let her work',
    ],
  },
  bag: {
    first: ['thats a BAG', 'WHO IS IN THE BAG', 'he gave up', 'okay who is this', 'NEW MANAGEMENT (bag)'],
    lines: [
      'thats a BAG', 'who is that', 'nobody knows', 'could be anybody', 'he has the same teeth', 'i think its a ghost', 'its the bag from his lunch', 'where did he get a bag', 'i trust the bag', 'the bag has kind eyes',
      'somebody else. it says so on the sign', 'who runs this place', 'does the bag have a name', 'hi bag', 'four managers in one day', 'he can breathe in there right', 'blink if its you Gamblor', 'HE BLINKED',
      'he went out to buy a bag for this', 'the bag is not lying to us', 'ok the bag lied',
    ],
  },
} as const

/** The next morning he is himself again. */
export const MORNING_AFTER: readonly string[] = [
  'the old guy is back', 'where is Gomblor', 'dont ask him about yesterday', 'he wont look at us', 'did we dream that', 'theres glue on his lip', 'he looks tired', 'ask him about the shutter', 'he is pretending', 'not a word about the hair',
]

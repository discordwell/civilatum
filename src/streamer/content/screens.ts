// Streamer Mode's words for the night summary, the endings and the live screen's own lines. Curated from the writers'
// draft (.drafts/streamer/content/screens.ts, write-mail, 2026-12-14), cut to what these screens use.
//
// Budgets (look.md: the calm screens keep to 45 words outside their panels): a turn line <= 14 words, an ending's
// text <= 30 words. A real line of xQc's carries its
// source in a comment; everything else is ours, in his style. Placeholders in braces are filled by the screen.

import type { Tier } from '../builds'
import type { HappeningId } from './happenings/script'
import type { GuestId } from './mail'

// ---------- Claude Auto-Spin (ui/windows/gacha/body.tsx) ----------

export const AUTO_SPIN_TEXT = {
  // (user, 2026-12-14) "There actually is an upgrade that makes Claude auto-spin for you."
  buy: 'Auto-Spin',
  title: 'Claude drops the balls while your hands are elsewhere. You talk about the balls.',
} as const

// ---------- the night summary ----------

export const SUMMARY_TEXT = {
  headline: { time: 'Stream over. 12 AM.', quit: 'You ended the stream at {clock}.', dead: 'Chat left at {clock}.' },
  next: 'Go live',
  viewers: 'Viewers',
  // The last point is in: what is left to do.
  built: 'All of it is built. Test the last {left}, then Publish.',
  builtOne: 'All of it is built. Test the last feature, then Publish.',
  builtAll: 'All of it is built, and it works. Publish it on your next stream.',
  buzz: 'Next guest: {name}', // (user, 2026-12-15) the guest meter, where the buzz meter was
  clip: 'Clip of the day',
  noClip: 'Nobody clipped anything.',
  // The day he got his cheese.
  pivot: 'The car games are deleted, with {n} bugs in them.',
  pivotOne: 'The car games are deleted, with 1 bug in them.',
  pivotNone: 'The car games are deleted.',
} as const

/** The window of the finished game (ui/windows/roblox). */
export const FINISHED_TEXT = { leave: 'Leave', got: '{have} of {need} {unit}', hat: '1 hat', hats: '{n} hats' } as const

/** The shop's page of his game, once it is out (ui/windows/shop). */
export const SHOP_TEXT = {
  name: 'STEAM',
  all: 'Overwhelmingly Positive',
  wishlists: 'Wishlists',
  reviews: 'Reviews',
  playing: 'Playing now',
  hours: 'hrs on record',
  now: 'just now',
  ago: '{sec} s ago',
  read: 'reads it out loud',
} as const

/** A run whose VIBESLOP was another game when it was saved, and a run this version cannot open. */
export const OLD_RUN_TEXT = {
  title: 'The game got an update',
  now: 'At {pct}% VIBESLOP is {build} now.',
  tests: 'At {pct}% VIBESLOP is {build} now, and its tests start again.',
  lost: 'Your saved run could not be opened',
  lostDetail: 'A new one starts here.',
} as const

/** Under the picture he posts. (user, 2026-12-31) "Anyhow, you can continue playing". */
export const ENDING_BUTTONS = { goOn: 'Keep playing', newRun: 'New run' } as const

/** Publish asks once: his score is taken as he presses. */
export const PUBLISH_TEXT = {
  press: 'Publish',
  ask: 'Publish Big Cheese?',
  // Rolling onto the button at the top of the game counts as the first press: "Press it again" was no true sentence for whoever had done that (a stranger, 2026-12-29).
  detail: 'Day\u00a0{day} is your score then. Press it if you mean it.',
} as const

// ---------- a playtest (ui/windows/roblox): its stamps, the one line after it, and what is left ----------

export const PLAYTEST_TEXT = {
  tested: 'Works',
  bug: 'Bug',
  back: "It's back", // a fix that did not hold, reported again
  won: 'Won', // he got to the end of a game that has nothing left to test
  ships: 'Ship it', // over them all, when nothing is left to test in the whole game
  // The line, after the last stamp: '2 working, 1 bug found, 1 got away'.
  result: {
    tested: '{n} working',
    all: 'All of {build} works',
    found: '{n} bugs found',
    foundOne: '1 bug found',
    away: '{n} got away',
    awayOne: '1 bug got away', // with none found in the line before it
    awayMore: '{n} bugs got away',
    // The only thing there is to say: which bug it was, and the key for the next one.
    missed: '\u201c{bug}\u201d got away. B reports a bug.',
    missedMore: '{n} bugs got away',
    more: 'And {n} more.',
    key: 'B reports a bug.',
  },
  // With none of that: how it ended, by the drive's end reason; {progress} by the build's goal.
  ends: {
    time: 'Out of time, {progress}',
    storm: 'The storm caught you, {progress}',
    fuel: 'Out of gas, {progress}',
    quit: 'Stopped, {progress}',
    next: 'On to {build}.', // he left it for the new one
    held: '\u201c{bug}\u201d is in the way. Fix it first.', // a bug that holds the car for good
    goal: 'You made it.',
    fell: '{n} falls. It counts.',
    fellOne: 'One fall. It counts.',
  },
  progress: {
    none: '',
    reach: '{have} of {need} m',
    lap: '{have} of {need} gates',
    score: '{have} of {need} points',
    stops: '{have} of {need} stops',
    distance: '{have} of {need} m',
    climb: '{have} of {need} m up',
    own: '{have} of {need} {unit}', // a game of the open world says itself what it counts
    // On the island each place he gets to tests something, and the button at the top the last there is.
    island: 'before you got anywhere',
    top: 'before the top',
  },
  empty: 'Nothing to play yet. Build something.', // the Baseplate
  // Under Play: how far it is.
  next: 'Next: {build}',
  left: 'Left to test: {features}',
  leftMore: '{features} and {n} more',
  leftTop: 'Left to test: {feature}, at the top',
  // Play tests nothing now, and why.
  allTested: 'Everything here works',
  fixOne: '1 bug to fix first',
  fixMore: '{n} bugs to fix first',
  building: '{feature} is {pct}% built',
  // While he plays, beside B.
  bugs: { one: '1 bug', more: '{n} bugs' },
  nothing: 'Nothing broken there',
  waits: '{build} is ready', // beside Esc: a new build's title waits until he has stopped
  list: 'Give Claude the list', // beside Esc, once he has reported all there is to find
  // The night, for a test the stream ended under.
  night: {
    none: 'Midnight came in the middle of {build}.',
    kept: 'Midnight came in the middle of {build}. Still counted: {what}.',
    waits: 'The mouse waits up there.', // on his way up the mountain: the next playtest goes on from there
  },
} as const

/**
 * On Gacha Gamblor's bet: what the ball is to the channel (audience stakeSize). A fact about the money and never chat's
 * mood, which the stream's silence or a bored face can sink under any ball.
 */
export const STAKE_TEXT = {
  small: 'too small for this crowd',
  fair: 'fine',
  big: 'BIG',
  wasted: 'overkill',
  saves: "Claude's pick",
} as const
export const STAKE_TITLE = {
  small: 'The bigger the channel, the bigger the ball it wants.',
  fair: 'The bigger the channel, the bigger the ball it wants.',
  big: 'A ball this big is a show here. The bar says how much of one: a small crowd makes less of it.',
  wasted: 'A smaller ball does as much for a crowd this size.',
  saves: 'The money is short. Claude goes back to your bet when there is more.',
} as const

// ---------- why interest falls (ui/live/WhyLine.tsx, from sim/systems/audience/why.ts) ----------

/**
 * One line under the top bar's interest needle while interest falls or day 1's floor holds it: why, in the audience
 * system's terms, and what to press (play-first10: a keys player typing a prompt with Gacha Gamblor idle on stream lost
 * 10-40 interest each time and nothing said why). Measured on day 1 and day 2 (notes/build-day1-w3h.md): over a 12 s
 * prompt typed with Gacha Gamblor idle on stream interest fell 15-16; with the code filling the stream (Alt+Enter) 3-8;
 * with the machine taken off air 18-19. So the line sends a typist to the code, not to taking the machine off.
 */
/** What has just lifted interest, beside the number (ui/live/lift.ts): the points and what he did, or what has changed while it climbs. */
export const LIFT_TEXT = {
  deed: '+{points} {what}',
  did: {
    answer: 'you answered', name: 'you said a name', guest: 'you answered', face: 'your face', fell: 'you fell', called: 'you called it', bird: 'the bird',
    twoTrack: 'two things at once',
  },
  climbs: { plays: 'you play', newGame: 'something new', guest: 'you have a guest', code: 'they watch Claude', machine: 'they watch the balls', talks: 'you talk', face: 'your face' },
} as const

export const WHY_TEXT = {
  typing: '{game} idle while you type',
  typingQuiet: 'Nobody talks while you type',
  idle: '{game} sits idle',
  idleAway: '{game} sits idle on stream',
  // Deadwatch played but read as autopilot (deadwatch/report statusOf): chat says "wake up" (verify-screens-w3i-r4:
  // shots swept with no aim read "Deadwatch sits idle move and shoot").
  autopilot: '{game} looks like autopilot',
  broke: 'No money for a ball',
  empty: 'Nothing on stream',
  drive: '{game} plays itself',
  quiet: 'Nobody is talking',
  bored: 'Your face reads bored',
  better: 'Chat would rather watch {best}', // "Code would hold chat better": two newcomers did not know what it wanted (2026-12-29)
  // Two things share the stream and one of them drags it down: 'Old code takes half the stream'.
  half: '{what} takes {part}',
  parts: { third: 'a third of the stream', half: 'half the stream', most: 'most of the stream' },
  what: { oldCode: 'Old code', code: 'Code', idleCode: 'Idle code', gacha: 'Gacha', chat: 'Just your face', inbox: 'Mail', shop: 'Steam', claude: 'Claude' },
  blank: 'Your face says nothing',
  worn: 'Chat is tired of {what}',
  guest: '{guest} is gone', // while what they lifted goes down
  calm: 'Chat is calming down', // from something that went well, with nothing to put right
  // (user, 2026-12-21) "if you play cheap balls your audience is less interested."
  stake: 'Chat wants a bigger ball',
  // (user, 2026-12-21) "that's when the "Deadwatch excitement" buff wears off": the owner's name for it, under the
  // needle while he plays and it lasts, and what chat feels before he does.
  excitement: 'Deadwatch excitement',
  excitementLeft: '{hours}h left', // stream hours of play
  excitementTitle: 'Chat missed Deadwatch. Playing it wears this off, and a day or two without it brings it back.',
  missed: 'Chat misses Deadwatch',
  asks: 'Somebody asked you something',
  // The money gone or interest near 0: the line names Deadwatch, free (user, 2026-12-19: "you do have to play deadwatch
  // to build up a critical audience again").
  noMoney: 'You burned it all',
  nearZero: 'Chat is nearly gone',
  // A stranger sat broke for two minutes over $9,000 in the mail: "nothing on screen says so" (2026-12-29).
  noMoneyMail: 'You burned it all. {sum} is in the mail',
  codeWaitsMail: 'Claude needs money. {sum} is in the mail',
  codeWaits: 'Claude waits for money', // hands on Deadwatch, the code on hold for money above the broke line
  floor: 'floor {floor}', // where the rate reads while day 1's floor holds interest
  fix: {
    code: 'code on stream',
    fill: 'fills the stream',
    fillIt: 'fills it', // after two keys, where the longer one has no room
    off: 'takes it off',
    spin: 'drops a ball',
    shoot: 'move and shoot',
    aim: 'aim at them', // autopilot: shots mostly nowhere near anyone
    moveAim: 'move your aim', // autopilot: the view barely turned with someone to shoot
    fire: 'shoot at them', // autopilot: not one shot with someone to shoot
    free: 'Deadwatch is free',
    freeBut: 'Deadwatch, and the deal is off', // broke, and a sponsor pays to keep it off
    play: 'play it',
    raise: 'raises the bet',
    gacha: 'Gacha Gamblor on',
    callout: 'talks',
    enter: 'says it',
    type: 'type something',
    say: 'to talk',
    speak: 'say something',
    grin: 'grins',
    bigFace: 'pull a big face',
    show: 'on stream',
    driveAfter: 'when you are done', // the same with the finished game
    drive: 'after the test', // a playtest the hands drive: it ends by itself, then a key to another window
    answer: 'then 1 to 3',
    answers: 'answers',
  },
} as const

/**
 * Mail's own words beside the sim's (content/mail.ts is the mail's). A guest's invite asks before one Backspace says Not
 * now (play3: one Backspace lost the visit), and the toast says who was turned down. A sponsor's timed deal the day
 * cannot hold says so before Accept, and no "within N s" promises more than the stream has left today.
 */
export const MAIL_TEXT = {
  declineAsk: '⌫ again says Not now to {name}.',
  declined: 'You said Not now to {name}',
  short: 'Needs {need} on stream; {left} left today.',
  byEnd: 'within {left} s, when the stream ends',
} as const

/** The Say box: what it says before a word is typed, and the key that has a typed line said. */
export const SAY_TEXT = {
  empty: 'Type to talk. CAPITALS to shout.',
  enter: '↵ say it',
  goOn: 'finish it', // begun over a game, and his hands are back there: beside the T
  anyKey: 'any key', // day 1's names write themselves
} as const

/**
 * The way back, on the night of a dead stream and while the channel is far down (user, 2026-12-19: "If you really run
 * dead streams and burn yourself into poverty you just lose audience each time and you do have to play deadwatch to build
 * up a critical audience again. but you can do that"). A dead stream costs fans and nothing else, and Deadwatch costs
 * nothing to play. No count of dead streams: none of them ends anything.
 */
export const WAY_BACK_TEXT = {
  fans: '{fans} fans left today.', // the night: the day's fans, open less close
  kept: 'Your money and the build stay.',
  keptAfter: 'Your money stays, and so does the mouse.', // his game is out
  way: 'The way back: Deadwatch is free.',
  key: '{key} puts it on stream.',
  // How far the climb has come, wherever the way back is named. The critical audience is money criticalFans(). No "back":
  // it said "2,000 of 31,973 fans back" with none come back.
  climb: 'Fans: {fans} of {critical}.',
  climbWhy: 'At {critical} fans a stream pays for code again: the critical audience.', // the climb's title
  came: '{fans} fans came back today.', // the night of a climbing day: the day's close less its open
  cameNone: 'No fans came back today.',
} as const

/** The one funny line under the summary's headline, by what defined the day. The first whose case holds. */
export type TurnWhen =
  | 'firstDay'
  | 'died'
  | 'diedIdle'
  | 'guests'
  | 'scammed'
  | 'tierUp'
  | 'silent'
  | 'happening'
  | 'bigSpend'
  | 'bestDay'
  | 'betterDay'
  | 'ended'
  | 'brokeDown'
  | 'quiet'
  | 'quietIdle'

export const TURN_LINES: Record<TurnWhen, string> = {
  firstDay: 'You played a game, pulled some faces and got paid for it. This is a real job.',
  died: 'Claude kept working through it. Nobody was watching.',
  diedIdle: 'Nobody was watching. Claude was not working either.', // a dead day with no job run
  guests: '{guest} dropped by. Chat watched code on purpose.',
  scammed: 'You paid {amount} to a stranger. He calls you his best friend now.',
  tierUp: 'You made {build}. Chat said GOTY. Chat says that a lot.',
  silent: 'Chat asked if you were okay. {fans} fans left without an answer.', // (user, 2026-12-15) silence costs fans
  happening: 'Something happened. Chat was there.', // each has its own, HAPPENING_NIGHTS
  bigSpend: '{spent} on tokens. The guys were very busy. Some of them were working.',
  bestDay: 'Best day yet: {peak} at the peak.', // the channel at its biggest: no close ever had more fans
  // play3: "Best day yet" on a channel climbing back, which had once been far bigger.
  betterDay: 'Up on yesterday: {peak} at the peak.',
  ended: 'You ended it early. Chat assumes you rage quit. Chat is right.',
  // verify-day1 nit (build-screens-w3i): a broke day that lost fans read "A normal day".
  brokeDown: 'You burned it all, and some fans wandered off. Deadwatch is still free.',
  quiet: 'A normal day. Chat came, chat stayed, the guys cooked.',
  quietIdle: 'A quiet day. Chat came, chat stayed. Nobody mentioned the code.', // a day with no job run
}

/** The night a build came out, by the build: the first stands in TURN_LINES. */
export const BUILD_NIGHTS: Partial<Record<Tier, string>> = {
  2: '{build} came out. The (1) worries people.',
  3: '{build} came out. 15 cones. None of them asked for this.',
  4: '{build} came out. It can be driven on the roof. It is.',
  5: '{build} came out. A storm, a family, a dog. Chat asked about the dog.',
  6: '{build} came out. Nobody asked for it. Nobody left.',
  7: '{build} came out. The flag is half way up. So is the game.',
  8: '{build} came out. There is a button on top. Chat can see it from here.',
}

/** The night after a guest, by the guest: the first stands in TURN_LINES. */
export const GUEST_NIGHTS: Partial<Record<GuestId, string>> = {
  trq212: '{guest} dropped by. Chat took notes. Chat does not own a pen.',
  roon: '{guest} dropped by. Chat was quiet for four seconds. A record.',
  bcherny: '{guest} dropped by, to see what you do with it.',
}

/** The night after a day that had something of its own: it was no normal day, with 8,126 sharks in it (sim/systems/happening). True whatever he answered them. */
export const HAPPENING_NIGHTS: Record<HappeningId, string> = {
  lagsalot: 'Knights came to help. They left when dinner was ready.',
  telly: 'A lot of static came by. Some of it subscribed.',
  slots: 'Everybody had to whisper. Dave was asleep.',
  gary: 'Gary sent his viewers. All three of them.',
  code: 'They came, they asked, and then their context was full.',
  bigTony: 'Nobody came today. Count your crumbs.',
  chum: 'Regular people came by, on foot. One viewer has moved to another city.',
  door: 'The door rang while your hands were full. It knows.',
  clip: 'You are a clip now. Your dentist has seen it.',
  restart: 'Your computer installed its updates. Live.',
  meeting: 'You were in a meeting. Nobody has found Martin.',
}

/** The clip of the day's caption by the moment's kind (audience moments carry these kinds). Others read "Moment". */
export const CLIP_NAMES: Record<string, string> = {
  jackpot: 'Jackpot',
  legendary: 'Legendary',
  epic: 'Epic',
  rare: 'Rare drop',
  common: 'A drop',
  'near miss': 'Near miss', // Gacha Gamblor's
  called: 'He called it',
  calledWrong: 'It went the other way',
  closed: 'He closed the shop',
  nearMiss: 'Near miss', // a playtest's
  broke: 'Broke',
  multikill: 'Multikill',
  headshot: 'Headshot',
  death: 'Died in Deadwatch',
  sly: 'Somebody jumped the queue',
  caught: 'No cutting in line',
  plant: 'The plant',
  lunch: 'Lunch is over',
  noted: 'Died on schedule',
  whistle: 'Everybody out',
  slip: 'No running',
  duck: 'The duck',
  victory: 'Match won',
  defeat: 'Match lost',
  oneshot: 'ONESHOT',
  donation: 'Big tip',
  rainbow: 'Shout-out',
  shoutout: 'Shout-out',
  tier: 'New build',
  firstLook: 'First look',
  fire: 'The build is fire',
  slop: 'Slop on stream',
  itsBack: "IT'S BACK",
  gag: 'A bug on stream',
  filed: 'Bug filed',
  falseReport: 'False report',
  trick: 'Trick',
  crash: 'Crash',
  fall: 'The fall',
  save: 'Saved it',
  thunk: 'The jump',
  hat: 'A new hat',
  place: 'Found in the trash',
  wow: 'Whatever that was',
  goal: 'Goal',
  bell: 'The bell',
  sold: 'A round number',
  emptyBaseplate: 'Empty baseplate',
  steer: 'Steered',
  explosion: 'It blew up',
  escapeOwner: 'How to escape my owner',
  burnRecord: 'Burn record',
  tierUp: 'New build',
  mergeConflict: 'Merge conflict',
  slam: 'Slam',
  pause: 'PAUSE IT',
  permission: 'Allow?',
  guests: 'A guest arrives',
  'two-track': 'HOW',
}

/** The day's receipt on the summary, printed like a till slip. */
export const DAY_RECEIPT = {
  title: 'RECEIPT · DAY {day}',
  lines: {
    sales: 'COPIES SOLD',
    subs: 'SUBS AND BITS',
    tips: 'TIPS',
    gifts: 'GIFTS',
    sponsors: 'SPONSORS',
    payouts: 'PAYOUTS',
    gacha: 'GACHA, NET',
    tokens: 'TOKENS',
    credit: 'PAID BY CREDIT',
    autoSpin: 'CLAUDE AUTO-SPIN',
    scams: 'SCAMS',
    stuff: 'FOR HIMSELF',
    lamp: 'LAMP, OVERNIGHT',
    claude: 'CLAUDE, UNASKED',
    net: 'NET',
  },
  // The day in figures, under NET. (user, 2026-12-15) "All emails have to be responded to within a day.": the slip counts
  // the ones that lapsed.
  facts: {
    talk: 'TALKING',
    deadAir: 'DEAD AIR',
    silence: 'LEFT IN SILENCE',
    face: 'RIGHT FACE',
    mail: 'MAIL UNANSWERED',
    deals: 'SPONSORS KEPT',
    guest: 'GUEST ANSWERED',
    bank: 'IN THE BANK',
    of: '{n} OF {all}',
  },
  // How many tips came, beside TIPS (play-first10: "TIPS ×20" read as twenty times the money).
  tipCount: '({n})',
  footers: [
    'THANK YOU FOR PROMPTING',
    'NO REFUNDS ON SLOP',
    'IT\'S A WRITE-OFF', // his line (prompts.md 4.4)
    'MAKE NO MISTAKES', // his line (prompts.md 2.1)
    'SEE YOU TOMORROW AT 12 PM',
  ],
} as const

// ---------- the ending: what is under the picture of the finished game (ui/screens/EndingScreen.tsx) ----------
// Publishing is the only way a run ends (user, 2026-12-19): "let's not have a time limit or fail state."

/** What an ending is about: something this run did (EndingScreen's HOLDS says when it holds). */
export type EndingWhen = 'early' | 'late' | 'broke' | 'rich' | 'fell' | 'ball' | 'bugs' | 'faster' | 'autoSpin' | 'fans' | 'horse' | 'bird'

/** Two short sentences at the most. */
export interface EndingText {
  title: string
  text: string
  when?: EndingWhen
}

export const ENDINGS: readonly EndingText[] = [
  // "now we're entering prompt godhood" (prompts.md 4.37).
  { when: 'early', title: 'Prompt Godhood', text: 'You never wrote a line of code. You never read one either.' },
  { when: 'early', title: 'Any% Prompt', text: 'From an empty floor to this in {day} days. Chat is asking for the DLC.' },
  { when: 'late', title: 'Fashionably Late', text: 'It took you {day} days to get up there. The mouse needs a minute and a half.' },
  { when: 'broke', title: 'Ramen Launch', text: 'Big Cheese is out and you have {money} left. Claude is on unpaid leave.' },
  // "Buddy, money is not my problem" (research/chat.md, Clip Arcade 3:44).
  { when: 'rich', title: 'Money Is Not My Problem', text: 'You shipped it with {money} in the bank. Only the cheese is in the red.' },
  { when: 'fell', title: 'Long Way Down', text: 'You fell {fall} meters in one go. You left that in.' },
  { when: 'ball', title: 'One Good Ball', text: 'A single ball paid you {win}. The cheese is on the house.' },
  { when: 'bugs', title: 'Quality Control', text: 'You found {bugs} bugs. {playing} people are looking for the rest.' },
  { when: 'faster', title: 'FASTER', text: 'Chat typed FASTER {faster} times. You took {day} days.' },
  { when: 'horse', title: 'A Man and His Horse', text: 'You own a video game and a very small horse. People ask about the horse.' },
  { when: 'bird', title: 'Also Starring a Bird', text: 'You talked for {day} days. The bird has the short version.' },
  { when: 'autoSpin', title: 'The Face of the Company', text: 'Claude wrote the game and worked your slot machine. You did the faces.' },
  { when: 'fans', title: 'Main Character', text: '{fans} fans watched you make it. Half of them make games now.' },
  // When none of that holds. This is what every run did.
  { title: 'Shipped It', text: 'You deleted five games to make this one. The mouse rolls over all of them.' },
]

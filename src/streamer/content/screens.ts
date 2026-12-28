// Streamer Mode's words for the night summary, the endings and the live screen's own lines. Curated from the writers'
// draft (.drafts/streamer/content/screens.ts, write-mail, 2026-12-14), cut to what these screens use.
//
// Budgets (look.md: the calm screens keep to 45 words outside their panels): a turn line <= 14 words, an ending's
// text <= 30 words. A real line of xQc's carries its
// source in a comment; everything else is ours, in his style. Placeholders in braces are filled by the screen.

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
  fans: 'Fans',
  guestFans: '{fans} of them came with {guest}', // the day's guests by name: one guest an event
  guestFansOver: '{fans} came with {guest}, {rest} during the stream', // the guest's fans outnumber the day's gain
  avg: 'avg {avg}',
  peak: 'peak {peak}',
  happened: 'What happened',
  build: 'Build',
  // The last point is in: what is left to do.
  built: 'Every point is in. Stamp the last {left} in playtests, then Publish.',
  builtOne: 'Every point is in. Stamp the last feature in a playtest, then Publish.',
  builtAll: 'Every point is in and every feature is stamped. Publish on stream: P in the Roblox window.',
  buzz: 'Next guest: {name}', // (user, 2026-12-15) the guest meter, where the buzz meter was
  clip: 'Clip of the day',
  noClip: 'No reactions, no clip.',
  events: {
    tier: '{build} came out',
    pivot: 'The car games are deleted, with {n} bugs in them',
    pivotOne: 'The car games are deleted, with 1 bug in them',
    pivotNone: 'The car games are deleted',
    guests: '{guest} on call, {answered} of {lines} answered',
    deals: 'Sponsors: {done} paid, {missed} pulled',
    scams: 'Scammed out of {amount}',
    mail: '{n} new emails, {open} waiting',
    mailOne: '1 new email, {open} waiting',
    talk: '{talk}% talking, {deadAir} s dead air',
    lights: 'The right face for {nailed} of {cues} lights', // sim/systems/lights: the green and the red
    lightOne: 'The right face for {nailed} of 1 light',
    lessons: 'Streaming 101: passed',
  },
} as const

// (user, 2026-12-15) "All emails have to be responded to within a day." The summary counts the ones that lapsed.
export const SUMMARY_MAIL_TEXT = {
  lapsed: '{n} emails went unanswered',
  lapsedOne: '1 email went unanswered',
} as const

/** The toast as the mouse arrives and the car prototypes go: the cleanest code is deleted code. */
export const PIVOT_TEXT = {
  more: 'Deleted the car games. {n} bugs fixed.',
  one: 'Deleted the car games. 1 bug fixed.',
  none: 'Deleted the car games. There was not even a bug left in them.',
} as const

/** A run whose VIBESLOP was another game when it was saved, and a run this version cannot open. */
export const OLD_RUN_TEXT = {
  title: 'The game got an update',
  now: 'At {pct}% VIBESLOP is {build} now.',
  stamps: 'At {pct}% VIBESLOP is {build} now, and its stamps start again.',
  lost: 'Your saved run could not be opened',
  lostDetail: 'A new one starts here.',
} as const

/** P in the Roblox window asks once before it publishes, since publishing ends the run (play-w3f: mouse-only). */
export const PUBLISH_TEXT = {
  ask: 'Publish VIBESLOP now?',
  detail: 'It ends the run on day {day}. P again to publish.',
} as const

// ---------- a playtest's report (ui/windows/roblox/result.ts): the Roblox window's box after a playtest ----------

/**
 * Why a playtest ended and what would stamp, under "Playtest over" (play3-season: the box read "Nothing filed, nothing
 * stamped." when the storm caught the car and when the cap ran out 62 m short; play3-first: a new player's first test
 * ended on a 30 s cap he could not see, past the green pad). One line for why, from the drive's end reason and its
 * numbers; one for what would stamp when nothing did. {progress} is one of `progress`, by the build's goal.
 */
export const PLAYTEST_TEXT = {
  progress: {
    none: 'nothing to drive to',
    reach: '{have} of {need} m to the green pad',
    lap: '{have} of {need} gates before the finish',
    score: '{have} of {need} points',
    stops: '{have} of {need} stops, {distance} m from home',
    distance: '{have} of {need} m',
    climb: '{have} of {need} m up',
  },
  // The drive ended before its goal.
  time: 'Out of time at {sec} s: {progress}.',
  storm: 'The storm caught you: {progress}.',
  fuel: 'Out of gas: {progress}.',
  quit: 'You stopped it at {sec} s: {progress}.',
  // A bug already filed held the car for good (play3-season: Trail West's stop held the car at Dry Fork until
  // the cap after its bug was filed): the test is done for this build.
  held: '{bug} held the car at {sec} s: {progress}. Done until it is fixed.',
  // The stream ended under the test (play3-season: tests cut at midnight filed nothing): it keeps what Esc would.
  stream: 'The stream ended {sec} s into the test: it keeps what it had, as Esc would.',
  empty: 'There is nothing to play yet: an empty plate.', // the Baseplate, which has no car and no goal
  falls: { one: 'You fell off the map once.', more: 'You fell off the map {n} times.' },
  tumbles: { one: 'You fell once, {m} m.', more: 'You fell {n} times, {m} m at the most.' }, // off the cheese
  // The goal, by its kind; then, when the drive went on past it, how it ended.
  goal: {
    reach: 'You reached the green pad at {sec} s',
    lap: 'One lap done at {sec} s',
    score: '{need} points at {sec} s',
    stops: 'All {need} stops made at {sec} s',
    distance: 'The safe zone, {need} m, at {sec} s',
    climb: 'You reached the green thing at {sec} s',
  },
  then: {
    goal: '.',
    time: ', then the time ran out at {sec} s.',
    storm: ', then the storm caught you.',
    fuel: ', then out of gas.',
    quit: ', then you stopped it at {sec} s.',
    held: ', then {bug} held the car.',
  },
  // What would stamp, when the playtest stamped nothing.
  how: {
    reach: 'Touch the green pad',
    lap: 'Drive one lap through the gates',
    score: 'Score {need} points',
    stops: 'Make all {need} stops',
    distance: 'Reach the safe zone, {need} m,',
    climb: 'Roll the cheese to the green thing',
  },
  toStamp: '{how} to stamp {features}.',
  // Before the drive, over the Play button: the goal, its cap, and what it stamps (play3-first: the first build's goal
  // was said only after the test, by "Nothing filed, nothing stamped.").
  before: '{how} within {cap} s to stamp {features}.',
  beforeNothing: '{how} within {cap} s. {why}',
  fixBefore: 'Nothing stamps until the filed bugs are fixed.',
  // A filed bug that holds the car before the goal (verify-playtest-w3k-r1: Trail West promised its three stops over a
  // filed bug that holds the car at the first).
  heldBefore: 'The filed bug “{bug}” holds the car, so nothing stamps until it is fixed.',
  // A test that may run past midnight still starts (play3-season: two tests cut at midnight filed nothing, and a third
  // was skipped for fear of it).
  late: 'The stream ends in {left} s: this test needs up to {needs}.',
  // The night's "What happened" line for a test the stream ended under (ui/screens/SummaryScreen.tsx happened).
  night: {
    none: 'The stream ended during a playtest of {build}: it had earned nothing yet.',
    kept: 'The stream ended during a playtest of {build}: it kept what it had, as Esc would ({what}).',
    stamped: '{features} stamped',
    filedOne: '1 bug filed',
    filed: '{n} bugs filed',
  },
  showed: '{features} showed a bug, so no stamp.',
  showedBug: '{features} showed a bug, so no stamp: {bugs}. Press B when a bug shows to file it.',
  fixFirst: 'Fix the filed bugs, then test again.',
  building: 'Nothing to stamp yet: {feature} is {pct}% built.',
  allStamped: 'Every feature of {build} is stamped.',
  // A newer build is out by the time this one's report is read; the car games are deleted as the mouse arrives.
  newer: 'The next test is {build}.',
  gone: 'You deleted this game. The next test is {build}.',
} as const

/**
 * On Gacha Gamblor's bet, and under the needle after "$20 a ball is": what the ball is to the channel (audience
 * stakeSize). A fact about the money and never chat's mood, which the stream's silence or a bored face can sink under any
 * ball.
 */
export const STAKE_TEXT = {
  small: 'small for {fans} fans',
  fair: 'so-so for {fans} fans',
  big: 'big for {fans} fans',
  wasted: 'wasted on {fans} fans',
} as const
export const STAKE_TITLE = {
  small: 'The bigger the channel, the bigger the ball it wants.',
  fair: 'The bigger the channel, the bigger the ball it wants.',
  big: 'A ball this big is a show here. The bar says how much of one: a small crowd makes less of it.',
  wasted: 'A smaller ball does as much for a crowd this size.',
} as const

// ---------- why interest falls (ui/live/WhyLine.tsx, from sim/systems/audience/why.ts) ----------

/**
 * One line under the top bar's interest needle while interest falls or day 1's floor holds it: why, in the audience
 * system's terms, and what to press (play-first10: a keys player typing a prompt with Gacha Gamblor idle on stream lost
 * 10-40 interest each time and nothing said why). Measured on day 1 and day 2 (notes/build-day1-w3h.md): over a 12 s
 * prompt typed with Gacha Gamblor idle on stream interest fell 15-16; with the code filling the stream (Alt+Enter) 3-8;
 * with the machine taken off air 18-19. So the line sends a typist to the code, not to taking the machine off.
 */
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
  quiet: 'Nobody is talking',
  bored: 'Your face reads bored',
  better: '{best} would hold chat better',
  // (user, 2026-12-21) "if you play cheap balls your audience is less interested."
  stake: '{bet} a ball is {stake}', // STAKE_TEXT, the words on the machine
  // (user, 2026-12-21) "that's when the "Deadwatch excitement" buff wears off": the owner's name for it, under the
  // needle while he plays and it lasts, and what chat feels before he does.
  excitement: 'Deadwatch excitement',
  excitementLeft: '{hours}h left', // stream hours of play
  excitementTitle: 'Chat missed Deadwatch. Playing it wears this off, and a day or two without it brings it back.',
  missed: 'Chat misses Deadwatch',
  asks: 'Questions go unanswered',
  // The money gone or interest near 0: the line names Deadwatch, free (user, 2026-12-19: "you do have to play deadwatch
  // to build up a critical audience again").
  noMoney: 'You burned it all',
  nearZero: 'Chat is nearly gone',
  codeWaits: 'Code waits for money', // hands on Deadwatch, the code on hold for money above the broke line
  floor: 'floor {floor}', // where the rate reads while day 1's floor holds interest
  fix: {
    code: 'code on stream',
    fill: 'fills the stream',
    spin: 'drops a ball',
    shoot: 'move and shoot',
    aim: 'aim at them', // autopilot: shots mostly nowhere near anyone
    moveAim: 'move your aim', // autopilot: the view barely turned with someone to shoot
    fire: 'shoot at them', // autopilot: not one shot with someone to shoot
    free: 'Deadwatch is free',
    play: 'play it',
    raise: 'raises the bet',
    gacha: 'Gacha Gamblor on',
    callout: 'talks',
    // verify-day1-w3h-r3: a drive with no input named T, and T says nothing while the hands do not play.
    playFirst: 'play, and T will talk',
    say: 'to talk',
    speak: 'say something',
    grin: 'grins',
    bigFace: 'pull a big face',
    show: 'on stream',
    drive: 'after the drive', // a playtest the hands drive: it ends by itself, then a key to another window
    answer: 'then 1 to 3',
  },
} as const

/**
 * A terminal that waits on the player, on the top bar with its key while it waits (play-first10: an ALLOW? sat behind
 * another tab for minutes). The words follow the key: Alt and the terminal's number go to it, then what answers it.
 */
export const WAIT_TEXT = {
  ask: 'Allow? 1 or 2',
  steer: 'Wrong turn {left}s',
  question: 'asks what next',
  // On a bar with room for a key and one word. A wrong turn keeps its seconds (play3: they went with the chip). A
  // question is "Next?", not "Asks", beside chat's Ask (verify-desk-w3k-r1: "Alt 4 Asks" sat beside "Alt 1 Ask").
  short: { ask: 'Allow?', steer: 'Steer {left}s', question: 'Next?' },
  title: '{name} waits for you. {key} goes there.',
  // Chat's tray under another window, or chat minimized (play3: an ask came and went under the open inbox): on the
  // bar, an ask with chat's key, and a rainbow name with the shout-out's.
  chatAsk: 'Chat asks',
  chatAskShort: 'Ask',
  chatAskTitle: 'An ask waits in chat. {key} goes there, then 1, 2 or 3 answers.',
  rainbow: 'Shout out {name}',
  rainbowShort: 'Shout',
  // The key fills the Say box; Enter says it (verify-desk-w3k-r1: the title said the key shouted them out).
  rainbowTitle: '{name} is new in chat. {key} puts a shout-out in the Say box, then ↵ says it.',
} as const

/** An ad read on the frame's edge while it is talked: whose, then how to talk it and its clock. */
export const READ_TEXT = {
  reading: '{sponsor} ad:',
  aloud: 'say it or ',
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
  held: '{n} new ↑', // mail that came while the arrows moved through the list, waiting above it
  heldTitle: 'New mail waits above the list so no row moves under the arrows. Click, or ↑ from the top, shows it.',
} as const

/** The Say box: what it says before a word is typed, and the key that has a typed line said. */
export const SAY_TEXT = {
  empty: 'Type to talk. CAPITALS to shout.',
  enter: '↵ say it',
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
  scammed: 'You paid {amount} to a stranger. The tell was right there.',
  tierUp: '{build} came out. Chat said GOTY. Chat says that a lot.',
  silent: 'Chat asked if you were okay. {fans} fans left without an answer.', // (user, 2026-12-15) silence costs fans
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

/** The clip of the day's caption by the moment's kind (audience moments carry these kinds). Others read "Moment". */
export const CLIP_NAMES: Record<string, string> = {
  jackpot: 'Jackpot',
  legendary: 'Legendary',
  epic: 'Epic',
  rare: 'Rare drop',
  common: 'A drop',
  'near miss': 'Near miss', // Gacha Gamblor's
  nearMiss: 'Near miss', // a playtest's
  broke: 'Broke',
  multikill: 'Multikill',
  headshot: 'Headshot',
  death: 'Died in Deadwatch',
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
  goal: 'Goal',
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
    net: 'NET',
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

// ---------- endings ----------
// economy.md: pick the first ending whose `when` holds, else one with none (Civilatum's pickEnding). The ending
// screen shows one of three kinds: published early, on time or late. Publishing is the only way a run ends
// (user, 2026-12-19): "let's not have a time limit or fail state."

/** When a won ending fits: early (by CLOCK.earlyBy), late (from CLOCK.lateFrom), or a feat of the run. */
export type EndingWhen = 'early' | 'late' | 'collab' | 'whale' | 'ramen' | 'mainCharacter'

export interface EndingText {
  title: string
  text: string
  when?: EndingWhen
}

export const WON_ENDINGS: readonly EndingText[] = [
  {
    // "the main game has barely any content, the DLC has all the content" (timeline.md, Dec 13, THE LAST DRIVE).
    title: 'Any% Prompt', when: 'early',
    text: 'Published on day {day}. Chat asked for DLC within a minute. You have three planned. For once, the base game '
      + 'has the content.',
  },
  {
    // "now we're entering prompt godhood" (prompts.md 4.37).
    title: 'Prompt Godhood', when: 'early',
    // Its words as written (verify-screens-w3i-r1: build-screens-w3i reworded it only to clear "never" from a search
    // for a run's verdict; this "never" is the joke, not a verdict).
    text: 'Day {day}, {clock}. You never wrote a line of code. You never read one either. It is out anyway.',
  },
  {
    title: 'It\'s Out', when: 'late',
    text: 'Published on day {day}. Chat stopped asking "is it out yet" around day 9. It is out. Chat says GOTY anyway.',
  },
  {
    title: 'Fashionably Late', when: 'late',
    text: '{day} days and {spent} in tokens. The mouse gets to the top in under a minute.',
  },
  {
    // From his Notepad during the call, screen (prompts.md 3.4).
    title: 'The Avengers of AI', when: 'collab',
    text: 'You shipped after the call. The Notepad is still open: ADMIN PANNEL, IS IT FUN with 21 question '
      + 'marks. It was fun.',
  },
  {
    // "Buddy, money is not my problem" (research/chat.md, Clip Arcade 3:44).
    title: 'Money Is Not My Problem', when: 'whale',
    text: 'Shipped with {money} still in the bank. You could have prompted harder. You will, next game.',
  },
  {
    title: 'Ramen Launch', when: 'ramen',
    text: 'Big Cheese is live and you have {money} left. Claude is on unpaid leave. He always was.',
  },
  {
    title: 'Main Character', when: 'mainCharacter',
    text: '{fans} fans watched you ship a game about a mouse on a cheese. Half of them make games now. Most are '
      + 'hallways.',
  },
  {
    title: 'Shipped It',
    text: 'Big Cheese is live. A mouse rolls a cheese up everything you ever deleted, and falls off. One review says '
      + '"absolute cinema". The review is yours.',
  },
  {
    // "once i'm done with this game, everybody's fired", verbatim as quoted by @RezAIT00 (twitter.md section 4).
    title: 'Everybody\'s Fired',
    text: 'The game is out and, as promised, everybody is fired. Claude has not noticed. He is playing it.',
  },
]

/** The ending screen's words (economy.md: Score). The kicker names how the run ended. */
export const ENDING_SCREEN = {
  kicker: { early: 'Published.', onTime: 'Published.', late: 'Published.' },
  // Said only once it is out, or in the score's own line; no screen calls a run late while it is played (user,
  // 2026-12-21: "a more relaxed experience").
  pace: { early: 'Early', onTime: 'On time', late: 'Fashionably late' },
  score: 'Published on day {day} at {clock}', // economy.md's own wording
  rank: 'Rank',
  best: 'Your best with {senses}: day {day} at {clock}',
  newBest: 'A new best with {senses}',
  senses: { keys: 'keys', mic: 'a microphone', micCamera: 'a microphone and camera' },
  stats: { days: 'Days', fans: 'Fans gained', earned: 'Earned', tokens: 'Spent on tokens', built: 'Built' },
  again: 'Go again',
} as const

/**
 * Rank by the day the game was published, best first: the latest day that still earns the title. The last has no
 * latest day: a run goes on until it publishes (user, 2026-12-19: "let's not have a time limit or fail state").
 */
export const RANKS: readonly { maxDay: number; rank: string }[] = [
  { maxDay: 4, rank: 'Prompt Godhood' }, // his phrase (prompts.md 4.37)
  { maxDay: 6, rank: 'Generational Prompter' }, // a guest's word for him (twitter.md section 2)
  { maxDay: 8, rank: 'Absolute Cinema' }, // his verdict (prompts.md section 10); the last of Early (CLOCK.earlyBy)
  { maxDay: 10, rank: 'Mega Cook' },
  { maxDay: 13, rank: 'Senior Vibe Coder' },
  { maxDay: 17, rank: 'Rageprompter' }, // his word (prompts.md 3.2); the last of On time (CLOCK.lateFrom)
  { maxDay: 25, rank: 'Neanderthal-Style Prompter' }, // his phrase (prompts.md 4.32)
  { maxDay: Infinity, rank: 'Writer of Slop Prompts' }, // "My job is to write slop prompt" (prompts.md 4.31)
]

// ---------- silence (build-silence-w3c) ----------
// (user, 2026-12-15) "You'll start losing followers and they'll say stuff in chat."

/** The night summary's line for the fans a day's long silences cost, under the fans it won or lost. */
export const SILENCE_TEXT = {
  fans: '{fans} left while you said nothing',
} as const

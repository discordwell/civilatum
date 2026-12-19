// Streamer Mode's words for the shop, the night summary and the endings. Curated from the writers' draft
// (.drafts/streamer/content/screens.ts, write-mail, 2026-12-14) by build-mail-w2, cut to what these screens use.
// The bench's cards, straps, spells, gauges and stream titles stay in the draft for the units that draw them.
//
// Budgets (look.md: the calm screens keep to 45 words outside their panels): a turn line <= 14 words, an ending's
// text <= 30 words, an upgrade's effect <= 24 words. content.test.ts holds them. A real line of xQc's carries its
// source in a comment; everything else is ours, in his style. Placeholders in braces are filled by the screen.

// ---------- the shop (the upgrades a bench section sells) ----------

/** The upgrades of economy.md's first version. Prices and rules are the simulation's (systems/upgrades). */
export type UpgradeId = 'autoSpin' | 'workers8' | 'workers16' | 'workers32' | 'caching'

export interface UpgradeText {
  name: string
  effect: string // exactly what it does, with the number the simulation uses
  flavor: string
}

export const UPGRADE_TEXT: Record<UpgradeId, UpgradeText> = {
  // (user, 2026-12-14) "There actually is an upgrade that makes Claude auto-spin for you."
  autoSpin: {
    name: 'Claude Auto-Spin',
    effect: 'On stream, Claude drops 1 ball a second at your bet while your hands are elsewhere. Stops under $1,000.',
    flavor: 'Claude drops the balls. You talk about the balls. Chat says he\'s not even clicking.',
  },
  workers8: {
    // "The cubicles need to be full." (prompts.md 1.6).
    name: 'The Cubicles',
    effect: 'Up to 8 agents working at once across all terminals, up from 4.',
    flavor: 'The cubicles need to be full.',
  },
  workers16: {
    // "i have a corporate warehouse, i have cubicles", verbatim caption (prompts.md 4.14).
    name: 'The Warehouse',
    effect: 'Up to 16 agents working at once across all terminals.',
    flavor: 'i have a corporate warehouse, i have cubicles',
  },
  workers32: {
    // "SWARM IT UNTIL THERE'S NO MORE FUCKING WATER IN THE LOCAL POND" (prompts.md 2.19).
    name: 'The Local Pond',
    effect: 'Up to 32 agents working at once across all terminals.',
    flavor: 'Swarm it until there is no more water in the local pond.',
  },
  caching: {
    name: 'Prompt Caching',
    effect: 'Tokens cost 25% less, in fast mode and regular mode.',
    flavor: 'It remembers every prompt you ever sent. Including the 3 AM ones.',
  },
}

/** Gacha Gamblor's bets unlock with fans, free (economy.md); the shop lists them so the player knows what is next. */
export const BET_TEXT = {
  title: 'Bigger bets',
  line: '{bet} unlocks at {fans} fans',
  open: '{bet} unlocked',
} as const

export const SHOP_TEXT = {
  title: 'Shop',
  owned: 'Owned',
  buy: 'Buy',
  locked: 'Needs {name}',
  short: '{price} · {amount} short',
  live: 'Buy upgrades before the stream',
  cap: 'Agents at once',
  guests: '+8 while a guest is on call',
  tech: 'Harness tech',
} as const

// ---------- the night summary ----------

export const SUMMARY_TEXT = {
  headline: { time: 'Stream over. 12 AM.', quit: 'You ended the stream at {clock}.', dead: 'Chat left at {clock}.' },
  next: 'Next day',
  streak: 'Dead streams in a row: {n} of 3',
  viewers: 'Viewers',
  fans: 'Fans',
  guestFans: '{fans} of them came with {guest}', // the day's guests by name: one guest an event
  guestFansOver: '{fans} came with {guest}, {rest} during the stream', // the guest's fans outnumber the day's gain
  avg: 'avg {avg}',
  peak: 'peak {peak}',
  happened: 'What happened',
  build: 'Build',
  buzz: 'Next guest: {name}', // (user, 2026-12-15) the guest meter, where the buzz meter was
  clip: 'Clip of the day',
  noClip: 'No reactions, no clip.',
  events: {
    tier: '{build} came out',
    guests: '{guest} on call, {answered} of {lines} answered',
    deals: 'Sponsors: {done} paid, {missed} pulled',
    scams: 'Scammed out of {amount}',
    mail: '{n} new emails, {open} waiting',
    mailOne: '1 new email, {open} waiting',
    talk: '{talk}% talking, {deadAir} s dead air',
    // play-w3f: "Reacted to 16 of 50 moments" never said what a moment is or which key reacts.
    reacted: 'Reacted to {reacted} of {moments} moments, like a jackpot or a kill: {how} within {sec} s',
    reactKeys: '= or -',
    reactMic: 'a yell, = or -',
    reactCamera: 'a big face, a yell, = or -',
  },
} as const

// (user, 2026-12-15) "All emails have to be responded to within a day." The summary counts the ones that lapsed.
export const SUMMARY_MAIL_TEXT = {
  lapsed: '{n} emails went unanswered',
  lapsedOne: '1 email went unanswered',
} as const

// ---------- starting over (ui/screens/RunMenu.tsx): the pause card and the bench's menu ----------

/**
 * The run menu (play-w3f: a saved run could not be started over). New run's question and its buttons are worded once,
 * with the front screen's, in src/front/streamerRun.ts (NEW_RUN_TEXT).
 */
export const RUN_TEXT = {
  menu: 'Run menu',
  front: '‹ Legends of Vibe Coding',
} as const

/** P in the Roblox window asks once before it publishes, since publishing ends the run (play-w3f: mouse-only). */
export const PUBLISH_TEXT = {
  ask: 'Publish VIBESLOP now?',
  detail: 'It ends the run on day {day}. P again to publish.',
} as const

/**
 * Under "Go live with" when the desk is in none of the layouts: going live keeps the desk as it is (play-first10: day 2
 * opened on yesterday's hand-made desk while the bench lit layout 1).
 */
export const LAYOUT_TEXT = {
  none: 'You go live with the desk as you left it. 1 to 4 picks a layout.',
} as const

/**
 * Under "Go live with" when the layout puts Gacha Gamblor on stream and the money cannot run it (play-w3f: a broke
 * player's Gacha layout went live idle, and nothing said money was why or that Overlock is free).
 */
export const IDLE_GACHA_TEXT = {
  ball: 'Gacha Gamblor needs {bet} a ball and you have {have}: on stream it would sit idle.',
  auto: 'Auto-Spin stops under {need} and you have {have}: Gacha Gamblor sits idle unless you drop the balls by hand.',
  overlock: 'Overlock is free: Alt+3 puts it on stream.',
} as const

// ---------- the run's goal (ui/bench/Panels.tsx RunGoal): day 1's bench, before the first Go live ----------

/**
 * What the run is, said once before the first stream (play-first10: at ten minutes none of three new players could say
 * how the run is scored). The front card says who you are; this says what VIBESLOP is, the goal, the deadline and the
 * score, true of build.publishable (every point in and every feature stamped), CLOCK.earlyBy, CLOCK.lastDay and the
 * ending screen's score (the day and the clock time of publishing, ranked by the day).
 */
export const RUN_GOAL_TEXT = {
  title: 'The goal',
  what: 'VIBESLOP is the Roblox game you vibe code on stream. Build it, stamp every feature in a playtest, then Publish.',
  score: 'Score: the day and hour you publish. Sooner is better: by day {early} is Early. The season ends after day {last}.',
} as const

// ---------- the new project's boost (ui/bench/Panels.tsx Gauges) ----------

/**
 * A new project's points count AGENTS.greenfield times until the first build (agents newProject). The Cost gauge says
 * so while it holds and, on the first bench after it ended, that it is over (play-first10: day 2's price a point read
 * three times day 1's with nothing said).
 */
export const BOOST_TEXT = {
  on: '{boost}× boost',
  over: '{boost}× boost over',
  ended: "The new project's {boost}× ended at {build}: a point counts once now.",
} as const

// ---------- the pace (ui/bench/pace.ts): the bench, the summary and the top bar's meter ----------

/**
 * Where the run is heading at the last stream day's pace (play-w3f: a careful player made 2% of the game a day and
 * nothing said so). The words of a day are the ending screen's (ENDING_SCREEN.pace), and past the season.
 */
export const PACE_TEXT = {
  title: 'At this pace',
  day: 'Published on day {day}.',
  never: 'Never published. Nothing is built yet.',
  built: 'Every point is in. Stamp the last {left} in playtests, then Publish.',
  builtOne: 'Every point is in. Stamp the last feature in a playtest, then Publish.',
  season: 'The season ends on day {last}.',
  yesterday: 'Yesterday: {from} to {to}.',
  sentence: 'At this pace: published on day {day}. The season ends on day {last}.',
  sentenceNever: 'At this pace: never published. The season ends on day {last}.',
  past: 'Past the season',
  short: 'at this pace: day {day}', // the top bar's line under its build meter
  shortNever: 'at this pace: never',
  next: '{left} points to {build}', // the same line on day 1, which has no pace yet
  // The night summary of day 1: the forecast and, when it runs past the season, the lever the next bench names.
  first: 'At this pace: day {day}. The season ends on day {last}.',
  firstNever: 'Nothing built yet. The season ends on day {last}.',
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
  broke: 'No money for a ball',
  empty: 'Nothing on stream',
  quiet: 'Nobody is talking',
  bored: 'Your face reads bored',
  better: '{best} would hold chat better',
  asks: 'Questions go unanswered',
  floor: 'floor {floor}', // where the rate reads while day 1's floor holds interest
  fix: {
    code: 'code on stream',
    fill: 'fills the stream',
    spin: 'drops a ball',
    shoot: 'move and shoot',
    free: 'Overlock is free',
    play: 'play it',
    gacha: 'Gacha Gamblor on',
    callout: 'talks',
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
  short: { ask: 'Allow?', steer: 'Steer', question: 'Asks' }, // on a bar with room for a key and one word
  title: '{name} waits for you. {key} goes there.',
} as const

// ---------- the levers (ui/bench/levers.ts): a line at each control, and the advice under the pace ----------

/**
 * What each control on the bench does to speed and to money, in one line at the control (play-w3f: Fast and Regular,
 * Type and Mash had no word of explanation, and nothing said Fast and terminals were the levers of pace). The numbers
 * in braces are the simulation's, filled by the bench.
 */
export const LEVER_TEXT = {
  fast: 'Fast: {speed}× the speed, {cost}× the money a second',
  typing: 'Mash: any key types the next letter. Sooner prompts, same price',
  // verify-teach-w3g-r2: "twice the points ... A point costs the same" measured 1.8 to 2.0× the points for 2.0× the
  // money in play (one pair of hands types for both; near the first build the new project's boost does not double),
  // while the levers' model counts exactly 2× (docs/BALANCE.md, the pace forecast).
  termsOne:
    'One job at a time. A second terminal runs another beside it: about twice the points, for twice the money a second.',
  terms: '{n} jobs at a time: about {n}× the points, for {n}× the money a second.',
  termsOneCapped:
    'One job at a time. A second terminal adds about {more}%: the worker cap of {cap} agents runs one {peak}-agent ' +
    'stage at a time.',
  termsCapped:
    'The worker cap of {cap} agents runs {fed} of these jobs at a time. The rest wait: {n} terminals make {x}× ' +
    'one\'s points.',
  cap: 'agents at once, all terminals together. A job that needs more waits; more agents, more money a second.',
  cards: {
    builder: '{sec} s at {points} pt/s and {money}/s',
    planner: '{sec} s at {money}/s. Builders after it: +{more}% points',
    tester: '{sec} s at {money}/s. Finds {found}% of logic bugs',
    judge: '{sec} s at {money}/s. Sends {caught}% of wrong turns back',
    swarm: 'Runs the next card as {n}: {points}× its points for {money}× its money',
    conductor: 'Prompts itself: no typing, {money}× the money',
  },
  // Clauses: the bench joins the levers it names together ("Open a second terminal and turn on Fast").
  levers: {
    terminal: 'open a {nth} terminal',
    fast: 'turn on Fast',
    swarm: 'buy the Swarm for SWARM IT',
    cap: 'raise the worker cap to {cap}',
    samePoint: 'a point costs about the same',
    point: 'a point costs {point}×',
    shop: '{price} in the shop',
  },
  inside: 'Cheapest way inside the season:',
  closest: 'Nothing you can afford brings it inside. Closest:',
  lever: '{says}: about day {day}, {why}.',
  leverNever: '{says}: {why}.',
  today: 'With today\'s changes: about day {day}.',
  todayNever: 'With today\'s changes: still nothing built.',
} as const

/** The one funny line under the summary's headline, by what defined the day. The first whose case holds. */
export type TurnWhen = 'died' | 'guests' | 'scammed' | 'tierUp' | 'silent' | 'bigSpend' | 'bestDay' | 'ended' | 'quiet'

export const TURN_LINES: Record<TurnWhen, string> = {
  died: 'The agents kept working through it. Nobody was watching.',
  guests: '{guest} dropped by. Chat watched code on purpose.',
  scammed: 'You paid {amount} to a stranger. The tell was right there.',
  tierUp: '{build} came out. Chat said GOTY. Chat says that a lot.',
  silent: 'Chat asked if you were okay. {fans} fans left without an answer.', // (user, 2026-12-15) silence costs fans
  bigSpend: '{spent} on tokens. The guys were very busy. Some of them were working.',
  bestDay: 'Best day yet: {peak} at the peak.',
  ended: 'You ended it early. Chat assumes you rage quit. Chat is right.',
  quiet: 'A normal day. Chat came, chat stayed, the guys cooked.',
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
  death: 'Died in Overlock',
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
  goal: 'Goal',
  emptyBaseplate: 'Empty baseplate',
  agent: 'Agent moment',
  firstSwarm: 'First swarm',
  firstConductor: 'First Conductor',
  steer: 'Steered',
  judge: 'The Judge',
  explosion: 'It blew up',
  sideQuest: 'Side quest',
  escapeOwner: 'How to escape my owner',
  burnRecord: 'Burn record',
  tierUp: 'New build',
  mergeConflict: 'Merge conflict',
  slam: 'Slam',
  pause: 'PAUSE IT',
  permission: 'Allow?',
  agentCap: 'Agent cap',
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
    upgrades: 'UPGRADES',
    scams: 'SCAMS',
    net: 'NET',
  },
  // How many tips came, beside TIPS (play-first10: "TIPS ×20" read as twenty times the money).
  tipCount: '({n})',
  footers: [
    'THANK YOU FOR SWARMING',
    'NO REFUNDS ON SLOP',
    'IT\'S A WRITE-OFF', // his line (prompts.md 4.4)
    'MAKE NO MISTAKES', // his line (prompts.md 2.1)
    'SEE YOU TOMORROW AT 12 PM',
  ],
} as const

// ---------- endings ----------
// economy.md: pick the first ending whose `when` holds, else one with none (Civilatum's pickEnding). The ending
// screen shows one of five kinds: published early, on time or late, the channel died, or the season ran out.

/** When a won ending fits: early (by CLOCK.earlyBy, day 6), late (day 11 or later), or a feat of the run. */
export type EndingWhen = 'early' | 'late' | 'collab' | 'whale' | 'ramen' | 'mainCharacter'

/**
 * How far VIBESLOP got, for a lost run's words: nothing built at all, a start on the Baseplate (some of the car, no
 * build yet), some builds (CAR GAME to Trail West), or Last Exit on its way. A lost ending with none fits any.
 * Regression (play-w3d, 2026-12-17): "One build, very well lit" ended a run that never built anything; then
 * (verify-shell-w3e-r1) "not one line of VIBESLOP" ended one at 290 points, beside Built 2%.
 */
export type EndingBuilt = 'none' | 'started' | 'part' | 'nearly'

export interface EndingText {
  title: string
  text: string
  when?: EndingWhen
  built?: EndingBuilt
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
    text: 'Day {day}, {clock}. You never wrote a line of code. You never read one either. It is out anyway.',
  },
  {
    title: 'It\'s Out', when: 'late',
    text: 'Published on day {day}. Chat stopped asking "is it out yet" around day 9. It is out. Chat says GOTY anyway.',
  },
  {
    title: 'Fashionably Late', when: 'late',
    text: '{day} days and {spent} in tokens. The storm in Last Exit moves faster than development did.',
  },
  {
    // His Notepad during the call, verbatim, screen (prompts.md 3.4).
    title: 'The Avengers of AI', when: 'collab',
    text: 'You shipped after the call. The Notepad is still open: SPELLS, ADMIN PANNEL, IS IT FUN with 21 question '
      + 'marks. It was fun.',
  },
  {
    // "Buddy, money is not my problem" (research/chat.md, Clip Arcade 3:44).
    title: 'Money Is Not My Problem', when: 'whale',
    text: 'Shipped with {money} still in the bank. You could have swarmed harder. You will, next game.',
  },
  {
    title: 'Ramen Launch', when: 'ramen',
    text: 'Last Exit 1.0 is live and you have {money} left. The agents are on unpaid leave. They always were.',
  },
  {
    title: 'Main Character', when: 'mainCharacter',
    text: '{fans} fans watched you ship a game where Grandma rides on the roof. Half of them make games now. Most are '
      + 'hallways.',
  },
  {
    title: 'Shipped It',
    text: 'Last Exit 1.0 is live. You pack the car, the storm comes, Grandma screams loudest. One review says '
      + '"absolute cinema". The review is yours.',
  },
  {
    // "once i'm done with this game, everybody's fired", verbatim as quoted by @RezAIT00 (twitter.md section 4).
    title: 'Everybody\'s Fired',
    text: 'The game is out and, as promised, everybody is fired. The agents have not noticed. They are playing it.',
  },
]

/** Three dead streams in a row (economy.md: "Lose: the channel died"). */
export const DEAD_ENDINGS: readonly EndingText[] = [
  {
    title: 'Chat Left', built: 'none',
    text: 'Three streams in a row, chat left before midnight. Nobody watched, and nothing was built to watch. '
      + 'VIBESLOP is still a folder.',
  },
  {
    title: 'Chat Left', built: 'started',
    text: 'Three streams in a row, chat left before midnight. The agents got as far as a grey box on a baseplate. '
      + 'Nobody saw it.',
  },
  {
    title: 'Chat Left', built: 'part',
    text: 'Three streams in a row, chat left before midnight. The agents kept building anyway. VIBESLOP is {pct}% '
      + 'built and nobody saw it.',
  },
  {
    title: 'Chat Left', built: 'nearly',
    text: 'Three streams in a row, chat left before midnight, with Last Exit {pct}% built. The storm was coming. '
      + 'Chat did not wait for it.',
  },
  {
    // (user, 2026-12-14) "This is streaming." The owner's words for the empty stream box.
    title: 'This Is Streaming',
    text: 'For three days the box said "This is streaming." It was right. It was not entertaining.',
  },
  {
    title: 'Unwatchable',
    text: 'Chat said it three days running, and chat was right. The game is {pct}% built and 0% watched.',
  },
]

/** Day 20 ended without publishing (economy.md: "Chat moved on."). */
export const SEASON_ENDINGS: readonly EndingText[] = [
  {
    // "and remember, don't use your brain. use AI. bye." (prompts.md 4.41).
    title: 'Season Over', built: 'none',
    text: 'Twenty days of streaming and VIBESLOP is still an empty baseplate. Chat had a great time. Remember: '
      + 'don\'t use your brain. Use AI. Bye.',
  },
  {
    title: 'Just Chatting', built: 'none',
    text: 'Twenty days, {fans} fans, not one line of VIBESLOP. Best stream on the platform. Worst game studio.',
  },
  {
    // "next game" (prompts.md 2.28).
    title: 'Next Game', built: 'none',
    text: 'Twenty days, no game. You open a new folder called VIBESLOP 2. VIBESLOP 1 is also empty.',
  },
  {
    // "and remember, don't use your brain. use AI. bye." (prompts.md 4.41).
    title: 'Season Over', built: 'started',
    text: 'Twenty days of streaming and VIBESLOP is a baseplate and the start of a car. Chat had a great time. '
      + 'Remember: don\'t use your brain. Use AI. Bye.',
  },
  {
    title: 'Just Chatting', built: 'started',
    text: 'Twenty days, {fans} fans, and a car that does not drive yet. Best stream on the platform. Worst game '
      + 'studio.',
  },
  {
    // "next game" (prompts.md 2.28).
    title: 'Next Game', built: 'started',
    text: 'Twenty days, no launch. You open a new folder called VIBESLOP 2. VIBESLOP 1 is a baseplate and half a car.',
  },
  {
    title: 'Chat Moved On', built: 'part',
    text: 'Day 20. The game is {pct}% built. Chat moved on to a new streamer who also vibe codes. He makes no '
      + 'mistakes.',
  },
  {
    // "and remember, don't use your brain. use AI. bye." (prompts.md 4.41).
    title: 'Season Over', built: 'part',
    text: 'Twenty days and {spent} in tokens for a game {pct}% built. Very well lit, though. Remember: don\'t use '
      + 'your brain. Use AI. Bye.',
  },
  {
    // "You're fired. No, you're rehired." (xqcstack, prompts.md 9.14); "next game" (prompts.md 2.28).
    title: 'Next Game', built: 'part',
    text: 'Twenty days, no launch. You open a new folder called VIBESLOP 2 and rehire everyone. Nobody asked them.',
  },
  {
    title: 'So Close', built: 'nearly',
    text: 'Day 20 ended with Last Exit {pct}% built. Like the family in it, you were one stretch of road from safety.',
  },
  {
    // "and remember, don't use your brain. use AI. bye." (prompts.md 4.41).
    title: 'Season Over', built: 'nearly',
    text: 'Twenty days and {spent} in tokens. Last Exit is {pct}% built and very well lit. Remember: don\'t use your '
      + 'brain. Use AI. Bye.',
  },
  {
    // "You're fired. No, you're rehired." (xqcstack, prompts.md 9.14); "next game" (prompts.md 2.28).
    title: 'Next Game', built: 'nearly',
    text: 'Twenty days, no launch, {pct}% of a real game. You open a folder called VIBESLOP 2 and rehire everyone. '
      + 'Nobody asked them.',
  },
]

/** The ending screen's words (economy.md: Score). The kicker names how the run ended. */
export const ENDING_SCREEN = {
  kicker: {
    early: 'Published.', onTime: 'Published.', late: 'Published.', channel: 'Chat left.', season: 'Chat moved on.',
  },
  pace: { early: 'Early', onTime: 'On time', late: 'Late' },
  score: 'Published on day {day} at {clock}', // economy.md's own wording
  rank: 'Rank',
  best: 'Your best with {senses}: day {day} at {clock}',
  newBest: 'A new best with {senses}',
  senses: { keys: 'keys', mic: 'a microphone', micCamera: 'a microphone and camera' },
  stats: { days: 'Days', fans: 'Fans gained', earned: 'Earned', tokens: 'Spent on tokens', built: 'Built' },
  again: 'Go again',
} as const

/** Rank by the day the game was published, best first: the latest day that still earns the title. */
export const RANKS: readonly { maxDay: number; rank: string }[] = [
  { maxDay: 3, rank: 'Prompt Godhood' }, // his phrase (prompts.md 4.37)
  { maxDay: 4, rank: 'Generational Prompter' }, // a guest's word for him (twitter.md section 2)
  { maxDay: 6, rank: 'Conductor at the Orchestra' }, // his post (prompts.md 3.1)
  { maxDay: 8, rank: 'Mega Cook' },
  { maxDay: 10, rank: 'Senior Swarmer' },
  { maxDay: 13, rank: 'Rageprompter' }, // his word (prompts.md 3.2)
  { maxDay: 16, rank: 'Neanderthal-Style Prompter' }, // his phrase (prompts.md 4.32)
  { maxDay: 20, rank: 'Writer of Slop Prompts' }, // "My job is to write slop prompt" (prompts.md 4.31)
]

// ---------- silence (build-silence-w3c) ----------
// (user, 2026-12-15) "You'll start losing followers and they'll say stuff in chat."

/** The night summary's line for the fans a day's long silences cost, under the fans it won or lost. */
export const SILENCE_TEXT = {
  fans: '{fans} left while you said nothing',
} as const

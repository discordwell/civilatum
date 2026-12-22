// Streamer Mode's words for the shop, the night summary and the endings. Curated from the writers' draft
// (.drafts/streamer/content/screens.ts, write-mail, 2026-12-14) by build-mail-w2, cut to what these screens use.
// The bench's cards, straps, spells, gauges and stream titles stay in the draft for the units that draw them.
//
// Budgets (look.md: the calm screens keep to 45 words outside their panels): a turn line <= 14 words, an ending's
// text <= 30 words, an upgrade's effect <= 24 words. A real line of xQc's carries its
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
 * beside their one user, in ui/screens/RunMenu.tsx (NEW_RUN_TEXT).
 */
export const RUN_TEXT = {
  menu: 'Run menu',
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
 * player's Gacha layout went live idle, and nothing said money was why or that Deadwatch is free).
 */
export const IDLE_GACHA_TEXT = {
  ball: 'Gacha Gamblor needs {bet} a ball and you have {have}: on stream it would sit idle.',
  auto: 'Auto-Spin stops under {need} and you have {have}: Gacha Gamblor sits idle unless you drop the balls by hand.',
  // The key as this machine's cap reads it (ui/KeyCap: ⌥3 on a Mac): "Alt+3" was wrong on a Mac.
  deadwatch: 'Deadwatch is free: {key} puts it on stream.',
} as const

// ---------- the run's goal (ui/bench/Panels.tsx RunGoal): day 1's bench, before the first Go live ----------

/**
 * What the run is, said once before the first stream (play-first10: at ten minutes none of three new players could say
 * how the run is scored). Streamer Mode is its own page with no front screen (user, 2026-12-20: "each should be its own
 * thing"), so nothing else says who you are: this says it first, then what VIBESLOP is, the goal and the score, true of
 * build.publishable (every point in and every feature stamped) and the clock's lines (CLOCK.earlyBy, lateFrom), which
 * the ending screen reads the same way. Who you are and what pays: "premise is that you are xqc, the streamer, and you
 * are trying to vibe code a Roblox game" and "You get money from audience engagement" (user, 2026-12-14); the money
 * system pays from chat (subs, donations, sponsors) and the agents bill it. No day ends the run (user, 2026-12-19):
 * "let's not have a time limit or fail state. if you suck as a player or didn't realize the uprade menu existed you can
 * still brute-force it."
 */
export const RUN_GOAL_TEXT = {
  title: 'The goal',
  // (user, 2026-12-21) "I'd like you to choose your channel name at the beginning": the view fills {Ch} with it.
  what:
    'You are {Ch}, live on stream: keep chat entertained, because chat pays for the agents that code. VIBESLOP is the '
    + 'Roblox game you vibe code on stream. Build it, stamp every feature in a playtest, then Publish.',
} as const

/**
 * The score in one light line, on day 1's goal and under every bench's pace, in the ending screen's words. The last word
 * has no end (user, 2026-12-19: "let's not have a time limit or fail state"), and nothing in it hurries anybody (user,
 * 2026-12-21): "fundamentally, it's sort of a more relaxed experience. You're role-playing as a millionaire, highly
 * successful streamer. It's going to be kind of fun. It's going to be kind of chill."
 */
export const SCALE_TEXT =
  'Your score is the day it comes out: {early} by day {earlyBy}, {onTime} by day {onTimeTo}, {late} after. No day is too late.'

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
  },
  // The drive ended before its goal.
  time: 'Out of time at {sec} s: {progress}.',
  storm: 'The storm caught you: {progress}.',
  fuel: 'Out of gas: {progress}.',
  quit: 'You stopped it at {sec} s: {progress}.',
  // A bug already filed held the car for good (play3-season: Trail West's stop card held the car at Dry Fork until
  // the cap after its bug was filed): the test is done for this build.
  held: '{bug} held the car at {sec} s: {progress}. Done until it is fixed.',
  // The stream ended under the test (play3-season: tests cut at midnight filed nothing): it keeps what Esc would.
  stream: 'The stream ended {sec} s into the test: it keeps what it had, as Esc would.',
  empty: 'There is nothing to play yet: an empty plate.', // the Baseplate, which has no car and no goal
  falls: { one: 'You fell off the map once.', more: 'You fell off the map {n} times.' },
  // The goal, by its kind; then, when the drive went on past it, how it ended.
  goal: {
    reach: 'You reached the green pad at {sec} s',
    lap: 'One lap done at {sec} s',
    score: '{need} points at {sec} s',
    stops: 'All {need} stops made at {sec} s',
    distance: 'The safe zone, {need} m, at {sec} s',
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
  },
  toStamp: '{how} to stamp {features}.',
  // Before the drive, over the Play button: the goal, its cap, and what it stamps (play3-first: the first build's goal
  // was said only after the test, by "Nothing filed, nothing stamped.").
  before: '{how} within {cap} s to stamp {features}.',
  beforeNothing: '{how} within {cap} s. {why}',
  fixBefore: 'Nothing stamps until the filed bugs are fixed.',
  // A filed bug that holds the car before the goal (verify-playtest-w3k-r1: Trail West promised its three stops over a
  // filed stop card that holds the car at the first).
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
} as const

// ---------- the pace (ui/bench/pace.ts): the bench, the summary and the top bar's meter ----------

/**
 * Where the run is heading at the last stream day's pace (play-w3f: a careful player made 2% of the game a day and
 * nothing said so). The words of a day are the ending screen's (ENDING_SCREEN.pace): Early, On time, Late, and Late has
 * no end (user, 2026-12-19: "let's not have a time limit or fail state"). It informs; nothing in it is a verdict.
 */
export const PACE_TEXT = {
  title: 'At this pace',
  day: 'Published on day {day}.',
  none: 'No pace yet: nothing is built.',
  built: 'Every point is in. Stamp the last {left} in playtests, then Publish.',
  builtOne: 'Every point is in. Stamp the last feature in a playtest, then Publish.',
  // verify-playtest-w3k-r2: a test the stream ended under stamped the last four features, and the night said "Stamp
  // the last 0 features in playtests, then Publish."
  builtAll: 'Every point is in and every feature is stamped. Publish on stream: P in the Roblox window.',
  yesterday: 'Yesterday: {from} to {to}.',
  sentence: 'At this pace: published on day {day}.',
  // The top bar's line under its build meter, and its tooltip: the day and its word (verify-screens-w3i-r1: the word
  // was only the line's colour).
  short: 'at this pace: day {day}, {word}',
  shortDay: 'at this pace: day {day}', // past On time: the day alone, no word (user, 2026-12-21: "kind of chill")
  tip: 'At this pace: published on day {day}, {word}.',
  shortNone: 'no pace yet: nothing built',
  next: '{left} points to {build}', // the same line on day 1, which has no pace yet
  // The night summary of day 1: the day the run publishes if the next days go as this one did on this desk, with no
  // word for it (build-lever-w3q: "Late" on the first night read as a verdict on a player who had not yet had a bench
  // that weighs a lever), and then the lever the next bench names.
  first: 'At today\'s pace it comes out on day {day}. Day 1 is for finding the buttons.',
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

/**
 * The Say box while a line is typed and not sent: chat hears nothing of it until Enter (play3: the box read "Talking"
 * beside the needle's "Nobody is talking"). The mouth says the line is not said yet, the key says what sends it.
 */
export const SAY_TEXT = {
  unsaid: 'Unsaid',
  enter: '↵ say it',
} as const

// ---------- the levers (ui/bench/levers.ts): a line at each control, and the advice under the pace ----------

/**
 * What each control on the bench does to speed and to money, in one line at the control (play-w3f: Fast and Regular,
 * Type and Mash had no word of explanation, and nothing said Fast and terminals were the levers of pace). The numbers
 * in braces are the simulation's, filled by the bench.
 */
export const LEVER_TEXT = {
  fast: 'Fast: {speed}× the speed, {cost}× the money a second',
  // play3-season: "Sooner prompts, same price" had one right answer and said nothing of what Type gives: talking while
  // typed keys go in fills the two-track combo (chat's HOW) at twice the rate of mashed ones (sim/systems/senses,
  // SENSES.twoTrackUp). verify-bench-w3o-r1: kept as short as the old line, or Go live and the harness tabs wrap.
  typing: 'Mash: any key types. Typing while you talk wows chat 2× sooner',
  // play3-season: the line said "about twice the points", and for the scripted person, who types every prompt, a second
  // terminal made 1.7× the points on day 2 and a third and fourth far less (ui/bench/hands.ts): the model's figure.
  termsOne: 'One job at a time. A second makes about {more}× the points for one pair of hands, and {more}× the prompts to type.',
  terms: '{n} jobs at a time. A {nth} makes about {more}× the points for one pair of hands, and {more}× the prompts.',
  termsMax: '{n} jobs at a time: every terminal the desk holds.',
  termsStopped: 'The strap has no Builder: no terminal builds until one is in a sleeve.',
  // verify-teach-w3g-r1: on a cap of 4 with a 3-agent stage, one terminal promised twice the points the cap ran.
  termsOneCapped: 'One job at a time. A second adds about {add}%: the worker cap of {cap} agents runs about {x} of these jobs at once.',
  termsCapped: '{n} terminals, and the worker cap of {cap} agents runs about {x} of their jobs at once: a {nth} adds about {add}%.',
  // verify-bench-w3o-r1: "a third adds nothing" beside "Open a third terminal and buy the Chest Rig" read as a
  // contradiction; the line is of the strap as it stands (a bigger strap's longer jobs leave the cap room).
  termsFull: '{n} terminals, and the worker cap of {cap} agents runs about {x} of their jobs at once: on this strap a {nth} adds nothing.',
  cap: 'agents at once, all terminals together. A job that needs more waits; more agents, more money a second.',
  cards: {
    builder: '{sec} s at {points} pt/s and {money}/s',
    planner: '{sec} s at {money}/s. Builders after it: +{more}% points',
    tester: '{sec} s at {money}/s. Finds {found}% of logic bugs',
    judge: '{sec} s at {money}/s. Sends {caught}% of wrong turns back',
    swarm: 'Runs the next card as {n}: {points}× its points for {money}× its money',
    conductor: 'Prompts itself: no typing, {money}× the money',
  },
  // Clauses: the bench joins the levers it names into one sentence ("Buy the Swarm and the Climbing Harness, then fill
  // harness 1 from its COOK IT recipe"). A card or strap bought builds nothing until a sleeve holds it.
  levers: {
    terminal: 'open a {nth} terminal',
    terminals: 'open the {nths} terminals',
    fast: 'turn on Fast',
    buy: 'buy {names}',
    names: {
      swarm: 'the Swarm',
      planner: 'the Planner',
      caching: 'Prompt Caching',
      workers8: 'the Cubicles (8 agents at once)',
      workers16: 'the Warehouse (16 agents at once)',
      workers32: 'the Local Pond (32 agents at once)',
      climbing: 'the Climbing Harness',
      chestRig: 'the Chest Rig',
      racing: 'the Racing Harness',
      exo: 'the Exo Rig',
      conductor: 'the Conductor',
    },
    recipe: 'fill harness {n} from its {spell} recipe',
    // The Conductor works only on a head ring, and COOK IT's recipe leaves the ring empty (verify-bench-w3o-r2).
    ring: 'put the Conductor on harness {n}\'s head ring',
    ringIt: 'put it on harness {n}\'s head ring',
    ringToo: 'put the Conductor on its head ring',
    then: 'then {recipe}',
    samePoint: 'a point costs about the same',
    point: 'a point costs {point}×',
    shop: '{price} in the shop',
  },
  // Under the forecast, whatever its word (play3-season: "On time names no lever"): the lever the money carries that
  // brings the day soonest for one pair of hands and keeps the stream, or, when none is affordable, the one that needs
  // least, with what it needs and what earns it (land-day1-w3h: money binds, so most new players can afford no lever on
  // day 2).
  sooner: 'To publish sooner:',
  // Short of money is the edge of what you can burn tonight, with what to do about it, never ruin (user, 2026-12-21:
  // "You're role-playing as a millionaire, highly successful streamer").
  wanting: 'The next thing to burn money on:',
  // The first night says them of the next bench, in the bench's own header words ("Before the stream").
  nightSooner: 'Before tomorrow\'s stream, to publish sooner:',
  nightWanting: 'The next thing to burn money on:',
  // Levers bring the day sooner and each adds typing: none is the advice or has a button (play3-season: the first lever
  // each morning, a terminal or Fast, made a keys stream worse each time; verify-bench-w3o-r1: the Swarm offered beside
  // its cost on day 2 made the person more points and less income on 16 of 16 benches). Each control says what it does
  // under it.
  // verify-bench-w3o-r2: "Each lever that brings it sooner ..." said "lever", explained nowhere, and a broke new player's
  // first night heard nothing of money: the line names them, and when the money cannot carry one, that chat pays.
  costly: '{kinds} would bring the day sooner, but {each} prompts to type while chat waits.',
  costlyUnpaid: '{kinds} would bring the day sooner once chat pays for {them}, but {each} prompts to type while chat waits.',
  costlyEach: 'each adds',
  costlyIt: 'it adds',
  kinds: { fast: 'Fast', fill: 'the {spell} recipe', ring: 'the Conductor on the ring' },
  // Read after a lever, Prompt Caching included, which runs nothing by itself.
  short: 'With tokens till midnight that is {need} in hand, {missing} more than you have. Chat pays: the last stream made {earned}.',
  // verify-lever-w3q-r1: the bench's own lever, four terminals, then $28,000 in the shop: the money ran out at 190 s and
  // the stream died, and nothing on the bench had said the desk now outran the money.
  deskShort: 'This desk can burn more than you have tonight: {need} in hand lasts it to midnight, {missing} more than there is.',
  // The first night's, of the lever to save for: the bench's words, less the shortfall and Fast's cheaper point.
  nightShort: 'With tokens till midnight that is {need} in hand. Chat pays: this stream made {earned}.',
  // With Fast on and no lever the money can carry: the cheaper point (levers.ts needOf).
  regular: 'Fast burns more than chat pays for: in Regular a point costs {point}×, so the same money builds more.',
  // play3-holes: "Keep a prompt in every terminal" beside two terminals held two days on one Allow card. Not said while
  // the worker cap holds the desk, which the bench names no lever for (verify-bench-w3o-r1: it read as untrue beside the
  // terminals line saying the cap holds them).
  // Said only of what is so (verify-money-w3t-r1: "Nothing left to buy or turn on" with Fast off and the Swarm on sale):
  // every terminal open, Fast on and nothing on sale that builds faster; or the last points a few hours away.
  maxed: 'Every terminal is open, Fast is on, and nothing in the shop builds much faster. This is what full burn looks like.',
  close: 'The last points land before midnight at this pace.',
  // As a multiple of the pace, not two shares of the build (verify-bench-w3o-r1: "Day 36 needs about 3% ...; this pace
  // makes 2%" for 2.7555% against 2.7532%, and the pace counts agents' work where "Yesterday: 0% to 4%" beside it counts
  // build points: a new project's boost and a guest's visit make the two differ).
  needs: 'Day {day} needs about {x}× this pace.',
  needsClose: 'Day {day} needs a little more than this pace.',
  lever: '{says}: about day {day}, {sooner}, {why}.',
  // Prompt Caching builds no faster: what it takes off the rest of the build's bill is more than its price.
  saver: '{says}: {why}, and the rest of the build costs about {saves} less.',
  // After a lever that adds typing, in its own line (build-lever-w3q: the score is the day of publishing, and such a
  // lever brought it sooner on nearly every bench measured; the income it costs is said, not a veto).
  typingCost: 'It adds prompts to type, and chat pays less while you type.',
  soonerOne: '1 day sooner',
  soonerMany: '{n} days sooner',
  soonerHour: '1 hour sooner',
  soonerHours: '{n} hours sooner',
  today: 'With today\'s changes: about day {day}.',
  todayNone: 'With today\'s changes: still nothing built.',
  // verify-bench-w3o-r1: a run 475 points in with its strap emptied heard "still nothing built".
  todayStopped: 'With today\'s changes: nothing more is built. The strap has no Builder.',
  // play3-season: the Planner made Speed, Cost and Bugs better and the forecast three days later, and nothing said why.
  later: {
    speed: 'Later: each job builds slower (Speed).',
    hands: 'Later: more prompts to type for the same points (Hands).',
    // fix-bench-w3o-r2: under the worker cap a costlier point is fewer points a second, and the line named no gauge.
    cost: 'Later: each point takes more agent time, and the worker cap holds the agents (Cost).',
  },
  // verify-bench-w3o-r3: every gauge as printed read the same or worse and the day came one sooner. Said only then: the
  // change is under what the gauges print.
  soonerBy: {
    speed: 'Sooner: each job builds a little faster (Speed).',
    hands: 'Sooner: a little less typing for the same points (Hands).',
    cost: 'Sooner: each point takes a little less agent time, and the worker cap holds the agents (Cost).',
  },
} as const

/**
 * What waits for the player on the bench that the pace and its lever do not say (ui/bench/notes.ts; play3-holes): a
 * terminal held on an Allow card, a guest missed yesterday, a bought strap's empty sleeves, a run with nothing built.
 */
export const BENCH_NOTE_TEXT = {
  // play3-holes: two days on one Allow card built nothing and the bench said "Keep a prompt in every terminal".
  allowOne: '{names} waits on an Allow card: it builds nothing until you answer.',
  allowMany: '{names} wait on Allow cards: they build nothing until you answer.',
  allowKey: 'goes there live, then 1 or 2.',
  // play3-holes: a lapsed invite was "6 emails went unanswered" and nothing more.
  missed: '{guest}\'s invite lapsed yesterday. The guest meter is at {meter}%: {next} writes when it fills.',
  // play3-holes: after the Chest Rig the gauges and the forecast stood still and nothing said its sleeves were empty.
  sleevesOne: 'Sleeve {sleeves} of the {strap} is empty on {spell}: drag a card in, or fill it from the strap\'s tag.',
  sleevesMany: 'Sleeves {sleeves} of the {strap} are empty on {spell}: drag cards in, or fill them from the strap\'s tag.',
  // Every point in: what the money is for now (ui/bench/notes.ts burnNote). Fixes still take a prompt each
  // (verify-money-w3t-r1: "The build needs no more tokens" stood beside four terminals asking for a fix).
  burnBuilt: 'Only fixes still take tokens.',
  burnLast: 'The last points cost about {bill}.',
  burn: 'Burn the rest on the show: {have} is {hours} of {bet} balls.',
  burnUp: 'The next thing to burn it on: {bet} a ball. {have} is about {n} of them.',
  burnNext: 'The next thing to burn it on: {bet} a ball, which opens at {fans} fans. You have {now}.',
  burnStream: 'a whole stream',
  burnHours: 'about {n} hours',
  burnKey: 'goes there live, then ] raises the bet.',
  burnTens: 'goes there live, then X drops ten at once.',
  // play3-holes: day 30 at 0 points said only "No pace yet: nothing is built."
  start: 'Nothing is built until a prompt goes out.',
  startKey: 'goes to a terminal: type its prompt and send it.',
} as const

/**
 * The way back after a dead stream, on its night and on a broke or far-down channel's bench (user, 2026-12-19: "If you
 * really run dead streams and burn yourself into poverty you just lose audience each time and you do have to play
 * deadwatch to build up a critical audience again. but you can do that"). A dead stream costs fans and nothing else,
 * and Deadwatch costs nothing to play. No count of dead streams: none of them ends anything.
 */
export const WAY_BACK_TEXT = {
  fans: '{fans} fans left today.', // the night: the day's fans, open less close
  // Shorter by four words since the climb's distance joined the night (its 45-word budget, screens.render.test).
  kept: 'Your money and the build stay.',
  way: 'The way back: Deadwatch is free.',
  key: '{key} puts it on stream.',
  dead: '{fans} fans left with chat yesterday, and nothing else.', // the bench after a dead stream
  deadNone: 'Chat left yesterday. It cost nothing else.',
  // The bench of a broke channel (user, 2026-12-21: "a millionaire, highly successful streamer"): spent, not ruined.
  broke: 'You burned it all. Chat pays again once you are live: tokens and balls wait for it.',
  // Something in hand, and not enough for a job: what gets the first terminal building again, and that chat pays for it.
  dry: 'You burned through it: a prompt needs {need} in hand to start. Chat pays once you are live.',
  dryThin: 'You burned nearly all of it: what is left keeps one terminal at work for {sec} s. Chat pays once you are live.',
  dryFast: 'In Regular it lasts longer.',
  dryOne: 'You burned through it, and a job stopped. It goes on at {need} in hand. Chat pays once you are live.',
  dryMany: 'You burned through it, and {n} jobs stopped. One goes on at {need} in hand, all of them at {all}. Chat pays once you are live.',
  // play3-holes: on a guest day at $0 the bench said the money was gone, and the guest's credit paid $10,000 of tokens.
  // verify-bench-w3o-r1: it still opened "The money is gone, but ...": the guest's credit is said alone.
  brokeGuest: '{guest}\'s invite {when}: accepted, it brings {credit} of token credit for code.',
  guestGoLive: 'comes when you go live',
  guestInbox: 'waits in the inbox',
  // How far the climb has come, wherever the way back is named (play3: from 20,000 fans to the critical audience the
  // bench went silent, and nothing said how far). The critical audience is money criticalFans(), read from the sim.
  // No "back": the floored bench said "2,000 of 31,973 fans back" with none come back (verify-desk-w3k-r1).
  climb: 'Fans: {fans} of {critical}.',
  // The bench has room to say what the number is (desk's nit: "Fans: 2,000 of 31,973." said so only on hover).
  climbBench: 'Fans: {fans} of the {critical} a stream needs to pay for code.',
  climbWhy: 'At {critical} fans a stream pays for code again: the critical audience.', // the climb's title
  came: '{fans} fans came back today.', // the night of a climbing day: the day's close less its open
  cameNone: 'No fans came back today.',
} as const

/** The one funny line under the summary's headline, by what defined the day. The first whose case holds. */
export type TurnWhen =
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
  died: 'The agents kept working through it. Nobody was watching.',
  diedIdle: 'Nobody was watching. No agent was working either.', // a dead day no agent ran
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
  quietIdle: 'A quiet day. Chat came, chat stayed. No agent ran.', // play3: "the guys cooked" on a day none ran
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
  { maxDay: 3, rank: 'Prompt Godhood' }, // his phrase (prompts.md 4.37)
  { maxDay: 5, rank: 'Generational Prompter' }, // a guest's word for him (twitter.md section 2)
  { maxDay: 7, rank: 'Conductor at the Orchestra' }, // his post (prompts.md 3.1); the last of Early (CLOCK.earlyBy)
  { maxDay: 9, rank: 'Mega Cook' },
  { maxDay: 12, rank: 'Senior Swarmer' },
  { maxDay: 16, rank: 'Rageprompter' }, // his word (prompts.md 3.2); the last of On time (CLOCK.lateFrom)
  { maxDay: 24, rank: 'Neanderthal-Style Prompter' }, // his phrase (prompts.md 4.32)
  { maxDay: Infinity, rank: 'Writer of Slop Prompts' }, // "My job is to write slop prompt" (prompts.md 4.31)
]

// ---------- silence (build-silence-w3c) ----------
// (user, 2026-12-15) "You'll start losing followers and they'll say stuff in chat."

/** The night summary's line for the fans a day's long silences cost, under the fans it won or lost. */
export const SILENCE_TEXT = {
  fans: '{fans} left while you said nothing',
} as const

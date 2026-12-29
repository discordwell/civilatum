/** Every number Claude runs on. */
export const AGENTS = {
  /**
   * What one prompt starts: this many work seconds, in passes of `passSec`. (user, 2026-12-21) "Yeah I think that seems
   * fine", to money becoming the limit by a bigger job per prompt and dearer agent time together, "each starting at 2x".
   * Each pass lands its points as it ends, and rolls its own fixes, wrong turn and permission prompt as it begins, so a
   * job moves the meter every 40 s and stays something to look at.
   */
  jobSec: 120,
  passSec: 40,
  /**
   * Build points a work second at prompt power 1, by the build VIBESLOP has reached: Claude gets quicker with every
   * playable build, and that is all that speeds a run up besides more terminals and Fast. One entry a tier
   * (builds/ladder.ts TIERS); the last has only fixes left to do. Nine tiers since 2026-12-27, at the speeds the seven
   * had at the same points.
   */
  pointsPerSec: [1.25, 1.25, 1.25, 1.5, 1.5, 2, 2.25, 2.5, 2.5],
  /**
   * A new project goes fast: nothing to read yet. Until the first playable build (Trail West, 300 points) points
   * count this many times (jobs.ts greenfield). (user, 2026-12-14) "you are going to have to make the partial games
   * because one of the steps is to playtest them. The very first ones: the game is going to be like a driving game."
   * Without it a careful first day of coding ended before there was anything to play.
   */
  greenfield: 3,
  /** Polish of a pass: 0.35 + 0.3 x power. */
  polishBase: 0.35,
  polishPower: 0.3,
  /** Known bugs are fixed first: 1.5 work seconds each. */
  fixSec: 1.5,
  /** With the whole game built, a job is its fixes alone, and at least this long. */
  fixOnlySec: 2,

  // ---- bugs ----
  /** Bugs a build point brings: each feature holds only its named ones. */
  bugsPerPoint: 0.008 / 3,
  logicShare: 0.55,
  /** A landed wrong turn brings a feel bug with this chance. */
  turnBug: 0.5 / 3,
  /** Denying a safe permission brings a logic bug; allowing a risky one may explode and bring a feel bug. */
  denyBug: 1 / 3,
  explodeBug: 1 / 3,

  // ---- wrong turns and permission prompts ----
  /** A wrong turn, a pass: about half the jobs show one. */
  turnChance: 0.2,
  /** It shows this many work seconds into the pass. */
  turnAt: 8,
  /** The player has this many real seconds to steer it, or until the pass ends. */
  steerSec: 8,
  steerLoss: 0.1,
  turnLoss: 0.5,
  /** A permission prompt, a pass: more than half the jobs show one. */
  askChance: 0.25,
  riskyShare: 0.2,
  explodeChance: 0.5,
  explodeLoss: 0.3,
  /**
   * From the day it can have the third button, a Claude's first of the day comes with his first pass, this many seconds into the
   * work at the latest, and after it this is the chance: no more questions than on other days, but early.
   */
  firstAskSec: 12,
  askAgainChance: 0.12,

  // ---- "Yes, and don't ask again" (own.ts) ----
  /** The third button is there from this day on, or once he has said Yes this often. */
  trustFromDay: 3,
  trustAfterYes: 12,
  /** He allows himself the first thing this many seconds of work after it, and then something this often. */
  ownFirstSec: [6, 9] as [number, number],
  ownEverySec: [50, 95] as [number, number],
  /** And looks again this much later, where there was nothing he could do. */
  ownAgainSec: 6,
  /** Two Claudes never allow themselves something closer together: each can be read. */
  ownGapSec: 14,
  /** While a game has both his hands he waits this long for a breath, and then does it all the same. */
  ownWaitSec: 25,
  /** This share of it one can see on the desk, and never two of those within this long: it is over before the next. */
  ownSeen: 0.6,
  ownSeenGapSec: 40,
  /** His card says it for so long; a label of his holds for two hours of the stream; chat is slow for ten seconds. */
  slipSec: 7,
  /** So long into the run's first job he says what he costs. */
  priceSec: 9,
  tapeSec: 60,
  slowSec: 10.4,
  /** Nobody looked: what he builds then brings this many times the bugs, and something risky blows up this often (explodeChance). */
  ownBugs: 1.15,
  ownExplodes: 0.35,

  /**
   * He does not lie down, either: with his job done he begins the next this many seconds later, as he has put down what he
   * made, at this power: half of a prompt typed to the end. With your keys in his terminal he leaves you longer to type it.
   */
  goOnSec: 2.5,
  /** So long after a job is done he begins what was typed ahead: one sees the check mark. */
  nextSec: 1.8,
  goOnHereSec: 15,
  goOnPower: 0.5,
  /** With too little money for it he says so, one of them, no more often than this. */
  keptBackSec: 90,

  // ---- the big moments (types.ts Scene) ----
  /** As long as the light behind the game stays on (lights LIGHTS.sec). A crashed terminal does no work and costs nothing. */
  sceneSec: 15,
  /** No scene starts within this long of the last one's start: about two a day at most with four terminals. */
  sceneGapSec: 100,
  /** None so early in the day: two mornings running opened red with a crash, and it "feels like a scolding" (a stranger, 2026-12-29). */
  sceneFirstSec: 60,
  /** A wrong turn nobody caught takes the terminal down this often; a risky command that blows up always does. */
  crashChance: 0.5,
  /** This many prompts in a row with nothing gone wrong is a ONESHOT, and the count starts over. */
  oneshotAfter: 3,

  // ---- two terminals on one feature: merge conflicts ----
  sharedPoints: 0.6,
  sharedBugs: 1.3,

  // ---- prompts ----
  /** Enter sends from 12 characters. Power is full at 60. */
  minChars: 12,
  fullChars: 60,
  /** The power of whatever is sent while a guest is on call: they are talking about the game, and he listens for once. */
  guestPower: 1.25,
  /** Mash mode: characters a mashed key puts in. */
  mashChars: 2,
  /**
   * A prompt is being typed while its last key is this recent: the day's typing seconds (the hands the code took), and
   * code to chat (codeTyped) when the money pays its start, with no grace after: a key now and then is not code being
   * written (measured: with the audience's 10 s grace after each key, a key every 9 s into an idle terminal, never sent,
   * held fresh code all day and won +6,000 fans from the floor with $1,000 in hand, where Deadwatch won +2,100 to
   * +2,900). (user, 2026-12-19) "you do have to play deadwatch to build up a critical audience again".
   */
  typingSec: 0.5,
  /**
   * And a prompt is code for no more than this many seconds of typing a stream day for each job started that day, and
   * one more: a prompt typed and taken back again and again, never sent, is not code being written. A minute: a
   * full-power prompt of 60 at a letter a second.
   */
  typedCodePerJob: 60,
  /** A slam re-reads for 1 s per interrupt so far, up to 6; one interrupt fades every 20 s. */
  slamSec: 1,
  slamMax: 6,
  slamFadeSec: 20,

  // ---- money ----
  /**
   * Dollars a second one working terminal costs, in Regular. (user, 2026-12-14) "money is your primary limit". (user,
   * 2026-12-21) "Yeah I think that seems fine", to money becoming the limit by a bigger job per prompt and dearer agent
   * time together. It also sets the critical audience (money criticalFans(): 34,539 of the 40,000 a run starts with, so
   * nobody is poor for playing) and how long the way back from the floor takes; over $80 a new channel is under it.
   * Turn it, and see everybody move: npx tsx scripts/balance/streamer-money.ts 4201-4208 AGENTS.costPerSec=64
   */
  costPerSec: 72,
  /**
   * Fast: about twice the speed for more than twice the money a second. (user, 2026-12-14) "You're basically always
   * prompting in a fast mode or at least you should be able to."
   */
  fastSpeed: 2,
  fastCost: 2.5,
  /** A job starts only if the balance covers this long of it. */
  startGuardSec: 10,
  /**
   * A job on hold for money goes on once the balance covers this long of it and of what already burns: a real stretch
   * of work, and till then the money that comes in stays in hand. (user, 2026-12-19) "you can pretty much always
   * recover your run, at least for now"
   */
  resumeSec: 30,

  // ---- terminals ----
  maxTerminals: 4,
  /** The day a second one opens by itself, if the player has not opened it. */
  secondOnDay: 3,

  // ---- the screen ----
  /** A working line every 2.6 to 5.4 s; quicker in Fast. Time to read one before the next. */
  lineGap: [2.6, 5.4] as [number, number],
  fastLines: 1.6,
  keepLines: 30,
  /** Fast and Regular switched again within this long: he has nothing to add. */
  switchSec: 60,
  idleAskSec: 20,
  idleAgainSec: 55,
  /** PAUSE IT with this many terminals at work is a moment. */
  pauseMoment: 3,
  /** A burn record counts from this much a minute. */
  burnRecordMin: 1200,
  burnTau: 60,
}

import type { StageKind, StrapId } from './types'

/**
 * Every number the agents run on: harness.md 3 to 6, with bugs at a third of its rates (SPEC 5), and money from
 * economy.md.
 */
export const AGENTS = {
  // ---- cards (harness.md 3), regular mode ----
  /**
   * Work seconds each stage takes: how much one Enter starts. A build stage is 120, three passes of `passSec` (it was 20
   * until 2026-12-16 and 40, one pass, until build-money-w3t, 2026-12-21). (user, 2026-12-21) "Yeah I think that seems
   * fine", to money becoming the limit by a bigger job per prompt and dearer agent time together, "each starting at 2x".
   * At 40 one pair of hands was the limit (half the stream typing or late to type, money 1%): at three times the job it
   * types a third of the prompts a point, the hands are back on the stream, and what it can burn is what holds it back.
   * At 2x a beginner who learns published on day 16, at 2.5x 15, at 3x 13.5 (12-15); the player who follows the bench on
   * days 9.5, 9.3 and 9.0. The plan, the tests and the judge doubled with it. Turn it, and see everybody move, with
   * npx tsx scripts/balance/streamer-money.ts 4201-4208 AGENTS.stageSec.build=80
   */
  stageSec: { plan: 12, build: 120, test: 12, judge: 10, redo: 20 } as Record<StageKind, number>,
  /**
   * A build stage works in passes this long. Each pass lands its points as it ends, and rolls its own fixes, wrong turns
   * and permission prompt as it begins (turnChance, askChance), so a big job moves the meter every 40 s and stays
   * something to look at, and a new project's first build still comes after 80 s of work (greenfield).
   */
  passSec: 40,
  /** Worker-seconds a second, per agent. */
  rate: { plan: 0.75, build: 1, test: 0.5, judge: 0.75, redo: 1 } as Record<StageKind, number>,
  /**
   * Build points a second, one builder at prompt power 1. It was 2.5 (build-economy-w3e, 2026-12-16): a single worker
   * is slow, so speed comes from more workers (swarms, the worker cap, fast mode), and workers cost money. Tuned with
   * scripts/balance/streamer-season.ts so that a player who keeps two terminals of COOK IT, as the average keyboard
   * player does, publishes around day 13 to 14, and the players with the money to run swarms much sooner.
   * 1.5 since build-money-w3g (2026-12-18), with workerSec raised more: (user, 2026-12-14) "money is your primary
   * limit". At 1 an engaged player's hands, terminals and worker cap made fewer points than its money could buy (the
   * season script's seconds waiting for money were 0 on every day for best, expert, keys and average); now the same
   * hands could build half as much again, and what holds the expert, keys and average players back on most days is
   * what they can pay for.
   */
  pointsPerSec: 1.5,
  /**
   * A new project goes fast: nothing to read yet. Until the first playable build (CAR GAME (1), 300 points) points
   * count this many times (jobs.ts greenfield). (user, 2026-12-14) "you are going to have to make the partial games
   * because one of the steps is to playtest them. The very first ones: the game is going to be like a driving game."
   * Regression (w3e-open economy, tidysim-w3f): a careful first day (one terminal in Regular mode, a few prompts
   * between Say lines and the Gacha) ended at 243 points, before the first build, and day 2's bench had nothing open
   * to buy. At 3x such a day reaches CAR GAME (1) with its second or fourth job, three minutes or more before midnight.
   */
  greenfield: 3,
  /**
   * A Swarm runs the next card as three; two Swarms in a row, nine; three, twenty-seven. n builders make n^0.7 of
   * one builder's points for n times the money (economy.md's workers^0.7), so agent i adds (i+1)^0.7 - i^0.7: each
   * worker past the first is worth less, and none is worth nothing. (user, 2026-12-14) "if you use more like large
   * agent workflows then you can get more results at the cost of less efficiency: faster results, less
   * efficiency." Regression (build-economy-w3e): it was 0.6^i, so nine builders made 2.5 of one and the 16- and
   * 32-agent rungs bought almost nothing.
   */
  swarmN: 3,
  swarmExp: 0.7,
  swarmBugs: 1.3,
  /** A Builder straight after a Builder is tired: power x0.75, wrong turns x1.3, per Builder before it. */
  tired: 0.75,
  tiredTurn: 1.3,
  /** A Planner: every Builder after it makes 1.1x the points, half the bugs, 0.4x the wrong turns, +0.1 polish. */
  planPoints: 1.1,
  planBugs: 0.5,
  planTurn: 0.4,
  planPolish: 0.1,
  /** A Tester finds each hidden logic bug with 1 - 0.4^n (n agents). */
  testMiss: 0.4,
  /** A Judge catches each landed wrong turn with 1 - 0.3^n, and lifts polish by 1 - 0.6^n of what it lacks. */
  judgeMiss: 0.3,
  judgePolish: 0.6,
  /** Pass polish: 0.35 + 0.3 x power (+ the Planner's 0.1). */
  polishBase: 0.35,
  polishPower: 0.3,
  /** Known bugs are fixed first: 1.5 work seconds each, shared by the stage's agents. */
  fixSec: 1.5,
  /** With the whole game built, a build stage is its fixes alone, and at least this long. */
  fixOnlySec: 2,

  // ---- bugs: about a third of harness.md's rates (SPEC 5), since each feature holds only its named bugs ----
  /** Bugs a build point brings, before the Planner and the swarm. harness.md's 0.008, over three. */
  bugsPerPoint: 0.008 / 3,
  logicShare: 0.55,
  /** A landed wrong turn brings a feel bug with this chance (harness.md's 0.5, over three). */
  turnBug: 0.5 / 3,
  /** Denying a safe permission brings a logic bug; allowing a risky one may explode and bring a feel bug. */
  denyBug: 1 / 3,
  explodeBug: 1 / 3,

  // ---- wrong turns and permission prompts (harness.md 4) ----
  /**
   * An agent's wrong turn, a pass. It was 0.35 when a job was one pass: at 0.2 three passes show one on about half the
   * jobs, and a point carries under two thirds as many. A bigger job is not three times the chores.
   */
  turnChance: 0.2,
  /** It shows this many work seconds into the pass. */
  turnAt: 8,
  /** The player has this many real seconds to steer it, or until the pass ends. */
  steerSec: 8,
  steerLoss: 0.1,
  turnLoss: 0.5,
  /** A ramble (a prompt past 60 characters) is a clearer brief: up to half the wrong turns. */
  rambleTurn: 0.5,
  /** A permission prompt, a pass: it was 0.5 of a one-pass job. Now 0.58 of a build stage shows one, half as many a point. */
  askChance: 0.25,
  riskyShare: 0.2,
  explodeChance: 0.5,
  explodeLoss: 0.3,

  // ---- the Conductor (head ring) ----
  conductorCost: 1.2,
  autoPower: 0.85,
  autoGap: 2,
  sideQuest: 0.1,
  sideQuestShare: 0.5,
  conductorAskSec: 3,
  conductorRight: 0.6,
  /** On its own for two minutes, it may look up how to escape its owner: 5% a minute (harness.md 11). */
  escapeAfterSec: 120,
  escapePerMin: 0.05,

  // ---- two terminals on one feature: merge conflicts ----
  sharedPoints: 0.6,
  sharedBugs: 1.3,

  // ---- prompts (harness.md 4) ----
  /** Enter sends from 12 characters. Power is full at 60; a ramble goes on to 300 for up to +25%. */
  minChars: 12,
  fullChars: 60,
  rambleChars: 300,
  rambleBonus: 0.25,
  /** Mash mode: characters a mashed key puts in. */
  mashChars: 1,
  /**
   * A prompt is being typed while its last key is this recent: the day's typing seconds (the hands the code took), and
   * code to chat (canCode) when the money pays its start, with no grace after: a key now and then is not code being
   * written (fix-comeback-w3j-r1, measured building this rule: with the audience's 10 s grace after each key, a key
   * every 9 s into an idle terminal, never sent, held fresh code all day and won +6,000 fans from the floor with
   * $1,000 in hand, where Deadwatch won +2,100 to +2,900). (user, 2026-12-19) "you do have to play deadwatch to build
   * up a critical audience again".
   */
  typingSec: 0.5,
  /**
   * And a prompt is code for no more than this many seconds of typing a stream day for each job started that day, and
   * one more: a prompt typed and taken back again and again, never sent, is not code being written. A minute: a
   * 300-letter ramble at 5 letters a second, a full-power prompt of 60 at 1. Without it (fix-comeback-w3j-r1) a key
   * every 1 to 2 s, the prompt taken back whenever it was full, won +2,200 to +2,700 fans from the floor with $1,000
   * in hand, as much as Deadwatch; with it +1,100 to +1,540.
   */
  typedCodePerJob: 60,
  /** A slam re-reads for 1 s per interrupt so far, up to 6; one interrupt fades every 20 s. */
  slamSec: 1,
  slamMax: 6,
  slamFadeSec: 20,

  // ---- money (economy.md; SPEC 4) ----
  /**
   * Dollars a worker-second, regular mode. (user, 2026-12-14) "money is your primary limit". (user, 2026-12-21) "Yeah I
   * think that seems fine", to money becoming the limit by a bigger job per prompt and dearer agent time together: $64
   * since build-money-w3t, twice the $32 before it, with a job three times as long (stageSec).
   * What the stream pays doubled with it (money/tuning.ts), and so did the start money, mail's pay, a guest's credit and
   * the shop: "you have a lot of money, like you are making a lot more money" (user, 2026-12-14), and nobody is poorer for
   * playing. The price against the pay is what sets the critical audience (money criticalFans(), 31,973 of the 40,000 a
   * run starts with) and how long the way back from the floor takes, so the two move together: at $64 on the old pay the
   * critical audience was 63,945 fans, more than a new channel has. What makes money the limit is the bigger job, which
   * takes the typing away, and a bench that names something bigger to burn it on every night (ui/bench/levers.ts).
   * Before: $1.20 to $8 (2026-12-16), $12 when fast mode's price a point fell (12-17), $19 to $33 as guests came every
   * third day and the bots stopped saving (12-18), $32 (12-18). notes/build-economy-w3e.md, fix-money-w3g-r1.md, -r2.md.
   * Turn it, and see everybody move: npx tsx scripts/balance/streamer-money.ts 4201-4208 AGENTS.workerSec=80
   */
  workerSec: 64,
  /** Any harness but one lone agent pays 10% to coordinate: no workflow is cheaper per point than a lone agent. */
  overhead: 1.1,
  /**
   * Fast mode: 2x the speed for 2.5x the spend a second, so a point costs a quarter more. It was 2.5x for 5x (economy.md,
   * SPEC 4), twice the price a point, and then a raw prompt in fast mode was both slower and dearer than SWARM IT in
   * Regular (w3e-open economy: $20.60 a point at 1.29 points a second, against $17.00 at 1.32). A prompt carries an
   * overhead fast mode does not shorten: typing it (for a keys player, between Say lines on the same keyboard) and the
   * permission prompts. So over a stream fast mode's 2.5x was worth about 1.9x, as much as the next size of swarm
   * (x2.16), at twice the price a point against the swarm's x1.55. Fast mode is now the small step between swarm
   * sizes: cheaper a point than the next size up and slower than it, so every step up in price buys speed for the
   * average and keys players and the best hands, at worker caps 4 and 8, by about 10% at the narrowest step
   * (scripts/balance/streamer-options.ts, priced by finished jobs; agents intent.test.ts). (user, 2026-12-14) "You're
   * basically always prompting in a fast mode or at least you should be able to."
   */
  fastSpeed: 2,
  fastCost: 2.5,
  /** A job starts only if the balance covers this long of its first stage (economy.md). */
  startGuardSec: 10,
  /**
   * Jobs stalled for money resume once the balance covers this long of every job that would then burn: a real stretch
   * of work, the bot's own CARRY_SEC, and till then the money that comes in stays in hand (jobs tickJobs). It was 2 s,
   * and held jobs took each dollar as it came (verify-money-w3g-r3). (user, 2026-12-19) "you can pretty much always
   * recover your run, at least for now"
   */
  resumeSec: 30,

  // ---- terminals (the worker cap is the shop's: upgrades workerCap()) ----
  maxTerminals: 4,

  // ---- the screen ----
  /** A working line every 1.4 to 2.8 s (Civilatum's lineGapWork); faster in fast mode. */
  lineGap: [1.4, 2.8] as [number, number],
  fastLines: 1.6,
  keepLines: 30,
  /** About the lines a terminal shows at the desk's default size: a working line is not printed while still there. */
  shownLines: 16,
  idleAskSec: 20,
  /** A stage waiting this long for agents in fast mode is a moment (the PC is screaming). */
  capMomentSec: 5,
  /** A burn record counts from this much a minute. */
  burnRecordMin: 1200,
  burnTau: 60,
}

/** Sleeves per strap, and the head ring from the Chest Rig up (harness.md 5). */
export const STRAPS: Record<StrapId, { name: string; slots: number; head: boolean }> = {
  lanyard: { name: 'Lanyard', slots: 2, head: false },
  climbing: { name: 'Climbing Harness', slots: 3, head: false },
  chestRig: { name: 'Chest Rig', slots: 4, head: true },
  racing: { name: 'Racing Harness', slots: 5, head: true },
  exo: { name: 'Exo Rig', slots: 6, head: true },
}

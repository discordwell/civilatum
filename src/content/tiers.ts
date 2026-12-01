import type { TierDef } from './types'

// The main tower. Through tier 3 each tier needs about 2.5x the last; reaching one lengthens your day and unlocks
// research. From Closed Beta (tier 4) every second an agent works burns `usageMult` times the usage (the codebase is
// big enough that every run reads a lot of it), so tiers 4 and 5 need fewer units than 2.5x would give, but each unit
// costs far more usage: more than the accounts in your name hold (docs/BALANCE.md, "The neighbours pay"). The big
// codebase also has more wrong ways to go: a working agent takes wrong turns `turnMult` times as often, more than one
// person can watch for, so the orchestrator's catch earns its usage (docs/BALANCE.md, "Recheck").
// Owner: project. `need`, `bedtimeBonusMin`, `usageMult` and `turnMult` are tuned by the balance bot, see docs/DESIGN.md.
export const TIERS: TierDef[] = [
  {
    tier: 0,
    era: 'Ancient Era',
    name: 'It Compiles',
    need: 35,
    fanfare: 'THE ANCIENT ERA DAWNS. Your people have discovered the compiler. 0 errors. 214 warnings watch from the shadows like wolves.',
    previewNote: 'A black window, one gray square labeled SETTLER. The code comments call it a hexagon. It does nothing. It compiled.',
    bedtimeBonusMin: 0,
    usageMult: 1,
    turnMult: 1,
  },
  {
    tier: 1,
    era: 'Classical Era',
    name: 'Hexes Render',
    need: 90,
    fanfare: 'THE CLASSICAL ERA! Scholars gaze upon a hex grid. Three of the hexes are octagons. Nobody speaks of it.',
    previewNote: 'A 12-hex map in programmer-art green and blue. One settler sprite, facing the wrong way. No sound, no menu, no exit.',
    bedtimeBonusMin: 40,
    usageMult: 1,
    turnMult: 1,
  },
  {
    tier: 2,
    era: 'Medieval Era',
    name: 'Units Move',
    need: 230,
    fanfare: 'THE MEDIEVAL ERA. A warrior takes one step. It takes 2.3 seconds. Chroniclers call it "cinematic."',
    previewNote: 'A title screen with an AI-painted parchment logo. Colored circles slide between hexes. End Turn works most of the time.',
    bedtimeBonusMin: 85,
    usageMult: 1,
    turnMult: 1,
  },
  {
    tier: 3,
    era: 'Renaissance',
    name: 'The AI Fights Back',
    need: 560,
    fanfare: 'THE RENAISSANCE! The enemy AI declares war on turn 2, apologizes, then declares war again. Art is born. Art was not in scope.',
    previewNote: 'Cities, borders, combat, a 12-tech tree, and AI leader portraits, most with the correct number of fingers.',
    bedtimeBonusMin: 140,
    usageMult: 1,
    turnMult: 1,
  },
  {
    tier: 4,
    era: 'Industrial Era',
    name: 'Closed Beta',
    need: 1000,
    fanfare: 'THE INDUSTRIAL ERA. Production is automated. Oversight of production is automated. Oversight of the oversight is pending.',
    previewNote: 'Full-size maps, a 140-node tech tree (30 nodes work), 30 beta testers, and a loading bar that lies with confidence.',
    bedtimeBonusMin: 220,
    usageMult: 5,
    turnMult: 2,
  },
  {
    tier: 5,
    era: 'Modern Era',
    name: 'Early Access',
    need: 1400,
    fanfare: 'THE MODERN ERA! Strangers now pay money for an unfinished game. Report all outside income on Form ZZ-14, in triplicate.',
    previewNote: 'A store page, an EARLY ACCESS banner, a settings menu with 60 toggles, and patch notes longer than the tutorial.',
    bedtimeBonusMin: 300,
    usageMult: 5,
    turnMult: 2,
  },
  {
    tier: 6,
    era: 'Information Era',
    name: 'Civilatum 1.0',
    need: 0,
    fanfare: 'THE INFORMATION ERA. Civilatum 1.0 ships. Your agents ask, "Should I proceed?" NO. WE ARE DONE. GO TO BED.',
    previewNote: 'Release build: animated map, 18 civs, diplomacy, multiplayer, an orchestral theme, and credits listing 41 agents and you.',
    bedtimeBonusMin: 300,
    usageMult: 5,
    turnMult: 2,
  },
]
export const FINAL_TIER = TIERS.length - 1

// Your anonymous dev account (from the writers' "Anonymous Dev Handle" copy). It posts each tier's screenshot to
// the feed, captioned with that tier's previewNote.
export const DEV_HANDLE = { handle: '@civilatum_game', name: 'Civilatum' }

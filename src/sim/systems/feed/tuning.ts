// Every fixed number in the feed rules (docs/DESIGN.md, "The feed and GitHub issues"), in one table for the
// balance pass. Numbers an upgrade can change live in state.mods instead: feedRadar, issueRate, commitVisibility.
import type { PostCategory } from '../../types'

export const FEED_TUNING = {
  // (user, 2026-11-27) The feed is noise: "there's going to be random stuff going on too so it takes your human
  // time to track it". A post lands every few seconds, most of them about nothing to do with you.
  postEverySec: [4, 10] as [number, number],
  breachPostEverySec: [3, 7] as [number, number], // while the breach is active: more noise around the signal posts
  maxPosts: 60,
  // What the internet said while you slept: posts already in the feed each morning, stamped before 9:00.
  morningBacklog: [7, 11] as [number, number],
  morningBacklogMin: 180, // spread over this many in-game minutes before the day starts

  // Category weights for a regular post, by heat stage 0..4. Breach news joins once the breach is active.
  // Neutral is the unrelated noise (content/feed-noise.ts), and stays the largest share until the heat is high.
  // Posts about you are the minority at every heat, so each pool lasts a run without wearing out.
  mix: [
    { snark: 4, hype: 8, neutral: 88 },
    { snark: 10, hype: 8, neutral: 82 },
    { snark: 15, hype: 8, neutral: 77 },
    { snark: 20, hype: 7, neutral: 73 },
    { snark: 26, hype: 6, neutral: 68 },
  ],
  incidentWeight: 10, // breach news, only once the press has the story (incident.publicKnown)

  // Likes a fresh post starts with, by category; snark and breach news scale with the heat stage, hype with tier.
  // A signal post rolls a neutral post's likes: it sits among noise and decoys, and must not stand out from them.
  likes: {
    snark: [40, 600],
    incident: [30, 900],
    hype: [10, 200],
    neutral: [2, 80],
  } as Record<Exclude<PostCategory, 'radar'>, [number, number]>,

  // GitHub issues
  issueEverySec: [60, 120] as [number, number], // the countdown runs at mods.issueRate speed
  firstIssueSec: 90,
  maxOpenIssues: 15,
  keepClosedIssues: 8,
  issueDragEach: 0.025, // share of agent output each open issue costs
  issueDragMax: 0.2,
  issueKinds: { troll: 3, callout: 1, 'real-bug': 3, 'feature-request': 2 },
  calloutPerHeatStage: 1.5, // added to the callout weight per heat stage
  calloutIfPublic: 2, // added once the breach is public
  cocCalloutHeat: 2, // closing a callout by citing the Code of Conduct
  fixCost: 15, // progress units a real fix takes from the pool

  // Chance an off-the-rails incident gets a public post, by severity, times commitVisibility.
  offRailsPostChance: [0, 0.25, 0.6, 1],
}

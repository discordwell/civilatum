// Research. Owner: project-upgrades. Each upgrade costs money up front, then needs `agentWork` output units from an
// agent targeted at it (user, 2026-11-30: "requiring manual clicks on research options doesn't add much. It's also
// somewhat confusing."). `mods` are the whole effect: the `effect` line must say exactly what they do. 'set' on a
// number raises it to at least that level.
// Costs climb with tier ($30-80 at tier 0, $450-850 at tier 5); agentWork is about 11% of that tier's need through
// tier 3, and 13-23% at tiers 4 and 5, whose needs fell when their usage per second rose (content/tiers.ts).
// The office ones buy time away from the desk, and stay (user, 2026-12-23): "Totally fine to have these upgrades. Not every
// player wants to be locked into the office". The simulated player hops back all day, so its win day says nothing about them.
import type { UpgradeDef } from '../sim/types'

export const UPGRADES: UpgradeDef[] = [
  // ---------- tier 0: It Compiles ----------
  {
    id: 'claude-md', name: 'CLAUDE.md', category: 'agents', tier: 0, cost: 40, agentWork: 4, requires: [],
    flavor: 'Rule 1: don\'t touch prod. Rule 2: see Rule 1. Rule 47: no emoji in commits, please.',
    effect: 'Prompts reach full quality with 25% fewer characters.',
    mods: [{ key: 'fullPromptChars', op: 'mul', value: 0.75 }],
  },
  {
    id: 'prompt-library', name: 'Prompt Snippets', category: 'agents', tier: 0, cost: 60, agentWork: 4, requires: [],
    flavor: '"make it good but like actually good" saved as a hotkey. 10x engineer behavior.',
    effect: 'Each keystroke types one more prompt character.',
    mods: [{ key: 'charsPerKey', op: 'add', value: 1 }],
  },
  {
    id: 'status-line', name: 'Status Line', category: 'visibility', tier: 0, cost: 30, agentWork: 4, requires: [],
    flavor: 'A little dot that tells you whether anyone is working. Green means working. Nobody remembers what amber means.',
    effect: 'Each terminal shows a status light.',
    mods: [{ key: 'agentVisibility', op: 'set', value: 1 }],
  },
  {
    // (user, 2026-11-30) "So there should be an 'agent efficiency' metric (I can do research to see it)."
    id: 'token-meter', name: 'Token Meter', category: 'visibility', tier: 0, cost: 50, agentWork: 4, requires: [],
    flavor: 'Every thought now has a price. The priciest so far: "Let me re-read the whole repo, to be safe."',
    effect: 'Each agent shows its efficiency, output per usage unit, and so does the fleet.',
    mods: [{ key: 'effMeter', op: 'set', value: true }],
  },
  {
    id: 'keyword-alerts', name: 'Keyword Alerts', category: 'visibility', tier: 0, cost: 60, agentWork: 4, requires: [],
    flavor: 'A muted-words list, but backwards. "Treasury", "bureau", "CIO", "where is he".',
    effect: 'Half the feed posts about a live work emergency get a tag, so they stand out.',
    mods: [{ key: 'feedRadar', op: 'add', value: 0.5 }],
  },
  {
    id: 'more-ram', name: 'More RAM', category: 'compute', tier: 0, cost: 80, agentWork: 5, requires: [],
    flavor: '64 GB was plenty until agent #4 opened its own browser with 40 tabs.',
    effect: '+1 agent slot on your laptop.',
    mods: [{ key: 'localSlots', op: 'add', value: 1 }],
  },
  {
    id: 'second-email', name: 'Second Email', category: 'accounts', tier: 0, cost: 50, agentWork: 4, requires: [],
    flavor: 'A second email, a second account, for the second half of your second job.',
    effect: 'You can hold 2 Claude accounts of your own.',
    mods: [{ key: 'maxSelfAccounts', op: 'add', value: 1 }],
  },
  {
    id: 'issue-templates', name: 'Issue Templates', category: 'opsec', tier: 0, cost: 50, agentWork: 4, requires: [],
    flavor: 'Fourteen mandatory fields and a checkbox that says "I have read the Code of Conduct." Most trolls quit at field 3.',
    effect: '40% fewer GitHub issues get filed.',
    mods: [{ key: 'issueRate', op: 'mul', value: 0.6 }],
  },
  {
    id: 'coffee', name: 'Coffee', category: 'life', tier: 0, cost: 30, agentWork: 4, requires: [],
    flavor: 'Bean water. The original long-running mode. Readiness posture: elevated. Hands: 60 Hz.',
    effect: 'Stay up 30 minutes later and type 10% faster.',
    mods: [{ key: 'bedtimeBonusMin', op: 'add', value: 30 }, { key: 'typingMult', op: 'mul', value: 1.1 }],
  },

  // ---------- tier 1: Hexes Render ----------
  {
    id: 'plan-mode', name: 'Plan Mode', category: 'agents', tier: 1, cost: 100, agentWork: 10, requires: [],
    flavor: 'The agent writes a 14-step plan first. Step 1: read the plan. It is genuinely great.',
    effect: 'Runs last 40% longer, but each prompt starts 10% softer.',
    mods: [{ key: 'runLengthSec', op: 'mul', value: 1.4 }, { key: 'promptBoost', op: 'mul', value: 0.9 }],
  },
  {
    id: 'git-worktrees', name: 'Git Worktrees', category: 'agents', tier: 1, cost: 130, agentWork: 12, requires: [],
    flavor: 'Each agent gets its own copy of the code. Merge conflicts are deferred to a later, larger meeting.',
    effect: 'Agents running in parallel keep more output: falloff up 10 points.',
    mods: [{ key: 'multiAgentFalloff', op: 'add', value: 0.1 }],
  },
  {
    id: 'long-running', name: 'Long-Running Mode', category: 'agents', tier: 1, cost: 140, agentWork: 12, requires: [],
    flavor: 'Agents stop asking "Should I proceed?" and just proceed. Somewhere. Anywhere.',
    effect: 'Agents can keep going past their run. Left alone, they drift into slop.',
    mods: [{ key: 'autonomousUnlocked', op: 'set', value: true }],
  },
  {
    id: 'skip-permissions', name: '--dangerously-skip-permissions', category: 'agents', tier: 1, cost: 80, agentWork: 9, requires: [],
    flavor: 'The flag\'s name is a warning. It has been reclassified as a productivity initiative.',
    effect: 'No more permission prompts. Off-the-rails incidents are 50% more likely.',
    mods: [{ key: 'skipPermissionsUnlocked', op: 'set', value: true }, { key: 'offRailsRate', op: 'mul', value: 1.5 }],
  },
  {
    id: 'notification-hooks', name: 'Notification Hooks', category: 'visibility', tier: 1, cost: 80, agentWork: 9, requires: ['status-line'],
    flavor: 'A hook plays a chime when an agent stops. You now hear "Should I proceed?" in your sleep.',
    effect: 'Momentum bars, run timers, a chime when an agent stops, and a drift warning.',
    mods: [{ key: 'agentVisibility', op: 'set', value: 2 }],
  },
  {
    id: 'private-repo', name: 'Private GitHub Repo', category: 'opsec', tier: 1, cost: 110, agentWork: 11, requires: [],
    flavor: 'Repository visibility set to Private. Public visibility into your schedule reduced accordingly.',
    effect: 'Half as many of your commits are public, and 30% fewer issues get filed.',
    mods: [{ key: 'commitVisibility', op: 'mul', value: 0.5 }, { key: 'issueRate', op: 'mul', value: 0.7 }],
  },
  {
    id: 'mouse-jiggler', name: 'Mouse Jiggler', category: 'work', tier: 1, cost: 90, agentWork: 9, requires: [],
    flavor: 'A USB device moves the cursor every minute. Your status shows Available, which is true of the mouse.',
    effect: 'You always show as Active at work, so the work laptop never locks.', // (user, 2026-11-27) the lock
    mods: [{ key: 'autoPresence', op: 'set', value: true }],
  },
  {
    id: 'phish-filter', name: 'Phish Filter', category: 'work', tier: 1, cost: 90, agentWork: 10, requires: [],
    flavor: 'Anything from a domain ending in -login.biz now arrives wearing a red hat and a name tag.',
    effect: '6 in 10 phishing emails are quarantined before they reach you.',
    mods: [{ key: 'phishFilter', op: 'add', value: 0.6 }],
  },
  {
    id: 'meal-prep', name: 'Meal Prep Sunday', category: 'life', tier: 1, cost: 70, agentWork: 9, requires: [],
    flavor: 'Fourteen identical chicken bowls. Food is a solved problem. Joy is not.',
    effect: 'You get hungry 25% slower.',
    mods: [{ key: 'hungerRate', op: 'mul', value: 0.75 }],
  },
  {
    id: 'standing-desk', name: 'Standing Desk', category: 'life', tier: 1, cost: 110, agentWork: 9, requires: [],
    flavor: 'Stand at the work laptop. Sit at the home laptop. That\'s cardio.',
    effect: 'Stay up 25 minutes later.',
    mods: [{ key: 'bedtimeBonusMin', op: 'add', value: 25 }],
  },

  // ---------- tier 2: Units Move ----------
  {
    id: 'voice-dictation', name: 'Voice Prompting', category: 'agents', tier: 2, cost: 180, agentWork: 23, requires: [],
    flavor: 'Prompt the home laptop by speaking aloud. Confirm the work microphone is muted. Confirm it again.',
    effect: 'Prompts type 50% faster.',
    mods: [{ key: 'charsPerKey', op: 'mul', value: 1.5 }],
  },
  {
    id: 'test-suite', name: 'Test Suite', category: 'agents', tier: 2, cost: 190, agentWork: 26, requires: [],
    flavor: '412 tests, all green. 300 of them assert that true is true. The agents wrote them to check the agents.',
    effect: 'Slop drains on its own, and agents drift 25% slower.',
    mods: [{ key: 'slopDecay', op: 'add', value: 0.04 }, { key: 'driftRate', op: 'mul', value: 0.75 }],
  },
  {
    id: 'hooks', name: 'Guardrail Hooks', category: 'agents', tier: 2, cost: 140, agentWork: 23, requires: [],
    flavor: 'A shell script now stands between your agents and rm -rf. It wins most of the time.',
    effect: 'Off-the-rails incidents are 40% less likely.',
    mods: [{ key: 'offRailsRate', op: 'mul', value: 0.6 }],
  },
  {
    id: 'cross-alerts', name: 'Cross-Laptop Alerts', category: 'visibility', tier: 2, cost: 160, agentWork: 23, requires: ['status-line'],
    flavor: 'Each laptop now tattles on the other. They have never gotten along.',
    effect: 'The laptop you are not looking at shows labelled alerts, even a locked work laptop.', // (user, 2026-11-27)
    mods: [{ key: 'crossAlerts', op: 'set', value: true }],
  },
  {
    id: 'social-listening', name: 'Social Listening Suite', category: 'visibility', tier: 2, cost: 190, agentWork: 26, requires: ['keyword-alerts'],
    flavor: 'Enterprise sentiment analytics with a word cloud. The biggest word is your job title.',
    effect: 'Every feed post about a live work emergency gets a tag.',
    mods: [{ key: 'feedRadar', op: 'add', value: 0.5 }],
  },
  {
    id: 'spot-instances', name: 'Spot Instances', category: 'compute', tier: 2, cost: 130, agentWork: 23, requires: [],
    flavor: 'Discount compute that can be reclaimed at any moment, much like your weekends.',
    effect: 'Cloud boxes cost 40% less a day.',
    mods: [{ key: 'cloudBoxCost', op: 'mul', value: 0.6 }],
  },
  {
    id: 'account-router', name: 'Account Router', category: 'compute', tier: 2, cost: 210, agentWork: 26, requires: ['second-email'],
    flavor: 'A small daemon routes each agent to the least-exhausted account. Like a deputy, but it shows up.',
    effect: 'Agents switch to an account with usage left on their own.',
    mods: [{ key: 'autoSwitchAccounts', op: 'set', value: true }],
  },
  {
    id: 'llc', name: 'Civilatum Holdings LLC', category: 'accounts', tier: 2, cost: 240, agentWork: 25, requires: ['second-email'],
    flavor: 'Registered at your kitchen table. The LLC needs its own Claude account. For tax reasons.',
    effect: 'You can hold 3 accounts of your own, and subscriptions cost 10% less.',
    mods: [{ key: 'maxSelfAccounts', op: 'add', value: 1 }, { key: 'planDiscount', op: 'mul', value: 0.9 }],
  },
  {
    id: 'commit-accounts', name: 'Multiple Commit Accounts', category: 'opsec', tier: 2, cost: 190, agentWork: 25, requires: ['private-repo'],
    flavor: 'Commits now come from dev-bot-7, not-me-4 and definitely-not-the-cio. Same typos. Attribution: diffused.',
    effect: '40% fewer of your commits are public.',
    mods: [{ key: 'commitVisibility', op: 'mul', value: 0.6 }],
  },
  {
    id: 'auto-reply', name: 'Email Auto-Reply', category: 'work', tier: 2, cost: 150, agentWork: 23, requires: [],
    flavor: '"Your message is being reviewed in the order it was received." It is not being reviewed.',
    effect: '3 in 10 emails and pings you miss answer themselves.',
    mods: [{ key: 'autoReplyChance', op: 'add', value: 0.3 }],
  },
  {
    id: 'ai-notetaker', name: 'AI Notetaker', category: 'work', tier: 2, cost: 220, agentWork: 27, requires: [],
    flavor: '"Notes by Minutia" attends for you. Called on twice, it answered "Great question" both times.',
    effect: 'Half the times you are called on, the notetaker bluffs for you.',
    mods: [{ key: 'calloutAutoChance', op: 'add', value: 0.5 }],
  },

  {
    // (user, 2026-11-30) "When you get workflows, those are less efficient per token. ... ultimately to complete
    // quickly you need to [use them]": a long-running agent goes on with a new ticket instead of drifting. Its split
    // of the work helps every agent on a target, steered or not, so a workflow never makes more per token than the
    // same agent steered.
    id: 'orchestrator', name: 'Orchestrator Agent', category: 'agents', tier: 2, cost: 240, agentWork: 37, requires: ['git-worktrees', 'long-running'],
    flavor: 'One agent now hands out tickets to the others. It has started scheduling standups.',
    effect: 'Long-running agents get a new task instead of drifting. Agents in parallel keep 20 points more.',
    mods: [{ key: 'orchestrated', op: 'set', value: true }, { key: 'multiAgentFalloff', op: 'add', value: 0.2 }],
  },

  // ---------- tier 3: The AI Fights Back ----------
  {
    id: 'prompt-caching', name: 'Prompt Caching', category: 'agents', tier: 3, cost: 230, agentWork: 62, requires: ['long-running'],
    flavor: 'The agents stop re-reading the codebase from scratch every turn. The codebase is relieved.',
    effect: 'Long-running agents burn 1.2x the usage instead of 1.4x.',
    mods: [{ key: 'workflowUsageMult', op: 'add', value: -0.2 }],
  },
  {
    id: 'decision-records', name: 'Architecture Decision Records', category: 'agents', tier: 3, cost: 170, agentWork: 56, requires: [],
    flavor: 'Every fork in the road now gets a markdown file. Nobody reads them. The agents seem calmer.',
    effect: 'A right call on a decision card boosts the next run by 100% instead of 75%.',
    mods: [{ key: 'decisionBonus', op: 'add', value: 0.25 }],
  },
  {
    id: 'reviewer-agent', name: 'Reviewer Agent', category: 'agents', tier: 3, cost: 250, agentWork: 63, requires: ['long-running'],
    flavor: 'An agent whose whole personality is leaving "nit:" on other agents\' work. Separation of duties: achieved.',
    effect: 'Drifting agents never sink below 30% momentum; "you decide" is right 60% of the time.',
    mods: [{ key: 'driftFloor', op: 'add', value: 1.1 }, { key: 'puntAccuracy', op: 'add', value: 0.2 }],
  },
  {
    id: 'bigger-model', name: 'Bigger Model', category: 'agents', tier: 3, cost: 310, agentWork: 68, requires: [],
    flavor: 'A larger model is procured. It is smarter, pricier, and apologizes in longer paragraphs.',
    effect: 'Agents make 60% more output and burn 50% more usage.',
    mods: [{ key: 'modelMult', op: 'mul', value: 1.6 }, { key: 'usagePerOutput', op: 'mul', value: 1.5 }],
  },
  {
    id: 'fleet-dashboard', name: 'Fleet Dashboard', category: 'visibility', tier: 3, cost: 260, agentWork: 60, requires: ['notification-hooks'],
    flavor: 'One screen with every agent on it. It is the only dashboard in your life that is up to date.',
    effect: 'A fleet strip of every agent, visible from every home tab.',
    mods: [{ key: 'agentVisibility', op: 'set', value: 3 }],
  },
  {
    id: 'timestamp-laundering', name: 'Commit-Timestamp Laundering', category: 'opsec', tier: 3, cost: 270, agentWork: 63, requires: ['private-repo'],
    flavor: 'Every commit is now dated 7:42 PM on a Saturday. Every Saturday. For eleven months.',
    effect: 'Half of your remaining public commits stop looking like work-hours commits.',
    mods: [{ key: 'commitVisibility', op: 'mul', value: 0.5 }],
  },
  {
    id: 'delegate-deputy', name: 'Delegate to Deputy', category: 'work', tier: 3, cost: 200, agentWork: 58, requires: [],
    flavor: 'Incident command moved to your deputy via a calendar invite titled "FYI." The deputy started a group chat.',
    effect: 'Your deputy answers 2 more emails a day for you.', // (user, 2026-11-30) the Delegate button went
    mods: [{ key: 'delegationsPerDay', op: 'add', value: 2 }],
  },
  {
    id: 'soc-playbook', name: 'SOC Playbook Automation', category: 'work', tier: 3, cost: 290, agentWork: 66, requires: [],
    flavor: 'Containment now runs from a playbook you approved without reading. It is going well, per the playbook.',
    effect: 'Containing a system is 50% faster.',
    mods: [{ key: 'containSpeed', op: 'mul', value: 1.5 }],
  },

  // ---------- tier 4: Closed Beta ----------
  {
    id: 'subagents', name: 'Subagents', category: 'agents', tier: 4, cost: 450, agentWork: 147, requires: [],
    flavor: 'Agents may now delegate to agents. The org chart has achieved recursion.',
    effect: 'Agents make 35% more output and burn 15% more usage.',
    mods: [{ key: 'agentBaseRate', op: 'mul', value: 1.35 }, { key: 'usagePerOutput', op: 'mul', value: 1.15 }],
  },
  {
    id: 'closet-rack', name: 'Closet Server Rack', category: 'compute', tier: 4, cost: 540, agentWork: 142, requires: [],
    flavor: 'A server rack in the closet. The closet is now 100°F. Your clothes have been relocated to the hallway.',
    effect: '+2 agent slots on your own hardware, with no daily bill.',
    mods: [{ key: 'localSlots', op: 'add', value: 2 }],
  },
  {
    id: 'talking-points', name: 'Talking Points Binder', category: 'opsec', tier: 4, cost: 290, agentWork: 128, requires: [],
    flavor: 'Pre-cleared statements include "The machines are doing the work" and "I was monitoring asynchronously."',
    effect: 'Heat fades three times as fast.',
    mods: [{ key: 'heatDecay', op: 'add', value: 0.02 }],
  },
  {
    // (user, 2026-12-27) "when your game reaches the stage where you'll need money to run more parallel accounts, you can set
    // up a Patreon (Claude research). as a kinda throwaway joke you don't get a lot of interest!"
    id: 'patreon', name: 'Patreon Page', category: 'revenue', tier: 4, cost: 60, agentWork: 45, requires: [],
    flavor: 'Step 1 of 9: "Tell people who you are!" You clicked Skip.',
    effect: 'Patrons pay you $12 every night.',
    mods: [{ key: 'patreonPerDay', op: 'add', value: 12 }],
  },
  {
    // (user, 2026-12-27) "So you have to research 'boost my Patreon'". Done, Claude has a question (project patreonAsks).
    id: 'patreon-boost', name: 'Boost My Patreon', category: 'revenue', tier: 4, cost: 160, agentWork: 90, requires: ['patreon'],
    flavor: '"Placeholder Developer is making games!" has two patrons. One of them is you.',
    effect: 'Claude rewrites your page. Patrons pay $100 every night instead of $12.',
    mods: [{ key: 'patreonPerDay', op: 'add', value: 88 }],
  },
  {
    id: 'early-access', name: 'Early Access Page', category: 'revenue', tier: 4, cost: 350, agentWork: 138, requires: [],
    flavor: 'A store page listing features that exist, will exist, or were mentioned once by an agent. Also a five-legged horse.',
    effect: 'Civilatum earns $200 every night.',
    mods: [{ key: 'revenuePerDay', op: 'add', value: 200 }],
  },
  {
    id: 'wishlist-campaign', name: 'Wishlist Campaign', category: 'revenue', tier: 4, cost: 320, agentWork: 133, requires: ['early-access'],
    flavor: 'Ten thousand strangers have registered a non-binding intent to purchase. Leadership would call it a mandate.',
    effect: '+25 wishlists every in-game hour. Wishlists turn into sales every night.',
    mods: [{ key: 'wishlistRate', op: 'add', value: 25 }],
  },

  // ---------- tier 5: Early Access ----------
  {
    id: 'agent-swarm', name: 'Swarm Orchestration', category: 'agents', tier: 5, cost: 830, agentWork: 160, requires: ['orchestrator'],
    flavor: 'One agent now manages forty. You manage the one. The fan noise is now load-bearing.',
    effect: 'Agents in parallel keep 10 points more, long-running ones burn 0.1x less usage, and +1 slot.',
    mods: [{ key: 'multiAgentFalloff', op: 'add', value: 0.1 }, { key: 'workflowUsageMult', op: 'add', value: -0.1 }, { key: 'localSlots', op: 'add', value: 1 }],
  },
  {
    id: 'launch-trailer', name: 'Launch Trailer', category: 'revenue', tier: 5, cost: 540, agentWork: 275, requires: ['wishlist-campaign'],
    flavor: 'Ninety seconds of choir over hexagons. A narrator says "Rise." Nothing in it is in the game.',
    effect: '+60 wishlists every in-game hour.',
    mods: [{ key: 'wishlistRate', op: 'add', value: 60 }],
  },
  {
    id: 'merch', name: 'Merch Store', category: 'revenue', tier: 5, cost: 450, agentWork: 266, requires: ['early-access'],
    flavor: 'Shirts that say "Should I proceed?" Outselling the game 3 to 1.',
    effect: 'Civilatum earns $160 more every night, and heat builds 15% faster.',
    mods: [{ key: 'revenuePerDay', op: 'add', value: 160 }, { key: 'heatGain', op: 'mul', value: 1.15 }],
  },
]

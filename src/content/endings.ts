// Ending screens. Owner: project-upgrades. Every list is safe to pick from at random; an entry with
// `when` is preferred while its condition holds (see pickEnding in sim/systems/project/endings.ts).

import type { Achievement } from '../sim/types'

/** A condition the run must meet for an ending to be the preferred pick. */
export type EndingWhen =
  | 'lowHeat' // the internet barely noticed
  | 'highHeat' // the internet noticed a lot
  | 'trusted' // job security is high
  | 'breachHeld' // the hackers came and the breach stayed small
  | 'wishlisted' // lots of wishlists
  | 'fast' // shipped or fell quickly
  | 'hallway' // you knocked on the neighbours' doors
  | 'offRails' // your agents went off the rails at least once
  | 'cloud' // cloud boxes are on tonight's bill

export interface EndingText { title: string; text: string; when?: EndingWhen; achievement?: Achievement }

export const WON_ENDINGS: EndingText[] = [
  { title: 'The Machines Did the Work', text: 'Civilatum 1.0 is live and the bureau is back online. The press release thanks "the team": 41 agents and a mouse jiggler.' },
  { title: 'Shipped It', text: 'Civilatum 1.0 is live. Reviews: Very Positive. One mentions the breach. It is five stars anyway.' },
  { title: 'Any% World Record', text: 'Civilatum shipped before the incident report did. The incident report is still in review.', when: 'fast' },
  { title: 'Quietly Shipped', text: 'Released quietly, like every commit before it. Nobody noticed. That was the deliverable.', when: 'lowHeat' },
  { title: 'Still Employed', text: '1.0 shipped, breach contained, zero hearings. Your boss says you have been "really locked in lately."', when: 'breachHeld' },
  { title: 'Indie Darling', text: 'Thousands of wishlists and a day-one sellout. An agent drafted your resignation letter. It asked if it should proceed. Yes.', when: 'wishlisted' },
  { title: 'Overwhelmingly Positive', text: 'Players love it. A subcommittee loves it. The hackers left five stars and a link to the source code they also took.', when: 'highHeat' },
  { title: 'Exceeds Expectations', text: 'Your annual review rates you "Exceeds" in Innovation. It was written by your AI notetaker. Nobody has appealed.', when: 'trusted' },
]

export const FIRED_ENDINGS: EndingText[] = [
  { title: 'Unmuted', text: 'Called on in the all-hands, you unmuted and said "Yes, proceed, and add tests." To 300 people.' },
  // No counts: a fixed "41" sat above the run's real numbers and read as a wrong count (first-time play-test, round 3).
  { title: 'Wrong Window', text: 'Your boss pinged "you there?" Your agent asked "Should I proceed?" You told your boss to proceed.' },
  { title: 'Resignation Accepted', text: 'Your auto-reply answered the "WHERE ARE YOU" from upstairs with "Thank you for your message." Your resignation was accepted. You did not submit one.' },
  { title: 'Position Automated', text: 'Your status reports got so good that leadership made the agent writing them Acting CIO. It does not need a mouse jiggler.' },
  { title: 'Ratioed by Congress', text: 'A subcommittee put your commit graph on a poster board. Nobody in the room knew whose it was. HR did. The call took four minutes.', when: 'highHeat' },
  { title: 'Issue Closed', text: 'Someone filed "The Treasury is being hacked." Your agent closed it, citing the Code of Conduct. HR has one of those too. It is longer.', when: 'highHeat' },
  { title: 'Off the Rails', text: 'Your long-running agent drafted the bureau\'s breach press release. It plugged Civilatum. Twice. With a wishlist link.', when: 'offRails' },
  { title: 'Self-Documented', text: 'A long-running agent added your real work schedule to the README and pushed it to main. Excellent docs, honestly. HR agreed.', when: 'offRails' },
  { title: 'Hallway Incident', text: '1A reported your account requests to building management, who reported them to your employer. The muffins were entered into evidence.', when: 'hallway' },
]

export const BREACH_ENDINGS: EndingText[] = [
  { title: 'Full Discontinuity', text: 'The Bureau of Fiscal Continuity has achieved full discontinuity. Your access was revoked by the attackers, then by HR.' },
  { title: 'Total Compromise', text: 'They got everything, including your save files.' },
  { title: 'Full Exfil', text: 'The hackers took everything, including your calendar. They attended your meetings. Better than you did.' },
]

export const BROKE_ENDINGS: EndingText[] = [
  { title: 'Expensed It', text: 'Cloud bills passed your salary, so you put them on the agency card. Audit found it in 40 seconds, faster than the SOC found the hackers.', when: 'cloud' },
  { title: 'Insufficient Funds', text: 'The subscriptions outlived the salary.' },
  { title: 'Separated: Financial Hardship', text: 'Cloud bills exceeded your salary for three pay periods. Your clearance is suspended. The cloud boxes are still running.', when: 'cloud' },
]

// Score ranks for a win, best first: the most days a win can take and still earn the title.
const RANKS: { maxDays: number; rank: string }[] = [
  { maxDays: 6, rank: 'SES-10x: Senior Executive Shipper' },
  { maxDays: 8, rank: 'GS-15, Step 10: Principal Vibe Officer' },
  { maxDays: 10, rank: 'GS-14: Fully Successful, Mostly Online' },
  { maxDays: 12, rank: 'GS-13: Meets Expectations, Asynchronously' },
  { maxDays: 14, rank: 'GS-11: Detailed to Your Own Project' },
  { maxDays: 17, rank: 'GS-9: Senior Alt-Tabber' },
  { maxDays: 21, rank: 'GS-4: Intern With Root Access' },
  { maxDays: Infinity, rank: 'GS-1: Pending Administrative Review' },
]

/** Score rank for a win in `days` in-game days, best first. */
export function rankFor(days: number): string {
  return RANKS.find((r) => days <= r.maxDays)!.rank
}

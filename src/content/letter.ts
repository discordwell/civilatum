// The letter from Congress, the boss of emails (sim work/letter.ts). It opens with one of CONGRESS_LETTERS (content/feed.ts),
// the same one the feed is laughing at, and then it asks: a few questions in a row, each with three answers.
export const LETTER = {
  from: 'Maribel Ashgrove, Legislative Affairs',
  address: 'maribel.ashgrove@treasury.example',
  subject: 'FW: FW: FW: FW: FW: FW: A letter from Congress',
  body: 'It was sent to the top. Six people have forwarded it since.',
  by: 'The Subcommittee on Digital Stewardship and Spreadsheet Integrity',
}

/** `proper` says nothing, politely. The `slips` confess, joke or promise: that is how to tell them apart, every time. */
export interface LetterQuestion { id: string; ask: string; proper: string; slips: readonly [string, string] }

export const LETTER_QUESTIONS: readonly LetterQuestion[] = [
  { id: 'lol-it-works', ask: 'A commit at 2:14 PM on the day of the breach reads "lol it works". What works?', proper: 'The process.', slips: ['The boats. They used to drive on land.', 'Nothing here, since Tuesday.'] },
  { id: 'who-is-claude', ask: 'Who is Claude, and does Claude have a clearance?', proper: 'Claude is a tool, like a stapler, and is stored accordingly.', slips: ['Claude runs most of it now.', 'Claude says yes.'] },
  { id: 'tokens', ask: 'What did the American people receive for $4,812 in tokens?', proper: 'Outcomes.', slips: ['Fog of war. It respects hills now.', 'Is that a lot? It felt like a lot.'] },
  { id: 'never-again', ask: 'Can you assure the American people this will not happen again?', proper: 'The bureau can assure the American people.', slips: ['No.', 'It is happening right now.'] },
  { id: 'where-were-you', ask: 'Where was your CIO between nine and five on the day of the breach?', proper: 'At work. The bureau has a broad definition of "at".', slips: ['At home, in a bathrobe.', 'Which breach?'] },
  { id: 'commits', ask: '211 commits were made during working hours. What is a commit?', proper: 'A commitment, in the plural.', slips: ['A little bit of video game.', 'Nobody here has ever seen one. This morning there were nine.'] },
  { id: 'playing-games', ask: 'Is your CIO playing a video game at work?', proper: 'The bureau does not comment on strategy.', slips: ['No. Making one.', 'Only on weekdays.'] },
  { id: 'horses', ask: 'Please provide the horses.', proper: 'The horses are under review.', slips: ['There are three. One is purple.', 'We deleted them the morning your letter came.'] },
  { id: 'how-many', ask: 'How many people are working on the breach at this moment?', proper: 'A number of people.', slips: ['Doug.', 'All of them, starting around two.'] },
  { id: 'robot-closed-it', ask: "A citizen's complaint was closed by a robot in four seconds. Why?", proper: 'It was resolved in line with a code of conduct.', slips: ['It hurt our feelings.', 'It is usually faster.'] },
  { id: 'testify', ask: 'Will your CIO testify in person?', proper: 'The bureau looks forward to scheduling a talk about scheduling.', slips: ['Yes! When?', 'There would have to be trousers.'] },
  { id: 'vibes', ask: 'Define "vibes".', proper: 'A qualitative indicator.', slips: ['You know. Vibes.', 'What we had until this letter.'] },
  { id: 'who-approved', ask: 'Who approved this?', proper: 'The appropriate official, at the appropriate time.', slips: ['Nobody stopped it.', 'Brayden. The intern.'] },
  { id: 'payments-safe', ask: 'Are the payment systems safe?', proper: 'The bureau takes safety seriously.', slips: ['Which ones are those?', 'All sixteen. Fifteen. Let me count again.'] },
  { id: 'written-by-ai', ask: 'Is this letter being answered by an artificial intelligence?', proper: 'This letter is being answered by the bureau.', slips: ["Great question! You're absolutely right to ask.", 'Not this sentence.'] },
  { id: 'last-week', ask: 'What did your CIO accomplish last week?', proper: 'The list is being reviewed for length.', slips: ['The Industrial Era.', 'There is no list. There is a very green chart.'] },
]

/** What comes back from the Subcommittee after an answer. */
export const LETTER_SAID = {
  proper: ['So entered.', 'Noted. Nobody is sure what was noted.', 'A staffer nodded.', 'That is a sentence, and the record now has it.', 'The Subcommittee has written that down.'],
  slip: ['The Subcommittee has underlined that. Twice.', "Somebody in the back said 'wow'.", 'A staffer is reading that out loud to another staffer.', 'The stenographer asked you to repeat it. You did.', 'That went in the record exactly as it was.'],
  flawless: 'The Subcommittee thanks you for your answers, of which there were none.',
  done: 'The Subcommittee has what it needs. It is keeping some of it.',
} as const

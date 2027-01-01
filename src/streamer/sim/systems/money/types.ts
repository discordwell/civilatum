// Money: what the stream earns and what xQc spends (economy.md "Money" and "Tokens"). There is no debt and no token
// inventory: agents bill money as they run, through charge(). Gifted tokens are a credit spent before money.

/** Where money comes from. sales: his game, once it is out (sim/systems/shop). subs: subs and bits, a steady trickle with viewers and interest. lamp: who watched it all night. */
export type IncomeKind = 'sales' | 'subs' | 'donations' | 'gifts' | 'payouts' | 'sponsors' | 'gacha' | 'lamp'
/** Where it goes. scams: what a scam email's link took (the inbox). stuff: what he wears. claude: what Claude bought unasked (agents/own.ts). */
export type SpendKind = 'tokens' | 'gacha' | 'autoSpin' | 'scams' | 'stuff' | 'claude'

/** One day's receipts, for the summary. */
export interface Receipts {
  openBalance: number
  closeBalance: number
  income: Record<IncomeKind, number>
  spent: Record<SpendKind, number> // paid in money; what gifted credit paid is creditUsed
  creditUsed: number
  donations: number // how many
  biggestDonation: number
}

export interface MoneyState {
  balance: number // dollars, never negative
  credit: number // gifted token dollars, spent on tokens before money; gone when the stream ends
  rate: { in: number; out: number } // dollars a second over the last few seconds, for the HUD's "+$38/s -$53/s"
  flow: { in: number; out: number } // since the last tick; folded into rate
  today: Receipts
  yesterday: Receipts | null
  earned: number // the run's
  spent: number // the run's, in money
  tokens: number // the run's spend on tokens, credit included: the score screen shows it
}

export type MoneyEvent =
  | { type: 'money/in'; kind: IncomeKind; amount: number } // income that arrives as one sum (not the steady subs)
  | { type: 'money/out'; kind: SpendKind; amount: number; credit: number } // a charge: `credit` of it from gifted credit
  | { type: 'money/refused'; kind: SpendKind; amount: number } // the balance could not cover it: nothing was charged

export interface MoneyTypes {
  slice: MoneyState
  action: never
  event: MoneyEvent
}

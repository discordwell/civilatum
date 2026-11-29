import type { PlanDef, SelfAccountDef } from './types'

// Owner: compute. cap = usage units per day; one agent-second of work burns mods.usagePerOutput units, times the
// tier's usageMult (compute usagePerSec). Max 20x is the cheapest usage you can buy for yourself ($24 for 800).
export const PLANS: PlanDef[] = [
  { id: 'pro', name: 'Pro', cap: 150, pricePerDay: 5 },
  { id: 'max5', name: 'Max 5x', cap: 400, pricePerDay: 18 },
  { id: 'max20', name: 'Max 20x', cap: 800, pricePerDay: 24 },
]

// The accounts you can open yourself, in the order you open them. Research raises mods.maxSelfAccounts up to
// this many; past it, the only way to get accounts is the hallway.
export const SELF_ACCOUNTS: SelfAccountDef[] = [
  { label: 'MAIN · you@personal.example', note: "Real name, real card, real billing address. 4,112 chats titled 'quick question.'" },
  { label: 'ALT · you@college.example', note: 'Your college email. Profile pic is you holding a fish. The agents respect the fish.' },
  { label: 'BURNER · you+claude3@personal.example', note: "In the cat's name. Per internal guidance, the cat is a distinct individual." },
]

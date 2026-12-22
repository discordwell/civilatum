import type { PlanId } from '../../types'

// Balance knobs that no upgrade touches. Upgrade-driven ones live in state.mods.
export const COMPUTE = {
  overagePerUnit: 0.25, // dollars per usage unit once an agent's account is spent
  maxCloudBoxes: 6,
  startPlan: 'pro' as PlanId,
}

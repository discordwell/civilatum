import type { FoodDef } from './types'

// Owner: economy. Names and blurbs curated from the writers' draft system-copy.final.json ("food"); ids kept short
// and stable (the fixture and the starting fridge use them).
// hunger is out of 100 and you lose about 75 a day. Fridge food costs eatSec seconds in the room. Delivery
// food is eaten at the desk (eatSec 0); fetching it from the door is the time it costs.
export const FOODS: FoodDef[] = [
  { id: 'cold_pizza', name: 'Nightstand Pizza (Day 3)', price: 0, blurb: 'Previously procured. Origin unknown. Shelf life is now a policy question.', hunger: 20, eatSec: 3, delivery: false },
  { id: 'ramen', name: 'Desk Ramen', price: 1, blurb: 'Ready in three minutes. Eaten over forty, cold, between prompts.', hunger: 30, eatSec: 5, delivery: false },
  { id: 'protein_bar', name: 'Protein Bar', price: 3, blurb: 'Tastes like a mandatory compliance training. Equally filling.', hunger: 15, eatSec: 2, delivery: false },
  { id: 'energy_drink', name: 'Energy Drink', price: 4, blurb: "Flavor: 'Blue.' The can says EXTREME. The can is not a medical authority.", hunger: 5, eatSec: 1.5, delivery: false, buzzSec: 60 },
  { id: 'microwave_lasagna', name: 'Microwave Lasagna', price: 6, blurb: 'Molten at the edges, Ice Age in the middle. Era-appropriate.', hunger: 50, eatSec: 9, delivery: false },
  { id: 'oat_latte', name: 'Oat Milk Latte', price: 7, blurb: 'The rewards app tracks your purchases more closely than the SOC tracks the breach.', hunger: 10, eatSec: 0, delivery: true, buzzSec: 120 },
  { id: 'delivery_burrito', name: 'Delivery Burrito', price: 19, blurb: '$9 burrito, $10 in fees. Arrives during the one meeting with your camera on.', hunger: 60, eatSec: 0, delivery: true },
  { id: 'ship_it_sushi', name: 'Ship-It Sushi', price: 48, blurb: 'Reserved for tier advances. Also for days that are not tier advances.', hunger: 85, eatSec: 0, delivery: true },
]

/**
 * What the bodega sells into the fridge (sim/world.ts stock), the only place that does (user, 2026-12-06: groceries
 * only at the bodega). Free leftovers are not for sale.
 */
export const GROCERIES: FoodDef[] = FOODS.filter((f) => !f.delivery && f.price > 0)
/**
 * What Hungr brings to your door, one at a time, only while you are hangry. (user, 2026-12-02) "That gives you one meal
 * but it's more expensive": each is one meal, and dearer than the same food at the bodega (world.ts BODEGA_DISCOUNT).
 */
export const DELIVERY_MENU: FoodDef[] = FOODS.filter((f) => f.delivery)

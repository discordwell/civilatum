// Balance knobs that no upgrade touches. Upgrade-driven ones (hungerRate) live in state.mods.
export const ECONOMY = {
  startMoney: 300,
  startHunger: 80,
  startFridge: { ramen: 2, cold_pizza: 1 } as Record<string, number>,
  rentPerDay: 75,
  hungerPerDay: 75, // points lost over a tier-0 day (9:00 AM to 6:00 PM) at hungerRate 1
  hangryBelow: 25,
  fullAt: 95, // at or above this you are full: food that only fills you stays in the fridge
  hangryTyping: 0.6, // typing speed while hangry
  caffeineTyping: 1.25, // typing speed while buzzed
  caffeineMaxSec: 180,
  // (user, 2026-12-06) The four parts: the fridge holds this many things, every item counted. The bodega sells into it
  // only what fits.
  fridgeSize: 4,
  // (user, 2026-12-02) "It arrives in 30 minutes to an hour at your door": real seconds from the order to the door, drawn
  // with the state's dice. 15 to 30 s is 30 to 60 in-game minutes.
  deliverySec: { min: 15, max: 30 },
  doorSec: 2, // taking a delivery at your door; the walk there and back is the rest of what it costs
  brokeDaysToLose: 3, // broke day-ends in a row that end the run
}

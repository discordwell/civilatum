export const ENDING_TUNING = {
  lowHeat: 20, // heat below this: nobody noticed
  highHeat: 60,
  trusted: 80, // job security at or above this
  breachHeld: 25, // breach meter below this, with the hackers active
  wishlisted: 2000,
  fastDays: 7, // faster than the expert's usual 8
}

export const PROJECT_TUNING = {
  outputReportSec: 1, // output is reported in 'output' events this often
  revenueMinTier: 4, // Civilatum earns nothing before this tier
  wishlistPayout: 0.15, // dollars each wishlist brings in per night, from revenueMinTier
  patreonPlain: 12, // dollars a night from patrons of a page nobody filled in, whatever you have researched
  screenshotWishlists: [0, 25, 60, 150, 400, 1000, 0], // wishlists a screenshot of each tier brings
  screenshotHeat: 4, // heat a posted screenshot adds (before mods.heatGain)
  slopNoteAt: 10, // the day summary warns about slop from this level
}

// The login that comes before anything else: a streaming site of our own that looks remarkably like the one everybody
// knows (user, 2026-12-21: "I'd like you to choose your channel name at the beginning (you are shown a login screen for
// Streamr.tv which looks remarkably like Twitch :)"). Its mark and words are ours; no real logo, no real page copied.

/** The made-up site's name, shared by the wordmark and the login heading. */
export const SITE_NAME = 'Streamr.tv'

/**
 * The site as the company that pays the player, without its domain: "Streamr". (user, 2026-12-21) "Yes, Streamr should be
 * paying you!" It was Twitch until then (user, 2026-12-15: "Twitch is the one paying us").
 */
export const SITE_BRAND = SITE_NAME.replace(/\.[^.]*$/, '')

/** The login's words. {site} is SITE_NAME, {name} the channel's. */
export const LOGIN_TEXT = {
  title: 'Streamer Mode',
  heading: 'Log in to {site}',
  logIn: 'Log In',
  signUp: 'Sign Up',
  signUpTip: 'You already have a channel.',
  field: 'Channel name',
  button: 'Log In',
  // What leaves the browser at login, said where it happens (ui/senses keeps the microphone and camera's own line).
  privacy: 'Your channel name is sent to the game\'s server to pick nicknames chat might use.',
  // The pause card's way back to the login (ui/screens/RunMenu.tsx).
  logOut: 'Log out of {name}',
} as const

/** The directory behind the login. The five performers keep their names from the VTuber picker. */
export const CHANNELS = {
  gary: { title: 'Mom, close two tabs', viewers: 3 },
  lagsalot: { title: 'I hit dodge on Tuesday', viewers: 1284 },
  chum: { title: 'Fishing for my dad', viewers: 8126 },
  slots: { title: 'Rent is due in 6 spins', viewers: 40112, name: 'LastSpin' },
  bigTony: { title: 'Stealing fries from kids', viewers: 729 },
  code: { title: 'AI makes a game, day 400', viewers: 218, name: 'ShipIt' },
  telly: { title: 'Reacting to my own ads', viewers: 16503 },
  you: { title: 'Starting 10 minutes ago', waiting: '40,000 waiting' },
} as const

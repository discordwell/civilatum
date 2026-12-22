// The login that comes before anything else: a streaming site of our own that looks remarkably like the one everybody
// knows (user, 2026-12-21: "I'd like you to choose your channel name at the beginning (you are shown a login screen for
// Streamr.tv which looks remarkably like Twitch :)"). Its mark and words are ours; no real logo, no real page copied.

/** The made-up site's name, in this one place: the login's wordmark, heading and button all read it from here. */
export const SITE_NAME = 'Streamr.tv'

/**
 * The site as the company that pays the player, without its domain: "Streamr". (user, 2026-12-21) "Yes, Streamr should be
 * paying you!" It was Twitch until then (user, 2026-12-15: "Twitch is the one paying us").
 */
export const SITE_BRAND = SITE_NAME.replace(/\.[^.]*$/, '')

/** The login's words. {site} is SITE_NAME, {name} the channel's. */
export const LOGIN_TEXT = {
  heading: 'Log in to {site}',
  logIn: 'Log In',
  signUp: 'Sign Up',
  signUpTip: 'You already have a channel. Type its name.',
  field: 'Channel name',
  button: 'Log In',
  enter: 'Enter logs in. An empty name is {default}.',
  // What leaves the browser at login, said where it happens (ui/senses keeps the microphone and camera's own line).
  privacy: 'Your channel name is sent to the game\'s server to pick nicknames chat might use.',
  // The pause card's way back to the login (ui/screens/RunMenu.tsx).
  logOut: 'Log out of {name}',
} as const

// The login that comes before anything else: a streaming site of our own that looks remarkably like the one everybody
// knows (user, 2026-12-21: "I'd like you to choose your channel name at the beginning (you are shown a login screen for
// Streamr.tv which looks remarkably like Twitch :)"). Its mark and words are ours; no real logo, no real page copied.

/** The made-up site's name, shared by the wordmark and the login heading. */
export const SITE_NAME = 'Streamr.tv'

/**
 * The company that pays the player, without its domain. (user, 2026-12-21) "Yes, Streamr should be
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
  gary: { title: 'one of my 3 viewers is my boss', viewers: 3 },
  bigTony: { title: 'how I pay $0 in taxes', viewers: 729 },
  lagsalot: { title: 'MOTHER GET OFF THE WIFI', viewers: 1284 },
  telly: { title: '10 hours of static (I CRIED)', viewers: 16503 },
  chum: { title: 'for the last time: NOT a shark', viewers: 8126 },
  slots: { title: 'he\'s asleep and it keeps winning', viewers: 40112, name: 'BigSpinDave' },
  code: { title: 'making a game with AI (day 400)', viewers: 218, name: 'one_more_prompt' },
} as const

/** What the pictures say. */
export const CHANNEL_TEXT = {
  boss: { from: 'Boss', text: 'Gary, is this you?' },
  taxes: ['be a pigeon', 'fly away'],
  install: { what: 'Installing', left: '41 years left' },
  asleep: ['shhh', 'nobody wake him', 'type quietly', 'let him cook', 'who is that snoring', 'shhhhh'],
  shark: ['shark', 'is that a shark', 'hi shark', 'SHARK', 'sharks cant talk', 'shark'],
  // The first two answers are Claude's own, as the player's terminal will write them (content/coding.ts).
  prompts: [
    { ask: 'make a car', did: '1 box, grey, as is tradition' },
    { ask: 'it needs wheels', did: '4 wheels. Counted twice.' },
    { ask: 'make it fast', did: 'Done. The wheels stayed.' },
  ],
} as const

/** Your own channel: nobody in the chair, and what the people waiting say. {ch} is the name in the field. */
export const YOURS = {
  offline: 'OFFLINE',
  note: 'back\nin 5',
  waiting: '{n} waiting for you',
  idle: [
    'where is he', 'he said noon', 'LIVE WHEN', '{ch} PLEASE', 'nice chair', 'still better than gary', 'hes asleep',
    'took the day off for this', 'the chair is carrying', 'my pizza got here first', 'refresh', 'W chair',
    'someone call his mom', 'is the chair live',
  ],
  typing: [
    'HES TYPING', 'nobody move', '{ch}??', 'HE LIVES', 'guys hes typing', '{ch}!!!', 'its happening', 'dont scare him',
  ],
  cleared: ['he deleted it', 'NOOO', 'he panicked'],
} as const

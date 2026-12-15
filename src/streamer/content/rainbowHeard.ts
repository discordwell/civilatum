// What Chrome's on-device recognizer heard when each rainbow name was said alone, with no cue word, by three macOS
// voices, with that name showing in the game's chat. `heard` is the line as the recognizer settled it; `whole` says
// it got the whole name, one letter in four aside; `firedOn` is the first caption the game's matcher shouted the name
// out on (null: it never did). A name heard by fewer than two of the three is replaced (SPEC 11).
// Written by ui/senses/bench/names.ts (table), measured 2026-12-14 in Chrome 159.0.8154.59 on macOS;
// notes/build-wire-w3.md has the run.
// (user, 2026-12-14) "make sure that the users with special names should sound like real Twitch usernames but they
// should also be something you can say and the model can pick up."

export interface HeardRow {
  say: string
  voices: { voice: string; heard: string; whole: boolean; firedOn: string | null }[]
}

export const RAINBOW_HEARD: Record<string, HeardRow> = {
  quietWaffle: { say: 'quiet waffle', voices: [
    { voice: 'Samantha', heard: 'Quiet waffle', whole: true, firedOn: 'Quiet' },
    { voice: 'Daniel', heard: 'Quiet waffle', whole: true, firedOn: 'Quiet waffle' },
    { voice: 'Karen', heard: 'Cloud waffle', whole: true, firedOn: 'Cloud waffle' },
  ] },
  velvetGoose: { say: 'velvet goose', voices: [
    { voice: 'Samantha', heard: 'Velvet goose', whole: true, firedOn: 'Velvet' },
    { voice: 'Daniel', heard: 'Velvet goose', whole: true, firedOn: 'Velvet goose' },
    { voice: 'Karen', heard: 'velvet goose', whole: true, firedOn: 'velvet goose' },
  ] },
  pickleBaron: { say: 'pickle baron', voices: [
    { voice: 'Samantha', heard: 'Pickle Baron', whole: true, firedOn: 'Pickle' },
    { voice: 'Daniel', heard: 'Pickle Baron', whole: true, firedOn: 'Pickle Baron' },
    { voice: 'Karen', heard: 'Pickle Baron', whole: true, firedOn: 'Pickle Baron' },
  ] },
  tidalBiscuit: { say: 'tidal biscuit', voices: [
    { voice: 'Samantha', heard: 'Title biscuit', whole: true, firedOn: 'Title biscuit' },
    { voice: 'Daniel', heard: 'Title biscuit', whole: true, firedOn: 'Title biscuit' },
    { voice: 'Karen', heard: 'Tidal biscuit', whole: true, firedOn: 'Tidal biscuit' },
  ] },
  lemonWizard: { say: 'lemon wizard', voices: [
    { voice: 'Samantha', heard: 'Lemon wizard', whole: true, firedOn: 'Lemon' },
    { voice: 'Daniel', heard: 'Lemon wizard', whole: true, firedOn: 'Lemon wizard' },
    { voice: 'Karen', heard: 'Lemon wizard', whole: true, firedOn: 'Lemon wizard' },
  ] },
  rustyAnchor: { say: 'rusty anchor', voices: [
    { voice: 'Samantha', heard: 'Rusty anchor', whole: true, firedOn: 'Rust' },
    { voice: 'Daniel', heard: 'Rusty anchor', whole: true, firedOn: 'Rusty anchor' },
    { voice: 'Karen', heard: 'Rusty anchor', whole: true, firedOn: 'Rusty anchor' },
  ] },
  cosmicTurnip: { say: 'cosmic turnip', voices: [
    { voice: 'Samantha', heard: 'Cosmic turnip', whole: true, firedOn: 'Cosmic' },
    { voice: 'Daniel', heard: 'Cosmic turnip', whole: true, firedOn: 'Cosmic turnip' },
    { voice: 'Karen', heard: 'Cosmic turnit', whole: true, firedOn: 'Cosmic turn it' },
  ] },
  marblePanda: { say: 'marble panda', voices: [
    { voice: 'Samantha', heard: 'Marble Panda', whole: true, firedOn: 'Marble' },
    { voice: 'Daniel', heard: 'Marble Panda', whole: true, firedOn: 'Marble Panda' },
    { voice: 'Karen', heard: 'Marble Panda', whole: true, firedOn: 'Marble Panda' },
  ] },
  thunderTeacup: { say: 'thunder teacup', voices: [
    { voice: 'Samantha', heard: 'Thunder teacup', whole: true, firedOn: 'Thunder' },
    { voice: 'Daniel', heard: 'Thunder teacup', whole: true, firedOn: 'Thunder teacup' },
    { voice: 'Karen', heard: 'Thunder Teacup', whole: true, firedOn: 'Thunder Teacup' },
  ] },
  grumpyBadger: { say: 'grumpy badger', voices: [
    { voice: 'Samantha', heard: 'Grumpy badger', whole: true, firedOn: 'Grump' },
    { voice: 'Daniel', heard: 'Grumpy Badger', whole: true, firedOn: 'Grumpy badger' },
    { voice: 'Karen', heard: 'Grumpy Badger', whole: true, firedOn: 'Grumpy badger' },
  ] },
  brassKettle: { say: 'brass kettle', voices: [
    { voice: 'Samantha', heard: 'Brass kettle', whole: true, firedOn: 'Brass' },
    { voice: 'Daniel', heard: 'Brass Kettle', whole: true, firedOn: 'Brass kettle' },
    { voice: 'Karen', heard: 'Brass Kettle', whole: true, firedOn: 'Bras brass kettle' },
  ] },
  silverMoose: { say: 'silver moose', voices: [
    { voice: 'Samantha', heard: 'Silver moose', whole: true, firedOn: 'Silver' },
    { voice: 'Daniel', heard: 'Silver moose', whole: true, firedOn: 'Silver moose' },
    { voice: 'Karen', heard: 'Silver silver moose', whole: true, firedOn: 'Silva moose' },
  ] },
  mapleMoon: { say: 'maple moon', voices: [
    { voice: 'Samantha', heard: 'Maplemoon', whole: true, firedOn: 'Maple' },
    { voice: 'Daniel', heard: 'Maple Moon', whole: true, firedOn: 'Maple Moon' },
    { voice: 'Karen', heard: 'Maple Moon', whole: true, firedOn: 'Maple Moon' },
  ] },
  gentleTornado: { say: 'gentle tornado', voices: [
    { voice: 'Samantha', heard: 'Gentle tornado', whole: true, firedOn: 'Gentle' },
    { voice: 'Daniel', heard: 'Gentle tornado', whole: true, firedOn: 'Gentle tornado' },
    { voice: 'Karen', heard: 'General gentle tornado', whole: true, firedOn: 'Gentle tornado' },
  ] },
  pocketDragon: { say: 'pocket dragon', voices: [
    { voice: 'Samantha', heard: 'Pocket dragon', whole: true, firedOn: 'Pocket' },
    { voice: 'Daniel', heard: 'Pocket dragon', whole: true, firedOn: 'Pocket dragon' },
    { voice: 'Karen', heard: 'Pocket dragon', whole: true, firedOn: 'Pocket dragon' },
  ] },
  midnightBagel: { say: 'midnight bagel', voices: [
    { voice: 'Samantha', heard: 'Midnight Bagel', whole: true, firedOn: 'Midnight' },
    { voice: 'Daniel', heard: 'Midnight Bagel', whole: true, firedOn: 'Midnight Bagel' },
    { voice: 'Karen', heard: 'Midnight Bagel', whole: true, firedOn: 'Midnight Bagel' },
  ] },
  crispyFalcon: { say: 'crispy falcon', voices: [
    { voice: 'Samantha', heard: 'Crispy falcon', whole: true, firedOn: 'Crisp' },
    { voice: 'Daniel', heard: 'Crispy Falcon', whole: true, firedOn: 'Crispy Falcon' },
    { voice: 'Karen', heard: 'Chris crispy falcon', whole: true, firedOn: 'Chris crispy falcon' },
  ] },
  noodlePilot: { say: 'noodle pilot', voices: [
    { voice: 'Samantha', heard: 'Noodle pilot', whole: true, firedOn: 'Noodle' },
    { voice: 'Daniel', heard: 'Noodle pilot', whole: true, firedOn: 'Noodle pilot' },
    { voice: 'Karen', heard: 'Noodle pilot', whole: true, firedOn: 'Noodle pilot' },
  ] },
  bubbleWalrus: { say: 'bubble walrus', voices: [
    { voice: 'Samantha', heard: 'Bubble walrus', whole: true, firedOn: 'Bubble' },
    { voice: 'Daniel', heard: 'Bubble walrus', whole: true, firedOn: 'Bubble walrus' },
    { voice: 'Karen', heard: 'Bubble walrus', whole: true, firedOn: 'Bubble walrus' },
  ] },
  jellyFarmer: { say: 'jelly farmer', voices: [
    { voice: 'Samantha', heard: 'Jelly farmer', whole: true, firedOn: 'Jelly' },
    { voice: 'Daniel', heard: 'Jelly farmer', whole: true, firedOn: 'Jelly farmer' },
    { voice: 'Karen', heard: 'Jelly farmer', whole: true, firedOn: 'Jelly farmer' },
  ] },
  mangoMonk: { say: 'mango monk', voices: [
    { voice: 'Samantha', heard: 'Mango monk', whole: true, firedOn: 'Mang' },
    { voice: 'Daniel', heard: 'Mango monk', whole: true, firedOn: 'Mango monk' },
    { voice: 'Karen', heard: 'Mango monk', whole: true, firedOn: 'Mango monk' },
  ] },
  royalPenguin: { say: 'royal penguin', voices: [
    { voice: 'Samantha', heard: 'Royal penguin', whole: true, firedOn: 'Royal' },
    { voice: 'Daniel', heard: 'Royal penguin', whole: true, firedOn: 'Royal penguin' },
    { voice: 'Karen', heard: 'Royal penguin', whole: true, firedOn: 'Royal penguin' },
  ] },
  cherryHammer: { say: 'cherry hammer', voices: [
    { voice: 'Samantha', heard: 'Cherry Hammer', whole: true, firedOn: 'Cherry' },
    { voice: 'Daniel', heard: 'Cherry Hammer', whole: true, firedOn: 'Cherry Hammer' },
    { voice: 'Karen', heard: 'Cherry Hammer', whole: true, firedOn: 'Cherry Hammer' },
  ] },
  lazyHippo: { say: 'lazy hippo', voices: [
    { voice: 'Samantha', heard: 'Lazy hippo', whole: true, firedOn: 'Lazy' },
    { voice: 'Daniel', heard: 'Lazy hippo', whole: true, firedOn: 'Lazy hippo' },
    { voice: 'Karen', heard: 'Lazy hippo', whole: true, firedOn: 'Lazy hippo' },
  ] },
  turboLlama: { say: 'turbo llama', voices: [
    { voice: 'Samantha', heard: 'Turbo llama', whole: true, firedOn: 'Turbo' },
    { voice: 'Daniel', heard: 'Turbo Llama', whole: true, firedOn: 'Turbo Llama' },
    { voice: 'Karen', heard: 'Turbo Llama', whole: true, firedOn: 'Turbo llama' },
  ] },
  tofuBandit: { say: 'tofu bandit', voices: [
    { voice: 'Samantha', heard: 'Tofu Bandit', whole: true, firedOn: 'Tofu' },
    { voice: 'Daniel', heard: 'Tofu Bandit', whole: true, firedOn: 'Tofu Bandit' },
    { voice: 'Karen', heard: 'Tofu Bandit', whole: true, firedOn: 'Tofu Bandit' },
  ] },
  orbitMuffin: { say: 'orbit muffin', voices: [
    { voice: 'Samantha', heard: 'Orbit muffin', whole: true, firedOn: 'Orbit' },
    { voice: 'Daniel', heard: 'Orbit muffin', whole: true, firedOn: 'Orbit muffin' },
    { voice: 'Karen', heard: 'Orbit muffin', whole: true, firedOn: 'Orbit muffin' },
  ] },
  paperFortress: { say: 'paper fortress', voices: [
    { voice: 'Samantha', heard: 'Paper Fortress', whole: true, firedOn: 'Paper' },
    { voice: 'Daniel', heard: 'Paper Fortress', whole: true, firedOn: 'Paper Fortress' },
    { voice: 'Karen', heard: 'Paper Fortress', whole: true, firedOn: 'Paper Fortress' },
  ] },
  denimWolf: { say: 'denim wolf', voices: [
    { voice: 'Samantha', heard: 'Denim wolf', whole: true, firedOn: 'Denim' },
    { voice: 'Daniel', heard: 'Denim wolf', whole: true, firedOn: 'Denim wolf' },
    { voice: 'Karen', heard: 'Venom wolf', whole: true, firedOn: 'Denim wolf' },
  ] },
  mondayCoffeeClub: { say: 'monday coffee club', voices: [
    { voice: 'Samantha', heard: 'Monday coffee Club', whole: true, firedOn: 'Monday' },
    { voice: 'Daniel', heard: 'Monday coffee Club', whole: true, firedOn: 'Monday coffee Club' },
    { voice: 'Karen', heard: 'Monday coffee Club', whole: true, firedOn: 'Monday coffee Club' },
  ] },
  sundayPizzaGhost: { say: 'sunday pizza ghost', voices: [
    { voice: 'Samantha', heard: 'Sunday pizza ghost', whole: true, firedOn: 'Sunday' },
    { voice: 'Daniel', heard: 'Sunday Pizza ghost', whole: true, firedOn: 'Sunday Pizza ghost' },
    { voice: 'Karen', heard: 'Sunday Pizza ghost', whole: true, firedOn: 'Sunday Pizza ghost' },
  ] },
}

// How speech matching spells a word. A module of its own that imports nothing: chat's matcher builds its cue words
// with it as it loads, and the senses system sits in import cycles with the systems it reads (land-economy-w3e).

/**
 * A word as speech matching compares it: lower case, letters and digits only, sounds that spell alike made one
 * (ph f, ck c q k, z s), and doubled letters single. "Let's GOOO" is lets, go; "MoonDad" is mondad.
 */
export function soundKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .replace(/ph/g, 'f')
    .replace(/ck|c|q/g, 'k')
    .replace(/z/g, 's')
    .replace(/(.)\1+/g, '$1')
}

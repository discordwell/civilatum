// The names of the channel's tokens in the game's texts, apart from channel.ts so the simulation can leave them in place
// without loading the name's rules: {ch}, {Ch} and {CH} (what chat calls the channel, lowercased, as written, in
// capitals), {chtag} (the name as a handle) and {chemote} (its emote prefix). Only a view fills them.
export const CHANNEL_TOKENS: ReadonlySet<string> = new Set(['ch', 'Ch', 'CH', 'chtag', 'chemote'])

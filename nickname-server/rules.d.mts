// Types for rules.mjs, which the game imports from here.
export declare const NAME_MAX: number
export declare const NICK_MAX: number
export declare const NICKS_MAX: number
export declare function graphemes(s: string): string[]
export declare function cleanName(raw: unknown): { name: string } | { why: string }
export declare function checkNicknames(list: unknown, name: string): string[]

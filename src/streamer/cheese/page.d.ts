// What stands in cheese.html itself.
/** Said over everything, with "Again" under it, which does `first` before it loads the page anew. */
declare function sorry(words: string, first?: () => void): void
/** Something the page is made of does not come: once in ten minutes it is fetched anew, and `otherwise` where it cannot be. */
declare function anew(otherwise: () => void): void
declare const lost: (e: Event) => void

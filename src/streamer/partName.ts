/** The part's name for a module path: './gacha/part.tsx' is 'gacha', './ui/desk/part.tsx' is 'ui-desk'. */
export const partName = (path: string): string => path.replace(/^\.\//, '').replace(/\/part\.tsx$/, '').replace(/\//g, '-')

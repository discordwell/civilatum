import { lazy, type ComponentType, type LazyExoticComponent } from 'react'

/** Something over the picture that is fetched once the page has begun. Where the line is bad it is asked for again, and where it never comes the game goes on without it: with `lazy` alone
 *  whatever is round it breaks. */
export const soon = <P extends object>(fetch: () => Promise<{ default: ComponentType<P> }>): LazyExoticComponent<ComponentType<P>> => lazy(async () => {
  for (let wait = 1000; wait < 40000; wait *= 2) {
    try {
      return await fetch()
    } catch {
      await new Promise((then) => setTimeout(then, wait))
    }
  }
  return { default: () => null }
})

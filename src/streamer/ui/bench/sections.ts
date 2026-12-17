// Sections other units add to the bench (SPEC 10): any ui/bench/sections/<name>/section.tsx that default-exports a
// component, with `title` and `order` beside it, is drawn on the bench in order, with no edit here. A section may also
// export `badge`, a few characters the rail's jump bar shows beside its title (the shop: how many things you can buy).
import type { ComponentType } from 'react'
import type { GameState } from '../../sim/types'

export type Badge = (s: GameState) => string | null

export interface BenchSection {
  name: string // its folder
  title: string
  order: number
  Section: ComponentType
  badge?: Badge
}

interface SectionModule {
  default?: ComponentType
  title?: string
  order?: number
  badge?: Badge
}

const FOUND = import.meta.glob<SectionModule>('./sections/*/section.tsx', { eager: true })

/** './sections/shop/section.tsx' is 'shop'. */
const nameOf = (path: string): string => path.replace(/^\.\/sections\//, '').replace(/\/section\.tsx$/, '')

export function sectionsOf(found: Record<string, SectionModule>): BenchSection[] {
  return Object.entries(found)
    .flatMap(([path, m]) => {
      if (!m.default) return []
      const name = nameOf(path)
      return [{ name, title: m.title ?? name, order: m.order ?? 100, Section: m.default, badge: m.badge }]
    })
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
}

export const SECTIONS: readonly BenchSection[] = sectionsOf(FOUND)

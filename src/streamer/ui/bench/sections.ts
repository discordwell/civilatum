// Sections other units add to the bench (SPEC 10): any ui/bench/sections/<name>/section.tsx that default-exports a
// component, with `title` and `order` beside it, is drawn on the bench in order, with no edit here.
import type { ComponentType } from 'react'

export interface BenchSection {
  name: string // its folder
  title: string
  order: number
  Section: ComponentType
}

interface SectionModule {
  default?: ComponentType
  title?: string
  order?: number
}

const FOUND = import.meta.glob<SectionModule>('./sections/*/section.tsx', { eager: true })

/** './sections/shop/section.tsx' is 'shop'. */
const nameOf = (path: string): string => path.replace(/^\.\/sections\//, '').replace(/\/section\.tsx$/, '')

export function sectionsOf(found: Record<string, SectionModule>): BenchSection[] {
  return Object.entries(found)
    .flatMap(([path, m]) =>
      m.default
        ? [{ name: nameOf(path), title: m.title ?? nameOf(path), order: m.order ?? 100, Section: m.default }]
        : [],
    )
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name))
}

export const SECTIONS: readonly BenchSection[] = sectionsOf(FOUND)

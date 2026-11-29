// The game was called Civilatus until 2026-11-29, and its browser storage keys carried that name. Copy each old
// key to its new name once, so a player's save, best scores and mute setting survive the rename.
const OLD = 'civilatus'
const NEW = 'civilatum'

export function carryOldKeys(st: Storage | null = safeStorage()): void {
  if (!st) return
  try {
    const old: string[] = []
    for (let i = 0; i < st.length; i++) {
      const k = st.key(i)
      if (k && k.startsWith(OLD)) old.push(k)
    }
    for (const k of old) {
      const renamed = NEW + k.slice(OLD.length)
      const v = st.getItem(k)
      if (v !== null && st.getItem(renamed) === null) st.setItem(renamed, v)
      st.removeItem(k)
    }
  } catch {
    // storage blocked or full: the old keys stay where they are, and nothing else depends on this
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

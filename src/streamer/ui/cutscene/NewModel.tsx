// (user, 2026-12-22) "Day 2, you get a cutscene about how Anthropic has just released a new model."
export function NewModel({ onDone }: { onDone: () => void }) {
  return <button onClick={onDone}>Anthropic has just released a new model.</button>
}

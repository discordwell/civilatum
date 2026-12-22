// How viewers will see and hear you, set up inside your stream window before the first stream.
// (user, 2026-12-22) "You set up your webcam and microphone (or, if you don't, the game will let you pick a VTuber avatar &
// TTS so you can type and it'll read your 'responses' live to you."
export function SetUp({ onReady }: { onReady: () => void }) {
  return <button onClick={onReady}>Go live</button>
}

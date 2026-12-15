// The speech sense: shout-outs and the topic of talk, heard by the browser's on-device recognizer. What other units
// import. The simulation takes the event types and maps them to its own actions; the shell makes one sense with
// createSpeech(), or createFakeSpeech() for a headless browser.
export type {
  ListenStop,
  SpeechEvent,
  SpeechSense,
  SpeechSupport,
  SpokenName,
  TopicEntry,
  TopicWords,
  Unsupported,
} from './types'
export { createSpeech, browserEnv, MODEL_BYTES } from './speech'
export type { SpeechEnv } from './speech'
export { createFakeSpeech, fakeSpeechEnv } from './fake'
export type { FakeLine, FakeOptions } from './fake'
export { DEFAULT_TOPICS, findNames, nameKeys, phrasesFor, spokenForms, topicOf, words } from './match'
export { PRIVACY_NOTICE, stopText, supportText } from './copy'

// Ask the real model once, through the server's own route, for one name's nicknames, and print the answer and the
// log line: the one check that needs a key (the tests use a fake upstream). Usage, from the repository's root:
//
//   ANTHROPIC_API_KEY=... node nickname-server/try.mjs "xX_Dark_Slayer_69_Xx"
import { configFrom, createHandler } from './server.mjs'

const name = process.argv[2] ?? 'xX_Dark_Slayer_69_Xx'
const cfg = configFrom()
if (!cfg.key) {
  console.error('ANTHROPIC_API_KEY is not set: the server would answer no-key.')
  process.exit(2)
}
const ask = createHandler(cfg)
const r = await ask({
  method: 'POST',
  path: '/api/nicknames',
  headers: { origin: cfg.origins[0] },
  address: 'try',
  body: JSON.stringify({ name }),
})
console.log(r.status, r.body)
process.exit(r.status === 200 ? 0 : 1)

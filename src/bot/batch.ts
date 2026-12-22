// A batch of games of one profile, spread over worker threads: what the command line (cli.ts) and the balance scripts
// run. The same seed and profile play the same game on any number of threads.
import { availableParallelism } from 'node:os'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { runGame, type GameResult, type RunOptions } from './run'

/** The games of a batch: a run's options without the seed. Plain data, so it can be handed to a worker. */
export type Games = Omit<RunOptions, 'seed' | 'instrument'>
interface Job {
  games: Games
  seeds: number[]
}

const runJob = ({ games, seeds }: Job): GameResult[] => seeds.map((seed) => runGame({ ...games, seed }))

if (!isMainThread) parentPort!.postMessage(runJob(workerData as Job))

// Each worker compiles the sim before its first game, so it should get a few games, and past about eight threads
// the batch gets no faster.
const MAX_DEFAULT_THREADS = 8
const MIN_GAMES_PER_THREAD = 2
export function defaultThreads(seeds: number): number {
  return Math.max(1, Math.min(MAX_DEFAULT_THREADS, availableParallelism() - 1, Math.ceil(seeds / MIN_GAMES_PER_THREAD)))
}

function runInWorker(job: Job): Promise<GameResult[]> {
  return new Promise((resolve, reject) => {
    const w = new Worker(new URL(import.meta.url), { workerData: job, execArgv: process.execArgv })
    w.once('message', (results: GameResult[]) => {
      resolve(results)
      void w.terminate()
    })
    w.once('error', reject)
  })
}

/** `count` games on seeds `firstSeed`, `firstSeed + 1`, ..., in seed order. */
export async function runBatch(
  games: Games,
  firstSeed: number,
  count: number,
  threads = defaultThreads(count),
): Promise<GameResult[]> {
  const seeds = Array.from({ length: count }, (_, i) => firstSeed + i)
  if (threads <= 1) return runJob({ games, seeds })
  const chunks: number[][] = Array.from({ length: Math.min(threads, seeds.length) }, () => [])
  seeds.forEach((seed, i) => chunks[i % chunks.length]!.push(seed))
  const parts = await Promise.all(chunks.map((chunk) => runInWorker({ games, seeds: chunk })))
  return parts.flat().sort((a, b) => a.seed - b.seed)
}

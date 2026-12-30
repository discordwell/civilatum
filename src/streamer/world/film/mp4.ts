// A small writer of MP4 files: one H.264 picture track, one sound track (AAC, or Opus where a browser has no AAC), all of it in memory, and the list of what is in
// it at the front, so that a player can begin before it has all of it. ISO 14496-12 (boxes), -14 (esds), -15 (avcC).

export interface Sample { data: Uint8Array; key: boolean; /** In the track's own units. */ at: number; long: number }
export interface Track {
  /** Units a second. */
  rate: number
  samples: readonly Sample[]
  /** What the decoder has to know first: avcC, or the AudioSpecificConfig, or the Opus head. */
  about: Uint8Array
}
export interface PictureTrack extends Track { width: number; height: number; colours?: { primaries: number; transfer: number; matrix: number; full: boolean } }
export interface SoundTrack extends Track { codec: 'aac' | 'opus'; channels: number; /** Units of silence the encoder has put before it: a player leaves them out. */ early: number }

type Part = Uint8Array | string | readonly Part[] | { u8: readonly number[] } | { u16: readonly number[] } | { u32: readonly number[] }
const text = new TextEncoder()
function bytes(p: Part): Uint8Array {
  if (p instanceof Uint8Array) return p
  if (typeof p === 'string') return text.encode(p)
  if (Array.isArray(p)) return joined((p as readonly Part[]).map(bytes))
  if ('u8' in p) return Uint8Array.from(p.u8)
  const [list, size] = 'u16' in p ? [p.u16, 2] : [(p as { u32: readonly number[] }).u32, 4]
  const out = new Uint8Array(list.length * size), view = new DataView(out.buffer)
  list.forEach((n, i) => (size === 2 ? view.setUint16(i * 2, n) : view.setUint32(i * 4, n >>> 0)))
  return out
}
function joined(list: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(list.reduce((n, b) => n + b.length, 0))
  let at = 0
  for (const b of list) {
    out.set(b, at)
    at += b.length
  }
  return out
}
const box = (name: string, ...inside: Part[]): Uint8Array => {
  const b = bytes(inside)
  return joined([bytes({ u32: [b.length + 8] }), bytes(name), b])
}
const full = (name: string, version: number, flags: number, ...inside: Part[]): Uint8Array => box(name, { u32: [((version << 24) | flags) >>> 0] }, ...inside)
const u8 = (...n: number[]): Part => ({ u8: n }), u16 = (...n: number[]): Part => ({ u16: n }), u32 = (...n: number[]): Part => ({ u32: n })
const none = (n: number): Part => new Uint8Array(n)
const STRAIGHT = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000)
/** The whole file counts in these. */
const SCALE = 60000

/** How often the same follows itself: [how many, what]. */
function runs(list: readonly number[]): number[] {
  const out: number[] = []
  for (const n of list) if (out.length && out.at(-1) === n) out[out.length - 2]!++
  else out.push(1, n)
  return out
}

/** Samples of a second lie together, picture and sound in turn: whoever streams it needs not jump. */
interface Chunk { track: number; from: number; n: number; at: number }
function woven(tracks: readonly Track[]): Chunk[] {
  const out: Chunk[] = []
  const next = tracks.map(() => 0)
  for (let sec = 0.5; next.some((n, i) => n < tracks[i]!.samples.length); sec += 0.5) tracks.forEach((t, i) => {
    const from = next[i]!
    while (next[i]! < t.samples.length && t.samples[next[i]!]!.at < sec * t.rate) next[i]!++
    if (next[i]! > from) out.push({ track: i, from, n: next[i]! - from, at: 0 })
  })
  return out
}

function table(t: Track, chunks: readonly Chunk[], about: Uint8Array): Uint8Array {
  const { samples } = t
  const keys = samples.flatMap((s, i) => (s.key ? [i + 1] : []))
  // In the order in which they are decoded each has its turn; where it is shown at another time, by how much.
  const turns: number[] = []
  samples.reduce((at, s) => (turns.push(at), at + s.long), 0)
  const late = samples.map((s, i) => s.at - turns[i]!)
  const per = chunks.map((c) => c.n), firsts = per.flatMap((n, i) => (i && per[i - 1] === n ? [] : [i + 1, n, 1]))
  const long = runs(samples.map((s) => s.long))
  return box('stbl', full('stsd', 0, 0, u32(1), about), full('stts', 0, 0, u32(long.length / 2), u32(...long)),
    ...(late.some((n) => n) ? [full('ctts', 1, 0, u32(runs(late).length / 2), u32(...runs(late)))] : []),
    ...(keys.length < samples.length ? [full('stss', 0, 0, u32(keys.length), u32(...keys))] : []),
    full('stsc', 0, 0, u32(firsts.length / 3), u32(...firsts)), full('stsz', 0, 0, u32(0, samples.length), u32(...samples.map((s) => s.data.length))),
    full('stco', 0, 0, u32(chunks.length), u32(...chunks.map((c) => c.at))))
}

/** A descriptor of MPEG-4: its tag, how long it is, what is in it. */
const said = (tag: number, ...inside: Part[]): Uint8Array => {
  const b = bytes(inside)
  return joined([bytes(u8(tag, 0x80, 0x80, 0x80, b.length)), b])
}
function pictures({ width, height, about, colours }: PictureTrack): Uint8Array {
  const name = new Uint8Array(32)
  const colr = colours ? box('colr', 'nclx', u16(colours.primaries, colours.transfer, colours.matrix), u8(colours.full ? 0x80 : 0)) : none(0)
  return box('avc1', none(6), u16(1), none(16), u16(width, height), u32(0x480000, 0x480000, 0), u16(1), name, u16(24, 0xffff), box('avcC', about), colr, box('pasp', u32(1, 1)))
}
function sounds({ codec, channels, rate, about, samples }: SoundTrack): Uint8Array {
  const head = [none(6), u16(1), none(8), u16(channels, 16, 0, 0), u32(rate * 65536)] as const
  if (codec === 'opus') return box('Opus', ...head, box('dOps', opusHead(about)))
  const size = samples.reduce((n, s) => n + s.data.length, 0), secs = samples.reduce((n, s) => n + s.long, 0) / rate
  const bits = Math.round((size * 8) / Math.max(0.1, secs))
  return box('mp4a', ...head, full('esds', 0, 0, said(3, u16(2), u8(0), said(4, u8(0x40, 0x15, 0, 0x18, 0), u32(bits * 2, bits), said(5, about)), said(6, u8(2)))))
}
/** An Ogg head counts from its small end, a box from its big one. */
function opusHead(head: Uint8Array): Uint8Array {
  if (head.length < 19) return Uint8Array.from([0, 2, 312 >> 8, 312 & 255, 0, 0, 0xbb, 0x80, 0, 0, 0])
  const v = new DataView(head.buffer, head.byteOffset)
  return bytes([u8(0, head[9]!), u16(v.getUint16(10, true)), u32(v.getUint32(12, true)), u16(v.getUint16(16, true)), u8(0)])
}

const lasts = (t: Track): number => t.samples.reduce((n, s) => n + s.long, 0)

export function mp4(picture: PictureTrack, sound: SoundTrack | null): Blob {
  const tracks: Track[] = sound ? [picture, sound] : [picture]
  const chunks = woven(tracks)
  const seconds = lasts(picture) / picture.rate
  const track = (t: Track, i: number): Uint8Array => {
    const mine = chunks.filter((c) => c.track === i), see = i === 0
    const early = see ? 0 : sound!.early
    return box('trak',
      full('tkhd', 0, 3, u32(0, 0, i + 1, 0, Math.round(seconds * SCALE), 0, 0), u16(0, 0, see ? 0 : 0x100, 0), STRAIGHT, u32(see ? picture.width * 65536 : 0, see ? picture.height * 65536 : 0)),
      // It is as long as the picture, and begins after what the encoder has put before it.
      box('edts', full('elst', 0, 0, u32(1, Math.round(Math.min(seconds, (lasts(t) - early) / t.rate) * SCALE), early, 0x10000))),
      box('mdia', full('mdhd', 0, 0, u32(0, 0, t.rate, lasts(t)), u16(0x55c4, 0)), full('hdlr', 0, 0, u32(0), see ? 'vide' : 'soun', none(12), see ? 'pictures\0' : 'sound\0'),
        box('minf', see ? full('vmhd', 0, 1, none(8)) : full('smhd', 0, 0, none(4)), box('dinf', full('dref', 0, 0, u32(1), full('url ', 0, 1))),
          table(t, mine, see ? pictures(picture) : sounds(sound!)))))
  }
  const front = (): Uint8Array => joined([box('ftyp', 'isom', u32(0x200), 'isomiso2avc1mp41'),
    box('moov', full('mvhd', 0, 0, u32(0, 0, SCALE, Math.round(seconds * SCALE), 0x10000), u16(0x100), none(10), STRAIGHT, none(24), u32(tracks.length + 1)), ...tracks.map(track))])
  // Where things lie depends on how long the list is, and that does not depend on where they lie.
  let at = front().length + 8
  for (const c of chunks) {
    c.at = at
    for (let i = c.from; i < c.from + c.n; i++) at += tracks[c.track]!.samples[i]!.data.length
  }
  const size = at - front().length
  const data = chunks.flatMap((c) => tracks[c.track]!.samples.slice(c.from, c.from + c.n).map((s) => s.data))
  return new Blob([front(), bytes([u32(size), 'mdat']), ...data] as BlobPart[], { type: 'video/mp4' })
}

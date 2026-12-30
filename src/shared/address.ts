/**
 * The text of a diagram carried in an address (`embed.html#…`, `svg/….svg`): its source. A source that carries its
 * text has one of three forms, told apart by a sign of it, a `~` at its start or a `%` anywhere:
 *
 * - `~`, then the text deflated, as URL-safe base64: what `pack` writes, a third to a half as long as the others.
 * - The text as URL-safe base64 of its UTF-8 bytes: what `encode` writes, at once, for a caller that cannot wait.
 * - The text itself, percent-encoded as `encodeURIComponent` writes it: what a person, or a language model answering
 *   in a chat, writes with no base64 at hand, and cannot deflate. A diagram has a space or a line break in it, so
 *   that form always has a `%`, and base64 never has one.
 *
 * `~` is in no alphabet of the other two, and no address escapes it, in a fragment or in a path.
 *
 * A diagram whose source would be longer than `CARRIED` is kept instead, sealed, and its source names it: `@`, the
 * name it is kept under, a dot, and the key that opens it. `seal` and `unseal` write and read what is kept, and fetch
 * nothing: the editor the link came from keeps it, and reads it.
 */

/** Short enough for the picture the image endpoint writes a mistake in. */
const NONE = 'Tritone: no diagram in this address: write it as base64url or percent-encoded'

/** The most text `unpack` gives, in bytes: deflate packs a thousand times, so a short address may ask for megabytes. */
const UNPACKED = 256_000

/**
 * The longest source a link carries, in characters: past it a link is a wall to read and to copy, so the Share window
 * of the editor keeps the diagram sealed instead, and hands out a link that names it. Every sample but one is under it:
 * `roadmap`, as much as a trail holds, is past it.
 */
export const CARRIED = 2_000

/** The first byte of what `seal` writes: a later version seals another way, and still reads this one. */
const VERSION = 1

/** Bytes as URL-safe base64, with no padding. */
const base64 = (bytes: Uint8Array) =>
  btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

/** The bytes of URL-safe base64. */
const bytesOf = (source: string) =>
  Uint8Array.from(atob(source.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))

/** The text deflated, with the `deflate-raw` of the platform. */
const deflate = async (text: string) =>
  new Uint8Array(
    await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(),
  )

/** The text of deflated bytes, given up past `most` bytes of it: a few bytes can inflate to megabytes. */
async function inflate(bytes: Uint8Array<ArrayBuffer>, most: number): Promise<string> {
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
  const pieces: BlobPart[] = []
  for (let size = 0; ; ) {
    const { done, value } = await reader.read().catch(() => Promise.reject(new Error(NONE)))
    if (done) return new Blob(pieces).text()
    size += value.length
    if (size > most) {
      reader.cancel()
      throw new Error(`Tritone: no diagram in this address: it unpacks to more than ${most} bytes`)
    }
    pieces.push(value)
  }
}

/** A source written at once: URL-safe base64 of the text. `pack` writes a shorter one, for a caller that can wait. */
export function encode(text: string): string {
  return base64(new TextEncoder().encode(text))
}

/**
 * The text a source holds, at once: base64, or the text percent-encoded. A packed source is undone by a stream, which
 * takes its time: `unpack` reads it, and the mistake here says so.
 */
export function decode(source: string): string {
  if (source.startsWith('~')) throw new Error('Tritone: this address is packed: unpack reads it')
  if (/^(?:@|%40)/i.test(source))
    throw new Error('Tritone: this address names a diagram kept by the editor it came from: open the whole link there')
  try {
    if (source.includes('%')) return decodeURIComponent(source)
    return new TextDecoder().decode(bytesOf(source))
  } catch {
    throw new Error(NONE)
  }
}

/**
 * The shortest source of a text: `~` and the text deflated, with the `deflate-raw` of the platform, or what `encode`
 * writes when that is no shorter, as for a text of a few words.
 */
export async function pack(text: string): Promise<string> {
  const packed = `~${base64(await deflate(text))}`
  const plain = encode(text)
  return packed.length < plain.length ? packed : plain
}

/**
 * The text a source holds, in any of the three forms. A packed one is read a piece at a time, and given up past `most`
 * bytes of text, with the mistake of an address that holds no diagram: a few bytes of rubbish after `~` can ask for
 * megabytes.
 */
export async function unpack(source: string, most = UNPACKED): Promise<string> {
  // a page that escapes more than it has to writes `~` as `%7E`
  const packed = source.replace(/^%7e/i, '~')
  if (!packed.startsWith('~')) return decode(source)
  let bytes: Uint8Array<ArrayBuffer>
  try {
    bytes = bytesOf(packed.slice(1))
  } catch {
    throw new Error(NONE)
  }
  return inflate(bytes, most)
}

/** The name bytes are kept under: the first 16 characters of the URL-safe base64 of their SHA-256. */
export const nameOf = async (bytes: Uint8Array<ArrayBuffer>) =>
  base64(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).slice(0, 16)

/** The name and the key of a source that names a kept diagram, `@<name>.<key>`, and none for any other source. */
export function kept(source: string): { name: string; key: string } | undefined {
  // `@` escaped by a page that escapes more than it has to
  const [, name, key] = /^(?:@|%40)([\w-]{16})\.([\w-]{22})$/.exec(source) ?? []
  return name ? { name, key } : undefined
}

/**
 * A text sealed to be kept: its bytes, the name they are kept under, and the key that opens them, which only its
 * link holds, as 22 characters of URL-safe base64. The bytes are the version, a nonce of 12 random bytes, then the
 * text deflated and sealed with AES-GCM and a key of 128 bits made for it. A new key each time, so the same text
 * sealed twice has two names. A text longer than what `unseal` gives is refused: no link would open it.
 */
export async function seal(text: string): Promise<{ bytes: Uint8Array<ArrayBuffer>; name: string; key: string }> {
  if (new Blob([text]).size > UNPACKED)
    throw new Error(`Tritone: a diagram is kept up to ${UNPACKED} bytes of text: no link would open this one`)
  const raw = crypto.getRandomValues(new Uint8Array(16))
  const nonce = crypto.getRandomValues(new Uint8Array(12))
  const secret = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt'])
  const sealed = new Uint8Array(
    await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, secret, await deflate(text)),
  )
  const bytes = new Uint8Array(13 + sealed.length)
  bytes.set([VERSION, ...nonce])
  bytes.set(sealed, 13)
  return { bytes, name: await nameOf(bytes), key: base64(raw) }
}

/**
 * The text `seal` sealed in `bytes`, opened with the key of its link, and given up past `most` bytes of it, as
 * `unpack` gives up. Each mistake is for the reader of the link: bytes of a version this page does not know, a key
 * that does not open them.
 */
export async function unseal(bytes: Uint8Array<ArrayBuffer>, key: string, most = UNPACKED): Promise<string> {
  if (bytes[0] !== VERSION) throw new Error('Tritone: this diagram is kept in a form this page does not know')
  let opened: ArrayBuffer
  try {
    const secret = await crypto.subtle.importKey('raw', bytesOf(key), 'AES-GCM', false, ['decrypt'])
    opened = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(1, 13) }, secret, bytes.subarray(13))
  } catch {
    throw new Error('Tritone: the key in this link does not open its diagram: the link may be cut short')
  }
  return inflate(new Uint8Array(opened), most)
}

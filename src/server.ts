import { unread } from './diagrams/graph/sources/unread'
import { isStory } from './diagrams/story/language/detect'
import { parseStory, TritoneError } from './diagrams/story/language/parser'
import { iconNames, isometric, renderStory } from './diagrams/story/render/renderer'
import { tools } from './diagrams/story/render/tools'
import { TONES } from './diagrams/story/types'
import { isTrail } from './diagrams/trail/language/detect'
import { kept, nameOf, unpack, unseal } from './shared/address'
import { esc } from './shared/escape'
import { findIcons, type IconPack, packsOf } from './shared/icons'

const MAX = 12_000 // longest source accepted, in characters of the address

/**
 * The most a picture draws of a story. What a drawing costs grows with its actors, its zones, its steps and what they
 * hold, much faster than with the length of its text, and a packed address of a hundred characters can carry hundreds
 * of each: 900 messages between two actors deflate to 72 bytes, and take six seconds to draw, and 20,000 pops over
 * one actor are an address of 660 characters and a picture of 7.8 MB. Within these the slowest story we could write
 * took about four seconds on a laptop, less than the slowest an address of `MAX` characters could carry before
 * addresses were packed. They hold three times the actors of the largest map that reads (`MOST.map` in advise.ts),
 * ten times the steps of the longest story that reads (`MOST.steps`), and the largest stories agents write.
 *
 * A trail is drawn as a story, and its cards say what no story holds: what each milestone takes, what is said of it,
 * its tags, its risks and its metrics, a row each. 60,000 items under one milestone are an address of 377 characters, and were a picture
 * of 6.4 MB. `rows` counts them over the whole trail: four, as many items as a card reads with (`MOST.items`), at each
 * of the 120 stations, and five times what the trail at its fullest holds (`samples/roadmap.tritone`).
 */
const DRAWN = { actors: 120, zones: 40, steps: 120, messages: 240, notes: 240, pops: 240, rows: 480 }

/**
 * The most bytes of one sealed diagram the store takes. The story of 24,228 characters that issue 115 began with is
 * about 8,800 sealed, so this holds one of some 175,000 characters, seven times as long; and a store filled on purpose
 * fills four times slower than it did at 256,000.
 */
const SEALED = 64_000

const picture = (svg: string, status = 200) =>
  new Response(svg, {
    status,
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      // the address is the diagram, so its picture changes only when the renderer does: a day is how long a page
      // that already showed it waits for the new one
      'cache-control': status === 200 ? 'public, max-age=86400' : 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })

/**
 * The story a text is drawn as: the one it tells, or for a trail the one its stations and its road make, `flat` when
 * it is drawn flat (see `storyOf` in diagrams/trail/layout.ts), with the trail itself, whose cards are counted. The
 * parser and the layout of a trail are fetched for the first text that is one, and handed what they share with this
 * file, as a page does.
 */
async function read(text: string, flat = false) {
  if (!isTrail(text)) return { story: parseStory(text), projection: undefined, trail: undefined }
  const { readTrail } = await import('./diagrams/trail/pipeline')
  return readTrail(text, flat, { TritoneError, TONES }, tools)
}

/**
 * The icons a story or a trail names, of the packs registered in the process that answers, as packs that hold nothing
 * else. A page that may fetch no pack, as one a chat draws in a frame, is handed them with the text: it registers
 * each, in this order, and draws the text as this process would. A text that is neither is refused as the parser of
 * stories refuses it.
 */
export const iconsOf = async (text: string): Promise<IconPack[]> => packsOf(iconNames((await read(text)).story))

/**
 * `GET …/<source>.svg` → the self-playing SVG of a story or of a trail, and with `?model=flat` after it the same
 * drawn flat, a story as a map and a trail as a chart in rows. The source is what `unpack` reads: packed, base64, or the text itself, percent-encoded. This is what lets a
 * diagram be an image: in a GitHub README, an e-mail, anywhere scripts and iframes are stripped. Written against the
 * standard Request and Response, and the `DecompressionStream` of the platform, so it runs on Bun, Deno, Cloudflare
 * Workers and Node 20.12+.
 *
 * A source that names a kept diagram, `@<name>.<key>`, is read from `store`, the one `handleStore` answers for, and
 * opened with the key of the address. With no store, no diagram is kept here, and the picture says so.
 */
export async function handleSvg(request: Request, store?: Pick<Store, 'get'>): Promise<Response> {
  const { pathname, searchParams } = new URL(request.url)
  const encoded = pathname
    .split('/')
    .pop()!
    .replace(/\.svg$/, '')
  const fail = (reason: string, status: number) => {
    const text = esc(reason)
    return picture(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 60" role="img" aria-label="${text}"><text x="12" y="36" font-family="monospace" font-size="13" fill="#b3261e">${text}</text></svg>`,
      status,
    )
  }
  if (encoded.length > MAX) return fail('Tritone: this diagram is too long for an image address', 414)
  try {
    const named = kept(encoded)
    let text: string
    if (named) {
      // A store that throws did not answer, and may answer the next request: no cache keeps a picture that says so.
      // What has no `get` is none: a runtime hands its handler more than the request, mounted as `{ fetch: handleSvg }`
      const bytes = await store?.get?.(named.name).catch(() => null)
      if (bytes === null) return fail('Tritone: the store of this server did not answer: try again later', 503)
      if (!bytes) return fail('Tritone: no diagram is kept under this name', 404)
      text = await unseal(bytes, named.key)
    } else text = await unpack(encoded)
    // An image is a story, or a trail, which is drawn as one: this file carries no other diagram type. Any other text
    // is told what `render` tells it where there is no Mermaid, which is where an image is drawn.
    if (!isStory(text) && !isTrail(text)) return fail(unread(text), 400)
    const flat = searchParams.get('model') === 'flat'
    // with the icons of the packs registered in the process that serves it: none, unless it registered some
    const { story: told, projection, trail } = await read(text, flat)
    const has = {
      actors: told.actors.length,
      zones: told.zones.length,
      steps: told.steps.length,
      messages: 0,
      notes: 0,
      pops: 0,
      rows: 0,
    }
    for (const step of told.steps) {
      has.messages += step.messages.length
      has.notes += step.notes.length
      has.pops += step.pops.length
    }
    for (const { items, tags, risks, set, say } of trail?.milestones ?? [])
      has.rows += items.length + tags.length + risks.length + set.length + say.length
    // the first count past what a picture draws, said alone: the seven would not fit in the picture of a mistake
    const past = (Object.keys(DRAWN) as (keyof typeof DRAWN)[]).find((what) => has[what] > DRAWN[what])
    if (past)
      return fail(
        `Tritone: an image draws up to ${DRAWN[past]} ${past}, and this ${trail ? 'trail' : 'story'} has ${has[past]}`,
        413,
      )
    const view = { loop: true, paper: true, icons: await findIcons(iconNames(told)) }
    // Flat when the address asks, as a page asks `render`, and on the floor for any other model. The flat view is
    // fetched for the first picture that is asked flat, and handed the tools: see `story` in diagrams/story/index.ts
    const seen = projection ?? (flat ? (await import('./diagrams/story/flat/render')).flat(tools) : isometric)
    return picture(renderStory(told, view, seen.draw(told, view)))
  } catch (error) {
    return fail(error instanceof Error ? error.message : 'Tritone: cannot read this address', 400)
  }
}

/** Whatever keeps the bytes of sealed diagrams under their names: a folder, a bucket. `get` gives none for a name it has not got. */
export interface Store {
  get(name: string): Promise<Uint8Array<ArrayBuffer> | undefined>
  put(name: string, bytes: Uint8Array<ArrayBuffer>): Promise<void>
}

/** An answer of the store that is no diagram: a word for whoever sent the request, never kept by a cache. */
const said = (reason: string, status: number, headers: Record<string, string> = {}) =>
  new Response(reason, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...headers },
  })

/**
 * `PUT …/<name>` with the bytes of a sealed diagram, then `GET …/<name>`: the store of the diagrams too long for a
 * link that carries them, which `seal` writes and `unseal` reads. The name is the last part of the path, and is worked
 * out again from the bytes: nobody writes over a diagram or puts another under its name, so writing needs no account,
 * and a request sent twice does no harm. Nothing lists what is kept, and nothing deletes it. What is kept never
 * changes, so its answer is kept by every cache for a year. No header opens it to another origin. Written against the
 * standard Request and Response, as `handleSvg` is, with `store` whatever keeps bytes under a name.
 */
export async function handleStore(request: Request, store: Store): Promise<Response> {
  const name = new URL(request.url).pathname.split('/').pop()!
  const named = /^[\w-]{16}$/.test(name)
  if (request.method === 'GET') {
    const bytes = named ? await store.get(name) : undefined
    if (!bytes) return said('Tritone: no diagram is kept under this name', 404)
    return new Response(bytes, {
      headers: {
        'content-type': 'application/octet-stream',
        'cache-control': 'public, max-age=31536000, immutable',
        'x-content-type-options': 'nosniff',
      },
    })
  }
  if (request.method !== 'PUT') return said('Tritone: the store answers GET and PUT', 405, { allow: 'GET, PUT' })
  if (!named) return said('Tritone: this is no name of a diagram', 400)
  if (Number(request.headers.get('content-length')) > SEALED)
    return said(`Tritone: a diagram is kept up to ${SEALED} bytes`, 413)
  // read a piece at a time: the length a request says is not what it sends
  const pieces: BlobPart[] = []
  const reader = request.body?.getReader()
  for (let size = 0; reader; ) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > SEALED) {
      reader.cancel()
      return said(`Tritone: a diagram is kept up to ${SEALED} bytes`, 413)
    }
    pieces.push(value)
  }
  const bytes = new Uint8Array(await new Blob(pieces).arrayBuffer())
  if ((await nameOf(bytes)) !== name) return said('Tritone: this name is not the one of these bytes', 400)
  if (await store.get(name)) return said('', 200)
  await store.put(name, bytes)
  return said('', 201)
}

import { esc } from './escape'

/** One icon of a pack, as Iconify writes it: SVG markup in a box `width` by `height`, from `left` and `top`. */
export interface Icon {
  body: string
  width?: number
  height?: number
  left?: number
  top?: number
}

/**
 * A pack of icons in the format of Iconify, as the `@iconify-json/*` packages publish it: a `prefix`, the icons by
 * their names, and `aliases`, other names of them. The box an icon does not give is the pack's, and 16 by 16 where
 * neither gives one. Of another name only its `parent` is read, the icon it names: the turns and flips of an icon or
 * of another name are not, and another name of another name is no name.
 */
export interface IconPack {
  prefix: string
  icons: Record<string, Icon>
  aliases?: Record<string, { parent: string }>
  width?: number
  height?: number
  left?: number
  top?: number
}

/** A pack fetched the first time a text names an icon that may be in it: `loader` is the page's own function. */
export interface IconLoader {
  prefix: string
  loader: () => Promise<IconPack | { default: IconPack }>
}

/** An icon a text named, found in a pack: its markup, its box, and an `id` no other icon has, `prefix:name`. */
export type FoundIcon = Required<Icon> & { id: string }

// by prefix, in the order they were registered: a pack registered again keeps its place
const packs = new Map<string, IconPack | IconLoader>()
// each loader, called once: every text after the first waits for the same pack
const loading = new Map<IconLoader, Promise<IconPack | undefined>>()

/** Adds a pack of icons, or replaces the one of the same prefix. */
export function registerIcons(pack: IconPack | IconLoader) {
  packs.set(pack.prefix, pack)
}

/**
 * The icons `names` name, by the name as it was written: a bare name is looked for in every pack, in the order they
 * were registered, and `prefix:name` in that pack alone. A name no pack has is not in the answer. A pack that has
 * to be fetched for it is fetched once, and one that cannot be, or whose loader gives no pack, is a pack with no
 * icons: neither an icon nor a kind no kind has, which is looked for as one, ever breaks a diagram.
 */
export async function findIcons(names: string[]): Promise<Map<string, FoundIcon>> {
  const found = new Map<string, FoundIcon>()
  for (const name of new Set(names)) {
    const [prefix, own] = name.includes(':') ? name.split(':') : [undefined, name]
    for (const entry of prefix === undefined ? packs.values() : [packs.get(prefix)]) {
      if (!entry) continue
      if ('loader' in entry && !loading.has(entry)) {
        // asked inside a promise: a loader that throws fails as one that rejects does, and is not asked again
        const opened = Promise.resolve()
          .then(() => entry.loader())
          .then((loaded) => ('default' in loaded ? loaded.default : loaded))
        loading.set(
          entry,
          opened.catch(() => undefined),
        )
      }
      const pack = 'loader' in entry ? await loading.get(entry) : entry
      // what a loader gave that is no pack has no icons
      if (!pack?.icons) continue
      // another name is the icon it names, with its id: a drawing that names both writes it once
      const named =
        !Object.hasOwn(pack.icons, own) && pack.aliases && Object.hasOwn(pack.aliases, own)
          ? pack.aliases[own].parent
          : own
      if (!Object.hasOwn(pack.icons, named)) continue
      const {
        body,
        width = pack.width ?? 16,
        height = pack.height ?? 16,
        left = pack.left ?? 0,
        top = pack.top ?? 0,
      } = pack.icons[named]
      found.set(name, { id: `${entry.prefix}:${named}`, body, width, height, left, top })
      break
    }
  }
  return found
}

/**
 * The icons `names` name, as packs that hold nothing else, in the order their packs were registered: what a server
 * hands a page that may fetch no pack. Registered there in that order, they give each of those names the icon it has
 * here, under the name of the icon or under another of its names, whichever was written.
 */
export async function packsOf(names: string[]): Promise<IconPack[]> {
  const some = new Map<string, IconPack & { aliases: Record<string, { parent: string }> }>()
  for (const [name, { id, ...icon }] of await findIcons(names)) {
    // an id is `prefix:name`, and the name of an icon has no colon in it
    const [prefix, named] = [id.slice(0, id.lastIndexOf(':')), id.slice(id.lastIndexOf(':') + 1)]
    const pack = some.get(prefix) ?? { prefix, icons: {}, aliases: {} }
    some.set(prefix, pack)
    pack.icons[named] = icon
    const written = name.slice(name.lastIndexOf(':') + 1)
    if (written !== named) pack.aliases[written] = { parent: named }
  }
  return [...packs.keys()].flatMap((prefix) => some.get(prefix) ?? [])
}

/** The id an icon is written under in a drawing, and that every id inside it starts with. */
const iconId = (icon: FoundIcon) => esc(`tritone-icon-${icon.id}`)

/**
 * Whether an icon is drawn in colours of its own, as a mark is, and not in `currentColor`, as a set drawn in lines is.
 * A mark is made to be seen on white, and in its colours a dark one is lost on the dark paper: it is drawn on a
 * plate of its own that is light in both themes, the class `own`.
 */
export const own = (icon: FoundIcon) => (/currentColor/i.test(icon.body) ? '' : ' own')

/** An icon in a box from `x`, `y`, `w` wide and `h` tall, used from where the drawing wrote it: see `symbols`. */
export const use = (icon: FoundIcon, x: number, y: number, w: number, h = w) =>
  `<use class="icon" href="#${iconId(icon)}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>`

/**
 * Each icon of a drawing once, for its <defs>, to be used from there. The ids inside it, of a gradient or a clip, are
 * named after it: two icons never share one, and two drawings of a page share the same icon's, a story and a graph
 * view as two stories do. What a pack holds is the page's own markup, written as it is.
 */
export function symbols(icons: Map<string, FoundIcon>) {
  let written = ''
  for (const icon of new Map([...icons.values()].map((icon) => [icon.id, icon])).values()) {
    const body = [...icon.body.matchAll(/\bid="([^"]+)"/g)].reduce(
      (marked, [, id]) =>
        marked.replace(new RegExp(`(id="|#)${id.replace(/\W/g, '\\$&')}(?=["')])`, 'g'), `$1${iconId(icon)}:${id}`),
      icon.body,
    )
    written += `<symbol id="${iconId(icon)}" viewBox="${icon.left} ${icon.top} ${icon.width} ${icon.height}">${body}</symbol>`
  }
  return written
}

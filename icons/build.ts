/**
 * The kit of icons: packs Tritone hands out, each a choice of icons from one set published in Iconify's format, a
 * development dependency pinned in package.json. `pnpm run icons` reads the list
 * of each pack in this folder, takes its icons from the set as it is installed, checks every body against what an icon
 * may hold, and writes the packs and their notices in `src/icons`, and in docs/icons.md the names of each pack, the
 * table of the sets and, in docs/assets, the picture of the story of each pack and the sheet of all its icons. The
 * same sources give the same bytes: build.test.ts holds the files to what this writes.
 */
import { parseStory } from '../src/diagrams/story/language/parser'
import { iconNames, renderStory } from '../src/diagrams/story/render/renderer'
import { iconCss, storyCss } from '../src/diagrams/story/render/styles'
import { esc } from '../src/shared/escape'
import { type FoundIcon, type Icon, type IconPack, own, symbols, use } from '../src/shared/icons'

const here = (path: string) => new URL(path, import.meta.url).pathname

/** The packs of the kit, each with the set it is chosen from: the set's prefix, its package `@iconify-json/<set>`. */
export const KIT = { general: 'lucide', tech: 'logos', k8s: 'k8s' }

// What a body may hold, in the manner of Eraser's svg-sanitize.ts: the elements and the attributes the three sets
// draw with, and in a style only `mask-type`. No script, no foreignObject, no image, no link: no element or attribute
// that is not listed. `xlink:href` is not, since a drawing declares no `xlink`: `href` is the one way to an address.
const ELEMENTS = new Set(
  `circle clipPath defs ellipse g linearGradient mask path pattern radialGradient rect stop use filter feBlend
  feColorMatrix feComposite feFlood feGaussianBlur feMerge feMergeNode feMorphology feOffset`.split(/\s+/),
)
const ATTRIBUTES = new Set(
  `id href style transform color opacity fill fill-opacity fill-rule clip-rule clip-path mask filter stroke
  stroke-width stroke-linecap stroke-linejoin stroke-miterlimit stroke-dasharray stroke-dashoffset stroke-opacity
  d x y width height cx cy r rx ry x1 x2 y1 y2 fx fy offset stop-color stop-opacity gradientUnits gradientTransform
  maskUnits patternUnits filterUnits color-interpolation-filters in in2 result stdDeviation flood-opacity values
  operator k2 k3 dx dy radius`.split(/\s+/),
)
// the longest body taken, in characters: a page fetches a whole pack for any one of its icons, so none may be heavy
const LONGEST = 16_000
// a name, as the kit writes them
const NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * Throws, saying what it found, unless a body is tags of the elements and attributes above and nothing else: no text,
 * no comment, no entity, a value in double quotes with no `<`, `>` or `&` in it, every tag closed in the order it was
 * opened, and every address (`href`, `url()`) a fragment of the same icon. What this cannot read is refused too.
 */
export function check(name: string, body: string) {
  const refuse = (what: string) => {
    throw new Error(`icons: ${name} ${what}`)
  }
  if (body.length > LONGEST) refuse(`is ${body.length} characters long, more than ${LONGEST}`)
  const ids = new Set([...body.matchAll(/\sid="([^"]*)"/g)].map(([, id]) => id))
  const local = (address: string) => address.startsWith('#') && ids.has(address.slice(1))
  const open: string[] = []
  const rest = body.replace(
    /<\/(\w+)>|<(\w+)((?:\s+[\w:-]+="[^"<>&]*")*)\s*(\/?)>/g,
    (_, closed: string, element: string, attributes: string, alone: string) => {
      if (closed) {
        if (open.pop() !== closed) refuse(`closes a <${closed}> it did not open`)
        return ''
      }
      if (!ELEMENTS.has(element)) refuse(`holds a <${element}>`)
      if (!alone) open.push(element)
      for (const [, attribute, value] of attributes.matchAll(/([\w:-]+)="([^"]*)"/g)) {
        if (!ATTRIBUTES.has(attribute)) refuse(`has ${attribute} on a <${element}>`)
        if (attribute === 'id' && !/^[\w-]+$/.test(value)) refuse(`has the id "${value}"`)
        if (attribute === 'href' && !local(value)) refuse(`points at ${value}`)
        for (const [, address] of value.matchAll(/url\(([^)]*)\)/g)) if (!local(address)) refuse(`points at ${address}`)
        if (attribute === 'style' && !/^mask-type:\w+;?$/.test(value)) refuse(`has the style "${value}"`)
      }
      return ''
    },
  )
  if (rest || open.length) refuse(`holds what is not a closed tag: ${(rest || `<${open.pop()}>`).slice(0, 40)}`)
}

/** The icons `names` name in one pack, found as a page finds them in the packs it registered. */
export function found(pack: IconPack, names: string[]) {
  const icons = new Map<string, FoundIcon>()
  for (const name of names) {
    const own = pack.aliases && Object.hasOwn(pack.aliases, name) ? pack.aliases[name].parent : name
    if (!Object.hasOwn(pack.icons, own)) continue
    const {
      body,
      width = pack.width ?? 16,
      height = pack.height ?? 16,
      left = pack.left ?? 0,
      top = pack.top ?? 0,
    } = pack.icons[own]
    icons.set(name, { id: `${pack.prefix}:${own}`, body, width, height, left, top })
  }
  return icons
}

// A cell of a sheet has room for the longest name of the kit, 26 letters of 11 px, and a row holds four: 720 px, about
// the width of a figure in a page of the site, where a name is still 11 px
const ACROSS = 4
const [WIDE, TALL] = [180, 88]

/**
 * The sheet of a pack, which docs/icons.md shows over its names: every icon on a tile, with its name under it, in the
 * order of its list, as a story draws an icon: a sign in lines in the ink of the theme, a mark on a plate light in
 * both themes. Its own paper, in the rules of a story: in a page it takes the page's theme, as an image the reader's.
 */
export function sheet(name: string, pack: IconPack) {
  const icons = found(pack, Object.keys(pack.icons))
  let cells = ''
  for (const [i, [named, icon]] of [...icons].entries()) {
    const [x, y] = [(i % ACROSS) * WIDE + WIDE / 2, Math.floor(i / ACROSS) * TALL + 16]
    cells += `<rect class="tile${own(icon)}" x="${x - 24}" y="${y}" width="48" height="48" rx="12"/>${use(icon, x - 20, y + 8, 40, 32)}<text x="${x}" y="${y + 66}">${esc(named)}</text>`
  }
  const [width, height] = [ACROSS * WIDE, Math.ceil(icons.size / ACROSS) * TALL + 16]
  const css = `${storyCss}${iconCss}
.tritone-story-scene .sheet .tile{fill:var(--t-card)}
.tritone-story-scene .sheet .tile.own{fill:light-dark(var(--t-paper),var(--t-ink))}
.tritone-story-scene .sheet text{font-size:11px;fill:var(--t-ink);text-anchor:middle}`
  return `<svg xmlns="http://www.w3.org/2000/svg" class="tritone-story-scene" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Every icon of ${name}"><style>${css}</style><rect class="paper" width="${width}" height="${height}" rx="16"/><defs>${symbols(icons)}</defs><g class="sheet">${cells}</g></svg>`
}

// What a source says of its own licence and of the marks it draws, kept beside its licence in the notices
const SAYS: Record<string, string> = {
  logos: `All logos appearing on the site are the property of their respective owners (the README of
gilbarbara/logos).`,
  k8s: `The Kubernetes Icons Set is licensed under a choice of either Apache-2.0 or CC-BY-4.0 (the README of its folder
in kubernetes/community): the kit takes it under Apache-2.0, as @iconify-json/k8s publishes it. The Iconify project
converted its SVG files into the bodies the pack holds. The Kubernetes logo is a registered trademark of The Linux
Foundation, and use of it as a trademark is subject to The Linux Foundation's Trademark Usage Guidelines at
https://www.linuxfoundation.org/trademark-usage/.`,
}

/** Every file of the kit, by its path from the top of the package, as this writes it. */
export async function build() {
  const files = new Map<string, string>()
  const kit = new Map<string, string>() // every name of the kit, and its pack
  const notices: string[] = []
  const sources: string[] = []
  let page = await Bun.file(here('../docs/icons.md')).text()
  // what this writes in the page, between `<!-- mark -->` and `<!-- /mark -->`
  const between = (mark: string, text: string) => {
    const marks = new RegExp(`(<!-- ${mark} -->\\n)[\\s\\S]*?(<!-- /${mark} -->)`)
    if (!marks.test(page)) throw new Error(`icons: docs/icons.md has no <!-- ${mark} --> and <!-- /${mark} -->`)
    page = page.replace(marks, (_, start: string, end: string) => `${start}${text}\n${end}`)
  }
  for (const [name, set] of Object.entries(KIT)) {
    const folder = Bun.resolveSync(`@iconify-json/${set}/package.json`, import.meta.dir).replace(/\/package\.json$/, '')
    const [source, info, manifest] = await Promise.all(
      ['icons.json', 'info.json', 'package.json'].map((file) => Bun.file(`${folder}/${file}`).json()),
    )
    // the licence is read where the package says it, and its text kept here by hand, after a person has read it
    const licence = Bun.file(here(`${set}.${manifest.license}.txt`))
    if (info.license.spdx !== manifest.license || !(await licence.exists())) {
      throw new Error(
        `icons: ${manifest.name} ${manifest.version} is under ${manifest.license}: read ${info.license.url}, and keep its text as icons/${set}.${manifest.license}.txt`,
      )
    }
    const icons: Record<string, Icon> = {}
    const aliases: Record<string, { parent: string }> = {}
    const rows: string[] = []
    for (const line of (await Bun.file(here(`${name}.txt`)).text()).split('\n')) {
      // an icon a line: its name, `=` and its name in the set where the two differ, then its other names
      const [first, ...others] = line.replace(/#.*/, '').trim().split(/\s+/)
      if (!first) continue
      const [own, from = own] = first.split('=')
      const icon: Icon & { hidden?: boolean; rotate?: number; hFlip?: boolean; vFlip?: boolean } = source.icons[from]
      if (!icon) throw new Error(`icons: ${set} has no icon ${from}`)
      if (icon.hidden) throw new Error(`icons: ${set} no longer shows ${from}: take the icon that replaced it`)
      if (icon.rotate || icon.hFlip || icon.vFlip) throw new Error(`icons: ${from} is turned, which is not read`)
      check(own, icon.body)
      const { body, width, height, left, top } = icon
      icons[own] = { body, width, height, left, top }
      // the other names of the line, then those the set gives the icon, but one that turns or flips it
      const named = [
        ...others,
        ...Object.keys(source.aliases ?? {}).filter(
          (alias) => source.aliases[alias].parent === from && Object.keys(source.aliases[alias]).length === 1,
        ),
      ]
      for (const each of [own, ...named]) {
        if (!NAME.test(each)) throw new Error(`icons: ${each} is not a name of the kit, in lower case with hyphens`)
        if (kit.has(each)) throw new Error(`icons: ${each} is a name in ${kit.get(each)} and in ${name}`)
        kit.set(each, name)
      }
      for (const other of named) aliases[other] = { parent: own }
      rows.push(`| \`${own}\` |${named.map((other) => ` \`${other}\``).join(',')} |`)
    }
    // in the order of the fields of Iconify's own packs
    const pack: IconPack = { prefix: source.prefix, icons, aliases, width: source.width, height: source.height }
    if (!Object.keys(aliases).length) delete pack.aliases
    files.set(`src/icons/${name}.json`, `${JSON.stringify(pack, null, 2)}\n`)
    notices.push(
      [
        `${name}.json: ${info.name}, ${rows.length} icons of ${manifest.name} ${manifest.version}`,
        `By ${info.author.name}, ${info.author.url}`,
        `Licence: ${manifest.license}, ${info.license.url}`,
        ...(SAYS[set] ? ['', SAYS[set]] : []),
        '',
        (await licence.text()).trim(),
      ].join('\n'),
    )
    sources.push(
      `| \`tritone/icons/${name}\` | ${info.name}, \`${manifest.name}\` | ${manifest.version} | ${manifest.license} | ${info.author.name} |`,
    )
    // the page: the sheet of the pack and its names, and the picture of the story over them, drawn with the pack
    const all = `assets/icons-${name}-all.svg`
    files.set(`docs/${all}`, sheet(name, pack))
    between(
      name,
      `<p><img src="${all}" alt="Every icon of ${name}, each with its name"></p>\n\n| Name | Other names |\n| --- | --- |\n${rows.join('\n')}`,
    )
    const picture = `assets/icons-${name}.svg`
    // the picture is a tag of HTML, for GitHub to show: the site puts the drawing itself in its place
    const story = new RegExp(`\`\`\`text\\n(story [^\`]*)\\n\`\`\`\\n\\n<p><img src="${picture}"`).exec(page)?.[1]
    if (!story) throw new Error(`icons: docs/icons.md has no story in a text block over <p><img src="${picture}"`)
    const told = parseStory(story)
    files.set(
      `docs/${picture}`,
      renderStory(told, { step: 0, motion: false, paper: true, icons: found(pack, iconNames(told)) }),
    )
  }
  const rule = `\n\n${'-'.repeat(80)}\n\n`
  files.set(
    'src/icons/NOTICES.txt',
    `The icons of Tritone's kit, the packs in this folder, are the work of the authors below, each under the licence
that follows its name. A pack holds icons of one set, their bodies as the set gives them. A mark is the trademark
of its owner, whatever the licence of the file that draws it: the kit hands it out to name what it stands for, as a
diagram does, and any other use of it is for its owner to allow.${rule}${notices.join(rule)}\n`,
  )
  between('sources', `| Pack | From | Version | Licence | By |\n| --- | --- | --- | --- | --- |\n${sources.join('\n')}`)
  files.set('docs/icons.md', page)
  return files
}

if (import.meta.main) {
  const root = here('../')
  for (const [path, text] of await build()) await Bun.write(root + path, text)
  console.log('icons: the packs, their notices, and docs/icons.md with its pictures')
}

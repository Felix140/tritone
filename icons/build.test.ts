/**
 * The kit of icons, held to the script that writes it and to what an icon may hold: the files of the repository are
 * what `build.ts` writes from the sets the package pins, every body passes its check, every name holds, and every
 * icon draws. Nothing here registers a pack: the test files of a run share the packs a page registered.
 */
import { expect, test } from 'bun:test'
import { people } from '../src/diagrams/story/kinds/people'
import { places } from '../src/diagrams/story/kinds/places'
import { rules } from '../src/diagrams/story/kinds/rules'
import { software } from '../src/diagrams/story/kinds/software'
import { things } from '../src/diagrams/story/kinds/things'
import { parseStory } from '../src/diagrams/story/language/parser'
import { renderStory } from '../src/diagrams/story/render/renderer'
import type { IconPack } from '../src/shared/icons'
import { build, check, found, KIT } from './build'

const root = new URL('../', import.meta.url).pathname
const built = await build()
const packs = await Promise.all(
  Object.keys(KIT).map(
    async (name) => [name, (await import(`../src/icons/${name}.json`)).default as IconPack] as const,
  ),
)

test('the packs, their notices, docs/icons.md and its pictures are what the script writes', async () => {
  const icons = Object.keys(KIT).flatMap((name) => [
    `src/icons/${name}.json`,
    `docs/assets/icons-${name}.svg`,
    `docs/assets/icons-${name}-all.svg`,
  ])
  expect([...built.keys()].sort()).toEqual([...icons, 'src/icons/NOTICES.txt', 'docs/icons.md'].sort())
  // after a change to a list, to the version of a set or to the page: pnpm run icons
  for (const [path, text] of built) expect([path, await Bun.file(root + path).text()]).toEqual([path, text])
})

test('every body passes the check, every name is in one pack only, and no two icons of a pack share an id', () => {
  const names = new Map<string, string>()
  for (const [name, pack] of packs) {
    const ids = new Map<string, string>()
    for (const [own, icon] of Object.entries(pack.icons)) {
      check(own, icon.body)
      for (const [, id] of icon.body.matchAll(/\sid="([^"]+)"/g)) {
        expect([`${name}:${own}`, ids.get(id) ?? own]).toEqual([`${name}:${own}`, own])
        ids.set(id, own)
      }
    }
    for (const each of [...Object.keys(pack.icons), ...Object.keys(pack.aliases ?? {})]) {
      expect(each).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect([each, names.get(each) ?? name]).toEqual([each, name])
      names.set(each, name)
    }
    // another name is that of an icon of its own pack
    for (const [other, { parent }] of Object.entries(pack.aliases ?? {})) {
      expect([other, Object.hasOwn(pack.icons, parent)]).toEqual([other, true])
    }
  }
  // what a writer reaches for first, and the five names `architecture-beta` has of its own
  for (const name of ['user', 'postgres', 'docker', 'k8s', 'pod', 'cloud', 'database', 'disk', 'internet', 'server']) {
    expect([name, names.has(name)]).toEqual([name, true])
  }
})

test('the check takes the markup of an icon set, and refuses anything else', () => {
  const ok = [
    '<path fill="none" stroke="currentColor" d="M2 8h12"/>',
    '<defs><linearGradient id="a"><stop offset="0" stop-color="#f90"/></linearGradient></defs><path fill="url(#a)" d="M0 0h8v8H0z"/>',
    '<defs><path id="p" d="M0 0h8"/></defs><use href="#p"/><mask id="m" style="mask-type:luminance"><rect width="8" height="8"/></mask>',
  ]
  for (const body of ok) expect(() => check('ok', body)).not.toThrow()
  const refused = {
    script: '<script>alert(1)</script>',
    foreignObject: '<foreignObject><div/></foreignObject>',
    image: '<image href="https://example.org/x.png"/>',
    'an event': '<path onclick="alert(1)" d="M0 0"/>',
    'an address out': '<use href="https://example.org/x.svg#a"/>',
    'a fragment of no element of it': '<use href="#nobody"/>',
    'an address in a paint': '<path fill="url(https://example.org/x.svg#a)" d="M0 0"/>',
    'xlink:href, which a drawing does not declare': '<defs><path id="p" d="M0 0"/></defs><use xlink:href="#p"/>',
    'a style with an address': '<path style="fill:url(https://example.org/x)" d="M0 0"/>',
    'a style of another property': '<path style="fill:red" d="M0 0"/>',
    text: '<g>hello</g>',
    'a comment': '<!-- a --><path d="M0 0"/>',
    'an entity': '<path d="M0 0" fill="&#x23;f90"/>',
    'a value in single quotes': "<path d='M0 0'/>",
    'a tag left open': '<g><path d="M0 0"/>',
    'a tag closed out of order': '<g><mask id="m"></g></mask>',
    'the end of the symbol it is written in': '</symbol><path d="M0 0"/>',
    'a body too long': `<path d="M0 0${'h1'.repeat(8000)}"/>`,
  }
  const refuses = (body: string) => {
    try {
      check('x', body)
      return false
    } catch (error) {
      return String(error).includes('icons: x ')
    }
  }
  for (const [what, body] of Object.entries(refused)) expect([what, refuses(body)]).toEqual([what, true])
})

test('every source is in the notices, under a licence decided on, with its text', async () => {
  const notices = built.get('src/icons/NOTICES.txt')!
  for (const [name, set] of Object.entries(KIT)) {
    const { version } = await Bun.file(Bun.resolveSync(`@iconify-json/${set}/package.json`, import.meta.dir)).json()
    expect(notices).toContain(`\n${name}.json: `)
    expect(notices).toContain(` of @iconify-json/${set} ${version}\n`)
  }
  // ISC for Lucide, with the MIT of what it drew from Feather in its text, CC0 for SVG Logos, and Apache 2.0 for the
  // Kubernetes Icons Set: none asks more than a notice. A licence of another family fails here
  const licences = [...notices.matchAll(/^Licence: ([^,]+),/gm)].map(([, licence]) => licence)
  expect(licences.sort()).toEqual(['Apache-2.0', 'CC0-1.0', 'ISC'])
  expect(notices).not.toMatch(/\bGNU\b|\bL?GPL\b|\bEPL\b|Mozilla Public License|ShareAlike|NonCommercial|NoDerivatives/)
  for (const text of ['ISC License', 'The MIT License', 'CC0 1.0 Universal', 'Apache License']) {
    expect(notices).toContain(text)
  }
})

test('the sheet of each pack draws every icon of it once, with its name, in the order of its list', () => {
  for (const [name, pack] of packs) {
    const svg = built.get(`docs/assets/icons-${name}-all.svg`)!
    const names = Object.keys(pack.icons)
    expect(svg.match(/<symbol /g)).toHaveLength(names.length)
    // a body may use a part of itself: the sheet's own uses are those of the class `icon`
    expect(svg.match(/<use class="icon"/g)).toHaveLength(names.length)
    expect([...svg.matchAll(/<text [^>]*>([^<]*)<\/text>/g)].map(([, named]) => named)).toEqual(names)
    // a mark is on its light plate, a sign in lines on the card of the theme
    expect(svg.match(/class="tile own"/g)?.length ?? 0).toBe(
      names.filter((named) => !/currentColor/i.test(pack.icons[named].body)).length,
    )
  }
})

test('every icon of every pack is drawn once by the story renderer, on an actor, and gives markup', () => {
  for (const [, pack] of packs) {
    const names = Object.keys(pack.icons)
    // a dozen actors a story, each a service that wears an icon of the pack
    for (let at = 0; at < names.length; at += 12) {
      const some = names.slice(at, at + 12)
      const lines = some.map((name, i) => `a${i}(service)[${name}] icon ${name}`)
      const svg = renderStory(parseStory(`story Icons\n${lines.join('\n')}\nstep One`), {
        step: 0,
        motion: false,
        icons: found(pack, some),
      })
      for (const name of some) {
        const id = `tritone-icon-${pack.prefix}:${name}`
        expect([name, svg.split(`<symbol id="${id}"`).length - 1, svg.includes(`href="#${id}"`)]).toEqual([
          name,
          1,
          true,
        ])
      }
    }
  }
})

test('docs/icons.md gives each pack its count, and each of the 40 kinds of actor a sign of general', () => {
  const page = built.get('docs/icons.md')!
  for (const [name, pack] of packs) {
    const count = Object.keys(pack.icons).length
    expect([name, new RegExp(`^\\| \`tritone/icons/${name}\` \\| (The )?${count} `, 'm').test(page)]).toEqual([
      name,
      true,
    ])
  }
  const table = /^\| Kind \| Sign \|.*\n([\s\S]*?)\n\n/m.exec(page)?.[1] ?? 'no table of kinds'
  const signs = [...table.matchAll(/\| `([\w-]+)` \| `([\w-]+)` /g)].map(([, kind, sign]) => [kind, sign])
  const kinds = [software, people, places, things, rules].flatMap(Object.keys)
  expect(signs.map(([kind]) => kind).sort()).toEqual(kinds.sort())
  const general = packs.find(([name]) => name === 'general')![1]
  for (const [kind, sign] of signs) expect([kind, Object.hasOwn(general.icons, sign)]).toEqual([kind, true])
})

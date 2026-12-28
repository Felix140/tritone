/**
 * The package as npm gets it, written to `dist/npm`: `pnpm run build:npm`. The checkout exports its TypeScript, which a
 * bundler of the same repository reads and Node does not; what is published is built from it, and nothing else of the
 * folder goes with it.
 *
 *   dist/<entry>.js      the entries of code as ES modules, minified, built together and split: a part two entries
 *                        share is one file, so a page that registers icons with one entry and draws with another has
 *                        one registry, and what the source fetches with `import()`, the graph pipeline, each model,
 *                        the flat view and the trail, is still a file fetched when a text needs it
 *   dist/<entry>.d.ts    their declarations, as TypeScript writes them, a file a module, each import with its extension
 *   dist/tritone.js      the library as one file with every part inside it, for a page with no bundler
 *   dist/icons/          the packs of the kit, in JSON, and the notices of their licences beside them
 *   docs/                the documentation, which the pages of the README lead to
 *   README.md, LICENSE, CHANGELOG.md
 *   package.json         the manifest of the checkout with its entries led to those files, and no script, no
 *                        development tool and no `private`
 *
 * `npm pack` or `npm publish`, run in `dist/npm`, takes that folder whole: `npm.test.ts` installs the archive in an
 * empty project and uses it from Node, from TypeScript and from a browser.
 */
import { existsSync, readFileSync } from 'node:fs'
import { cp, rm } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'

const ROOT = import.meta.dir
const OUT = join(ROOT, 'dist/npm')
const manifest = await Bun.file(join(ROOT, 'package.json')).json()
// what the checkout exports: an entry of code is a file of TypeScript, a pack a file of JSON, the pages a folder
const exported = Object.entries(manifest.exports as Record<string, string>)
const code = exported.flatMap(([, path]) => (path.endsWith('.ts') ? [basename(path, '.ts')] : []))

await rm(OUT, { recursive: true, force: true })

const split = {
  entrypoints: code.map((name) => join(ROOT, `src/${name}.ts`)),
  target: 'browser',
  format: 'esm',
  splitting: true,
} as const
await Bun.build({ ...split, outdir: join(OUT, 'dist'), minify: true })

// Bun gives a split build a file that holds its stand-in for `require`, and has the other files import it, though no
// line of the library asks for one. A bundler that reads the package would be handed a `require` it cannot follow:
// Bun itself, building a script of the old kind from these files, leaves a name nothing defines. So the file goes, and
// the imports of it. The same build, not minified, says by name that nothing else uses it
const plain = await Bun.build(split)
const named = await Promise.all(plain.outputs.map((output) => output.text()))
const used = named
  .filter((text) => !text.includes('typeof require'))
  .map((text) => text.replace(/^import\s*(\{\s*__require\s*\}\s*from\s*)?"[^"]+";?$/gm, ''))
  .filter((text) => text.includes('__require'))
if (used.length) throw new Error(`npm.ts: ${used.length} built files use the require of Bun, which is not published`)
const built = [...new Bun.Glob('*.js').scanSync(join(OUT, 'dist'))]
const shims = built.filter((file) => readFileSync(join(OUT, 'dist', file), 'utf8').includes('typeof require'))
for (const shim of shims) await rm(join(OUT, 'dist', shim))
for (const file of built.filter((file) => !shims.includes(file))) {
  const path = join(OUT, 'dist', file)
  const text = shims.reduce(
    (text, shim) =>
      text.replaceAll(`import"./${shim}";`, '').replace(new RegExp(`import\\{[^}]*\\}from"\\./${shim}";`), ''),
    readFileSync(path, 'utf8'),
  )
  if (shims.some((shim) => text.includes(shim))) throw new Error(`npm.ts: ${file} still asks for the require of Bun`)
  await Bun.write(path, text)
}

await Bun.build({
  entrypoints: [join(ROOT, 'src/index.ts')],
  outdir: join(OUT, 'dist'),
  naming: 'tritone.js',
  target: 'browser',
  format: 'esm',
  minify: true,
})

// The declarations: TypeScript writes one for each module of `src`, tests and their pages left out. It writes an
// import as the source has it, with no extension, which a project that resolves as Node does cannot follow
const typed = Bun.spawnSync([process.execPath, 'x', 'tsc', '-p', 'tsconfig.npm.json'], { cwd: ROOT })
if (!typed.success) throw new Error(`npm.ts: the declarations were not written\n${typed.stdout}${typed.stderr}`)
for (const file of new Bun.Glob('**/*.d.ts').scanSync(join(OUT, 'dist'))) {
  const path = join(OUT, 'dist', file)
  const text = await Bun.file(path).text()
  const led = text.replace(/(\bfrom\s+|\bimport\()(['"])(\.{1,2}\/[^'"]+)\2/g, (_, lead, quote, to) => {
    const target = join(dirname(path), to)
    const file = existsSync(`${target}.d.ts`) ? `${to}.js` : existsSync(`${target}/index.d.ts`) ? `${to}/index.js` : ''
    if (!file) throw new Error(`npm.ts: ${path} imports ${to}, which has no declaration`)
    return `${lead}${quote}${file}${quote}`
  })
  await Bun.write(path, led)
}

for (const [, path] of exported) {
  if (path.endsWith('.json')) await cp(join(ROOT, path), join(OUT, 'dist/icons', basename(path)))
}
await cp(join(ROOT, 'src/icons/NOTICES.txt'), join(OUT, 'dist/icons/NOTICES.txt'))
for (const file of ['README.md', 'LICENSE', 'CHANGELOG.md']) await cp(join(ROOT, file), join(OUT, file))
await cp(join(ROOT, 'docs'), join(OUT, 'docs'), { recursive: true })

// `repository` and `bugs` go with it as the checkout says them: npm holds a package a workflow publishes to the
// repository its manifest names
const { name, version, description, license, keywords, homepage, repository, bugs } = manifest
await Bun.write(
  join(OUT, 'package.json'),
  `${JSON.stringify(
    {
      name,
      version,
      description,
      license,
      keywords,
      homepage,
      repository,
      bugs,
      type: 'module',
      main: './dist/index.js',
      types: './dist/index.d.ts',
      exports: {
        ...Object.fromEntries(
          exported.map(([entry, path]) => {
            if (path.endsWith('.json')) return [entry, `./dist/icons/${basename(path)}`]
            if (!path.endsWith('.ts')) return [entry, path]
            const file = `./dist/${basename(path, '.ts')}`
            return [entry, { types: `${file}.d.ts`, default: `${file}.js` }]
          }),
        ),
        './dist/tritone.js': './dist/tritone.js',
        './package.json': './package.json',
      },
    },
    null,
    2,
  )}\n`,
)

const files = [...new Bun.Glob('**/*').scanSync(OUT)]
const bytes = files.reduce((sum, file) => sum + Bun.file(join(OUT, file)).size, 0)
console.log(`npm: ${name}@${version} in dist/npm, ${files.length} files, ${(bytes / 1000).toFixed(0)} kB as they are`)

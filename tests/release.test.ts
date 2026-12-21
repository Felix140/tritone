/**
 * The release, rehearsed. It runs for real only when `main` moves, so a tool that no longer fits the others, a rule
 * that gives another version than the one meant, or a workflow that lets the wrong job publish is found out there,
 * after the merge. Here the notes of a made-up release are written with the very tools and options; a release is
 * worked out by semantic-release itself, in a repository made for it in the folder of temporary files, from the tag
 * a history of Tritone starts with; and the workflow is read for who may publish, and what.
 *
 * The second part needs `git` and `node`, which semantic-release runs on: with neither it is skipped, and the checks
 * of a pull request, which have them, fail without. Nothing here asks npm or GitHub anything.
 */
import { expect, test } from 'bun:test'
import { readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { mkdtemp, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = join(import.meta.dir, '..')
// the rules of a release are JavaScript, for a RegExp they hold: read by their path, and given their type here
type Plugin = string | [name: string, options: object]
const config: { plugins: Plugin[]; [option: string]: unknown } = (await import(join(ROOT, '.releaserc.js'))).default
// the two plugins that publish, each asking its service who is there before anything else: the rest only reads commits
const PUBLISH = ['@semantic-release/npm', '@semantic-release/github']
const [git, node] = ['git', 'node'].map((name) => Bun.which(name))
if (process.env.CI && !(git && node)) throw new Error('release.test.ts needs git and node')

async function notesOf(commits: [hash: string, message: string][]): Promise<string> {
  // the generator is semantic-release's own, so it is the one a release runs
  const from = createRequire(createRequire(import.meta.url).resolve('semantic-release'))
  const { generateNotes } = await import(from.resolve('@semantic-release/release-notes-generator'))
  // semantic-release hands a plugin the options of the release, then its own: a plugin is a name, or a name and options
  const { plugins, ...release } = config
  const [, own] = plugins
    .map((plugin) => [plugin].flat())
    .find(([name]) => name === '@semantic-release/release-notes-generator')!
  return generateNotes(
    { ...release, ...(own as object) },
    {
      cwd: ROOT,
      commits: commits.map(([hash, message]) => ({ hash, message, committerDate: '2026-01-01' })),
      lastRelease: { gitTag: 'v0.1.0' },
      nextRelease: { gitTag: 'v0.2.0', version: '0.2.0' },
      options: { repositoryUrl: 'https://github.com/example/tritone.git' },
    },
  )
}

/**
 * What semantic-release says of a history: one commit tagged `v0.0.1`, as the first commit of the repository is, then
 * a commit for each title, on `main`. It runs as the release job runs it, with the rules of `.releaserc.js`, but dry,
 * and without the two plugins that publish.
 */
async function rehearse(titles: string[]): Promise<string> {
  const home = await mkdtemp(join(tmpdir(), 'tritone-release-'))
  const [repo, remote] = [join(home, 'repo'), join(home, 'remote.git')]
  // none of the variables of a pull request's checks, which would tell semantic-release it runs for one and stop it
  const env = {
    PATH: process.env.PATH ?? '',
    HOME: home,
    GIT_CONFIG_NOSYSTEM: '1',
    ...Object.fromEntries(
      ['AUTHOR', 'COMMITTER'].flatMap((who) => [
        [`GIT_${who}_NAME`, 'Tritone'],
        [`GIT_${who}_EMAIL`, 'tritone@example.org'],
      ]),
    ),
  }
  const run = (command: string[], cwd = repo) => {
    const done = Bun.spawnSync(command, { cwd, env })
    if (!done.success) throw new Error(`release.test.ts: ${command.join(' ')}\n${done.stdout}${done.stderr}`)
    return done.stdout.toString()
  }
  try {
    run([git!, 'init', '-q', '--bare', '-b', 'main', remote], home)
    run([git!, 'init', '-q', '-b', 'main', repo], home)
    // the tools where a release finds them, beside its rules, which are the ones of this folder less the publishing
    symlinkSync(join(ROOT, 'node_modules'), join(repo, 'node_modules'))
    writeFileSync(join(repo, 'package.json'), '{ "private": true, "type": "module" }\n')
    writeFileSync(
      join(repo, '.releaserc.js'),
      `import config from ${JSON.stringify(join(ROOT, '.releaserc.js'))}
const publish = ${JSON.stringify(PUBLISH)}
export default { ...config, plugins: config.plugins.filter((plugin) => !publish.includes([plugin].flat()[0])) }
`,
    )
    run([git!, 'commit', '-q', '--allow-empty', '-m', 'chore: import Tritone'])
    run([git!, 'tag', 'v0.0.1'])
    for (const title of titles) run([git!, 'commit', '-q', '--allow-empty', '-m', title])
    run([git!, 'remote', 'add', 'origin', remote])
    run([git!, 'push', '-q', 'origin', 'main', '--tags'])
    const tool = join(ROOT, 'node_modules/semantic-release/bin/semantic-release.js')
    const said = run([node!, tool, '--dry-run', '--no-ci', '--repository-url', `file://${remote}`])
    // dry: it says what it would publish, and the repository it would push to has the tag it had
    if (run([git!, 'tag'], remote).trim() !== 'v0.0.1') throw new Error('release.test.ts: the rehearsal made a tag')
    return said
  } finally {
    await rm(home, { recursive: true, force: true })
  }
}

test('the release tools write the notes of a release, from the titles of what was merged', async () => {
  const notes = await notesOf([
    ['a1b2c3d4', 'feat(story): add a zone statement (#42)'],
    ['e5f6a7b8', 'fix: keep focus after a rotation (#43)'],
    ['c9d0e1f2', 'docs: explain image embeds (#44)'],
    ['f3a4b5c6', 'chore: move a file (#45)'],
  ])
  expect(notes).toContain('0.2.0')
  expect(notes).toContain('### Features')
  expect(notes).toContain('**story:** add a zone statement')
  expect(notes).toContain('### Bug Fixes')
  expect(notes).toContain('keep focus after a rotation')
  // a page of the documentation is part of the package, and its readers are told of it
  expect(notes).toContain('### Documentation')
  expect(notes).toContain('explain image embeds')
  // what asks for no version is not in the notes of one
  expect(notes).not.toContain('move a file')
  // unless it breaks something: it asks for one then, and has the preset's title over it as the rest does
  const broken = await notesOf([['b5c6d7e8', 'refactor(api)!: drop a name (#46)']])
  expect(broken).toContain('### Code Refactoring')
  expect(broken).toContain('drop a name')
})

test('the notes link an issue from its number, and not from a colour or an id a commit names', async () => {
  const notes = await notesOf([
    [
      'a1b2c3d4',
      'feat(story): the accent is #ee1d52 on #view (#95)\n\n' +
        'The mark is #ee1d52, the greys end at #010101, and the player gives #view a class.\n\nCloses #70',
    ],
  ])
  // the title keeps its words, and the link to its pull request
  expect(notes).toContain('the accent is #ee1d52 on #view ([#95](https://github.com/example/tritone/issues/95))')
  expect(notes.match(/issues\/\w+/g)).toEqual(['issues/95', 'issues/70'])
})

const dry = test.skipIf(!(git && node))

dry(
  'from the tag the history starts with, the first feature is 0.1.0, with its notes',
  async () => {
    const said = await rehearse(['docs: explain image embeds', 'feat(story): add a zone statement', 'fix: keep focus'])
    expect(said).toContain('Found git tag v0.0.1 associated with version 0.0.1')
    expect(said).toContain('The next release version is 0.1.0')
    expect(said).toContain('**story:** add a zone statement')
    expect(said).toContain('keep focus')
    expect(said).toContain('explain image embeds')
  },
  60_000,
)

dry(
  'before 1.0 a change that breaks is a minor version, a fix or a page a patch, and upkeep no version at all',
  async () => {
    expect(await rehearse(['feat(story)!: rename area to zone'])).toContain('The next release version is 0.1.0')
    expect(await rehearse(['fix(graph)!: refuse a name'])).toContain('The next release version is 0.1.0')
    expect(await rehearse(['fix(graph): keep focus after a rotation'])).toContain('The next release version is 0.0.2')
    expect(await rehearse(['docs: explain image embeds'])).toContain('The next release version is 0.0.2')
    const none = await rehearse(['chore: move a file', 'test: hold a rule', 'ci: pin an action'])
    expect(none).toContain('There are no relevant changes, so no new version is released')
  },
  120_000,
)

test('what a release publishes is the folder `pnpm run build:npm` writes, and only the release job may publish', () => {
  const [, npm] = config.plugins.map((plugin) => [plugin].flat()).find(([name]) => name === '@semantic-release/npm')!
  expect(npm).toEqual({ pkgRoot: 'dist/npm' })
  expect(readFileSync(join(ROOT, 'npm.ts'), 'utf8')).toContain("join(ROOT, 'dist/npm')")
  // the manifest of the checkout is private: a publish run from the folder itself is refused by npm
  expect(JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')).private).toBe(true)
  expect(config.plugins.map((plugin) => [plugin].flat()[0]).slice(-2)).toEqual(PUBLISH)

  const text = readFileSync(join(ROOT, '.github/workflows/ci.yml'), 'utf8')
  const { permissions, jobs } = Bun.YAML.parse(text) as {
    permissions: Record<string, string>
    jobs: Record<
      string,
      { needs?: string; if?: string; permissions?: Record<string, string>; steps: { run?: string }[] }
    >
  }
  // a job starts with the right to read, and says what more it needs
  expect(permissions).toEqual({ contents: 'read' })
  const may = Object.entries(jobs).filter(([, job]) => job.permissions?.['id-token'] || job.permissions?.contents)
  expect(may.map(([name]) => name)).toEqual(['release'])
  expect(jobs.release.needs).toBe('check')
  // a push to main, and not the one that makes the branch: nothing is merged after the first tag yet, and npm
  // may not be set up
  expect(jobs.release.if).toBe(
    "github.event_name == 'push' && github.ref == 'refs/heads/main' && !github.event.created",
  )
  expect(jobs.release.permissions).toEqual({
    contents: 'write',
    issues: 'write',
    'pull-requests': 'write',
    'id-token': 'write',
  })
  // npm takes the word of the workflow in place of a token: none is named, here or in the checks
  expect(text).not.toMatch(/NPM_TOKEN|NODE_AUTH_TOKEN/)
  // the checks of a pull request hold no secret, so one from a fork runs them whole
  expect(JSON.stringify(jobs.check)).not.toContain('secrets.')
  // the release builds what it publishes, from the commit it checked out, before it publishes
  const runs = jobs.release.steps.flatMap((step) => step.run ?? [])
  expect(runs.slice(-2)).toEqual(['pnpm run build:npm', 'node_modules/.bin/semantic-release'])
})

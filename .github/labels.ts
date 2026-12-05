import { $ } from 'bun'
import labels from './labels.json'

// The labels of the repository, and the ones a pull request is given without anyone choosing them. `labels.json`
// is the whole list: `bun .github/labels.ts sync` writes it to GitHub, and `bun .github/labels.ts pull-request <n>`
// gives pull request n its labels. `.github/workflows/labels.yml` runs both, and CONTRIBUTING.md says what each
// label means to a person.

/** The label of each type a title may start with; any other type is upkeep. */
const TYPES: Record<string, string> = { feat: 'enhancement', fix: 'bug', docs: 'documentation', perf: 'performance' }
/** Where a file is, by the start of its path: the first that fits. A page of documentation is no area of its own. */
const AREAS: [start: RegExp, label: string | undefined][] = [
  [/^(docs\/|[^/]+\.md$)/, undefined],
  [/^src\/diagrams\/story\//, 'area: story'],
  [/^src\/diagrams\/graph\//, 'area: graph'],
  [/^(icons\/|src\/icons\/|src\/shared\/icons\.)/, 'area: icons'],
  [/^src\//, 'area: api'],
  [/^(playground|samples)\//, 'area: playground'],
  [/\.md$/, undefined],
  [/./, 'area: repository'],
]
/** The labels this file sets and takes away. Any other label on a pull request is a person's, and stays. */
export const MANAGED = ['upkeep', 'breaking', ...Object.values(TYPES), ...AREAS.flatMap(([, label]) => label ?? [])]

/**
 * The labels of a pull request: its type, from its title, which is a Conventional Commit; `breaking` when the title
 * says so; and its areas, from its files. An area is one that holds a tenth or more of the changed lines, so a
 * feature of the story language that also corrects a line of a model is a change to the stories.
 */
export function labelsFor(title: string, files: { filename: string; changes: number }[]): string[] {
  const [, type, breaking] = /^(\w+)(?:\([^)]*\))?(!)?:/.exec(title) ?? []
  const lines = new Map<string, number>()
  for (const { filename, changes } of files) {
    const area = AREAS.find(([start]) => start.test(filename))?.[1]
    // a file with no lines to count, a picture, still counts as one
    if (area) lines.set(area, (lines.get(area) ?? 0) + changes + 1)
  }
  const all = [...lines.values()].reduce((sum, count) => sum + count, 0)
  return [
    ...(type ? [TYPES[type] ?? 'upkeep'] : []),
    ...(breaking ? ['breaking'] : []),
    ...[...lines].filter(([, count]) => count * 10 >= all).map(([area]) => area),
  ]
}

if (import.meta.main) {
  const [command, number] = process.argv.slice(2)
  if (command === 'sync') {
    for (const { name, color, description } of labels) {
      await $`gh label create ${name} --color ${color} --description ${description} --force`
    }
  } else if (command === 'pull-request' && number) {
    const { title, labels: has }: { title: string; labels: { name: string }[] } =
      await $`gh pr view ${number} --json title,labels`.json()
    const files: { filename: string; changes: number }[] = (
      await $`gh api repos/{owner}/{repo}/pulls/${number}/files --paginate --slurp`.json()
    ).flat()
    const wanted = labelsFor(title, files)
    const stale = has.map(({ name }) => name).filter((name) => MANAGED.includes(name) && !wanted.includes(name))
    // a title that is no Conventional Commit gets no type: CI refuses it, and says why
    if (wanted.length) await $`gh pr edit ${number} --add-label ${wanted.join(',')}`
    if (stale.length) await $`gh pr edit ${number} --remove-label ${stale.join(',')}`
    console.log(`#${number}: ${wanted.join(', ') || 'no label'}`)
  } else {
    console.error('usage: bun .github/labels.ts sync | pull-request <number>')
    process.exit(1)
  }
}

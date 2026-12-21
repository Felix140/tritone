// An issue is a `#` and a number. A commit names colours and ids too, `#ee1d52`, `#010101` or `#view`, and the notes
// would link each to an issue of that name. The parser of a commit takes this as a RegExp, since it escapes a
// string, and the writer, which links the title, as a string: JSON has no RegExp, so this file is JavaScript.
const issue = /#(?=[1-9]\d*(?![\w-]))/
// The sections of the notes, the preset's own with the documentation shown: its pages are part of the package, and
// the site reads them from the version on npm, so a change to them is released as a patch, and said in its notes
const types = [
  { type: 'feat', section: 'Features' },
  { type: 'fix', section: 'Bug Fixes' },
  { type: 'perf', section: 'Performance Improvements' },
  { type: 'revert', section: 'Reverts' },
  { type: 'docs', section: 'Documentation' },
  { type: 'style', section: 'Styles', hidden: true },
  { type: 'chore', section: 'Miscellaneous Chores', hidden: true },
  { type: 'refactor', section: 'Code Refactoring', hidden: true },
  { type: 'test', section: 'Tests', hidden: true },
  { type: 'build', section: 'Build System', hidden: true },
  { type: 'ci', section: 'Continuous Integration', hidden: true },
]

export default {
  branches: ['main'],
  preset: 'conventionalcommits',
  plugins: [
    [
      '@semantic-release/commit-analyzer',
      {
        releaseRules: [
          // before 1.0 a change that breaks is a minor version: this rule goes when it is time for 1.0
          { breaking: true, release: 'minor' },
          { type: 'docs', release: 'patch' },
        ],
      },
    ],
    [
      '@semantic-release/release-notes-generator',
      { presetConfig: { issuePrefixes: [issue.source], types }, parserOpts: { issuePrefixes: [issue] } },
    ],
    // What goes to npm is the folder `pnpm run build:npm` wrote, and nothing else of the checkout: its manifest is
    // given the version, and the one at the root, which is private, stays as it is
    ['@semantic-release/npm', { pkgRoot: 'dist/npm' }],
    '@semantic-release/github',
  ],
}

// An issue is a `#` and a number. A commit names colours and ids too, `#ee1d52`, `#010101` or `#view`, and the notes
// would link each to an issue of that name. The parser of a commit takes this as a RegExp, since it escapes a
// string, and the writer, which links the title, as a string: JSON has no RegExp, so this file is JavaScript.
const issue = /#(?=[1-9]\d*(?![\w-]))/

export default {
  branches: ['main'],
  preset: 'conventionalcommits',
  plugins: [
    // before 1.0 a change that breaks is a minor version: this line goes when it is time for 1.0
    ['@semantic-release/commit-analyzer', { releaseRules: [{ breaking: true, release: 'minor' }] }],
    [
      '@semantic-release/release-notes-generator',
      { presetConfig: { issuePrefixes: [issue.source] }, parserOpts: { issuePrefixes: [issue] } },
    ],
    // What goes to npm is the folder `pnpm run build:npm` wrote, and nothing else of the checkout: its manifest is
    // given the version, and the one at the root, which is private, stays as it is
    ['@semantic-release/npm', { pkgRoot: 'dist/npm' }],
    '@semantic-release/github',
  ],
}

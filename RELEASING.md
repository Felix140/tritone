# Releasing

For the maintainers of Tritone: how a version is made and reaches npm, what is read by hand before one, what the
repository and the npm account need for it, and how the first one was published. A contributor needs none of this:
[CONTRIBUTING.md](CONTRIBUTING.md#versions-and-releases) says how the title of a pull request becomes a version.

## What a release is

A release is a pull request from `dev` to `main`, titled `chore: release` and merged with a **merge commit**, not a
squash: `main` has to receive every commit of `dev` under its own title. When `main` moves, the job `release` of
[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs after the checks have passed on that commit:

1. It builds what npm gets from the commit it checked out: `pnpm run build:npm` writes `dist/npm`.
2. `semantic-release` reads the titles merged since the last tag and works out the version. When none of them asks
   for one, it stops there: no tag, no package, no notes.
3. It asks npm and GitHub whether it may publish, before it changes anything. Then it writes the version into the
   manifest of `dist/npm`, tags the commit `v<version>`, publishes that folder to npm, and writes the notes on the
   Releases page, one line for each pull request that changes something for a user, with a comment on every pull
   request of the version and on the issues they closed.

Nothing is published from a laptop, and nothing from the folder of the package itself: its `package.json` is
`private`, and exports the source. The version in it is not the one of a release, which is the tag's.

The rules are in [`.releaserc.js`](.releaserc.js). The first rule of `releaseRules` there keeps a change that
breaks at a minor version: it goes when it is time for 1.0. The second makes a change to the documentation a patch:
its pages are part of the package, and the site reads them from the version on npm.

An urgent fix is a pull request to `main` from a branch that starts there, squashed. It is released at once, then
comes back with a pull request from `main` to `dev`, merged with a merge commit as well: the same commit, not a copy
of it.

## Before a release

A video of a diagram is drawn in the browser of whoever makes it, from the pictures `film` gives, and a browser reads
the rules of a picture its own way: 0.11.0 went out with a film that Firefox lit wrong, and every check passed. So
[`film.test.ts`](src/diagrams/story/film.test.ts) writes a page that reads its own pictures and says its verdict in
words, at its top, in whichever browser opens it. The checks of a pull request have a headless Chrome and a headless
Firefox read it. They have no WebKit, so before the pull request of a release is merged, write the page in a checkout
of the commit it releases, the head of `dev`, and open it in Safari:

```bash
pnpm test film
```

```bash
open -a Safari node_modules/.cache/tritone/film.html
```

Its first line says **Passed**, or **Failed** with the pictures that are not their drawing and the light that was
read. A release waits for it to pass.

## Where the count starts

`semantic-release` counts from the last tag of the form `v<version>` that `main` holds, and with no tag at all its
first version would be 1.0.0. So the first commit of the repository carries the tag `v0.0.1`, the version npm
already has under the name `tritone`: a page that holds the name, with no code. From there the first `feat` merged
makes 0.1.0, the first real version, and a `fix` alone would make 0.0.2.

```bash
git tag v0.0.1 "$(git rev-list --max-parents=0 HEAD)"
```

```bash
git push origin v0.0.1
```

Tags are the release's own. Do not make one by hand after that first one, and do not delete the tag of a version
npm has: the next release would count again from the one before it, and publish a version npm refuses.

The push that makes `main` releases nothing: the job `release` does not run when the branch is created, since
nothing is merged after that first tag yet. So the repository can be made, and its checks seen to pass, before
npm is set up.

## The repository, once

- **Branches.** `dev` is the default branch. A ruleset holds `main` and `dev`: changes through pull requests only,
  with no approval asked for, since GitHub lets nobody approve a pull request of their own; the checks `title` and
  `check` before a merge, with no need for the branch to be up to date, since `dev` never gets the merge commits of
  `main`; no force push, and no deletion. An administrator passes the rules inside a pull request only, never with a
  push. `main` is not asked for a linear history: a release reaches it as a merge commit.
- **Merging.** Squash merging and merge commits are allowed, the first for a pull request to `dev`, the second for
  a release. Rebase merging is turned off: it would bring commits under titles of their own to `dev`, and the
  release reads every title.
- **Tags.** A ruleset holds the tags `v*`: none is deleted or moved, but by an administrator, for the one case of
  [a release that stops half-way](#when-a-release-stops-half-way).
- **Actions.** The default permission of the token of a workflow is read: each job of the workflows says what more
  it needs. The job `release` is the only one that may write to the repository and the only one that asks for
  `id-token`, the proof npm takes in place of a token; a pull request from a fork runs `title` and `check`, which
  hold no secret, and waits for a maintainer to approve the run when it comes from outside. Every Action is pinned
  to a commit, with its version in a comment beside it, since its author can move a tag: the repository refuses an
  Action that is not, allows the Actions of GitHub and the three others the workflows name, and no other, and
  [`.github/dependabot.yml`](.github/dependabot.yml) opens a pull request when one has a new release. It moves
  nothing else: Mermaid and the pair of the release are held to tests and pages, and a person moves them.
- **Labels.** Run the workflow **Labels** once by hand (**Actions**, **Labels**, **Run workflow**): it writes the list
  of [`.github/labels.json`](.github/labels.json) to the repository. After that a change to the list reaches the
  repository when it is merged, and a pull request is given its labels by itself. It is given them on
  `pull_request_target`, which writes to a pull request from a fork too, and which GitHub blocks in a public
  repository unless a policy allows it: **Settings**, **Actions**, **Policies** has one that targets
  `.github/workflows/labels.yml` alone and allows its three events, `pull_request_target`, `push` and
  `workflow_dispatch`.
- **Security.** Private vulnerability reporting is turned on in the settings of the repository:
  [SECURITY.md](SECURITY.md) sends reports there, and so does the [Code of Conduct](CODE_OF_CONDUCT.md). With it,
  secret scanning with push protection, and CodeQL in its default setup, which reads the TypeScript and the
  workflows. A free private repository is refused these three and the rulesets: they were set the day this one
  opened, 8 December 2026. The dependency graph, and the alerts and the security updates of Dependabot it feeds, are
  free for a private repository too, and were turned on before.
- **The manifest.** `repository` and `bugs` in `package.json` name this repository, to the letter and the case: npm
  holds a package a workflow publishes to the repository its manifest names, and `pnpm run build:npm` carries both
  fields into what is published.

## npm, once

The package `tritone` exists on npm, owned by the account that holds the name. Publishing uses npm's
[trusted publishing](https://docs.npmjs.com/trusted-publishers): the registry takes the word of GitHub that a run of
this repository's workflow is asking, so there is no token to make, to store or to rotate. The steps below were read
on that page in December 2026; read it again before you follow them, since the form has changed more than once.

1. On npmjs.com, signed in as an owner of the package with two-factor authentication on, open the package, then
   **Settings**, and find **Trusted Publisher**. Choose **GitHub Actions**.
2. Fill in **Organization or user** and **Repository** with the owner and the name of this repository, and
   **Workflow filename** with `ci.yml`: the name of the file alone, with its extension, and no path. Leave
   **Environment name** empty. Every field is read to the letter and the case, and npm does not check them when the
   form is saved: a mistake shows at the first publish.
3. Under **Allowed actions**, allow `npm publish`. A publisher made today allows `npm stage publish` only unless
   this is chosen, and the release publishes with `npm publish`.
4. Publish within two days: a publisher that has not published by then expires, and has to be deleted and made
   again. So do this when the first release is ready to merge, not before.
5. After the first version has gone out this way, in **Settings**, **Publishing access**, choose **Require
   two-factor authentication and disallow tokens**, and revoke any token made for the package before.

It needs a runner hosted by GitHub, npm 11.5.1 or later and Node 22.14 or later: the workflow runs on
`ubuntu-latest` with Node 24, and the release tool carries its own npm, 11.21. When the repository and the package
are both public, npm also records where each version was built, its provenance, with nothing to ask for. A version
published while the repository is private gets none, and is given none later; until the repository is public, the
links of its page on npm lead to a repository a visitor cannot open.

## The first release

It is out: v0.1.0, on 5 December 2026. The repository was still private then, so neither it nor v0.1.1 has a
provenance, and v0.2.0, on 8 December, is the first that has one. These are the steps it took, for a repository that
starts its count again:

1. The repository and npm are set up as above, and the first commit carries `v0.0.1`. The repository may still be
   private: that version then has no provenance, and the rules of the branches and vulnerability reporting, which
   wait for a public repository, are set the day it opens.
2. `dev` holds at least one change whose title starts with `feat`, since the last tag. The one that set
   `repository` and `bugs` in `package.json` is the first, titled for what it gives a user:
   `feat: publish Tritone on npm`.
3. Open the pull request from `dev` to `main`, `chore: release`, and merge it with a merge commit.
4. Watch the job `release`. When it is done: the Releases page has v0.1.0 with its notes, and `npm view tritone`
   says 0.1.0. Published from a public repository, it has a provenance that names this repository and the commit.
5. Install it somewhere empty, `npm install tritone`, and draw a story, as the README shows.

## When a release stops half-way

The job tags the commit, then publishes to npm, then writes the notes. Look at what it left, in that order:

- **No tag.** It stopped before it changed anything, most often because npm or GitHub refused it: read the log,
  put the cause right, and run the job again.
- **A tag, and no version on npm** (`npm view tritone versions` does not list it). A second run would find the
  tag and release nothing, so take away the tag npm never got, put the cause right, and run the job again:

  ```bash
  git push origin --delete v0.1.0
  ```

- **A tag and a version on npm, and no notes.** The version is out. Write its release by hand, from the tag, on
  the Releases page, with **Generate release notes**; do not run the job again.

A version on npm is never taken back and never written again: a mistake in one is fixed by the next.

## Rehearsing

Every pull request rehearses the release, with no credential. `release.test.ts` writes the notes of a made-up
release with the same tools, has `semantic-release` work out a version in a repository made for it, from a first
commit tagged `v0.0.1`, and reads the workflow for which job may publish. `npm.test.ts` packs `dist/npm` as
`npm publish` would, installs the archive in an empty project and uses it. To see what a version would hold:

```bash
pnpm run build:npm
```

```bash
npm pack --dry-run ./dist/npm
```

The two tools that write the notes are a pair: `semantic-release` brings the writer, and
`conventional-changelog-conventionalcommits` is the preset it reads. A preset newer than the writer stops the
release after the merge: move them together, and `release.test.ts` says whether they still fit.

---
name: solve-issue
description: >
  Take an issue that is already filed in the repository of Tritone and start the work on it:
  read the issue, bring `dev` up to date, make a branch named after the change as
  `CONTRIBUTING.md` asks, and say what the issue claims before changing anything. Use when the
  user says to work on, solve, fix or pick up an issue by its number. The work itself follows
  `AGENTS.md`: its rules, a test next to the code, the documents of its table, the definition of
  done. It never commits, pushes or opens a pull request by itself: it hands back the title and
  the body of the pull request, and leaves those steps to the user unless they ask for them.
---

# Solving a filed issue

The second half of the way of this repository: the issue exists (`investigate-issue` is the
first half), and this starts the work on it.

It takes the number of an issue (`/solve-issue 42`). With none, ask for it.

## 1. Read the issue

```bash
gh issue view <n> --json number,title,body,labels,url
```

Read all of it: the smallest text that shows the problem, the lines it links, and often a fix
already proposed. A change to the story language is agreed in the issue before it is built: when
the issue proposes one and nobody has agreed, stop and say so.

## 2. Bring dev up to date, and branch

- `git status`: with changes that are not committed, stop and ask. Nothing here may throw work
  away.
- `git switch dev && git pull`
- Name the branch after the change, not after the number: `fix/focus-after-rotation`,
  `feat/zone-statement`, `docs/image-embeds`. The word before the slash is the type the title of
  the pull request will have, from the label of the issue: `bug` is `fix`, `enhancement` is
  `feat`, `documentation` is `docs`, `performance` is `perf`, and anything a user does not see is
  `chore`.
- `git switch -c <type>/<what-changes>`

## 3. Say what is to be done, then do it

Say the claim of the issue, the files and the lines it points at, and the fix it proposes. Then
work as `AGENTS.md` asks:

- **Show the problem first.** Draw the text of the issue, or write the test that fails, in the
  test of the file it is about, `<name>.test.ts` beside it ("A file and its test" in `CONTRIBUTING.md`). For anything a reader sees, the playground: `pnpm run playground`.
- **Fix the cause, where it is decided.** The table "Documentation update guide" in `AGENTS.md`
  names the function and the test for each behaviour. Its rules hold: pure until the page, every
  text of a diagram through `esc`, no runtime dependency, no wrapper of a line or two.
- **Update the documents of that row** in the same change. A change without them is not done.
- **The definition of done**: `pnpm run lint`, `pnpm run typecheck`, `pnpm run test` and
  `pnpm run build` pass. Say so when the tests that need Chrome were skipped, and the one that
  reads a film in Firefox. Look at what is visible in the playground, in the light and the dark
  theme, wide and narrow.

## 4. When it is ready

Do not run `git commit`, `git push` or `gh pr create` unless the user asks. Hand back:

- **The title of the pull request**, a Conventional Commit in English that says what changes for
  a user, not what was done to the code: `fix(story): keep the title of a zone clear of a note`.
  It becomes the one commit on `dev` and the line in the release notes, and decides the version:
  `fix`, `perf` and `docs` a patch, `feat` a minor version, a `!` before the colon a change that
  breaks, `chore`, `refactor`, `test`, `ci`, `build` and `style` none.
- **Its body**, as `.github/PULL_REQUEST_TEMPLATE.md` lays it out, with `Closes #<n>` under
  "What changes". A colour in digits alone, as `#333333`, reads as an issue there: write it in
  backticks.
- **Where it goes**: a pull request to `dev`, squashed.

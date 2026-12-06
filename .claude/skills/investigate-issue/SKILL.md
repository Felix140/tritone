---
name: investigate-issue
description: >
  Investigate a suspected bug or gap in Tritone, the library of this repository, and file a
  GitHub issue for it in the form its templates ask for: the smallest diagram text that shows
  it, what was expected and what happened, where, then the cause with links to the lines, and
  labels from `.github/labels.json`. Use when the user reports a diagram drawn wrong, an error
  that should not happen or a page of the documentation that says it wrong, asks to "look into"
  or "investigate" something, or wants a finding turned into a tracked issue. Investigation and
  filing only: it changes no code. Use solve-issue to work on an issue that is already filed.
---

# Investigating and filing an issue

The way of this repository is: investigate, file an issue, then a separate pass (`solve-issue`)
takes a branch and fixes it. Stay in the first half here: no edit, no branch, no pull request.

## 1. Is it an issue, and is it this repository's?

- **A security problem is never a public issue.** If text of a diagram reaches markup past `esc`,
  or anything else `SECURITY.md` names as in scope, stop: tell the user, and point them to the
  private form (the **Security** tab, **Report a vulnerability**). File nothing.
- **A known limit is not a bug.** Read "Known limits" in `ARCHITECTURE.md` and "Limits" in
  `docs/language.md` first. What is written there is filed as an `enhancement` that names the
  limit, and only if the user wants it lifted.
- **The live editor, the site and the MCP server are not here.** A problem in one of them, and
  not in what the library draws, is still filed here, and says so: a maintainer takes it where
  it belongs.
- **Look for the same issue**: `gh issue list --state all --search "<words>"`.

## 2. Reproduce it with the smallest text

Cut the diagram down to the fewest lines that still show the problem: that text is the heart of
the issue.

- A story is drawn anywhere:
  `pnpm exec bun -e "import {render} from './src/index.ts'; console.log((await render(await Bun.file('case.tritone').text(), {step: 0})).svg)"`.
  A mistake of the text is thrown as a sentence for its writer, with its line.
- Mermaid text, the player and the canvas need a browser: `pnpm run playground`, and the address
  of the page is the case, to the model, the view, the step and the text
  (`http://localhost:3370/?sample=nested&model=ring`). "The playground" in `CONTRIBUTING.md` has
  every part of that address. Write the address in the issue.

## 3. Find the cause

- Follow the text through its stages, `detect`, parse, lay out, draw, player: `ARCHITECTURE.md`
  has the file of each, for a story and for a graph.
- The table "Documentation update guide" in `AGENTS.md` names, for each behaviour, the function
  that decides it and the test that holds it. Start there before searching.
- Note the files and the lines as you go, and which test should have caught it.
- When you are not sure the cause is the real one, say so in the issue. A guess is written as a
  guess.

## 4. Draft it

In English, with Tritone written with its capital, as everything in this repository is.

**Title**: a plain sentence that says what is wrong for who writes or reads a diagram:
`A note over an actor at the edge of a plate hides the title of the zone`. It is not the title
of a pull request, and needs no `fix:` before it.

**Body**: the headings of the template of its kind, so that issues read alike, then what the
investigation found.

| Kind | Headings of the template | Labels |
| --- | --- | --- |
| A bug | `### Diagram source` (a block of `text`), `### What you expected, and what happened instead`, `### Where` (the browser, how the diagram is embedded, the version of `tritone` or the commit) | `bug` |
| A feature | `### What are you trying to show or do?`, `### What you have in mind`, and whether it could be a plugin (`registerKind`, `registerIcons`, `registerModel`, `registerDiagram`) | `enhancement` |
| Documentation | `### Which page`, `### What is wrong, missing or unclear` | `documentation` |

After them, only the sections that apply:

- `## Cause`: what is wrong and why, with a link to the exact lines at the commit you read, so
  the link still shows them after `dev` moves:
  `https://github.com/<owner>/<repo>/blob/<sha>/<path>#L<start>-L<end>`. Take `<owner>/<repo>`
  from `gh repo view --json nameWithOwner` and `<sha>` from `git rev-parse origin/dev`. Quote
  the few lines that matter in a fenced block.
- `## Suggested fix`: a direction, the test that would hold it, and the pages its row of the
  table in `AGENTS.md` says to update. Leave the section out when you have none worth proposing.
- `## Notes`: related issues, or how it was found.

**Labels**, from `.github/labels.json` only (`gh label list`), never a new one: the kind above,
`performance` or `accessibility` when that is what it is, and the area the cause is in, by its
folder: `area: story`, `area: graph`, `area: icons`, `area: api`, `area: playground` or
`area: repository`. `triage` means nobody has looked yet: leave it out when the cause is found,
and keep it when it is not.

## 5. Confirm, then file

Show the user the title, the body and the labels before anything is sent: an issue is public
and shared, so it waits for a clear yes.

```bash
gh issue create --title "..." --label "bug,area: story" --body "$(cat <<'EOF'
...
EOF
)"
```

Say the number and the address `gh issue create` gives back.

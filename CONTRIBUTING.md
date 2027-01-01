# Contributing to Tritone

Thank you for wanting to help. This page is everything you need for a first contribution to the library.

## The short version

```bash
pnpm install
pnpm run playground   # try the change in a real canvas, at http://localhost:3370
pnpm run check && pnpm run typecheck && pnpm test && pnpm run build
```

1. Branch from `dev`, and name the branch after the change: `fix/focus-after-rotation`.
2. Put a test next to the code, and say the same thing in the page that describes it: `AGENTS.md` has the table of
   which change touches which document.
3. Open a pull request to `dev`. Its title is a Conventional Commit that says what changes for a user:
   `fix(graph): keep focus after a rotation`. It becomes the line in the release notes, and decides the version.

The rest of this page is the detail of each step, to look up when you reach it.
[ARCHITECTURE.md](ARCHITECTURE.md) says how the library is built, in diagrams first.

## Ways to help

- **Report a bug.** The most useful report is the smallest diagram text that shows the problem.
- **Add a model.** A model places the nodes of a Mermaid graph in space, and is one pure function:
  [a first model](#a-first-model) below takes one from an idea to a pull request.
- **Add an actor kind.** A new shape is a few lines: see [docs/plugins.md](docs/plugins.md#actor-kinds). One that
  comes with Tritone goes in the file of its family, in `src/diagrams/story/kinds/`.
- **Add an icon to the kit.** A line in the list of its pack, in `icons/`, then `pnpm run icons`: see
  [adding an icon](docs/icons.md#adding-an-icon).
- **Improve the docs.** If something was unclear to you, it is unclear.
- **Propose a change to the language.** Open an issue first, with the text you would like to be able to write.
  The language is the part that is hardest to change later, so it gets discussed before it gets built.

## Setup

You need [Node.js](https://nodejs.org) 24, from 24.10, or 22, from 22.14, and
[pnpm](https://pnpm.io/installation) 12. Nothing else: the library has no dependency, and pnpm installs its
development tools. [Bun](https://bun.sh) is one of them: it runs the tests, bundles the library and serves the
playground, and pnpm brings the version `package.json` names, 1.3.9, to every script. A Bun of your own is not
needed, and no script runs it. `package.json` names the pnpm too, to the version: a pnpm 12 that is another
fetches that one by itself.

```bash
pnpm install
```

```bash
pnpm test
```

`pnpm test src/advise.test.ts` runs one file of them, and `pnpm exec bun` is that Bun for a command no script
names.

The tests need no server and no account, and read nothing outside this folder. Those of the story player and of
the canvas measure a page in a headless Chrome: they find Google Chrome or Chromium where it is usually installed,
or where `CHROME_PATH` says, and on a machine with neither they are skipped. The pictures of a film are read in a
headless Firefox too, since a browser reads the rules of a picture its own way: it is found where it is usually
installed, or where `FIREFOX_PATH` says, and that test is skipped with none. The pages they open are written to
`node_modules/.cache/tritone/`: after a change to the player, open `player.html` there and look at every case.

## The playground

```bash
pnpm run playground
```

This serves a page at <http://localhost:3370> (`PORT` names another port) that draws a text with the code of your
checkout: the text to edit, the samples of `samples/` to start from, and the diagram as a canvas, which you turn,
zoom and select the nodes of as a reader would. A Mermaid text has a **Model** to be drawn in, and a story or a trail a
**View**, its floor or the flat map. The two buttons beside **Sample** and beside **Model** go to the one before
and to the one after, around the ends of the menu: every sample, or every model, is a press each. The kit of
icons is registered, each pack fetched the first time a text names one of its icons. Save a file of `src/` and
the page loads again on the same case, drawn by the new code.

The text is painted under what you type by the highlighter, `src/highlight.ts`, with the number of each line. A
mistake of a story is said under the text and marked on its line. What Mermaid or a model says names no line of
the text as it is written, and is said over the scene it left. Either way the last diagram that worked stays in
sight, and a story stays on the step it was on. It is the drawing of what came before the mistake: you turn it, zoom
it and step through it, but a node or an actor you move in it, with the pointer or with **Put the actors back**, is
not written into the text, and is where the text puts it once the text is drawn again.

**Two scenes** opens a second scene beside the first, with a model and a view of its own and the same text: a
model you are changing next to one you are not, a story on its floor next to its flat map. In a story, trail or
Mermaid sequence, a step taken in either scene, with a button of the player or of the page, a key or a command, is
shown in both and kept in the address; a zoom stays in its scene. **Dark theme** draws the page and its diagrams
dark. The page opens light, whatever the system says.

**Page controls** draws controls of the page under each scene, in place of the player's own: **Back**, **Next**,
**Replay**, **Play**, **Pause**, **Stop**, **Zoom out**, **Zoom in**, **Fit** and **Put the actors back**, and the
step on screen. It is how a page with controls of its own is tried: the player is mounted with `controls: false`,
and keeps its keys, and each button is a command of the handle `mount` gave, drawn where that handle has it and
`aria-disabled` while it has nothing to do: for a reader who asked for less motion, **Replay**, **Play** and
**Pause** too. Untick it for the player's own controls again.

What you set is in the address of the page, and nowhere else, each part only when it is not what the page opens
with:

| In the address | It is | Left out for |
| --- | --- | --- |
| `sample` | The sample the text started as | `cycle` |
| `model`, `model2` | The model of a Mermaid text, in the first scene and in the second | The model a text with none is drawn in, and `row` |
| `view`, `view2` | The view of a story, `floor` or `flat`, in the first scene and in the second | `floor`, and `flat` |
| `scenes=2` | The second scene | One scene |
| `step` | The step of a story, trail or Mermaid sequence, counted from 0 | A graph without steps and the first step of a story or Mermaid sequence. A trail records even `0` |
| `controls=page` | The controls of the page under each scene, in place of the player's own | The player's own |
| `theme=dark` | The dark theme | The light one |
| What follows the `#` | The text, as `pack` writes it. An empty text is the `#` alone | A text that is still the sample's, and the `#` with it |

A trail opens at the milestone marked `now`, or at the start if none is marked. This holds for a sample,
a link without `step` and a trail pasted over a story or Mermaid text. A trail link with `step=0` opens at
the start even when a milestone is marked. Editing the same story, trail or sequence keeps your step,
up to the last step of the new text.

So `http://localhost:3370/?sample=release&view=flat&step=2` is a case: it opens again as it was, and it is what
to write in an issue or a pull request for whoever looks at the same thing in their own checkout.

The page is a user of the library like any other. It imports the entry points, `src/index.ts`, `src/highlight.ts`
and the packs of icons, hands the library the Mermaid the package installs as a development tool, the version
[graph views](docs/graph.md) names, and registers one model of its own: `playground/row.ts`, the `row` of the
[plugin guide](docs/plugins.md#models). It knows what a scene shows from the handle `mount` gave, through `hasSteps`,
`hasCanvas` and `hasPositions`, its snapshot and `subscribe`, and from no press or key it guesses at. None of it is
part of what the package ships.

### Driving it from a script

The page is made to be used by a test as by a person. Nothing in it has to be waited for by the clock:

| What | How a script reaches it |
| --- | --- |
| A control | Its role and its accessible name, each in the page once. `combobox`: **Sample**, **Model**, **View**, **Second model**, **Second view**. `button`: **Previous sample**, **Next sample**, **Previous model**, **Next model**, **Previous second model**, **Next second model**. `checkbox`: **Dark theme**, **Two scenes**, **Page controls**. `textbox`: **Diagram text**. `region`: **Source**, **Scene**, **Second scene**. A menu that does not apply, **Model** for a story and **View** for a Mermaid text, is hidden, and no role finds it. With **Page controls**, a `group` under each scene, **Controls of the scene** and **Controls of the second scene**, holds the `button`s **Back**, **Next**, **Replay**, **Play**, **Pause**, **Stop**, **Zoom out**, **Zoom in**, **Fit** and **Put the actors back**, each where the handle of its scene has it, and `aria-disabled="true"` while it has nothing to do; those of the second scene end in `, second scene`, as **Back, second scene** |
| A scene | `data-testid="scene"` and `data-testid="second-scene"`. Inside it are the marks the library writes: `data-id` on a node, `data-actor` on an actor |
| What a scene shows | Its region has `data-type` (`story` for stories and trails, `graph` for Mermaid text) and `data-model` (the model, or `floor` or `flat` for a story). A player of steps, a story, a trail or a Mermaid sequence, has `data-step` on the region, which the step of its row marked `aria-current="step"` says too while the player draws its own controls. A graph, in space or flat, has `data-selected` on the region while a node or a bar is selected: the id of the node, or the place of the bar, as the snapshot of its handle says it |
| The end of a drawing | `aria-busy` of `main`: `true` from a change until the drawing that answers it is done, with the address written first |
| A mistake of a story | `aria-invalid="true"` on the text, what is said in the element its `aria-errormessage` names, and the class `bad` on the line of `data-testid="paint"`, which has an element for each line |
| A mistake Mermaid or a model says | The `alert` in the region of the scene |
| How long a drawing took | `data-testid="took"` and `data-testid="second-took"`: for a person to read, and nothing a test should hold |

A test uses that page so, in a headless Chrome, with the real Mermaid. It starts the server and finds each control
in the accessibility tree of the browser, by its role and its name: a control that is not there once fails it. It
drags a node of the last diagram that worked, under a mistake, which writes nothing into the text, and one of the
text put right, which writes its place; it presses `Esc` on a link of its panel and on its buttons, and gives the
map saved cells that clash, which keeps the last map live until the text is put right. It takes a story through its
icons, its two views, a step, a mistake and its correction, two scenes, the dark theme and its address opened again;
it pastes a trail over a Mermaid text and over a story, where it opens on its `now`, steps a sequence diagram in two
scenes, ticks **Page controls** with the keyboard and takes both scenes to a step with a button of the page, a key
and **Stop**, plays and pauses, zooms one scene alone, edits the text, loads the page again and unticks it, tries
the controls of the page on a sequence diagram, a graph, the window of a phone and less motion, and opens the
address of a text emptied; then it draws every model on the five Mermaid samples, the sequence
diagram among them, which every model plays as a story, and takes one diagram through a change of model, a node
typed into the text, a mistake and its correction, a press on a node, a drag, the arrow keys and a zoom, opens the
second scene, and measures the page in a wide window and in the window of a phone. A model you add is in it with no
line to write, since it reads the menu of the page.

```bash
pnpm test playground
```

It finds Chrome as the other browser tests do, and is skipped with none. With `CI=true` it fails instead, and
starts Chrome with no sandbox, as a container needs: that is how the checks of a pull request run it, and how you
run it the same way on a fork or in a container of your own.

```bash
CI=true CHROME_PATH=/usr/bin/chromium pnpm test playground
```

To follow a failure by hand, do what the test does in the page `pnpm run playground` serves: for a model,
<http://localhost:3370/?sample=nested&model=ring> with the model the failure names, then the same edits and
presses.

## A first model

A model is a function from a `Graph` to a `Scene`: where every node, group and link of a Mermaid text goes.
[Writing a model](docs/graph.md#writing-a-model) is the contract, and `src/diagrams/graph/types.ts` its source of
truth. This is the way of one called `row`, from a first try to a model that comes with Tritone.

1. **Try it as a plugin.** A model needs no place in the library to be drawn: `registerModel` takes the function,
   as [plugins](docs/plugins.md#models) shows with this very `row`. [The playground](#the-playground) has it as
   `playground/row.ts`, registered in `playground/playground.ts`: write yours there first, or in a file beside it
   registered the same way, and compare it with a built-in model on the same text until the picture is the one
   you want. `row.ts` itself is the example of that guide to the letter, and a test says so: a change to it is
   for trying, and is put back before a pull request. A model that serves one project stays a plugin, and is no
   less a model.
2. **Give it a file.** `src/diagrams/graph/models/row.ts` exports the function, typed as `Model`. It is pure: no
   page, no clock, no chance, so the same text is the same picture in a browser and on a server. What two models
   need is in `models/shared/`; read `tree.ts` and `ring.ts` first, two of the shortest.
3. **Name it.** One line in `models`, in `src/diagrams/graph/index.ts`, with an `import()` and never an import with
   a statement: a page fetches a model the first time a text is drawn in it, and pays for no other. Its name is
   one a registered model could have, letters from `a` to `z` and `A` to `Z`, digits, `_` and `-`, with dots
   between them ([plugins](docs/plugins.md#models)): the line of a node moved in it ends with that name, and
   `src/api.test.ts` holds every name to it.
4. **Test it.** `src/diagrams/graph/models/models.test.ts` has the model in `all`, where every model is held to
   what any scene must do (each node once, a link for every edge between two nodes, the same text the same
   picture, nothing over anything, an empty graph), and a test of its own for what only it does.
5. **Weigh it.** Its line in `tests/size.test.ts`, in bytes, compressed: the test says the number when the line is
   missing or too small. A model is around 1 kB. The same test reads the lightest and the heaviest model back from
   `ARCHITECTURE.md` and `docs/api.md`.
6. **Document it.** Its section in [docs/models.md](docs/models.md), with what it is good for and an example drawn
   in it, and its name wherever the models are listed or counted: `docs/graph.md`, `docs/embedding.md`,
   `docs/plugins.md`, `docs/README.md`, `README.md`. `AGENTS.md` has the table of which change touches which
   document.
7. **Look at it.** In the playground, draw the four Mermaid samples in it, a flowchart that comes back on itself,
   groups in groups, an architecture diagram and a sankey diagram, in both themes: turn it, zoom, select a node,
   drag one. A model does not have to know that a node can be moved, but
   a link has to start at its `from` and end at its `to` to follow one.

## Before you open a pull request

```bash
pnpm run check
```

```bash
pnpm run typecheck
```

```bash
pnpm test
```

```bash
pnpm run build
```

`check` formats and lints with Biome, and `build` writes the library as one file, `dist/tritone.js`.

`pnpm run build:npm` writes the package as npm gets it to `dist/npm`: the entries built, their declarations for
TypeScript, the packs of icons, the pages of `docs/` and a manifest of its own. One of the tests, `tests/npm.test.ts`,
packs that folder, installs the archive in an empty project outside the checkout and uses it from Node, from
TypeScript and from a browser: it needs `node` and `npm` on the machine, and is skipped with neither. Nothing is
published from a checkout.

A pull request is ready when:

1. The four commands pass.
2. New behaviour has a test, beside the file it is about: see [a file and its test](#a-file-and-its-test).
3. Anything visible was looked at, in the light and the dark theme.
4. The documentation that describes it says the same thing. `AGENTS.md` has a table of which change touches which
   document. A change without its documentation is not finished.
5. Its title says what changes for a user: it becomes the line in the release notes.

Keep a pull request to one thing. Two small ones are reviewed faster than one large one.

## Branches and pull requests

Two branches last. `dev` is where work comes together, and `main` is always the last release.

| What it is | Start from | Pull request to | Merged with |
| --- | --- | --- | --- |
| A feature, a fix, documentation, upkeep | `dev` | `dev` | Squash |
| A release, by a maintainer | `dev` | `main` | Merge commit |
| An urgent fix to what is released | `main` | `main` | Squash |

Name the branch after the change: `feat/zone-statement`, `fix/focus-after-rotation`, `docs/image-embeds`.

A pull request becomes one commit on `dev`, named after its title. So the title is a
[Conventional Commit](https://www.conventionalcommits.org), in English:

```text
feat(story): add a zone statement
fix(graph): keep focus after a rotation
docs: explain image embeds
```

The title is also the line a user reads in the release notes, so it says what changes for them, not what was done
to the code. A change that breaks the language or the API has a `!` before the colon:
`feat(story)!: rename area to zone`. The commits inside a pull request are yours to name as you like.

The way of a change, from your pull request to npm, as a story:

![Five steps: a pull request to dev is checked and squashed, a release merges dev into main, CI works out the version from the titles and publishes to npm with its notes](.github/assets/release.svg)

It is drawn from [`release.tritone`](.github/assets/release.tritone);
[versions and releases](#versions-and-releases) has the rules.

## Issues and labels

An issue is one problem or one idea. Open it from a template: each one asks for what a maintainer needs to act on
it, and gives the issue its first labels.

| Template | For | Starts with the labels |
| --- | --- | --- |
| Bug report | A diagram drawn wrong, an error that should not happen | `bug`, `triage` |
| Feature request | An actor kind, a statement of the language, a model, a place to embed | `enhancement`, `triage` |
| Documentation | A page that says it wrong, leaves it out, or was hard to follow | `documentation`, `triage` |

`triage` means nobody has looked at it yet. Whoever does takes it away, and says where the issue is with an area
label, and what it is waiting for when that is not a pull request: `question`, `duplicate`, `invalid`, `wontfix`.
`planned` means it was read and will be made, and is not out yet, on an issue or on a discussion that asks for it.
Whoever set it takes it away once it is out: a release takes no label away.
`good first issue` is small and needs no knowledge of the whole, and `help wanted` means nobody is on it: a pull
request is welcome.

A pull request gets its labels by itself, when it is opened and each time its title or its files change. Nobody
sets them by hand, and a label put there by a person, such as `accessibility`, stays.

| Label | It says | Comes from |
| --- | --- | --- |
| `enhancement`, `bug`, `documentation`, `performance` | What kind of change it is | The type of the title: `feat`, `fix`, `docs`, `perf` |
| `upkeep` | Nothing a user sees | Any other type: `chore`, `ci`, `build`, `refactor`, `test`, `style` |
| `breaking` | A text or a call that worked no longer does | The `!` before the colon of the title |
| `area: story`, `area: graph`, `area: icons`, `area: api`, `area: playground`, `area: repository` | Which part of the library it changes | Its files: an area is one that holds a tenth or more of the changed lines. Pages of documentation are no area |
| `released` | It is in a release | The release, with a comment that names the version |

The areas are folders: `src/diagrams/story` and `src/diagrams/graph`; the kit of icons, in `icons` and
`src/icons`; the rest of `src`, which is the API, the address, the canvas, the image endpoint and the trail;
`playground` with `samples`; and everything else, which is the repository: CI, releases, the package for npm,
tooling. The same labels are on issues, set by a person, so one search finds everything about a part: every open bug
of the stories is `label:bug label:"area: story"`.

The whole list, with the colour and the description of each label, is [`.github/labels.json`](.github/labels.json).
A change to that file reaches the repository when it is merged, and [`.github/labels.ts`](.github/labels.ts) holds
the rules above: `labels.test.ts` checks them.

A problem with the live editor, the site or the MCP server, and not with what the library draws, is theirs: say so
in the issue, and a maintainer takes it where it belongs.

With [Claude Code](https://claude.com/claude-code), two skills of the repository follow these rules, in
[`.claude/skills`](.claude/skills): `/investigate-issue` finds the cause of a problem and files the issue, with
your word before anything is sent, and `/solve-issue <number>` takes an issue to a branch and to the work on it.

## Where things live

[ARCHITECTURE.md](ARCHITECTURE.md) explains the design, and
[how the package is laid out](ARCHITECTURE.md#how-the-package-is-laid-out). In short:

- `src/` has the five entry points at its top, one file each: `index.ts` is the public API and the list of diagram
  types. `shared/` is what every diagram type uses, and `icons/` the packs of the kit, entries too.
- `src/diagrams/story/` is the story diagram, a folder per stage: `language/` (the parser), `layout.ts`, `kinds/`
  (the shapes, a file per family), `render/`, `mount/` (the player) and `flat/` (the flat view).
- `src/diagrams/trail/` is the trail, the way to a goal: `language/` (the parser), `layout.ts`, which makes a story
  of it, and `render.ts`, its road, its chart and its cards. Its player is the one of stories.
- `src/diagrams/graph/` is Mermaid in 3D: `sources/`, `models/` (a file per model), `map.ts` (the model `flat`),
  `shift.ts`, `render/`, and `mount/` (the widget).
- `tests/` has the tests of no one file: how the package is laid out, what each piece weighs, the pages of `docs/`
  held to the library, the package as npm gets it, a release rehearsed, the labels. The test of a file is beside
  that file: see [a file and its test](#a-file-and-its-test).
- `icons/` is the kit of icons: the list of each pack, the licence of each set it is chosen from, and the script
  that writes the packs and their notices into `src/icons/`.
- `samples/` has the texts the tests draw: a story a file, `<name>.tritone`, each one a story that showed a mistake
  once, two trails, `trail.tritone` and `roadmap.tritone`, which is as much as one holds, and five Mermaid texts,
  `<name>.mmd`: four to try a model on, a flowchart that comes back on itself, groups in groups, an architecture with
  long names, a Sankey with unequal amounts, and `sequence.mmd`, a sequence diagram, which is played as a story.
- `playground/` is the page `pnpm run playground` serves: its markup, its script, its stylesheet, its server and
  the model `row`.
- `docs/` is the documentation, in Markdown. The same pages are drawn at <https://tritonejs.com/docs/>, and a
  test draws every story in them.

A few rules keep the code small, and reviews will hold you to them:

- Parsers, layouts, kinds, models and renderers are **pure**: no DOM, no randomness, no clock. Only the `mount/`
  folders touch the page.
- Text that comes from a diagram is **escaped** before it reaches markup, by `esc` in `src/shared/escape.ts`.
  `tests/package.test.ts` checks both, with the rest of how the package is laid out.
- **No runtime dependencies**, and no framework.
- The library is **weighed**: a page of stories loads no graph code, and a graph fetches its own model with
  `import()`. `tests/size.test.ts` holds each piece to a budget, and says what to do when one grows.
- Shapes take their **colour from the theme**: a kind uses the classes of its faces, and never sets a colour.
- No wrapper functions of a line or two: write the line where it is used.

### A file and its test

A test is found from the name of what it holds. It is in one of three places:

| What it holds | Where it is, and its name | For example |
| --- | --- | --- |
| One file | Beside it: `<name>.test.ts` | `src/highlight.ts` and `src/highlight.test.ts` |
| Every file of a folder, held to the same thing | In that folder, under its name: `<folder>/<folder>.test.ts` | `src/diagrams/graph/models/models.test.ts`: every model draws each node once |
| No one file: a rule of the repository, the package as npm gets it, a release | `tests/` | `tests/size.test.ts`, `tests/npm.test.ts` |

So a new file comes with a test of its name beside it, a new case goes in the test of the file it is about, and
the test you look for is beside the file you are reading. A test that needs a real browser builds its page from a
file beside it, `<name>.cases.ts`, as `player.test.ts` opens `player.cases.ts`: that page is no test, and no part of
what npm gets.

`tests/package.test.ts` holds it: it fails a test of `src` named after no file beside it and not after its folder,
a page of cases with no test of its name, and a test at the root of the repository.

Some tests of a folder are older than the rule, and still hold the cases of each file of their folder:
`src/diagrams/story/story.test.ts` has those of the parser, of the layout and of the renderer of stories, and
`models.test.ts` those of each model. The title of a case there starts with the name of its file (`parser:`,
`layout:`, `planes:`), and until such a test is split a case of that folder goes there, beside its like.
`src/api.test.ts` is the one test named after no file: its cases are those of `index.ts`, `server.ts` and
`markdown-it.ts`.

## Versions and releases

Tritone follows [Semantic Versioning](https://semver.org), and nobody writes a version number: it is worked out
from the titles merged since the last release.

| Title | Next version |
| --- | --- |
| `fix: …`, `perf: …`, `docs: …` | Patch: 0.4.1 to 0.4.2 |
| `feat: …` | Minor: 0.4.1 to 0.5.0 |
| With a `!`, a breaking change | Minor before 1.0, major after it |
| `chore`, `refactor`, `test`, `ci`, `build`, `style` | None |

Before 1.0, a minor version may change the language or the API; the release notes say so when it does.

A release is a maintainer's: a pull request from `dev` to `main`, merged with a merge commit. CI then works out
the version, tags that commit, publishes the package to npm from it, and writes its notes on the
[Releases](../../releases) page, one line for each pull request that changes something for a user, with a comment on
every pull request of the version. When nothing merged since the last release asks for a version, none is made.
[RELEASING.md](RELEASING.md) is the maintainers' page: what is read by hand before a release, what the repository
and npm need for it, where the count starts, and what to do when a release stops half-way.

The release runs only when `main` moves, so every pull request rehearses it: `release.test.ts` writes the notes of
a made-up release and has the release tool work out a version in a repository made for it, and `npm.test.ts`
installs the package as it would be published.

The notes link an issue from a `#` and a number, in the title or the body of a commit: a line `Closes #70` in the
body puts "closes #70" on the line of its pull request. A `#` before a letter or a 0 is no issue, since a body names
colours and ids too (`#ee1d52`, `#010101`, `#view`). A colour in digits alone, `#333333`, still reads as an issue:
in a body, write it in backticks, and leave it out of a title.

## Licence of contributions

Tritone is [MIT](LICENSE) licensed. By contributing, you agree that your contribution is under the same licence.
An icon added to the kit keeps the licence of the set it comes from: [the kit](docs/icons.md) names each.

## Conduct

Everyone taking part is expected to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

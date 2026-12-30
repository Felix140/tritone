# Tritone

[![The version of tritone on npm](https://img.shields.io/npm/v/tritone)](https://www.npmjs.com/package/tritone)
[![The checks of dev](https://img.shields.io/github/actions/workflow/status/Felix140/tritone/ci.yml?branch=dev&event=push&label=checks)](https://github.com/Felix140/tritone/actions/workflows/ci.yml?query=branch%3Adev)
[![Downloads from npm in a month](https://img.shields.io/npm/dm/tritone)](https://www.npmjs.com/package/tritone)
[![Types for TypeScript in the package](https://img.shields.io/npm/types/tritone)](docs/api.md#types)
[![No runtime dependency](https://img.shields.io/badge/dependencies-0-brightgreen)](https://www.npmjs.com/package/tritone?activeTab=dependencies)
[![The licence, MIT](https://img.shields.io/npm/l/tritone?label=licence)](LICENSE)
[![The documentation](https://img.shields.io/badge/docs-tritonejs.com-ee1d52)](https://tritonejs.com/docs/)
[![The live editor](https://img.shields.io/badge/editor-live.tritonejs.com-ee1d52)](https://live.tritonejs.com)

Text in, animated isometric diagrams out.

Tritone turns a few lines of text into a diagram that explains a system step by step: actors on an isometric
floor, messages travelling between them, a narration beside it. It is to animated explainers what
[Mermaid](https://mermaid.js.org) is to static diagrams, and it reads Mermaid text too.

![A five-step story: an order is saved, a job is queued, an e-mail is sent later](docs/assets/place-an-order.svg)

The picture above is one self-playing SVG file, with no script. It was written like this:

```tritone
story What happens when you place an order

you(laptop)[You]
api(server)[Orders API]
db(database)[Orders DB]

step Save the order
  you -> api: POST /orders
  api -> db: INSERT order
  db --> api: ok
  say The API checks the cart and writes the order.
  set Database = 18 ms
```

> **Status: early.** Until 1.0, the API and the language may still change.
> What works today is listed below; what does not is in
> [the limits](https://github.com/Felix140/tritone/blob/main/ARCHITECTURE.md#known-limits).

## What it does

| | |
| --- | --- |
| **Stories** | Tritone's own language: actors, steps, messages, narration, metrics. An actor is one of 40 kinds, for software and for what is not: a database, a crowd of users, a bank, a parcel, the rule of a contract. Actors may live in zones, the environments drawn on the floor around them, and a legend says what travels along the arrows. [Language reference](docs/language.md) |
| **Trails** | The way to a goal, milestone by milestone: a road that winds across the floor, a station for each milestone with a card of what it takes, and a step that walks to each. With Motion on, a deck of slides along that road. A text that starts with `trail`. [Trails](docs/trail.md) |
| **A flat view** | The same story as a map, the floor seen from straight above: everyone in sight from the first frame, and the flow lighting its way through. Asked for as a model is, `flat`. [The flat view](docs/language.md#the-flat-view) |
| **Mermaid in 3D** | Mermaid `flowchart`, `architecture-beta` and `sankey-beta` text drawn in space by ten [models](docs/models.md), or flat as a map by an eleventh, `flat`. A `sequenceDiagram` is played as a story, a message a step. [Graph views](docs/graph.md) |
| **A player** | Back and Next, the steps between them, narration, the keyboard, light and dark, reduced motion, and a layout that fits a phone or a chat. As a canvas: zoom, move around, drag actors and nodes |
| **Embeds everywhere** | An iframe, a Markdown image that animates on its own, a custom element, or the API. [Embedding](docs/embedding.md) |
| **Plugins** | Your own actor kinds, packs of icons, layout models and whole diagram types. A kit of three packs of open icons comes with it: [icons](docs/icons.md). [Plugins](docs/plugins.md) |

A [live editor](https://live.tritonejs.com) is built on it: write on the left, watch on the right, share with a
link. So is an MCP server, which brings the player into a conversation with Claude or ChatGPT. Neither is in this
repository: [hosting](https://tritonejs.com/docs/hosting.html) says what each of them answers.

## Use it

```bash
npm install tritone
```

The package has no dependency. `render` turns a text into a picture, anywhere JavaScript runs: a browser, Node,
Bun, a worker.

```js
import { render } from 'tritone'

const { svg } = await render(`story A cache in front of a database
app(service)[App]
cache(cache)[Cache]
step Read
  app -> cache: get user:42
  cache --> app: hit
  say The cache has the user, so the database is not asked.`)
// svg is a whole SVG file that plays by itself, with no script: save it, or answer a request with it
```

`mount` puts the diagram a reader steps through in an element of a page:

```js
import { hasSteps, mount } from 'tritone'

const text = document.querySelector('#source').textContent
const diagram = await mount(document.querySelector('#diagram'), text)
// with { canvas: true }, in an element that has a height, the reader zooms, moves around and drags the actors
if (hasSteps(diagram)) diagram.show(1) // a story, a trail or a sequence diagram: its second step
```

Stories need nothing else. Mermaid text needs Mermaid 12.3.0 loaded on the page first, and handed to
`initialize({ mermaid })` when it is not the global one. [The quick start](docs/quick-start.md) installs the
package with npm, pnpm, Yarn, Bun or a CDN and draws a first diagram of each kind. [Embedding](docs/embedding.md) has
every way in: an iframe, an image, a custom element, a Markdown plugin, the image endpoint and the API.
[Your own controls](docs/controls.md) draws Back, Next and Play of a page's own from
[the handle `mount` gives](docs/api.md#the-handle), and [frameworks](docs/frameworks.md) does it in React, Vue,
Svelte, Angular and Astro.

In a project with a bundler, `tritone` is 51.8 kB for a page of stories. The code that draws a trail, the code
that draws Mermaid text, each of the ten models in space and the flat view of a story, which also draws the map of
Mermaid text, are fetched the first time a text needs them. A page with no bundler takes the library as one file,
`dist/tritone.js` of the package, with every part inside it: 88.6 kB compressed, one request. Or as the entry
`dist/index.js` with the files beside it, which fetches as a bundler's would: see
[what a page loads](docs/api.md#what-a-page-loads).

```html
<script type="module">
  import tritone from './tritone.js' // a copy of dist/tritone.js of the package
  tritone.run() // every <pre class="tritone"> becomes a diagram
</script>

<pre class="tritone">
story A cache in front of a database
app(service)[App]
cache(cache)[Cache]
step Read
  app -> cache: get user:42
  cache --> app: hit
</pre>
```

## Design choices, in one line each

- **No framework.** The core is functions that return SVG strings. What touches the page is the two players, `run()`
  and a custom element, `<tritone-diagram>`, the bridge to React, Vue, Svelte and plain HTML alike. A page that draws
  controls of its own keeps the handle `mount` gives, as [your own controls](docs/controls.md) shows in
  JavaScript and [frameworks](docs/frameworks.md) in each of them.
- **SVG with SMIL, not canvas or WebGL.** Crisp text, real elements for assistive technology, and the same
  renderer works on a server, which is what makes an animated diagram possible inside a README.
- **Its own language for stories, Mermaid's for graphs.** Steps, narration and timing have no place in Mermaid's
  grammar; graphs already have a good one.

The reasoning is in [ARCHITECTURE.md](https://github.com/Felix140/tritone/blob/main/ARCHITECTURE.md), which starts
with the engine told as two Tritone stories.

## Documentation

Three levels: start with what Tritone is for, look a statement or a call up in the reference, and read how it is
built only to work on it.

| Level | Read | For |
| --- | --- | --- |
| Start | [docs/use-cases.md](docs/use-cases.md) | What Tritone is for, one situation at a time, with no code needed |
| | [docs/choosing.md](docs/choosing.md) | Which diagram answers which question, and how much one holds: the page to give an agent first |
| | [docs/quick-start.md](docs/quick-start.md) | Install the package and draw a first diagram: a picture, a player, the element, Mermaid text, TypeScript |
| | [docs/README.md](docs/README.md) | Every component of Tritone, each with what it is for and a drawn example |
| Reference | [docs/language.md](docs/language.md) | The story language, statement by statement |
| | [docs/stories.md](docs/stories.md) | The kinds of story, each with an example and what it is good for |
| | [docs/trail.md](docs/trail.md) | A trail, the way to a goal milestone by milestone: how to write one a line at a time, its statements, a trail for each use, how it is presented and embedded |
| | [docs/graph.md](docs/graph.md) | Mermaid input, node notes, moved nodes and how to write a model |
| | [docs/models.md](docs/models.md) | The models, ten in 3D and a flat map: what each one is for, and how to choose one |
| | [docs/icons.md](docs/icons.md) | The kit of icons: how a page registers its packs, and every name |
| | [docs/embedding.md](docs/embedding.md) | iframe, Markdown, image, element, the canvas, Motion, a film, theming, keyboard |
| | [docs/controls.md](docs/controls.md) | Back, Next, Play and the rest of a page's own, from the handle `mount` gives |
| | [docs/frameworks.md](docs/frameworks.md) | The player in React, Next.js, Vue, Nuxt, Svelte, SvelteKit, Angular, Astro and Markdown tools, and on a server |
| | [docs/api.md](docs/api.md) | Every function, option, type and entry of the package, and what a page loads of it |
| | [docs/plugins.md](docs/plugins.md) | Adding kinds, icon packs, models and diagram types |
| Inside | [ARCHITECTURE.md](https://github.com/Felix140/tritone/blob/main/ARCHITECTURE.md) | How the library is built, in diagrams first, then why, and what it cannot do yet |
| | [CONTRIBUTING.md](https://github.com/Felix140/tritone/blob/main/CONTRIBUTING.md) | The setup, the playground, a first model, pull requests |

The same pages are drawn, with every example playing, at [tritonejs.com/docs](https://tritonejs.com/docs/).

## Develop

Node.js 22 or 24 and pnpm 12 are all a checkout needs: pnpm brings the rest, Bun among it.

```bash
pnpm install
pnpm run playground   # http://localhost:3370: a text, drawn by the code of your checkout
pnpm test             # every test; pnpm test src/advise.test.ts runs one file
pnpm run check        # format and lint, with Biome
pnpm run typecheck
pnpm run build        # the library as one file, dist/tritone.js
```

```text
src/           the library: five entry points, shared/, and a folder per diagram type in diagrams/
docs/          the documentation, which is also the pages of tritonejs.com/docs
icons/         the lists and the script that write the packs of icons
playground/    the page a change is tried on
samples/       the texts the tests draw
```

## Contributing

Bug reports, new actor kinds, new models and documentation fixes are all welcome. Start with
[CONTRIBUTING.md](https://github.com/Felix140/tritone/blob/main/CONTRIBUTING.md); by taking part you agree to the
[Code of Conduct](https://github.com/Felix140/tritone/blob/main/CODE_OF_CONDUCT.md). Security problems go through
[SECURITY.md](https://github.com/Felix140/tritone/blob/main/SECURITY.md), not public issues. An agent starts with
[AGENTS.md](https://github.com/Felix140/tritone/blob/main/AGENTS.md), and Claude Code has two skills in
[`.claude/skills`](https://github.com/Felix140/tritone/tree/main/.claude/skills): `investigate-issue` files an issue
from a problem, and `solve-issue` starts the work on one.

## Licence

[MIT](LICENSE). The icons of the kit are under the licences of the sets they come from, each named with
its text in [`NOTICES.txt`](https://github.com/Felix140/tritone/blob/main/src/icons/NOTICES.txt).

Tritone is an independent project. It is not affiliated with Mermaid; it reads Mermaid text with Mermaid itself,
unmodified, which the page loads.

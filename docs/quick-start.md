# Quick start

Install the package `tritone`, then draw your first diagram: an SVG file with `render`, or a player in a page with
`mount`.

## Install

```bash npm
npm install tritone
```

```bash pnpm
pnpm add tritone
```

```bash Yarn
yarn add tritone
```

```bash Bun
bun add tritone
```

```html CDN
<script type="module">
  import { mount, render } from 'https://cdn.jsdelivr.net/npm/tritone@0.10.0/dist/tritone.js'
</script>
```

The package has no dependency and carries its types for TypeScript. A page with no bundler takes the whole library
as one file from a CDN, with the version in the address: jsDelivr as above, or
`https://unpkg.com/tritone@0.10.0/dist/tritone.js`.

## A picture: `render`

`render` turns a text into an SVG that plays by itself, with no script. It needs no browser: a build script, a
server or a test can call it. Save this as `draw.mjs` and run `node draw.mjs`:

```js
import { writeFile } from 'node:fs/promises'
import { render } from 'tritone'

const text = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`

const { svg } = await render(text)
await writeFile('sign-in.svg', svg)
```

Open `sign-in.svg` in a browser: it plays every step and starts again. Put it in a README as an image, or answer a
request with it.

- `render(text, { step: 1 })` is the second step alone, still, with no animation.
- `render(text, { model: 'flat' })` draws the story as a map, the same floor seen from straight above.

[The Markdown image](embedding.md#3-markdown-image) says what a picture keeps and what it leaves to the player.

## A player: `mount`

`mount` puts the player in an element of your page: the reader steps through the story, zooms and drags the
actors. Give the element a height, then mount the text in it:

```html
<div id="diagram" style="height: 420px"></div>
<script type="module" src="./main.js"></script>
```

```js
import { mount } from 'tritone'

const text = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
step Keep
  app --> you: a session cookie`

await mount(document.getElementById('diagram'), text, { canvas: true })
```

The player brings its own controls: **Back** and **Next** with the steps between them, **Motion**, the zoom, and
the keyboard. With `canvas: true` the scene fills its element, which is why the element needs a height. Without it,
the diagram is a figure in the flow of the page, as tall as it needs.

`mount` resolves to a handle. Keep it to draw **Back**, **Next** and **Play** of your own, to follow the step on
screen, and to let the diagram go when your page takes it away: [your own controls](controls.md). For React, Vue,
Svelte, Angular and the rest, [frameworks](frameworks.md) has a recipe for each.

## No script of your own: the element

A page that only shows a diagram, with the player's own controls, needs no code of its own. `defineElement()`
defines `<tritone-diagram>`, which draws the text it holds:

```html
<script type="module">
  import { defineElement } from 'https://cdn.jsdelivr.net/npm/tritone@0.10.0/dist/tritone.js'
  defineElement()
</script>

<tritone-diagram>
story Sign in
you(laptop)[You]
app(server)[App]
step Ask
  you -> app: email and password
step Keep
  app --> you: a session cookie
</tritone-diagram>
```

The element is a figure in the flow of the page, as tall as its player: give it no height. `run()` does the same
for markup a page already has, the way Mermaid does: every `<pre class="tritone">` becomes a diagram.
[The custom element](embedding.md#4-custom-element) says what each one reads.

## Mermaid text

A story and a trail need nothing else. A Mermaid text is read by Mermaid, which your page loads first, at the
version Tritone reads, 12.3.0. Hand it to `initialize`:

```html
<div id="graph" style="height: 420px"></div>
<script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@12.3.0/dist/mermaid.esm.min.mjs'
  import { initialize, mount } from 'https://cdn.jsdelivr.net/npm/tritone@0.10.0/dist/tritone.js'

  initialize({ mermaid })
  const text = `flowchart LR
  web[Web] --> api[API]
  api --> db[(Orders DB)]`
  await mount(document.getElementById('graph'), text, { canvas: true })
</script>
```

With a bundler, `npm install mermaid@12.3.0` and `import mermaid from 'mermaid'` do the same. A page that loads
Mermaid with a classic `<script>` tag needs no `initialize`: Tritone finds the global `mermaid`. The graph is drawn
in space, in the model `planes`; `{ model: 'flat' }` draws it as a map. [Graph views](graph.md) says what Tritone
reads of Mermaid text, and [models](models.md) shows each way to lay it out.

## TypeScript

The declarations come with the package. What `mount` gives is `unknown` until a check says what it is, so your
code asks before it calls a command:

```ts
import { hasSteps, mount } from 'tritone'

const element = document.createElement('div')
element.style.height = '420px'
document.body.append(element)

const text = 'story Hello\nyou(laptop)[You]\napp(server)[App]\nstep Ask\n  you -> app: hello\nstep Answer\n  app --> you: hi'
const player = await mount(element, text, { canvas: true })
if (hasSteps(player)) player.next() // a story, a trail or a sequence diagram
```

Each check, `isHandle`, `hasSteps`, `hasSelection`, `hasCanvas`, `hasChoices` and `hasPositions`, narrows the
handle to the type of what it can do: [the API reference](api.md#the-handle) lists them.

## What it weighs

In a project with a bundler, a page of stories loads `tritone` alone. The code that draws a trail, the code that
draws Mermaid text, each model and the flat view are fetched the first time a text needs them. The single file of a
CDN holds everything at once, in one request. [What a page loads](api.md#what-a-page-loads) has the weight of every
entry and of that file.

## Next

| To | Read |
| --- | --- |
| Write a story | [The story language](language.md) |
| Draw Back, Next and Play of your own | [Your own controls](controls.md) |
| Use Tritone in React, Next.js, Vue, Nuxt, Svelte, SvelteKit, Angular, Astro, a Markdown site or a server | [Frameworks](frameworks.md) |
| Look up a function, an option or a field | [API reference](api.md) |
| Put a diagram in an iframe, a README or a chat | [Embedding](embedding.md) |

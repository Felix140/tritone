# Embedding

Five ways to put a diagram somewhere, from the most isolated to the most integrated. The first three need a
hosted Tritone: the public one at <https://live.tritonejs.com>, whose **Share** window writes the iframe of a
diagram and the image of a story or of a trail. The image has an endpoint the library lets you run on
[a server of your own](https://tritonejs.com/docs/hosting.html#the-image-endpoint-elsewhere). The Markdown plugin can also do without a host, and
[write an element](#2-markdown-plugin). The plugin, the element and the API are the library itself, the package
`tritone` on npm: `npm install tritone`.

| Where | Use |
| --- | --- |
| A site or docs tool you control | [iframe](#1-iframe), or the [Markdown plugin](#2-markdown-plugin) that writes it for you |
| GitHub, GitLab, npm | [Markdown image](#3-markdown-image): the only form they do not strip |
| The Markdown preview of VS Code and of Cursor | The [extension](#in-vs-code-and-cursor): a code block that plays in the preview. Without it, the [Markdown image](#3-markdown-image), or the SVG as a file of the repository |
| A conversation with Claude or ChatGPT | The [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server): the model calls a tool with a story, and the player is drawn in the conversation |
| A chat that has no MCP server | A [link](#in-a-chat) that the model writes |
| Notion, Confluence and other embed blocks | Paste the address of the [iframe](#1-iframe) page |
| Your own page or app | [Custom element](#4-custom-element) or the [API](#5-api) |
| Your own page or app, with controls of its own | [A toolbar of its own](#a-toolbar-of-its-own): `mount` and the handle it gives, in JavaScript or in React |

## Where a diagram moves, and where it answers

Markdown is text: what draws it decides what a diagram can be there. A diagram that answers its reader (the steps,
**Back** and **Next**, the zoom, an actor dragged) is a script at work in the page. A place that takes scripts out
is left with a picture, and the picture still moves: it is a file that plays by itself.

| Where the Markdown is read | Moves | Answers the reader | With |
| --- | --- | --- | --- |
| A site you build: markdown-it, MDX, Docusaurus, Astro | Yes | Yes | The [plugin](#2-markdown-plugin), the [iframe](#1-iframe) or the [element](#4-custom-element) |
| GitHub: a README, an issue, a pull request | Yes | No. A press on the picture opens the diagram that does | The [Markdown image](#3-markdown-image), as a link |
| The Markdown preview of VS Code and of Cursor | Yes | Yes | The [extension](#in-vs-code-and-cursor). Without it, the [Markdown image](#3-markdown-image), from its address or as a file, which moves and does not answer |
| A chat: Claude, ChatGPT | Yes | Yes | The [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server), added to the chat. With none, a [link](#in-a-chat) to the diagram, and nothing moves there |

This is what each of them did in November 2026, and why:

- **GitHub** shows a `tritone` code block as code and writes an `<iframe>` out as text. An image it fetches
  itself and hands on with rules that let an SVG keep its styles and its animation, and run no script. The blocks it
  does draw (Mermaid, maps, 3D models) are its own: nobody outside GitHub can add one.
- **VS Code** (1.144) and **Cursor** (3.32) carry the same Markdown preview. It loads an image from an `https`
  address or from the folder, and allows no frame and no script that a document brings. An extension can add both a
  kind of code block and a script to that preview: it is how VS Code itself draws Mermaid there, and how
  [Tritone's extension](#in-vs-code-and-cursor) makes a `tritone` block the player. The preview does not tell an
  image which theme the editor is in, so the picture follows the system's.
- **A chat** shows no picture from an address its model wrote: ChatGPT checks every address and refuses the ones a
  model made up, and Claude loads no image from another site. Both show a link. What puts a diagram that answers
  inside a conversation is an MCP App, a tool that brings its own interface: the
  [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) is one. It was checked with the client and the host of the Apps SDK, not in
  Claude or ChatGPT themselves.

### In a chat

A chat that has the [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) draws the player itself: the site says how to add it
to [ChatGPT](https://tritonejs.com/mcp/chatgpt.html), [Claude](https://tritonejs.com/mcp/claude.html), [Claude Code](https://tritonejs.com/mcp/claude-code.html), [Cursor and VS Code](https://tritonejs.com/mcp/editors.html) and [any other client](https://tritonejs.com/mcp/other.html). In any other, a model hands
its reader a link. A model that can run code writes the address with `encode`, or with `pack` for one a third to
a half as long, which is what the editor writes in a browser that can deflate. A model that cannot run code cannot
work out base64 either, let alone deflate a text, so the `<source>` of an address is also read when it is the text
itself, percent-encoded:

```text
https://your-host/live.html?view#story%20Hello%0Aa(laptop)%5BYou%5D%0Ab(server)%5BAPI%5D%0Astep%20Ask%0A%20%20a%20-%3E%20b:%20GET%20%2F
```

A space is `%20`, a line break `%0A`, a percent sign `%25`; `encodeURIComponent` writes all of it. The reader
presses the link and gets the diagram on the whole window, with its controls. It holds for every address: the
editor's, the [iframe](#1-iframe) page's and the [image](#3-markdown-image)'s.

## 1. iframe

The page `embed.html` draws the diagram written in its own address:

```text
https://your-host/embed.html?model=<model>&step=<n>&motion&play&watch&links#<source>
```

- `<source>`: the diagram text, in one of three forms, told apart by their first sign. `~` and the text deflated,
  in URL-safe base64 (`-` and `_`, no `=`): what `pack(text)` writes, and the editor hands out, a third to a half as
  long as the others. The text as UTF-8 in URL-safe base64: what `encode(text)` writes, at once, and what the editor
  puts in its address and hands out in a browser that cannot deflate, as Safari before 16.4. Or the text itself,
  percent-encoded: the form [a model writes in a chat](#in-a-chat). `unpack(source)` reads all three, and
  `decode(source)` the last two, at once; `tritone` exports the four. It sits after the `#`, so it is never sent
  to the server.
- `model`: for Mermaid text, `planes` (default), `nodes`, `city`, `tree`, `ring`, `stages`, `lanes`,
  `dominators`, `sankey`, `matrix`, or `flat`, a map: see [models](models.md). For a story, `flat` draws it
  [flat](language.md#the-flat-view), as a map, and any other model draws it on its floor.
- `step`: for stories and trails. The step to open on, counted from 1, through the [flows](language.md#flows) of a story
  that has some: the first step of the second flow is the one after the last step of the first.
- `motion`: for stories and trails. The player opens under [Motion](#motion), as a film, and a film starts when its
  reader gets to it: the step is played again the first time half of the frame is in sight, so a story framed far
  down a page has not ended before anybody saw it. It changes nothing for a reader who asked for
  [less motion](#keyboard-and-accessibility).
- `play`: for stories and trails. The player opens as [a film](#a-film): under Motion, and from step to step by itself,
  until its reader presses it. It is the option `play` of `mount`.
- `watch`: for stories and trails. The player opens as [a film only to watch](#a-film): a film with no control of its
  own, which the page around the frame holds with a message, `{ hold: true }`, and lets play on with
  `{ hold: false }`. It is the options `play` and `controls: false` of `mount`.
- `links`: for stories only. The story opens with [every link at once](#every-link-at-once): everyone on the stage
  and every route drawn, from the first step, as a map is read. It is the option `links` of `mount`.

For a [trail](trail.md), `model=flat` draws a chart. The start is `step=1` and the first milestone is `step=2`.
With no `step` the trail opens on the milestone marked `now`, or on its start if none is marked.
`motion` opens it as [a deck of slides](trail.md#a-trail-as-slides).

The page shows the diagram as a [canvas](#the-canvas): it fills the frame, whatever its size, and the reader
zooms and moves around in it. It writes no line about the keys under the scene, whose room a frame needs: the keys
are the same, and the player says them to a screen reader in its name. It follows the reader's light or dark setting. Inside a page of the Tritone site,
whichever domain each is served from, it takes the theme chosen there: the frame asks the page around it when it
opens, and is told when the reader changes it. A page of your own can do the same by answering the message
`tritone:theme?` with `{ tritoneTheme: 'dark' }` or `'light'`, as the site does.

```html
<iframe src="https://your-host/embed.html#c3Rvcnkg…" title="How an order is placed"
  width="100%" height="560" style="border:0"></iframe>
```

The live editor writes this for the diagram on screen: **Embed**, in its **Share** window. The editor reads the
same address with `live.html` in place of `embed.html`, so `https://your-host/live.html?model=<model>#<source>`
opens that diagram for editing. Include `step=3` to open the third step in either page, counting across flows.
The editor keeps that opening step when sharing the same text. With `view` in the query (`live.html?view#<source>`) the editor opens it for
reading: the diagram has the window, with the editor's header over it and a button to edit it. That is the **Link**
of the Share window.

Both pages say when they cannot read a link that carries its text, as a packed one that a chat or a mail cut short
or changed, and ask for the whole link again. In a browser that cannot unpack a packed link, they say that a newer
browser opens it. The editor then opens on its first sample, with the link left in its address until the first edit.
A link in base64 or percent-encoded that was cut short mostly still reads: both pages open on what is left of its text.

### A diagram kept sealed

A link that carries a long diagram is long itself: past `CARRIED`, 2,000 characters of `<source>`, it is a wall to
read and to copy. The Share window of the editor keeps such a diagram instead, and its link names it: its `<source>`
is `@`, the name it is kept under, a dot and the key that opens it, 40 characters in all.

```text
https://your-host/live.html?view#@k3J9xQ2mVb7Ld0Ta.Xw3fPq8sLm2Kd9RtVb6YhA
```

What is kept is sealed, so whoever keeps it cannot read it. `seal(text)` gives three things: the bytes, which are a
byte for the version, 1, a nonce of 12 random bytes, then the text deflated as `pack` deflates it and sealed with
AES-GCM under a key of 128 bits made for it; the name, the first 16 characters of the URL-safe base64 of the SHA-256
of those bytes; and the key, as 22 characters of URL-safe base64. The key is after the `#`, which a browser never
sends: whoever has the link can read the diagram, and whoever keeps the bytes cannot. A new key is made each time, so
the same text sealed twice has two names. `unseal(bytes, key)` gives the text back, and says so, for the reader of
the link, when the key does not open the bytes, as for a link cut short, or when they are of a version it does not
know; it gives up past 256,000 bytes of text, as `unpack` does, so `seal` refuses a longer text, which no link would
open. `kept(source)` gives the name and the key of a `<source>` that names a kept diagram, and nothing for one that
carries its text.

The library fetches nothing: `unpack` and `decode` refuse a `<source>` that starts with `@`, and say that the editor
it came from opens it. The editor and the embed page do: they fetch the bytes from `./s/<name>` of the domain they
are served from, and open them with the key. The editor keeps the link in its address until the text is edited, and
then writes the text again. A link cut short, a name the store has not got, a key that does not open the bytes, or a
store that does not answer is said in both pages, and the editor opens on its first sample with the link left in its
address until the first edit, for its reader to try it again. The image endpoint reads the bytes from the store it
is handed: see [Markdown image](#3-markdown-image).

The Share window keeps a diagram when it is opened on a text whose `<source>` is longer than `CARRIED`: it
seals the text in the browser, puts the bytes at `./s/<name>`, and its **Link**, **Embed** and **Markdown image**
name what is kept. A text is kept once, however many times the window is opened on it. An
editor with no store, a store that does not answer, or a page with no Web Crypto, which a browser gives only to a
secure context (HTTPS, or `localhost`), hands out the link that carries the text all the same, and the line under
**Link** says that it could not keep it. So does a browser that cannot deflate, since `seal` deflates too. The
[MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) on Vercel keeps a story too long
for its link the same way, in the same store, and answers with a link that names it. A server keeps such diagrams
with `handleStore(request, store)` of `tritone/server`, where `store` is whatever keeps bytes under a name,
`{ get(name), put(name, bytes) }`. It answers two requests:

| Request | Answer |
| --- | --- |
| `PUT …/<name>`, the bytes | 201 once kept, 200 when they already were. 400 when the name is not the one of the bytes, or is no name; 413 past 64,000 bytes |
| `GET …/<name>` | The bytes, as `application/octet-stream` with `nosniff`, kept by any cache for a year. 404 for a name it has not got |

The store works the name out again from the bytes, so nobody writes over a diagram or puts other bytes under its
name: writing needs no account, and a request sent twice does no harm. Nothing lists what is kept, and nothing
deletes it, so a kept diagram never changes. No header opens the store to another origin. The store of the public
editor also keeps to a budget a day, and answers 503 past it until the next day.

## 2. Markdown plugin

Can a Markdown file embed an iframe? **It depends on who renders it.** Markdown allows raw HTML, so an iframe is
legal; whether it survives is the renderer's choice.

| Renderer | iframes | Use |
| --- | --- | --- |
| markdown-it (VitePress, many static sites) | Yes | This plugin |
| MDX, Docusaurus, Astro | Yes | The `<iframe>` itself, or the custom element |
| The Markdown preview of VS Code and of Cursor | No, and no script from another host | The [extension](#in-vs-code-and-cursor), which is this plugin writing an element |
| GitHub, GitLab, npm | **No**, removed for safety | A [Markdown image](#3-markdown-image) |

The plugin turns a fenced block tagged `tritone` into the embed:

````markdown
```tritone
story Hello
a(laptop)[You]
b(server)[API]
step Ask
  a -> b: GET /
```
````

A word after `tritone` is the [model](models.md) a block of Mermaid text is drawn in:

````markdown
```tritone city
flowchart LR
  web[Web] --> api[API]
```
````

For a story the word `flat` draws it [flat](language.md#the-flat-view), as a map; any other word, or none, draws it
on its floor.

```js
import markdownIt from 'markdown-it'
import tritone from 'tritone/markdown-it'

const md = markdownIt().use(tritone, { host: 'https://your-host' })
```

| Option | Default | Meaning |
| --- | --- | --- |
| `host` | required, but with `'element'` | Address of the hosted site, without a trailing slash |
| `as` | `'iframe'` | `'image'` writes a Markdown-safe `<img>` instead. `'element'` writes the text itself |
| `height` | `560` | Height of the iframe, in pixels |

With `as: 'image'`, a block tagged ```` ```tritone flat ```` asks for the [map of a story](language.md#the-flat-view)
or the [chart of a trail](trail.md#two-views). The image address ends in `.svg?model=flat`. With any other word
or none it ends in `.svg` and shows the floor. The [image endpoint](#3-markdown-image) draws stories and trails only.

```js
const md = markdownIt().use(tritone, { host: 'https://your-host', as: 'image' })
```

With `as: 'element'` there is no hosted site and no frame. The block becomes a `<pre class="tritone">` that holds
its text, escaped, with the model in `data-model`, and the page that shows it loads Tritone and calls
[`run()`](#4-custom-element). Until it does, and where no script runs, a reader sees the text.

```js
const md = markdownIt().use(tritone, { as: 'element' })
```

The plugin has no dependencies, not even markdown-it. Plugins for remark and other renderers do not exist yet.

### In VS Code and Cursor

VS Code and Cursor carry the same Markdown preview. It allows no frame and no script from another host, and it
lets an extension add both a kind of code block and the script that draws it. Tritone's extension is this plugin
with `as: 'element'` and a script that mounts each block: in the preview of a Markdown file a `tritone` block is
the player, as a [canvas](#the-canvas), in the theme of the editor.

- Every edit draws the new text on the step and the view its reader was at.
- A Mermaid block is drawn in 3D in the model named after the tag, as in ```` ```tritone city ````, or as a
  map with ```` ```tritone flat ````. The preview may not fetch Mermaid, so the extension includes the version
  the live editor loads. The script asks for it at the first graph. Stories and trails need no Mermaid.
- An actor that was dragged stays there until the next edit. The preview cannot write `at col,row` into the file:
  write it by hand to keep it.
- Cursor also shows a `.md` file as rendered text in the editor itself. That view is Cursor's own and runs no
  extension: the diagram is in the preview, which **Markdown: Open Preview** opens.

The extension is on no marketplace yet, and its source is not public: until it is published, the preview of an
editor has the [Markdown image](#3-markdown-image).

## 3. Markdown image

A story can be a single SVG file that plays by itself, with no script, and so can a [trail](trail.md). An image
is the one thing every Markdown renderer keeps:

```markdown
[![How an order is placed](https://your-host/svg/c3Rvcnkg….svg)](https://your-host/live.html?view#c3Rvcnkg…)
```

The image is the first half, and it is enough by itself. The link around it is what the editor's **Share** window
adds: nothing in an image can be pressed, so a press on the picture opens the diagram for reading, with its
controls.

With `?model=flat` after `.svg` the picture is the story drawn [flat](language.md#the-flat-view), as a map:
`https://your-host/svg/c3Rvcnkg….svg?model=flat`. The **Share** window writes that address for a story the editor
shows flat, and the link around it opens the diagram on that view. Any other model, or none, is the floor.

- It plays every step in turn and starts again, with the step number and title as a caption.
- A viewer that plays no animation at all (a rasteriser, a preview of a file) shows the last step, settled, with
  every actor and every zone on the floor. So does a browser whose reader asked for less motion
  (`prefers-reduced-motion`), on the floor and flat, even when a server drew the picture: its lines are whole, its
  caption stays and nothing runs along a route. One that plays it starts on the first step, as written: an actor
  arrives with the step that first mentions it, and a zone with the first of its actors or the first message to it,
  so name in the first step what a reader should see at once.
- It brings its own paper, so it reads on a page of any colour. Paper and ink follow the reader's light or dark
  setting, or the `color-scheme` of the page around it where the browser hands that to an image (Chromium does,
  Safari does not).
- It is drawn with CSS that a browser reads (custom properties, `light-dark()`, `color-mix()`). What shows an SVG
  with a renderer of its own, such as the one macOS draws file icons with, loses its colours: give those a PNG,
  which the editor saves. So does an e-mail: most mail programs show no SVG at all.
- The same address is the same picture until the renderer changes, so whoever fetched it keeps it for a day:
  a browser, and the proxy GitHub shows images through. A better renderer reaches a page that already showed the
  picture the day after.
- It carries the [icons](language.md#icons) its story names: each is written once inside the SVG, and the picture
  asks no other address for one. The image endpoint draws with the packs registered in the process that serves it,
  and the editor's registers the [kit](icons.md): a picture has the icons the editor shows, on the floor and flat.
  `render`, in a page or a build that registered packs, draws with them.
- It has no narration, metrics, legend or controls: those belong to the player. A story with entries of its own in
  its [legend](language.md#the-legend) runs their signs along its routes, and nothing in the picture says what they
  are: say it around the picture.
- It works for **stories and [trails](trail.md)**. Mermaid text is drawn in the browser, so it has no image form.
- The source is in the path, so unlike the iframe the server does see it, and so does a proxy that fetches the
  image for a page, as GitHub's does. Addresses are limited to 12,000 characters, which a packed one reaches with a
  story of about 25,000 characters. A picture draws a story of up to 120 actors, 40 zones, 120 steps, 240 messages,
  240 notes and 240 pops, and the cards of a trail up to 480 rows over all of them, a row for each item, tag, risk
  and metric: what a drawing costs grows with those much faster than with the length of its address, and past one
  of them the picture is the mistake, and names it.
- A story [kept sealed](#a-diagram-kept-sealed) has a picture with an address as short as its link, which the
  **Share** window writes for it: `https://your-host/svg/@k3J9xQ2mVb7Ld0Ta.Xw3fPq8sLm2Kd9RtVb6YhA.svg`. The key is in
  the path, so the server that draws it opens it, from the store of its editor, and whoever sees the address can read
  the diagram. A server with no store, or a name its store has not got, draws the mistake.

You can also commit the file: `tritone.render(text)` returns the same SVG, and the picture at the top of the
README is one. With a step, `tritone.render(text, { step: 2 })`, the SVG is that step alone, settled and with no
animation: a still picture, which is what the editor turns into a PNG. With `paper: false` it has no paper of its
own: for a drawing put in a page over something the page draws behind it. With `model: 'flat'` it is the story
drawn [flat](language.md#the-flat-view), and plays as one too: the picture the image endpoint gives an address
that ends in `?model=flat`.

## 4. Custom element

```html
<script type="module">
  import tritone from './tritone.js' // the library built as one file: see "What a page loads"
  tritone.defineElement() // <tritone-diagram>
</script>

<tritone-diagram>
story Hello
a(laptop)[You]
</tritone-diagram>
```

The element draws its own text, and reads an optional `model` attribute with each text it draws. This selects the
model for Mermaid text. For a story, `flat` draws a [map](language.md#the-flat-view), and for a trail, a
[chart](trail.md#two-views). The element renders into itself, with no shadow root, so the page's
[theme properties](#theming) reach it. This is the bridge to React, Vue, Svelte and the rest for a diagram
with the player's own controls: they all render custom elements. The element hands its page no handle: a page
that draws controls of its own calls `mount`, as [a toolbar of its own](#a-toolbar-of-its-own) shows.

The element follows what a framework does with it:

- **A text that comes later.** An element in the page with no text yet, as Angular makes one under an `@if` and
  writes its text after, shows nothing and draws the text when it comes. In a page that streams in, it draws once
  the whole text is there.
- **A text written again.** A text written into the element over its diagram, as React and Vue write one, or into
  the text the element read, as Svelte and Angular do, is drawn as
  [another text in the element](#another-text-in-the-element) is drawn by `mount`: on the step and the view of the
  diagram before it, so an edit keeps the reader where they were. The same text written back, as a page hydrated
  after the element drew writes it, is drawn again on the same step. Another diagram, to open on its first step,
  goes in an element of its own, as one a new `key` makes in React.
- **A mistake.** A text with a mistake writes its message in place of the diagram, and the diagram before it goes,
  as on a first draw. The message stays, moved or put back, until a new text is written.
- **A move.** Taken out and put back in one go, as React moves an element among its siblings or Astro keeps one
  across pages with `transition:persist`, the element keeps its player and the step it is on. A diagram still
  loading goes on.
- **Taken away.** Still out of the page once the script that took it out has run, the element lets its player go,
  as [`destroy()`](#letting-a-diagram-go) of a handle does, and holds again what the page put in it. It keeps the
  step and the view, and draws on them if it is put back. A diagram the page drew in the element with
  [`mount`](#5-api) stays as it is.

`model` changed alone draws nothing: it is read with the next text.

`tritone.run()` does the same for existing markup, the way Mermaid does: every `<pre class="tritone">` becomes a
diagram, and `data-model` picks the model. It draws each element once, with the text it has when it runs. Called
again, as a router calls it once it shows another page, it draws the elements it has not drawn yet, and first lets
go the diagrams whose element left the page: each element holds its text again, so a page shown again is drawn
again. The page `/inline.html` of the live editor shows both.

## 5. API

Everything is exported from `src/index.ts` of the package.

| Function | Does |
| --- | --- |
| `detect(text)` | Returns the diagram type that will draw the text: `story`, `trail`, `graph`, or a registered one |
| `render(text, options)` | Returns `{ svg, type }`. The SVG needs no script. Stories and trails render without a DOM or Mermaid. They play every step in a loop, or show one still step with `step` (counted from 0). Use `paper: false` to leave out their paper. For Mermaid text Tritone first fetches [what draws it](#what-a-page-loads) |
| `mount(element, text, options)` | Replaces the diagram when the new text draws. If Tritone rejects the text or its layout, the call throws and the previous diagram still answers the reader. A superseded call can resolve to `undefined`. Otherwise it resolves to the [handle](#what-a-handle-can-do) of the player it drew, whose `destroy()` [lets the diagram go](#letting-a-diagram-go) and whose `subscribe` lets the page [follow it](#following-a-player). For Mermaid text Tritone first fetches [what draws it](#what-a-page-loads). Handed no element, as a ref a framework has not filled yet or a selector, it throws a `TypeError` that says so, and draws nothing |
| `isHandle(value)`, `hasSteps(value)`, `hasSelection(value)`, `hasCanvas(value)`, `hasChoices(value)`, `hasPositions(value)` | Say what a handle `mount` gave can do, each apart from the others: see [what a handle can do](#what-a-handle-can-do) |
| `arrange(text, moved)` | Returns the text with the `detail` of a `tritone:move` event written into it. In a story it edits the actors' `at` clauses and keeps every other character. For Mermaid text it throws if the model name is invalid or a coordinate is not a finite number between −1,000,000 and 1,000,000. It rewrites Mermaid [position comments](graph.md#moved-nodes) at the end, trimming whitespace from the end of the remaining text and adding a final LF |
| `run({ querySelector })` | Mounts every matching element it has not mounted yet. First it lets go the diagrams it drew whose element left the page, and gives each element back its text. Default selector: `.tritone` |
| `defineElement(name)` | Defines the [custom element](#4-custom-element). Default name: `tritone-diagram` |
| `initialize({ mermaid, model })` | Passes the Mermaid object, if it is not a global, and the default model |
| `pack(text)`, `unpack(source)` | Turn a diagram text into the `<source>` of an address, and back. `pack` gives a promise of the shortest: `~` and the text deflated, or base64 when that is no shorter, as for a text of a few words. `unpack` gives a promise of the text of a source in any of its three forms, and gives up past 256,000 bytes of it, with the mistake of an address that holds no diagram: a few bytes after `~` can unpack to megabytes |
| `encode(text)`, `decode(source)` | The same at once, for a caller that cannot wait: `encode` writes base64, `decode` reads base64 and percent-encoded text alike, and its mistake for a packed source says that `unpack` reads it |
| `seal(text)`, `unseal(bytes, key)`, `kept(source)` | A text sealed to be [kept](#a-diagram-kept-sealed), and back: `seal` gives a promise of its bytes, the name they are kept under and the key that opens them; `unseal` a promise of the text, or of a mistake for the reader of the link; `kept` the name and the key of a `<source>` that names a kept diagram. They fetch nothing |
| `CARRIED` | 2,000: the longest `<source>` a link carries. Past it, the Share window of the editor keeps the diagram sealed, and its link names it |
| `registerIcons(pack)` | Adds a pack of icons, in Iconify's format, or a `prefix` and the `loader` that fetches it the first time a text names one of its icons. A story names them on its actors and its zones, a Mermaid text on its nodes and its groups, and `render` and `mount` find them before they draw: see [icon packs](plugins.md#icon-packs) |
| `modelNames()` | Returns the names a Mermaid text may be drawn in, for a page that offers the choice: the ten [models](models.md) in space in the order of their page, `planes` first, then `flat`, then the ones the page [registered](plugins.md#models), in the order they were. It answers at once and fetches no model |
| `TritoneError` | What a mistake in the text is thrown as, in a story, in a trail, or on the place of a moved node in Mermaid text: its `line`, counted from 1 as the text is written, is the line to mark |
| `registerKind`, `registerModel`, `registerDiagram` | See [plugins](plugins.md) |

Options:

| Option | For | Meaning |
| --- | --- | --- |
| `model` | All built-in types | For Mermaid text, the model that places the graph: one in space, or [`flat`](models.md#flat), a map. For a story, and for a [sequence diagram](graph.md#sequencediagram) of Mermaid, which is played as one, `flat` draws it [flat](language.md#the-flat-view), and any other its floor. For a trail, `flat` draws it as [a chart](trail.md#two-views) |
| `step` | Stories and trails | The step to open on, counted from 0, through the [flows](language.md#flows) of a story that has some. In a [trail](trail.md) 0 is its start and 1 its first milestone, and with no `step` its player opens on the milestone marked `now`. A sequence diagram of Mermaid is a story for every option of this table that is for stories |
| `canvas` | All built-in types | `true` shows the scene as a [canvas](#the-canvas) |
| `view` | All built-in types | The `view` of the [handle](#what-a-handle-can-do) of the diagram that was in the element, to open where the reader was |
| `keys` | Stories and trails | `false` leaves out the line under the player that says its keys, for a page that says them itself, or has no room for them |
| `play` | Stories and trails on a canvas | `true` starts [a film](#a-film) with Motion on and each step going on to the next by itself |
| `controls` | Stories, trails and graphs in space | `false` draws the player with no control of its own. A story and a trail have no button, no row of steps and no line of keys, for [a film only to watch](#a-film), which its page pauses with a button of its own, or for a page with [controls of its own](#steps-and-flows-of-its-own). A graph in space has no button that zooms or shows the whole drawing, for a page that [frames it](#framed-by-the-page) |
| `links` | Stories | `true` shows [every link at once](#every-link-at-once): everyone on the stage and every route in the ink, at every step. Given to `render`, the picture has it |

Two more functions have an entry of their own, so a page that only shows code does not load the rest, and a page that only shows diagrams does not load either:

```js
import { highlight } from 'tritone/highlight'

pre.innerHTML = highlight(text) // one <span class="ln"> per line, the text escaped
```

It paints story text for a `<pre>`: a class per kind of token (`k` statement, `t` title, `a` actor, `d` kind, `s`
label, `o` arrow, `n` value, `c` comment), and no colours of its own. The text of a [trail](trail.md) is painted
with the same classes, a milestone as an actor and a phase as a zone. Mermaid text gets its comments painted and
nothing else. The live editor and these pages use it.

A page where a story is written, not only read, can say when it is too large to follow:

```js
import { advise } from 'tritone/advise'

advise(text) // [] when the story reads well, otherwise one sentence for each limit it is past
advise(text, 'flat') // the same, for a story drawn flat: the model it is drawn in
```

It returns a sentence for each of three limits a story is past: more than 12 actors, more than 12 steps, more than
280 characters said in a step (see [what one story holds](language.md#what-one-story-holds)). The `==` around
[marked words](language.md#marked-words), which the player does not show, are not counted. In a story with
[flows](language.md#flows) the steps are counted in each flow, which a reader follows one at a time. The story is
still drawn: advice is for its writer, who decides. Too many actors are told apart: a map, when no step plays
anything between them; several stories on one floor, when a step starts with nobody the step before it in its flow
used, which can be told as stories of their own or as flows of one; one story with too many in it otherwise. Told that the story is drawn flat, with the model as its second argument, it speaks of
more than 12 actors as of a map: one for a wide screen, which holds up to 40, and past that a graph and its
stories. A sentence names a step by its number and a flow by its letter, and quotes nothing of the
text, so it can be shown or handed to a model as it is. Of a [trail](trail.md) it says when it has more than 12 milestones, or a card more than 4 items: it counts them
on its lines, so a mistake in one is not thrown. Any other text that is not a story gets `[]`, and a story with a
mistake throws it, as `render` does. `BEST` and `MOST`, exported beside it, are the numbers, and `WHOLE` the number
of actors past which a story with flows plays every flow on its whole map. The live editor
shows the sentences under the code, and the [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) hands them to the model in its
answer.

When two calls to `mount` overlap on the same element, only the latest may put a built-in diagram there.
An earlier call still waiting for Mermaid, a model or icons resolves to `undefined` when its work ends, even
if that work failed. Check for a handle before keeping it. Each element has its own turn. A
[registered diagram type](plugins.md#diagram-types) can make the same check before it writes.

Errors are thrown as exceptions with a readable message; `run()` and the element write that message in place of the
diagram. A mistake in the text is a `TritoneError`, which `tritone` exports: its `line`, counted from 1 as the text
is written, blank lines and front matter included, is the line a page marks, in a story, in a trail, and on the
place of a moved node in Mermaid text. What Mermaid or a model refuses is no `TritoneError`, and has no line to mark,
and neither is a saved cell of a map or of a sequence diagram refused for where it is: two on one cell, a cell of the
map that is not two whole numbers and a 0, or one that breaks a group. Its message names what to move: a node, two
nodes, a node and a group, or two groups.

### What a handle can do

`mount` resolves to the handle of the player it put in the element. Which player that is depends on more than the
type `detect` gives: a Mermaid text is a sequence diagram played as a story, a map drawn `flat`, or a graph in space.
So `tritone` exports a check for each thing a handle can do, true or false apart from the others, and a page offers
each control on its own:

| Check | True for | The handle has |
| --- | --- | --- |
| `isHandle(handle)` | Every diagram Tritone mounts: a story, a trail, and Mermaid text in any model | `view`: where the reader is looking, and in a graph in space from which angle. Hand it to the next `mount` of the element as `view`, to open there again. `destroy()`, which [lets the diagram go](#letting-a-diagram-go) when the page takes it away. `getSnapshot()` and `subscribe(listener)`, with which a page [follows the player](#following-a-player) |
| `hasSteps(handle)` | A story, on its floor or [flat](language.md#the-flat-view), a [trail](trail.md), and a [sequence diagram](graph.md#sequencediagram) of Mermaid | `step`, the step on screen counted from 0; `show(step)`, which plays that step from its start, the first for one before it and the last for one past it, and changes nothing for `NaN` or a number that is not whole; [`previous()`, `next()` and `replay()`](#steps-and-flows-of-its-own), which do what **Back**, **Next** and `R` do; `titles` and `flows`, which a page builds a menu of its own from; [`play()`, `pause()` and `stop()`](#play-pause-and-stop), which play the step, hold it and go back to the start of the first; `hold(on)`, which pauses and resumes the step and [a film](#a-film); a `getSnapshot()` that says [every field of a player of steps](#following-a-player) |
| `hasSelection(handle)` | A graph of Mermaid text, in one of the [models](models.md) in space or drawn [flat](models.md#flat) as a map. Not a [sequence diagram](graph.md#sequencediagram), which plays as a story | [`select(id)`](#a-selection-of-its-own): the node whose id is that string, lit with its links and said beside the scene, as a press on it does, or the bar at that place among the items of a model that draws bars, a number. `select()` selects none. Its snapshot says which is selected, `selected`, which a press, a key and a link of the side change too |
| `hasCanvas(handle)` | Every player drawn as [a canvas](#the-canvas), `canvas: true`: a story, a trail, a sequence diagram, the map of a graph and a graph in space | [`zoomIn()`, `zoomOut()` and `fit()`](#framed-by-the-page), which do what **Zoom in**, **Zoom out**, **Show the whole diagram** and `+`, `-`, `0` do |
| `hasChoices(handle)` | A player that offers its reader a choice: a story, a trail, a sequence diagram and the map of a graph as a canvas, and, in a page, a story of more than one step where a message travels | [`setMotion(on)`, `setBare(on)` and `setLinks(on)`](#choices-of-its-own), which do what **Motion**, the button with the eye and Escape, and the button of every link do. Its snapshot says which it offers now, `canSetMotion`, `canSetBare` and `canSetLinks`, and what each is |
| `hasPositions(handle)` | A player whose reader drags its actors to other cells: a story, on its floor or flat, a sequence diagram and the map of a graph as a canvas. Not a trail, whose stations stand where its road puts them, nor a graph in space, which has no button that puts its nodes back | [`resetPositions()`](#actors-put-back-by-the-page), which does what **Put the actors back** does: every actor back where it stood before the first drag, with the one `tritone:move` the button sends. Its snapshot says whether an actor stands elsewhere, `canResetPositions` |

```ts
import { hasCanvas, hasChoices, hasPositions, hasSelection, hasSteps, isHandle, mount } from 'tritone'

const player = await mount(element, text, { canvas: true, controls: false })
if (hasSteps(player)) player.show(2) // the third step
if (hasSelection(player)) player.select('db') // the node `db`, with its links
if (hasCanvas(player)) player.fit() // the whole drawing
if (hasChoices(player) && player.getSnapshot().canSetMotion) player.setMotion(true) // a camera follows each step
if (hasPositions(player)) player.resetPositions() // the actors back where they stood, once one was dragged
// the next text opens where the reader was
await mount(element, edited, { canvas: true, controls: false, view: isHandle(player) ? player.view : undefined })
```

TypeScript reads the same lines with no cast: each check narrows what `mount` gave, which is `unknown` until one
says what it is, and the package exports the types they narrow it to, `Handle`, `StepHandle`, `SelectionHandle`,
`CanvasHandle`, `ChoiceHandle` and `PositionHandle`, and the two of a snapshot, `StepSnapshot` and
`SelectionSnapshot`.
A graph drawn as a [map](models.md#flat) plays its one step for ever: `hasSteps` is false for it, and `hasSelection`
true, as for a graph in space.
The checks read what the player that drew the handle said of it, and nothing of its text, so what a
[diagram type](plugins.md#diagram-types) a page registered gives is none of them, even when that type takes over the
text of a story: its page knows the shape of it from that type. The commands of a handle come with their player:
a check is never true of one that does not have them.

### Steps and flows of its own

A page that mounts a story with `controls: false` draws none of the player's controls, and builds its own from the
handle. `previous()` and `next()` go one step, as **Back** and **Next** do, and their keys, `←` and `→`: at either
end they change nothing, and the drawing, its clock and a pause stay as they are. `replay()` plays the step on screen
again from its start, as `R` does. Each changes what a press would: the step, its words, its metrics, the step
marked current, the names of **Back** and **Next**, and the [snapshot](#following-a-player), once. None moves the
keyboard: it stays on the page's own button.

`titles` is the title of each step, in their order, and `flows` each flow of a story that has them, with its title,
its subtitle where it has one, and its first step among all the steps. They are the player's own: the steps of a
[trail](trail.md), from its start to its goal, and those of a [sequence diagram](graph.md#sequencediagram), a
message each. Both are plain text, so a page writes them as text, never as markup:

```js
const player = await mount(element, text, { controls: false })
for (const [i, title] of player.titles.entries()) {
  const button = row.appendChild(document.createElement('button'))
  button.textContent = title || `Step ${i + 1}` // a step written before any `step` line has no title
  button.addEventListener('click', () => player.show(i))
}
for (const { title, first } of player.flows) {
  const button = menu.appendChild(document.createElement('button'))
  button.textContent = title
  button.addEventListener('click', () => player.show(first))
}
back.addEventListener('click', () => player.previous())
next.addEventListener('click', () => player.next())
```

A story with actors alone has no step: `titles` is empty, and the player shows its one still drawing as step 0. A
trail opens on the milestone marked `now`, or on its start, which is step 0, unless the page asks for a `step`. The
[map](models.md#flat) of a graph has none of these: its one step plays for ever, and there is no other to go to.

### Play, pause and stop

A page with a transport bar of its own runs the step on screen with three commands, each of which changes what the
player's own button that runs the step would say, and the [snapshot](#following-a-player), once, and leaves the
keyboard on the page's button:

- `pause()` holds the step where it is: its messages, its camera and, in [a film](#a-film), the step after it, in the
  rest after a step too. It is `hold(true)`. A paused story changes nothing for a second `pause()`.
- `play()` goes on from where the step was held, to the second. Once the step has played all it has, it plays it
  again from its start, as the button does. A film that plays goes on to its next step by itself, and `play()`
  changes nothing while a step plays, nor while a film rests on a step that has played all it has: for those
  seconds the snapshot says `'ended'` with `film`, and `pause()` holds the film there.
- `stop()` ends a film, which goes on to no other step by itself, and shows the first step at its start, paused,
  until the next command: `play()` plays it from there, and **Back**, **Next** and `show()` show a step that plays.
  The first step is drawn whole at once, with no actor coming or going, and under [Motion](#motion) the camera is on
  its first shot. Where the actors stand, the text and Motion stay as they are. For a reader who asked for less
  motion the first step is drawn still, as every step is.

A step a page shows plays, after a pause and after `stop()` too, as one the reader picks does. The window holds a
film while less than half of it is in sight, and gives it back once it is: a pause and a stop are the page's, and
coming back into sight undoes neither. A film played out of sight waits there, and goes on from where it was once it
is back. Nothing starts a film again once it is stopped or taken by the reader: a page that wants it mounts the text
again with `play: true`, which gives a new handle. Here `run`, `stop` and `again` are buttons of the page:

```js
let player
// a film that rests on a step that has ended goes on by itself: it is going, and the button holds it there too
const going = () => {
  const { playback, film } = player.getSnapshot()
  return playback === 'playing' || (film && playback === 'ended')
}
const written = () => {
  run.textContent = going() ? 'Pause' : player.getSnapshot().playback === 'paused' ? 'Play' : 'Replay'
}
const start = async () => {
  const film = await mount(element, text, { canvas: true, play: true, controls: false })
  if (!film) return // a later press took the element first, and its mount gives the handle
  player = film
  written()
  player.subscribe(written)
}
await start()
run.addEventListener('click', () => (going() ? player.pause() : player.play()))
stop.addEventListener('click', () => player.stop())
again.addEventListener('click', start) // the film again, from its first step
```

A page calls these and never clicks in the scene: a click there is the reader's, and takes [a film](#a-film).

### Choices of its own

A page with buttons of its own beside a player, as a toolbar over a canvas has, sets the three choices a reader
makes on the player's own controls with its [handle](#what-a-handle-can-do), where `hasChoices(handle)` is true.
Each does what that control does, changes the [snapshot](#following-a-player) once, and leaves the keyboard on the
page's button:

- `setMotion(on)` turns [Motion](#motion) on, `true`, and the step on screen plays again from its start with the
  camera that follows it. `false` turns it off: the camera lets go, nobody stands lit, the whole drawing is back,
  and a [trail](trail.md#a-trail-as-slides) writes its step again with every card. Motion off ends [a film](#a-film)
  for good, on the step on screen. That step plays on, but where its page holds it: unlike `stop()`, the step stays.
- `setBare(on)` puts the words away, `true`, for [the scene alone](#the-scene-alone), and brings them back,
  `false`, as `Esc` does. The keyboard that was on a part of the words, as the list of the flows, goes to the
  player, and the list closes.
- `setLinks(on)` draws [every link at once](#every-link-at-once), `true`, or each as the story reaches it, `false`:
  the step on screen plays again from its start over them, as after a press.

Each changes nothing where the player does not offer that choice now, for the value it has already, which leaves
the clock and the view as they are, and for a value that is not `true` or `false`. The snapshot says which it
offers, `canSetMotion`, `canSetBare` and `canSetLinks`, and what each is, `motion`, `bare` and `links`, so a page
draws only the buttons that do something, each pressed or not:

| Choice | Offered by |
| --- | --- |
| Motion | A story, a trail and a sequence diagram as a canvas, while the reader has not asked for less motion: never for a reader who asked for it, nor on the map of a graph, which has no step to follow |
| The scene alone | A story, a trail, a sequence diagram and the map of a graph as a canvas |
| Every link at once | A story of more than one step where a message travels, in a page or as a canvas. Not a trail, whose road is its one link, nor the map of a graph, which draws every link always |

```js
const player = await mount(element, text, { canvas: true, controls: false })
const draw = () => {
  const { motion, canSetMotion, bare, canSetBare } = player.getSnapshot()
  film.hidden = !canSetMotion
  film.setAttribute('aria-pressed', String(motion))
  alone.hidden = !canSetBare
  alone.setAttribute('aria-pressed', String(bare))
}
if (hasChoices(player)) {
  draw()
  player.subscribe(draw)
  film.addEventListener('click', () => player.setMotion(!player.getSnapshot().motion))
  alone.addEventListener('click', () => player.setBare(!player.getSnapshot().bare))
}
```

A choice a page sets stays with the element, as one the reader made does: the story mounted there next has it, and
another element has its own. `controls: false` and the scene alone are two things: the first draws no control,
the second puts the words away, and a page may ask for both.

### A selection of its own

A page that lists the nodes of a graph of Mermaid text beside it, as a sidebar does, keeps its list and the graph
on the same node with the [handle](#what-a-handle-can-do), where `hasSelection(handle)` is true: a graph in space
and its [map](graph.md#drawn-flat) alike, so the list holds while the reader goes from one model to the other.

- `select(id)` selects the node whose id is that string, `'0'` among them, as a press on it does: it is lit with its
  links, it says it is pressed, and the side says it. A number is the place of a bar among the items of a model that
  draws bars, as [`matrix`](models.md#matrix) does. `select()` and `select(null)` select none.
- An id no node has, a number that is no bar (a map draws none) and the node already selected change nothing: the
  side is not written again, and no listener is called.
- The keyboard stays on the page's control, and nothing moves: the text, where the nodes stand and the view stay as
  they are, and no `tritone:move` is sent.
- The [snapshot](#following-a-player) says what is selected, `selected`: the id, the place of a bar, or `null`. A
  press, `Enter` and `Space`, `Esc`, a link of the side and `select` change it alike, and the listeners hear of it
  once; a pointer that hovers and a drag do not.

```js
const player = await mount(element, text, { canvas: true, model })
if (hasSelection(player)) {
  const mark = () => {
    const { selected } = player.getSnapshot()
    for (const row of list.querySelectorAll('button[data-node]'))
      row.setAttribute('aria-pressed', String(row.dataset.node === selected))
  }
  mark()
  player.subscribe(mark)
  list.addEventListener('click', (event) => {
    const row = event.target.closest('button[data-node]')
    if (row) player.select(row.dataset.node === player.getSnapshot().selected ? null : row.dataset.node)
  })
}
```

A page that mounts the text again, in another model, selects the node again with the new handle: a selection is
the player's, and is not kept with the element. A [sequence diagram](graph.md#sequencediagram) plays as a story, and
has no node to select. [Selection](graph.md#selection) says what a graph does with a node selected.

### Actors put back by the page

A reader who dragged actors of a story to other cells puts every one back with **Put the actors back**, which a
page that draws controls of its own, `controls: false`, hides with the rest. Such a page offers its own with the
[handle](#what-a-handle-can-do), where `hasPositions(handle)` is true: a story, on its floor or flat, a
[sequence diagram](graph.md#sequencediagram) and the [map](graph.md#drawn-flat) of a graph, as a canvas.

- `resetPositions()` is the button's own function: every actor goes back where it stood before the first drag, in
  its cell of the text, and an actor the text gives no cell to where the layout puts it. The element is sent the one
  [`tritone:move`](#the-canvas) the button sends, with no `id`, the model, and `[]` for an actor with no cell of its
  own, so the page writes it back with `arrange` as after a drag, and gets its text back to the byte.
- The [snapshot](#following-a-player) says when there is something to put back: `canResetPositions` is `true` once
  a drag is let go, and `false` once every actor is back. A drag the browser takes from the reader moves nothing,
  and changes nothing of it.
- With every actor home, and while the reader holds one, `resetPositions()` changes nothing and sends nothing.
- The step on screen stays, and plays again from its start with the actors in their places, as after a drag: a
  pause is lifted, as by any step shown. The keyboard stays where it is, and so does the part of the drawing the
  reader zoomed to, which under [Motion](#motion) the camera takes again, as at any step: unlike `fit()` it leaves
  the view to the reader, and unlike `stop()` it leaves the step and a film.
- The player remembers where the actors stood across every mount of the text `arrange` gave in the element, so a
  page that writes each move and mounts the text again puts them back where the writer had them. A text changed in
  any other way starts from the places it says. The handle a later mount replaced, and one let go, put back nothing
  of what came after.

```js
let text = source
let player
const offer = () => {
  const can = hasPositions(player) && player.getSnapshot().canResetPositions
  reset.setAttribute('aria-disabled', String(!can))
}
async function draw() {
  const step = hasSteps(player) ? player.step : 0
  player = (await mount(element, text, { canvas: true, controls: false, step })) ?? player
  offer()
  if (hasPositions(player)) player.subscribe(offer)
}
element.addEventListener('tritone:move', (event) => {
  text = arrange(text, event.detail)
  draw()
})
// with no actor elsewhere it does nothing, so the button can stay where the keyboard is
reset.addEventListener('click', () => {
  if (hasPositions(player)) player.resetPositions()
})
await draw()
```

The button of the page says it has nothing to do with `aria-disabled`, not `disabled`: a button that is disabled
while it has the keyboard drops it to the page, the moment the actors are back.

### Letting a diagram go

A page that takes a diagram away, as a route that changes, a dialog that closes or a component that goes, calls
`destroy()` of its handle. Everything the player started ends: its listeners, the frame it waits for, the timer of
[a film](#a-film), what watches its size and whether it is in sight, and what listens for the reader's setting of
motion. Its markup goes, and the element is as the page had it: its own attributes and classes, a class of
Tritone's it gave before the first mount, as `tritone-motion`, and its own `role`, `aria-label` and `tabindex`, or
none. What the reader chose in the player, as [the scene alone](#the-scene-alone), goes with it. So does a focus
that was in the diagram: the page puts it where the reader goes on.

`<tritone-diagram>` lets its diagram go by itself once it is out of the page, and `run()` lets go the diagrams
whose element left the page the next time it runs: see [the custom element](#4-custom-element). A diagram a page
drew with `mount` is the page's to let go, in an element of theirs too.

Only the handle that holds the element lets it go. Once a later `mount` drew in the element, the handle before it
lets nothing go: what the diagram after it drew, its focus and its listeners are left alone. A second `destroy()`
does nothing either. Every command of a handle let go or replaced does nothing, and its `view` still says where the
reader was.

To show another text in the element, mount it over the last one, with no `destroy()` first: the reader's choices
stay with the element, and `view` opens the new diagram where the reader was. A text that is wrong draws nothing,
and the diagram before it stays, with its handle, which still lets it go.

A page can be done with the element before `mount` resolves: a component taken away while Mermaid, a model or icons
are fetched. The mount still draws once they come, so the page lets go the handle it gets late. A mount a later one
overtook resolves to `undefined`, and has nothing to let go. In React, each text is drawn over the last, and the
diagram goes with the component:

```jsx
import { useEffect, useRef, useState } from 'react'
import { isHandle, mount } from 'tritone'

export function Diagram({ text }) {
  const element = useRef(null)
  const player = useRef(undefined)
  const gone = useRef(false)
  const [mistake, setMistake] = useState('')

  useEffect(() => {
    mount(element.current, text, { canvas: true, view: player.current?.view }).then(
      (handle) => {
        if (!isHandle(handle)) return // a later text took the element first
        if (gone.current) handle.destroy() // the component went before the mount resolved
        else player.current = handle
        setMistake('')
      },
      (error) => setMistake(error.message), // the diagram before it stays, with its handle
    )
  }, [text])

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      player.current?.destroy()
    }
  }, [])

  return (
    <figure>
      <div ref={element} />
      {mistake && <figcaption>{mistake}</figcaption>}
    </figure>
  )
}
```

A [diagram type](plugins.md#diagram-types) a page registered gives a handle of its own, which has a `destroy` only
if that type wrote one.

### Following a player

A page that draws controls of its own shows the player's state beside them: the step, whether Back and Next can go,
whether the step plays. `getSnapshot()` of the handle says it, and `subscribe(listener)` calls the listener after
each change, whatever made it: a key, a button of the player, a command of the page, a film that goes on by itself,
a step that ends, the reader's setting of motion.

```js
const player = await mount(element, text, { canvas: true, controls: false })
const draw = () => {
  const { step, steps, hasPrevious, hasNext, playback } = player.getSnapshot()
  counter.textContent = `${step + 1} of ${steps}`
  // a button with nothing to do says so, and keeps the keyboard, which a disabled one would drop to the page
  back.setAttribute('aria-disabled', String(!hasPrevious))
  next.setAttribute('aria-disabled', String(!hasNext))
  run.textContent = { playing: 'Pause', paused: 'Play', ended: 'Replay' }[playback]
}
draw() // the first read: a listener hears only of what changes after it came
const unsubscribe = player.subscribe(draw)
// when the toolbar leaves the page
unsubscribe()
```

A read gives the same frozen object as long as nothing in it changed, so a page compares two reads with `===`, and
both functions work passed on alone, with no `bind`, as a store of React takes them:

```jsx
import { useSyncExternalStore } from 'react'

function Counter({ player }) {
  const { step, steps, playback } = useSyncExternalStore(player.subscribe, player.getSnapshot)
  // no live region: the player says the words of each step to a screen reader itself
  return <p>Step {step + 1} of {steps}, {playback}</p>
}
```

What a handle says depends on its player, as [what it can do](#what-a-handle-can-do) does:

| Field | A player of steps | The map of a graph | A graph in space |
| --- | --- | --- | --- |
| `step`, `steps` | The step on screen, counted from 0, and how many there are: 0 for a story with actors alone, whose one still drawing is step 0 | 0 and 1: its one step | Not there |
| `hasPrevious`, `hasNext` | Whether a step comes before the one on screen, which Back goes to, and after it, which Next goes to | `false` | Not there |
| `playback` | `'playing'`; `'paused'`, by the reader, by the page with `pause()`, `hold(true)` or `stop()`, or as a film out of sight; `'ended'`, once the step has played all it has, where Play shows it again. [A film](#a-film) says `'ended'` too while it rests on a step, before it goes on by itself: `film` tells the two apart, `pause()` holds it there and `play()` changes nothing. A step drawn still for a reader who asked for less motion has ended, until the page pauses, holds or stops it: `'paused'` there too | `'playing'` or `'paused'`, and `'ended'` for a reader who asked for less motion, where nothing moves | Not there |
| `film` | Whether the story goes on to the next step by itself: [a film](#a-film), until the reader takes it, the page stops it or turns Motion off, and not while the reader asks for less motion | `false` | Not there |
| `motion` | Whether [Motion](#motion) is on | `false` | Not there |
| `canSetMotion` | Whether the player offers Motion, which [`setMotion`](#choices-of-its-own) turns on and off: in a canvas, while the reader has not asked for less motion | `false` | Not there |
| `reducedMotion` | Whether the reader asked their system for less motion: nothing moves, and Motion is not offered | The same | Not there |
| `bare` | Whether the scene is [alone](#the-scene-alone) | The same | Not there |
| `canSetBare` | Whether the player offers the scene alone, which `setBare` puts away and brings back: in a canvas | The same | Not there |
| `links` | Whether [every link](#every-link-at-once) is drawn at once | `true` | Not there |
| `canSetLinks` | Whether the player offers every link at once, which `setLinks` turns on and off: in a story of more than one step where a message travels, which a trail is not | `false` | Not there |
| `canResetPositions` | Whether an actor stands elsewhere than before the reader dragged the first, which [`resetPositions`](#actors-put-back-by-the-page) puts back: in a canvas, once a drag is let go. `false` in a page and on a trail, where nothing is dragged | The same, for its nodes | Not there |
| `selected` | Not there | The id of the node selected, or `null` | The id of the node selected, the place of the bar selected, a number, or `null`: see [a selection of its own](#a-selection-of-its-own) |

A listener is called once the turn of a change is over, and reads `getSnapshot()` then: what one press, key or
command changes together, as Motion turned on, which plays the step again, is one call. None comes while nothing
changes, and none for a frame: the end of a step is heard when the player itself sees it, which is when its button
of Play changes. A change the page makes, as `show(2)`, is read at once, and heard once the turn is over. A listener
that throws is reported, as an error the page did not catch, and the others are called all the same.

`subscribe` gives back the function that ends that listener, which does nothing when called again. A later `mount`
in the element and `destroy()` end every listener of the handle before them: a page that mounts again subscribes to
the new handle. A handle that ended takes no listener, and its `getSnapshot()` says what the player said last.

In TypeScript `getSnapshot()` of a `Handle` gives a `Snapshot`, any field of which may be missing, and `hasSteps`
narrows it to a `StepSnapshot`, which has every one. `hasSelection` narrows it to one that says `selected`, a
`SelectionSnapshot`, which is all a graph in space says. Where the reader moved an actor or a node is not in a
snapshot, only whether an actor stands elsewhere, `canResetPositions`: [`tritone:move`](#the-canvas) tells where, for
`arrange`. A [diagram type](plugins.md#diagram-types) a page registered has the two functions only if that type
wrote them.

## A toolbar of its own

A page that draws the controls of a diagram itself, a toolbar over a canvas, a transport bar under a film, a
component of React, mounts the diagram with `mount` and keeps the handle it gives. The other ways to embed are for
something else:

| Way | For | What the page has of the player |
| --- | --- | --- |
| [`mount`](#5-api) | A page that holds the player: controls of its own, a state it shows, the diagram let go when the page is done with it | The [handle](#what-a-handle-can-do): its commands, `getSnapshot()` and `subscribe` |
| [`<tritone-diagram>`](#4-custom-element) | A diagram in the flow of a page, with the player's own controls, in plain HTML or in any framework | Nothing: the element hands its page no handle. `mount` in the same element gives one |
| [An iframe](#1-iframe) | A diagram on a host, apart from the page | Messages, and only those: `{ hold: true }` and `{ hold: false }` for [a film only to watch](#a-film), and the answer to `tritone:theme?`, the [theme](#1-iframe) it asks for. No handle crosses a frame, nor any of its methods |
| [`render`](#5-api) | A picture: a file, an image, a page with no script | Nothing: the SVG plays by itself, with no player |

A command of the handle does what a control of the player does, and the page draws its controls from what the
player says: no markup of the player read, no click sent into its scene, no timer that asks it again.

### What each diagram offers

What a toolbar can offer depends on the player `mount` drew, which a check of the handle says:

| Diagram | `hasSteps` | `hasCanvas` | `hasChoices` | `hasPositions` | `hasSelection` |
| --- | --- | --- | --- | --- | --- |
| A [story](language.md), on its floor or flat | Yes | As a canvas | As a canvas, and in a page every link at once | As a canvas | No |
| A [trail](trail.md) | Yes | As a canvas | As a canvas | No | No |
| A [sequence diagram](graph.md#sequencediagram) of Mermaid | Yes | As a canvas | As a canvas, and in a page every link at once | As a canvas | No |
| The [map](models.md#flat) of a graph | No: its one step plays for ever | As a canvas | As a canvas | As a canvas | Yes |
| A graph in [space](models.md) | No | As a canvas | No | No | Yes |
| A [diagram type](plugins.md#diagram-types) a page registered | No | No | No | No | No |

`isHandle` is true of every one but the last, whose page knows its handle from that type. Each check has its
example: [steps and flows](#steps-and-flows-of-its-own) and [play, pause and stop](#play-pause-and-stop) for
`hasSteps`, [framed by the page](#framed-by-the-page) for `hasCanvas`, [choices of its own](#choices-of-its-own)
for `hasChoices`, [actors put back by the page](#actors-put-back-by-the-page) for `hasPositions`, and
[a selection of its own](#a-selection-of-its-own) for `hasSelection`. A trail is made to be presented:
[present it](trail.md#present-it) says what a speaker does, and Motion makes each step
[a slide](trail.md#a-trail-as-slides). Where a check is true, the snapshot says what has something to do now:
`hasPrevious` and `hasNext`, `canSetMotion`, `canSetBare` and `canSetLinks`, `canResetPositions`.

### In a page

A story of three steps, as a film with a toolbar under it:

```html
<div id="diagram" style="height: 420px"></div>
<div role="group" aria-label="Steps of the diagram">
  <button type="button" id="back">Back</button>
  <button type="button" id="run">Pause</button>
  <button type="button" id="replay">Replay</button>
  <button type="button" id="next">Next</button>
  <button type="button" id="stop">Stop</button>
  <span id="count"></span>
</div>
```

```js
import { hasSteps, mount } from 'tritone'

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

const [back, run, replay, next, stop, count] = ['back', 'run', 'replay', 'next', 'stop', 'count'].map((id) =>
  document.getElementById(id),
)
// a film: Motion on, and each step goes on to the next by itself, until the reader takes it
const player = await mount(document.getElementById('diagram'), text, { canvas: true, play: true, controls: false })

if (hasSteps(player)) {
  // a film that rests on a step that has ended goes on by itself: it is going, and Pause holds it there too
  const going = () => {
    const { playback, film } = player.getSnapshot()
    return playback === 'playing' || (film && playback === 'ended')
  }
  const draw = () => {
    const { step, steps, hasPrevious, hasNext, reducedMotion } = player.getSnapshot()
    count.textContent = `Step ${step + 1} of ${steps}`
    run.textContent = going() ? 'Pause' : 'Play'
    // a button with nothing to do says so, and keeps the keyboard, which a disabled one would drop to the page
    back.setAttribute('aria-disabled', String(!hasPrevious))
    next.setAttribute('aria-disabled', String(!hasNext))
    // for a reader who asked for less motion every step is drawn still: there is nothing to play
    run.setAttribute('aria-disabled', String(reducedMotion))
    replay.setAttribute('aria-disabled', String(reducedMotion))
  }
  draw() // the first read: a listener hears only of what changes after it came
  player.subscribe(draw)
  back.addEventListener('click', () => player.previous())
  next.addEventListener('click', () => player.next())
  run.addEventListener('click', () => {
    if (player.getSnapshot().reducedMotion) return
    if (going()) player.pause()
    else player.play()
  })
  replay.addEventListener('click', () => player.getSnapshot().reducedMotion || player.replay())
  stop.addEventListener('click', () => player.stop())
}
```

The count and the buttons are drawn from the snapshot after each change, whatever made it, so they follow the
reader as well as the page. With `controls: false` the scene keeps the keys of the player: there `←` and `→`
change the step, `Space` pauses it and plays it on, or plays it again once it has ended, and `R` plays it again,
and the count says so. The film is the page's: nothing the reader does takes it, and while it plays its scene
leaves the wheel and a finger to the page, as a picture does. **Pause** holds it, in its rest after a step too,
when the snapshot says `'ended'` and `film`; **Stop** ends it, and **Next** or `→` shows the next step, from which
it goes on.

- Each control is a `button` with its name in words, and one drawn as an icon has an `aria-label`. The group says
  what they are for.
- A button with nothing to do says `aria-disabled="true"` and keeps the keyboard: one that is `disabled` while it
  has it drops it to the page, the moment **Next** reaches the last step. No command moves the keyboard either: it
  stays on the page's button, and a reader who wants the scene goes there with `Tab`.
- The count is no live region: the player says the words of each step to a screen reader as it shows them, and
  the count would say the step a second time.
- For a reader who asked for less motion, `reducedMotion`, every step is drawn still: **Play** and **Replay** have
  nothing to do, Motion is not offered, and a film mounted then is the step it opens on.
- A title of `titles`, as a menu of steps shows it, is plain text: `textContent` writes it, never `innerHTML`.
- A scene its reader uses is never `inert`, which takes it from the keyboard and from a screen reader. Only
  [a film only to watch](#a-film) is, and its **Pause** stands outside it.

### Pause, stop and Motion

Five commands for what plays, each for something else:

| Command | Does |
| --- | --- |
| `play: true`, an option of `mount` | Starts [a film](#a-film): Motion on, and each step goes on to the next by itself. With the player's own controls the reader's first press takes it, and it stays on its step; with `controls: false` it is the page's, and nothing the reader does takes it. `film` of the snapshot says whether it goes on |
| `pause()` | Holds the step where it is, and a film with it, in its rest after a step too. `play()` goes on from there, to the second |
| `replay()` | Plays the step on screen again from its start, as `R` does. A film goes on from it |
| `stop()` | Ends a film for good, and shows the first step at its start, held. Only a new `mount` with `play: true` starts another |
| `setMotion(false)` | Ends a film as well, but on the step on screen, which plays on unless its page holds it: the camera lets go, and the whole drawing is back. Where `canSetMotion` is true |

### Another text in the element

A page shows another text over the last one, in the same element, with no `destroy()` first: the reader's
choices stay with the element. What it hands `mount` with the text depends on what the text is:

- **The same diagram, written again**: an edit, or a [move](#a-move-kept-in-the-text) written back with
  `arrange`. Hand it the `step` and the `view` of the handle before it, so the reader stays on the step and on the
  part of the drawing they were on. A step past the last of the new text opens on its last.
- **Another diagram**, the next of a guide: hand it neither. It opens as its first reader sees it, on its first
  step, or on the milestone marked `now` of a trail, with the whole drawing in sight.

When two calls overlap on the element, only the latest draws, and the one before resolves to `undefined`: keep a
handle once `isHandle` says it is one. A text with a mistake throws, and the diagram before it stays, with its
handle and the toolbar on it. A move belongs to the text that drew the diagram the reader moved, never to one that
has not drawn yet: see [a move kept in the text](#a-move-kept-in-the-text).

### In React

React stays in the page's app: the component is TypeScript over the public entry of the package, which has no
entry for React and needs none.

```tsx
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { type Handle, hasChoices, hasSteps, isHandle, mount } from 'tritone'

// what the toolbar reads while no player of steps is there: a store that never changes
const none = () => () => {}
const nothing = () => undefined

export function Diagram({ text, play = false }: { text: string; play?: boolean }) {
  const scene = useRef<HTMLDivElement>(null)
  const kept = useRef<Handle | undefined>(undefined) // the player in the element, for the next text and for the end
  const gone = useRef(false)
  const [player, setPlayer] = useState<Handle>()
  const [mistake, setMistake] = useState('')
  const steps = hasSteps(player) ? player : undefined
  const shown = useSyncExternalStore(steps?.subscribe ?? none, steps?.getSnapshot ?? nothing, nothing)

  useEffect(() => {
    const element = scene.current
    if (!element) return
    const before = kept.current
    // the same diagram written again: the reader stays on their step and on the part of the drawing they were on
    const step = hasSteps(before) ? before.step : undefined
    mount(element, text, { canvas: true, controls: false, play, step, view: before?.view }).then(
      (handle) => {
        if (!isHandle(handle)) return // a later text took the element first, and its mount gives the handle
        if (gone.current) return handle.destroy() // the component went while the diagram was drawn
        kept.current = handle
        setPlayer(handle)
        setMistake('')
      },
      // the diagram before it stays in the element, with its handle and its toolbar
      (error: unknown) => setMistake(error instanceof Error ? error.message : String(error)),
    )
  }, [text, play])

  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      kept.current?.destroy()
      kept.current = undefined
    }
  }, [])

  // a film that rests on a step that has ended goes on by itself: it is going, and Pause holds it there too
  const going = shown?.playback === 'playing' || (shown?.film && shown.playback === 'ended')
  const run = () => {
    if (!steps || !shown || shown.reducedMotion) return
    if (going) steps.pause()
    else steps.play()
  }
  return (
    <figure>
      {/* the element Tritone fills: React puts nothing in it */}
      <div ref={scene} style={{ height: 420 }} />
      <div role="group" aria-label="Steps of the diagram">
        <button type="button" aria-disabled={!shown?.hasPrevious} onClick={() => steps?.previous()}>
          Back
        </button>
        <button type="button" aria-disabled={!shown || shown.reducedMotion} onClick={run}>
          {going ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          aria-disabled={!shown || shown.reducedMotion}
          onClick={() => shown?.reducedMotion || steps?.replay()}
        >
          Replay
        </button>
        <button type="button" aria-disabled={!shown?.hasNext} onClick={() => steps?.next()}>
          Next
        </button>
        <button type="button" aria-disabled={!steps} onClick={() => steps?.stop()}>
          Stop
        </button>
        <button
          type="button"
          aria-pressed={shown?.motion ?? false}
          aria-disabled={!shown?.canSetMotion}
          onClick={() => hasChoices(steps) && shown?.canSetMotion && steps.setMotion(!shown.motion)}
        >
          Motion
        </button>
        {shown && (
          <span>
            Step {shown.step + 1} of {shown.steps}
          </span>
        )}
      </div>
      {mistake && <figcaption>{mistake}</figcaption>}
    </figure>
  )
}
```

```tsx
// `signIn` is the text of the story of the page above
export const Page = () => (
  <>
    <Diagram text={signIn} />
    <Diagram text={signIn} play />
  </>
)
```

In the first, `→` in the scene and **Next** of the toolbar change the same count. The second is a film, which goes
on by itself until **Pause** holds it, from outside the diagram. A page that shows another diagram in the same
place gives the component another `key`, `<Diagram key={name} text={stories[name]} />`: React makes another
component, which opens the diagram as its first reader sees it, and lets the last one go.

- **The element Tritone fills is React's in name only.** React renders the `div` and never anything in it; the
  toolbar is beside it, so React never writes over the player, and the player never over a button.
- **The effect runs in the browser alone.** On a server the component renders its toolbar with nothing to say, and
  `nothing` is also what it reads as the page hydrates.
- **`useSyncExternalStore` takes `subscribe` and `getSnapshot` of the handle as they are.** A read gives the same
  frozen object while nothing changes, so React draws again only after a change, and before a player of steps is
  there it reads a store that never changes.
- **Strict Mode** mounts the component in development, takes it away and gives it back. The two mounts overlap on
  the element: the first resolves to `undefined`, and `gone` is false again for the second.
- **A text that changes** is mounted over the last with its step and its view, as an edit is. A mistake leaves the
  diagram before it, and the toolbar on it.
- **A mount that resolves after the component went** lets its diagram go, and the component that goes lets go the
  one it had: the timer of a film, the listeners and what watches the size of the scene end with it.

## What a page loads

The package has five entries of code, and each carries what it needs and nothing else. The weights are minified and
compressed with gzip, measured in December 2026; a test holds every one of them to a budget.

| Entry | Holds | Weight |
| --- | --- | --- |
| `tritone` | The [API](#5-api), and all a story needs | 46.3 kB |
| `tritone/highlight` | `highlight` | 0.8 kB |
| `tritone/advise` | `advise`, and the numbers it advises with: the story parser, which asks the layout where the actors of a zone stand, and its limits | 6.1 kB |
| `tritone/markdown-it` | The [Markdown plugin](#2-markdown-plugin) | 0.6 kB |
| `tritone/server` | `handleSvg` draws a [Markdown image](#3-markdown-image) of a story or a [trail](trail.md). `iconsOf` returns packs holding just the [icons](plugins.md#icon-packs) it names. `handleStore` serves [diagrams kept sealed](#a-diagram-kept-sealed) | 25.5 kB |

If `detect(text)` returns `graph`, load [Mermaid](graph.md) before calling `render` or `mount`. The page supplies
Mermaid. Tritone fetches its own drawing code with `import()` as it needs it.

- A graph in space needs the graph pipeline once, 16.2 kB, and the model the text is drawn in, 0.8 to 1.5 kB
  for a built-in model. A model added with [`registerModel`](plugins.md#models) is there from the start.
- A graph drawn as a map uses the graph pipeline and the [flat view](language.md#the-flat-view) of a story.
  Tritone fetches that view the first time a story or a graph is asked for flat, 5.2 kB.
- A [sequence diagram](graph.md#sequencediagram) uses the graph pipeline and is drawn as a story is: on its floor,
  or with the flat view when it is asked flat. The model it is asked in is fetched too, though none draws it.
- Stories and [trails](trail.md) need neither Mermaid nor the graph pipeline. Tritone fetches the trail pipeline
  at the first trail, 10.4 kB. It draws both the road and the flat chart.

`tritone/server` also fetches the trail pipeline at the first trail and the flat view of a story at the first
flat story. `detect`, `arrange`, `encode` and `decode` answer at once and fetch nothing.

The packs of the [kit of icons](icons.md) are entries too, `tritone/icons/general`, `tritone/icons/tech` and
`tritone/icons/k8s`, a pack each, 10.6 kB (`k8s`) to 61.8 kB (`tech`). `tritone` registers none: a page that
registers one behind a loader fetches it the first time a text names one of its icons, and one that registers none
pays nothing for them.

A bundler that splits code, as Vite, Rollup, webpack, esbuild and Bun do, turns each of those fetches into a file
of its own: the weights above are what a page of such a project loads.

For a page with no bundler, the package holds the library as one file, `dist/tritone.js`, with every part inside
it: 78.9 kB, one request, and nothing fetched later. It is the simplest to copy and the quickest to start. In a
checkout of the source, `pnpm run build` writes the same file, with the Bun the checkout installs:

```bash
pnpm exec bun build src/index.ts --outfile dist/tritone.js --target browser --minify
```

To have the parts as files that are fetched when a text needs them, a page imports the entry of the package
itself, `dist/index.js`. Copy the whole folder `dist` next to the page, not that file alone: the files ask for
each other by name. They are the five entries built together, so that what two of them hold is one file, and a
pack registered with `tritone` is the one `tritone/server` draws with. A page of stories then fetches 10 of them,
49.8 kB in all, and a first graph adds the pipeline and one model. All but the entry are asked for only once it
has arrived, so the first story is drawn one round trip later than from the one file: fewer bytes, for a slower
start.

The package carries the declarations of every entry for TypeScript, `dist/<entry>.d.ts`, the packs of icons as
JSON with the notices of their licences beside them, in `dist/icons`, and these pages, in `docs`.

## How a story fits its element

The player of a story follows the width of its own element, not of the window: in a narrow column of a wide page
it is a narrow player.

| Width of the element | Layout |
| --- | --- |
| Under 720px | One column, in the order a reader needs: the controls of the scene, at the right, then title, metrics, the legend in one or two columns, the scene, **Back** and **Next** with the steps as a line between them, then the narration |
| From 720px | The narration stands beside the scene, in a column 200 to 380px wide, with metrics above it and the legend below it. The scene spans both the narration and the legend. The controls stay in the top right corner. **Back** and **Next** are under both, in the middle of the player, with the steps as a line between them |
| From 1230px | The title is level with the controls, beside them: the column they stand over is by then as wide as their row. Under that width the title starts a row lower |

The controls are round buttons with a sign on them. Each says what it does to a screen reader, and to a pointer that
waits on it: [Motion](#motion), [the scene alone](#the-scene-alone), the whole diagram and, once an actor was
dragged, put the actors back, in a [canvas](#the-canvas); and one that runs the step: it pauses it, with what grows,
shrinks or goes into its tip between two steps and the labels that glide, come or go, plays it on, and once the step
has played all it has, plays it again, and its sign and its name say which a press does. They are one row, the first
thing in the player, in its top right corner, and they stay there whatever else is shown: a press on the one that
puts the words away moves none of them, and the pointer is still on it. A frame narrower than a phone has the room
for all of them. In a canvas the two that zoom, **−** and **+**, stand apart and low, as on a map, at the right edge
the controls end at: on the line of **Back** and **Next**, at its end, from 720px, and over the bottom of the scene
in a narrower player or one with no **Back** and **Next**. With the legend beside the scene and no
**Back** or **Next**, they stay in the corner of the scene, clear of the legend. They are there for a pointer that hovers: on a touch
screen a pinch zooms, and they are not shown. **Back** and **Next** are the two larger ones, 34px wide and 44px
where the pointer is a finger, at the two ends of the row of steps. That row is never wider than 400px, so that the
two buttons are one short move of the hand apart in a wide window too, and it stands in the middle of the player at
every width: right under the scene on a phone, where the scene and the two buttons a reader presses most are on
screen together, and under the scene and the narration in a wide window. A step of the row is a button too, and
leads to that step. It is a bar and nothing else, at every width, so the row is as low as **Back** and **Next** and
the room goes to the scene: the title of a step is the name of its button, for a screen reader and under a pointer
that waits on it, and stands beside the scene while the step is on screen. The steps behind the reader are darker,
and the step on screen is in the ink.

Where the steps do not all fit, a bar of 12 pixels each with 4 between two, the row has two levels and nothing in
it scrolls: the steps of the group the reader is in, each a bar, and for every other group one bar twice as long,
darker behind the reader and lighter ahead, named for the steps it holds, "Steps 8 to 14". A group is a run of
seven steps from the first, the number that [reads best](language.md#what-one-story-holds), or as many more as it
takes for the row to hold it: 35 steps are five groups, and the row is 4 long bars and 7 short ones, 11 in all.
Where no group fits, as for a hundred steps in a phone, the groups are as large as leaves the bars the most
room, and the bars and the room between them shrink alike. A press on a group goes to its first step, and the
group opens. So at every step something moves: the bar of the step inside its group, or the group that opens.

What a story holds changes the layout too:

- A story with no narration gives the whole width to its scene. If it has a legend, it sits above the scene.
- Read the legend down each column. Each entry has its own line, and long words wrap beside the sign.
- The narration has room for its longest step. Each metric has room for its tallest value across all flows.
  A value that takes another line leaves the legend, the narration and the drawing in place. A frame that
  follows the height of the player, as a chat's does, keeps its height from step to step. The words of the next step come in,
  in three tenths of a second, rising a little, and so does a metric that changes; in the scene a label the next
  step shows again glides to its new place, and the others come and go as fast. See
  [how a story plays](language.md#how-a-story-plays).
- A long list of steps is in groups, as above, and a word no line can hold is broken.
- The steps are numbered by the player. A title that starts with its own number is shown
  [without it](language.md#steps).
- The hint about the keys is the last line of the player. It is left out where there is no pointer that hovers,
  on a phone, and by a page that says the keys somewhere of its own or gives the room to the scene: `keys: false`,
  as the live editor and [the embed page](#1-iframe) ask.
- A [trail](trail.md) gives its scene the whole width of the player, at every width: it shows no narration and no
  metrics, which its cards say, and no legend, and from 720px its title stands beside its controls. The words of
  a step are still announced to a screen reader when it changes.

## The canvas

By default a diagram is a figure in the flow of a page: it is as wide as its element and as tall as it needs.
With `canvas: true` the scene takes the room its element has, and the reader moves around in it:

| To | Do |
| --- | --- |
| Zoom | Pinch, with two fingers on a touch screen or on a trackpad, or `Ctrl` and the wheel, on the point to look at; the **−** and **+** buttons in the bottom right corner, where a pointer hovers; `+` and `-` |
| Move the view | Drag the floor of a story; in a graph view, where a drag rotates, drag with `Shift` or the middle button. Two fingers on a touch screen take the view along as they pinch. Scroll, once the view is zoomed or moved. `Shift` and an arrow key |
| See everything again | The button with the four arrows that point out, or `0` |
| See the scene alone, in a story | The button with the eye: [the scene alone](#the-scene-alone) |
| Follow a story as a film | **Motion**: [see below](#motion) |
| See what an actor of a story is linked to | Rest a pointer on it: [an actor under the pointer](#an-actor-under-the-pointer) |
| Move an actor of a story | Drag it to another floor cell |
| Put the actors of a story back | The button with the arrow that turns back, among the controls once an actor was dragged: every actor returns to where it stood before any was dragged, and the button goes, leaving the keyboard on the player. A page with controls of its own calls [`resetPositions()`](#actors-put-back-by-the-page) |
| Move a node of a graph view | Press the node and drag it. A drag from the floor turns the scene. A drag from outside the scene leaves both the node and the view in place |

Give the element a height: a canvas fills it. The embed page and the live editor are canvases.

**Show the whole diagram** fits the drawing at the largest size the scene allows. The buttons, keys, wheel
and pinch let you zoom from one third to eight times that size. Resizing the scene, or the camera of
[Motion](#motion) on a large drawing, can leave the view beyond a limit. You can then zoom back towards the whole
drawing or press `0` to fit it again.

A story as a canvas is a floor with the drawing on it. The drawing is fitted in its scene, as in a page, but the
grid of the floor goes on to the edges of the player, under the title, the metrics, the legend, the steps and the narration,
and so does a drawing the reader has moved or zoomed. Each of those parts stands on a patch of the paper that
lets the floor through, blurred, so the words read whatever lies under them. The title of the story and the line
under it are small in a canvas, 16 and 12.5 pixels, where in a page the title is the largest text of the player,
and their patch is as wide and as tall as the words, whatever place the layout gives them: the room of a canvas
is the scene's.

The labels of a story as a canvas hold their size on the screen: their words are 11 pixels tall at least and 14
at most, whatever the width of the element and however far the reader zooms in, where those of a figure in a page
are as large as the page makes the drawing. So a story in a narrow column is read with no zoom, and zooming in to
read a label does not make the label take the room the zoom won. When their size changes the labels take their
places again, each at the nearest one clear of the shapes as large as they then are, and one that has to go around
another glides there. A label with as good a place on either side of its route, as over a route that goes straight
down a map, takes the left one at every size: the camera of Motion zooms through all of them, and never sends a
label across its route. One that ends far from its route is tied to it by a thin line, which follows it. Nothing
else is drawn again: the step goes on playing.

What runs along a route [passes under the labels](language.md#how-a-story-plays), and the patch of a label is
sheer while a dot is under it. That holds at every size: when the labels take other places, each is told again the
seconds a dot is under it where it now is, and its animation goes on from where it was.

A label is as large as that only where the drawing has room for it, which the drawing says. On the floor that is
as large as no more names stand away from their shapes than in the drawing itself, twice as large at most: a story
whose names fill the room between its actors has its labels no larger than the drawing has them, so on a phone they
are under 11 pixels, each by its shape, and a zoom brings them to a size to read. See the
[limits](language.md#limits) of the language. And it does not grow from far: once the
reader zooms out of the whole drawing, the labels are beside it what they were with the whole of it in sight, and
shrink with it. Held at 11 pixels there, over a drawing a few pixels tall, they would lie on each other and hide
what they name.

Under 4 pixels a name is a smudge that says nothing of whose it is, so a canvas leaves the names out, and with them
the slots, the screens and the lights of the shapes: from far a map is its plates, their titles, its shapes and its
routes, and the names come back as the reader zooms in. The name of the actor under the pointer is always written.
It is a class of the stage, `far`, and a rule of its stylesheet: nothing is drawn again, and a picture is the same.

A [trail](trail.md) is far sooner: its cards are part of its drawing, and where a line of one would be under 5.5
pixels nobody reads a card. From there each station shows [its sign](trail.md#from-far-a-map) in place of its
card, its number and its title in large letters, and the cards come back as the reader zooms in, or with
[Motion](#motion).

A story drawn [flat](language.md#the-flat-view) is a canvas the same way: the map is fitted in its scene and its
grid goes on to the edges of the player, Motion holds who plays at each message on it, and an actor dragged to
another cell is written as `at col,row`, `col` to the right and `row` down. Its labels hold their size as far as
[a name keeps to its cell](language.md#the-flat-view), which is the measure a map has for them: twice as large as
the drawing has them at most where its names are short, a fifth larger at most where a name stands on the plate of
a zone, and on a map of more than 15 actors, and no larger at all where a name fills its cell. So a map in a small
place has small names, each under its picture, and they grow with the map as the reader zooms in, up to 14
pixels. The rows and columns of a map of more than 15 actors that nobody stands on are drawn thin, and an actor
dragged onto one takes the cell under the pointer, which is whole from then on.

The labels of a graph view as a canvas hold their size the same way, 11 to 14 pixels, and make room for each
other: one with no room against its own shape is left out, until a zoom, a turn or a selection gives it room. Only
the labels are written again when their size changes. See [labels](graph.md#labels).

A graph view as a canvas is cut the same way. Its drawing is fitted in its scene, and once the reader has zoomed or
moved it, it goes on to the edges of the widget, which is all that cuts it: there is no frame around the scene, and
nothing fades. The panel of the selected node, the legend and the button with the four arrows then lie over the
drawing, together on one patch of the paper, in the colours of the widget, and the two that zoom on a patch of their
own in its bottom right corner, where a pointer hovers. A drag turns the scene from anywhere on that paper, the
room around the scene included, and never from the panel.

### Framed by the page

A page with buttons of its own beside a canvas, as an editor has, calls the [handle](#what-a-handle-can-do) of its
player: `zoomIn()`, `zoomOut()` and `fit()` do what **Zoom in**, **Zoom out** and **Show the whole diagram** do, and
`+`, `-` and `0`, by the same factor and within the same limits. They are true for every canvas, `hasCanvas(handle)`,
and a player in a page has none. Each takes the view there over a few frames, as a press does, and in one for a
reader who asked for less motion, and leaves the keyboard on the page's button. None moves an actor or a node, none
is told as a move, and none plays a step again: a story keeps its step and its clock, a graph in space its angle and
the node selected. Under [Motion](#motion) the view is then the reader's, as after their own zoom, until the next
step, which the camera takes it again at; a film goes on to that step by itself. `view` of the handle says where the
view went, for the next `mount`.

```js
const player = await mount(element, text, { canvas: true, controls: false })
if (hasCanvas(player)) {
  zoomIn.addEventListener('click', () => player.zoomIn())
  zoomOut.addEventListener('click', () => player.zoomOut())
  fit.addEventListener('click', () => player.fit())
}
```

With `controls: false` a graph in space draws neither the two buttons that zoom nor the one that shows the whole
drawing: they take no room and the keyboard does not stop on them. Its panel, its legend and its keys stay, and its
scene still takes the keyboard, a pinch and a drag. A story with `controls: false` draws none of its controls.

### The scene alone

The button with the eye, over the scene of a story, puts the words away: the title and the subtitle, the metrics,
the legend, the narration and the hint about the keys. What is left is the scene, with its controls over it, where
they were, and **Back** and **Next** under it, and the scene has all the room: nothing lies on the floor of the
canvas. A second press brings the words back, and so does `Esc`. The button says which of the two a press does,
and whether it is pressed. A page with controls of its own puts the words away and brings them back with
`setBare(on)` of the handle: see [choices of its own](#choices-of-its-own). A player its page asked for with no
controls, `controls: false`, shows its words until the page puts them away, and `Esc` brings them back there too.

The live editor gives the scene alone the whole window, edge to edge, on a wide screen and on a phone: its bar and
the pane of the source are put away with the words, and come back with them. Its stylesheet does it alone, reading the class of the element with `:has`: no script. With the source put
away, as a link for reading opens the editor, a mistake in the text is still said in the line over the diagram,
which is all of the editor that stays when it has something to say. Nothing asks the browser for its own full
screen: its bars stay, and its own key for full screen adds to it.

The choice stays with the element, as its class `tritone-bare`: a story mounted in it again, as the live editor
does at every change of the text, is still shown alone. Nothing is taken from a screen reader that it needs: the
element still says the title of the story, and the buttons of the steps still say theirs.

### Every link at once

The last button of the row of **Back** and **Next**, after **Next**, shows every link of the story at once: its sign
is three plates one over the other, every step at once. Pressed, everyone is on the stage and every route is drawn
in the ink, whatever step is on screen, and the step plays over them, its own routes heavier: the whole wiring of a
system is in sight while one flow goes through it. A second press gives the story back as far as it had got. The
button says which of the two a press does, and whether it is pressed; a story in which no message travels has none.

It is there on the floor and [flat](language.md#the-flat-view). On the floor, where an actor comes on the stage at
the step that first mentions it, whoever had not come yet grows into its place at the first press and shrinks away
at the second, as between two steps. On a map, where everyone is there from the first frame, nobody is dimmed any
more, and no route is. The step on screen stays the one it was.

```js
await mount(element, text, { canvas: true, model: 'flat', links: true })
const { svg } = await render(text, { model: 'flat', links: true })
```

A page asks for it with `links`, and [the embed page](#1-iframe) with `?links`: the story opens with the button
pressed. A page with controls of its own turns it on and off with `setLinks(on)` of the handle, as a press does:
see [choices of its own](#choices-of-its-own). The choice stays with the element, as its class `tritone-links`, for
the story mounted in it next. Two routes that would lie on one line are drawn
[side by side](language.md#where-actors-stand) in every drawing, so with every link in sight each can still be
followed from one end to the other.

### An actor under the pointer

A pointer that rests on an actor of a story in a canvas, or on a node of [the map of Mermaid text](graph.md#drawn-flat)
wherever it is drawn, makes it stand out, with what it is linked to:

- **The actor.** Its name is written in the paper on the ink, as no other name is, and on the floor the contour of
  its shape is nearly twice as heavy. From far, where the names are [left out](#the-canvas), its name is the one
  that is written. The pointer over it is the one that moves things: an actor is taken with a press and dragged to
  another cell.
- **Its links.** Every route on the stage that ends on it is drawn in the ink, heavier than a route and lighter
  than the one a message is on, and every other route is fainter than it was.
- **Everyone else.** Whoever is at the other end of none of those routes stands back, dimmed, with its name, a
  moment after the pointer came: a pointer that only passes over an actor dims nobody. A zone is never dimmed.

So on a map of many parts a pointer answers the question a reader has of each: whom does this one talk to. On the
map of Mermaid text its links stand out with a stream along each, small dots that run the way it goes, which no
other link has, and every other link is faint.
With [every link at once](#every-link-at-once) those are all its links in the story; without it, on the floor, they
are the routes the story has reached at the step on screen. The actor stays lit while it is dragged, and once the
pointer has left the scene nothing is lit any more, but the node selected on a map.

It is the player's own, for a mouse or a trackpad: a finger does not hover, and lights nothing. Nothing is added to
the drawing for it, which is the same picture as before, and a page has nothing to turn on.

On the map of Mermaid text drawn [`flat`](models.md#flat) a node is also selected, as in every model: a press on it
that does not drag it, or `Enter` or `Space` once Tab has reached it. It is lit as under a pointer, and stays lit,
and the side beside the map says its note and its links, each a button that selects the node at its other end. A
second press, a press on the floor or `Esc` lets it go. From a link in the side, `Esc` returns the keyboard to the
node. An assistive device can activate the node directly. So there a finger and the keyboard light what a mouse
does, and a pointer that hovers over another node lights that one while it is there. On a
[flat](language.md#the-flat-view) map the whole tile of an actor takes the pointer, as far as its ring: an icon
drawn in lines is hollow, and a pointer between two of its lines is still on its actor.

### Motion

**Motion** is the one control with colours of its own: a pink and a blue that turn round it, once in 5 seconds, the same
in both themes, and meet in a lilac. The band is a line around the control, which says its name in the ink of the theme;
under a pointer it fills the control, and what is on it is white. Once pressed, the control is the band, filled, with
one sign on it: the square that stops it, which springs into the place of the camera while the name folds away. The same
line is then around **Back** and **Next**, to say what to press now: **Next** beats, and **Back** is fainter, and as
good to press; under a pointer each fills as the control does. Motion turns the view of the canvas into a camera, which
holds who plays in the step on screen:

1. The step waits 0.8 seconds before its first message. Whoever is new comes on the stage, on the plate of a zone
   that comes with it, and the camera holds the actor that sends the message and the one that gets it, both, from
   the top of each shape to under its name, with the route between them and what it says, in the middle of the
   scene. A [zone](language.md#a-message-to-a-zone) a message goes to is held by the point of its edge the route
   ends on.
2. While the message is on its way the camera rests: what runs along the route is what moves, and neither end of it
   is ever out of sight.
3. From one message to the next the camera turns, from a quarter of its seconds before the first lands to a
   quarter after the next has left. Where the two share an actor, a message and its answer or a chain, it moves straight
   from one shot to the other, with that actor in sight all the way. Where they are two flows in two parts of the
   drawing, it first opens to hold both, which it does as one lands and the other leaves, then closes on the
   second: it does not cross a floor where nothing plays.
4. Once the last one has landed it draws back, over about three seconds and ever more slowly, to everyone who
   took part in the step, together, a zone with the whole of its plate and its title, with all the step says and
   the whole of every route it played on. A step with no message is that last shot alone.

Messages that leave together are one shot from the start: it holds every actor that sends one and every actor that
gets one, in one zone or in several, however far apart, and does not move until they have landed.

A [trail](trail.md) under Motion is a deck of slides, and its camera does not hold both ends of a walk: it rides
with it. It leaves the station the walk leaves, goes down the road a little ahead of what walks, as the road comes
out of a mist under it, and is at the station it lands at before it lands, where it rests on that station alone
while the station comes part by part. It rests on the last station as on any other, and at the first step on the
start, where nothing walks. A trail is walked at the pace it has with no camera, 1.3 seconds, and waits for
nothing before it: see [A trail as slides](trail.md#a-trail-as-slides).

A step takes its time under Motion: a message is one and a half times as long on its way, about two seconds. No
shot is closer than 200 by 180 units of the drawing, a shape with its name and what is said over it, and a stage
shows all of a shot and more on the side it has room on: one held upright, a phone, shows its width, and a window
shows its height.

A shot holds both ends of a message as long as the scene shows that much with a label of the drawing's own size
still read at 11 pixels: about 1,000 units across in a scene 920 pixels wide, and 390 in a phone's. A message whose
two ends are further apart than that, across a large map on a phone, is the one the camera goes with: the shot is
as much as the scene shows, starts on who sends the message and keeps it in the middle up to the middle of its way,
then goes ahead of it, as fast as the message goes there, and rests on who gets it, whole with its name, while the
message still has a third of its seconds to go, about a quarter of its way, since it slows down to land. The reader
sees where it goes before it lands.

The camera never jumps: it sets off slowly and arrives slowly, and since it would be half a second behind the shots
it follows, it is sent to the shot of half a second later. It follows the clock the messages run on, so **Pause**
holds the shot and **Replay** plays it again, and so do `pause()` and `play()` of a page. Its `stop()` puts the camera
on the first shot of the first step at once, where `play()` sets off from.

Who plays stands out, on the same clock. Whoever sends or gets a message of the round that is playing is lit, for
as long as that round plays: it looks as an actor under a pointer does, with a heavier contour and its name on the
ink, and the floor under it glows in its colour, its shadow larger, or on a [flat](language.md#the-flat-view) map
the tile of its picture. From far, where the names are left out, the shadow is larger still: a point of light among
those who stand back. A [zone](language.md#a-message-to-a-zone) a message goes to is lit by the edge of its plate
and the patch of its title, in the ink. While the camera turns from one round to the next both rounds are lit; while
it draws back, everyone who took part in the step; then nobody, and the step rests. So a step under Motion has three
levels:

| Who | Looks |
| --- | --- |
| Sends or gets a message of the round on the clock | Lit |
| Takes part in the step, in another round | As drawn |
| Has no part in the step | Dimmed, with its name, those on the plate of a zone a message goes to among them |

A plate is never dimmed, and the one that takes part answers. Lit comes and goes in a fifth of a second, **Pause**
holds it, and **Replay** lights the step again from its first round. A pointer that hovers wins: while it is over
an actor, that actor and its links stand out, as they do with Motion off, and nobody is lit.

The view is the reader's as soon as they take it: a press on the scene, the wheel, a key or a button that moves
the view stops the camera where it is, and it takes the view again at the next step. Who is lit still follows the
clock, to the end of the step. A second press on **Motion** shows the whole drawing again, and lights nobody. A page
turns Motion on and off with `setMotion(on)` of the handle, as a press does, where its snapshot says `canSetMotion`:
see [choices of its own](#choices-of-its-own). Like the scene alone, the choice stays with the element, as its class
`tritone-motion`: a page that wants a story to open under Motion gives its element that class before it mounts
the story, which is what [the embed page](#1-iframe) does for `?motion`, and the live editor in a window under
1000px wide, where a wide drawing is as small as a phone's width makes it.

The camera is the same view a reader moves, the part of the drawing on screen, and nothing else: no second
renderer, and no library. The light is classes of the stage, as a pointer's are: a picture of the story, and a
story with Motion off, show nobody lit. Neither is offered where a reader asked for
[less motion](#keyboard-and-accessibility).

```js
import { mount } from 'tritone'

// a canvas has Motion and the scene alone among its controls: there is nothing to turn on
await mount(document.querySelector('#story'), text, { canvas: true })
```

The scene of a story takes the height the rest of the player leaves, and never less than its drawing asks at the width it has, so
the drawing fills its stage with no empty band over and under it. That least height is between 180px and 440px
under 720px of width, and never more than the player is wide. From 720px, beside the narration, it is 180px, so
the player still fits an element of a fixed height. What does not fit makes the player taller than its element,
and the page around it scrolls.

An element with no height of its own, which grows with the player, says how tall the scene may ask to be with
`--tritone-scene`: the page of the [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) sets it to `440px`, since the frame a
chat gives it follows the height of what it holds.

```css
.diagram { --tritone-scene: 440px; }
```

While the whole drawing is in sight the wheel is left to the page, so a diagram in the middle of an article never
stops a reader who is scrolling past it.

A canvas draws its view once a frame. A wheel, a fast mouse or two fingers may send several events between two
frames: what they come to is written once, when the browser is about to draw, so the drawing is laid out once a
frame however fast the reader moves.

A view glides. A floor let go while it moves goes on the same way and slows down, losing an eighth of its speed
a frame; one let go at rest stays where it was put. The buttons and the keys take the view to the next zoom, to
the whole drawing or 48 pixels further over a few frames, in about 150 ms. While a pointer or two fingers hold
the drawing it follows them at once, and so does the wheel, which a trackpad already makes glide. A view on its
way stops where it is the moment a pointer lands or the wheel turns. With `prefers-reduced-motion` there is none
of it: the view is at once where it was sent, and a label of a story is at once at its new place.

### A move kept in the text

When you release an actor or a node, it stays where you dropped it. If the browser cancels the drag, the
diagram restores the positions it had at the start of the gesture and fires no `tritone:move` event. To move
the actor or node after that, press it again. In a graph view, if another element takes the pointer during
a drag, the node returns to its starting position too.

To keep a move, write it into the text with [`at col,row`](language.md#where-actors-stand) for an actor or a
[comment](graph.md#moved-nodes) for a node. A `tritone:move` belongs to the text its diagram was drawn
from. While a new text loads, or after it throws, the old diagram still sends its own places. Writing them
into the new text can undo an edit.

Keep `text`, what the writer has now, and `drawn`, what the element shows. Call `draw(text)` after each edit
and catch a mistake where the page shows it. Keep the text passed to the successful call, since the writer
may have typed more while it waited.

```js
let drawn
async function draw(next) {
  const diagram = await mount(element, next, { canvas: true })
  if (diagram) drawn = next
  return diagram
}

element.addEventListener('tritone:move', (event) => {
  if (text !== drawn) return
  text = drawn = arrange(text, event.detail)
})

await draw(text)
```

A drag already moved the actor on screen. Updating both texts together lets the next drag count too,
even before the page draws again.

`event.detail.id` is what was dragged, and `event.detail.at` has the place of everything that has one, not only
of that: one written place would shift the automatic places of the actors declared after it. The `at` of a graph
names every node, `[]` for one at its place, so the detail says the same once a page passes it on as JSON.
`event.detail.model` names the model. A node moved on the map of `flat` is written for `flat`.

For Mermaid text, `arrange` removes the position comments for the nodes named in `at` in that model. It keeps
notes and the positions of other models, trims whitespace from the end of the remaining text and appends the
new positions. Earlier line endings stay as written. The last line it kept and each new comment end in LF (`\n`),
even on a move back. So a file with CRLF can have mixed line endings, trailing spaces and blank lines at the end
disappear, and a file with no final newline gains one.

**Put the actors back**, and [`resetPositions()`](#actors-put-back-by-the-page) of a page that hid it, fire the
same event with no `id` in a story, a Mermaid sequence or a flat map.
In a story the event gives `[]` for each actor the layout had placed, and `arrange` removes its `at`.
If the original positions were written as `arrange` writes them, `at 2,1`, this restores the original story
byte for byte. Mount the text `arrange` gave in the same element and the player still knows where the actors
started. A text changed in any other way starts from the places it says. On a page that keeps no text, the
button still puts the actors back.

To draw a changed text without losing the reader's place, hand the old diagram's view to the new one:

```js
let diagram = await mount(element, text, { canvas: true })
diagram = (await mount(element, newText, { canvas: true, step: diagram.step, view: diagram.view })) ?? diagram
```

A call that a later one replaced gives `undefined`: keep the handle you have.

### A film

A page that shows a story to somebody who has not asked for it yet, the first screen of a site, asks for a film:

```js
await mount(document.querySelector('#story'), text, { canvas: true, play: true })
```

A story with actors and no steps stays still, on the floor and flat. Its handle keeps `step` at 0.
A single written step plays again after each rest.

With steps, Motion is on from the start, and the story plays on by itself: three seconds after the camera has drawn back
from a step, on the clock the messages run on, the next step is on screen, and after the last one the first. A
story with [flows](language.md#flows) plays every flow, in order, and starts again. A
film behaves like a picture in the page until somebody wants it:

- **It leaves the page its scroll.** While it plays, its scene takes no pointer: the wheel and a finger that land
  on it scroll the page past it. Under Motion alone they move the scene.
- **It holds while nobody watches.** Its clock stops while less than half of its scene is in the window, and goes
  on from there when the scene is back.
- **It is the reader's at the first press.** A press anywhere on the player, the scene included, or the keyboard
  on any of its controls, and the story plays on no more: the scene answers the pointer, the step on screen
  stays, and **Next** is theirs to press. Motion stays on, with its control to turn it off, and **Pause** stops
  the step as it always does.

A reader who asks for [less motion](#keyboard-and-accessibility) while a film plays sees the current step
as it ends. The camera stops, the view shows the whole drawing again unless the reader had moved it, and the film
goes no further. Allowing motion again brings back the **Motion**
button, turned off. The story waits for the reader to replay the step or choose another. A film only to watch,
below, has no button to press: it plays on by itself from that step, and stays held if its page holds it. One
mounted while the reader asked for less motion stays still.

A page that shows a film only to be watched, as the landing page of this site does, asks for it with no controls
and marks it `inert`, the element it mounts the film in or the frame that shows it:

```js
const film = await mount(element, text, { canvas: true, play: true, controls: false })
element.inert = true
```

The player then draws no control of its own, no button, no row of steps and no line of keys, since in an `inert`
element nobody could press one. Nothing in it answers a pointer, the wheel, a finger or a key, and none of it is
read out as it changes: the film plays, the page scrolls over it, and a link beside it leads to where the story can
be taken. Say what it shows in the text around it, since `inert` hides it from a screen reader.
Only a film only to watch is `inert`: a scene its reader uses, with controls of the page as with its own, never
is, since `inert` takes it from the keyboard and from a screen reader. A film with
[a toolbar of its own](#a-toolbar-of-its-own) is the same film, `play: true` and `controls: false`, in a scene
the reader keeps.

A film moves for more than five seconds, so its reader must be able to pause it
([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide)). The page gives it a button of its
own, outside the `inert` element, where the keyboard reaches it, and the button calls the handle `mount` gave:
`film.pause()` holds the story where it is, the step on screen, its camera and the step after it, and `film.play()`
lets it play on, as `film.hold(true)` and `film.hold(false)` do. A film its page holds stays held when it comes back
into sight. `film.stop()` ends it on the start of its first step, and nothing starts it again but a new `mount`
with `play: true`: see [play, pause and stop](#play-pause-and-stop). `film.setMotion(false)` ends it as well, but on
the step on screen, which plays on unless the page holds it: a film is Motion going on by itself, and the scene
takes the pointer again once the film is over, as after the reader's first press. A page that takes the film away calls
`film.destroy()`: the timer of its steps, what watches whether it is in sight and what
listens for the reader's setting of motion end with it, and its button has nothing left to hold.

A frame asks for the same with `watch` in its address, and the page around it holds the film with a message, which
the embed page takes from that page alone and keeps for a story it draws again:

```html
<iframe id="film" src="https://your-host/embed.html?watch#c3Rvcnkg…" title="How an order is placed" loading="lazy" inert></iframe>
```

```js
const frame = document.querySelector('#film')
frame.contentWindow.postMessage({ hold: true }, new URL(frame.src).origin) // { hold: false } lets it play on
```

For a reader who asked for less motion there is no film: a film only to watch mounted then is the step it opens on,
still, with no control, even once motion is allowed again, and nothing moves that a button would pause. One that was
playing stops on its step when the reader asks for less motion, and plays on when motion is allowed again. So a page
shows its button once its film plays, and none for a film mounted still: the landing page keeps each one hidden until
its film plays.

## Theming

Diagrams follow the reader's light or dark setting. A page with a theme of its own sets `--tritone-scheme` to
`dark` or `light` on any ancestor of the diagram, and the diagram takes that one:

```css
:root[data-theme="dark"] { color-scheme: dark; --tritone-scheme: dark; }
```

To change colours, set these CSS custom properties on any ancestor of the diagram; the ones you leave out keep
their default.

| Stories | |
| --- | --- |
| `--tritone-paper`, `--tritone-card` | Background of the player and of the labels in the scene, and the tint of a button under the pointer |
| `--tritone-ink`, `--tritone-soft` | Outlines and text, and secondary text |
| `--tritone-grid` | Floor grid |
| `--tritone-mark` | The stroke under [marked words](language.md#marked-words): yellow by default, light under dark words and deeper under light words. On a note the stroke is a lighter amber, whatever this says |
| `--tritone-red`, `--tritone-cyan` | The two colours of the band of [Motion](#motion), a pink and a blue unless you set them: they keep the names of its first colours. What is written on a band that fills its control is always white, which darker colours make easier to read |
| `--tritone-sky`, `--tritone-amber`, `--tritone-lilac`, `--tritone-mint`, `--tritone-coral`, `--tritone-sand` | The six colour families of the shapes. A message takes its sender's colour, or sand for both ways. The line, tip and moving sign use a stronger shade against the paper. A label is filled on the way out and outlined on the way back. A custom [legend](language.md#the-legend) entry gives the whole message its own colour from sky, amber, lilac and sand. Words are written on them too: the label of a message, a note, which is amber, the title of a zone, and on a [trail](trail.md#what-a-card-shows) the badges of a card, the coral one of a risk among them, the number of a milestone and the initials of its owner. With the defaults every word on such a patch reads at 4.5:1 or more on it, in both themes, the contrast WCAG asks of text. A page that sets colours of its own keeps that itself |

| Graph views | |
| --- | --- |
| `--tritone-bg`, `--tritone-surface`, `--tritone-line` | Widget background, the top of a node and the edge around a label, plane borders |
| `--tritone-fg`, `--tritone-muted` | Text, and secondary text and idle edges |
| `--tritone-accent` | Selection, active edges, packets, focus |
| `--tritone-group-1` … `--tritone-group-5`, `--tritone-group-none` | Group colours, in turn, and nodes with no group |

An SVG used as an image cannot see the page's properties, so it always uses the defaults. A story brings its own
paper, white or near black, with its ink on it, so it reads on any surface. Which of the two it picks is the
reader's setting or, in the browsers that pass it on, the `color-scheme` of the element that shows it: Chromium
passes it on, Safari does not. To hold it to one, write `style="--tritone-scheme:dark"` (or `light`) on the `<svg>`
of the file. Where the page has a theme of its own, put the SVG itself in the page, as this site does: it then
reads `--tritone-scheme` and `--tritone-paper` like any diagram.

The rules a page writes for the lists and paragraphs of its text do not reach a diagram in it: the lists, items and
paragraphs of a player and of a graph view keep their own margins, indents, markers and leading. A theme of
documentation, as VitePress's (`.vp-doc ol`, `.vp-doc p`) and Docusaurus's (`.markdown li + li`), writes those rules
with one class, and the diagram's are under the class of its element, two classes, which win wherever the page loads
its stylesheet: such a site needs no CSS of its own for it.

## Keyboard and accessibility

| Key | Stories | Graph views |
| --- | --- | --- |
| `←` `→` | Previous and next step, as **Back** and **Next**: nothing at the first step and at the last | Rotate |
| `↑` `↓` | | Tilt, where the model allows |
| `R` | Replay the step | |
| `Space` | What the button that runs the step says: pause, play on, or play the step again once it is over | Select the focused node or bar |
| `Enter` | Activate the focused button | Select the focused node or bar |
| `Esc` | Bring the words back to [the scene alone](#the-scene-alone) | Clear the selection |
| `+` `-` `0` | Zoom in, zoom out, show everything, in a canvas | The same |
| `Shift` `←` `→` `↑` `↓` | Move the view, in a canvas | The same |

Alt, Ctrl and Command combinations are left to the browser or the page.

- Every control is a real button; the narration and the node panel are announced when they change. The
  commands of a handle a page's own controls call, as `next()`, `pause()`, `zoomIn()`, `setMotion()`, `select()`
  and `resetPositions()`, leave the keyboard on those controls, and change what the player's own control says,
  pressed or not, with the snapshot: see [steps and flows of its own](#steps-and-flows-of-its-own),
  [play, pause and stop](#play-pause-and-stop), [framed by the page](#framed-by-the-page),
  [choices of its own](#choices-of-its-own), [a selection of its own](#a-selection-of-its-own) and
  [actors put back by the page](#actors-put-back-by-the-page). A node a page selects says it is pressed, and the
  side says it, as after a press, while the keyboard in the graph goes on as it was. Actors a page puts back leave
  the keyboard on its control, where **Put the actors back**, which goes once they are, leaves it on the player.
  Words a page puts away with `setBare(true)` take the keyboard they had, on the list of the flows, to the player,
  which keeps its name. A
  control a page asked for none of, `controls: false`, is not drawn: it takes no room and the keyboard does not stop
  on it, and the scene of a canvas still takes the keys. The metrics
  and the legend of a story are lists named for a screen reader: **Metrics** and **Legend**. A sign of the legend
  is for the eye, and a screen reader reads its words; what is at rest at a step is only fainter.
- The row of steps is a list of buttons, **Steps**, which Tab goes through. Each is named for its step, "Step 8:
  its title", and the one of the step on screen is the current step (`aria-current`). Where the steps do not all
  fit, a group the reader is not in is one button, named for its steps, "Steps 8 to 14": a press or `Enter` on it
  goes to its first step and opens the group, and the keyboard stays on it, now the button of that step. A button
  a group closes over hands the keyboard to the button of the step on screen; one that becomes the mark of its
  group keeps it.
- In a story with [flows](language.md#flows) the flow on screen is a button under the title, named for it, "Flow B
  of 3: its title". A press or `Enter` opens the list of the flows, **Flows**, in the top layer of the page, over
  everything: Tab and `Shift` Tab walk its buttons, each named for its flow, its line and how many steps it has, and
  the one of the flow on screen is the current one. A press or `Enter` on one opens its first step and closes the
  list; `Esc` closes it and gives the keyboard back to the control, and a press anywhere else closes it. `←` and `→` go from
  the last step of a flow to the first of the next, and back. The row of steps shows the steps of the flow on
  screen, each named for its place in the flow, "Step 1: its title", and each other flow as one button, "Flow C:
  its title", which a press or `Enter` opens at its first step.
- With `prefers-reduced-motion`, nothing moves in a player: stories show each step as it ends, and the view of a
  canvas is at once where a button, a key or a drag sent it, and so is a label that a zoom sent to another place,
  with its line.
  An actor, a zone or a label that comes at a step is there at once, a label that stays is at once at its new place,
  so are the words beside the scene, and there is no [Motion](#motion) to turn on. A change to this preference
  takes effect with the diagram open. A graph keeps the selected node and the view. Its links stand still until
  motion is allowed again. A flat map the reader paused stays paused.
- The SVG returned by `render` follows the same preference on its own. A story or a Mermaid sequence that would
  loop holds its last step. A picture of a chosen step stays on that step. A 3D graph keeps its links without
  the travelling dots, and the dashes of a flat map stand still.
- On touch screens, a horizontal drag rotates a graph view and a vertical one scrolls the page. In a canvas two
  fingers pinch, wherever they land: the view grows about the point between them and follows it, and no actor or
  node moves with them. While the whole drawing is in sight one finger that goes up or down still scrolls the page
  past it, even when it lands on an actor or a node. Start a drag sideways to move one. Once the view is zoomed
  or moved, a drag belongs to the scene.
- In a 3D graph, Tab reaches the links in the panel of a selected node or bar. `Enter` or `Space` follows a
  link and gives focus to the node it leads to. `Esc` clears the selection anywhere in the diagram. On a
  panel link it returns focus to the node or bar whose panel closed. On a zoom or fit button it leaves
  focus on that button.
- On the map of Mermaid text drawn [`flat`](models.md#flat) every node is a button, named for it, which Tab reaches in
  the order of the text and `Enter` or `Space` selects: the side says its note and its links, each a button too, and
  the side is announced when it changes. `Esc` lets it go. The node the keyboard is on wears a ring in the ink of the
  theme, as a button of the player does, and one a press selected wears none: it is lit.
- An actor or a node is moved with a pointer. From the keyboard its place is written in the text. What a pointer
  that hovers lights of an actor, its links and whom it talks to, is in the story for everyone: its messages are
  the steps, which the narration reads out.

# API reference

Every export of the package `tritone`, entry by entry: what each function takes and gives, the options of a diagram,
the handle `mount` gives and what its snapshot says.

The package is a module of JavaScript, with the declarations of every entry for TypeScript, so an editor shows each
signature below as you type. The [quick start](quick-start.md), [your own controls](controls.md) and
[frameworks](frameworks.md) show them at work: this page is the list they point to.

## Entry points

| Import | Holds |
| --- | --- |
| [`tritone`](#tritone) | Drawing a diagram, the handle of its player, addresses, plugins: all a story needs |
| [`tritone/highlight`](#tritonehighlight) | `highlight`, which paints the text of a story for a `<pre>` |
| [`tritone/advise`](#tritoneadvise) | `advise`, which says what would make a story easier to follow, and the numbers it advises with |
| [`tritone/markdown-it`](#tritonemarkdown-it) | The plugin that turns a fenced block of Markdown into a diagram |
| [`tritone/server`](#tritoneserver) | The image endpoint, the store of diagrams kept sealed, and the icons a story names |
| [`tritone/icons/general`, `tritone/icons/tech`, `tritone/icons/k8s`](#tritoneiconspack) | A pack of icons each |
| `tritone/docs/<page>.md` | These pages, as Markdown |

Each entry carries what it needs and nothing else: a page that only shows code does not load the player, and one
that only shows diagrams loads neither `highlight` nor `advise`. [What a page loads](#what-a-page-loads) gives the
weight of each.

## `tritone`

```js
import { mount, render } from 'tritone'
```

### Drawing

| Function | Does |
| --- | --- |
| `detect(text: string): string` | The diagram type that will draw the text: `'story'`, `'trail'`, `'graph'`, or the `id` of a type a page [registered](plugins.md#diagram-types). It answers at once and fetches nothing |
| `render(text: string, options?: Options): Promise<{ svg: string; type: string }>` | The SVG of the diagram, which needs no script, and its type. A story and a trail play every step in a loop, or show one step still with `step`. For Mermaid text Tritone first fetches [what draws it](#what-a-page-loads). See [a picture](quick-start.md#a-picture-render) |
| `film(text: string, options: FilmOptions): Promise<Film>` | The text as [the pictures of a film](#the-pictures-of-a-film), for a page that makes a video of it: how long the film lasts, and the SVG of any second of it. A story, a [trail](trail.md) and a [sequence diagram](graph.md#sequencediagram) have one. It needs no page and no clock |
| `mount(element: HTMLElement, text: string, options?: Options): Promise<unknown>` | The diagram, with its player, in `element`, over the one that was there. It resolves to the [handle](#the-handle) of the player, or to `undefined` once a later call took the element. A text with a mistake throws, and the diagram before it stays. Handed no element, as a ref a framework has not filled yet, it throws a `TypeError` that says so. See [a player](quick-start.md#a-player-mount) |
| `run(options?: { querySelector?: string }): Promise<void>` | Mounts every element that matches, `.tritone` by default, as Mermaid's `run` does: its text is the diagram, and `data-model` the model. An element mounted once is left alone. First it lets go the diagrams it drew whose element left the page, and gives each element back its text. A mistake is written in place of its diagram |
| `defineElement(name?: string): void` | Defines the [custom element](embedding.md#4-custom-element), `tritone-diagram` by default, which draws its text in the model of its `model` attribute, draws a text written in it later or again, and lets its player go once it leaves the page. A name already defined is left alone |
| `initialize(options: { mermaid?, model? }): void` | Settings for the whole page: `mermaid`, the Mermaid object, for a page that imports it rather than load it as a global, and `model`, the model a Mermaid text is drawn in when it asks for none. See [Mermaid text](quick-start.md#mermaid-text) |
| `arrange(text: string, moved: Moved): string` | The text with the `detail` of a [`tritone:move`](#events) written into it: the cells of the actors of a story, the places of the moved nodes of a Mermaid text. In a story every other character stays; a Mermaid text also loses the spaces and the blank lines at its end, and ends in one newline. For Mermaid text it throws on a model name that is no name, or a coordinate that is not a finite number between −1,000,000 and 1,000,000. See [a move kept in the text](embedding.md#a-move-kept-in-the-text) |
| `modelNames(): string[]` | The names a Mermaid text may be drawn in, for a page that offers the choice: the ten [models](models.md) in space, `planes` first, then `flat`, then the ones the page registered, in the order they were. It fetches no model |

When two calls to `mount` overlap on the same element, only the latest draws: an earlier call still waiting for
Mermaid, a model or icons resolves to `undefined` when its work ends, even if that work failed. Keep a handle once
[`isHandle`](#checks) says it is one. Each element has its own turn. The element hands its page no handle: a page
that wants one calls `mount`.

### Checks

`mount` resolves to `unknown`: which player draws a text depends on more than its type. Each check says what the
handle can do, true or false apart from the others, and in TypeScript narrows it to the type of what it can do:

| Check | True of | Narrows to |
| --- | --- | --- |
| `isHandle(value: unknown)` | Every diagram Tritone mounts: a story, a trail, Mermaid text in any model | [`Handle`](#handle) |
| `hasSteps(value: unknown)` | A story, on its floor or flat, a trail, and a sequence diagram of Mermaid | [`StepHandle`](#stephandle) |
| `hasSelection(value: unknown)` | A graph of Mermaid text, in a model in space or drawn `flat` as a map | [`SelectionHandle`](#selectionhandle) |
| `hasCanvas(value: unknown)` | Every player drawn as a canvas, `canvas: true` | [`CanvasHandle`](#canvashandle) |
| `hasChoices(value: unknown)` | A story, a trail, a sequence diagram and the map of a graph as a canvas, and a story in a page that has every link at once to offer | [`ChoiceHandle`](#choicehandle) |
| `hasPositions(value: unknown)` | A story, on its floor or flat, a sequence diagram and the map of a graph, as a canvas | [`PositionHandle`](#positionhandle) |

The checks read what the player said of itself as it gave the handle, never the text: what a type a page
[registered](plugins.md#diagram-types) gives is none of them. [What each diagram offers](controls.md#what-each-diagram-offers)
has the whole table.

### Addresses

A diagram travels in an address as a `<source>`, which a link of the live editor, an embed and an image carry. See
[a diagram kept sealed](embedding.md#a-diagram-kept-sealed) for the last four:

| Export | Does |
| --- | --- |
| `pack(text: string): Promise<string>` | The shortest source of a text: `~` and the text deflated, or base64 when that is no shorter, as for a text of a few words |
| `unpack(source: string, most?: number): Promise<string>` | The text of a source in any of its three forms: packed, base64, or the text percent-encoded. It gives up past `most` bytes of text, 256,000 by default, with the mistake of an address that holds no diagram: a few bytes after `~` can unpack to megabytes |
| `encode(text: string): string` | The same as `pack`, at once, for a caller that cannot wait: base64 |
| `decode(source: string): string` | The same as `unpack`, at once: base64 and percent-encoded text alike. Its mistake for a packed source says that `unpack` reads it |
| `seal(text: string): Promise<{ bytes, name, key }>` | A text sealed to be kept: its bytes, the name they are kept under, and the key that opens them, which only its link holds |
| `unseal(bytes: Uint8Array, key: string, most?: number): Promise<string>` | The text `seal` sealed, opened with the key of its link, or a mistake for the reader of the link. It gives up past `most` bytes, as `unpack` does |
| `kept(source: string): { name: string; key: string } \| undefined` | The name and the key of a source that names a kept diagram, `@<name>.<key>`, and `undefined` for any other |
| `CARRIED` | 2,000: the longest source a link carries. Past it, the Share window of the live editor keeps the diagram sealed, and its link names it |

None of them fetches anything.

### Plugins

| Export | Does |
| --- | --- |
| `registerIcons(pack: IconPack \| IconLoader): void` | Adds a pack of icons, in Iconify's format, or a `prefix` and the `loader` that fetches it the first time a text names one of its icons. A pack of the same prefix is replaced. See [icon packs](plugins.md#icon-packs) |
| `registerKind(name: string, kind: Kind): void` | Adds an actor kind, or replaces one. See [actor kinds](plugins.md#actor-kinds) |
| `registerModel(name: string, model: Model): void` | Adds a model that places a graph, or replaces one. See [models](plugins.md#models) |
| `registerDiagram(diagram: Diagram): void` | Adds a diagram type, asked before the built-in ones, so it can take over one of their texts. See [diagram types](plugins.md#diagram-types) |
| `box`, `tube`, `ball`, `iso` | What a kind draws its shape with: a box, a cylinder and a ball standing on the floor, as SVG markup, and `iso`, the point of the drawing over a point of the floor. See [actor kinds](plugins.md#actor-kinds) |

### Errors

A mistake in the text is thrown as a `TritoneError`, an `Error` with the line to mark:

| Member | Is |
| --- | --- |
| `line: number` | The line of the mistake, counted from 1 as the text is written, blank lines and front matter included: in a story, in a trail, and on the place of a moved node in Mermaid text |
| `message: string` | `Tritone: line <line>: <what is wrong>`, for the writer of the diagram |

Every other error is an `Error` with a readable message and no line: what Mermaid or a model refuses, and a saved
cell of a map or of a sequence diagram refused for where it is, whose message names the node or the group to move.
`render` and `mount` throw them; `run()` and the custom element write the message in place of the diagram.

```ts
import { mount, TritoneError } from 'tritone'

const element = document.createElement('div')
document.body.append(element)
try {
  await mount(element, 'story Broken\nyou(laptop)[You]\nstep Ask\n  you -> nobody: hello')
} catch (error) {
  if (error instanceof TritoneError) console.log(`Mark line ${error.line}`, error.message)
  else throw error
}
```

### The default export

`import tritone from 'tritone'` gives one object with the functions a page calls most: `initialize`, `detect`,
`render`, `mount`, the six checks, `arrange`, `run`, `defineElement`, `registerDiagram`, `registerIcons`,
`registerKind`, `registerModel` and `modelNames`. The rest is imported by name.

### Types

Every type of the API is exported for TypeScript, `import type { … } from 'tritone'`:

| Types | Are |
| --- | --- |
| [`Options`](#options) | The options of `render` and `mount` |
| [`Handle`](#handle), [`StepHandle`](#stephandle), [`SelectionHandle`](#selectionhandle), [`CanvasHandle`](#canvashandle), [`ChoiceHandle`](#choicehandle), [`PositionHandle`](#positionhandle) | What a handle can do, each the type a check narrows to |
| [`Snapshot`](#the-snapshot), `StepSnapshot`, `SelectionSnapshot` | What a player says of itself |
| [`Moved`](#events) | The `detail` of a `tritone:move` event, which `arrange` takes |
| [`FilmOptions`, `Film`](#the-pictures-of-a-film) | What `film` takes and gives |
| `Icon`, `IconPack`, `IconLoader` | A pack of icons, in Iconify's format, and one fetched when a text first names it: [icon packs](plugins.md#icon-packs) |
| `Kind` | An actor kind: [actor kinds](plugins.md#actor-kinds) |
| `Story`, `Actor`, `Zone`, `Step`, `Message`, `Entry` | A story as its parser reads it, for a kind or a type that draws one: an actor, a zone, a step, a message, an entry of the legend |
| `Model`, `Graph`, `GraphNode`, `GraphEdge`, `GraphGroup`, `Scene`, `Item`, `Camera`, `Vec3` | A model, the graph it is handed and the scene it gives: [writing a model](graph.md#writing-a-model) |
| `Diagram` | A diagram type: [diagram types](plugins.md#diagram-types) |

## Options

`render(text, options)` and `mount(element, text, options)` take the same object. A diagram reads the options it
understands, and leaves the others:

| Option | For | Meaning |
| --- | --- | --- |
| `model` | All built-in types | For Mermaid text, the model that places the graph: one in space, or [`flat`](models.md#flat), a map. For a story, and for a [sequence diagram](graph.md#sequencediagram) of Mermaid, which is played as one, `flat` draws it [flat](language.md#the-flat-view), and any other its floor. For a trail, `flat` draws it as [a chart](trail.md#two-views) |
| `step` | Stories and trails | The step to open on, counted from 0, through the [flows](language.md#flows) of a story that has some. Given to `render`, the picture is that step, still. In a [trail](trail.md) 0 is its start and 1 its first milestone, and with no `step` its player opens on the milestone marked `now`. A sequence diagram of Mermaid is a story for every option of this table that is for stories |
| `paper` | Stories, trails and Mermaid text drawn `flat`, given to `render` | `false` leaves the paper out, for a drawing that goes on a surface of the page's own, with something drawn behind it |
| `canvas` | All built-in types | `true` shows the scene as a [canvas](embedding.md#the-canvas): it takes the room of its element, which needs a height, and the reader zooms, moves around and drags actors to other cells |
| `scroll` | All built-in types on a canvas | `'page'` leaves [the page its scroll](embedding.md#a-page-that-keeps-its-scroll) over the scene, whatever the view: one finger that goes up or down and the wheel alone scroll the page even once the view is zoomed or moved, by the reader or by the camera of Motion. A finger that goes sideways, two fingers, `Ctrl` or `⌘` and the wheel, a drag of the mouse, the buttons and the keys still move and zoom the view. Without it a view that is zoomed or moved keeps every finger and the wheel |
| `view` | All built-in types | The `view` of the handle of the diagram that was in the element, to open where the reader was |
| `keys` | Stories and trails | `false` leaves out the line under the player that says its keys, for a page that says them itself, or has no room for them |
| `play` | Stories and trails on a canvas | `true` starts [a film](embedding.md#a-film): Motion on, and each step going on to the next by itself, the last to the first. Nothing of it for a reader who asked for less motion |
| `controls` | All built-in types | `false` draws the player with no control of its own. A story and a trail have no button, no row of steps and no line of keys, for a page with [controls of its own](controls.md) or [a film only to watch](embedding.md#a-film). A graph in space has no button that zooms or shows the whole drawing, for a page that [zooms it itself](controls.md#zoom-and-fit): its panel, its legend and its keys stay. The [map](models.md#flat) of a graph has none of its buttons either, and keeps its side and its keys |
| `links` | Stories | `true` shows [every link at once](embedding.md#every-link-at-once): everyone on the stage and every route in the ink, at every step. Given to `render`, the picture has it |

## The handle

`mount` resolves to the handle of the player it put in the element. Each type below is what one check says, and
[your own controls](controls.md) has an example of each.

### `Handle`

What every handle of a built-in player has, `isHandle(handle)`:

| Member | Is |
| --- | --- |
| `view` | Where the reader is looking, and in a graph in space from which angle: hand it to the next `mount` of the element, to open there again. Its numbers are the player's own |
| `destroy(): void` | Lets the element go: every listener, frame, timer and observer of the player ends, its markup goes, and the element is as the page had it. Only the handle that holds the element lets it go. See [let a diagram go](controls.md#let-a-diagram-go) |
| `getSnapshot(): Snapshot` | What the player says of itself now: a frozen object, the same one as long as nothing in it changed. See [the snapshot](#the-snapshot) |
| `subscribe(listener: () => void): () => void` | Calls the listener after each change of the snapshot, once the turn that changed it is over, and gives back the function that ends it. See [follow the player](controls.md#follow-the-player) |

Once a later `mount` or `destroy()` ended the player, every command of its handle does nothing, `step` and `view`
still say where the reader was, `getSnapshot()` what the player said last, and `subscribe` takes no listener.

### `StepHandle`

A player of steps, `hasSteps(handle)`: a story, on its floor or flat, a trail, and a sequence diagram of Mermaid,
which plays as a story. See [steps and flows](controls.md#steps-and-flows) and
[play, pause and stop](controls.md#play-pause-and-stop).

| Member | Is |
| --- | --- |
| `step` | The step on screen, counted from 0 |
| `titles` | The title of each step, in order, as plain text: `''` for a step with none |
| `flows` | Each flow of a story that has them: its `title`, its `subtitle` where it has one, and `first`, its first step among all the steps. None for a story with no flow, a trail and a sequence diagram |
| `show(index: number): void` | Plays a step from its start. One before the first is the first, one past the last the last, and `NaN` or a number that is not whole changes nothing |
| `previous(): void` | Goes back one step, as **Back** and `←` do. At the first step it changes nothing |
| `next(): void` | Goes on one step, as **Next** and `→` do. At the last step it changes nothing |
| `replay(): void` | Plays the step on screen again from its start, as `R` does |
| `play(): void` | Plays the step on screen, as the button that runs it does: on from where a pause held it, and from its start again once it has played all it has, but in a film, which goes on by itself. While the step plays it changes nothing |
| `pause(): void` | Holds the step on screen, its camera and, in a film, the step after it, until `play()`, `hold(false)` or a step shown |
| `stop(): void` | Ends a film for good, and shows the first step paused at its start. Only a new `mount` with `play: true` starts another |
| `hold(on: boolean): void` | `true` is `pause()`, and `false` is `play()` but for a step that has played all it has, which it leaves as it is |
| `getSnapshot(): StepSnapshot` | Every field of a player of steps |

### `SelectionHandle`

A graph of Mermaid text, in a model in space or drawn `flat` as a map, `hasSelection(handle)`. See
[select a node](controls.md#select-a-node).

| Member | Is |
| --- | --- |
| `select(id?: string \| number \| null): void` | Selects the node whose id is that string, or the bar at that place among the items of a model that draws bars, as a press on it does. With none, `null` or `undefined`, nothing is selected. An id no node has, a number that is no bar and the node already selected change nothing |
| `getSnapshot(): Snapshot & SelectionSnapshot` | With `selected`, the node or the bar selected |

### `CanvasHandle`

A player drawn as a canvas, `hasCanvas(handle)`. Each command does what its button and its key do, over the same few
frames, and none moves a node or an actor. See [zoom and fit](controls.md#zoom-and-fit).

| Member | Is |
| --- | --- |
| `zoomIn(): void` | Zooms in about the middle of what is on screen, as **Zoom in** and `+` do |
| `zoomOut(): void` | Zooms out about the middle of what is on screen, as **Zoom out** and `-` do |
| `fit(): void` | Shows the whole drawing again, as **Show the whole diagram** and `0` do |

### `ChoiceHandle`

A player that offers its reader a choice, `hasChoices(handle)`. Each setter does what the control of its choice
does, and changes nothing where the player does not offer that choice now, for the value it has already, and for a
value that is not `true` or `false`. See [the reader's choices](controls.md#the-readers-choices).

| Member | Is |
| --- | --- |
| `setMotion(on: boolean): void` | Turns [Motion](embedding.md#motion) on, and the step plays again with a camera that follows it, or off, which ends a film on the step on screen |
| `setBare(on: boolean): void` | Puts the words beside the scene away, for [the scene alone](embedding.md#the-scene-alone), or brings them back |
| `setLinks(on: boolean): void` | Draws [every link at once](embedding.md#every-link-at-once), or each as the story reaches it |
| `getSnapshot()` | With `motion`, `canSetMotion`, `bare`, `canSetBare`, `links` and `canSetLinks` |

### `PositionHandle`

A player whose reader drags its actors to other cells, `hasPositions(handle)`. See
[put the actors back](controls.md#put-the-actors-back).

| Member | Is |
| --- | --- |
| `resetPositions(): void` | Puts every actor back where it stood before the reader dragged the first, as **Put the actors back** does, and sends the element the one `tritone:move` the button sends, with no `id`. While no actor stands elsewhere, or the reader holds one, it changes nothing and sends nothing |
| `getSnapshot()` | With `canResetPositions` |

## The snapshot

`getSnapshot()` gives a frozen object with the fields of its player, the same one as long as nothing in it changed,
so two reads compare with `===`. In TypeScript it is a `Snapshot`, any field of which may be missing: `hasSteps`
narrows it to a `StepSnapshot`, which has every field of a player of steps, and `hasSelection` to one with
`selected`, a `SelectionSnapshot`, which is all a graph in space says.

| Field | A player of steps | The map of a graph | A graph in space |
| --- | --- | --- | --- |
| `step`, `steps` | The step on screen, counted from 0, and how many there are: 0 for a story with actors alone, whose one still drawing is step 0 | 0 and 1: its one step | Not there |
| `hasPrevious`, `hasNext` | Whether a step comes before the one on screen, which Back goes to, and after it, which Next goes to | `false` | Not there |
| `playback` | `'playing'`; `'paused'`, by the reader, by the page with `pause()`, `hold(true)` or `stop()`, or as a film out of sight; `'ended'`, once the step has played all it has, where Play shows it again. [A film](embedding.md#a-film) says `'ended'` too while it rests on a step, before it goes on by itself: `film` tells the two apart, `pause()` holds it there and `play()` changes nothing. A step drawn still for a reader who asked for less motion has ended, until the page pauses, holds or stops it: `'paused'` there too | `'playing'` or `'paused'`, and `'ended'` for a reader who asked for less motion, where nothing moves | Not there |
| `film` | Whether the story goes on to the next step by itself: [a film](embedding.md#a-film), until the reader takes it, the page stops it or turns Motion off, and not while the reader asks for less motion | `false` | Not there |
| `motion` | Whether [Motion](embedding.md#motion) is on | `false` | Not there |
| `canSetMotion` | Whether the player offers Motion, which `setMotion` turns on and off: in a canvas, while the reader has not asked for less motion | `false` | Not there |
| `reducedMotion` | Whether the reader asked their system for less motion: nothing moves, and Motion is not offered | The same | Not there |
| `bare` | Whether the scene is [alone](embedding.md#the-scene-alone) | The same | Not there |
| `canSetBare` | Whether the player offers the scene alone, which `setBare` puts away and brings back: in a canvas | The same | Not there |
| `links` | Whether [every link](embedding.md#every-link-at-once) is drawn at once | `true` | Not there |
| `canSetLinks` | Whether the player offers every link at once, which `setLinks` turns on and off: in a story of more than one step where a message travels, which a trail is not | `false` | Not there |
| `canResetPositions` | Whether an actor stands elsewhere than before the reader dragged the first, which `resetPositions` puts back: in a canvas, once a drag is let go. `false` in a page and on a trail, where nothing is dragged | The same, for its nodes | Not there |
| `selected` | Not there | The id of the node selected, or `null` | The id of the node selected, the place of the bar selected, a number, or `null` |

Where the reader moved an actor or a node is not in a snapshot, only whether an actor stands elsewhere,
`canResetPositions`: [`tritone:move`](#events) tells where. A type a page [registered](plugins.md#diagram-types) has
`getSnapshot` and `subscribe` only if that type wrote them.

## Events

A player sends its element one event, `tritone:move`, which bubbles, once the reader lets go of an actor or a node
they dragged to another place, and when **Put the actors back** or `resetPositions()` puts every one back. Its
`detail` is a `Moved`:

| Field | Is |
| --- | --- |
| `id?: string` | What was dragged. None when every actor was put back |
| `at: Record<string, number[] \| undefined>` | Where each thing that has a place now is: the floor cell of an actor, how far a node went from its place. `[]` is of a thing back where its diagram puts it, which the text keeps no place for |
| `model?: string` | The model the diagram is drawn in: a graph keeps the places of each model apart |

Hand the `detail` to `arrange` to write the move into the text, as
[a move kept in the text](embedding.md#a-move-kept-in-the-text) says. In TypeScript the event is a `CustomEvent`:

```ts
import { arrange, mount, type Moved } from 'tritone'

const element = document.createElement('div')
element.style.height = '420px'
document.body.append(element)
let text = 'story Sign in\nyou(laptop)[You]\napp(server)[App]\nstep Ask\n  you -> app: email and password'
await mount(element, text, { canvas: true })
element.addEventListener('tritone:move', (event) => {
  text = arrange(text, (event as CustomEvent<Moved>).detail)
})
```

## The pictures of a film

`film` draws a diagram that plays as the pictures of a video: one camera from the first frame to the last, which
closes on each step, glides to the next and ends on the whole diagram. It gives no video. A page asks it for the
picture of each frame, draws that on a canvas and hands the canvas to an encoder: see
[a video](embedding.md#a-video). This is not [a film](embedding.md#a-film) a page plays, which is a player that goes on
by itself.

```ts
import { film } from 'tritone'

const text = 'story Sign in\nyou(laptop)[You]\napp(server)[App]\nstep Ask\n  you -> app: email and password'
const movie = await film(text, { frame: [1920, 1080], zoom: 2 })
const frames = Math.ceil(movie.seconds * 30)
const first = movie.at(0) // a whole SVG, 1920 by 1080, still
const last = movie.at((frames - 1) / 30)
```

`FilmOptions`, what a film is asked for with:

| Option | Is |
| --- | --- |
| `frame: [width, height]` | The size of a picture, in pixels |
| `zoom?: number` | How many pixels of the frame stand for one of a screen, which is what sizes a label: 2 for a frame of 1080 lines read as a stage of 540. Without it, the shorter side of the frame is a screen of 540 pixels |
| `clear?: [top, foot]` | How much of the frame a page writes its words over, at the top and at the foot, in pixels of the frame. The camera holds who plays between the two, and a message on its way is between them in every picture. The picture still fills the frame, and the rest of the diagram may show in those two bands: a page lays a paper of its own there, in `colours`, before it writes. Without it, nothing |
| `lasts?: number[]` | How long each step is held at the least, in seconds: the time the words a page writes of it take to read. Without it, a step lasts what its messages take, and a second of rest |
| `model?: string` | `'flat'` for the [flat view](language.md#the-flat-view), as in `render` |
| `links?: boolean` | Every link from the first step, as in `render` |
| `flow?: number` | Which [flow](language.md#flows) of a story that has them, counted from 0. A film is of one flow: without it, or past the last, the first |

`Film`, what it gives. Every word of it is plain text, with the marks of [marked words](language.md#marked-words) taken
out:

| Member | Is |
| --- | --- |
| `title: string` | The title of the diagram, `''` when it has none |
| `subtitle?: string` | Its subtitle |
| `flow?: { title: string; subtitle?: string }` | The flow the film is of, for a story that has flows |
| `seconds: number` | How long the film lasts |
| `leaves: number` | The second the camera leaves the last step for the whole diagram, which the film ends on |
| `steps: { from: number; to: number; title: string; say: string[] }[]` | Each step with the seconds it starts and ends at, each from where the one before ends and the last one to `leaves`. `say` is what the step says, and ends with its idea. A station of a trail that says nothing says the items of its card |
| `colours: Record<'light' \| 'dark', { paper: string; ink: string; soft: string }>` | The paper, the ink and the soft ink of a drawing in each theme, for the words a page writes over a picture |
| `at(second: number): string` | The picture of that second: a whole SVG of the size of the frame, still, with its own paper and both themes, as [a picture of `render`](embedding.md#theming) has. The same second is the same text, in any order. A second before the film is its first picture, and one past it its last; `NaN` throws |

A page asks twice when it writes words over the film: once for `steps`, to work out how long the words of each take to
read, and again with those seconds as `lasts`.

`film` rejects as [`render`](#errors) does for a text that does not draw: with a `TritoneError` and its line for a
story and a trail, and with an `Error` for what Mermaid refuses. A diagram with no step to play, a story of actors
alone or a flowchart, is a `TritoneError` too. What no film is made with is an `Error` that says what it was given:
a `frame` or a `zoom` that is not over 0, a `clear` that leaves the frame none of its height, a step that lasts no
number of seconds.

A picture carries no rule for a reader's preferences: a video is the same for whoever is sent it. Whether to make one
for a reader who asked for less motion is the page's to decide.

A picture is made to be drawn as an image. Put in the tree of a page instead, beside another, it keeps its light to
itself: the rules that light who plays are in an `@scope` of their own drawing. A browser that reads no `@scope`, as
Firefox before 146, draws a film with no light, and everything else of it.

## `tritone/highlight`

```js
import { highlight } from 'tritone/highlight'
```

`highlight(text: string, bad?: number): string` paints the text of a story for a `<pre>`: one `<span class="ln">` a
line, and a class a kind of token, `k` statement, `t` title, `a` actor, `d` kind, `s` label, `o` arrow, `n` value and
`c` comment, with no colour of its own. `bad` is the line of a mistake, counted from 1, as `line` of a
[`TritoneError`](#errors) gives it: the `<span>` of that line has the class `bad` too. The text is escaped, and
stripped of its tags the markup is the text again, character for character, so it can be painted behind a
`<textarea>`. A [trail](trail.md) is painted with the same classes, a milestone as an actor and a phase as a zone;
Mermaid text gets its comments painted and nothing else.
The live editor and these pages use it.

```js
import { highlight } from 'tritone/highlight'

const pre = document.querySelector('pre')
pre.innerHTML = highlight(pre.textContent) // the text the <pre> held, painted
```

## `tritone/advise`

```js
import { advise, BEST, MOST, WHOLE } from 'tritone/advise'
```

| Export | Is |
| --- | --- |
| `advise(text: string, model?: string): string[]` | One sentence for each limit a story is past, and `[]` when it reads well. Given the model it is drawn in, `'flat'`, it speaks of a map. A trail is told of too many milestones and of a card with too many items. Mermaid text gets `[]`, and a story with a mistake throws it, as `render` does |
| `BEST` | The numbers a story reads best with: `{ actors: 8, steps: 7 }` |
| `MOST` | The most one story holds: `{ actors: 12, steps: 12, characters: 280, map: 40, items: 4 }`, the characters said in a step, the actors of a map for a wide screen, and the items of a card of a trail |
| `WHOLE` | 20: the number of actors past which a story with [flows](language.md#flows) plays every flow on its whole map |

It says when a story has more than 12 actors, more than 12 steps, or more than 280 characters said in a step: see
[what one story holds](language.md#what-one-story-holds), which says why each number is what it is. The `==` around
[marked words](language.md#marked-words), which the player does not show, are not counted. In a story with
[flows](language.md#flows) the steps are counted in each flow, which a reader follows one at a time.

- **Too many actors are told apart**: a map, when no step plays anything between them; several stories on one
  floor, when a step starts with nobody the step before it in its flow used, which can be told as stories of their
  own or as flows of one; one story with too many in it otherwise.
- **Told that the story is drawn flat**, with the model as its second argument, it speaks of more than 12 actors as
  of a map: one for a wide screen, which holds up to 40, and past that a graph and its stories.
- **A trail** is told when it has more than 12 milestones, or a card more than 4 items: it counts them on its lines,
  so a mistake in one is not thrown.

Advice is for the writer, who decides: the story is still drawn. A sentence names a step by its number and a flow by
its letter, and quotes nothing of the text, so it can be shown or handed to a model as it is. The live editor shows
the sentences under the code, and the [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) hands
them to the model in its answer.

```js
import { advise } from 'tritone/advise'

const text = 'story Sign in\nyou(laptop)[You]\napp(server)[App]\nstep Ask\n  you -> app: email and password'
console.log(advise(text)) // [] when the story reads well
console.log(advise(text, 'flat')) // the same, for a story drawn flat
```

## `tritone/markdown-it`

```js
import MarkdownIt from 'markdown-it'
import tritone from 'tritone/markdown-it'

const md = new MarkdownIt()
md.use(tritone, { host: 'https://diagrams.example.com' })
```

The default export is a plugin of markdown-it: a fenced block tagged `tritone` becomes the diagram, and a word after
the tag is the model it is drawn in. Its options are a `MarkdownOptions`, one of two:

| Options | Write |
| --- | --- |
| `{ host: string, as?: 'iframe' \| 'image', height?: number }` | An iframe of the player, by default, or the image that plays by itself, `as: 'image'`, for a renderer that strips iframes. `host` is the address of a site that serves Tritone, with no slash at the end. The iframe is as wide as its place and 16 by 10, and 560 pixels tall at least; `height` gives it that height at any width instead, in pixels. The `title` of the iframe and the `alt` of the image are the title of the story or of the trail, and "Tritone diagram" for Mermaid text and for a story with no title |
| `{ as: 'element' }` | The text itself in a `<pre class="tritone">`, for a page that loads Tritone and calls [`run()`](#drawing) |

It depends on no version of markdown-it. See [the Markdown plugin](embedding.md#2-markdown-plugin).

## `tritone/server`

```js
import { handleStore, handleSvg, iconsOf } from 'tritone/server'
```

`handleSvg` and `handleStore` are written against the standard `Request` and `Response`, so they run on Bun, Deno,
a worker of Cloudflare and Node 20.12 or later. [Frameworks](frameworks.md#a-server) puts them behind a server.

| Export | Is |
| --- | --- |
| `handleSvg(request: Request, store?: Pick<Store, 'get'>): Promise<Response>` | `GET …/<source>.svg`: the SVG of a story or of a trail that plays by itself, and with `?model=flat` the same drawn flat. The source is what [`unpack`](#addresses) reads. A source that names a kept diagram is read from `store`. This is the [Markdown image](embedding.md#3-markdown-image) |
| `handleStore(request: Request, store: Store): Promise<Response>` | `PUT …/<name>` with the bytes of a sealed diagram, then `GET …/<name>`: the store of the [diagrams kept sealed](embedding.md#a-diagram-kept-sealed) |
| `iconsOf(text: string): Promise<IconPack[]>` | The icons a story or a trail names, of the packs registered where it runs, as packs that hold nothing else: for a page that may fetch no pack, which registers each and draws the text as the server would |
| `Store` | What keeps the bytes of sealed diagrams under their names, a folder or a bucket: `get(name)`, which gives a promise of the bytes, or of `undefined` for a name it has not got, and `put(name, bytes)`, a promise once they are kept. A `get` that throws or gives `null` is a store that did not answer, and the picture says so |

## `tritone/icons/<pack>`

```js
import { registerIcons } from 'tritone'
import tech from 'tritone/icons/tech' with { type: 'json' }

registerIcons(tech)
```

Each pack is JSON in Iconify's format, an [`IconPack`](#types): `tritone/icons/general`, `tritone/icons/tech` and
`tritone/icons/k8s`. Node and Deno import JSON only with `with { type: 'json' }`, in a loader too,
`() => import('tritone/icons/tech', { with: { type: 'json' } })`; a bundler and Bun take it with or without.
`tritone` registers none. A page registers a pack, or a loader that fetches it the first time a
text names one of its icons, as [icon packs](plugins.md#icon-packs) shows. [The kit of icons](icons.md) lists every
name, and the licence of each set it takes from.

## What a page loads

The package has five entries of code, and each carries what it needs and nothing else. The weights are minified and
compressed with gzip, measured in December 2026; a test holds every one of them to a budget.

| Entry | Holds | Weight |
| --- | --- | --- |
| `tritone` | The [API](#tritone), and all a story needs | 51.8 kB |
| `tritone/highlight` | `highlight` | 0.8 kB |
| `tritone/advise` | `advise`, and the numbers it advises with: the story parser, which asks the layout where the actors of a zone stand, and its limits | 6.1 kB |
| `tritone/markdown-it` | The [Markdown plugin](embedding.md#2-markdown-plugin) | 0.7 kB |
| `tritone/server` | `handleSvg` draws a [Markdown image](embedding.md#3-markdown-image) of a story or a [trail](trail.md). `iconsOf` returns packs holding just the [icons](plugins.md#icon-packs) it names. `handleStore` serves [diagrams kept sealed](embedding.md#a-diagram-kept-sealed) | 28.3 kB |

If `detect(text)` returns `graph`, load [Mermaid](graph.md) before calling `render` or `mount`. The page supplies
Mermaid. Tritone fetches its own drawing code with `import()` as it needs it.

- A graph in space needs the graph pipeline once, 16.2 kB, and the model the text is drawn in, 0.8 to 1.5 kB
  for a built-in model. A model added with [`registerModel`](plugins.md#models) is there from the start.
- A graph drawn as a map uses the graph pipeline and the [flat view](language.md#the-flat-view) of a story.
  Tritone fetches that view the first time a story or a graph is asked for flat, 6.0 kB.
- A [sequence diagram](graph.md#sequencediagram) uses the graph pipeline and is drawn as a story is: on its floor,
  or with the flat view when it is asked flat. The model it is asked in is fetched too, though none draws it.
- Stories and [trails](trail.md) need neither Mermaid nor the graph pipeline. Tritone fetches the trail pipeline
  at the first trail, 10.6 kB. It draws both the road and the flat chart.
- [`film`](#the-pictures-of-a-film) is in `tritone`, and how a film is directed is not: Tritone fetches what
  directs a film the first time one is asked for, 3.4 kB.

`tritone/server` also fetches the trail pipeline at the first trail and the flat view of a story at the first
flat story. `detect`, `arrange`, `encode` and `decode` answer at once and fetch nothing.

The packs of the [kit of icons](icons.md) are entries too, `tritone/icons/general`, `tritone/icons/tech` and
`tritone/icons/k8s`, a pack each, 10.6 kB (`k8s`) to 61.8 kB (`tech`). `tritone` registers none: a page that
registers one behind a loader fetches it the first time a text names one of its icons, and one that registers none
pays nothing for them.

A bundler that splits code, as Vite, Rollup, webpack, esbuild and Bun do, turns each of those fetches into a file
of its own: the weights above are what a page of such a project loads.

For a page with no bundler, the package holds the library as one file, `dist/tritone.js`, with every part inside
it: 88.4 kB, one request, and nothing fetched later. It is the simplest to copy and the quickest to start, and a CDN
serves it as it is: see [install](quick-start.md#install). In a checkout of the source, `pnpm run build` writes the
same file, with the Bun the checkout installs:

```bash
pnpm exec bun build src/index.ts --outfile dist/tritone.js --target browser --minify
```

To have the parts as files that are fetched when a text needs them, a page imports the entry of the package
itself, `dist/index.js`. Copy the whole folder `dist` next to the page, not that file alone: the files ask for
each other by name. They are the five entries built together, so that what two of them hold is one file, and a
pack registered with `tritone` is the one `tritone/server` draws with. A page of stories then fetches 10 of them,
55.2 kB in all, and a first graph adds the pipeline and one model. All but the entry are asked for only once it
has arrived, so the first story is drawn one round trip later than from the one file: fewer bytes, for a slower
start.

The package carries the declarations of every entry for TypeScript, `dist/<entry>.d.ts`, the packs of icons as
JSON with the notices of their licences beside them, in `dist/icons`, and these pages, in `docs`.

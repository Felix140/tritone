# Your own controls

Draw Back, Next and Play of your own around a Tritone player: `mount` gives a handle, and its commands and snapshot
drive your buttons.

Mount the diagram with `controls: false`, so the player draws none of its own buttons, and keep what `mount` gives.
That handle has a command for each control of the player, a snapshot that says what to draw, `subscribe` to hear of
each change, and `destroy()` to let the diagram go. Your buttons call the commands and draw themselves from the
snapshot. Every example on this page is whole: its markup, then its module, which you can paste as they are.

## A toolbar under a story

```html
<div id="diagram" style="height: 420px"></div>
<div role="group" aria-label="Steps of the diagram">
  <button type="button" id="back">Back</button>
  <button type="button" id="play">Play</button>
  <button type="button" id="next">Next</button>
  <span id="count"></span>
</div>
<script type="module" src="./toolbar.js"></script>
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

const [back, play, next, count] = ['back', 'play', 'next', 'count'].map((id) => document.getElementById(id))
const player = await mount(document.getElementById('diagram'), text, { canvas: true, controls: false })

if (hasSteps(player)) {
  const draw = () => {
    const { step, steps, hasPrevious, hasNext, playback, reducedMotion } = player.getSnapshot()
    count.textContent = `Step ${step + 1} of ${steps}`
    play.textContent = playback === 'playing' ? 'Pause' : 'Play'
    // a button with nothing to do says so, and keeps the keyboard, which a disabled one would drop to the page
    back.setAttribute('aria-disabled', String(!hasPrevious))
    next.setAttribute('aria-disabled', String(!hasNext))
    // for a reader who asked for less motion every step is drawn still: there is nothing to play
    play.setAttribute('aria-disabled', String(reducedMotion))
  }
  draw() // the first read: a listener hears only of what changes after it came
  player.subscribe(draw)
  back.addEventListener('click', () => player.previous())
  next.addEventListener('click', () => player.next())
  play.addEventListener('click', () => {
    const { playback, reducedMotion } = player.getSnapshot()
    if (reducedMotion) return
    if (playback === 'playing') player.pause()
    else player.play()
  })
}
```

What it does:

- **`controls: false`** leaves the player with no button, no row of steps and no line of keys: the toolbar is
  yours. The words beside the scene stay, its title, the step and what is said at it, for the reader and for a
  screen reader: [the scene alone](#the-readers-choices) puts them away. **`canvas: true`** gives the scene the room
  of its element, which is why the element has a height.
- **`hasSteps(player)`** says that the handle has steps, as the handle of a story, a trail and a sequence diagram of
  Mermaid has. A graph has none: see [what each diagram offers](#what-each-diagram-offers).
- **`draw`** reads `getSnapshot()` and writes the count and the buttons. It runs once, then after each change,
  whatever made it: one of your buttons, a key in the scene, a step that ends. So the toolbar follows the reader as
  well as your page.
- **The buttons call commands.** `previous()` and `next()` go one step, as **Back** and **Next** do, and change
  nothing at either end. `play()` and `pause()` run the step and hold it, as the player's own button does.
- **The scene keeps its keys.** In it `←` and `→` change the step, `Space` pauses the step and plays it on, or plays
  it again once it has ended, and `R` plays it again. The count follows them.

The toolbar keeps the [rules for a toolbar](#rules-for-a-toolbar). [Frameworks](frameworks.md) has the same toolbar
in React, Next.js, Vue, Nuxt, Svelte, SvelteKit, Angular and Astro.

## What each diagram offers

What your toolbar can offer depends on the player `mount` drew. A check of the handle says it, each true or false
apart from the others:

| Diagram | `hasSteps` | `hasCanvas` | `hasChoices` | `hasPositions` | `hasSelection` |
| --- | --- | --- | --- | --- | --- |
| A [story](language.md), on its floor or flat | Yes | As a canvas | As a canvas, and in a page every link at once | As a canvas | No |
| A [trail](trail.md) | Yes | As a canvas | As a canvas | No | No |
| A [sequence diagram](graph.md#sequencediagram) of Mermaid | Yes | As a canvas | As a canvas, and in a page every link at once | As a canvas | No |
| The [map](models.md#flat) of a graph | No: its one step plays for ever | As a canvas | As a canvas | As a canvas | Yes |
| A graph in [space](models.md) | No | As a canvas | No | No | Yes |
| A [diagram type](plugins.md#diagram-types) your page registered | No | No | No | No | No |

`isHandle` is true of every one but the last. Each check gives the handle commands of its own:

| Check | The handle has | See |
| --- | --- | --- |
| `isHandle` | `view`, `destroy()`, `getSnapshot()`, `subscribe(listener)` | [Follow the player](#follow-the-player), [let a diagram go](#let-a-diagram-go) |
| `hasSteps` | `step`, `titles`, `flows`, `show(step)`, `previous()`, `next()`, `replay()`, `play()`, `pause()`, `stop()`, `hold(on)` | [Steps and flows](#steps-and-flows), [play, pause and stop](#play-pause-and-stop) |
| `hasCanvas` | `zoomIn()`, `zoomOut()`, `fit()` | [Zoom and fit](#zoom-and-fit) |
| `hasChoices` | `setMotion(on)`, `setBare(on)`, `setLinks(on)` | [The reader's choices](#the-readers-choices) |
| `hasPositions` | `resetPositions()` | [Put the actors back](#put-the-actors-back) |
| `hasSelection` | `select(id)` | [Select a node](#select-a-node) |

Where a check is true, the snapshot says what has something to do now: `hasPrevious` and `hasNext`,
`canSetMotion`, `canSetBare` and `canSetLinks`, `canResetPositions`. [The API reference](api.md#the-handle) gives
every signature.

- **Ask the handle, not the text.** Which player draws a text depends on more than its type: a Mermaid text is a
  sequence diagram played as a story, a map drawn `flat`, or a graph in space.
- **No cast in TypeScript.** What `mount` gives is `unknown` until a check says what it is, and each check narrows
  it to the type of what it can do: `Handle`, `StepHandle`, `SelectionHandle`, `CanvasHandle`, `ChoiceHandle` or
  `PositionHandle`.
- **A map has no steps.** A graph drawn as a [map](models.md#flat) plays its one step for ever: `hasSteps` is false
  for it, and `hasSelection` true, as for a graph in space.
- **A type of your own is yours.** The checks read what the player said of itself, never the text, so a
  [diagram type](plugins.md#diagram-types) your page registered passes none of them, even when it takes over the
  text of a story. Your page knows its handle from that type. And a check is never true of a player that lacks the
  commands it promises.
- **A trail is made to be presented.** [Present it](trail.md#present-it) says what a speaker does, and Motion makes
  each step [a slide](trail.md#a-trail-as-slides).

## Steps and flows

A menu of the steps, and one of the flows of a story that has some:

```html
<div id="diagram" style="height: 420px"></div>
<nav aria-label="Flows of the diagram" id="flows"></nav>
<nav aria-label="Steps of the diagram" id="steps"></nav>
<script type="module" src="./menu.js"></script>
```

```js
import { hasSteps, mount } from 'tritone'

const text = `story Sign in and out
you(laptop)[You]
app(server)[App]
users(database)[Users]
flow Sign in
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash
flow Sign out
step Leave
  you -> app: sign me out
  app --> you: the cookie, cleared`

const player = await mount(document.getElementById('diagram'), text, { canvas: true, controls: false })
if (hasSteps(player)) {
  for (const [step, title] of player.titles.entries()) {
    const button = document.getElementById('steps').appendChild(document.createElement('button'))
    button.type = 'button'
    button.textContent = title || `Step ${step + 1}` // a step written before any `step` line has no title
    button.addEventListener('click', () => player.show(step))
  }
  for (const { title, first } of player.flows) {
    const button = document.getElementById('flows').appendChild(document.createElement('button'))
    button.type = 'button'
    button.textContent = title
    button.addEventListener('click', () => player.show(first))
  }
}
```

- **`show(step)`** plays a step from its start, counted from 0 through every flow: the first step of the second flow
  is the one after the last step of the first. A number before the first step shows the first, one past the last
  shows the last, and `NaN` or a number that is not whole, as `1.5`, changes nothing.
- **`previous()` and `next()`** go one step, as **Back**, **Next**, `←` and `→` do, from the last step of a flow to
  the first of the next and back. At either end they change nothing: the drawing, its clock and a pause stay as they
  are.
- **`replay()`** plays the step on screen again from its start, as `R` does.
- **`step`** is the step on screen, counted from 0.
- **`titles`** is the title of each step, in order, and `''` for a step with none. **`flows`** is each flow of a
  story that has them, with its `title`, its `subtitle` where it has one, and `first`, its first step among all the
  steps. A trail and a sequence diagram have no flow.

Each command changes what a press would: the step, its words, its metrics, the step marked current, the names of
**Back** and **Next**, and the [snapshot](#follow-the-player), once. None moves the keyboard: it stays on your
button.

The titles are plain text, the player's own: the steps of a [trail](trail.md), from its start to its goal, and those
of a [sequence diagram](graph.md#sequencediagram), a message each. Write them with `textContent`, never with
`innerHTML`.

A story with actors alone has no step: `titles` is empty, and the player shows its one still drawing as step 0. A
trail opens on the milestone marked `now`, or on its start, which is step 0, unless your page asks for a `step`. The
[map](models.md#flat) of a graph has none of these: its one step plays for ever.

## Play, pause and stop

Three commands run the step on screen. Each changes what the player's own button would say, and the snapshot, once,
and leaves the keyboard on your button:

- **`pause()`** holds the step where it is: its messages, its camera and, in a [film](#a-film-with-a-transport-bar),
  the step after it, in the rest after a step too. A paused story changes nothing for a second `pause()`.
  `hold(true)` is the same.
- **`play()`** goes on from where the step was held, to the second. Once the step has played all it has, it plays it
  again from its start, as the button does, but in a film, which goes on to its next step by itself. While a step
  plays it changes nothing. `hold(false)` is the same, but leaves a step that has played all it has as it is.
- **`stop()`** ends a film, which goes on to no other step by itself, and shows the first step at its start, paused,
  until the next command. `play()` plays it from there, and **Back**, **Next** and `show()` show a step that plays.
  The first step is drawn whole at once, with no actor coming or going, and under [Motion](embedding.md#motion) the
  camera is on its first shot. Where the actors stand, the text and Motion stay as they are. For a reader who asked
  for less motion the first step is drawn still, as every step is.

A step your page shows plays, after a pause and after `stop()` too, as one the reader picks does. Your page calls
commands and never clicks in the scene: a click there is the reader's, and takes a film.

### A film with a transport bar

`play: true` mounts a film: Motion on, and each step goes on to the next by itself. With `controls: false` the film
is your page's: nothing the reader does in the scene takes it, and your buttons hold it, stop it and start it again.

```html
<div id="diagram" style="height: 420px"></div>
<div role="group" aria-label="The film of the diagram">
  <button type="button" id="run">Pause</button>
  <button type="button" id="stop">Stop</button>
  <button type="button" id="again">From the start</button>
</div>
<script type="module" src="./film.js"></script>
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

const element = document.getElementById('diagram')
const [run, stop, again] = ['run', 'stop', 'again'].map((id) => document.getElementById(id))
let player

// a film that rests on a step that has ended goes on by itself: it is going, and Pause holds it there too
const going = () => {
  const { playback, film } = player.getSnapshot()
  return playback === 'playing' || (film && playback === 'ended')
}
const draw = () => {
  const { playback, reducedMotion } = player.getSnapshot()
  run.textContent = going() ? 'Pause' : playback === 'paused' ? 'Play' : 'Replay'
  run.setAttribute('aria-disabled', String(reducedMotion))
}
const start = async () => {
  const film = await mount(element, text, { canvas: true, play: true, controls: false })
  if (!hasSteps(film)) return // a later press took the element first, and its mount gives the handle
  player = film
  draw()
  player.subscribe(draw)
}

await start()
run.addEventListener('click', () => {
  if (player.getSnapshot().reducedMotion) return
  if (going()) player.pause()
  else player.play()
})
stop.addEventListener('click', () => player.stop())
again.addEventListener('click', start) // the film again, from its first step
```

A film rests on each step once it has played all it has, and then goes on. For those seconds the snapshot says
`'ended'` with `film`: `pause()` holds it there, and `play()` changes nothing.

Nothing starts a film again once it is stopped, and none comes back once the reader took it. A page that wants one
mounts the text again with `play: true`, which gives a new handle, as **From the start** does above. The window holds
a film while less than half of it is in sight, and gives it back once it is. A pause and a stop are your page's, and
coming back into sight undoes neither: a film played out of sight waits there, and goes on from where it was once it
is back.

One option and four commands start, hold and end what plays, each for something else:

| Command | Does |
| --- | --- |
| `play: true`, an option of `mount` | Starts [a film](embedding.md#a-film): Motion on, and each step goes on to the next by itself. With the player's own controls the reader's first press takes it, and it stays on its step; with `controls: false` it is the page's, and nothing the reader does takes it. `film` of the snapshot says whether it goes on. A film the reader may take, on a page they scroll on from, is mounted with [`scroll: 'page'`](embedding.md#a-page-that-keeps-its-scroll) too: Motion stays on once it is taken, and its camera moves the view |
| `pause()` | Holds the step where it is, and a film with it, in its rest after a step too. `play()` goes on from there, to the second |
| `replay()` | Plays the step on screen again from its start, as `R` does. A film goes on from it |
| `stop()` | Ends a film for good, and shows the first step at its start, held. Only a new `mount` with `play: true` starts another |
| `setMotion(false)` | Ends a film as well, but on the step on screen, which plays on unless its page holds it: the camera lets go, and the whole drawing is back. Where `canSetMotion` is true |

A film only to watch, which the reader cannot take at all, is [another case](embedding.md#a-film): `inert`, with a
button of the page outside it.

## Zoom and fit

```html
<div id="diagram" style="height: 420px"></div>
<div role="group" aria-label="View of the diagram">
  <button type="button" id="zoom-in">Zoom in</button>
  <button type="button" id="zoom-out">Zoom out</button>
  <button type="button" id="fit">Show the whole diagram</button>
</div>
<script type="module" src="./zoom.js"></script>
```

```js
import { hasCanvas, mount } from 'tritone'

const text = `story Sign in
you(laptop)[You]
app(server)[App]
step Ask
  you -> app: email and password
step Keep
  app --> you: a session cookie`

const player = await mount(document.getElementById('diagram'), text, { canvas: true, controls: false })
if (hasCanvas(player)) {
  document.getElementById('zoom-in').addEventListener('click', () => player.zoomIn())
  document.getElementById('zoom-out').addEventListener('click', () => player.zoomOut())
  document.getElementById('fit').addEventListener('click', () => player.fit())
}
```

`zoomIn()`, `zoomOut()` and `fit()` do what **Zoom in**, **Zoom out** and **Show the whole diagram** do, and `+`,
`-` and `0`, by the same factor and within the same limits. Every canvas has them, `hasCanvas(handle)`; a player in
a page, with no `canvas: true`, has none.

- Each takes the view there over a few frames, as a press does, and in one frame for a reader who asked for less
  motion. Each leaves the keyboard on your button.
- None moves an actor or a node, none is told as a move, and none plays a step again: a story keeps its step and its
  clock, a graph in space its angle and the node selected.
- Under [Motion](embedding.md#motion) the view is then the reader's, as after their own zoom, until the next step,
  where the camera takes it again. A film goes on to that step by itself.
- `view` of the handle says where the view went, for the next `mount`.

With `controls: false` a graph in space draws neither its two buttons that zoom nor the one that shows the whole
drawing: they take no room, and the keyboard does not stop on them. Its panel, its legend and its keys stay, and its
scene still takes the keyboard, a pinch and a drag. A story with `controls: false` draws none of its controls, and
neither does the [map](models.md#flat) of a graph, whose side and keys stay.

## The reader's choices

A reader makes three choices on the player's own controls: Motion, the scene alone and every link at once. Your page
sets them with `setMotion(on)`, `setBare(on)` and `setLinks(on)`, where `hasChoices(handle)` is true:

```html
<div id="diagram" style="height: 420px"></div>
<div role="group" aria-label="Choices of the diagram">
  <button type="button" id="motion" aria-pressed="false">Motion</button>
  <button type="button" id="alone" aria-pressed="false">The scene alone</button>
  <button type="button" id="links" aria-pressed="false">Every link at once</button>
</div>
<script type="module" src="./choices.js"></script>
```

```js
import { hasChoices, mount } from 'tritone'

const text = `story Sign in
you(laptop)[You]
app(server)[App]
users(database)[Users]
step Ask
  you -> app: email and password
step Check
  app -> users: find the user
  users --> app: the hash`

const [motion, alone, links] = ['motion', 'alone', 'links'].map((id) => document.getElementById(id))
const player = await mount(document.getElementById('diagram'), text, { canvas: true, controls: false })

if (hasChoices(player)) {
  const draw = () => {
    const snapshot = player.getSnapshot()
    // draw only the buttons that do something now, each pressed or not
    motion.hidden = !snapshot.canSetMotion
    motion.setAttribute('aria-pressed', String(snapshot.motion))
    alone.hidden = !snapshot.canSetBare
    alone.setAttribute('aria-pressed', String(snapshot.bare))
    links.hidden = !snapshot.canSetLinks
    links.setAttribute('aria-pressed', String(snapshot.links))
  }
  draw()
  player.subscribe(draw)
  motion.addEventListener('click', () => player.setMotion(!player.getSnapshot().motion))
  alone.addEventListener('click', () => player.setBare(!player.getSnapshot().bare))
  links.addEventListener('click', () => player.setLinks(!player.getSnapshot().links))
}
```

- **`setMotion(on)`** turns [Motion](embedding.md#motion) on, `true`, and the step on screen plays again from its
  start with the camera that follows it. The camera moves the view, and a view that is moved keeps one finger and the
  wheel: a page its reader scrolls past mounts the story with
  [`scroll: 'page'`](embedding.md#a-page-that-keeps-its-scroll). `false` turns it off: the camera lets go, nobody stands lit, the whole
  drawing is back, and a [trail](trail.md#a-trail-as-slides) writes its step again with every card. Motion off ends
  a film for good, on the step on screen, which plays on unless your page holds it: unlike `stop()`, the step stays.
- **`setBare(on)`** puts the words away, `true`, for [the scene alone](embedding.md#the-scene-alone), and brings them
  back, `false`, as `Esc` does. A keyboard that was on a part of the words, as the list of the flows, goes to the
  player, and the list closes. It is not `controls: false`: that one draws no control, this one puts the words away,
  and a page may ask for both.
- **`setLinks(on)`** draws [every link at once](embedding.md#every-link-at-once), `true`, or each as the story
  reaches it, `false`. The step on screen plays again from its start over them, as after a press.

Each does what its control does, changes the [snapshot](#follow-the-player) once, and leaves the keyboard on your
button. Each changes nothing where the player does not offer that choice now, for the value it has already, and for a
value that is not `true` or `false`. The snapshot says which the player offers, `canSetMotion`, `canSetBare` and
`canSetLinks`, and what each is, `motion`, `bare` and `links`:

| Choice | Offered by |
| --- | --- |
| Motion | A story, a trail and a sequence diagram as a canvas, while the reader has not asked for less motion: never for a reader who asked for it, nor on the map of a graph, which has no step to follow |
| The scene alone | A story, a trail, a sequence diagram and the map of a graph as a canvas |
| Every link at once | A story of more than one step where a message travels, in a page or as a canvas. Not a trail, whose road is its one link, nor the map of a graph, which draws every link always |

A choice your page sets stays with the element, as one the reader made does: the story mounted there next has it,
and another element has its own.

## Select a node

A page that lists the nodes of a Mermaid graph beside it, as a sidebar does, keeps its list and the graph on the
same node with `select(id)`, where `hasSelection(handle)` is true: a graph in space and its
[map](graph.md#drawn-flat) alike, so the list holds while the reader goes from one model to the other.

```html
<div id="diagram" style="height: 420px"></div>
<ul id="nodes" aria-label="Nodes of the diagram">
  <li><button type="button" data-node="web" aria-pressed="false">Web</button></li>
  <li><button type="button" data-node="api" aria-pressed="false">API</button></li>
  <li><button type="button" data-node="db" aria-pressed="false">Orders DB</button></li>
</ul>
<script type="module" src="./select.js"></script>
```

```js
import mermaid from 'mermaid'
import { hasSelection, initialize, mount } from 'tritone'

initialize({ mermaid })
const text = `flowchart LR
  web[Web] --> api[API]
  api --> db[(Orders DB)]`

const rows = [...document.getElementById('nodes').querySelectorAll('button')]
const player = await mount(document.getElementById('diagram'), text, { canvas: true })
if (hasSelection(player)) {
  const mark = () => {
    const { selected } = player.getSnapshot()
    for (const row of rows) row.setAttribute('aria-pressed', String(row.dataset.node === selected))
  }
  mark()
  player.subscribe(mark)
  for (const row of rows) {
    // a second press on the node selected lets it go
    row.addEventListener('click', () =>
      player.select(row.dataset.node === player.getSnapshot().selected ? null : row.dataset.node),
    )
  }
}
```

- **`select(id)`** selects the node whose id is that string, `'0'` among them, as a press on it does: it is lit
  with its links, it says it is pressed, and the side says it. A number is the place of a bar among the items of a
  model that draws bars, as [`matrix`](models.md#matrix) does. `select()` and `select(null)` select none.
- An id no node has, a number that is no bar (a map draws none) and the node already selected change nothing: the
  side is not written again, and no listener is called.
- The keyboard stays on your control, and nothing moves: the text, where the nodes stand and the view stay as they
  are, and no `tritone:move` is sent.
- **`selected`** of the snapshot is the id, the place of a bar, or `null`. A press, `Enter` and `Space`, `Esc`, a
  link of the side and `select` change it alike, and the listeners hear of it once; a pointer that hovers and a drag
  do not.

A page that mounts the text again, in another model, selects the node again with the new handle: a selection is the
player's, and is not kept with the element. A [sequence diagram](graph.md#sequencediagram) plays as a story, and has
no node to select. [Selection](graph.md#selection) says what a graph does with a node selected.

## Put the actors back

A reader drags the actors of a story to other cells, and puts every one back with **Put the actors back**, which
`controls: false` hides with the rest. Your page offers its own with `resetPositions()`, where
`hasPositions(handle)` is true: a story, on its floor or flat, a [sequence diagram](graph.md#sequencediagram) and
the [map](graph.md#drawn-flat) of a graph, as a canvas.

```html
<div id="diagram" style="height: 420px"></div>
<button type="button" id="reset" aria-disabled="true">Put the actors back</button>
<script type="module" src="./reset.js"></script>
```

```js
import { arrange, hasPositions, hasSteps, mount } from 'tritone'

let text = `story Sign in
you(laptop)[You]
app(server)[App]
step Ask
  you -> app: email and password
step Keep
  app --> you: a session cookie`

const element = document.getElementById('diagram')
const reset = document.getElementById('reset')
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

// each move, and the actors put back, is written into the text, and the text is drawn again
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

- **`resetPositions()`** is the button's own function: every actor goes back where it stood before the first
  drag, in its cell of the text, and an actor the text gives no cell to where the layout puts it. The element is
  sent the one [`tritone:move`](embedding.md#a-move-kept-in-the-text) the button sends, with no `id`, the model,
  and `[]` for an actor with no cell of its own, so your page writes it back with `arrange`, as after a drag, and
  gets its text back to the byte.
- **`canResetPositions`** of the snapshot is `true` once a drag is let go, and `false` once every actor is back. A
  drag the browser takes from the reader moves nothing, and changes nothing of it.
- With every actor home, and while the reader holds one, `resetPositions()` changes nothing and sends nothing.
- The step on screen stays, and plays again from its start with the actors in their places, as after a drag: a pause
  is lifted, as by any step shown. The keyboard stays where it is, and so does the part of the drawing the reader
  zoomed to, which under Motion the camera takes again, as at any step. Unlike `fit()` it leaves the view to the
  reader, and unlike `stop()` it leaves the step and a film.
- The player remembers where the actors stood across every mount of a text `arrange` gave in the element, so a page
  that writes each move and mounts the text again puts them back where the writer had them. A text changed in any
  other way starts from the places it says. A handle a later mount replaced, and one let go, put back nothing of
  what came after.

The button says it has nothing to do with `aria-disabled`, not `disabled`: a button that is disabled while it has the
keyboard drops it to the page, the moment the actors are back.

## Follow the player

`getSnapshot()` says the player's state: the step, whether **Back** and **Next** can go, whether the step plays.
`subscribe(listener)` calls the listener after each change, whatever made it: a key, a button of the player, a
command of your page, a film that goes on by itself, a step that ends, the reader's setting of motion.

```html
<div id="diagram" style="height: 420px"></div>
<p id="state"></p>
<script type="module" src="./follow.js"></script>
```

```js
import { hasSteps, mount } from 'tritone'

const text = `story Sign in
you(laptop)[You]
app(server)[App]
step Ask
  you -> app: email and password
step Keep
  app --> you: a session cookie`

const state = document.getElementById('state')
const player = await mount(document.getElementById('diagram'), text, { canvas: true })
if (hasSteps(player)) {
  const draw = () => {
    const { step, steps, playback } = player.getSnapshot()
    state.textContent = `Step ${step + 1} of ${steps}, ${playback}`
  }
  draw() // the first read: a listener hears only of what changes after it came
  const unsubscribe = player.subscribe(draw)
  // when the line leaves the page
  window.addEventListener('pagehide', unsubscribe, { once: true })
}
```

- **A read is cheap and stable.** `getSnapshot()` gives the same frozen object as long as nothing in it changed, so
  two reads compare with `===`. Both functions work passed on alone, with no `bind`, as a store of React takes them:
  `useSyncExternalStore(player.subscribe, player.getSnapshot)`, which [React's recipe](frameworks.md#react) uses.
- **A listener is called once a change is over.** What one press, key or command changes together, as Motion turned
  on, which plays the step again, is one call, after which the listener reads `getSnapshot()`. None comes while
  nothing changes, and none for a frame: the end of a step is heard when the player sees it, which is when its
  button of Play changes. A change your page makes, as `show(2)`, is read at once, and heard once the turn is over.
- **A listener that throws** is reported, as an error the page did not catch, and the others are called all the
  same.
- **`subscribe` gives back the function that ends that listener**, which does nothing when called again. A later
  `mount` in the element and `destroy()` end every listener of the handle before them: a page that mounts again
  subscribes to the new handle. A handle that ended takes no listener, and its `getSnapshot()` says what the player
  said last.

Each field is there where the player has it: a player of steps says every one of `StepSnapshot`, and a graph says
`selected`. [The snapshot](api.md#the-snapshot) lists each field for each player. Where the reader moved an actor or
a node is not in a snapshot, only whether an actor stands elsewhere, `canResetPositions`:
[`tritone:move`](embedding.md#a-move-kept-in-the-text) tells where, for `arrange`.

## Let a diagram go

A page that takes a diagram away, as a route that changes, a dialog that closes or a component that goes, calls
`destroy()` of its handle:

```html
<dialog>
  <div id="diagram" style="height: 420px"></div>
  <button type="button" id="close">Close</button>
</dialog>
<button type="button" id="open">Show the diagram</button>
<script type="module" src="./dialog.js"></script>
```

```js
import { isHandle, mount } from 'tritone'

const text = `story Sign in
you(laptop)[You]
app(server)[App]
step Ask
  you -> app: email and password
step Keep
  app --> you: a session cookie`

const dialog = document.querySelector('dialog')
let player

document.getElementById('open').addEventListener('click', async () => {
  dialog.showModal()
  const handle = await mount(document.getElementById('diagram'), text, { canvas: true })
  if (!isHandle(handle)) return // a later mount took the element first
  if (dialog.open) player = handle
  else handle.destroy() // the dialog closed while the diagram was drawn
})
dialog.addEventListener('close', () => {
  player?.destroy()
  player = undefined
})
document.getElementById('close').addEventListener('click', () => dialog.close())
```

- **Everything the player started ends**: its listeners, the frame it waits for, the timer of a film, what watches
  its size and whether it is in sight, and what listens for the reader's setting of motion.
- **The element is as your page had it**: the markup of the player goes, and the element keeps its own attributes
  and classes, a class of Tritone's it had before the first mount, as `tritone-motion`, and its own `role`,
  `aria-label` and `tabindex`, or none. What the reader chose in the player, as the scene alone, goes with it. So
  does a focus that was in the diagram: your page puts it where the reader goes on.
- **An element Tritone draws in by itself needs no call**: `<tritone-diagram>` lets its diagram go once it is out of
  the page, and `run()` those whose element left the page the next time it runs. A diagram you drew with `mount` is
  yours to let go, in an element of theirs too.
- **Only the handle that holds the element lets it go.** Once a later `mount` drew in the element, the handle before
  it lets nothing go: what the diagram after it drew, its focus and its listeners are left alone. A second
  `destroy()` does nothing either. Every command of a handle let go or replaced does nothing, and its `step` and
  `view` still say where the reader was: a component a framework hides and shows again mounts its text there, as
  [the recipe of React](frameworks.md#react) does.
- **A mount can resolve late.** A page can be done with the element before `mount` resolves: a component taken away
  while Mermaid, a model or icons are fetched. The mount still draws once they come, so the page lets go the handle
  it gets late, as the dialog above does. A mount a later one overtook resolves to `undefined`, and has nothing to
  let go.

To show another text in the element, mount it over the last one, with no `destroy()` first: see the next section.
A [diagram type](plugins.md#diagram-types) your page registered gives a handle of its own, which has a `destroy` only
if that type wrote one.

## Another text in the element

Show another text over the last one, in the same element, with no `destroy()` first: the reader's choices stay with
the element. What you hand `mount` with the text depends on what the text is:

- **The same diagram, written again**: an edit, or a [move](embedding.md#a-move-kept-in-the-text) written back with
  `arrange`. Hand it the `step` and the `view` of the handle before, so the reader stays on the step and on the part
  of the drawing they were on. A step past the last of the new text opens on its last.
- **Another diagram**, the next of a guide: hand it neither. It opens as its first reader sees it, on its first
  step, or on the milestone marked `now` of a trail, with the whole drawing in sight.

```html
<textarea rows="8" cols="60" aria-label="The text of the diagram">story Sign in
you(laptop)[You]
app(server)[App]
step Ask
  you -> app: email and password</textarea>
<div id="diagram" style="height: 420px"></div>
<p id="mistake"></p>
<script type="module" src="./edit.js"></script>
```

```js
import { hasSteps, isHandle, mount } from 'tritone'

const source = document.querySelector('textarea')
const element = document.getElementById('diagram')
const mistake = document.getElementById('mistake')
let player

async function draw(text) {
  try {
    // the same diagram, written again: the reader stays on the step and the part of the drawing they were on
    const step = hasSteps(player) ? player.step : undefined
    const view = isHandle(player) ? player.view : undefined
    const handle = await mount(element, text, { canvas: true, step, view })
    if (isHandle(handle)) player = handle // undefined: a later text took the element first
    mistake.textContent = ''
  } catch (error) {
    // a text with a mistake draws nothing: the diagram before it stays, with its handle
    mistake.textContent = error.message
  }
}

source.addEventListener('input', () => draw(source.value))
await draw(source.value)
```

When two calls overlap on the element, only the latest draws, and the one before resolves to `undefined`: keep a
handle once `isHandle` says it is one. Each element has its own turn. A text with a mistake throws, and the diagram
before it stays, with its handle and your toolbar on it: [the API reference](api.md#errors) says what is thrown. A
move belongs to the text that drew the diagram the reader moved, never to one that has not drawn yet:
[a move kept in the text](embedding.md#a-move-kept-in-the-text) says how to keep both.

## Rules for a toolbar

Every example on this page keeps them, and so do the recipes of [frameworks](frameworks.md):

- **Real buttons, named in words.** Each control is a `button` with its name in words, and one drawn as an icon has
  an `aria-label`. The group says what they are for.
- **`aria-disabled`, not `disabled`.** A button with nothing to do says `aria-disabled="true"` and keeps the
  keyboard: one that is `disabled` while it has it drops it to the page, the moment **Next** reaches the last step.
  No command moves the keyboard either: it stays on your button, and a reader who wants the scene goes there with
  `Tab`.
- **No live region for the count.** The player says the words of each step to a screen reader as it shows them, and
  the count would say the step a second time.
- **Nothing to play under less motion.** For a reader who asked for less motion, `reducedMotion`, every step is drawn
  still: **Play** and **Replay** have nothing to do, Motion is not offered, and a film mounted then is the step it
  opens on.
- **Titles are text.** A title of `titles`, as a menu of steps shows it, is plain text: `textContent` writes it,
  never `innerHTML`.
- **Never `inert` on a scene the reader uses.** `inert` takes it from the keyboard and from a screen reader. Only
  [a film only to watch](embedding.md#a-film) is `inert`, and its **Pause** stands outside it.

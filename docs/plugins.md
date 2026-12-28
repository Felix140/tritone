# Plugins

Tritone has four extension points. Each is one function call, made once, before the diagrams are drawn.

| To add | Call | Size of the job |
| --- | --- | --- |
| A shape for the actors of a story and the milestones of a trail | [`registerKind`](#actor-kinds) | A few lines |
| Pictures that a text names: on the actors and zones of a story, on the milestones of a trail, on the nodes and groups of a graph view | [`registerIcons`](#icon-packs) | A pack in Iconify's format |
| A way to lay out a Mermaid graph in space | [`registerModel`](#models) | One function |
| A whole new diagram, with its own language | [`registerDiagram`](#diagram-types) | A parser and a renderer |

A plugin is an ordinary module that imports `tritone` and calls one of them. There is no manifest.

## Actor kinds

A kind is a colour family, a height, and a function that draws the shape standing on a point of the floor.

```ts
import tritone, { box, tube } from 'tritone'

tritone.registerKind('sensor', {
  tone: 'mint', // sky, amber, lilac, mint, coral or sand
  top: 0.7, // height in floor units: notes are pinned above it
  draw: (u, v) => box(u, v, 1.4, 0.7, 0.5) + tube(u, v, 0.25, 0.2, 0.5),
})
```

After that, `door(sensor)[Door sensor]` works in any story.

Four helpers do the isometric drawing, so shapes match the built-in ones:

| Helper | Draws |
| --- | --- |
| `box(u, v, w, d, h, z?, soft?)` | A box centred on floor point (u, v): `w` wide, `d` deep, `h` tall, from height `z`. Its upright edges are round, 0.16 of a floor unit or `soft` of one, and less on a box too thin for that: 0 gives it corners |
| `tube(u, v, r, h, z?, top?)` | An upright cylinder of radius `r`. With `top` it tapers, from `r` at its foot to `top` at its upper end: a bucket, a chimney |
| `ball(u, v, r, z)` | A sphere with its centre at height `z` |
| `iso(u, v, z?)` | The screen point `[x, y]` of a point in space, for anything else |

`draw` returns SVG markup. The faces carry the classes `t` (top), `l` and `r` (sides), which the theme fills from
the kind's tone: do not set colours yourself, or the shape will ignore the theme and the dark mode.

A shape is drawn twice, so it needs no outline of its own. First under itself with a line 5 units wide, of which
the half that reaches past the shape is seen: that is its contour. Then as `draw` gave it, each edge a pixel wide
at any size. A line that is no edge of the shape, a slot or a window, takes the class `mark`: it is thin, and it
is left out of the contour. Without that class it would be drawn 5 units wide under the shape, and show wherever
it reaches past a face.

A shape reads as a solid thing by its faces, not by dark edges inside it. So `box` and `tube` write one line more,
in the class `ridge`: a line of light where the top of a shape meets its sides, and down the edge of a box that
looks at the eye, which covers the dark edge the faces would draw there. A cylinder wide and tall enough has a
`gloss` down its side too, where the light falls on it. Neither is an edge, and both are left out of the contour as
a mark is. A shape you draw face by face, with `iso`, has the thin dark edges it always had.

A part of a shape may have another colour of the theme: put it in a group with the class of that colour, `k-sky`,
`k-amber`, `k-lilac`, `k-mint`, `k-coral` or `k-sand`, as the figures of a `crowd` are, each in its own. That is
still a name of the theme and no value, and `in` still gives the rest of the shape its colour.

A detail may be a small face instead, which reads better beside a heavy contour: a polygon or a path in one of
three more classes the theme fills. `bezel` is as dark as the line of the drawing, for a slot, a port or the
frame of a screen, and a group in that class makes every face inside it so. `display` is a lit screen, and `led`
a light. Such a face is in the copy under the shape too: keep it inside a face of the shape, where the shape
hides it.

From far, where a [canvas](embedding.md#the-canvas) leaves out the names, it leaves out these details too: every
mark, and every face in `bezel`, `display` or `led`. A group in `bezel` stays, with the faces of the shape in it,
since it is a part of the shape. So a part of the body that is dark, as the lid of a `laptop` or the body of a
`phone`, is a group in `bezel` around faces of the shape, never a face in that class, which would be gone from far.

The label of a message keeps clear of a shape, and knows it as the box its markup is drawn in: every `x,y` of a
polygon or a path, every circle and ellipse, both ends of every line. The helpers write nothing else. A shape
moved with a `transform`, or drawn with a `rect`, is not seen, and a label may lie over it.

A footprint of about 1.2 by 1.2 floor units sits well between its neighbours. `draw` must be pure: the same
arguments, the same markup, and no access to the page, because stories are also rendered on a server.

The [flat view](language.md#the-flat-view) draws the same shape: it asks for it at the corner of the floor,
`draw(0, 0)`, reads that box from its markup, and puts it on the card of its actor, in the square at its left, as
large as the square holds it, three quarters of its size on the floor at most, with the middle of the box on the
middle of the square. So a kind of your own needs nothing more there, and one whose markup says its whole box
stands in the middle of that square.

## Icon packs

A kind says what an actor is: a database, a queue, a bank. An icon says which one, Postgres, SQS or Stripe, with the
picture a reader already knows. It is a picture in two dimensions, drawn by somebody else, that a text names: the
mark of a product, of a technology, or a general sign. Icons come in packs, in the format of Iconify, as the
`@iconify-json/*` packages publish them, which is also what Mermaid's `registerIconPacks` takes. Tritone comes with a
[kit](icons.md) of three packs, general signs, the marks of technologies and the objects of Kubernetes, and
registers none of them by itself: a page registers the ones it wants.

```ts
import tritone from 'tritone'
import lucide from '@iconify-json/lucide/icons.json'

tritone.registerIcons(lucide)
// a pack that is fetched the first time a text names one of its icons: one of the kit, and one of the page's own
tritone.registerIcons({ prefix: 'logos', loader: () => import('tritone/icons/tech') })
tritone.registerIcons({ prefix: 'aws', loader: () => import('./aws-icons.json') })
```

After that a story names them, on an actor and on a zone: `files(storage)[Uploads] icon aws-s3`, and
`zone aws[AWS · eu-west-1] icon aws in amber`. [Icons](language.md#icons) says how each is drawn. A trail names them
on a [milestone](trail.md#the-shape-of-a-station), `milestone launch(browser)[Launch] icon rocket`. A Mermaid text
names them as Mermaid does, on a service or a group of `architecture-beta` and on a node of a flowchart:
`service db(logos:postgresql)[Orders DB]`, `user@{ icon: "lucide:user" }`. [Icons](graph.md#icons) in graph views
says how they are drawn there.

- **The format.** A pack is a `prefix` and its `icons` by name, each a `body` of SVG markup in a box `width` by
  `height`, from `left` and `top`. What an icon does not give is the pack's, and 16 by 16 when neither gives it.
  `aliases` are other names of its icons, `{ "home": { "parent": "house" } }`: another name draws the icon it names,
  and a drawing that names both writes it once. The turns and flips of an icon or of another name are not read, and
  another name of another name is no name.
- **The names.** A name is letters, digits, `_` and `-`, as an id is. A bare name is looked for in every pack, in
  the order they were registered, so the same text and the same packs give the same picture. `pack:name` is looked
  for in that pack alone. A pack registered again under its prefix replaces the one before, in its place.
- **The loader.** It is the page's own function, and it is called once: the first time a text names an icon that
  may be in its pack, `prefix:name` or a bare name no pack before it has, as the kind of an actor that no kind has
  is. Every diagram drawn after that, and every one that waited for it at the same time, is drawn with the same pack.
  It may resolve to the pack, or to a module whose default export is the pack, as `import()` of a file of JSON
  does. A loader that fails, throws or gives no pack is a pack with no icons.
- **When.** The icons a text names are found once, before it is first drawn: `render`, `mount` and the image
  endpoint wait for them, and the player draws every step, and a graph view every turn and every zoom, with what
  they found. A name no pack has is drawn as if it had not been written, as a kind nobody registered is: an icon
  never breaks a diagram.
- **Colour.** A kind takes every colour from the theme. An icon is the exception: one drawn in lines, in
  `currentColor`, as Lucide is, takes the ink of the theme or the colour of the words it stands before, and a mark
  keeps its own colours. A mark is made to be seen on white, so it stands on a plate that is light in both themes,
  and a dark one is not lost on the dark paper. An icon is a mark when its body never says `currentColor`.
- **Ids.** A mark with a gradient or a clip names it by an `id`. An icon is written once in the `<defs>` of a
  drawing, and used from there; the ids inside it are named after it, as `tritone-icon-aws:lambda:a`, so two icons
  never share one, and two drawings of a page share the same icon's. A picture carries its icons: it asks no other
  address for one.

**What a pack is trusted with.** The body of an icon is written into the drawing as it is: it is code of the page,
as the `draw` of a kind is. Register a pack you trust. The packs of the kit were checked when they were built: each
body is tags of a short list of elements and attributes, with no script, no link and no address but to a part of
the same icon. The name of an icon comes from whoever wrote the text: it is only looked up in the packs, and reaches
the drawing through the one escape of the library. A text can make a page fetch a pack it registered, once, by
naming an icon that may be in it, and nothing else: a loader takes nothing from the text. See
[SECURITY.md](../SECURITY.md).

The image endpoint draws with the packs registered in the process that serves it. The live editor, the site and the
MCP server register the [kit](icons.md); the extension for VS Code and Cursor registers none yet, not even the
kit's: there an icon is drawn as if it had not been written.

A page that may fetch nothing, as the one a chat draws for the MCP server, cannot fetch a pack either. `iconsOf`
of `tritone/server` gives the icons a story or a trail names as packs that hold nothing else, in the order their
packs were registered: a server sends them with the text, and the page gives each to `registerIcons`.

```ts
import { iconsOf } from 'tritone/server'

const packs = await iconsOf(text) // [{ prefix: 'logos', icons: { postgresql: {…} }, aliases: { postgres: {…} } }]
```

## Models

A model places the nodes, groups and edges of a Mermaid graph in space. It is a pure function from a `Graph` to a
`Scene`; the contract is described in [graph views](graph.md#writing-a-model).

```ts
import tritone, { type Model } from 'tritone'

const row: Model = (graph) => ({
  items: graph.nodes.map((node, i) => ({
    kind: 'ball',
    layer: 0,
    at: [(i - (graph.nodes.length - 1) / 2) * 2, 0, 0],
    r: 0.4,
    node: node.id,
  })),
  camera: { yaw: 20, pitch: 20 },
  yawRange: [-180, 180],
  pitchRange: [0, 45],
  fog: true,
})

tritone.registerModel('row', row)
```

Then `model: 'row'`, `data-model="row"` or `?model=row` selects it. A reader can
[move its nodes](graph.md#moved-nodes) like those of any other model, with nothing more to write.

A name is letters from `a` to `z` and `A` to `Z`, digits, `_` and `-`, with a dot between two of them: `row`,
`row-v2` and `row.v2` are names. It ends the line that keeps a moved node, `%% @api at 1,0,0 in row.v2`, so
`registerModel` refuses any other, `my model` or `row.` among them, with an error that says how a name is written:
a node moved in such a model would never be read back. A model with such a name takes one that is a name, as
`acme/row` becomes `acme.row` and `my model` becomes `my-model`. Every built-in name is one.

`modelNames()` lists it for a page that offers the choice, a menu of models: the built-in names first, in the
order of [their page](models.md), then `flat`, then the registered ones in the order they were registered.

```ts
tritone.modelNames() // ['planes', 'nodes', 'city', 'tree', 'ring', 'stages', 'lanes', 'dominators', 'sankey', 'matrix', 'flat', 'row']
```

A registered model is the function you passed: it is there at once, and nothing is fetched for it. The built-in
ones are each [fetched](api.md#what-a-page-loads) the first time a text is drawn in them. Registering under
the name of a built-in model replaces it, and that one is then never fetched: the name keeps its place in
`modelNames()`, and no name is ever listed twice. A name that is not registered is an
error that lists the ones that are.

## Diagram types

A diagram type owns a kind of text from start to finish, exactly as in Mermaid: it recognises the text, and it
draws it.

```ts
import tritone, { type Diagram } from 'tritone'

const timeline: Diagram = {
  id: 'timeline',
  detect: (text) => /^\s*timeline\b/.test(text),
  render: async (text, options) => '<svg>…</svg>', // a complete SVG that needs no script
  mount: async (element, text, options, current) => {
    const svg = await timeline.render(text, options)
    if (current && !current()) return
    element.innerHTML = svg
    return {} // its handle: `undefined` is what a call that a later one replaced resolves to
  },
}

tritone.registerDiagram(timeline)
```

- `detect` is asked before the built-in types, most recently registered first. Return `true` only for your own
  text: a first-line keyword, as `story` does, is the convention.
- To draw your diagram on a server or in a build, implement `render` without a DOM and call `tritone.render(text)`
  after registering the type there. The [image endpoint](embedding.md#3-markdown-image), `handleSvg`, draws only
  [stories](language.md) and [trails](trail.md). It never calls diagram types added with `registerDiagram`.
- `mount` owns the element it is given. If it adds listeners, it must cope with being called again on the same
  element. After a wait, check the fourth argument before touching the element. Tritone passes a function
  that returns false as soon as another call asks for that element, even for a different diagram type. Once the
  diagram is in the element, resolve to an object, its handle, as the built-in types do: a page reads `undefined`
  as a call that a later one replaced, and keeps no move of a diagram it never saw drawn. The handle is yours, and
  `mount` hands it to the page as it is. The checks of a built-in handle, `isHandle`, `hasSteps`, `hasSelection`,
  `hasCanvas`, `hasChoices` and `hasPositions` (see
  [what each diagram offers](controls.md#what-each-diagram-offers)), read what the built-in player that drew it said of
  it, so they are false for yours, even when your type takes over the text of a story and its handle has the same
  names: a page that uses it knows its shape from you. So does a page that
  [follows a player](controls.md#follow-the-player): your handle has a `getSnapshot` and a `subscribe` if you
  write them, to the same contract.
- A diagram lasts until the page lets it go or mounts another in the element. A built-in handle lets go with
  `destroy()`, and a built-in type mounted in the element ends the built-in player before it the same way: see
  [let a diagram go](controls.md#let-a-diagram-go). Nothing tells your type that a later `mount` took its
  element. A `mount` that only writes markup needs nothing more; one that starts work that outlives the call, a
  listener on the element, a timer, an observer, gives its handle a `destroy` that ends that work, which a page that
  uses your type calls when it takes the diagram away or mounts another in the element, and which `run()` and
  `<tritone-diagram>` call once the element has left the page. A built-in player in the element before yours is
  not told that yours drew there either: its listeners and what it wrote on the element stay until the page calls
  its `destroy()`.
- Your drawing may hold words of its own, so `<tritone-diagram>` reads no text written over it, as React and Vue
  write one: it draws a text written in the text it read, as Svelte and Angular write one, and the text of an
  element put back in the page.
- Throw an `Error` with a message a writer can act on. `run()` and the custom element write it in place of the
  diagram, and a page that calls `mount` catches it. The error of a call that a later one replaced is dropped.
- `arrange(text, moved)` is optional: write it if a reader can move things in your diagram. Fire `tritone:move`
  from the element, and return here the text with `moved`, the event's `detail`, written into it. That is how a
  place chosen with the pointer reaches the text, see [the canvas](embedding.md#the-canvas). A control that puts
  things back fires it with no `id`, and an empty place, `[]`, for what the text should keep no place of.

The three built-in types are written this way and are the best examples: `src/diagrams/story/`,
`src/diagrams/trail/` and `src/diagrams/graph/` of the package.

## Sharing a plugin

A plugin is a package like any other, and there is no registry of plugins yet. The suggested name for one on npm
is `tritone-plugin-<what-it-adds>`, with `tritone` as a peer dependency.

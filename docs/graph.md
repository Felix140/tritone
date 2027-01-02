# Graph views: Mermaid in 3D

Tritone tries [registered diagram types](plugins.md#diagram-types) first, then [stories](language.md) and
[trails](trail.md). It reads the remaining text as **Mermaid**. A **model** draws the graph in space or, with
[`flat`](#drawn-flat), as a map. The same file still renders as a normal 2D diagram wherever Mermaid does. A
[sequence diagram](#sequencediagram) is the one that no model draws: it says who speaks to whom and in which order,
so it is played as a story, a message a step.

Stories and trails have their own parsers. For a graph, Mermaid must be loaded on the page first: version **12.3.0**.
Tritone pins the version because it reads a parsed flowchart through a function Mermaid marks internal, which a
later version may change.

## Mermaid types read

### `flowchart` / `graph`

| In Mermaid | In Tritone |
| --- | --- |
| Node `api[Orders API]` | A node, labelled with the text (the id when there is none) |
| Node `user@{ icon: "lucide:user", label: "Customer" }` | A node with that [icon](#icons) before its label |
| `subgraph app[Application] … end` | A group |
| A subgraph inside a subgraph | A [group in a group](#a-group-in-a-group) |
| Edge `a --> b`, `a -->\|text\| b` | An edge from `a` to `b`, with its label |
| Edge `a --- b`, `a -.-> b`, `a ==> b`, `a --x b`, `a --o b`, `a ~~~ b` | An edge from `a` to `b`, drawn as `a --> b` is: the stroke and the shape of a tip are not read. One with no tip gets one, and `~~~`, which Mermaid does not show, is drawn |
| Edge `a --> a`, from a node to itself | Drawn by no model. The panel of the node says it, among its links |
| Edge `a <--> b` | An edge from `a` to `b` that goes both ways: [drawn flat](#drawn-flat) it runs both ways, and the other models draw it as any edge |
| An edge that starts or ends on a subgraph | Dropped |
| HTML in labels (`<br/>`) | Removed; HTML entities written by DOMPurify (`&lt;`, `&gt;`, `&quot;`, `&#39;`, `&nbsp;`, `&amp;`) and Mermaid entity codes (`#9829;`, `#quot;`, `#amp;`, `#lt;`, `#gt;`, `#apos;`, `#nbsp;`, `#infin;`) are decoded back to plain text. `sankey-beta` node names only decode DOMPurify HTML entities; `architecture-beta` titles only decode Mermaid entity codes; `sequenceDiagram` box titles and diagram titles decode both |
| Node shape, `form`, `img`, `style`, `classDef`, direction, `click` | Ignored |

### `architecture-beta`

| In Mermaid | In Tritone |
| --- | --- |
| `service api(server)[Orders API] in app` | A node in group `app`, with the [icon](#icons) `server` before its label |
| `group app(server)[Application]` | A group, with its icon before its name |
| `group vpc(cloud)[VPC] in app` | A [group in a group](#a-group-in-a-group) |
| `a:R --> L:b` | An edge from `a` to `b` |
| `a:R <-- L:b` | An edge from `b` to `a` |
| `a:R <--> L:b` | An edge from `a` to `b` that goes both ways, as `a <--> b` in a flowchart |
| `junction`, and the edges through it | Dropped |
| Sides, `align` | Ignored |

### `sankey-beta` / `sankey`

| In Mermaid | In Tritone |
| --- | --- |
| A name, `Revenue` | A node: the name is its label, and its id too |
| A row, `Revenue,Operations,7000` | An edge from `Revenue` to `Operations` that carries 7000 |
| Groups | The text has none, so one is made for each name an amount leaves, and a name where an amount ends joins the group of the name that sends it the most. A group is a colour: a split and what it splits into share one |
| The `sankey` configuration: colours, alignment, `showValues` | Ignored |

The amounts are what this type adds. Select a node, in any model, and its panel says its amount and its share of
what enters the diagram, and each of its links says its own amount and its share of the node it leaves:
`Infrastructure` is `2,000 · 20% of Revenue`, and its link from `Operations` is `2,000 · 28.6% of Operations`. The
amount of a node is the larger of what comes in and what goes out. The [`sankey`](models.md#sankey) model draws
them: a block as long as its amount, a band as wide as its own.

### `sequenceDiagram`

A sequence diagram is a story already: who speaks to whom, in which order. So it is **played**, by the player of a
[story](language.md), with its steps, its keys, its narration beside the scene and Motion. One message is one step.

```tritone
sequenceDiagram
  title Signing in
  actor user as User
  participant web as Web app
  box Backend
    participant auth as Auth service
    participant db@{ "type": "database", "alias": "Users DB" }
  end
  user->>web: Opens the sign-in page
  web->>auth: POST /login
  Note right of auth: Checks the password
  auth->>db: SELECT user
  db-->>auth: One row
  alt The password is right
    auth-->>web: 200, a token
    web->>web: Keeps the token
  else It is wrong
    auth-->>web: 401
  end
  web-->>user: Signed in, or asked again
```

That text plays in eight steps: `Opens the sign-in page`, `POST /login`, and so on to the answer. The fifth and
the sixth say `If: The password is right` beside the scene, and the seventh `Otherwise: It is wrong`.

| In Mermaid | In Tritone |
| --- | --- |
| `participant api as Orders API`, or a name a message uses first | An actor, drawn as a service, named with its alias (its id when it has none) |
| `actor user` | An actor of the kind `user` |
| A participant with a type: `database`, `queue`, `collections`, `boundary` | An actor of the kind `database`, `queue`, `fleet`, `gateway`. A `control`, an `entity` and any other type are a service |
| `box Backend … end` | A [zone](language.md#zones) named as the box, around the participants declared in it. Its colour is one of the theme, in turn, and not the one the box names. A box with a colour and no name, as `box Aqua`, is a zone with no title |
| A message, `web->>api: GET /orders` | A step, named with the text of the message, and in it a message from `web` to `api` with that text as its label |
| A solid line: `->`, `->>`, `-x`, `-)`, and the half arrows | A message that goes |
| A dotted line: `-->`, `-->>`, `--x`, `--)`, and the dotted half arrows | A message that comes back |
| A half arrow with its tip at the first participant, `web/\|-api` or `web/\|--api` | A message from `api` to `web` |
| A tip at both ends: `<<->>`, `<<-->>` | A message both ways |
| A message to oneself, `api->>api: Validates the order` | A step with no message, where `api` wears the text as a note: a story draws no route from an actor to itself |
| `Note right of api: …`, `Note left of api: …`, `Note over api,db: …` | A note pinned on the participant, the first of two, at the step of the message before it. It is also said beside the scene, after the name of who it is on: `Orders API: …`, `Orders API and Orders DB: …` |
| A note before the first message of the text, or of a part of a block | At the step of the message after it. With no message after it in its part, it has a step of its own |
| `loop`, `alt` and `else`, `opt`, `par` and `and`, `critical` and `option`, `break` | Flattened: their messages are steps in the order they are written, every branch one after the other. Each step says the block it is in beside the scene, the outermost first: `Loop: …`, `If: …`, `Otherwise: …`, `Optional: …`, `In parallel: …`, `Critical: …`, `Option: …`, `Break: …` |
| `rect` | Its messages, with nothing said of it |
| `title Signing in`, as a line of the diagram | The title of the story |
| `activate` and `deactivate`, `+` and `-` on an arrow, `autonumber`, `create` and `destroy`, `link` and `links`, the colours of a `box` and of a `rect`, a `title` in the front matter | Ignored. The player numbers the steps, and an actor comes on the floor with the first step it plays in |
| A line break in a text, `<br>` or `<br/>` | A space: a label is one line. Mermaid entity codes (`#digits;` for valid XML characters, plus `#quot;`, `#amp;`, `#lt;`, `#gt;`, `#apos;`, `#nbsp;`, `#infin;`) are decoded to plain text; every other sign stays as it is written, as Mermaid shows it: `Map<String, Int>` and `retries < 3` too |

- **No model draws it.** With any [model](#models) the story plays on its floor, and with `flat` on the
  [flat view](language.md#the-flat-view) of a story: `model: 'flat'`, or `?model=flat`. A name no model has is
  still refused.
- **`mount` gives the handle of a story**: `hasSteps` is true of it, and it has `step`, `show(step)`, `next()` and
  the rest of [what a story gives](api.md#stephandle). Its `titles` are the words of each message,
  and `''` for a step of notes alone. The map of a graph drawn [`flat`](#drawn-flat) is played by the same player,
  as a story of one step: its handle says `step` 0 too, `hasSteps` is false of it, and it has no other step to go
  to. A page with controls of its own offers what each player has:
  [what each diagram offers](controls.md#what-each-diagram-offers).
- **Labels are a story's**: a label of a message and a note are cut at 36 characters, the name of a zone at 24. The
  name of an actor is cut at 24 on the floor, and drawn flat it has two lines of 14. The title of a step and what is
  said beside the scene are whole.
- **The limits of a story are not checked**: a diagram of many participants and messages plays whole, however long.
  [What one story holds](language.md#what-one-story-holds) says what reads best. `advise` says nothing of Mermaid
  text.
- A [note of a node](#notes), `%% @api: …`, is for a graph, and a sequence diagram shows none: write a `Note`.
- An actor a reader moves is written as [a moved node](#moved-nodes) of `flat` is.

Any other Mermaid diagram type is refused with a message that names it, and the types that are read.

## A group in a group

An environment inside an environment, a VPC in an AWS account or a team in a department, is a subgraph written
inside another, or a group `in` another:

```text
flowchart TB
  subgraph aws[AWS account]
    cognito[Cognito]
    subgraph vpc[VPC]
      api[Orders API]
      db[(Orders DB)]
    end
  end
  web[Web app] --> api
  api --> db
  api --> cognito
```

- In [`planes`](models.md#planes) the VPC is a tile on the plane of the AWS account, under `api` and `db` and no
  other block: thinner than the plane, more of its colour, with an edge of its own. It takes a rectangle of the
  grid of the plane: its name, a label, in the first cell, and its nodes in the others, in the order written.
  `cognito` stands beside the tile, on the plane.
- A group in that one is one with it: `planes` draws one level of tiles, and the nodes of a subnet in the VPC
  stand on the tile of the VPC.
- The other nine models in space draw a node in its outermost group, as they did before a group in a group was
  read. The map of [`flat`](#drawn-flat) draws every group in a group, as a plate inside a plate.
- In every model the panel of a node says the way to it: `AWS account › VPC` for `api`, and
  `AWS account › VPC › Private subnet` for a node in a subnet of the VPC.
- In a model in space an inner group has the colour of the outermost group it is in, and the legend names the
  outermost groups only. The map of `flat` has no legend, and gives an inner group a colour of its own.

## Icons

Mermaid gives a node an icon by its name, and so does Tritone: the name in the parentheses of a service or a group
of `architecture-beta`, and `icon` in what a node of a flowchart is given between `@{` and `}`.

```text
architecture-beta
  group aws(cloud)[AWS]
  service fn(logos:aws-lambda)[Resize function] in aws
  service db(database)[Orders DB] in aws
  fn:R --> L:db
```

```text
flowchart LR
  user@{ icon: "lucide:user", label: "Customer" } --> api[Orders API]
```

- The name is looked for in the [packs of icons](plugins.md#icon-packs) the page registered with
  `registerIcons`: `logos:aws-lambda` in the pack `logos` alone, and a bare name in every pack, in the order they
  were registered. A pack is in the format Mermaid's `registerIconPacks` takes, but Mermaid keeps its packs to
  itself: a page that registered `logos` for Mermaid registers the same pack with Tritone.
- `architecture-beta` has five names of its own, which need no pack in Mermaid: `cloud`, `database`, `disk`,
  `internet` and `server`. Tritone looks for them as for any bare name, so they are the general icons of those names
  in the first pack that has one: the `general` pack of Tritone's [kit](icons.md) has all five.
- The `tech` pack of the kit has the prefix `logos`, and draws `logos:postgresql` as the whole set does. It leaves
  out the icons of the products of AWS: `logos:aws-lambda` needs the whole set, or a pack of the page's own.
- A name no pack has draws nothing and breaks nothing: the node is the block it was, and the text is drawn as one
  with no icon, to the byte.
- The icon of a node is the first thing of its [label](#labels), upright, as tall as its words and before them, in
  every model in space and at any angle. On the map of [`flat`](#drawn-flat) it is the picture of its card. Select
  the node, and its panel has the icon before its name.
- The icon of a group lies on its floor before the title of the group, as the words of the title do. The name of a
  [group in a group](#a-group-in-a-group) is a label, and has the icon of its group before it as a node's has.
- One drawn in lines, in `currentColor`, takes the colour of the words it stands before. A mark keeps its own
  colours, on a plate light in both themes: a dark one is not lost on a dark roof.
- Each icon is written once in a drawing and used from there, so a picture carries its icons and asks no other
  address for one.

## Notes

A Mermaid comment that starts with `@` and a node id fills the panel of that node:

```text
%% @api: Owns the order lifecycle. Validates input and writes to PostgreSQL.
%% @api: Never calls the worker directly.
```

Several lines for one node become several paragraphs. Mermaid skips `%%` lines, so the file stays valid Mermaid.

The id is everything up to the first colon. The id of a sankey node is its name, so it may hold spaces:
`%% @Set aside: Kept for a bad year.` A name with a colon in it has no note: the id ends at that colon.

A line that is the place of a [moved node](#moved-nodes) of the graph is no note. `%% @A:B at 1,0,0 in planes` is
where the sankey node `A:B` was moved, and says nothing of `A`. With nodes `A` and `A: B`, the line
`%% @A: B at 1,0,0 in planes` reads both ways, and the moved node wins. A note of `A` that says those words ends
with a full stop: `%% @A: B at 1,0,0 in planes.` A note whose words end the way a place does stays a note while
no node has the name before its ` at`: `%% @Revenue: Peaked at 1,500,000 in 2024` is a note of `Revenue`.

## Moved nodes

A model places every node. In a [canvas](embedding.md#the-canvas) a reader can press a node and drag it somewhere
else. A drag from the floor turns the scene. A drag that starts on the panel or outside the diagram leaves the view
and even a selected node in place. The live editor records a move in a comment like this one.

```text
%% @worker at 3.75,-1.5,0 in planes
```

When a page [saves a move](embedding.md#a-move-kept-in-the-text), `arrange` replaces the position comments for the nodes
and model in the move. It trims whitespace at the end of the remaining text and appends the new comments.
The last line it kept and each new comment end in LF (`\n`), even in a file with CRLF. Earlier lines keep
their spaces and line endings.

- The three numbers are how far the node is from the place its model gave it, along `x`, `y` and `z`, in the
  units of the [scene](#writing-a-model). They are not a position: add a node to the graph, and the moved ones
  keep their distance from wherever the model now puts them. Take a node out, and its line stays, read by nobody,
  until you delete it.
- A number is digits with a `.` before its decimals, and a `-` before it when it is negative: `3.75`, `-1.5`, `0`.
  It is a million at most, either way. The line of a node whose numbers are not numbers, as `1..5,0,0`, or reach
  past a million, as `2000000,0,0`, is a mistake: the diagram says so, with its line, and is not drawn in that model
  until it is put right. A line of
  another model is not read, nor one that names no node: `%% @api: Upgraded at 2.1.0, 2.1.1, 2.2.0 in stages` is
  a [note](#notes) of `api`. A line without three numbers, as `at -,0,0`, is no moved node: it stays in the text as
  a comment. `arrange` writes a number as JavaScript does, `1e-7` too, and refuses a place that is not numbers
  or that reaches past a million.
- `in planes` names the model. Another model puts the node somewhere else, so each model has its own lines and
  ignores the others'. A [registered model](plugins.md#models) may have dots in its name, `in row.v2`, and a
  line of `row.v2` is no line of `row`.
- The node is named whole, before ` at`: `%% @Set aside at 1,0,0 in sankey`, and `%% @A:B at 1,0,0 in planes`
  for a sankey node with a colon in its name. That line is no [note](#notes) of `A`.
- Where a model has a floor (`planes`, `city`, `ring`, `stages`, `lanes`, `sankey`, `matrix`) a node slides on it
  and keeps its height, and the floor reaches under it. The tile of a [group in a group](#a-group-in-a-group) is a
  floor too: a node taken off it takes it along, as it takes its plane. Where a model has none (`nodes`, `tree`,
  `dominators`) the node moves in the plane of the screen: turn the scene to move it in depth.
- A link follows its two ends. The model is not asked again, so a long move can leave a link passing where the
  model would not have drawn it.
- A node dragged back to its place loses its line. If the browser takes the gesture to scroll the page or
  another element takes the pointer before release, the node goes back to where it stood when pressed and
  its line stays as it was.
- On the map of [`flat`](#drawn-flat) a node stands on a cell, and its line says which: `%% @api at 3,2,0 in flat`
  is the cell in column 3 and row 2 of the map, counted from 0, as `at col,row` of a story, and a 0 for the third
  number. That is a place, not a distance: it is the same cell whatever the rest of the map does. A drag never puts
  a node on a cell another node stands on, or where it would break a group, as a saved cell would: the node stays on
  the last cell it could take. The button that puts the nodes back takes their lines out, and so does
  [`resetPositions()`](controls.md#put-the-actors-back) of a page. When you add nodes after
  dragging one, the map places them in free cells and keeps the saved positions.
  Two nodes explicitly assigned the same cell produce an error naming both. The map also refuses a saved
  cell on the plate of a group the node is outside, or two unrelated plates that touch or overlap, and a node with
  no saved cell when no free cell keeps it in its group and off every other plate. Move one of the named parts or
  remove its line. Until the text draws again, `mount` leaves the previous map in
  place, with its selection and controls.
- Only nodes move. A bar of `matrix` stands for the links of two groups: it stays where it is, and a drag that
  starts on it turns the scene.
- An actor of a [sequence diagram](#sequencediagram) is moved as an actor of a story is, to another cell, and its
  line is the one of the map, whichever view it was moved in: `%% @auth at 2,-1,0 in flat`. A cell is the same on
  the floor and flat, so both views read that line, and both say a mistake in its numbers, with its line. In a
  sequence diagram a cell whose first two numbers are not whole, as `1.5,2,0`, is not read, and its third number is
  not looked at; the map of a graph refuses a cell that is not two whole numbers and a 0, without its line. The
  button that puts the actors back, or `resetPositions()` of a page, takes the lines out. Each participant without a
  saved cell takes a free one in the chosen view. Two participants given the same cell are refused by name in both
  views. Drawn flat, saved cells that put a participant on a box it is not in, or two boxes that touch or overlap,
  are refused too, without their line, and a box is named by its place, `box 1` for the first; on the floor they are
  drawn as written.

## Zoom and fit

In a [canvas](embedding.md#the-canvas) a graph in space has two buttons that zoom, in the bottom right corner of
its scene, and one that shows the whole drawing, beside its legend. A page with buttons of its own beside it asks
for none of them with `controls: false`, and calls `zoomIn()`, `zoomOut()` and `fit()` of the handle `mount` gave,
which do what those buttons and `+`, `-` and `0` do: see [zoom and fit](controls.md#zoom-and-fit). The
angle the reader turned the scene to and the node selected stay as they are. Its panel, its legend and its keys stay
too, and its scene still takes the keyboard, a pinch and a drag. A graph [drawn flat](#drawn-flat) is a map played
as a story: it has the same commands, and with `controls: false` none of the controls of a story.

## Selection

A press on a node of a graph in space, or `Enter` or `Space` once Tab has reached it, selects it: the node is lit
with its links, it says it is pressed, the labels of its links are written, and the panel beside the scene says its
[note](#notes) and its links, each a button that selects the node at its other end. A bar of a model that draws
bars, as `matrix` does, is selected the same way, and the panel says the links it counts. A second press, a press on
the floor or `Esc` lets it go, and `Esc` from a link of the panel gives the keyboard back to the node. A drag turns
the scene, or moves a node, and selects nothing. A graph [drawn flat](#drawn-flat) selects its nodes the same way.

A page selects a node with `select(id)` of the handle, by its id, in space and on the map alike, and follows the
node selected, `selected` of its snapshot, to keep a list of its own beside the graph on the same node: see
[select a node](controls.md#select-a-node). A string is the id of a node, `'0'` among them, and a
number the place of a bar among the items of the scene. What names neither changes nothing, and nothing a page
selects moves a node, the view or the keyboard: the text stays as it is.

## Labels

A node has its label on its roof, or under it when it is a sphere, cut at 22 characters. A bar has the number of
its links on its roof. The label of a link is written for the links of what is selected, and for no other. The
[icon](#icons) of a node is a part of its label: it stands before the words, as tall as they are, and the label is
centred on its roof with both.

In a page and as an image a label is a part of the drawing: 13.5 units tall, and as large as the page makes the
drawing. A graph of many nodes in a narrow column then has labels nobody reads.

In a [canvas](embedding.md#the-canvas) a label is a size on the screen: its words are read at 11 pixels at least
and 14 at most, at every zoom and in a place of any width. Labels larger than the drawing has them need room the
drawing did not leave, so they make room for each other:

- They are taken from the nearest shape to the farthest, and each stays at its place when no label taken before
  it lies there.
- One in the way has two more places, both against its own shape: a row over its roof or a row under it, and for
  a sphere over it, or a row further under it.
- With none of the three free it is left out, until a zoom, a turn or a selection gives it room. A label further
  from its shape than that reads as another one's.
- The room a label makes is for its words and its icon, and the icon is the size of the words on the screen. A
  label left out takes its icon with it, and brings it back with it.
- What is selected comes first, then the nodes it is linked to and the labels of those links. These are always
  written, even where another label lies.

A label that large is wider than a small block, so in a canvas the name on a roof is cut to its roof too: it is
never wider than the roof is on the screen where the name lies, across the roof through its middle.

- A name longer than the letters its roof holds at that zoom is cut to them, the ellipsis among them: a zoom in
  gives it more, up to the 22 of a picture, and a turn gives it as many as the roof is wide from the new angle.
- A name is never cut to fewer than six letters and the ellipsis. On a roof with room for fewer it is left out,
  until a zoom in makes the roof larger: from far a graph is its blocks, its floors and its legend.
- A name its roof holds whole is written whole, however short the roof.
- The [icon](#icons) of a node is cut to the roof with its name. On a roof too narrow for both, the name is kept
  and the icon is left out, until a zoom in gives the roof room for the two.
- What is selected, and the nodes it is linked to, keep the 22 characters of a picture, whatever their roofs hold.
- The name under a sphere lies on no roof and is not cut. Nor is the name of a block whose roof is narrower than
  six letters and the ellipsis in the drawing itself, as a post of `sankey` is: it lies across the block.

A label that is cut or left out is still the whole name of its node for a screen reader and for a pointer that
rests on it, selecting the node writes it, and the panel says it whole. The name of a group lies on its floor and
is a part of the drawing at every size:
the legend says it too. The name of a [group in a group](#a-group-in-a-group), which no legend says, is a label
like a node's, in the colour of its group: a size on the screen in a canvas, taken with the names of the nodes
and never put first by a selection.

## Drawn flat

The model `flat` draws the graph as a map: the same drawing as a story drawn [flat](language.md#the-flat-view),
handed the graph. Nothing of it turns: it is seen from straight above, and a reader zooms and moves around it.

| In the graph | On the map |
| --- | --- |
| A node | A card: its picture, its [icon](#icons) or the shape of a service, and its name beside it. It stands with the nodes of the innermost group it is in |
| A group, and a [group in a group](#a-group-in-a-group) | A plate with its title, a group in a group a plate inside it. Each is in a colour of a story, `sky`, `amber`, `lilac`, `mint` and `coral` in turn, which are not the colours the models in space give the groups: the outer groups first, then the groups in a group, which never take the colour of the group around them |
| An edge | A route along the lines of the map, which passes over no other node, drawn in dashes that go down it the way the edge goes for as long as the map is on screen. The node that is selected, or under a pointer, has a stream along each of its links as well: small dots, one after the other, that run the way the link goes. The route, its tip and its dots are in the colour of the group the edge leaves, the one its first node stands in directly, and coral from a node in no group: a node reached from three groups is reached in three colours. Every edge moves at once: nothing moves under `prefers-reduced-motion`, in the player and in an image of the map |
| An edge that goes both ways, `a <--> b` | Two routes side by side, one each way, each with its tip, its dashes and its stream, and never in one colour: between two nodes of one group the way back is mint, or coral beside mint |
| Two edges between the same two nodes | The same way, one route. One each way, two routes side by side, as an edge that goes both ways |
| The label of an edge, a [note](#notes), the amounts of a sankey | Not on the map: the side beside it says them for the node that is selected, as the panel of the other models does |
| An edge from a node to itself | Left out, as in every model: it has no route to run along |
| An edge that starts or ends on a subgraph | Dropped, as in every model |

- A press on a node, or `Enter` or `Space` on it, selects it: the node and its links are lit, every other node
  stands back, and a stream of dots runs along each of its links. The side says the way to its group, its note and
  its links, each a button that leads to the node at its other end. A second press, a press on the floor or `Esc`
  lets it go. Every node is a button, which Tab reaches. A drag ending where it began still counts as a drag. When
  Escape closes the panel from one of its links, focus returns to the selected node. A page selects a node with
  `select(id)` of the handle and follows `selected` of its snapshot, as on a graph in space: see
  [selection](#selection). A map draws no bar, and a number selects nothing.
- In a [canvas](embedding.md#the-canvas) a drag moves a node to another cell: see [moved nodes](#moved-nodes).
- In a Sankey map a source node and its group share a name. The card that stands out marks the node, and its links
  reach that card.
- A map holds what a story drawn flat [holds](language.md#what-one-story-holds): with the whole of it in sight, up
  to 40 nodes on a wide screen. A larger one is drawn whole, its names too small to read until a zoom brings them
  to a size to read. `advise` says nothing of Mermaid text.
- Its labels are those of a story drawn flat: a name on each card, beside its picture, and the title of an outer
  group read from far.

## Models

A model decides where everything goes, for every type but a [sequence diagram](#sequencediagram), which is played
as a story whatever the model. There are eleven: ten in space, `planes`, `nodes`, `city`, `tree`, `ring`,
`stages`, `lanes`, `dominators`, `sankey` and `matrix`, and [`flat`](#drawn-flat), the map. A diagram that names
none gets `planes`. [Models](models.md) says what each one is for, shows each one live, and lists the ways to
choose one. A page that offers the choice asks the library for the names, `modelNames()`, and gets these eleven
in this order, with the ones it [registered](plugins.md#models) after them: no model is fetched to say its name.

## Writing a model

A model is a pure function from a `Graph` to a `Scene`. Both types are exported by
[`tritone`](api.md#types), and are the source of truth: `src/diagrams/graph/types.ts`.

A graph has its `nodes`, its `edges` and its `groups`: the outermost groups, in the order written. The `group` of
a node is the outermost group it is in, whatever groups it is in inside that one, so a model that knows one level
of grouping reads these and nothing more. A [group in a group](#a-group-in-a-group) is said beside them: `inner`,
on the graph, lists the groups inside another, in the order written and each after the one it is in, with `in`,
the group it is in; `in`, on a node, is the inner group the node stands in directly. Both are there only when the
text has a group in a group, so a graph with none is the value it was before. An edge the text says goes both
ways, `a <--> b`, has `both`, there only when it does: a model may draw it another way, and none of the built-in
ones in space does. A node and a group may have an
`icon`: the name of the [icon](#icons) the text gives it, there only when the text gives one. The renderer draws it
before the label of the node and the name of the group: a model places them as it would with none.

A scene is a list of primitives in a space where `x` points right, `y` towards the viewer and `z` up, centred on
the `z` axis:

| Primitive | Fields | Drawn as |
| --- | --- | --- |
| `slab` | `at` (lowest corner), `size`, `group` | A thin plane, with the group's name lying in front. With the `id` of an inner group it is a tile, in the colour of the outermost group, and its name a label a unit in from its back left corner: leave that room free |
| `box` | `at` (lowest corner), `size`, `node` | A selectable block, label on its roof |
| `ball` | `at` (centre), `r`, `node` | A selectable sphere, label below |
| `bar` | `at` (lowest corner), `size`, `group`, `edges`, `label` | A selectable column in the colour of the group, with the number of its `edges` on its roof |
| `link` | `path` (2, 3 or 4 points), `edge`, `width` if it is a band | A line, a quadratic or a cubic curve, with an arrowhead and moving packets. With a `width`, a band |

Primitives are drawn in ascending `layer`; inside a layer, from far to near. Use `layer` for what you know covers
what. The camera fields (`camera`, `yawRange`, `pitchRange`) set the opening view and how far it may turn; `fog`
fades what is far away.

A `box` or a `ball` is one node. A `bar` stands for links instead: `edges` are the places in `graph.edges` of the
ones it counts, and `label` says what they have in common, as in `Checkout to Accounts`. A reader who selects it
sees those links light up and reads them in the panel, under that label. Every node still needs a `box` or a
`ball` of its own: a link is drawn between two of them.

A link with a `width` is a **band**, for an edge that carries an amount: the `value` of a `GraphEdge`, there when
the text gives one. In space a width has a direction, so `width` is the way from one side of the band to the other:
`[0, 2, 0]` is a band 2 wide along `y`, lying flat. The `path` is its middle. A band is filled in the colour of the
group its edge leaves, it has no arrowhead, and its packets run along its middle. Everything else about it is a
link: it lights up with its nodes, and it follows them when they are moved.

A model does not have to know that nodes can be [moved](#moved-nodes): the moves are applied to the scene it
returns. Give a link's `path` its first point at the edge's `from` and its last at its `to`, and it will follow them.
A slab reaches under every node that stood on it: one whose underside is at its top, with its middle on it. `planes`
sinks a tile into its plane, its top as high as the plane's, so that its blocks stand on both.

Register a model from outside with `tritone.registerModel(name, model)`: see [plugins](plugins.md#models).

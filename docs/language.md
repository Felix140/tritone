# The story language

A story is a list of **actors** and a list of **steps**. Each step plays messages between actors and carries the
words that explain them. Actors may live in **zones**, the environments they share, and the **legend** over the
scene says what travels: what each arrow does, in the story's own words where it gives some, and the things of its
own a story names. One statement per line; indentation is free and only there for the reader.

```tritone
story What happens when you place an order
subtitle One click on Buy, followed hop by hop.
legend -> request
legend --> response

%% actors
you(laptop)[You]
api(server)[Orders API]
db(database)[Orders DB]

step Save the order
  you -> api: POST /orders
  api -> db: INSERT order
  db --> api: ok
  say The API checks the cart and writes the order.
  idea Until this write succeeds, nothing has happened.
  note db: 1 row
  set Database = 18 ms
```

## What one story holds

A story answers **one question** about something that happens in order: what one click goes through, how one
payment moves, what one clause asks of whom. The reader keeps its actors in mind while the steps play, and reads
the words of each step with the drawing beside them, on a phone too. So a story is short:

| | Reads best | Too much |
| --- | --- | --- |
| Actors | 3 to 8 | More than 12: their shapes and labels are too small to read on a phone |
| Steps | Up to 7, one thing happening in each | More than 12: a reader loses the thread |
| What a step says, its `say` and its `idea` | A sentence or two | More than 280 characters: a page of text beside a drawing. The `==` of [marked words](#marked-words), which the player does not show, are not counted |
| The label of a message | Up to 16 characters, the room between two neighbours | More than 36: it is cut |
| Actors of a story with [flows](#flows) | Up to 20, each flow on a stage of its own | More than 20: every flow plays on the whole map, lit where it walks, and as small on a phone as any story past 12 |

A subject larger than that is not one story:

- **Several flows**, such as every request a system serves, are several stories, each with only the actors of its
  own flow. Tell the one the reader asked about, and the others as stories of their own. Or, when the reader should
  see that they cross the same parts, write them as the [flows](#flows) of one story: one map, and a list under the
  title to choose a flow from. Its steps are counted in each flow, against the numbers above.
- **What a system is made of**, its parts and what links them, is not a story at all: write it as Mermaid text and
  draw it in a [model](models.md), one group per layer, with what each part does in its [notes](graph.md#notes).
- **A plan**, such as a roadmap or a migration with its dates, is not a story either: nothing travels between its
  parts. Write it as a [trail](trail.md), the way to a goal milestone by milestone.
- **Details**, such as file names, settings and every exception, belong in the text around a story, not in its
  steps.

A map is written like this: a group for each layer, a link for what uses what, and a note for what a part does,
which is a comment that starts with `@` and the id of the part. The reader selects a part to read its note.

```tritone planes
flowchart TB
  subgraph apps[Apps]
    shop[Web shop]
  end
  subgraph services[Services]
    api[Orders API]
    db[(Orders DB)]
  end
  shop --> api
  api --> db

%% @shop: The catalogue, the cart and the checkout.
%% @api: Writes an order before anything is paid.
```

In Markdown its block is tagged `tritone planes`, after the model that stacks one plane for each group. The live
editor draws Mermaid text in `planes` too, until its **Model** menu says another.

[Choosing a diagram](choosing.md) says which diagram answers which question, and how to split a large subject.
Past the first three limits a story is still drawn, and Tritone says what to change: under the code in the live
editor, in the answer of the [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server), and from [`advise`](api.md#tritoneadvise).

Drawn [flat](#the-flat-view), a story is the same text, and up to 12 actors it is advised the same way. On a
map a name keeps to its card, at any size of the screen, so how large its names are read depends on how long they
are. On a phone, in a canvas 380 pixels wide, the names of a flat story of up to 15 actors in no zone are read at
11 pixels when they are short, 7 characters or fewer. Longer names are smaller there, and zones take room: [a
system, seen whole](stories.md#a-system-seen-whole), six actors in four zones with names of up to 18 characters, is
read at about 6 pixels with the whole of it in sight. A flat story of more than 15 actors is [a map for a wide
screen](#the-flat-view), which holds up to 40. Such names are read with a zoom, or with
[Motion](embedding.md#motion), whose camera holds who plays at each message. `advise` says so of a story it is told
is drawn flat.

## Header

| Statement | Meaning |
| --- | --- |
| `story <title>` | **Required, first.** It is also how Tritone recognises a story |
| `subtitle <text>` | One line under the title. Right after a `flow`, the line that says what that flow is: see [flows](#flows) |
| `%% text` | A comment, on its own line or after a statement |

Quotes around a title, a subtitle, or the name or the value of a metric are optional and are removed.

## Actors

```text
id(kind)[Label] icon name in colour at col,row
```

| Part | Required | Meaning |
| --- | --- | --- |
| `id` | yes | Letters `a` to `z`, small or capital and with no accent, digits, `_` and `-`, and no word of the language: see below. Used in messages and notes |
| `(kind)` | one of the two | The shape, or the name of an [icon](#icons) to stand on a card. Defaults to `service` |
| `[Label]` | one of the two | The name shown under the shape. Defaults to the id |
| `icon name` | no | An [icon](#icons) on the shape, from a pack the page registered |
| `in colour` | no | One of the six [colours](#colours), instead of the colour of the kind |
| `at col,row` | no | A floor cell, instead of the automatic place |

An actor must be declared before a message or a note mentions it.

An id is no word of the language: `story`, `subtitle`, `legend`, `flow`, `step`, `zone`, `end`, `say`, `idea`, `note`,
`pop` and `set` start a statement, and `and`, `if` and `else` go before a message. A message starts with an id, and
`idea -> deal: a pitch` would be an idea: an actor or a zone named with one of the words is a mistake, on the line
that declares it, and so is a message that starts with one. An id that only starts like one, as `step-1` or
`idea-2`, is an id.

### Kinds

The kind is the shape of an actor. Choose it by what the actor is, so a reader knows it before reading its label:
a story is not only about software.

| Kind | Shape | Also written as |
| --- | --- | --- |
| `service` | A cube with a slot and a light | `api`, `app`, any unknown kind |
| `server` | A tall rack with three bays | |
| `fleet` | Three racks alike | `servers`, `cluster`, `farm`, `pool`, `replicas` |
| `function` | A block with a bolt on it | `lambda`, `serverless` |
| `container` | A shipping container | |
| `database` | A cylinder with two grooves | `db` |
| `cache` | A low disc | |
| `queue` | A stack of three trays | |
| `stream` | A belt, and three arrows along it | `topic`, `events`, `broker`, `pubsub`, `pipeline` |
| `storage` | A bucket | `bucket`, `disk`, `files` |
| `gateway` | A gate: two posts and a beam | `proxy`, `ingress` |
| `balancer` | A low block, and on it one way in that parts into three | `loadbalancer`, `lb` |
| `firewall` | A wall of bricks | `waf` |
| `cloud` | A globe on a stand | `cdn`, `internet`, `network`, `web` |
| `ai` | The head of a robot | `model`, `llm`, `agent`, `robot`, `bot` |
| `chip` | A chip on its pins | `gpu`, `cpu`, `processor`, `hardware` |
| `lock` | A padlock | `auth`, `key`, `vault`, `secret` |
| `laptop` | An open laptop | `client`, `computer`, `desktop` |
| `phone` | A phone on its edge | `mobile`, `smartphone`, `tablet`, `device` |
| `browser` | A window: a bar with three lights, and a page under it | `page`, `site`, `website`, `frontend`, `ui` |
| `router` | A flat box with its lights, and two antennas | `switch`, `modem` |
| `user` | A figure | `person`, `customer` |
| `team` | Three figures | `group`, `people` |
| `crowd` | Nine figures on a slab, each in a colour of the theme | `users`, `customers`, `audience`, `visitors`, `clients`, `traffic` |
| `company` | An office tower | `building`, `office`, `business`, `org` |
| `bank` | A front of columns under a gable | `institution`, `government`, `fund`, `investor` |
| `store` | A shop under its awning | `shop`, `market`, `merchant` |
| `factory` | A hall with two chimneys | `plant`, `manufacturer` |
| `home` | A house | `house`, `household` |
| `money` | Two piles of coins | `cash`, `coin`, `funds`, `capital`, `payment` |
| `document` | A written sheet | `file`, `contract`, `report`, `invoice`, `clause`, `form` |
| `mail` | An envelope | `email`, `message`, `letter`, `notification` |
| `package` | A taped parcel | `box`, `parcel`, `product`, `goods` |
| `truck` | A lorry | `delivery`, `shipping`, `transport` |
| `clock` | A dial with two hands | `timer`, `schedule`, `cron`, `deadline` |
| `chart` | Three bars that rise | `metrics`, `analytics`, `dashboard` |
| `book` | An open book | `law`, `rules`, `policy`, `manual`, `handbook`, `guide`, `chapter` |
| `check` | A ticked box, lying flat | `approval`, `signature`, `decision`, `task`, `done` |
| `flag` | A flag on its pole | `goal`, `milestone`, `target`, `objective` |
| `warning` | A warning sign | `risk`, `alert`, `penalty`, `exception`, `danger` |

A kind nobody registered is drawn as a `service`, so a typo never breaks a diagram. One that is the name of an
[icon](#icons) the page has stands on a card with that icon. More kinds come from [plugins](plugins.md#actor-kinds).

Every shape is drawn the same way, as a solid thing: a heavy contour around it, faces in the full colour of its
kind, the upright edges of a box round, and where two faces meet a line of light and no dark edge. Under it is its
shadow, the ground it stands on: soft, darkest under the middle of the shape and gone at its edge. A shape is nine
tenths of the size its kind is drawn at, so there is air between two neighbours. The contour is a part of the
drawing and grows with it. The thin lines are a pixel or two wide at any size: in a canvas zoomed all the way in,
and in a picture a page shows small.

What tells one shape from another is a small face of it, or a thin line on it. In `service`, `server`, `fleet`,
`database`, `queue`, `ai`, `laptop`, `phone`, `browser` and `router` it is a face: a slot, a bay, a groove, the
keys, a screen or a row of lights, dark as the line of the drawing or in a colour of its own. In most of the other
kinds it is a line: the bricks of a
`firewall`, the ribs of a `container`, the windows of a `company`.

### Colours

Every kind has a colour of its own: a database is lilac, a queue coral. `in` gives an actor another one, so that
colour can say something the shapes do not: which actors belong together. An environment they share, a cloud or a
company, is said better by a [zone](#zones), which has its name on the drawing.

```tritone
story Who signs a purchase

eng(team)[Engineering] in sky
lead(user)[Head of Engineering] in sky
buy(team)[Procurement] in amber
fin(team)[Finance] in mint
cfo(user)[CFO] in mint

step Ask
  eng -> lead: servers, 12,000
  lead -> buy: the request
  buy -> fin: quote: 11,400
  fin -> cfo: above 10,000
  say Each colour is a department. The request crosses three of them.
```

| Colour | Kinds that have it when none is written |
| --- | --- |
| `sky` | `service`, `server`, `fleet`, `container`, `gateway`, `company`, `truck` |
| `amber` | `function`, `lock`, `user`, `team`, `home`, `money`, `warning` |
| `lilac` | `database`, `storage`, `ai`, `book` |
| `mint` | `cache`, `balancer`, `cloud`, `chip`, `chart`, `check` |
| `coral` | `queue`, `stream`, `firewall`, `store`, `mail`, `clock`, `flag` |
| `sand` | `laptop`, `phone`, `browser`, `router`, `crowd`, `bank`, `factory`, `document`, `package` |

A `crowd` is the one kind of several colours: its slab has the colour of the kind, or the one `in` gives it, and its
figures those of the theme, each its own, since a crowd is many people and not one party.

There are six, and no others: a colour is a name of the [theme](embedding.md#theming), not a value, so it follows
light and dark and whatever a page sets. Any other word is a mistake, named with its line. Use colour for one thing
in a story (the departments of a company, the two sides of a deal, what is yours and what is not) and say which
in the subtitle or the first step: a reader cannot guess it.

### Icons

A kind says what an actor is: a database, a queue, a bank. An icon says which one, with the picture a reader already
knows: Lambda, Postgres, Stripe. A page that registers [packs of icons](plugins.md#icon-packs) lets a story name
them, and `icon` puts one on an actor:

```text
story Resizing an upload

you(laptop)[You]
fn(aws-lambda)[Resize function]
files(storage)[Uploads] icon aws-s3
db(database)[Orders DB] icon postgres in sky at 2,1
```

| Written | Drawn |
| --- | --- |
| `files(storage)[Uploads] icon aws-s3` | The shape of its kind, the bucket, and the icon upright on a round plate at its upper right, as a sticker |
| `fn(aws-lambda)[Resize function]` | No kind has the name, and an icon does: the actor is a low plinth in the colour of a `service`, with a card on it that faces the reader, and the icon on the card |
| Either, where no pack has the name | What a story with no icon draws: the shape of the kind, or a `service` |

- A name is written as an id is, or as `pack:name` for the icon of one pack alone, which only `icon` takes: a kind
  is a bare name. `icon` comes after the label, and before `in` and `at`.
- An icon drawn in lines takes the ink of the theme. A mark keeps its own colours, and its plate or its card is
  light in both themes, so a dark mark is not lost on the dark paper.
- An icon is no part of its shape: a label keeps clear of the box of the shape, and the badge is inside that box, in
  its upper right corner. A card is a part of the shape, with a contour, and a label keeps clear of it.
- A [zone](#zones) takes an icon too, before the words of its title.

The live editor and the site register Tritone's kit: [icons](icons.md) lists its names, `postgres` among them, and
shows them drawn. `aws-lambda` and `aws-s3` are not in it: they come from a pack a page makes of the set AWS
publishes, so the examples here are text.

### Where actors stand

Without `at`, actors climb a staircase in the order they are declared: the second goes to the upper right of the
first, the third to the lower right of the second, and so on. On screen the story reads left to right, and
neighbours are joined by one straight line along the floor grid.

More than six actors make several staircases, all about as long, one below the other: seven are four and three,
twelve are six and six. A story with many actors then reads as the lines of a page do, and its drawing keeps the
shape of a screen. Past twelve, its shapes are too small to read on a phone all the same: see
[what one story holds](#what-one-story-holds).

A message between two actors that are not neighbours runs along the grid, and each of its turns is a curve, the
same one at every turn of a drawing: a curve of the line itself, round at any zoom. **A
route never passes over a third actor**: a line under a shape would read as a line to it. So the route goes around
whoever stands in its way, on open floor, with as many turns as that takes, and the drawing grows by the room the
way around needs. Of the ways that are left it takes the shortest, then the one with the fewest turns. Only an
actor with a neighbour on each of its four sides has no open floor to leave by: its route leaves halfway between
two of them. A route to a [zone](#a-message-to-a-zone) ends on the edge of its plate, and never runs under it.
**A route goes around a zone neither of its ends is in**, as long as the way around is not far longer: a line
across a plate would read as a link of that zone.

Each route is searched for alone, so two of them may come out along the same line of the floor for a while. They
are then drawn **side by side**, 12 units apart on the drawing, around the line they share, and a route that would
run along the edge of a plate is drawn beside the edge: a line over another says nothing of where either goes. A
route that turns to one side where two part is put on that side, so they do not cross there. A route that shares
its line with nothing stays on it. **Two routes come to one side of an actor each on a line of its own**, each
with its arrow, so each is followed from one end to the other. A side has room for no more: **three or more that
reach one actor the same way, on one side of it, share their line into it**. Twenty services that each send to
one arrive along one line, with one arrow, and part where their ways part. So do the routes that leave one actor.
A route somebody answers along is no part of a line nobody answers along: it stands beside it, and three or more
that are all answered share a line of their own.

The actors of a [zone](#zones) are declared together, so they stand together on the staircase, and the plate of
the zone is the rectangle of the floor around them. Where a zone opens or closes a step of the staircase is left
empty, and more where a plate would touch another one or an actor it does not hold: two plates are one inside the
other, or apart with floor between them. A staircase counts the room its plates take, and never ends inside a
zone, so a story with zones has more staircases than one with as many actors and none.

With `at col,row` you place an actor yourself. `col` grows towards the lower right of the screen, `row` towards the
lower left. The staircase starts at `0,0` and skips every cell you gave an actor, even one declared later.
Give two actors the same cell and the second declaration names both in a mistake on its line.
The plate of a zone goes around its actors wherever they stand: an
actor placed on the plate of a zone it is not in, or one that takes the plate of its own zone onto another, is a
mistake, named with its line.

In the live editor you can drag an actor to another cell instead: the editor writes `at col,row` for you, on
every actor, so the others stay where they were. A cell another actor stands on, or where the actor would break a
zone, as above, is refused: it stays where it was. The button that puts the actors back, over the scene, takes out
again every `at` it wrote. A page that draws controls of its own puts them back the same way, with
[`resetPositions()`](controls.md#put-the-actors-back) of its player.

The places of the actors with no `at` are each view's own: the staircase is the floor's, and [the flat
view](#the-flat-view) stands them in lines, as a page is read. A cell written with `at` is the same cell in both,
since the flat view is the same floor seen from straight above: `col` to the right and `row` down. A story placed
by hand has the same neighbours in both; one placed in part may not, so place all of its actors or none, or look at
it both ways.

## Zones

A zone is an environment that some actors share: a cloud account, a network, a region, a cluster, and outside
software a company, a department, a country. It is drawn as a plate of the floor around the actors that live in
it, tinted with its colour, with its title at the corner nearest the eye. A zone opened inside another is drawn
inside it. Where the titles of the two meet, at a corner their plates share, the inner one keeps its corner and the
outer one makes room, at any size a canvas writes them: each title stays by its own plate.

```tritone
story Signing in to a protected page
subtitle The browser never talks to AWS: the web server does.
legend -> request
legend --> response

you(laptop)[Browser]

zone app[Web platform] in sky
  web(server)[Next.js]
  api(gateway)[Platform API]
end

zone aws[AWS · eu-west-1] in amber
  cognito(lock)[Amazon Cognito]
  zone private[Private subnet]
    hook(chip)[Post-auth Lambda]
  end
end

step Ask for the page
  you -> web: GET /dashboard
  web -> cognito: is this session valid?

step Cognito runs its hook
  cognito -> hook: post-authentication
  hook --> cognito: claims
  cognito --> web: a token
  say The hook runs in the private subnet. Nothing outside AWS can call it.
```

| Statement | Meaning |
| --- | --- |
| `zone <id>[Label] icon <name> in <colour>` | Opens a zone. Every actor declared until its `end` lives in it. `[Label]`, `icon <name>` and `in <colour>` may be left out: the title is then the id, with no icon before it, and the floor of the zone a grey of the theme |
| `end` | Closes the zone opened last |

- A zone is a place, not an actor: no note is pinned on it. A message goes from an actor to an actor, and crosses
  the edge of every plate on its way. One end of it may be a zone, when what it reaches is the whole environment:
  see [a message to a zone](#a-message-to-a-zone).
- A zone has no place of its own: it is where its actors are. Its plate reaches half a cell past them, and half a
  cell past every plate in it.
- On the floor a plate is **as large as who is on the stage**: the rectangle of the actors of its zone that have
  come, which grows as the others come, step after step, and is whole once they all have. A zone a message goes to
  is whole from then on, and so is every zone where everyone is on the stage from the start: with
  [every link at once](embedding.md#every-link-at-once), in a story with [flows](#flows) that plays on its whole
  map, and in [the flat view](#the-flat-view). Nothing else moves as a plate grows: every actor stands where it
  stands at the last step, and the routes and the frame of the drawing are those of the whole plates.
- A zone comes with the first of its actors, its own or those of a zone in it, and stays: before that nothing would
  stand on it. In the example, the private subnet comes at the second step, with its Lambda. A zone whose actors
  take part in no step is there from the start, as they are. A message to a zone brings it sooner: see below.
- An actor keeps the colour of its kind, or its own `in`: the colour of a zone is the tint of its floor. Say with
  a zone where actors run or belong, and keep [colour](#colours) for something else.
- Its id is its own: no actor and no other zone has it, and like an actor's it is
  [no word of the language](#actors). Close every zone before the first step: a step is not in a zone.
- With `icon`, its title has the [icon](#icons) before its words, upright and as tall as they are: an account, a
  network or a cluster is told by its mark before its name is read. A mark stands on a light plate of its own, since
  the patch of a title is dark in the light theme. Where no pack has the name, the title is its words alone.

### A message to a zone

Some things are sent to a place, and to nobody in it. A release is deployed to production: no server of production
is who gets it, since all of them are replaced. A rule, an outage or a notice reaches everyone in a region, a
network, a department. Such a message is written as any other, with the id of the zone at one of its two ends:

```tritone
story Shipping a release

dev(laptop)[Developer]
ci(service)[CI]

zone prod[Production] in amber
  web(server)[Web app]
  db(database)[Orders DB]
end

step Push
  dev -> ci: git push

step Deploy
  ci -> prod: deploy v2
  prod --> ci: live
  say The release goes to the whole environment: every service in it is replaced.

step Check
  ci -> web: GET /health
  web --> ci: 200
```

| Written | Meaning |
| --- | --- |
| `ci -> prod: deploy v2` | A message from an actor to a zone. It ends on the edge of the zone |
| `prod --> ci: live` | A message from a zone to an actor. It leaves from the edge of the zone |
| `and`, `if`, `else` before either | As before any message |

**It is not a way around saying who answers.** A story says who talks to whom. Send a message to a zone when the
environment as a whole is what it reaches, and which part of it answers is not the point of the step, or is the
point of the next one. Where the environment has a door, a gateway, a load balancer, a firewall, a reception, the
message goes to that actor, as any message does.

- The other end is an actor outside the zone. One in the zone, at any depth, neither sends to it nor gets from it:
  nothing drawn from inside a plate to its own edge reads as arriving. An actor of a zone around it may: Cognito,
  in AWS, writes to the private subnet in AWS.
- The zone takes part in the step, and nobody in it does: its actors come with the steps that name them. A zone
  nobody has looked into yet is a plate with its title and nothing on it: "the request goes to AWS", and the next
  step opens AWS.
- A zone comes with the first message to it or from it when that is sooner than its first actor, and the zones
  around it come with it.
- The route ends on the edge of the plate, at the point of it nearest the actor at the other end, which it meets
  straight across, and never runs under the plate: its tip is on the line of the plate, and what runs along it stops
  there. A plate with an actor right outside every point of its edges, one actor between four neighbours on a map,
  is met at a corner.
- The plate answers: from the second the message lands on it or leaves it to the end of the step, its edge and the
  patch of its title are drawn in the ink of the theme, stronger than any other plate. Flat, the zone has a ring in
  the ink on its edge, for the step.
- One end is always an actor: a message from a zone to a zone is a mistake, and so is a note or a `pop` on a zone.

## The flat view

The same story can be drawn as a map: the floor seen from straight above, every actor and every zone on it from
the first frame, and the flow of the story lighting its way through it one step at a time. A story is drawn flat
when it is asked for with the model `flat`, and on the floor otherwise; the text does not change.

| Where the story is | Written |
| --- | --- |
| The live editor | The **View** menu over the text: `floor` or `flat`. The address of the editor keeps it, as `?model=flat` |
| A page of your own | `render(text, { model: 'flat' })`, `mount(element, text, { model: 'flat' })` |
| A link or an iframe | `embed.html?model=flat#…` |
| A [Markdown image](embedding.md#3-markdown-image) | `…/svg/<source>.svg?model=flat` |
| A block of Markdown, the extension for VS Code and Cursor | ```` ```tritone flat ```` |
| An element | `<tritone-diagram model="flat">`, `<pre class="tritone" data-model="flat">` |

Any other model, `planes` say, draws the story on its floor, with no error. [A system, seen
whole](stories.md#a-system-seen-whole) is a whole example.

The same drawing draws Mermaid text too: [`flat`](models.md#flat) is also a model of a graph, which draws it as
this map, every group a plate, every node a picture and every link running at once, with no steps. What a system
is made of, past what one story holds, is Mermaid text drawn `flat`, and each flow through it a story.

- **An actor is a card**: its picture and, beside it, its name. The picture is its [icon](#icons), when it has
  one, or else the shape of its kind as the floor draws it, made to fit: a tall shape is drawn smaller than a low
  one, and moves nothing around it. Every card of a map is one size, 172 units by 56, whatever stands on it: a
  little of the ink on the paper, with round corners and no outline, so an actor reads as a box and the only lines
  of a map are its routes and the borders of its zones. A name of up to 14 characters is on one line, a longer one
  on two, which goes on where a word ends, or where the line does when what is left would not fit on the second,
  so one of up to 28 is whole, and one the two lines do not hold is cut. The whole card is the actor's under a pointer,
  its name too: an icon drawn in lines is hollow, and a press between two of its lines still takes the actor.
- **Cards stand in rows and columns**, with the same room between two neighbours, 72 units across and down: that
  room is where the routes run and where the labels of the messages stand. The paper is dotted and has no line of
  its own: a line of a grid among the routes of a map would read as one of them.
- **A zone is a rectangle of the paper** around its actors, by the same rules as on the floor: every actor of a
  zone on it, and no other, two zones one inside the other or apart. It keeps 36 units around its cards, half the
  room between two of them, and a zone around another keeps 32 around that one. Its title is on its top
  edge, at its left, with its icon before the words: the ink of the theme on a patch the colour of the plate.
- **Where actors stand**: in the order they are declared, left to right, then on a new line. Actors in no zone
  stand three to a line, which a phone still shows with names to read. Where a story has zones, or more than 15
  actors, the lines are all about as long and as many as bring the map nearest to the shape of a screen: the
  actors of a zone stand together, as a block, and a zone in it is a block inside it. `at col,row` is the same
  cell as on the floor. If a new actor would stand on a cell you placed, it takes a free cell that keeps the
  plates apart.
- **A row or a column nobody stands on is drawn thin**: 64 units, where one somebody stands on is 244 across or
  128 down. Zones leave such rows between their plates, and they are where the routes from one zone to another
  run. One that more routes run along than fit it side by side is as wide as they ask, so a map with many links
  has wider lanes between its zones, and the same cards. The cells are the same, and so is the text: `at col,row`
  is the cell it is on the floor, and an actor dragged onto a thin cell takes it, its row and its column whole
  from then on.
- **A name keeps to its card.** In a canvas the labels of a map, of any number of actors, are written no larger
  than the longest line of a name still stands on its card, beside its picture: twice as large as the drawing has
  them at most, where the names are short, 1.4 times where a name is on two lines, a fifth larger at most where a
  zone is in a zone, whose two titles are one above the other, and on a map for a wide screen, and no larger than
  the drawing has them when a line of a name fills its card, at 14 characters. So at any zoom each name stands on
  its card, over no other name and no picture, and the map is as tidy from far as close up: a map a place makes
  small has small names, which a zoom or Motion brings to a size to read.
- **The title of a zone is read from far.** In a canvas the title of a zone that is in no other is written at the
  size the screen asks for, 11 pixels where its plate has the room, whatever size the names have: up to five times
  as large as the drawing has it, never wider than its plate, and no further than the end of a route to its zone
  on the edge it stands on, which no label lies over, or than the title of another zone in its way. So a map too large for its names still says what
  its parts are, and from far, where [the names are left out](#how-a-story-plays), with the titles of the zones in
  those, it reads as its parts and the lines between them.
- **A map for a wide screen.** A flat story of more than 15 actors is drawn to be read from far and zoomed into.
  Its cards are those of every map, and its lines are broken to the shape of a screen with or without zones. With
  its names held to their cards, the whole of a large map has small names: in a window 1440 pixels wide, with [the
  scene alone](embedding.md#the-scene-alone), 28 actors in seven zones are named at about 11 pixels, and 40 in
  zones three deep at about 5. A zoom, or [Motion](embedding.md#motion), brings them to a size to read.
- **Routes** are searched for as on the floor, around whoever stands in the way and around a zone neither end is in,
  a curve at each turn, 8 units round, with one difference: on a map the lines halfway between two rows are its
  channels, and a route takes one sooner than it goes out to open paper and around a whole zone. Two routes along
  one line stand side by side, 12 units apart, so there is paper between two lines at any zoom, and three or more
  that reach one actor the same way on one side of it share their line into it, as on the floor. On a map for a
  wide screen two that reach one actor the same way share their line too. No route runs under a card: a line
  beside cards has room for two routes on each side of it, and where more run there they stand closer, while a
  row or a column nobody stands on grows as wide as its routes ask, as above. A route ends 8 units from the edge
  of the card it comes to, on whichever side, with its tip: no tip lies on a card, and the card of the actor,
  which stands out for the step, shows who got the message. The line of a message that plays is finer than on the
  floor, about one and a half times a route nothing is on. The label of a message stands clear of every route its
  step plays on, so what runs along them never crosses its words. Of two labels on one line between two cards, a
  request and its answer, one stands over the line and one under it. The title of a zone moves along the top edge
  of its plate to where no route runs under it.
- **What plays is the flow.** At each step, whoever takes part in it has a card that stands out, a little
  stronger than the others and still with no outline, and whoever has not taken part yet is dimmed, with the
  routes no message has used yet. Nobody carries a count of the steps it took part in: who has taken part is who
  is lit. A picture of the story shows the same, step after step.
- **Every link at once.** The control after **Next** lights everyone and every route, at every step, and the step
  plays over them: the whole wiring of a system in sight while one flow goes through it. See
  [every link at once](embedding.md#every-link-at-once).
- **A message to a zone** ends on the border of its rectangle, and the zone has a ring in the ink on its border,
  for the step. The titles of the zones are written over what runs along the routes, as the names are, so a dot that
  lands under a title covers none of its letters. No label lies over the end of the arrow.
- The words of a step stand where the player has them, beside the scene or under it.

## Steps

`step <title>` starts a step. Every statement after it belongs to that step, until the next `step`.

Whatever shows a step numbers it: the player, the caption of an image. So a title that starts with its own
number is shown without it: the second step written as `step 2. Save the order`, `step 2) Save the order` or
`step Step 2: Save the order` is titled "Save the order". A number that belongs to the title stays, as in
`step 2-phase commit` or `step 3 replicas answer`.

| Statement | Meaning |
| --- | --- |
| `a -> b: label` | A message that **goes** from `a` to `b`: a request, an order, a payment, a file. `->>` is the same |
| `a --> b: label` | What **comes back**: an answer, a result, a receipt. `-->>` is the same |
| `a <-> b: label` | What two sides do **both ways**, together: open a connection, sign. The route gets an arrow at both ends |
| `and a -> b: label` | The message plays **together with the one before it**, not after it: two ways taken at once |
| `if a -> b: label` | The way taken **when a condition holds**. Its diamond and label are filled |
| `else a -> c: label` | The **other way out** of a condition, drawn with an open diamond and an outlined label on a broken line. It plays with the preceding message |
| `a -> b as <id>: label` | The message **carries** an entry of [the legend](#the-legend): the whole message takes the colour of the entry. Any arrow takes it, after the second actor; `if` and `else` do not |
| `pop <actor>: <emoji>` | Something **springs up** over an actor: a prize, a result. Most often one emoji |
| `say <text>` | Narration, read beside the drawing: a sentence or two. Each `say` is a paragraph |
| `idea <text>` | The one thing to remember. One per step; the last one wins |
| `note <actor>: <text>` | A label pinned above an actor while this step is on screen |
| `set <name> = <value>` | A metric, shown above the narration, or above the scene in a narrow player or a story with no narration |

Spaces around an arrow are optional. Tritone reads the longest arrow that fits, so `a-->b` and `a-->>b` both
mean `a --> b`, even when `a-` is also declared. An id that ends in a dash needs a space before its arrow:
`a- -> b` goes from `a-`.

The label of a message is optional. An emoji may stand wherever a text does: in a label, a note, a title. One end of
a message may be a zone instead of an actor, when it reaches a whole environment: see [a message to a
zone](#a-message-to-a-zone).

### Marked words

Words between two `==` are **marked**, as with a marker: the stroke of one lies under them. Mark the one thing of
a line a reader should not miss, a number, a status, a name: in the label of a message, in a note, in a sentence
of `say` and in the `idea`.

```tritone
story A payment that needs one more check

shop(browser)[Shop]
api(server)[Orders API]
bank(bank)[Bank]

step The order is taken
  shop -> api: POST ==/orders==
  api --> shop: ==201== Created
  say The shop gets its answer ==before the money moves==.

step The bank asks for more
  api -> bank: charge ==49.00 EUR==
  note bank: ==3-D Secure== asked
  idea A payment can be ==pending== for minutes: the order is not.
```

- A run starts on a word and ends on one: `==201==` is marked, and `a == b` is written as it is. A run that is
  never closed is text too.
- Mark little. A line that is marked whole says nothing more than one that is not: two or three words of a
  sentence, one run of a label.
- The stroke is yellow in both themes. A page gives it another colour with `--tritone-mark`
  ([theming](embedding.md#theming)); on a note it is a lighter amber, since a note is amber already.
- The words beside the scene have their stroke drawn across them as their step comes. In the scene a marked label
  comes as any label does, with its stroke.
- A title, a name and a metric are not marked: there the signs are written as they are.
- A [trail](trail.md#words-to-keep) marks words with the same sign: in what a milestone takes, in a risk and in a
  sentence of `say`.

### Ways taken together, conditions and prizes

A strategy is seldom one line: three doors lead to the same page, and a reader either books a call or does not.
`and` plays a message with the one before it, `if` and `else` are the two ways out of a condition, and `pop` makes
something spring up over an actor when the message before it lands.

```tritone
story From a reader to a booked call

blog(team)[Readers]
page(document)[Landing page] at 0,-2
popup(laptop)[Pop-up] at 2,0
form(check)[Sign-up] at 2,-2
call(clock)[Booked call] at 2,-4
mail(mail)[Follow-up] at 4,-2

step Two ways in
  blog -> page: the guide
  and blog -> popup: the guide
  say The same guide is offered in two places at once.

step One sign-up
  page -> form: e-mail
  and popup -> form: e-mail

step Ready, or not yet?
  if form -> call: books a call
  else form -> mail: not yet
  pop call: 💰
  say Who is ready books. The others get three e-mails that teach something.
```

- `and` needs a message before it in the step. `else` needs an earlier `if` in the same step. An `if` may stand
  alone, and several `else` messages may follow it.
- To show both ways together, write `else` just after `if`, as above. Like `and`, `else` joins the round of the
  preceding message. If a new message starts another round between `if` and `else`, `else` plays in that new round.
- The story draws both ways. Their diamonds and labels tell them apart even when both lines leave the same actor.
  Say the condition in the title of the step.
- A `pop` comes when the message written before it has landed, or as the step starts when none is. It stays until
  the step ends, over its actor and over a note there. More than eight characters are cut.

## Flows

A system has several walks through it: an order placed, an order refunded, a job that runs every night. As several
stories, the reader gets as many links and never sees that they cross the same parts; as one story of every step,
the reader loses the thread long before the last subject. `flow <title>` starts one walk of a story: the steps after
it are its steps, up to the next `flow`. The actors and the zones are the story's, declared once before the first
flow: one map, which every flow walks, and the reader chooses which one to follow.

```tritone
story A shop
subtitle One map, and what goes through it.
legend -> request
legend --> response

customer(user)[Customer]
zone shop[Shop]
  web(laptop)[Web shop]
  orders(service)[Orders]
  db(database)[Orders DB]
end
bank(bank)[Bank]

flow An order is placed
subtitle From the basket to the receipt.

step She pays
  customer -> web: pay
  web -> orders: place the order
step The bank answers
  orders -> bank: charge the card
  bank --> orders: paid
  orders -> db: save the order

flow An order is refunded
subtitle The same parts, the other way.

step He asks for his money
  customer -> web: refund
  web -> orders: cancel the order
step The money goes back
  orders -> bank: give it back
  orders -> db: mark it refunded
```

- **A story has flows or has none.** With one `flow` in it, every step is in a flow: a step written before the first
  is a mistake, said on its line, and so is a flow with no step. A story with no `flow` is what it always was.
- **A `subtitle` right after a `flow`**, before its first step, is the line that says what that flow is. Before the
  first `flow` it is the story's.
- **A flow is called by its letter**, from its place: A, B, C, and after Z, AA and AB. The player shows it beside the
  title of the flow, and what Tritone advises names a flow by it.
- **The steps stay one list**, in the order written. Everything that counts steps counts them through the flows: the
  `step` a page opens on, `?step=` of an address, the step `render` draws. A step that starts with its own number
  loses it, whether it counts from the start of the story or from the start of its flow: number the steps of each
  flow from 1, or not at all.
- **In the player** the flow on screen is a control under the title: its letter and its title, "A · An order is
  placed". A press opens the list of the flows, each with its letter, its title, its subtitle and how many steps it
  has, and choosing one opens its first step. The row of steps shows the steps of the flow on screen, and each other
  flow as one mark, named for it; the count says both, "Flow B · Step 2 / 2". The metrics are those of the flow on
  screen. A page that draws its own controls finds the flows in the handle `mount` gives it, `flows`, each with its
  title, its subtitle and its first step: see [steps and flows](controls.md#steps-and-flows).
- **Next and Back walk the whole story**: Next on the last step of a flow goes on to the first step of the next, and
  says so, "Next flow: An order is refunded". The last step of the last flow is the end, where Next is off and `→`
  does nothing, as Back and `←` at the first step. A [film](embedding.md#a-film) goes through every flow, in order,
  and starts again.

### What a flow starts with

How a flow begins depends on how many actors the story has, and the number is 20.

**Up to 20 actors, a flow plays as a story of its own.** At its first step the stage is what it would be at the first
step of a story: an actor and a zone come with the first step of this flow that names them, a route stays once a
message of this flow has used it, and a metric has the last value a step of this flow gave it, or a dash. Here is the
shop above at the first step of its second flow: the bank and the database the first flow used are not there yet.

<p><img src="assets/flows-own-stage.svg" alt="The shop at the first step of its second flow: the customer, the web shop and orders, alone on the floor"></p>

**More than 20, the story is a map: the whole of it is there, and the flow lights what it walks.** Every actor and
every zone is on the floor from the first step of every flow, who takes part in the step on screen stands in a ring,
and whoever has not taken part in this flow yet is dimmed, with the routes it has not used. A flow that starts with
two actors on a floor laid out for eighty would be an empty floor: this way the reader sees the system, and the flow
going through it. Here is the same step, with the shop grown to 22 parts:

<p><img src="assets/flows-whole-map.svg" alt="The same step in a shop of 22 parts: every part on the floor, dimmed, and the customer, the web shop and orders lit in their rings"></p>

- **Where everybody stands is the story's**, in both cases: the floor does not move from one flow to the next.
- **[Flat](#the-flat-view)**, a map shows everyone at every step, whatever it holds: who took part and the routes
  that were used are those of the flow on screen.
- **With [every link at once](embedding.md#every-link-at-once)** everyone is there and every route of the story is in
  the ink, in both cases.
- **20 is not the 12 of [what one story holds](#what-one-story-holds).** 12 is how many actors a floor holds before
  their names are too small on a phone; 20 is from where a story with flows shows its whole map. A story of 13 to 20
  actors with flows is advised as any story of that many, and still plays each flow as a story of its own. The
  number is for now: pictures of more stories may move it.

## The legend

The player lists what travels, each entry beside its sign. Read down the first column and then the second
where there is room for two. From 720px wide the legend sits below the narration beside the scene. In a narrower
player or a story with no narration it sits above the scene.

By default the legend lists the arrows the story uses, in words that work for a call to an API and its answer,
an invoice and its payment, or a brief and the numbers a month later.

**Colour follows the sender.** The line, arrowhead, moving sign and label all use the colour of the actor
that sends the message, either its [own colour](#colours) or the one you give it with `in`. When an amber
actor sends a message to a blue one, an amber dot goes out. When the blue actor answers, a blue ring comes back.

**Shape tells you what travels.** The legend shows the signs in ink so they work for every sender. Even if
both actors are blue, the solid dot and the open ring tell the two messages apart. The same distinction stays
on the labels and arrowheads when nothing moves.

| Written | Sign and label | The legend says |
| --- | --- | --- |
| `a -> b` | Solid dot and filled label | goes |
| `a --> b` | Ring and outlined label | comes back |
| `a <-> b` | Two dots, with a tip at each end of the line. The colour is neutral sand since both sides send | both ways |
| `if a -> b` | Solid diamond and filled label | yes |
| `else a -> c` | Open diamond and outlined label on a broken line | no |

A story says more with `legend`, in two forms: its own words for an arrow, and entries of its own, the things that
travel in it.

| Statement | Meaning |
| --- | --- |
| `legend -> <words>` | The words the legend shows for that arrow, in this story. Also `legend --> <words>`, `legend <-> <words>`, `legend if <words>` and `legend else <words>`. An arrow with no such line keeps the words above |
| `legend <id>[Label] in <colour>` | An entry of the story's own: a thing that travels, with a sign of its own. `[Label]` and `in <colour>` may be left out: the label is then the id, and the colour the first that no entry has |
| `a -> b as <id>: label` | The message carries that entry: its sign runs along the route, and not the one of the arrow |

```text
story Loading a page through a CDN
legend -> request
legend --> response
legend <-> handshake
```

- **Name the arrows of a story of calls between systems**: a page loaded through a CDN, a sign-in, an agent that
  calls a tool, a payment by card. Where every `->` is a request and every `-->` its response, write
  `legend -> request` and `legend --> response`, and `legend <-> handshake` for a connection two sides open. It is
  written, never guessed: the kinds of the actors cannot tell.
- **Leave any other story as it is**, or give its arrows words of its own: money between companies, a parcel on
  its way, a brief between two desks. A `->` that carries an alert, a release or an answer is not a request, even
  in a story about software.

```tritone
story A social post, from an idea to its numbers
subtitle What travels between the desks of an agency.
legend brief[A brief] in lilac
legend work[Work to approve] in amber
legend data[Numbers]
legend -> a hand-off

pillars(book)[Content pillars]
writer(user)[Copywriter] at 0,-2
designer(user)[Designer] at 2,0
review(check)[Approval] at 2,-2
planner(clock)[Scheduler] at 2,-3
feed(phone)[The feed] at 3,-3
numbers(chart)[Analytics] at 3,-4

step One brief, two crafts
  pillars -> writer as brief: one theme
  and pillars -> designer as brief: one theme

step Both meet at approval
  writer -> review as work: caption
  and designer -> review as work: visual

step Out at the right hour
  review -> planner: approved
  planner -> feed: posted

step The numbers come back
  feed -> numbers as data: reach, saves
  numbers -> pillars as data: what worked
```

In the player its legend reads "A brief", "Work to approve", "Numbers" and "a hand-off", each beside its sign: a
lilac square, an amber triangle, a sky hexagon and the solid dot of the arrow. A picture, as on this page, has no
legend.

- **Give a story entries of its own** when what travels is not what the arrows say: a story that is not about
  software, where "goes" and "comes back" tell a brief from a payment no better than a colour does, or one where
  more than two kinds of thing travel, such as the order, the parcel and the notices of a delivery. A story of
  calls between systems needs none: its arrows are its requests and its responses.
- **A sign for each**: an entry has a colour and a shape, the same in the legend and on the route, so it is told
  apart without its colour too. The shapes are a square, a triangle, a hexagon and a cross, in the order the entries
  are declared. The colours are `sky`, `amber`, `lilac` and `sand`, as the [theme](embedding.md#theming) draws them.
  Each entry has its own colour. An actor can have the same colour as an entry.
- **Four at most**, each declared once, with a label cut at 24 characters as a name is. The legend lists the
  entries a message carries first, in the order they are declared, then each arrow whose own sign runs along a route.
- **The arrow keeps its job**: which way a message goes, and the tips of its route. With `as`, the sign runs at the
  same seconds as a dot would. The colour of the entry replaces the sender's colour on the sign, line, tips
  and label. A way out of a condition keeps its diamond and takes no `as`.
- **The legend says what travels at each step**: in a story with entries of its own, a sign of the legend that runs
  along no route of the step on screen, an entry's or an arrow's, is drawn at rest, faint, as the actors that take
  no part are under [Motion](embedding.md#motion). A step that plays no message rests nothing, and a story with no
  entry keeps its whole legend at every step.

Both forms are written before the first step and outside any zone. An arrow is given words once, and `->>` is the
arrow `->` here too, and `-->>` the arrow `-->`; an entry is declared once, and before a message carries it. The words
and the labels are text, not markup. No actor and no zone is called `legend`, and no entry `if` or `else`. The
legend is the player's: a picture of the story, as an [image](embedding.md#3-markdown-image) or as `render` gives
it, has none, and shows the signs of the entries with nothing that says what they are.

## How a story plays

- The messages of a step play **one after the other**, in the order written, 1.3 seconds each. One written with
  `and` or `else` plays with the one before it, in the same 1.3 seconds.
- The sign of a message in [the legend](#the-legend) runs along its route. It sets off slowly, is fastest
  halfway and slows down to land on the end of its line, **in the place of the tip**: over the last three tenths of
  its seconds the tip of the route goes into that end, and what was sent stands where it was sent to. It stays there
  for as long as its line is heavy: to the end of the step, or until a later message of the step sets off on the
  same route, when it leaves and the tip is back. A route two messages go opposite ways on has a tip at both ends:
  the one at the end a message left is off for as long too, so a heavy line never shows a tip that points back.
- The tip of a route is there before anything runs to it, as large as it ever is, and nothing grows where a message
  lands. The line of a message grows behind what runs along it, from who sends it, at the same pace, so its head is
  under what runs all the way, and is whole as that lands, under it; what two sides do together keeps a tip at the
  end it left. A line is whole while its message is the last said on its route: it steps back to the faint line of
  the route the moment a later message of the step sets off there, so an answer never grows over its question, in
  two colours. A picture nothing moves in has every line of the step whole, each with its tip, and nothing standing
  on it. The way a condition does not take is a broken line, which comes into sight over those seconds instead. A
  line keeps its colour as it grows, when the message lands and as it goes at the next step.
  The shade is deeper on light paper and lighter on dark paper. A line from a zone uses its tint, or `sand`
  for a zone with a grey plate.
- In a story with entries of its own the legend follows the steps: what the step on screen carries stands out, and
  every other entry and arrow is at rest.
- What `pop` writes springs up in half a second, past its size and back, and the step lasts 0.9 seconds longer
  for it to be seen.
- On the floor an actor **appears at the first step that mentions it** in a message or a note. An actor no step
  mentions is there from the start. A zone appears with the first of its actors, its own or those of a zone in it,
  or with the first message to it or from it when that is sooner, its plate and its title together, and stays.
- A message to a zone ends on the edge of its plate: what runs along it stops there, and the plate answers, its
  edge and its title drawn stronger from the second the message lands on it, or leaves it, to the end of the step.
  Even when the last message lands on the zone, its answer stays in sight until the reader changes steps.
- [Flat](#the-flat-view), every actor, every zone and every route a message will use is there from the first
  frame, and an actor and its name, and a route, are dimmed until they take part. This is the one thing the two
  views play differently: what comes on the floor lights up on the map, at the same second.
- A route stays on the floor in faint ink once used, with a tip at each end a message reaches. The line of a
  message of the current step is drawn stronger over it: twice as wide, and on a map about one and a half times,
  with the tip every line has, one size on a faint line and on a strong one. They lie on the floor as every route
  does, under the shapes: no line is drawn over an actor.
- **Back** and **Next** go one step, and so do `←` and `→`: at the first step and at the last they do nothing, and
  **Replay**, the button that runs a step once it is over, or `R` plays a step again.
- A page with controls of its own pauses the step, plays it on from where it was or again once it is over, and stops
  the story on the start of its first step, which ends a film: see
  [play, pause and stop](controls.md#play-pause-and-stop). It turns Motion on and off, puts the words away and
  brings them back, and shows every link at once, as the player's own controls do: see
  [the reader's choices](controls.md#the-readers-choices). Motion turned off ends a film on the step on screen.
- Between **Back** and **Next** the player has a row with a mark for each step: the steps behind the reader are
  darker, the step on screen is in the ink, and a press on a mark goes to its step. In a story of more steps than
  the row has room for, it has two levels and never scrolls: the steps of the group the reader is in, and one
  longer mark for each other group, which a press opens at its first step. A group is a run of seven steps from
  the first, or more on a narrow row. See [how a story fits its element](embedding.md#how-a-story-fits-its-element).
- The player has a control after **Next** that shows **every link at once**: everyone is on the stage and every
  route is drawn in the ink, whatever the step, and the step plays over them. A second press gives the story back
  as far as it had got. On the floor whoever had not come yet grows into its place at the first press, as at a
  step, and shrinks away at the second. See [every link at once](embedding.md#every-link-at-once).
- In the player, from one step to another, an actor that appears grows out of its place on the floor, past its
  size and back as a spring does, in a little under a second, and its name comes with it. One the reader steps
  back from swells a little, then shrinks into its place. An actor that was already there does neither: not when
  a step is played again, and not at the first drawing.
- A zone that appears grows the same way, out of the middle of its plate, with its title, before what stands on
  it: an outer zone first, then a zone in it, then their actors, each once the plate under it has nearly grown.
  When the reader steps back, its actors shrink first, then a zone in it, then its plate.
- A zone that was there and holds more of its actors at the next step, or fewer, grows or shrinks to the plate it
  then has, from the one it was, in four tenths of a second: see [zones](#zones).
- The line of a message that had landed goes into its end when the reader goes to another step, from its tail as
  it grew, and fades as it gets there, in a little over half a second; what stood on that end stays where it stood
  and fades as the line reaches it. **Pause** holds it, as it holds what grows
  and shrinks, and a reader who moves on again before it is gone takes it away with the step it was in.
- A label the next step shows again, a name, the title of a zone, or a note or the label of a message said again,
  glides to the place that step gives it in less than half a second, where it would jump. A label the next step shows
  from its start and the last did not comes from nothing in three tenths of a second, and one it no longer shows
  goes as fast, the title of a zone with its plate. **Pause** holds them as it holds a shape. The words beside the
  scene come in as fast, rising a little, and so does a metric that changes. None of it when a step is played again,
  nor when the actors are put back: the labels are then where the step puts them at once, as the actors are. Where the
  reader drags an actor, what the move changes glides there in a quarter of a second: see
  [an actor under the pointer](embedding.md#an-actor-under-the-pointer).
- In a [canvas](embedding.md#the-canvas) the player has **Motion**: a camera holds who plays. While a message
  is on its way the shot is the actor that sends it and the one that gets it, both, with the route between them
  and what it says, in the middle of the scene, and it does not move: what runs along the route is what the eye
  follows. A zone a message goes to is held by the point of its edge the route ends on. Messages that play
  together, in one zone or in several, are one shot, which holds every actor that sends one and every actor that
  gets one. From one message to the next the camera turns as the first lands and the next leaves: straight from
  one shot to the other where they share an actor, and where they are two flows in two parts of the drawing it
  first opens to hold both, then closes on the second. Once the last has landed it draws back slowly to everyone
  who took part in the step, a zone with the whole of its plate and its title. Whoever sends or gets a message of
  the round that is playing is lit while it plays: a heavier contour, its name on the ink, and the floor under it
  glowing in its colour. Both rounds are lit as the camera turns, everyone in the step as it draws back, then
  nobody; whoever has no part in the step stands back, dimmed with its name. What runs along a route is in the
  scene all the way, however long the way, and so is where the next message leaves from as this one lands: the
  camera is held to them. Under Motion a step takes its
  time: it waits 0.8 seconds before its first message, and a message takes one and a half times as long, about
  two seconds. See [Motion](embedding.md#motion). A page may ask for [a film](embedding.md#a-film): the story then
  goes from step to step by itself, until it is pressed. A single step repeats. With no steps the drawing
  stays still. A film only to watch has no control of its own, and nothing
  a reader does takes it: the page around it pauses it, with a button of its own.
- In a canvas the actor under a pointer that hovers stands out: its name is written in the paper on the ink,
  the contour of its shape is heavier, every route on the stage that ends on it is drawn in the ink, and whoever it
  has no link to stands back, dimmed. It says what can be taken and dragged to another cell, and whom it talks to.
  See [an actor under the pointer](embedding.md#an-actor-under-the-pointer).
- The name of an actor stands under its shape. Where the shape beside it, a name before it, or the end of a
  route on the edge of a plate is in the way there, it goes to one side, no further than it still stands under the
  middle of its shape, or else over the shape. A name of about 16 characters has the room under its shape between two neighbours.
- The title of a zone stands under the corner of its plate nearest the eye, on a patch in the colour of the zone,
  or at the nearest place from there where it lies over no shape and no name. It is drawn over the routes, as
  every label is, and makes room as a name does. Its icon is a part of it: the room it makes is for its words and
  its icon, and in a canvas the icon is the size of the words on the screen, whatever the zoom.
- The label of a message stands by the middle of its route, **beside the line and never on it**: at the nearest
  place where it lies over no shape and keeps a little paper between its box and every line its step plays on.
  Between two neighbours that is beside the higher one and over the lower one, so both shapes and the arrows of
  the route stay in sight, and the two labels of a question and its answer each have a row of their own. The words
  several messages of a step bring to one actor, or take from one, are **said once**, by the end they share: twenty
  services that each send `metrics` to one say it once, where they arrive. A note stands over its actor. Labels are
  drawn over the routes, so a line never crosses a word. No label, of a step, of an
  actor or of a zone, lies over the end of a route on the edge of a plate, with its tip and the dot that lands
  there: an arrow that ends on a zone is in sight at any size.
- The label of a message comes on a patch the colour of its sign as the message sets off. A note comes on amber
  as its step starts. Both fade in over three tenths of a second. A name and the title of a zone come with what
  they name. A label on screen from the first frame of a step to its last is there at once, as in a still picture.
- What runs along a route, the dot of a message or the sign of what it carries, passes over the shapes and under
  every label: no dot ever covers a word. A label it passes under lets it through: the patch of the label is sheer
  for as long as the dot is under it, and solid before and after, while its words stay as they are, over the dot.
  The patch does not come and go at every edge. It is sheer from a little before the dot touches the label, a few
  pixels, to a little after it has left, so a dot that runs along a side of a label or turns beside it changes it
  once; and the answer that comes back under a label within two thirds of the time a message takes finds it sheer
  still, as it does when the message left the label in about the last quarter of its way.
  It fades there and back in a quarter of a second. As an image a story does the same, on the same clock.
- A label that had to go far from its route is tied to it: a thin line from the label to the middle of the route,
  drawn under every label. Far is more than a row and a half of labels between its box and that middle. One row
  over it, where most labels stand, needs no line. A name and a note have none: each stays by its own actor.
- In a [canvas](embedding.md#the-canvas) a label is a size on the screen, not in the drawing: its words are read at
  11 pixels at least and 14 at most, in a place of any width and however far the reader zooms in, and between the
  two they grow with the drawing. That holds as far as the drawing has room for its labels. On the floor that is
  as large as no more names stand away from their shapes than at the drawing's own size, twice as large at most: a
  name stands by its shape while its box touches the box of the shape, and twice the size, then 1.75, 1.5 and 1.25
  times, are tried in turn. On a [flat](#the-flat-view) map it is as large as a name keeps to its card. And from far a
  label shrinks with the drawing: once the reader zooms out of the whole drawing, its labels are beside it what
  they were with the whole of it in sight, and never larger. Where a label would be under 4 pixels, a name says
  nothing of whose it is: the names are left out there, and so are the slots, the screens and the lights of the
  shapes, so a map seen from far is its plates, their titles, its shapes and its routes, and the names come back as
  the reader zooms in. A [flat](#the-flat-view) map leaves out the titles of its zones in zones there too, and
  writes those of its outer zones at a size to read. The name of the actor under a pointer is always written. Each time the size of the labels
  changes they take their places again, around the shapes as large as they then are, and the line of a label
  follows it. In a page and as an image a label is a part of the drawing, 12 units tall.
- A metric keeps its value until a later step sets it again. Before its first `set` in a flow it shows a dash.
  The player reserves room for every value the metric takes across the story. A value that wraps onto several
  lines leaves the scene and the legend in place, even when the reader switches flows.
- Statements written before any `step` open an untitled step. A story with actors and no statements is a still
  picture.
- In a story with [flows](#flows), up to 20 actors each flow plays as a story of its own, from an empty floor; past
  20 every flow plays on the whole map, and lights what it walks. What a step brings on and what it dims are those of
  its flow, on the floor and flat.
- With reduced motion, each step is shown as it ends: every label and every line whole, no moving packet. No
  actor, zone or line grows or shrinks, no label or word comes, goes or glides, and there is no Motion. A zone that took part in the step is shown
  answering. Flat, a step still shows whose card stands out and who is dimmed. A plate is at once the size its
  step has it. Asking for less motion while the story
  plays settles the current step and stops a [film](embedding.md#a-film) there. A film only to watch that was
  playing plays on by itself once motion is allowed again; one mounted while the reader asked for less motion
  stays still.

As an image ([how](embedding.md#3-markdown-image)), the story plays every step in turn and starts again, with the
step number and title as a caption; for a reader who asked for less motion it holds its last step. Narration,
ideas and metrics are part of the player, not of the image. A story with flows plays every flow, in order, as one
walk.

## Mistakes

Every error names its line:

```text
Tritone: line 9: "ap" is not declared. Declare it first, like ap(server)[Label]
Tritone: line 4: "api" is declared twice
Tritone: line 3: "api" stands on the cell of "web". Give it a cell of its own with at
Tritone: line 12: "=>" is not an arrow. Write one of: ->, -->, <->
Tritone: line 13: cannot read "web -> api GET /orders". Write a message as: <actor> -> <actor>: <label>
Tritone: line 8: "Step" is written in lower case: step Checkout
Tritone: line 3: "db" needs a kind or a label to be an actor, like db(server)[Label]
Tritone: line 3: cannot read "db(database)[Orders". Write an actor as: <id>(<kind>)[Label] icon <name> in <colour> at <col>,<row>
Tritone: line 5: "red" is not a colour. Write one of: sky, amber, lilac, mint, coral, sand
Tritone: line 14: "end" closes a zone, and none is open
Tritone: line 15: "end" closes the zone opened last: write it alone on its line
Tritone: line 2: write a zone as: zone <id>[Label] icon <name> in <colour>
Tritone: line 6: the zone "aws" is never closed. Close it with: end
Tritone: line 11: close the zone "aws" before the first step: a step is not in a zone
Tritone: line 21: "hook" is in the zone "aws": a message to a zone comes from outside it
Tritone: line 22: "aws" and "onprem" are two zones: one end of a message is an actor
Tritone: line 23: "aws" is a zone: a note is pinned on an actor
Tritone: line 3: write an entry of the legend as: legend <id>[Label] in <colour>, or legend -> <words>
Tritone: line 4: the legend names "->" twice
Tritone: line 5: "brief" is in the legend twice
Tritone: line 6: "coral" is not a legend colour. Write one of: sky, amber, lilac, sand
Tritone: line 7: "amber" is the colour of "work" already
Tritone: line 9: the legend has room for four names of its own
Tritone: line 12: the legend is said before the first step: it holds for the whole story
Tritone: line 18: "breif" is not in the legend. Declare it first, like: legend breif[Label]
Tritone: line 22: a way out of a condition has its own look: write it without "as"
Tritone: line 3: "idea" is a word of the language and cannot name an actor. Give the actor another id, like idea1
Tritone: line 9: "idea" is a word of the language, not an actor: a message starts with the id of the actor it comes from
Tritone: line 12: "cache" stands on the zone "aws", which it is not in. Move it with at, or declare it in the zone
Tritone: line 14: a flow needs a title: flow <title>
Tritone: line 9: close the zone "shop" before the flow: a flow is not in a zone
Tritone: line 8: this story has flows, and this step is in none: write a flow before it
Tritone: line 20: the flow "Every night" has no step: write its steps after it
Tritone: line 16: a subtitle says what the story or a flow is: write it right after the story or the flow
```

The mistake of `cache`, which stands on a zone it is not in, is found where the actors stand, and so is a zone
whose actors, placed with `at`, take its plate onto another: each is named on the line that declares what has to
move.

## Limits

- Labels are clipped: 36 characters on messages and notes, 24 on actor names, or 28 on the two lines of a card of a
  [flat](#the-flat-view) map, and 24 on the titles of zones and on the words and the labels of the legend. Text is
  plain: no Markdown.
- A legend has room for four custom entries, each with its own colour and shape. Their
  shapes are about as large as a dot: on a phone, where a drawing is small, a hexagon is a few pixels wide and close
  to a dot. A short label helps tell them apart. In a single column a legend with every arrow and four
  entries takes at least nine lines.
- A picture of a story, an image or what `render` gives, has no legend: the signs of the entries run along its
  routes, and nothing in it says what they are. Say it in the subtitle, or show the story in a player.
- Label boxes are sized for a monospace font with single-width characters; wide scripts and emoji overflow them.
- A label never lies over another label or over a name, and neither a name nor the label of a message lies over
  a shape: each takes the nearest place that is clear, and a note moves up until it is. No label lies over the end
  of a route on the edge of a plate, so the name of an actor right beside that end stands over its shape. A name with no clear place
  by its own shape stays under it. The room beside a
  route is the gap between the actors on either side of it, about 16 characters wide. A longer label goes over
  their heads, further from its route: keep the labels between neighbours that short, or move the actors apart
  with `at`. A note can still cover part of a shape.
- A route is drawn under the shapes, the one that is playing too. Where it ends behind a tall shape, a laptop
  seen from behind its lid, that shape hides its tip: what says which way the message goes there is the packet
  that runs along it.
- What lands stands on the end of its line, where the tip was, so the line of a message that has landed ends in
  its sign and not in an arrow: a dot for what goes out, a ring for an answer. Which way it went is said by where
  the sign stands, and by the tip of the route once the message leaves that end. A picture nothing moves in keeps
  the tips. The tip gives its place by animations of the drawing, looked at in Chrome and in WebKit: a viewer that
  does not take the tip off a line shows the faint tip of the route under what stands on it.
- On a phone, where a drawing is small, the contour of a shape is no heavier than the lines inside it: about a
  pixel each.
- A route passes over no actor, and may still pass behind one: the floor a cell away from a tall shape is clear of
  it, and the floor halfway to it, which only an actor closed in on four sides makes a route take, is partly
  behind it. Two routes may share a stretch of floor.
- The camera of Motion moves and zooms. The floor is always seen from the same angle: nothing turns.
- A condition is drawn, not decided: `if` and `else` both play, and the words say which way is which.
- Messages that play together from one actor may share the first stretch of their routes, and their labels then
  stand close: give those actors cells of their own with `at`.
- An emoji is drawn by the font of the system that shows it: it is not the same picture everywhere.
- Ten kinds have their slots, grooves, keys, screens and lights as small faces, and 23 others as thin lines: the
  two ways of drawing stand side by side in a story. A slot, a groove or a key is as dark as the line of the
  drawing, so in the dark theme it is light, and a slot reads as a plate more than as a hole.
- A label lets a dot through as a whole patch, not where the dot is: a wide label is sheer from end to end while
  a dot is under one end of it. A dot counts as under a label once about half of it is: one that only touches an
  edge is in plain sight, and the label stays solid. What has landed and stands on the end of its line keeps a
  label sheer only while it stands under it: beside it, the label is solid again once the message has landed. What springs up over an actor has no patch, and a dot under
  it is behind its letters.
- The line from a label to its route is straight, and is drawn over the shapes and under the labels. It may cross
  a shape, and where another label stands between the two it passes under that one and comes out of it: of two
  labels piled over two different routes, the line of the upper one then looks like the lower one's.
- The actors stand as far apart as labels of the drawing's own size need, and a canvas writes the labels of the
  floor larger only as far as that sends no more names away from their shapes. A story whose names fill the room
  between its neighbours keeps its labels at the drawing's own size, or a little larger: in a narrow place such as
  a chat on a phone, or in a drawing of many actors, they are under 11 pixels, each by its shape. Zoom in, or use
  Motion. Written larger, a label may reach past the frame of the drawing, where the edge of the player cuts it:
  zoom in, or move the view. A label is never more than twice as large as the drawing has it. Zoomed out past the
  whole drawing it is smaller still: it shrinks with the drawing there, and is not held at a size to read. Under 4
  pixels the names are left out until a zoom brings them back: a story of nine actors in zones, on a phone, shows
  none of them with the whole of it in sight. A pointer over an actor writes its name, and a finger, which hovers on
  nothing, brings the names back with a zoom.
- A zone is drawn around its actors from the step its first actor, or the first message to it, comes at to the
  last: once there it stays, as they do, even at a step none of them takes part in. No message goes from a zone to
  a zone, and no note is pinned on one.
- A plate on the floor is as large as who is on the stage, and the routes are those of the whole plates: at an
  early step a route may go around floor that is still bare, where the plate will be. In a picture that plays by
  itself a plate takes its next size at once, where the player grows it.
- A picture of a story with flows that plays by itself, an image or what `render` gives with no `step`, plays every
  flow in order as one walk: it has no control to choose a flow with, and up to 20 actors it does not clear the stage
  between two flows, as the player does. With a `step` it is that step as the player shows it, in its flow.
- In a story with flows the groups of the row of steps are its flows: a flow of more steps than the row has room for
  is not cut into groups again, and its marks, and the room between them, shrink to fit.
- A flow is named by its letter wherever a short name is needed, in the count and in what Tritone advises, so
  advice never quotes the text of a story.
- A route to a zone ends on the edge nearest the actor at the other end, by the costs a route is chosen with, and a
  route to an actor in the zone may run along the same stretch of floor up to that edge: the two then share it. A
  plate walled in by actors, one actor between four neighbours on a map, is met at a corner. While a message to
  a zone plays, the shot of Motion holds who sends it and the stretch of edge it lands on, which the title of a
  large plate is not in: the camera then draws back to the whole plate.
- A plate is a rectangle of the floor, and a staircase climbs across it: around three actors or more it holds
  floor nobody stands on. Each zone inside another adds half a cell all around it, and a step is left empty where
  a zone opens or closes, so a story with zones is wider than one with as many actors and none. The camera of
  Motion frames who takes part in a step, and may cut a plate.
- Under Motion a shot holds both ends of a message where the scene shows that much with a label of the drawing's
  own size still read at 11 pixels. A message whose two ends are further apart than that, across a large map on a
  phone, is the one the camera goes with, from who sends it to who gets it, on whom it rests while the message
  still has a third of its seconds to go, about a quarter of its way, or a little later on a way several times
  longer than the scene shows, where the camera is never so far ahead that the message is out of the shot, and is
  held to the message, which is in the scene all the way: the two are never in sight together. Several messages that play together are
  always held whole, however far apart, and may be small. A message takes the same two seconds whatever the length
  of its route. The first message of a step may set off out of the scene, where the camera is still coming from a
  step far from there: it comes in as the camera does.
- Who is lit under Motion goes by the round: a step whose messages all play together lights all of them at once,
  however many. A shot that holds them far apart may be too small for names, and a lit actor is then told by the
  glow under it, larger from far: a point of light. A pointer that hovers wins over the light, and a picture of a story shows nobody
  lit.
- What a pointer shows of an actor it hovers over is for a mouse or a trackpad: a finger does not hover, and no
  key lights an actor. Its links are the routes on the stage: on the floor, one the story has not reached yet is
  not lit, until the step that first uses it or with [every link at once](embedding.md#every-link-at-once).
- An icon needs a pack the page registered. The live editor, its image endpoint and the site register Tritone's
  [kit](icons.md), and so does the [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server), whose page is handed the icons a story
  names a moment after it first drew the story with none. The extension for VS Code and Cursor registers none, and
  draws a story with icons as one with none.
- Flat, the shape of a kind is the floor's, seen from the same angle: a small picture in three dimensions on a map
  that has two. Every card is one size, so a name longer than its two lines is cut, to 28 characters at most. A zone
  takes room on every side for each zone inside it, so a map of zones in zones is wide, and on a phone its names
  are under 11 pixels: read it there with Motion. A name keeps to its card on every map, so one long name makes
  the labels of a whole map smaller, in a canvas where shorter names would be written larger than the drawing has
  them: keep the names of a map short. A map of more than 15 actors has names under 11 pixels wherever the whole
  of it is in sight, on a wide screen too, and from far only the titles of its outer zones are read. Only a row
  or a column nobody stands on at all is drawn thin: one actor anywhere along it keeps it whole from one edge of
  the map to the other. An actor dragged onto a thin row makes it whole, and what is under it on the map moves
  down by that much; a row it stood on alone goes thin when it is let go, and the map closes up then. A row
  nobody stands on is as wide as its routes ask, so on a map of many links a drag that changes the routes along
  one changes its width, and what is past it moves by that much. Where more than five routes run along one line
  beside cards, or more than two on one side of the edge of a plate there, they stand closer than 12 units. The
  title of an outer zone that is written larger from far stands at the left end of its plate, wherever the routes
  cross its edge, and one with the end of a route near that end of its plate is no larger than the names. A shape
  much taller than it is wide is small on its card. The MCP server draws a story on its floor unless its tool is
  called with `flat`.
- Routes side by side are put in order by the side each turns to, with no search for the fewest crossings: on a
  busy map two of them may cross where another order would not, and five along one line are a band over two fifths
  of a cell wide, 48 units on a map. Routes share a line only into an actor they all reach, or out of one they all
  leave, and only where more of them come to one side of it than the side has room for: two that run together
  between other ends stand side by side. Where two lines cross, one is drawn over the other with no bridge: a
  crossing is told from a turn by its corner, which a turn rounds. A route goes around a zone it has nothing to
  say of while the way around is shorter than what the plate costs it, twelve cells of way for each half cell on the
  plate: where zones leave it no way around that short, a route still crosses one. With
  every link drawn at once a map of many links is dense: the links of 28 parts are a mesh, and are read a step at a
  time.
- A label keeps off the lines of its own step, not off the faint routes of other steps, and a note stays over its
  actor whatever runs behind it: its patch lets a dot through instead. With no clear place near its route a label
  stays on it. Words said once for several messages are said by the first of them: its colour and its sign are
  that message's.
- A badge is about a third as wide as its shape: on a phone its icon is about 10 pixels, and a detailed mark is hard to
  tell there. A note pinned over an actor may cover its badge. An icon in two packs is the one of the pack
  registered first: write `pack:name` to choose.

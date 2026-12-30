# Tritone documentation

Tritone turns a few lines of text into an animated isometric diagram: actors on a floor, messages travelling
between them, and a narration that explains each step. It also draws the way to a goal as a road, milestone by
milestone, and reads Mermaid text and draws it in space.

A diagram is only text, so anything that writes text can draw one: you, a script, an AI agent. This page lists
what there is to draw with, and what each part is for. Every example is a whole diagram, and the picture under it
is what that text draws.

**New here?** [Use cases](use-cases.md) shows what people use Tritone for, one situation at a time.
[Choosing a diagram](choosing.md) says which one answers your question, and how much it holds.
[Stories](stories.md) and [Models](models.md) show every diagram it draws, each with an example and what it is
good for. None of these pages asks you to write code, and the words they use are explained
[at the end of this one](#words-used-in-these-pages).

## Components

| Component | Use it to | Reference |
| --- | --- | --- |
| [Story](#story) | Explain how something happens, one step at a time | [The story language](language.md) |
| [Actors](#actors) | Show who takes part, each as the thing it is | [Kinds](language.md#kinds) |
| [Zones](#zones) | Show which actors share an environment: a cloud, a network, a company | [Zones](language.md#zones) |
| [Messages](#messages) | Show what goes from one part to another, and what comes back | [Steps](language.md#steps) |
| [Legend](#legend) | Say what travels in a story: what each arrow is, in the story's own words where it has some, and up to four things of its own, each with a colour and a shape | [The legend](language.md#the-legend) |
| [Narration](#narration) | Say why a step matters, and follow a number through the story | [Steps](language.md#steps) |
| [Flows](#flows) | Tell several things that go through one system as one story, and let the reader choose which to follow | [Flows](language.md#flows) |
| [Flat view](#flat-view) | Show a story as a map, every part in sight, with the flow lighting its way through it | [The flat view](language.md#the-flat-view) |
| [Trail](#trail) | Show the way to a goal, milestone by milestone, and where the team is on it | [Trails](trail.md) |
| [Mermaid in 3D](#mermaid-in-3d) | Show what a system is made of, from Mermaid text you already have | [Graph views](graph.md) |
| [Models](#models) | Choose the question a diagram of Mermaid text answers | [Models](models.md) |
| [Embeds](#embeds) | Put a diagram where its reader is, with the player's controls or with the page's own | [Embedding](embedding.md), [your own controls](controls.md), [frameworks](frameworks.md), [the API](api.md), [a video](embedding.md#a-video) from the pictures of a film |

## Story

Use a story when **order** is the point: what a request goes through, what changed between before and after, how
an incident unfolded. The reader walks through it step by step, and each step brings its own words.

```tritone
story A cache in front of a database
subtitle The second read never reaches the database.
legend -> request
legend --> response

app(service)[App]
cache(cache)[Cache]
db(database)[Database]

step First read
  app -> cache: get user:42
  cache --> app: miss
  app -> db: SELECT user 42
  db --> app: row
  say Nothing is cached yet, so the app pays for the database.
  set Read = 24 ms

step Second read
  app -> cache: get user:42
  cache --> app: hit
  note cache: user:42
  say The copy answers. The database is not asked at all.
  idea A cache only helps the reads that come after the first one.
  set Read = 1 ms
```

A story is made of the components that follow: actors, the zones they live in, messages, the legend that says
what travels, and narration.
[Stories](stories.md) shows the kinds of story people write, from a request followed hop by hop to an incident told
minute by minute.

## Actors

An actor is anything that takes part: a program, a machine, a person, a company, a thing that changes hands. Its
**kind** is its shape. Choose the kind by what the thing is, so the reader knows it before reading its label. The
kinds come in five families, and a story may mix them.

**Software**: what a system is made of.

```tritone
story Software: what runs, and what keeps

service(service)[service]
server(server)[server]
fleet(fleet)[fleet]
function(function)[function]
container(container)[container]
database(database)[database]
cache(cache)[cache]
queue(queue)[queue]
stream(stream)[stream]
storage(storage)[storage]
```

```tritone
story Software: what stands around it

gateway(gateway)[gateway]
balancer(balancer)[balancer]
firewall(firewall)[firewall]
cloud(cloud)[cloud]
ai(ai)[ai]
chip(chip)[chip]
lock(lock)[lock]
```

| Kind | Use it for |
| --- | --- |
| `service` | Something that runs your code: an application, an API, a worker. The kind an actor has when it names none |
| `server` | A machine, or a service that reads as infrastructure |
| `fleet` | Several machines that do the same work: a tier of servers, a cluster, a pool of replicas |
| `function` | Code that runs when it is called and is gone after: a function, a serverless job |
| `container` | Code packed with what it needs to run: a container |
| `database` | Where data is kept for good |
| `cache` | A fast copy that can be rebuilt |
| `queue` | Work that waits for later: a job queue |
| `stream` | Events that flow, in the order they came: a topic, a broker, a pipeline |
| `storage` | Files and objects: a bucket, a disk |
| `gateway` | What everything passes through: a proxy, an API gateway |
| `balancer` | What spreads the load over several copies: a load balancer |
| `firewall` | What lets some traffic through and stops the rest: a firewall, a WAF |
| `cloud` | What you do not run yourself: a provider, a CDN, the internet |
| `ai` | A model, an agent, an assistant |
| `chip` | Hardware that computes: a GPU, a processor |
| `lock` | What keeps a secret or checks who you are: authentication, a vault, a key |

**Devices and people**: who starts a story, and where they sit.

```tritone
story Devices and people

laptop(laptop)[laptop]
phone(phone)[phone]
browser(browser)[browser]
router(router)[router]
user(user)[user]
team(team)[team]
crowd(crowd)[crowd]
```

| Kind | Use it for |
| --- | --- |
| `laptop` | Where one person sits: a computer, a client application |
| `phone` | A phone or a tablet, and the application on it |
| `browser` | A page as its reader sees it: a site, a web application, a front end |
| `router` | What joins a network: a router, a switch, a modem |
| `user` | One person |
| `team` | Several people as one party: a team, a department, investors |
| `crowd` | Many people at once: the users of a product, customers, an audience, traffic |

**Organisations and places**: the parties of a story that is not about software.

```tritone
story Organisations and places

company(company)[company]
bank(bank)[bank]
store(store)[store]
factory(factory)[factory]
home(home)[home]
```

| Kind | Use it for |
| --- | --- |
| `company` | A business, an office, an organisation |
| `bank` | A bank, a fund, a public institution: a government, a court |
| `store` | Where something is sold: a shop, a marketplace, a merchant |
| `factory` | Where something is made: a plant, a manufacturer |
| `home` | A household, the place a delivery ends |

**Things that are sent, kept or counted**: when the thing itself has a part in the story.

```tritone
story Things

money(money)[money]
document(document)[document]
mail(mail)[mail]
package(package)[package]
truck(truck)[truck]
clock(clock)[clock]
chart(chart)[chart]
```

| Kind | Use it for |
| --- | --- |
| `money` | Money that moves or waits: a payment, capital, a budget |
| `document` | Something written: a contract, a report, an invoice, a file |
| `mail` | Something sent to be read: an e-mail, a message, a notification |
| `package` | A good that is shipped: a parcel, a product |
| `truck` | What carries it: a delivery, a carrier |
| `clock` | Time as a party: a schedule, a timer, a deadline |
| `chart` | Numbers that are watched: a market, metrics, a dashboard |

**What a text says**: the rules, the decisions, the goals and the risks of a contract, a law or a plan, when a
story is a document read for someone.

```tritone
story What a text says

book(book)[book]
check(check)[check]
flag(flag)[flag]
warning(warning)[warning]
```

| Kind | Use it for |
| --- | --- |
| `book` | A body of rules: a law, a policy, a manual, a chapter of one |
| `check` | Something agreed or done: an approval, a signature, a condition that is met |
| `flag` | A point to reach: a goal, a milestone, a target |
| `warning` | What can go wrong, and what it costs: a risk, a penalty, an exception |

Most kinds have other names (`db`, `website`, `gpu`, `investor`…): see [the list](language.md#kinds). A kind that
does not exist is drawn as a `service`, and more kinds come from [plugins](plugins.md#actor-kinds).

A kind has a colour of its own, and `in` gives an actor another one of the six: `fin(team)[Finance] in mint`.
Use it to show what belongs together, such as the departments of a company or the two sides of a deal:
[colours](language.md#colours).

A kind says what a thing is, a database or a bucket; an icon says which one, with the picture a reader already
knows. A page that registers [packs of icons](plugins.md#icon-packs), such as the three of Tritone's
[kit](icons.md), lets a story name them: with `db(database)[Orders DB] icon postgres` the database wears that icon,
and an actor whose kind is the name of an icon, `web(nginx)[Front door]`, stands on a card that holds it:
[icons](language.md#icons).

## Zones

A zone is an environment that some actors share, drawn as a plate of the floor around them: a cloud account, a
network, a cluster, and outside software a company, a department, a country. Use one when **where** things run
or belong is part of the explanation: what stays inside a network, and what crosses its edge.

```tritone
story Paying without the card touching the shop
subtitle The card number goes to the payment provider. The shop only ever sees a token.
legend -> request
legend --> response

you(phone)[Your phone]

zone shop[The shop's cloud] in sky
  web(server)[Checkout]
  db(database)[Orders]
end

zone psp[Payment provider] in mint
  vault(lock)[Card vault]
end

step Pay
  you -> vault: card number
  vault --> you: a token
  you -> web: the token
  web -> db: save the order
  say The number goes straight to the provider. What the shop keeps is worth nothing to a thief.
```

The actors of a zone are declared between `zone` and `end`, and a zone may be opened inside another: a private
network inside a cloud account. Its colour, written with `in`, is the tint of its floor, and an icon, written with
`icon`, stands before the words of its title: [zones](language.md#zones). A message may go to a zone as a whole,
a release deployed to production, and end on the edge of its plate: [a message to a
zone](language.md#a-message-to-a-zone).

## Messages

A message is one thing that goes from an actor to another, or between an actor and a zone as a whole. The messages
of a step play one after the other, in the order they are written.

```tritone
story Three kinds of message
legend -> request
legend --> response
legend <-> handshake

app(laptop)[App]
api(server)[API]

step Connect
  app <-> api: TLS handshake

step Ask
  app -> api: GET /orders

step Answer
  api --> app: 200 OK
```

| Write | It is | Use it for |
| --- | --- | --- |
| `a -> b: label` | What goes | One side asks, sends, pays or hands over: a request, an order, a payment, a file |
| `a --> b: label` | What comes back | An answer, a result, a receipt |
| `a <-> b: label` | Both ways | What two sides do together: open a connection, agree on a key, sign |

## Legend

The legend sits under the narration beside the scene, or above the scene in a narrow player or a story with
no narration. Read down each column. The arrows say **goes**, **comes back** and **both ways**, with **yes**
and **no** for the two ways out of a condition. Those words are true of any story. A story gives an arrow
words of its own with `legend`, before its first step: the one above is a story of calls between systems, so it
names its arrows request, response and handshake. A story about money, goods or people keeps the words of the
player, or says its own.

A message takes its sender's colour from the line to the sign and label. A solid dot goes out and a ring comes
back, even between actors of the same colour. Two dots in neutral sand mean both ways. A solid diamond means yes
and an open diamond means no. The legend shows these signs in ink.

A story can name up to four things of its own, each with a colour and a shape. With `as`, the message takes
that shape and uses the entry's colour throughout.
At each step the legend says what travels then, and the rest of it waits, faint.

```tritone
story An invoice and its payment
subtitle Two things travel between two companies, each with a sign of its own.
legend invoice[An invoice] in lilac
legend money[Money] in amber

seller(company)[Seller]
buyer(company)[Buyer]
bank(bank)[Bank]

step Bill
  seller -> buyer as invoice: 1,200 EUR
  say The seller sends what is owed.

step Pay
  buyer -> bank as money: 1,200 EUR
  bank -> seller as money: 1,200 EUR
  say The money goes through the bank, and the debt is settled.
```

The invoice is the lilac square that runs along its route, and the money the amber triangle. The legend of the
player says so. A picture, as on this page, has no legend.

| Write | Use it for |
| --- | --- |
| `legend -> <words>` | The words of an arrow in this story: `legend -> request` in a story of calls between systems |
| `legend <id>[Label] in <colour>` | A thing that travels, with a sign of its own: a brief, a parcel, money. Sky, amber, lilac or sand |
| `a -> b as <id>: label` | A message that carries it |

See [the legend](language.md#the-legend).

## Narration

The words and the numbers of a step. They are what turns a moving picture into an explanation.

| Statement | Use it to |
| --- | --- |
| `step <title>` | Cut the story where the reader should stop and look. One thing happens in a step |
| `say <text>` | Explain what just moved, in a sentence or two |
| `idea <text>` | Leave the one thing to remember from the step |
| `note <actor>: <text>` | Pin a fact on an actor while the step is on screen: a state, a count |
| `and`, before a message | Show two things that happen at once: a brief sent to two people, three doors to one page |
| `if` and `else`, before a message | Show the two ways out of a condition: who books and who does not, approved or sent back |
| `pop <actor>: <emoji>` | Mark what is won or done, where it happens: a sale, a post that went out |
| `set <name> = <value>` | Follow a number through the story: a latency, a cost, the length of a queue |

A note is part of the drawing. What `say`, `idea` and `set` write is shown by the player around it, so a story
shown as an [image](embedding.md#3-markdown-image) does not have them.

Words between two `==` are [marked](language.md#marked-words), as with a marker, in a label, a note, a `say` and
an `idea`: `api --> shop: ==201== Created`. Use it for the one thing of a line a reader should not miss.

## Flows

Several things that go through one system, as one story: the actors and the zones are declared once, and each
`flow` is a walk over them, with steps of its own. The reader chooses a flow from a list under the title, sees that
the flows cross the same parts, and **Next** goes on from the last step of one flow to the first of the next. A
small story plays each flow on a floor of its own; a large one plays every flow on the whole map, and lights what it
walks: [what a flow starts with](language.md#what-a-flow-starts-with).

| Statement | Use it to |
| --- | --- |
| `flow <title>` | Start a walk over the story's map: the steps after it are its steps, up to the next `flow` |
| `subtitle <text>`, right after a `flow` | Say in a line what that flow is: the list of the flows shows it |

```tritone
story A cache, two ways through it
subtitle The same three parts, read twice.
legend -> request
legend --> response

app(service)[App]
cache(cache)[Cache]
db(database)[Database]

flow A miss
subtitle The first read goes all the way down.

step Not in the cache
  app -> cache: GET user:7
  cache --> app: miss
step From the database
  app -> db: SELECT user 7
  db --> app: the row
  app -> cache: SET user:7

flow A hit
subtitle The second read never reaches the database.

step In the cache
  app -> cache: GET user:7
  cache --> app: the row
```

## Flat view

The same story, drawn as a map: the floor seen from straight above, every actor and every zone on it from the first
frame, and the flow lighting its way through it. Use it when the reader should see where every part of a flow runs
while the flow plays: whoever takes part has a card that stands out, and whoever has not taken part yet waits, dimmed. A control
of the player shows every link of the map at once. The text does not change: a block tagged `tritone flat`, or a page that asks for the model `flat`.

```tritone flat
story Signing in, on a map
subtitle Every part is in sight. The flow lights its way through them.
legend -> request
legend --> response

you(laptop)[Browser]

zone app[Web platform] in sky
  web(server)[Next.js]
  api(gateway)[Platform API]
end

zone aws[AWS · eu-west-1] in amber
  cognito(lock)[Amazon Cognito]
end

step Ask for the page
  you -> web: GET /dashboard
  web -> cognito: is this session valid?
  say The web server asks Cognito about the cookie it was sent.

step Load its data
  web -> api: Bearer token
  api --> web: the data
  web --> you: the page
  say The token opens the platform's own API, and the page is drawn.
```

## Trail

Use a trail when the point is **the way to a goal**: a roadmap, a launch, a migration, the first weeks of a
newcomer. It says what comes next, when it is due, and how far the team is.

A trail has a language of its own, a few statements under the word `trail`: a `milestone` line for each station,
and under it when it is due (`by`), what it takes (`-`), who carries it (`owner`), what could stop it (`risk`) and,
under one of them, `now`, where the team is. A road winds from left to right across the floor, each milestone is a
station with its shape by the road and a card of what it takes and when it is due, and each step of the player
walks to the next one. Asked for [flat](trail.md#two-views), the same text is a chart that folds into rows, to
read in a document or on a phone.

With Motion on it is a talk: each step is a slide, the camera rides down the road with the walk to the station it
lands at, the road comes out of a mist under it, and the station comes part by part, its card row by row: its
badges, its title, what it takes with the words to keep marked, its numbers. From far, where its cards would be
too small to read, a canvas shows the way as a map: the road, the way it goes, and each station as its number and
its title. A trail is embedded and played as a story is.

```tritone
trail Open the second warehouse
start One warehouse, full at Christmas
goal Half of the orders leave from the new one

milestone lease(building)[Sign the lease]
by February
- A site an hour from the port
owner Operations

milestone fit(factory)[Fit it out]
by May
- Racks, scanners, a loading bay
risk The racks come late
now

milestone stock(parcel)[Move the first stock]
by June
- The hundred products that sell most
```

[Trails](trail.md) teaches one a line at a time, and has every statement, the two views, how a trail is presented
and embedded, a whole trail for each of four uses, and how much one holds.

## Mermaid in 3D

Use it when **structure** is the point, not order: what a system is made of, and what is connected to what. The
text is plain Mermaid, a `flowchart`, an `architecture-beta` or a `sankey-beta` diagram, so one you already have
works as it is, and still renders in 2D wherever Mermaid does. A comment that starts with `@` and the id of a
node gives that node the [notes](graph.md#notes) a reader sees when selecting it. A group, the `subgraph` of a
flowchart, is a colour: the teams of a company, the parts of a contract, the layers of a system each get their
own. A [group in a group](graph.md#a-group-in-a-group), a VPC in an AWS account, is a tile on the plane of the
group it is in. With the model [`flat`](models.md#flat) the same text is a map instead, drawn as a story is drawn
[flat](#flat-view): a large system, every part of it in sight.

A `sequenceDiagram` is the one Mermaid text that is order and not structure: who speaks to whom, and when. So no
model draws it. It is [played as a story](graph.md#sequencediagram), a message a step, with its participants as
actors, its boxes as zones and its notes on who they are about: a sequence diagram you already have is animated
as it is.

```tritone
flowchart TB
  subgraph edge[Edge]
    cdn[CDN]
    gateway[API gateway]
  end
  subgraph app[Application]
    web[Web app]
    api[Orders API]
    worker[Worker]
  end
  subgraph data[Data]
    db[(PostgreSQL)]
    queue[(Job queue)]
  end

  cdn -->|serves| web
  web -->|fetch| gateway
  gateway -->|REST| api
  api -->|read, write| db
  api -->|enqueue| queue
  queue -->|deliver| worker
  worker -->|write| db

  %% @gateway: The only public way in. Authenticates the caller and applies rate limits.
  %% @api: Owns the order lifecycle. Hands slow work to the queue.
```

## Models

A model decides where everything stands: in space, or flat on a map. The text stays the same: each model answers
another question about it. In the live editor the **Model** menu changes it: the menu is there when the text is
Mermaid.

| Model | Use it to show |
| --- | --- |
| `planes` | Layers: which tier each thing belongs to |
| `nodes` | Neighbourhoods: what is close to what |
| `city` | Hubs: the nodes with the most links |
| `tree` | Dependencies: what hangs on what |
| `ring` | Coupling: how tightly the groups are tied to each other |
| `stages` | Order: what comes after what, and where branches meet again |
| `lanes` | Hand-offs: who does each step, and where the work changes hands |
| `dominators` | Bottlenecks: the nodes no path can get around |
| `sankey` | Amounts: where a quantity goes, and how it splits |
| `matrix` | Direction: how many links go from each group to each other one, and which way |
| `flat` | Composition: what a system is made of, as a map |

[Models](models.md) shows each one live, with what it draws and how to choose it. More models come from
[plugins](plugins.md#models).

## Embeds

A diagram lives in its own address, so it goes wherever a link, a frame or an image can go.

| Way | Use it when |
| --- | --- |
| A link to the live editor | The reader is in a chat or an e-mail. The text is in the address, and a diagram too long for one is [kept sealed](embedding.md#a-diagram-kept-sealed): the link carries its key |
| [The MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) | The reader is in a conversation with Claude or ChatGPT: the model calls a tool with a story, and the player is drawn there |
| [An iframe](embedding.md#1-iframe) | The page is yours: a site, a docs tool |
| [The Markdown plugin](embedding.md#2-markdown-plugin) | Your docs are built from Markdown, and a diagram should be a code block |
| [The extension for VS Code and Cursor](embedding.md#in-vs-code-and-cursor) | The Markdown is a file in your editor, and the diagram should play in its preview |
| [A Markdown image](embedding.md#3-markdown-image) | Only images are allowed: GitHub, npm. One SVG that plays by itself |
| [An element](embedding.md#4-custom-element) | The diagram belongs in the flow of your page, with no frame around it |
| [The API](quick-start.md#a-picture-render) | At build time or on a server: a story or a trail needs no browser to become an SVG |
| [Your own controls](controls.md) | The page draws the controls: buttons of its own around the player `mount` gives, in plain JavaScript or in [a framework](frameworks.md) |

## Words used in these pages

| Word | Means |
| --- | --- |
| Story | A diagram that plays in steps, written in Tritone's own language. [Stories](stories.md) |
| Actor | One part of a story, drawn as a shape: a program, a machine, a person |
| Zone | An environment some actors of a story share, drawn on the floor around them: a cloud, a network, a company |
| Step | One moment of a story. The reader goes from one to the next |
| Trail | A diagram of the way to a goal: a road with a station for each milestone, written in a few statements of its own. [Trails](trail.md) |
| Milestone | One station of a trail, with a card that says when it is due, what it takes, who carries it and what could stop it. Each is a step of its player |
| Legend | The list beside or above the scene that says what travels, what each arrow is, and the things the story names of its own, each beside its sign. [The legend](language.md#the-legend) |
| Isometric | Seen from above at an angle, with nothing smaller in the distance: the view of an architect's drawing or a city-building game |
| Floor view, flat view | The two ways a story is drawn: on an isometric floor, which is the way unless another is asked for, and as a map, the same floor seen from straight above. [The flat view](language.md#the-flat-view) |
| Mermaid | The most common way to write a diagram as text. GitHub draws it, and so do many documentation tools; Tritone draws it in 3D |
| Model | The way a Mermaid diagram is laid out: in space, or flat as a map. Each model answers another question. [Models](models.md) |
| Live editor | The page where you write a diagram and watch it at once, then share it |
| Embed | A diagram put inside another page: a frame, an image, an element |
| SVG | A picture made of shapes rather than pixels: sharp at any size, and able to play an animation with no script |
| Markdown | Plain text with a few marks for headings and links: the format of READMEs, and of these pages |
| AI agent | An assistant that writes text and code for you, and so can write a diagram |

## Where to go

| To | Read |
| --- | --- |
| Find what Tritone is for, in a situation like yours | [Use cases](use-cases.md) |
| Choose the diagram that answers your question, and know how much it holds | [Choosing a diagram](choosing.md) |
| See every kind of story, with an example of each | [Stories](stories.md) |
| Write a story | [The story language](language.md) |
| Write the way to a goal, milestone by milestone | [Trails](trail.md) |
| Draw Mermaid text in 3D | [Graph views](graph.md) |
| Find the name of an icon, and register the kit of icons | [Icons](icons.md) |
| Choose how a diagram of Mermaid text is laid out | [Models](models.md) |
| Put a diagram in a site, a README or an app | [Embedding](embedding.md) |
| Install the package and draw a first diagram in code | [Quick start](quick-start.md) |
| Draw the controls of a player yourself | [Your own controls](controls.md) |
| Use Tritone in React, Next.js, Vue, Nuxt, Svelte, SvelteKit, Angular, Astro, a Markdown tool or a server | [Frameworks](frameworks.md) |
| Look up a function, an option or a type | [API reference](api.md) |
| Add shapes, icons, layouts or diagram types | [Plugins](plugins.md) |
| Know what the site, the live editor and the MCP server answer, and run the image endpoint yourself | [Hosting](https://tritonejs.com/docs/hosting.html) |
| See what a story costs an agent in tokens, beside the same picture written as a page | [What a diagram costs an agent](https://tritonejs.com/docs/cost.html) |

## The fastest way in

Write in the live editor: the control beside its icon shows the text on the left, the diagram plays on the right, and
every mistake names its line. When the diagram is right, the editor hands you a link, an iframe or a Markdown image
of it. The diagram travels inside its own address, and one too long for that is kept by the editor, sealed, with its
key in the link: [A diagram kept sealed](embedding.md#a-diagram-kept-sealed).

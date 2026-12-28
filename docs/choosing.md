# Choosing a diagram

Tritone draws three kinds of diagram, and each answers its own question. A **story** shows what happens, in
order, between a few parts. A **trail** shows the way to a goal, milestone by milestone. A **graph**, Mermaid text
drawn in a [model](models.md), shows what is there and what links it. Before the first line, decide what the
reader should understand: this page says which diagram answers it, how much one diagram holds, and what to do
with a subject too large for one. Give it to an agent with [the story language](language.md), and with
[Trails](trail.md) for a plan.

## The question decides

| The reader should understand | Draw | One diagram holds |
| --- | --- | --- |
| What happens, in order: a request, a payment, a process, an incident | A [story](stories.md) | 3 to 8 actors and up to 7 steps |
| The way to a goal: what comes next, when it is due, how far a team is | A [trail](trail.md), a text that starts with `trail` | Up to 7 milestones, 12 at most, each with a card of up to 4 items |
| What a system is made of: its parts, its layers, what links them | Mermaid text in [`planes`](models.md#planes), one group per layer | Dozens of nodes, in groups, each with what it does in its [notes](graph.md#notes) |
| What a large system is made of, every part and every link in sight at once | Mermaid text drawn [`flat`](models.md#flat), as a map, its environments and teams as groups in groups | About 40 nodes with the whole map in sight on a wide screen; more, read with a zoom |
| Something about that map: what depends on what, the hubs, the bottlenecks, where an amount goes, what comes first | The [model](models.md) whose question it is | As many nodes as the map |
| An exchange you already have as a Mermaid `sequenceDiagram` | The same text: it is [played as a story](graph.md#sequencediagram), a message a step | What a story holds |
| A system, and how it works | A map, Mermaid text in [`planes`](models.md#planes) or [`flat`](models.md#flat), then one story for each flow the reader needs | Each its own |
| A few flows through one system, and that they cross the same parts | One story with a [flow](language.md#flows) for each, over the one map of their actors | Up to 12 steps in each flow; each flow on a floor of its own up to 20 actors, on the whole map past 20 |
| One flow through a system, with every part it passes in sight, in the environments they run in | A story drawn [flat](language.md#the-flat-view), with its environments as zones | 3 to 8 actors and up to 7 steps, as any story; on a phone up to 15 actors in no zone, each named in 7 characters or fewer, keep names that can be read with the whole map in sight; as a map for a wide screen, up to 40 actors |

A story answers **what happens**, and is short: [what one story holds](language.md#what-one-story-holds) has the
numbers. A graph answers **what is there**, and holds much more: its parts stand in groups, the reader looks around
it at their own pace, and what a part does waits in its panel until the reader selects it.

A trail answers **what comes next**: a plan in time, one milestone after the other, with where the team is on it.
Nothing travels between its stations but the walk from one to the next, so it is not the diagram of who talks to
whom, which is a story. And it has one way and no fork: when the question is which task waits for which, draw the
tasks as Mermaid text in [`stages`](models.md#stages). [What one trail holds](trail.md#what-one-trail-holds) has
its numbers.

A story drawn flat answers both at once, for one flow: the parts and their environments are a map, whole from the
first frame, and the flow lights its way through it, step by step. It is the right one when the reader needs to see
where each part of a flow runs, and the flow is the point. It is not a map of a whole system: a part no step names
stands dimmed on it to the end, and a second flow is a second story, or a second [flow](language.md#flows) of the
same one. For a system with several flows, or with more parts than one flow passes, the map and its stories are
still the answer, or the map and its flows, in one story. That map can be Mermaid text drawn
[`flat`](models.md#flat): the same picture as a story drawn flat, with every part lit and every link running, and
what a part does in its notes, which a press on it shows.

Past 15 actors a flat story is [a map for a wide screen](language.md#the-flat-view), and holds up to 40 of them,
in zones two or three deep: a system seen whole, once, with one flow through it. Its names keep to their cards, so
with the whole map in sight they are small, and the reader zooms in or follows the flow with Motion. Keep its names
to 14 characters, which is what a line of a card holds: a longer one goes on two lines, whole up to 28 characters,
and one the two lines do not hold is cut. And keep its zones shallow: every zone in a zone takes room around it.

## A subject larger than one diagram

Asked to explain a whole system, write a map, then the flows. Here is a shop, told that way.

**The map** is every part of the system, once, in the layer it belongs to. The words about each part are notes:
the reader gets them by selecting the part, and the drawing stays clear.

```tritone planes
flowchart TB
  subgraph apps[Apps]
    shop[Web shop]
    office[Back office]
  end
  subgraph shared[Shared code]
    kit[UI kit]
    signin[Sign-in]
    client[API client]
  end
  subgraph services[Services]
    api[Orders API]
    db[(Orders DB)]
    search[Search]
    pay[Payments]
  end

  shop --> kit
  shop --> signin
  shop --> client
  office --> kit
  office --> signin
  office --> client
  client --> api
  signin --> api
  shop --> search
  shop --> pay
  api --> db

%% @shop: The catalogue, the cart and the checkout, drawn on the server.
%% @office: Where the team edits products and follows the orders of the day.
%% @client: Calls the Orders API with the token of the session.
%% @pay: A provider of its own: the shop never sees a card number.
```

**A flow** is a story with the parts it goes through, and no others: four of the nine parts above.

```tritone
story Paying for an order
subtitle One flow of the shop, with the four parts it goes through.
legend -> request
legend --> response

shop(laptop)[Web shop]
api(server)[Orders API]
db(database)[Orders DB]
pay(bank)[Payments]

step The cart becomes an order
  shop -> api: POST /orders
  api -> db: INSERT order
  say The order is written first, so a payment always has an order to belong to.

step The card is charged
  api -> pay: charge 40 EUR
  pay --> api: paid
  api --> shop: order 1042
  say The provider answers in about a second. Only then does the shop say thank you.
  idea An order exists before its payment, never the other way round.
```

The next flow, signing in or searching, is another story of the same size. The way a change reaches the customer
is an order of its own: a [`stages`](models.md#stages) diagram of the pipeline.

**The flows of one story** are the other way to tell them, when the reader should see that they cross the same
parts: one map of the parts the flows share, and a [flow](language.md#flows) for each, which the reader chooses from
a list under the title. Up to 20 actors each flow starts on a floor of its own, with only the parts it goes through,
as the story above does; past 20 every flow plays on the whole map, and lights what it walks.

```tritone
story Paying and signing in
subtitle Two flows of the shop, over the parts they share.
legend -> request
legend --> response

shop(laptop)[Web shop]
signin(lock)[Sign-in]
api(server)[Orders API]
db(database)[Orders DB]
pay(bank)[Payments]

flow Paying for an order
subtitle The four parts a payment goes through.

step The cart becomes an order
  shop -> api: POST /orders
  api -> db: INSERT order
step The card is charged
  api -> pay: charge 40 EUR
  pay --> api: paid
  api --> shop: order 1042

flow Signing in
subtitle The same database, asked by another part.

step Who are you?
  shop -> signin: e-mail and code
  signin -> db: find the customer
  db --> signin: customer 77
  signin --> shop: a session
```

**What not to do** is the shortcut: one story with every part of the system on its floor and every flow as one of
its steps. Each step then uses four actors out of thirty, so the reader looks for them across the whole floor; the
drawing shrinks until thirty shapes fit, and none can be read on a phone; and once each step also says everything
about its parts, its words cover the screen. Tritone advises against that story, in those terms.

## Asking an agent

Say what the reader should understand, and let the agent choose with this page. Requests that work as they are:

- "Read this repository. Draw its architecture as a Mermaid flowchart, one subgraph per layer, with what each part
  does in `%% @id:` notes. Then write, as Tritone stories, the three flows a newcomer should know, each with only
  the parts it goes through."
- "Show me, as a Tritone story, what happens when a customer pays."
- "Explain this incident as a Tritone story: one step for each thing that went wrong, in order."
- "Write this launch plan as a Tritone trail: a milestone for each stage, with when it is due, who owns it and
  what could stop it, and `now` under the one we are at."

In a chat, the [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) draws stories and trails, and no Mermaid text:
a map of a whole system is out of its reach there. Ask for the flow that answers your question; the model offers the
others.

## When it is too much

A story past the limits is still drawn, and Tritone says what to change, in a sentence for each limit it is past:
more than 12 actors, more than 12 steps, more than 280 characters in a step, without the `==` of marked words. The
live editor says it under the code, the MCP server in its answer to the model, which writes the story again, and a
page of your own gets the same sentences from [`advise`](api.md#tritoneadvise).

```text
32 actors, and no step uses more than 8 of them: these are several stories on one floor, and on a phone their
shapes and labels are too small to read. Tell each flow as a story of its own, with only the actors it uses, or,
to show that they share the map, as a flow of this story.
```

In a story with [flows](language.md#flows) the steps are counted flow by flow, and a flow past 12 is named by its
letter. How many actors the story has decides what each flow starts with, and what its reader sees: up to 20, a
flow plays as a story of its own, from an empty floor, with only the actors it names; past 20, every flow plays on
the whole map, dimmed where the flow has not been yet, and on a phone that map is as small as any story past 12.

A [trail](trail.md) is advised the same way, by `advise`: of more than 12 milestones, and of a card with more
than 4 items.

A story told flat with more than 40 actors is a system, not a flow, and Tritone says to draw what the system is made
of as Mermaid text, in a model. [`flat`](models.md#flat) is the model that draws it as the same map: every group a
plate and every node a picture, with no limit but the room its names need, and what each part does in its notes.
Each flow is then a story of its own.

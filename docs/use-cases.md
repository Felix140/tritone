# Use cases

What Tritone is for, one situation at a time. Each one says which diagram fits it, links to an example, and says
how to put the diagram in front of the people who need it.

None of them asks you to write code. A diagram is a few lines of plain text: write them yourself, start from an
example of these pages, or ask an AI agent that has read [the story language](language.md). Each use case ends
with a request you can give an agent as it is.

| You want to | Draw | Hand it over as |
| --- | --- | --- |
| [Explain a change](#explain-a-change) | A story, [before and after](stories.md#before-and-after) | A link, or a picture in the pull request |
| [Show a newcomer the system](#show-a-newcomer-the-system) | [`planes`](models.md#planes), or [`flat`](models.md#flat) for a large one, then [a request](stories.md#a-request-hop-by-hop), or [its flows over one map](stories.md#several-flows-over-one-map) | A frame in the team's wiki |
| [Document how an API is used](#document-how-an-api-is-used) | A story, [a conversation](stories.md#a-conversation-between-parties) | A block in the documentation |
| [Write up an incident](#write-up-an-incident) | A story, [an incident](stories.md#an-incident) | A link in the report |
| [Find the weak points](#find-the-weak-points) | [`dominators`](models.md#dominators) and [`city`](models.md#city) | A link for the review |
| [Decide where to split a system](#decide-where-to-split-a-system) | [`matrix`](models.md#matrix) and [`ring`](models.md#ring) | A link for the meeting |
| [Check what a project depends on](#check-what-a-project-depends-on) | [`tree`](models.md#tree) and [`stages`](models.md#stages) | A frame in the docs, a link in the issue |
| [Map who does what](#map-who-does-what) | [`lanes`](models.md#lanes), or a story [between people](stories.md#a-process-between-people) | A frame in the handbook |
| [Show where money or time goes](#show-where-money-or-time-goes) | [`sankey`](models.md#sankey) | A link, or a frame in the report |
| [Put work in order](#put-work-in-order) | [`stages`](models.md#stages) | A link in the plan |
| [Show the way to a goal](#show-the-way-to-a-goal) | A [trail](trail.md) | A link in the plan, or the screen of the meeting |
| [Teach an idea](#teach-an-idea) | A story, [an idea taught](stories.md#an-idea-taught) | A picture that plays in the page |
| [Follow the money](#follow-the-money) | A story, [money between parties](stories.md#money-between-parties) | A link in the memo, or the answer in a chat |
| [Understand a document before reading it](#understand-a-document-before-reading-it) | A story, [a document read for you](stories.md#a-document-read-for-you), or its sections in [`planes`](models.md#planes) | A link beside the document |
| [Show how a company is organised](#show-how-a-company-is-organised) | [`tree`](models.md#tree), one colour for each department | A frame in the handbook |
| [Trace how something is delivered](#trace-how-something-is-delivered) | A story, [goods on their way](stories.md#goods-on-their-way) | A frame in the help pages |
| [Sell a strategy to a client](#sell-a-strategy-to-a-client) | A story, [a strategy shown to a client](stories.md#a-strategy-shown-to-a-client) | A link in the proposal, or the screen of the meeting |
| [Ask for an explanation in a chat](#ask-for-an-explanation-in-a-chat) | Whatever story fits the question | Nothing: it plays in the conversation |

Links, frames and pictures that play point at a Tritone site: the public one is the live editor at
<https://live.tritonejs.com>, whose **Share** window writes them. A team can also serve the pictures from
[a server of its own](https://tritonejs.com/docs/hosting.html#the-image-endpoint-elsewhere). A file saved with
**Save SVG** needs no site at all: it is a picture, like any other.

## Explain a change

You, or your agent, changed how something works. The pull request lists the files, but a reviewer, a manager or a
teammate back from holiday wants to know what changed for the system: what happened before, what happens now, and
what it is worth.

- **Draw** a story [before and after](stories.md#before-and-after): the same request twice, with a `set` on the
  number that moved.
- **Hand it over** as the link of the live editor in the description, or as the file **Save SVG** saves,
  committed and shown as an image: it plays by itself.
- **Ask your agent:** "Explain the change you just made as a Tritone story: one step before it, one after, with
  the time each one takes."

## Show a newcomer the system

Someone joins the team. Before reading any code, they need the map: what the parts are, which layer each one is
in, and what one click goes through.

- **Draw** the architecture as Mermaid text in [`planes`](models.md#planes), one plane per layer, or, for a
  platform of many parts over a few repositories, drawn [`flat`](models.md#flat): one map, every group a plate
  and every part in sight, where a press on a part says what it does and what it talks to. A Mermaid diagram the
  team already has works as it is. Then [a request, hop by hop](stories.md#a-request-hop-by-hop), for
  the action people do most, and one more for each flow they need: one story with every part and every flow is
  too small to read, see [a subject larger than one diagram](choosing.md#a-subject-larger-than-one-diagram). Or
  write the flows as the [flows of one story](stories.md#several-flows-over-one-map), over the parts they share:
  the newcomer chooses one from a list, and sees that they all cross the same map.
- **Hand it over** as a frame in the team's wiki ([iframe](embedding.md#1-iframe)), or as links in the welcome
  message.
- **Ask your agent:** "Read this repository and draw its architecture as a Mermaid flowchart with one subgraph per
  layer. Then write the most common request as a Tritone story."

## Document how an API is used

The people who call your API need to know what to send, in what order, and what comes back, including the answer
that says no.

- **Draw** a story of [a conversation between parties](stories.md#a-conversation-between-parties): one step per
  exchange, and the status of each answer in its label.
- **Hand it over** as a `tritone` block in documentation written in Markdown, through the
  [Markdown plugin](embedding.md#2-markdown-plugin), or as a frame.
- **Ask your agent:** "Write a Tritone story of how a client uses this endpoint: one step per call, with what it
  sends and what it gets back."

## Write up an incident

Something broke. The report has to say what happened and in what order, how long each part took, and what will
stop it from happening again, for the engineers and for everyone else.

- **Draw** a story of [an incident](stories.md#an-incident): one step per moment with the time in its title, a
  `set` on what the users felt, and the lesson as the `idea` of the last step.
- **Hand it over** as a link in the report, and in the chat where it is discussed.
- **Ask your agent:** "Turn this timeline into a Tritone story: one step per moment, the error rate as a metric,
  and the lesson in the last step."

## Find the weak points

Before a review of how reliable a system is, or after an outage: which parts would take the most with them if
they stopped?

- **Draw** the system as Mermaid text in [`dominators`](models.md#dominators). Everything that hangs under a node
  is what no other way reaches: it would be cut off without that node. Then [`city`](models.md#city), where the
  tallest buildings are the parts with the most links.
- **Hand it over** as a link, opened together during the review: turn the scene, and select a node to read its
  links.
- **Ask your agent:** "Draw the services of this system and the calls between them as a Mermaid flowchart, so I
  can open it in Tritone's dominators model."

## Decide where to split a system

A system has grown too big for one team, and it should become two. The place to cut is where few links cross, all
of them going the same way.

- **Draw** the modules as Mermaid text, one subgraph per part you might split off, in
  [`matrix`](models.md#matrix). A bar counts the links from one group to another: two groups with bars both ways
  depend on each other, which is the hardest pair to pull apart. [`ring`](models.md#ring) shows the same ties as
  arcs over a table.
- **Hand it over** as a link for the meeting where the split is decided.
- **Ask your agent:** "List the modules of this code and which ones call which, as a Mermaid flowchart with one
  subgraph per team that owns them."

## Check what a project depends on

A dependency is about to be upgraded or removed, or a security review asks what a package brings with it.

- **Draw** the packages as Mermaid text in [`tree`](models.md#tree): each one hangs what it needs below itself.
  [`stages`](models.md#stages) puts the same text in order, so what has to be built first is on the last step.
- **Hand it over** as a frame in the project's documentation, or a link in the issue.
- **Ask your agent:** "Draw the packages of this repository and what each one imports as a Mermaid flowchart."

## Map who does what

A process crosses several people or teams: a refund, a hire, an expense. Nobody sees all of it, and the delays
hide where the work changes hands.

- **Draw** the process as Mermaid text in [`lanes`](models.md#lanes), one subgraph per role: every link across the
  lanes is a hand-off. A short process told in order reads well as a story
  [between people](stories.md#a-process-between-people).
- **Hand it over** as a frame in the handbook, or a link in the message that proposes a change to the process.
- **Ask your agent:** "Here is how our refunds work: … Draw it as a Mermaid flowchart with one subgraph per team,
  from the customer's request to the money back."

## Show where money or time goes

A budget, the visitors of a sign-up page, the hours of a project: an amount that splits, then splits again. The
question is where most of it ends up.

- **Draw** Mermaid's `sankey-beta` text, one line per split, in [`sankey`](models.md#sankey): each band is as wide
  as what it carries. Select a block to read its amount and its share.
- **Hand it over** as a link, or a frame in the report. A picture of a sankey shows the widths but not the numbers:
  those are in the panel of the live view.
- **Ask your agent:** "Turn this budget into Mermaid sankey-beta text: one line for each split, with its amount."

## Put work in order

A launch, a migration or a course: many tasks, some of which need others done first. The question is what can
start now, and what can happen at the same time.

- **Draw** the tasks as Mermaid text, with an arrow from each task to the tasks it unlocks, in
  [`stages`](models.md#stages). Each task stands one step after the last task it waits for, so the tasks on the
  same step can be done at the same time.
- **Hand it over** as a link in the plan, written again when the plan changes.
- **Ask your agent:** "Draw these tasks as a Mermaid flowchart, with an arrow from each task to every task that
  needs it done first."

## Show the way to a goal

A roadmap in a table says what and when, and not how far along anybody is. A [trail](trail.md) is the road
itself: a station for each milestone, with what it takes, who carries it and what could stop it, and a mark where
the team stands now. The reader walks it one milestone at a time, and sees the whole way from the first frame. It
serves a launch plan, a migration, the first weeks of a newcomer, a plan handed to a client.

- **Draw** a [trail](trail.md): a `milestone` line for each stage, in order, and under it when it is due, what it
  takes, who carries it and what could stop it, with `now` under the one the team is at. A trail has one way: when
  the question is which task waits for which, [put the work in order](#put-work-in-order) instead.
- **Hand it over** as a link in the plan, written again as the team moves on, or as a picture in a README. Before
  a room it is the deck too: with **Motion** on, each milestone is [a slide](trail.md#a-trail-as-slides) the road
  leads to.
- **Ask your agent:** "Write our migration plan as a Tritone trail: a milestone for each stage, with its date, its
  owner and its main risk, and `now` under the stage we are in."

## Teach an idea

A course, an article, a talk: an idea such as a cache, compound interest or the way a law is passed is easier to
see than to read about.

- **Draw** a story of [an idea, taught](stories.md#an-idea-taught): one step per thing to understand, the
  explanation in `say`, and the sentence to remember in `idea`.
- **Hand it over** as a picture that plays by itself in an article ([Markdown image](embedding.md#3-markdown-image));
  as a player in the flow of a page you control ([element](embedding.md#4-custom-element)), with the narration
  beside it; and in a talk, as the live editor with its source put away, so the diagram has the whole screen.
- **Ask your agent:** "Explain how DNS works as a Tritone story for beginners: four steps at most, one idea per
  step."

## Follow the money

A deal in the news, the business model of a company, the way a market works: who pays whom, with what, and where
the money ends up. Words lose a reader at the third party; a floor with the parties on it does not.

- **Draw** a story of [money between parties](stories.md#money-between-parties): a company, a bank and the people
  who pay each have a shape of their own, a step is one payment or one promise, and a `set` follows the amount that
  matters.
- **Hand it over** as a link in the memo or the article, or let it play in the chat where the question was asked.
- **Ask your agent:** "Explain how the money goes round between chip makers, AI labs and cloud providers as a
  Tritone story: one step per payment, and what has to be true for it to hold."

## Understand a document before reading it

A colleague sends a contract, a policy, a regulation or a report of forty pages, and you need to know what it
asks of you before the meeting. Most of such a text is there for the day something goes wrong: what will happen
fits in a few steps.

- **Draw** a story of [a document, read for you](stories.md#a-document-read-for-you): the parties as actors, one
  step for each thing that will happen, and the number of the clause in a note. To see how the text is built
  instead, draw its sections as a Mermaid flowchart, one subgraph for each part and an arrow where a clause
  refers to another, in [`planes`](models.md#planes): select a clause to read its summary.
- **Hand it over** as a link beside the document, never in its place: the diagram is a reading of the text, and
  the clause numbers are there so that anyone can check it.
- **Ask your agent:** "Read this contract and tell it as a Tritone story: the parties as actors, one step for each
  thing that will happen, in order, and the clause that says it in a note. Then list what you left out."

## Show how a company is organised

A new colleague, an investor or a customer asks who does what in the company, and who answers to whom. A list of
names and titles does not show it; a chart in one colour shows the lines and hides the departments.

- **Draw** the roles as a Mermaid flowchart, with an arrow from each role to the ones that report to it and one
  subgraph for each department, in [`tree`](models.md#tree). A subgraph is a colour, so the departments are seen
  before a label is read, and the note of a role says what it decides. For one decision that crosses the
  departments, a story with [a colour for each](language.md#colours) shows whom it passes, in order.
- **Hand it over** as a frame in the handbook, or a link in the welcome message.
- **Ask your agent:** "Draw our organisation as a Mermaid flowchart: an arrow from each role to the roles that
  report to it, one subgraph for each department, and a note on each role with what it decides."

## Trace how something is delivered

An order, a shipment, a document that needs three signatures: one thing goes from hand to hand, and the person
waiting for it wants to know where it is and why it takes so long.

- **Draw** a story of [goods on their way](stories.md#goods-on-their-way): the thing itself is an actor, beside
  the shop, the maker and the carrier, with a note on each for the days it stays there.
- **Hand it over** as a frame in the help pages ([iframe](embedding.md#1-iframe)), or a picture that plays in the
  e-mail that confirms the order ([Markdown image](embedding.md#3-markdown-image)).
- **Ask your agent:** "Write a Tritone story of what happens to an order from the click to the door, with the days
  each step takes."

## Sell a strategy to a client

You run campaigns for other people: a funnel, a lead magnet, a calendar of posts, a plan for videos. The client
has to understand it to approve it, and a slide of boxes and arrows shows the whole of it at once, which is the
one way nobody follows it.

- **Draw** a story of [a strategy](stories.md#a-strategy-shown-to-a-client): each channel and each page is an
  actor, a step is one stage, and a number is set at each. Ways taken at once leave together, a condition has its
  two ways out, and what is won springs up where it is won.
- **Hand it over** as a link in the proposal, which opens the story for reading
  ([the live editor](https://tritonejs.com/docs/hosting.html)), or play it on the screen of the meeting with **Motion** on: a camera goes
  from stage to stage while you talk.
- **Ask your agent:** "Write a Tritone story of our lead magnet funnel: the three places the guide is offered, the
  confirmation page, the follow-up e-mails, and what happens to who does not book a call."

## Ask for an explanation in a chat

You are in a conversation with a model, on a laptop or on a phone, and the answer to your question is a process:
how something works, who does what, what happens first. A wall of text answers it badly.

- **Draw** nothing yourself. With the [MCP server](https://tritonejs.com/docs/hosting.html#the-mcp-server) added to Claude or ChatGPT, the model
  writes the story and the player is drawn in the conversation, as [the scene alone](embedding.md#the-scene-alone):
  arrows under it change step, the model says in its answer what the steps show, and the control with the eye brings
  the words of each step back.
- **Hand it over** by sharing the conversation, or the link the model gets back with the story, which opens it in
  the live editor.
- **Ask your agent:** "Show me, as a Tritone story, how a vaccine teaches the body to recognise a virus."

## A case not listed here

Start from what the reader should understand. [Choosing a diagram](choosing.md) says the same at more length, with
how much each diagram holds.

| If the point is | Draw |
| --- | --- |
| What happens, in what order | A [story](stories.md): the kinds there cover most needs |
| What is connected to what | Mermaid text in one of the [models](models.md): each one answers another question about the same text |
| What comes next on the way to a goal, and how far along it is | A [trail](trail.md): a milestone a station, in order |
| Both | A model for the map, then a story for the trip through it, as in [showing a newcomer the system](#show-a-newcomer-the-system) |

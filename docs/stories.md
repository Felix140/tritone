# Stories

A story explains something that happens **in order**: a click that crosses a system, a change and what it made
better, an incident as it unfolded. Tritone draws the parts on a floor seen from above, at an angle, and plays what
happens between them one step at a time. The same story can also be drawn flat, as a map: see [a system, seen
whole](#a-system-seen-whole).

This page shows the kinds of story people write, each with a whole example and what it is good for. Every example
is complete: open it in the live editor and change it, or give it to an agent as a model to follow. What each line
means is in [the story language](language.md).

| Story | It explains | Good for |
| --- | --- | --- |
| [A request, hop by hop](#a-request-hop-by-hop) | What one action sets off, and where the time goes | Onboarding, product and API docs, support |
| [A request across environments](#a-request-across-environments) | Which parts run where, and what crosses the edge of each | Architecture docs, security reviews, cloud and network design |
| [A system, seen whole](#a-system-seen-whole) | One flow through a system, on a map where every part is in sight | Architecture docs, a walk through a platform, a plan shown on a screen |
| [Several flows over one map](#several-flows-over-one-map) | Each thing that goes through a system, over the one map they all cross | Onboarding, a system explained by what it does, a product walk-through |
| [Before and after](#before-and-after) | What a change changed, with the number that moved | Pull requests, performance reports, proposals |
| [Work done later](#work-done-later) | What waits in a queue, and why the answer comes first | Uploads, exports, e-mails: anything that takes a while |
| [A conversation between parties](#a-conversation-between-parties) | Who waits for whom, and who learns what | Payments, signing in, integrations |
| [An incident](#an-incident) | What broke, in what order, and what fixed it | Post-mortems, training for on-call |
| [A process between people](#a-process-between-people) | Who hands what to whom, and where the days go | Approvals, support, operations |
| [Money between parties](#money-between-parties) | Who pays whom, and where the money comes back | Business models, deals, a market explained |
| [Goods on their way](#goods-on-their-way) | Who holds a thing, from where it is made to where it is used | Supply chains, logistics, a service explained to a customer |
| [A document, read for you](#a-document-read-for-you) | What a long text asks of whom, and when | Contracts, policies, laws, reports nobody has time for |
| [An idea, taught](#an-idea-taught) | A concept, through one example | Courses, articles, READMEs |
| [A strategy, shown to a client](#a-strategy-shown-to-a-client) | What is done in several places at once, what is counted at each, and where it forks | Marketing funnels, campaigns, content plans, a proposal |
| [A map of who is who](#a-map-of-who-is-who) | The parts, before anything moves | The first picture of a README |

## How to read a story

| On screen | It is |
| --- | --- |
| A shape on the floor | An **actor**: a part of the system, a person, a service someone else runs. The shape says what kind of thing it is: a cylinder is a database, a figure is a person |
| A packet travelling between two shapes, with a label | A **message**: a coral dot for what goes and a mint one for what comes back, a ring for what two sides do together, a diamond for a way out of a condition. A square, a triangle, a hexagon or a cross is a thing of the story's own, which its legend names. Match the label to the sign to see what travels. The line and arrowhead match the actor that sent it. A two-way line matches the sign |
| A label above a shape | A **note**: a fact about that actor while the step lasts |
| The caption under the floor | The number and the title of the **step** that is playing |

On this page every story plays by itself, each step in turn, and starts again. In the live editor, and wherever a
story is embedded as a player, the reader moves through it step by step instead, with the narration of each step
beside the drawing and its numbers above it: that is what the `say`, `idea` and `set` lines write. Look for the
legend under the narration, or above the scene in a narrow player or a story with no narration. Read down each
column. The arrows mean goes and comes back, or request and response in a story of calls between systems that
[names them so](language.md#the-legend). The legend also names the things a story carries, such as a parcel, money
or a brief. At each step it says what travels then, and the rest of it waits, faint. **Open in the live editor**, under
each example, shows it that way.

## A request, hop by hop

Follow one action from the person who starts it to everything it touches, and back. Each step is one stretch of the
trip, so the reader sees which part does what, and where the time goes.

Good for:

- Showing a new developer what one click does, before they read the code
- Product and API documentation: what an action costs, and where it waits
- Support: why something is slow, told to someone who does not read code

```tritone
story What happens when you sign in
subtitle One click, followed from the browser to the database and back.
legend -> request
legend --> response

you(laptop)[Browser]
web(server)[Web app]
auth(service)[Sign-in service]
users(database)[Accounts DB]

step Send the password
  you -> web: POST /login
  web -> auth: is it right?
  say The web app does not check passwords itself. It hands them to one service that does only that.

step Find the account
  auth -> users: find the account
  users --> auth: account, password hash
  say The database keeps a fingerprint of each password, never the password itself.
  set Sign-in = 120 ms

step Answer
  auth --> web: it matches
  web --> you: you are in
  say The browser keeps a cookie that says who you are, so the next page does not ask again.
  idea Only one service ever sees a password, and no database keeps one.
```

- Keep to one action. A second action is a second story, or at least a step of its own.
- Declare the actors in the order the request meets them: they are placed in that order, left to right.

## A request across environments

The same trip, with the places it goes through drawn on the floor: a cloud account, a private network, the network
of a provider. Each environment is a [zone](language.md#zones), a plate around the actors that live in it, and an
arrow that crosses the edge of a plate is a request that leaves one environment for another.

Good for:

- Architecture documents: which part runs where, and which calls cross from one network into another
- A security review: everything that crosses the edge of a private network is in sight, in order
- Explaining a system that spans several clouds, or a company and its suppliers

```tritone
story What crosses the edge when you upload a photo
subtitle Your phone only talks to the edge. Only the API talks to storage.
legend -> request
legend --> response

phone(phone)[Your phone]

zone edge[Edge network] in sky
  cdn(cdn)[CDN]
end

zone cloud[Our cloud · eu-west-1] in amber
  api(server)[Upload API]
  zone private[Private network]
    store(storage)[Photo storage]
  end
end

step Upload
  phone -> cdn: POST /photos
  cdn -> api: the photo
  say The phone only knows the edge. The CDN hands the upload to the API, inside our cloud.

step Keep it
  api -> store: write it
  store --> api: saved
  say Storage sits in a private network: nothing outside our cloud reaches it, the CDN included.

step Answer
  api --> cdn: 201 Created
  cdn --> phone: uploaded
  idea Every arrow that crosses the edge of a zone is a door. Count them.
```

- Declare the actors of a zone between `zone` and `end`, and open a zone inside another for a network inside an
  account. The actors are placed in the order they are written, each zone around its own.
- Give each zone a colour with `in`: it tints the floor of the zone, and the actors keep the colours of their kinds.

Some things go to an environment as a whole, and to nobody in it: a release deployed to production replaces every
server there, and none of them is who gets it. Such a message names the zone, and its arrow ends on the edge of the
plate, which answers: see [a message to a zone](language.md#a-message-to-a-zone).

```tritone
story Shipping a release
subtitle Nobody in production gets the release: all of it is replaced.

dev(laptop)[Developer]
ci(service)[CI]

zone prod[Production] in amber
  web(server)[Web app]
  db(database)[Orders DB]
end

step Push
  dev -> ci: git push
  say The developer pushes the release, and CI builds it.

step Deploy
  ci -> prod: deploy v2
  prod --> ci: live
  say The release goes to the whole environment: every service in it is replaced.

step Check
  ci -> web: GET /health
  web --> ci: 200
  say Only now does a part of production matter: CI asks the web app if it is up.
  idea A message to a zone says the place is reached, and nobody in it in particular.
```

- Keep it for what reaches the whole place: a release, a rule, an outage, a notice to a region or a department.
  Where the environment has a door, a gateway, a load balancer, a reception, the message goes to that actor.
- The zone takes part in the step and its actors do not: they come with the steps that name them, so a zone can
  be reached before anything in it is shown.

## A system, seen whole

The same kind of story, drawn [flat](language.md#the-flat-view): the floor seen from straight above, as a map. Every
part and every environment is on it from the first frame, and the flow lights its way through it: at each step
whoever takes part has a ring, and whoever has not taken part yet waits, dimmed. The control after **Next**
shows every link of the map at once. The text is a story like any other; the block is tagged `tritone flat`, and a page asks for it with the
model `flat`.

Good for:

- A tour of a platform: where each part runs, and the way one request takes through all of them
- Architecture documents, where the reader wants the whole system in sight and the flow on top of it
- A plan shown on a screen, step by step, with the camera of [Motion](embedding.md#motion) going to each message

```tritone flat
story A nurse changes wards
subtitle The same desktop follows her from one screen to the next.

zone hospital[Main hospital]
  w4(laptop)[Ward 4 West]
  w6(laptop)[Ward 6 East]
end

lb(gateway)[Global balancer]

zone pod[Main campus · Pod A]
  zone servers[Horizon servers]
    conn(server)[Connection servers]
  end
  zone desks[Desktop cluster]
    vm(service)[Nursing desktops]
  end
end

ad(lock)[Active Directory]

step She taps her badge
  w4 -> lb: sign in
  say At the nurses' station of Ward 4 West, at the start of her round.

step Sent to pod A
  lb -> conn: a session, please
  conn <-> ad: who is she?
  say The balancer sends the wards to the main campus.

step Her session opens
  conn -> vm: a desktop
  vm --> w4: her screen
  say A spare desktop becomes hers, with her apps and her settings.

step She taps in on Ward 6 East
  w6 -> lb: sign in
  lb -> conn: the same session
  vm --> w6: her screen
  idea The session follows the badge, not the machine.
```

- The actors stand in the order they are written, left to right and then on a new line, each zone a block around
  its own: the map is laid out by the text, as a page is.
- A flat map takes more room than the floor, and on a phone the names of one with zones in zones are small: there,
  turn on Motion. One flow is one story: a second flow over the same map is a second story, or a second flow of the
  same one, [below](#several-flows-over-one-map).

## Several flows over one map

One story with a `flow` for each walk through the same parts: an order placed, an order refunded, a job that runs
every night. The actors and the zones are written once; the reader chooses a flow from the list under the title,
and sees each one cross the same map. A small story plays each flow on a floor of its own, as if it were a story by
itself; a large one plays every flow on the whole map, and lights what it walks: see
[what a flow starts with](language.md#what-a-flow-starts-with).

Good for:

- A system explained by what goes through it: the three things a newcomer should follow, on one map
- A product walk-through, where each feature is a flow over the same screens and services
- A review of a change that touches several flows: each flow, and the parts they share

```tritone
story A shop, and what goes through it
subtitle One map, three flows: choose one under the title.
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
  say She presses Pay. The web shop hands the basket to the orders service, which owns it from now on.

step The bank answers
  orders -> bank: charge the card
  bank --> orders: paid
  orders -> db: save the order
  say The card is charged before the order is saved: an order the shop keeps is one it has been paid for.
  set Orders = 1

flow An order is refunded
subtitle The same parts, the other way.

step He asks for his money
  customer -> web: refund
  web -> orders: cancel the order
  say Weeks later, for a parcel that never came. The same web shop takes it to the same service.

step The money goes back
  orders -> bank: give it back
  orders -> db: mark it refunded
  say Nothing is deleted: the order stays, marked refunded, so the books still add up.
  set Refunds = 1

flow Every night
subtitle Nobody waits for this one.

step The day is counted
  orders -> db: the day's orders
  db --> orders: 212 orders
  orders -> bank: settle the day
  say At midnight the service counts what was sold and settles with the bank. No customer takes part: the flow starts without one.
```

- Each flow is held to what one story holds: up to seven steps read best, and past twelve a reader loses the
  thread. Tritone counts the steps of each flow on their own, and names a flow by its letter.
- A flow may start with nobody the flow before it used, as the third one does: a walk starts where it likes.
- **Next** goes from the last step of one flow to the first of the next, and the list goes anywhere: a reader who
  only wants the refund never sees the payment.

## Before and after

Show a change by playing the same thing twice: once as it was, once as it is now. A metric with the same name in
both steps shows the number that moved, and the messages that did not change make the one that did stand out.

Good for:

- A pull request: the reviewer sees what changed for the system before reading the code
- A performance report: the number that moved, and why
- A proposal: the change you want to make, shown before anyone builds it

```tritone
story Why the report page got faster
subtitle The same visit, before and after one change.
legend -> request
legend --> response

you(laptop)[Browser]
api(server)[Reports API]
db(database)[Database]
cache(cache)[Totals cache]

step Before: every visit adds up the totals
  you -> api: GET /report
  api -> db: sum 2M rows
  db --> api: totals
  api --> you: the report
  say Every visit added up the same two million rows again.
  set Page = 6.2 s

step After: the totals are kept ready
  you -> api: GET /report
  api -> cache: get the totals
  cache --> api: totals
  api --> you: the report
  say The totals are now worked out once an hour, and kept in a cache.
  set Page = 0.3 s
  idea The slow work did not get faster. It stopped happening while you wait.
```

- An actor appears at the first step that mentions it: here the cache arrives with the change.
- Start each step title with `Before:` and `After:`, so the caption says which one is playing.

## Work done later

Some work takes too long to do while someone waits. The system answers with what is done, leaves the rest in a
queue, and a worker picks it up in its own time. This story shows both halves, and why the answer comes first.

Good for:

- Explaining why a result is not there yet: a converted video, an export, a report sent by e-mail
- Designing a feature: deciding what the user waits for, and what can wait
- Telling support why a job can finish minutes after the page said yes

```tritone
story What happens after you upload a video
subtitle The upload takes seconds. The work it starts takes minutes, out of sight.

you(laptop)[You]
api(server)[Upload API]
jobs(queue)[Job queue]
worker(service)[Video worker]
files(database)[File storage]

step Upload
  you -> api: upload video
  api -> jobs: convert it
  api --> you: received
  say The API leaves a job in the queue and answers at once. You can close the page.
  set Wait = 2 s

step Convert, later
  jobs -> worker: new job
  worker -> files: save 3 sizes
  note worker: 4 minutes of work
  say A worker takes the job when it is free, and makes the versions that play on a phone, a laptop and a TV.

step Tell you
  worker -> you: e-mail: video ready
  idea Answer with what is done, queue what is slow, and say when it is finished.
```

- A `queue` actor is drawn as a stack of trays: the reader sees at once that work waits there.
- The step with no `set` keeps the last value: the wait shown stays the one you felt.

## A conversation between parties

Several sides take turns, and each waits for an answer before it goes on: a payment, a sign-in through another
account, two systems that agree on something. The story shows the order of the turns, and what each side learns.

Good for:

- An integration guide: what your system sends, and what it gets back, in order
- A security review: who sees what. Here the shop never learns how you paid
- Support: where a payment can be stuck, and whom to ask

```tritone
story What happens when you pay by card
subtitle Four parties agree before the shop sees a yes.
legend -> request
legend --> response
legend <-> handshake

you(user)[You]
shop(server)[Shop]
psp(cloud)[Payment provider]
bank(server)[Your bank]

step Ask to pay
  you -> shop: pay 40 EUR
  shop -> psp: charge card
  say The shop does not keep your card number. It passes it straight to a payment provider.

step Ask the bank
  psp -> bank: may this card pay 40 EUR?
  bank <-> you: confirm in your bank's app
  bank --> psp: approved
  say Your bank asks you to confirm in its app. Only then does it answer.

step Confirm
  psp --> shop: paid
  shop --> you: order confirmed
  set Payment = 4 s
  idea The shop only ever learns that you paid, never how.
```

- `<->` is what two sides do together, both ways, like confirming in an app or opening a secure connection. This
  story is one of calls between systems, so its legend calls `->` a request, `-->` a response and `<->` a handshake.
- A `cloud` is a service someone else runs: a payment provider, a CDN, the internet.

## An incident

Tell what went wrong the way it happened: one step per moment, the time in its title. The numbers show what users
felt, and the last step says what changes so that it does not happen again.

Good for:

- A post-mortem: the order of events is the report, and the last step is the lesson
- Training people on call: what a real failure looks like from the inside
- Telling the rest of the company what happened, without the jargon

```tritone
story The checkout outage of 14 March
subtitle 17 minutes without orders: what broke, in what order, and what fixed it.

users(user)[Customers]
api(server)[Checkout API]
db(database)[Orders DB]
oncall(user)[On-call engineer]
alerts(service)[Alerting]

step 14:02 The disk fills up
  users -> api: place order
  api -> db: save order
  db --> api: disk full
  api --> users: error 500
  say A nightly export had been writing to the database's disk for six hours.
  set Failed orders = 100%

step 14:05 The alarm goes off
  alerts -> oncall: errors above 5%
  note db: disk 100% full
  say The alarm watched the errors, not the disk, so it fired three minutes after the first refusal.

step 14:19 The disk is freed
  oncall -> db: delete the export
  db --> oncall: 40% free
  say The engineer found the export and removed its files. Orders went through again at once.
  set Failed orders = 0%

step What we changed
  alerts -> oncall: disk above 80%
  idea Warn about what fills up, not only about what fails.
```

- Write the times as they were. A step's title is its caption, so the clock is always on screen.
- Keep the blame out: actors are parts and roles, not names.

## A process between people

Not every story is about software. A refund, an expense, a new hire: the actors are people and the tools between
them, and the story shows who hands what to whom, and where the waiting is.

Good for:

- An operations manual: who does what, and in what order
- Finding the slow part of a process: here, a note shows where the days go
- Explaining a process to someone new, or to a customer

```tritone
story How an expense gets paid back
subtitle From a receipt in your pocket to the money in your account.

you(user)[You]
app(laptop)[Expense app]
manager(user)[Your manager]
finance(team)[Finance team]
bank(bank)[Bank]

step Send the receipt
  you -> app: receipt
  app -> manager: approve 86 EUR?
  say You take a photo. The app reads the amount and asks your manager.

step Approve
  manager --> app: approved
  app -> finance: ready to pay
  note manager: took 2 days
  say Most of the waiting is here: the request sits until your manager opens it.
  set Days so far = 2

step Pay
  finance -> bank: transfer 86 EUR
  bank --> you: 86 EUR received
  set Days so far = 3
  idea Every hand-off is a queue. Fewer hands means less waiting.
```

- A process with many steps and many roles reads better all at once: the [`lanes`](models.md#lanes) model draws
  every hand-off of it on one floor.

## Money between parties

A deal, a business model, a market: the actors are companies, banks and the people who pay in the end, and what
travels between them is money. A step is one payment or one promise, and the story shows where the money comes
back to.

Good for:

- Explaining a business model, or how a deal is built
- A question about the news, answered in a conversation: who funds whom, and why it matters
- Finding the one party that brings money in from outside

```tritone
story How a supplier funds its own customer
subtitle Money that goes round, and what has to be true for it to hold.

maker(company)[Chip maker]
lab(ai)[AI lab]
cloud(cloud)[Cloud provider]
investors(bank)[Investors]
buyers(team)[Customers]

step The supplier invests
  maker -> lab: 10 bn for a stake
  investors -> lab: more capital
  say The chip maker buys a share of the lab. That money is capital, not sales.
  set Committed = 10 bn

step The lab rents computing
  lab -> cloud: a contract for capacity
  say The lab spends the capital on capacity it could not yet pay for from sales.

step The cloud buys chips
  cloud -> maker: an order for GPUs
  note maker: booked as sales
  say To serve the contract the cloud needs hardware. The money is back where it started.
  idea The supplier financed its own demand.

step What has to be true
  buyers -> lab: subscriptions
  lab --> investors: a return
  say The circle holds only if the customers at its end pay enough to cover it.
  idea Follow the money to the one party that brings some in from outside.
```

- The shapes say who is who before any label is read: an office tower, a bank, a group of people. They are
  [kinds](README.md#actors), like the cube of a service.
- Money that splits rather than travels (a budget, a funnel) is not a story: the [`sankey`](models.md#sankey)
  model draws each share as wide as its amount.

## Goods on their way

A parcel, a product, a document: one thing changes hands until it reaches the person it is for, and other things
travel beside it, an order before it and notices about it. The story names each in its legend, with a sign of its
own, so the reader follows the parcel from hand to hand and tells it from what is only said about it.

Good for:

- Explaining a delivery or a supply chain to a customer
- Finding where the days go between an order and its arrival
- A manual for the people who take part in it

```tritone
story How an order reaches your door
subtitle From a click to a parcel, and who holds it on the way.
legend parcel[The parcel] in amber
legend order[The order]
legend notice[A notice]

you(user)[You]
shop(store)[Online shop]
maker(factory)[Maker]
carrier(truck)[Carrier]
door(home)[Your home]

step Order
  you -> shop as order: one lamp
  shop -> maker as order: one more, please
  say The shop keeps no stock of this one: it asks the maker.
  set Days = 0

step Make and pack
  maker -> carrier as parcel: picked up
  and shop -> you as notice: it has shipped
  note maker: 2 days
  say The maker builds it, packs it and hands it to the carrier. The shop tells you it is on its way.
  set Days = 2

step Ship
  carrier -> door as parcel: out for delivery
  and carrier -> you as notice: arriving today
  note carrier: 3 days on the road
  set Days = 5

step Deliver
  door --> you as parcel: it is here
  idea Most of the wait is the road, not the making.
```

- `legend parcel[The parcel] in amber` names a thing that travels, and `as parcel` says which message carries it:
  the parcel runs along its route as an amber square, the order as a triangle, a notice as a hexagon, each in its
  colour, the same in the legend. See [the legend](language.md#the-legend).
- The thing can also be an actor, when the story is about where it stands rather than how it moves: a
  `package` is its shape.

## A document, read for you

A contract, a policy, a regulation: pages that someone has to read to learn a few things that will happen. The
story tells those things in the order they happen, with the parties as actors and the clause that says each one
in a note. What the text is made of has shapes of its own: a `book` for a body of rules, a `check` for what is
agreed or done, a `flag` for a goal, a `warning` for what it costs to get it wrong.

Good for:

- A contract before you sign it: what you owe, by when, and what happens if you do not
- A policy or a law explained to the people it applies to, with the article behind each step
- A long report handed to someone who will read one page: the five things it says, in order

```tritone
story What this lease asks of you
subtitle Twelve pages, told as the five things that will happen.
legend money[Money] in amber
legend paper[Paperwork] in lilac

lease(document)[The lease]
you(user)[You] in sky
landlord(user)[Landlord] in coral
deposit(money)[Deposit]
report(check)[Handover report]
fee(warning)[Late fee]

step Sign
  you <-> landlord as paper: sign
  you -> deposit as money: 2 months' rent
  note deposit: clause 3: held
  say You both sign. Clause 3: you pay a deposit of two months of rent, which the landlord holds and may not spend.

step Move in
  landlord -> report as paper: state of the flat
  you -> report as paper: check it, sign it
  say Clause 5 asks for a report of the flat as you found it. Every mark that is not on it can be charged to you later.
  idea Read the report more carefully than the lease.

step Every month
  you -> landlord as money: rent, by the 5th
  note fee: clause 4: +5%
  say Rent is due on the 5th. Clause 4 adds five per cent to what is still unpaid after the 10th.
  set Rent = 900 EUR

step Leave
  you -> landlord as paper: 3 months' notice
  landlord -> report as paper: second report
  say Clause 11: you may leave at any time, with three months of notice in writing.
  set Notice = 3 months

step Get the deposit back
  deposit --> you as money: less any damage
  note deposit: within 30 days
  say What the second report shows and the first did not is taken from the deposit. The rest comes back within thirty days.
  idea Three clauses hold the money: 3, 4 and 5. The other nine pages are rarely opened again.
```

- Put the number of the clause or the article in a note or in the narration: the reader can then find the
  sentence itself, and check it.
- One colour for each party, written with [`in`](language.md#colours), tells the two sides apart at a glance.
- What changes hands is the money and the paperwork: an entry of the [legend](language.md#the-legend) each, so
  the reader sees which steps cost something.
- A story is what the text says will happen. To show how the text is built, which part refers to which, draw its
  sections as Mermaid text instead: [`planes`](models.md#planes) puts each part on a plane of its own, and the
  note of a clause is its summary.

## An idea, taught

Explain a concept through one example the reader can follow: how an e-mail travels, what a cache does, why a CDN
is fast. Each step is one thing to understand, and the idea of the last step is the sentence to remember.

Good for:

- A course or a workshop: one concept per story, one idea per step
- An article or a README: as an image, the story plays inside the page with no script
- Explaining your own product to a customer

```tritone
story How an e-mail reaches you
subtitle Three servers pass it along. None of them knows the whole way.

alice(user)[Alice]
outbox(server)[Alice's mail server]
dns(cloud)[DNS]
inbox(server)[Your mail server]
you(laptop)[You]

step Send
  alice -> outbox: send to you@example.org
  say Alice's app hands the message to her mail server, and her part is done.

step Find the way
  outbox -> dns: who takes mail for example.org?
  dns --> outbox: mail.example.org
  say Her server asks the address book of the internet where mail for your domain goes.

step Deliver
  outbox <-> inbox: open a secure connection
  outbox -> inbox: the message
  say It connects to your mail server and hands the message over. Yours keeps it until you read it.

step Read
  you -> inbox: any new mail?
  inbox --> you: one message from Alice
  idea Mail goes from server to server, like a letter between post offices.
```

- Four or five steps are enough to explain most ideas. A longer story is usually two ideas.
- `say` is the explanation, and `idea` the one sentence the reader should leave with.

## A strategy, shown to a client

A funnel, a campaign, a content plan: something a team does in several places at once, with a number at each
place, and a client who has to say yes to it. A slide shows the funnel; a story plays it, one stage at a time,
with what is counted there.

Good for:

- A marketing funnel, stage by stage, with what is measured at each
- A lead magnet, an e-mail sequence or a launch: the ways in, the page they lead to, who comes back
- How a post or a video is made, approved and published, and where its numbers go
- Any plan with a fork in it: approved or sent back, ready or not yet

```tritone
story A lead magnet, from a reader to a booked call
subtitle Two ways in, one page, and what happens to who is not ready.

blog(team)[Readers]
page(document)[Landing page] at 0,-2
popup(laptop)[Pop-up] at 2,0
form(check)[Sign-up] at 2,-2
call(clock)[Booked call] at 2,-4
mail(mail)[Follow-up] at 4,-2

step Two ways in
  blog -> page: the guide
  and blog -> popup: the guide
  say The same free guide is offered on its own page and in a pop-up, at once.
  set Readers = 5,000

step One sign-up
  page -> form: e-mail
  and popup -> form: e-mail
  say Whoever leaves an address lands on the same page, with one button for the next step.
  set Leads = 900

step Ready, or not yet?
  if form -> call: books a call
  else form -> mail: not yet
  say Some book at once. The others get three e-mails that teach something useful.
  idea Most sales are made in the follow-up, not on the first visit.

step The follow-up brings them back
  mail -> call: books later
  pop call: 💰
  set Booked = 64
```

- `and` plays a message with the one before it: the two ways in leave together. `if` and `else` are the two ways
  out of a condition, and `pop` marks where something is won: see
  [ways taken together, conditions and prizes](language.md#ways-taken-together-conditions-and-prizes).
- Place the actors yourself with `at`, so that the ways in stand one over the other and lead to the same page.
- The numbers are the story: `set` one at each stage, and the client sees where people are lost.
- The live editor has four of these among its samples: a funnel, a lead magnet, a social post and a video.

## A map of who is who

A story with actors and no steps is a still picture: the cast of a system, before anything moves. It is the map a
reader needs before the first story, and it becomes a story as soon as a step is added to it.

Good for:

- The first picture of a README: what the system is made of, one shape per kind of thing
- A glossary of a system for someone new: each name next to what it is
- A starting point: write the cast once, then add the steps of each story

```tritone
story The parts of our shop
subtitle Who is who, before anything moves.

customer(user)[Customer]
web(laptop)[Web shop]
cdn(cdn)[CDN]
api(server)[Orders API]
cache(cache)[Price cache]
db(database)[Orders DB]
queue(queue)[Job queue]
mailer(service)[Mailer]
```

- The actors climb a staircase in the order they are written, and more than six make several staircases, one
  below the other. To place one yourself, write `at col,row` after it, or drag it in the live editor, which writes
  that for you: see [where actors stand](language.md#where-actors-stand).

## Writing your own

| To | Do |
| --- | --- |
| Start | Open the live editor, load one from the **Samples** view, and change it |
| Keep it readable | Three to eight actors and up to seven steps, one thing happening in each step and a sentence or two about it: see [what one story holds](language.md#what-one-story-holds) |
| Keep labels whole | Messages and notes are cut at 36 characters, actor names at 24. Between two neighbours, a label of 16 characters or fewer stays beside its route; a longer one is placed over the actors, further from it |
| Have it written for you | Give an agent [the story language](language.md) and one example of this page, and say what to explain |
| Choose the shape of an actor | The [kinds](README.md#actors), by what the actor is: software (`service`, `database`, `queue`, `ai`…), devices and people (`laptop`, `phone`, `user`, `team`), organisations (`company`, `bank`, `store`…), things that change hands (`money`, `document`, `package`…), and what a text says (`book`, `check`, `flag`, `warning`) |
| Show which actors belong together | Give them one [colour](language.md#colours): `fin(team)[Finance] in mint` |
| Show where actors run, the environment they share | Declare them in a [zone](language.md#zones): `zone aws[AWS] in amber`, the actors, `end` |
| Say what the arrows are | A story of calls between systems names them: `legend -> request` and `legend --> response`. Any other keeps "goes" and "comes back" in its [legend](language.md#the-legend), or gives them words of its own |
| Say what travels, when more than two things do | Give the story entries of its own, up to four, each with a colour and a shape: `legend parcel[The parcel] in amber`, then `as parcel` on the messages that carry it: see [the legend](language.md#the-legend) |
| Show what is connected rather than what happens | That is not a story: draw it as Mermaid text in one of the [models](models.md) |
| Show a plan, a roadmap or any way to a goal, with its dates | That is not a story either: write it as a [trail](trail.md), a milestone a line |
| Explain a whole system | A map of its parts, then one story for each flow, each with only its own actors: see [a subject larger than one diagram](choosing.md#a-subject-larger-than-one-diagram) |

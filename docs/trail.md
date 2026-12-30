# Trails

A trail is the way to a goal, milestone by milestone: a road with a station for each milestone, and beside each
station a card that says when it is due, what it takes, who carries it and what could stop it. Use it for a
roadmap, a launch plan, a migration, an onboarding, a study plan: whenever the question is *what comes next, and
how far are we*.

## The smallest trail

A title and a few milestones are a trail:

```tritone
trail Launch the paid plan
milestone research[Research]
milestone billing[Billing]
milestone launch[Launch]
```

- A text is a trail when its first word is `trail`. The rest of that line is its title.
- Each `milestone` line is a station of the road, and the stations stand in the order they are written. The first
  word after `milestone` is its id, which names it once in the text: letters, digits, `_` and `-`. The words in
  the brackets are the title on its card. With no brackets, the id is the title.
- The road starts at a station named Start. Each station is a step of the player: **Next** walks the road to the
  next one.

Everything else is optional, and is added a line at a time.

## Write a trail, a line at a time

Each example here is the smallest trail again, and what is new in it is the lines of its subsection.
[All of it, in one trail](#all-of-it-in-one-trail) puts them together. A statement is one line. A blank line and
the indentation are for the reader: Tritone reads neither.

### Where it starts and where it ends

```tritone
trail Launch the paid plan
subtitle From a free beta to the first thousand paying teams.
start Free beta: 4,000 teams, no revenue
goal 1,000 paying teams by October

milestone research[Research]
milestone billing[Billing]
milestone launch[Launch]
```

- `start` says where the way starts, before the first milestone. It is the first station, a house, and the first
  step of the player.
- `goal` says where the way leads. It is the last station, a flag, and reaching it is the last step. A trail with
  no `goal` ends at its last milestone.
- `subtitle` is a line under the title.

### What a milestone takes

The lines under a milestone are said of it, up to the next milestone.

```tritone
trail Launch the paid plan

milestone research[Research]
  by March
  - Interview 20 teams that pay for a rival
  - Three plans and their prices
  owner Product

milestone billing[Billing]
  by May
  tag Engineering
  tag 6 weeks
  - Checkout, invoices, seats per team

milestone launch[Launch]
  by July
  - Pricing page, launch post, a mail to the beta
  risk Churn when the free month ends
```

| Line | Says | On the card |
| --- | --- | --- |
| `by <when>` | When the milestone is due, in your own words: `by March`, `by Q3`, `by the 12th` | A badge over the title: **By March** |
| `- <item>` | Something the milestone takes | A bullet. Two or three read at a glance, and a card holds four |
| `owner <who>` | Who carries it | The name, after a disc with its initials |
| `risk <text>` | What could stop it | The words, after a coral badge, **RISK** |
| `tag <text>` | A word or two: a team, a size, a priority | A grey pill under the title |

A milestone is due once and has one owner. It takes as many items, tags and risks as it needs, a line each.

### Where the team is

```tritone
trail Launch the paid plan
milestone research[Research]
milestone billing[Billing]
  now
milestone launch[Launch]
```

`now`, alone on its line under a milestone, says that the team is there. The card of that milestone wears a badge,
**NOW**, the player opens on its step, and the line down the middle of the road is whole as far as its station. A
trail has one `now`. With none, the player opens on the start.

### Phases

```tritone
trail Launch the paid plan

phase prepare[Prepare] in sky
  milestone research[Research]
  milestone billing[Billing]
end

phase grow[Grow] in coral
  milestone launch[Launch]
end
```

A phase groups the milestones written between its `phase` line and its `end`: a quarter, a stage of the work. Each
of them wears the name of the phase as a badge over its title and takes its colour, and on the floor so does the
stretch of road that leads to it: the line of a chart is grey in every phase. The name is on every card, so a
station keeps its context when a reader zooms in on it alone.

- The colour is one of six: `sky`, `amber`, `lilac`, `mint`, `coral` and `sand`. A phase with no `in` takes the
  next of `sky`, `lilac`, `coral`, `mint` and `amber`, in the order the phases are written.
- A phase has an id and a title, as a milestone has. With no brackets, the id is the title.
- A phase is closed before the next one opens: no phase is in another.

### Numbers to follow

```tritone
trail Launch the paid plan
milestone research[Research]
milestone billing[Billing]
  set Paying teams = 50
milestone launch[Launch]
  set Paying teams = 400
  set Churn = under 3%
```

`set <name> = <value>` puts a number on the card of a milestone, as a chip in its colour: **Paying teams · 50**.
Write the same name under several milestones, and the reader follows it along the road. The name is what stands
before the first `=`, and the value is any text. A [story](language.md#steps) shows its metrics over its scene; a
trail shows them on its cards and nowhere else.

### Words to keep

```tritone
trail Launch the paid plan
milestone research[Research]
  - Interview ==20 teams== that pay for a rival
milestone billing[Billing]
  - Checkout, invoices, ==seats per team==
milestone launch[Launch]
  risk ==Churn== when the free month ends
```

Words between two `==` are **marked**, as with a marker: the stroke of one lies under them, on every line of the
card they reach. Mark the number or the two words a listener should keep, in an item, a risk or a sentence of
`say`. It is the same sign as in [a story](language.md#marked-words), with the same rules: a run starts on a word
and ends on one, and a `==` that is never closed is text. A title, a tag, a date, a metric and an owner are not
marked: there the signs are written as they are.

### What is said at a station

```tritone
trail Launch the paid plan
milestone research[Research]
  say We learn what a team would pay for before we build a way to charge for it.
milestone billing[Billing]
  say Billing is the long one: six weeks, and nothing to show until the last.
milestone launch[Launch]
  say The launch is one week. What decides it is ==the month after==.
```

`say` is a sentence a speaker would say at that station: why the milestone matters, before what it takes. It is
on the card, a paragraph under the title and the tags, in a lighter ink than the items, with its marked words
in the full ink, under the stroke of a marker. Each `say` is a paragraph of up to six lines, and a longer one
ends with an ellipsis. Under [Motion](#a-trail-as-slides) it comes with its card, before the items.

A [story](language.md#steps) has its narration beside its scene. A trail has none there: the card of each station
says it all, and the room under the scene is the road's. A screen reader, which a card says nothing to, is told
the step that comes: its number, its title and what `say` writes.

### The shape of a station

```tritone
trail Launch the paid plan

milestone research(book)[Research]

phase build[Build] in lilac
  milestone billing[Billing](money)
  milestone launch(browser)[Launch] icon rocket in coral
end
```

A milestone takes a [kind](language.md#kinds), the shape of its station, in parentheses before or after its
title: one of the kinds an actor of a story takes, by any of its names. On the floor the shape stands by the road,
as large as an actor of a story. In a chart it is a small picture before the title, and a milestone with neither a
kind nor an icon has none.

| Written | Drawn |
| --- | --- |
| `milestone research(book)[Research]` | An open book |
| `milestone billing[Billing](money)` | Two piles of coins: the kind reads the same after the title |
| `milestone done[Done]` | With no kind, a `check` on the floor, a ticked box, and no picture in a chart. A kind that does not exist is a `service`, as in a story, or the icon of that name where a pack has one |
| `milestone launch(browser)[Launch] icon rocket` | The shape of the kind, with the [icon](language.md#icons) as a badge at its upper right |
| `milestone audit[Security audit] icon shield-check` | With an icon and no kind, the icon is the picture of the milestone: on the floor it stands on a plinth, as the icon of an actor does |

- An icon comes from a pack the page registered. The live editor and the site register Tritone's
  [kit](icons.md), which has `rocket` and `shield-check`. Where no pack has the name, a milestone with a kind is
  the shape of its kind and nothing else, and one with an icon alone is a `service`. A name is written as it is,
  or as `pack:name` for the icon of one pack alone.
- `in <colour>` gives a milestone a colour of its own, whatever its phase has: `launch` is coral in a lilac
  phase. It is the last thing on the line, after the icon.
- A milestone may stand outside any phase, as `research` does: its card has no badge of a phase. With no colour of
  its own it takes one by its place among the milestones: `sky`, `lilac`, `coral`, `mint`, `amber`, and round
  again.
- The start is `sand`, and the goal has the colour of the last milestone.

### All of it, in one trail

The same plan with one more milestone, the private beta, and every statement of the subsections above:

```tritone
trail Launch the paid plan
subtitle From a free beta to the first thousand paying teams.
start Free beta: 4,000 teams, no revenue
goal 1,000 paying teams by October

phase discover[Discover] in sky
  milestone research(book)[Research]
  by March
  - Interview ==20 teams== that pay for a rival
  - Three plans and their prices
  owner Product
  say We learn what a team would pay for before we build a way to charge for it.
end

phase build[Build] in lilac
  milestone billing(money)[Billing]
  by May
  - Checkout, invoices, seats per team
  owner Engineering

  milestone beta(crowd)[Private beta]
  by June
  tag Invite only
  - 50 teams on the paid plan, ==free for a month==
  set Paying teams = 50
  now
end

phase grow[Grow] in coral
  milestone launch(browser)[Launch]
  by July
  - Pricing page, launch post, a mail to the beta
  risk ==Churn== when the free month ends
  set Paying teams = 400
end
```

Each station is a step of the player, the start first: **Next** walks the road to the next station, whose card
says its milestone, what is said of it too. No words are shown under the scene, as the narration of a
[story](language.md) is: the room is the road's. With Motion on, a trail is a talk: each step is [a slide](#a-trail-as-slides), and the road is what
joins one to the next.

## The statements

| Statement | Says |
| --- | --- |
| `trail <title>` | The first line: the title of the trail |
| `subtitle <text>` | A line under the title |
| `start <text>` | Where the way starts: the first station, a house, and the first step of the player. A trail with none starts at a station named Start |
| `goal <text>` | Where the way ends: the last station, a flag. Reaching it is the last step. A trail goes to one goal, and one with none ends at its last milestone |
| `milestone <id>(kind)[Title] icon <name> in <colour>` | A station of the road, and a step of the player. Only the id is needed. The lines under it, up to the next milestone, say more of it |
| `by <when>` | When the milestone is due, in your own words: `by March`, `by Q3`, `by the 12th`. Once a milestone |
| `- <item>` | Something the milestone takes: a line of its card |
| `tag <text>` | A word or two on its card, under the title: a team, a size, a priority. As many as it needs, a line each |
| `owner <who>` | Who carries it. One a milestone |
| `risk <text>` | What could stop it. As many as it has, a line each |
| `say <text>` | A sentence said of the milestone: a paragraph on its card, under its title and its tags. Each `say` is a paragraph, of up to six lines |
| `set <metric> = <value>` | A number the reader follows from milestone to milestone: a chip on the card of the milestone. A trail has no metrics beside its scene, as a story has: its cards say them |
| `now` | Alone on its line, under a milestone: the team is here. The player opens on that step, and on the start where no milestone has it |
| `phase <id>[Title] in <colour>` … `end` | The milestones between the two lines belong to a phase: they carry its name and share its colour |
| `%% <text>` | A comment, to the end of the line: on a line of its own, or after a statement |

An id is made of letters, digits, `_` and `-`, and names its milestone or its phase once. A title is whatever is
between the brackets; with none, the id is the title. Quotes around the title of the trail, its subtitle, its
start, its goal, and the name and the value of a metric are optional and are removed.

What is written under a milestone is said of that milestone until the next `milestone`, `phase`, `end` or `goal`:
a line that says something of a milestone, written where there is none, is [a mistake](#mistakes).

`highlight` of `tritone/highlight` paints the text of a trail as it paints a story, and `advise` of
`tritone/advise` says when a trail holds [more than it should](#what-one-trail-holds).

### What a card shows

Each milestone has its number: on its stop in a chart, on the corner of its card on the floor. A card reads from
the top, and what is not a sentence is a badge:

| Part | Drawn as |
| --- | --- |
| Its phase, when it is due, and `now` | Three badges over the title: the phase in its colour, the date in an outline, and **NOW** on the ink for the milestone the team is at |
| Its title | The largest line of the card, up to three lines. On the floor it stands on a tinted tab |
| Each `tag` | A grey pill under the title, in the order they are written |
| What is said of it | A paragraph for each `say`, in a lighter ink, up to six lines. An ellipsis marks a longer one |
| What it takes | A bullet each, up to two lines. An ellipsis marks a longer item |
| A risk | After a coral badge, **RISK**, up to three lines |
| Each metric it sets | A chip in its colour: the number of the slide |
| Who carries it | After a disc with their initials |

On the floor the number of a milestone stands at the corner of its card, in a ring that closes as the way goes on: a
third of it at the fourth milestone of twelve, whole at the last. In a chart it is on its stop, with no ring. Marked
words have the stroke of a marker under them, on every line they reach. What `start` and `goal` say is a card too:
their words, under a badge, **START** and **GOAL**.

## Two views

The same text is drawn two ways. Here is one short trail, on the floor:

```tritone
trail Hold the first customer conference
start An idea, and a budget for 300 seats
goal 300 customers in one room in May

milestone venue(company)[Book the venue]
by January
- A hall for 300, near the station
owner Events

milestone speakers(team)[Sign the speakers]
by March
- Eight talks, five of them by customers
risk Two say yes and cancel
now

milestone seats(document)[Sell the seats]
by April
- An early price for a month, then the full one
```

And flat, as a chart: the block is tagged `tritone flat`, and nothing else changes.

```tritone flat
trail Hold the first customer conference
start An idea, and a budget for 300 seats
goal 300 customers in one room in May

milestone venue(company)[Book the venue]
by January
- A hall for 300, near the station
owner Events

milestone speakers(team)[Sign the speakers]
by March
- Eight talks, five of them by customers
risk Two say yes and cancel
now

milestone seats(document)[Sell the seats]
by April
- An early price for a month, then the full one
```

| | Floor | Flat |
| --- | --- | --- |
| Is | A road that winds from left to right across the floor of a story, the shape of each station standing by it, its card over it or before it | A chart: a dotted line through numbered stops, a card under each, in rows of up to four |
| Asked for | By nothing: it is the way a trail is drawn | As a [model](embedding.md#1-iframe) is, `flat`: `tritone flat` on a block of Markdown, `?model=flat` in an address, `model: 'flat'` in the API |
| A long trail | Grows to the right with every station, and from far is [a map](#from-far-a-map) | Folds into rows: it is never wider than four cards, and its cards stay written |
| A narrow stage | Shows the road small, to zoom into | Is one column on the stage of a player narrower than 520 pixels, each station under the one before |
| Choose it for | A talk, a wide page, the first look at a plan: the road is what a room remembers | A document, a phone, a trail of many milestones, a picture in a column of text: every card is read where it stands |

Both are walked step by step, and both are [slides](#a-trail-as-slides) under Motion.

### From far, a map

A long trail with every card written is a wall of text on a stage that shows it whole: in a scene 600 pixels wide
a way of twelve milestones has its lines 2 pixels tall. So a canvas shows a trail the way a map is read. Where a
line of a card would be under 5.5 pixels the stage is far, and each station shows its **sign** in place of its
card: the number of the milestone on a disc in its colour, and its title in large letters. What is left is what a
reader looks for first: the road, the way it goes, the steps and their names, and where the team is.

Zoom in, with a pinch, `Ctrl` and the wheel or the buttons, and the cards come back as soon as they are a size to
read; turn Motion on, and each slide is a card, close. The way of four milestones of
[all of it, in one trail](#all-of-it-in-one-trail) is far under 771 pixels, and the one
[at its fullest](#a-trail-at-its-fullest) under 1666. An image is never far: it has every card. Neither is a
chart: it has no signs, and its cards stay.

## Present it

A trail is made to be shown: the whole way first, then a milestone at a time. In a player that is a
[canvas](embedding.md#the-canvas), as the live editor and the page of an iframe are, a speaker does this:

| To | Do |
| --- | --- |
| Show the whole way | Nothing: with Motion off the whole road is on the stage. On a small stage it is [a map](#from-far-a-map), the stations by their numbers and their titles |
| Say where the team is | Nothing: the player opens on the milestone marked `now`. To open on another station, ask for [a step](#put-it-somewhere) |
| Start the talk | Press **Motion**: from then on each step is [a slide](#a-trail-as-slides), one station with its card as large as the stage shows it whole |
| Go to the next milestone | **Next**, or `→`: the road is walked to the next station, and its card comes. At the last station they do nothing |
| Go back | **Back**, or `←`: the slide before plays again |
| Go to any milestone | Press its bar in the row of steps, between **Back** and **Next** |
| Hold a slide, or play it again | `Space` pauses it and plays it on, and `R` plays it again |
| Read a card closer, with Motion off | Zoom in: a pinch, `Ctrl` and the wheel, the **+** button or the `+` key |
| End | Walk to the goal: the last slide stays for as long as it is left there |

Nothing is written under the scene: at each step the card of its station says the milestone, and what is written
with `say` is the first thing on it, under its title.

### How a trail plays

- A step for each station: the start, where nothing walks yet, each milestone in the order they are written, and
  the goal.
- At each step after the first, a ball rolls down the road from the station before to its own, a dot along the
  line of a chart, and the line of the road it has walked stays. The pool of light goes with it. The walk takes
  1.3 seconds. Two rings spread from the station as it lands, and another marks where the way has got to.
- The player opens on the milestone marked `now`, or on the start where none is, unless the page asks for a step,
  counted from the start. A picture, with no step, plays the whole way in a loop. The exported SVG includes the
  trail title and subtitle. With reduced motion the picture holds at the milestone marked `now`, or at the start.
- The player of a trail shows no metrics: a number a milestone sets is a chip on its card, and the card is what a
  step shows. From 720 pixels its title stands beside its controls, and the scene has the room.
- [A film](embedding.md#a-film) and the keys are those of a story. [Motion](embedding.md#motion) has the control
  of a story, and makes a trail a deck of slides.
- A page pauses a trail, plays it on and stops it as it does a story: `stop()` goes back to the start, paused, with
  nothing walking, and `play()` plays it from there. See [play, pause and stop](controls.md#play-pause-and-stop).

### A trail as slides

Without Motion the whole way is on the stage, every card written: the view to open a talk with, and the one it
comes back to when Motion is turned off. With **Motion** on, each step is a slide, on the floor and in a chart
alike. The first slide is the start: the camera rests on its card, and nothing walks yet.

A slide, from one press to the next:

1. **Next**, or the right arrow, leaves the slide on screen: its card steps back, and the walk sets off at once.
2. The camera rides with the walk, around the turn at the end of a row of a chart too, and is at the next station
   a moment before the ball. There it rests, on that station alone, with the card as large as the stage shows it
   whole.
3. As the walk lands the station comes, part by part, in about a second: the speaker talks over a card that
   builds row by row.

**Back** plays the slide before again, and its station comes again. **Pause** holds a slide as it is, half come,
and **Replay** plays it again. Turning Motion off brings back the whole way, every card written, and the step on
screen stays the one it was. A page with controls of its own does the same with `setMotion(on)` of the handle, which a
trail offers as a canvas, and puts its words away with `setBare(on)`: see
[the reader's choices](controls.md#the-readers-choices). A trail has no button of every link: its road is its one link.

The last step ends the talk. Sparks in every colour fly from where the way ends, and the camera stays on that
station, as on any slide: the card of the goal is on screen for as long as the speaker leaves it there, and
nothing draws back by itself.

What the room sees on the way, for a reader who wants every part of it:

- **The ride.** The camera leaves the station as the ball does and travels down the road with it, a little ahead,
  so the ball is in sight all the way: the talk goes from one slide to the next along the road, and never cuts.
- **The mist.** The road comes out of a mist. On the floor the road is whole and in its colours as far as the
  ball, and fades into the floor just ahead of it: no line says where the walked road ends, and the mist draws
  back with the ball, with the pool of light under it. In a chart, whose line is grey, the stretch that is walked
  comes into the ink as it is walked. The stations ahead are their stops alone: what has not been said yet is not on
  the stage.
- **The size of a card.** On a stage of 1280 by 720 pixels the title of a card of the trail of
  [all of it, in one trail](#all-of-it-in-one-trail) is written 33 to 37 pixels tall and a line of it 22 to 25, and
  those of a card of [a trail at its fullest](#a-trail-at-its-fullest) 23 to 27 and 16 to 18.
- **The station.** Its plaza swells on the road. Its shape falls onto the floor, its shadow growing under it, and
  gives as it lands. Two rings spread from the plaza. The card opens from its tip, its number springs onto its
  corner in its ring, and its rows come one after the other, each rising into place: its badges, each
  growing from its pill, its title, as the tab is drawn across under it, its tags, each thing it takes, each risk,
  who carries it. The stroke of a marker is drawn across the words it marks as their line lands. A metric grows
  from its chip: it is the number of the slide.
- **What was told.** The cards of the stations already told stay on the stage, lighter.

All of it is on the clock of the story, as everything that moves in one is: that is why **Pause** holds a slide
with every part of it, and **Replay** plays all of it again. Under `prefers-reduced-motion` there is no Motion,
and nothing moves.

## Put it somewhere

A trail goes wherever a story goes, in every way of [embedding](embedding.md). These are the ones a plan is most
often handed over in. In an address, `<source>` is the text of the trail as `pack` or `encode` of `tritone` writes
it, and `your-host` is a hosted Tritone. The live editor is one: its **Share** window writes the link, the frame
and the image of the trail on screen.

**A link that opens as slides.** The page of [an iframe](embedding.md#1-iframe) draws the trail written in its own
address, as a canvas. With `motion` it opens under Motion, and with `step` on the station asked for, counted from
1: the start is 1, and the second milestone 3. With no `step` it opens on the milestone marked `now`.

```text
https://your-host/embed.html?motion&step=3#<source>
```

**A frame in a page**, on the floor or, with `model=flat`, as a chart:

```html
<iframe src="https://your-host/embed.html?model=flat#<source>" title="The way to the paid plan"
  width="100%" height="560" style="border:0"></iframe>
```

**A picture, where only an image is allowed**: a README, an issue. The
[Markdown image](embedding.md#3-markdown-image) of a trail is one SVG that walks the whole way in a loop, with its
title, its subtitle and every card, what is said at each milestone included. The link around the image opens the
trail for reading, with its controls.

```markdown
[![The way to the paid plan](https://your-host/svg/<source>.svg)](https://your-host/live.html?view#<source>)
```

With `?model=flat` after `.svg` the picture is the chart: `https://your-host/svg/<source>.svg?model=flat`.

**A block of Markdown**, in a site built with the [Markdown plugin](embedding.md#2-markdown-plugin): the text of
the trail in a fenced block tagged `tritone`, or `tritone flat` for the chart.

**An element of your own page.** [`<tritone-diagram>`](embedding.md#4-custom-element) reads its own text, and
`model="flat"` draws the chart. It is a figure in the flow of the page, as wide as its element: every card is
written at any width, and there is no Motion, which is a control of a canvas.

```html
<script type="module">
  import { defineElement } from 'https://cdn.jsdelivr.net/npm/tritone@0.11.0/dist/tritone.js'
  defineElement()
</script>

<tritone-diagram model="flat">
trail Launch the paid plan
milestone research[Research]
milestone billing[Billing]
milestone launch[Launch]
</tritone-diagram>
```

**The API**, for the player as a canvas, or for the picture as a file. In the [API](api.md#options) a step is
counted from 0, so 0 is the start and 2 the second milestone.

```js
import { hasSteps, mount, render } from 'tritone'

// the player as a canvas, in an element that has a height: it opens on the milestone marked `now`
const trail = await mount(element, text, { canvas: true })
if (hasSteps(trail)) {
  trail.show(2) // the second milestone
  trail.next() // the third, as Next: at the last station it does nothing
  trail.titles // ['Start', the title of each milestone, then 'Goal' where the trail has a goal]
}

// the same trail flat, from its start: mounting again replaces what was there
await mount(element, text, { canvas: true, model: 'flat', step: 0 })

// the picture: the whole way in a loop, or one station, still
const { svg } = await render(text)
const still = await render(text, { step: 2, model: 'flat' })
```

To open the player as slides, give the element the class of [Motion](embedding.md#motion), `tritone-motion`,
before the trail is mounted in it. A page with controls of its own draws them from the handle, as for a story:
[what each diagram offers](controls.md#what-each-diagram-offers) says what a trail has, and
[your own controls](controls.md) builds them in JavaScript and in every [framework](frameworks.md).

## A trail for each use

Four whole trails to start from. Each is within [what one trail holds](#what-one-trail-holds), and each leans on
other lines of the language.

### A product roadmap

Three quarters, each a phase in its colour, and one number followed from the first milestone to the last.

```tritone
trail The mobile app, quarter by quarter
subtitle What ships each quarter, and the share of our users it brings to the app.
start Web only: 12,000 weekly users
goal Half of the weekly users on the app

phase q1[Q1] in sky
  milestone ios(phone)[iOS beta]
    by February
    - Sign in, the feed, notifications
    set On the app = 2%
  milestone android(phone)[Android beta]
    by March
    - The same three screens
    set On the app = 5%
end

phase q2[Q2] in lilac
  milestone offline(storage)[Offline mode]
    by May
    - Read and write ==with no network==
    risk A sync conflict loses a draft
    set On the app = 15%
    now
  milestone stores(store)[In both stores]
    by June
    tag Launch
    - Both reviews passed, a page in each store
    set On the app = 25%
    set Rating = 4.5
end

phase q3[Q3] in coral
  milestone push(mail)[Push that brings people back]
    by September
    - Three notifications, each ==tested against none==
    set On the app = 50%
end
```

- A phase for each quarter gives every card its quarter as a badge, and the road its three colours.
- `set On the app` is written under every milestone, so the one number that matters is read along the whole way.
- `now` is under the milestone the team works on: the player opens there, with the road walked as far as it.

### A migration, told flat

Five moves out of a data centre, with what could stop them. It is drawn flat: a migration is read in a
document, card by card, more often than it is shown to a room.

```tritone flat
trail Leave the data centre
subtitle Five moves to the cloud, each with what could stop it.
start Forty servers in a room we rent
goal The room is handed back in December

milestone list(document)[List what runs] in sky
  by February
  - Every service, who owns it, what it talks to
  risk A service ==nobody owns==
  owner Platform

milestone link(router)[Join the two networks] in sky
  by April
  - A private line, the same addresses on both sides
  risk The line takes ==twelve weeks== to arrive

milestone stateless(container)[Move what keeps no data] in sky
  by June
  tag 31 services
  - Web, APIs and workers, a tenth of the traffic first
  now

milestone data(database)[Move the databases] in coral
  by September
  tag One weekend
  - Copy, check, switch, keep the old one for a week
  risk A copy that is ==a day behind== at the switch
  owner Data

milestone off(check)[Switch the room off] in sky
  by November
  - Thirty days with nothing running there
  risk One ==forgotten job== that still runs at night
```

- No phase, and a colour written on every milestone: `sky` for four of the moves, and `coral` for the one the
  plan turns on. Colour says one thing here, where the danger is.
- A `risk` under four of the five, each with the words to keep marked: flat, every risk is on the page at once.
- A `tag` says the size of a move, 31 services, one weekend, where `by` says when.

### The first 90 days of a new hire

A plan for one person, handed over on the first day: who is beside them at each step, and what is expected.

```tritone
trail Your first 90 days in support
subtitle What we expect of you, and who is beside you at each step.
start Day one: a laptop and a buddy
goal A queue of your own

phase learn[Days 1 to 30] in sky
  milestone shadow(laptop)[Set up and shadow]
    by week 1
    tag With your buddy
    - Your accounts, the help desk, the product
    - Sit in on twenty conversations
    owner Ana Ruiz
  milestone first(mail)[Answer your first tickets]
    by week 3
    tag Reviewed
    - Ten tickets, each read by your buddy before it is sent
    owner You
    say Nobody expects speed in the first month. We expect questions.
end

phase alone[Days 31 to 60] in mint
  milestone solo(user)[Answer alone]
    by week 6
    tag Not reviewed
    - A full day of tickets, with nobody reading over them
    risk A hard refund on your first day alone
    owner You
  milestone calls(phone)[Take the phone]
    by week 8
    - Two afternoons a week on the line
    owner Marco Bassi
end

phase own[Days 61 to 90] in amber
  milestone queue(crowd)[Own the billing queue]
    by week 12
    tag Yours
    - Every billing ticket comes to you first
    - Write the three answers we send most
    owner You
end
```

- An `owner` under every milestone: the disc on each card says at a glance whose turn it is.
- A `tag` says how the work is done, with a buddy, reviewed, alone, and the phases say the month.
- No `now`: the player opens on the start, which is where a newcomer is.

### A house renovation

Nothing in a trail is about software. A kitchen, with the trades as owners and the money spent as its number:

```tritone
trail The new kitchen, before Christmas
start A kitchen from 1984, and 18,000 to spend
goal Christmas dinner cooked in the new kitchen

milestone plans(document)[Agree the plans]
  by 15 September
  - Drawings, a quote, a date to start
  owner Us

milestone permit(government)[Get the permit]
  by 10 October
  tag Town hall
  - Only for the wall that comes down
  risk ==Six weeks more== if they ask for an engineer
  owner Architect

milestone strip(truck)[Strip the old kitchen]
  by 20 October
  tag 3 days
  - Units, tiles, the wall, a skip in the drive
  set Spent = 3,500
  owner Builder
  now

milestone firstfix[Pipes and wires]
  by 5 November
  tag Plumber
  tag Electrician
  - Water and waste to the island, twelve sockets
  set Spent = 7,000
  owner Builder

milestone units(package)[Fit the units]
  by 28 November
  - Units, the worktop, the oven, the hob
  risk The worktop is cut ==three weeks== after it is measured
  set Spent = 15,500
  owner Fitter

milestone paint(home)[Paint and move back in]
  by 15 December
  - Two coats, the shelves, every box unpacked
  set Spent = 17,200
  owner Us
```

- The kinds are those of a story, and many are not software: a `document`, a `truck`, a `package`, a `home`.
  `government` is another name of `bank`, a front of columns. `firstfix` has no kind, and is a `check`.
- `by` is words: a day here, a week or a month in the trails above. Nothing is drawn to scale.
- Two `tag` lines on one card, for the two trades that work that week.

## What one trail holds

| | Reads best | At most |
| --- | --- | --- |
| Milestones | Up to 7 | 12 |
| Items on a card | 2 or 3 | 4 |

Past 12 milestones a reader loses the way: keep the ones that decide it, or tell each phase as a trail of its own.
`advise` of `tritone/advise` says so of a trail, and of a card with more than 4 items.

A card with every part is a slide to stop at, not one to read at a glance: under Motion the camera shows it
whole, so the more it holds the smaller it is written. Keep the full cards for the milestones the talk turns on.

### A trail at its fullest

Eighteen months of a company in four phases and twelve milestones, each with its tags, what it takes and who carries
it, most with a risk and their numbers, and the words to keep marked all along. It is as much as one trail holds. On
most stages it opens as [a map](#from-far-a-map): play it with Motion on, or zoom in on a card, then see it flat,
where it folds into rows.

```tritone
trail From a prototype to a Series A
subtitle Eighteen months in four phases: what each milestone takes, who carries it and what could stop it

start Two founders, a prototype, nine months of runway
goal Series A signed: $12M and 100 paying customers

phase discover[Discover] in sky
  milestone problem[Problem interviews](user)
    by Jan 2027
    tag Research
    tag 6 weeks
    - Talk to ==40 operations leads== in logistics
    - Rank the five pains they would pay to end
    - Write the thesis on one page
    risk We hear what we ==want to hear==
    set Interviews = 40
    owner Maya Chen
    say We start with no code. ==Forty conversations== decide what we build, and the thesis has to fit on one page.
  milestone prototype[Clickable prototype](laptop)
    by Feb 2027
    tag Design
    - Three flows and no back end
    - Test it with ==8 of the 40== leads
    - Drop the flow nobody finishes
    owner Leo Park
    say A prototype is a question, not a product. We keep the two flows people finish ==without help==.
  milestone partners[Design partners](team)
    by Mar 2027
    tag Sales
    tag Letters of intent
    - ==5 letters of intent==, each with a named sponsor
    - A shared channel with every partner
    risk A sponsor leaves before we ship
    set Design partners = 5
    owner Maya Chen
    say Five companies put their name on it before we write the engine. That is the ==first proof== anyone outside believes.
end

phase build[Build] in lilac
  milestone alpha[Alpha](server)
    by May 2027
    tag Engineering
    tag P0
    - The routing engine on ==real partner data==
    - Imports from the two systems they all use
    - Nightly runs and a report by mail
    risk Their data is ==dirtier== than the samples
    set Routes a night = 1,200
    owner Sam Okoro
    say The alpha runs at night and mails a report. Nobody logs in yet: we learn from ==what it gets wrong==.
  milestone security[Security review](lock)
    by Jun 2027
    tag Compliance
    - A pen test by an outside firm
    - Single sign-on and an audit log
    - SOC 2 Type I ==under way==
    risk A finding blocks the beta
    owner Priya Nair
    say Logistics buyers ask for the security review before the demo. We do it ==before they ask==.
  milestone beta[Private beta](crowd)
    by Jul 2027
    tag Invite only
    tag 5 partners
    - Every partner live on ==one depot==
    - A weekly review with each sponsor
    - The fix list frozen two weeks before launch
    set Weekly active teams = 5
    set Routes a night = 9,000
    owner Sam Okoro
    say This is where we are today. One depot each, a review every week, and ==9,000 routes a night==.
    now
end

phase launch[Launch] in coral
  milestone pricing[Pricing](money)
    by Aug 2027
    tag Revenue
    - A price per ==route planned==, not per seat
    - Convert 4 of the 5 partners to paid
    risk Finance teams expect a price per seat
    set Paying customers = 4
    set ARR = $180k
    owner Maya Chen
    say We charge for what the customer saves, a planned route. ==Four of five== partners paying is the bar.
  milestone ga[General availability](browser)
    by Sep 2027
    tag Marketing
    tag Launch week
    - Self-serve signup, ==live in a day==
    - Two case studies with numbers
    - A launch post, a webinar, the partner quotes
    risk Onboarding still needs an engineer
    set Paying customers = 15
    set ARR = $520k
    owner Leo Park
    say Launch week is one promise: a new customer is ==live in a day==, with no engineer of ours in the room.
  milestone support[Support at scale](mail)
    by Oct 2027
    tag Operations
    - An answer in ==under 2 hours==, in working hours
    - Docs for the ten questions asked most
    - A status page and an on-call rota
    set Paying customers = 28
    owner Priya Nair
    say Growth breaks support first. We write the ten answers down ==before== the hundredth ticket.
end

phase scale[Scale] in mint
  milestone team[The first ten hires](company)
    by Dec 2027
    tag People
    - 4 engineers, 3 in sales, 2 in success, 1 in finance
    - A ==written== way of working before the tenth
    risk Hiring ahead of revenue
    set Team = 12
    set ARR = $900k
    owner Maya Chen
    say Ten hires double the company. The way we work is ==written down== before the tenth signs.
  milestone repeatable[Repeatable sales](chart)
    by Mar 2028
    tag Sales
    tag Playbook
    - ==3 reps at quota== two quarters running
    - Payback under 12 months
    - Churn under 1% a month
    risk One big logo hides weak numbers
    set Paying customers = 70
    set ARR = $2.1M
    owner Leo Park
    say Investors buy a machine, not a founder who sells. ==Three reps at quota== is the machine.
  milestone round[Series A](bank)
    by Jun 2028
    tag Fundraising
    - The data room ready ==a quarter early==
    - 30 partners met, 3 term sheets
    - Closed in six weeks
    risk The market turns before we close
    set Paying customers = 100
    set ARR = $3.2M
    owner Maya Chen
    say We raise when the numbers speak for themselves: ==100 customers==, $3.2M of recurring revenue, and a quarter of runway to spare.
end
```

## Mistakes

A mistake is said with its line, as in a story:

| The text says | The answer |
| --- | --- |
| A line that is no statement | `cannot read "…". A line of a trail starts with one of: subtitle, start, goal, phase, end, milestone, -, tag, by, owner, risk, say, set, now` |
| A statement with a capital | `"Milestone" is written in lower case: milestone beta` |
| A message, as a story has | `cannot read "…". A trail has no messages: its milestones follow one another as they are written` |
| A milestone or a phase that is not written as one, as a title with no brackets | `write a milestone as: milestone <id>[Title](kind) icon <name> in <colour>` |
| The same id twice, for two milestones, two phases or one of each | `"beta" is declared twice` |
| A kind before the title and another after it | `"beta" has two kinds: write one, like beta[Private beta](crowd)` |
| `by`, `-`, `tag`, `owner`, `risk`, `say`, `set` or `now` before the first milestone, or right after `phase`, `end` or `goal` | `"owner" says something of a milestone: write a milestone before it` |
| `by`, `-`, `tag`, `owner`, `risk`, `say`, `start` or `goal` with nothing after it | `by needs a text: by <when it is due>` |
| A metric with no `=` | `write a metric as: set <name> = <value>` |
| A colour that is none | `"pink" is not a colour. Write one of: sky, amber, lilac, mint, coral, sand` |
| A phase that is never closed | `the phase "build" is never closed. Close it with: end` |
| A phase opened in another | `close the phase "build" before the next one: a phase is not in a phase` |
| `end` where no phase is open | `"end" closes a phase, and none is open` |
| `now` under two milestones | `the team is at one milestone, and it is already at "beta"` |
| Two starts, two goals, two `by` or two owners | `the trail has a goal already: a trail goes to one` |

## How a trail is drawn

For a reader who wants to know what is on the drawing, and how large.

**Floor** is a road on the floor of a story, and reads from left to right. The road is a slab that winds along the
lines of the floor, far and near in turn, with a plaza at each station. The shape of a station stands behind its
plaza. Its card is a sign with a tip towards the station, over the shape of a far station and before the plaza of a
near one, with the number of the milestone on a disc at its corner and its title on a tinted tab. Each stretch of
road takes the colour of the station it reaches. The goal carries the last milestone's colour. A broken line runs
down the middle of the road, with two arrows in the middle of each stretch that say which way it goes, and is
whole as far as the way has been walked. A pool of light in the colour of the station lies on the floor where the
way has got to, in a chart too.

The floor has air. A card is 336 units wide, its words 288 with 24 around them, a line of what it takes is written 17
units tall and its title 25. The stations are 346 apart, further than a card is wide: each card has a stretch of the
road to itself, with a whole card of floor between two cards on one side of the road, and the tip of a card stops
30 short of the shape or the plaza it points at. A card of a chart is 248 wide, with 120 between two columns and
136 from the longest card of a row to the next row.

**Flat** uses a dotted line that folds around the outside of rows of up to four stations. Each coloured circle has
its text under it, beside a thin rule as long as the card. The height of the tallest callout determines where the
next row begins. In a player with a stage narrower than 520 pixels, the stations form one vertical column. A narrow
canvas frames the current leg when changing steps, and the start alone at the first step, where nothing walks.
**Show the whole diagram** fits the entire column.

## Limits

- **One way.** A trail has no fork and no way back: a milestone follows the one before it. Two ways to a goal are
  two trails.
- **No dates to scale.** `by` is words on a card. The distance between two stations says nothing of the time
  between them.
- **Stations are not dragged.** A trail places its stations itself, and nothing a reader moves is written back to
  the text.
- **A wide floor.** Each new station extends the drawing to the right, 346 units a station. Long trails need more
  width in a slide. The flat chart fits the same milestones into several rows.
- **Far is a canvas's word.** A player that is no canvas, a figure in a page, never says its stage is far, and
  writes every card at any width, as an image does. A chart has no signs: its cards stay.
- **An image draws so much.** The cards of a picture say up to 480 rows over the whole trail, a row for each item,
  sentence, tag, risk and metric. Past that the picture is the mistake, as for a story with
  [more than an image draws](embedding.md#3-markdown-image).
- **An icon needs a pack.** Where no pack the page registered has its name, an icon is not drawn: see
  [the shape of a station](#the-shape-of-a-station).
- **Words are measured, not read.** A card breaks its lines and sizes its badges and the strokes of its marker by
  the widths of the letters of Arial, which a drawing cannot ask a browser for. A line with marked words is
  written exactly that long, so the stroke is under its words in any font. A script with no width in the table,
  an emoji among them, is counted as a wide letter.

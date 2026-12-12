# Trails

A trail is the way to a goal, milestone by milestone: where a team is, where it wants to be, and what stands
between the two. It is drawn as a road that winds across the floor, with a station for each milestone and a card
beside it that says when it is due, what it takes, who carries it and what could stop it. Use it for a roadmap, a
launch plan, a migration, an onboarding: whenever the question is *what comes next, and how far are we*.

A text is a trail when its first word is `trail`.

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

Each station is a step of the player, the start first: **Next** walks the road to the next station, and the words
of that milestone are shown with the scene, as the narration of a [story](language.md) is. With Motion on, a trail
is a talk: each step is [a slide](#a-trail-as-slides), and the road is what joins one to the next.

## The statements

| Statement | Says |
| --- | --- |
| `trail <title>` | The first line: the title of the trail |
| `subtitle <text>` | A line under the title |
| `start <text>` | Where the way starts: the first station, a house, and the first step of the player. A trail with none starts at a station named Start |
| `goal <text>` | Where the way ends: the last station, a flag. Reaching it is the last step. A trail goes to one goal |
| `milestone <id>[Title]` | A station of the road, and a step of the player. The lines under it, up to the next milestone, say more of it |
| `by <when>` | When the milestone is due, in your own words: `by March`, `by Q3`, `by the 12th` |
| `- <item>` | Something the milestone takes: a line of its card |
| `tag <text>` | A word or two on its card, under the title: a team, a size, a priority. As many as it needs, a line each |
| `owner <who>` | Who carries it |
| `risk <text>` | What could stop it |
| `say <text>` | A sentence of narration, shown with the scene at its step |
| `set <metric> = <value>` | A number the reader follows from milestone to milestone: a chip on the card of the milestone. A trail has no metrics beside its scene, as a story has: its cards say them |
| `now` | Alone on its line, under a milestone: the team is here. The player opens on that step, and on the start where no milestone has it |
| `phase <id>[Title] in <colour>` … `end` | The milestones between the two lines belong to a phase: they carry its name and share its colour |
| `%% <text>` | A comment, to the end of the line |

An id is made of letters, digits, `_` and `-`, and names its milestone or its phase once. A title is whatever is
between the brackets; with none, the id is the title.

Words between two `==` are **marked**, as with a marker: `- Interview ==20 teams== that pay for a rival`. Mark the
number or the two words a listener should keep, in an item, a risk or a sentence of `say`. It is the same sign as
in [a story](language.md#marked-words), with the same rules. A title, a tag, a date, a metric and an owner are
not marked: there the signs are written as they are.

## Milestones

Each milestone has its number: on its stop in a chart, on the corner of its card on the floor. Add a
[kind](language.md#kinds) before or after its title to say the shape of its station. On the floor the shape stands
by the road, as large as an actor of a story; in a chart it is a small picture beside the title. A milestone with
no kind is a `check`. A milestone can also wear an [icon](language.md#icons) and take a colour of its own.

```text
milestone billing(money)[Billing]
milestone beta[Private beta](crowd)
milestone deploy(server)[First deploy] icon aws in mint
milestone audit[Security audit] icon shield
```

With an icon alone, the icon is the picture of the milestone: on the floor it stands on a plinth, as the icon of an
actor does. With both a kind and an icon, the icon is a badge on the shape. A milestone inherits its phase colour
unless it names its own. The available colours are `sky`, `amber`, `lilac`, `mint`, `coral` and `sand`.

A card reads from the top, and what is not a sentence is a badge:

| Part | Drawn as |
| --- | --- |
| Its phase, when it is due, and `now` | Three badges over the title: the phase in its colour, the date in an outline, and **NOW** on the ink for the milestone the team is at |
| Its title | The largest line of the card. On the floor it stands on a tinted tab |
| Each `tag` | A grey pill under the title, in the order they are written |
| What it takes | A bullet each, up to two lines. An ellipsis marks a longer item |
| A risk | After a coral badge, **RISK**, up to three lines |
| Each metric it sets | A chip in its colour: the number of the slide |
| Who carries it | After a disc with their initials |

The number of a milestone stands in a ring that closes as the way goes on: a third of it at the fourth milestone
of twelve, whole at the last. Marked words have the stroke of a marker under them, on every line they reach.

## Phases

A phase groups consecutive milestones under a name, such as a quarter or a stage of the work.
The name travels with each milestone so that a single station keeps its context when the camera moves in.
A milestone may stand outside a phase.

## How a trail is drawn

**Floor** is a road on the floor of a story, and reads from left to right. The road is a slab that winds along the
lines of the floor, far and near in turn, with a plaza at each station. The shape of a station stands behind its
plaza. Its card is a sign with a tip towards the station, over the shape of a far station and before the plaza of a
near one, with the number of the milestone on a disc at its corner and its title on a tinted tab. Each stretch of
road takes the colour of the station it reaches. The goal carries the last milestone’s colour. A broken line runs
down the middle of the road, with two arrows in the middle of each stretch that say which way it goes, and is
whole as far as the way has been walked. A pool of light in the colour of the station lies on the floor where the
way has got to, in a chart too.

The floor has air. A card is 288 units wide with 24 around its words, a line of what it takes is written 17 units
tall and its title 25. Two stations on one side of the road are 508 apart, so their cards have half a card between
them, and the tip of a card stops 30 short of the shape or the plaza it points at. A card of a chart is 248 wide.

### From far, a map

A long trail with every card written is a wall of text on a stage that shows it whole: in a scene 600 pixels wide
a way of twelve milestones has its lines under 3 pixels tall. So a canvas shows a trail the way a map is read. Where a
line of a card would be under 5.5 pixels the stage is far, and each station shows its **sign** in place of its
card: the number of the milestone on a disc in its colour, and its title in large letters. What is left is what a
reader looks for first: the road, the way it goes, the steps and their names, and where the team is.

Zoom in, with the wheel, two fingers or the buttons, and the cards come back as soon as they are a size to read;
turn Motion on, and each slide is a card, close. The way of four milestones above is far under 569 pixels, and the
one [at its fullest](#a-trail-at-its-fullest) under 1226. An image is never far: it has every card.

**Flat** uses a dotted line that folds around the outside of rows of up to four stations. Each coloured
circle leads down to its text along a short rule. The height of the tallest callout determines where the
next row begins. In a player with a stage narrower than 520 pixels, the stations form one vertical column.
A narrow canvas frames the current leg when changing steps, and the start alone at the first step, where nothing
walks. **Show the whole diagram** fits the entire column.

```tritone flat
trail Move the shop to the new platform
start Everything on the old servers
goal The old servers are switched off

milestone copy(database)[Copy the data]
by week 2
- Products, orders, customers
owner Data

milestone both(server)[Run both side by side]
by week 5
- Every order written to the two
risk The two disagree on stock
now

milestone switch(browser)[Send the visitors over]
by week 6
- A tenth of them, then all
```

A trail is embedded as a story is, in every way of [embedding](embedding.md): an iframe, a block of Markdown, an
image that plays by itself, the element, the API. The model `flat` is asked for as for a story, and
`highlight` paints its text.

## How a trail plays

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

## A trail as slides

Without Motion the whole way is on the stage, every card written: the view to open a talk with, and the one it
comes back to when Motion is turned off. With **Motion** on, each step is a slide, on the floor and in a chart
alike. The first slide is the start: the camera rests on its card, and nothing walks yet.

1. **Next**, or the right arrow, leaves the slide on screen: its card steps back, and the walk sets off at once.
2. The camera rides with the walk. It leaves the station as the ball does and travels down the road with it, a
   little ahead, so the ball is in sight all the way: the talk goes from one slide to the next along the road, and
   never cuts.
3. The road comes out of a mist. On the floor the road is whole and in its colours as far as the ball, and fades
   into the floor just ahead of it: no line says where the walked road ends, and the mist draws back with the
   ball, with the pool of light under it. In a chart the stretch that is walked takes its colour as it is walked.
   The stations ahead are their stops alone: what has not been said yet is not on the stage.
4. The camera is at the station a moment before the ball, and rests there, on that station alone, with the card as
   large as the stage shows it whole: on a stage of 1280 by 720 pixels the title of a card of the trail above is
   written some 37 pixels tall and a line of it 25, and those of a card with every part some 28 and 19.
5. As the walk lands the station comes, part by part, in about a second. Its plaza swells on the road. Its shape
   falls onto the floor, its shadow growing under it, and gives as it lands. Two rings spread from the plaza. The
   card opens from its tip, its number springs onto its corner as its ring closes, and its rows come one after
   the other, each rising into place: its badges, each growing from its pill, its title, as the tab is drawn
   across under it, its tags, each thing it takes, each risk, who carries it. The stroke of a marker is drawn
   across the words it marks as their line lands. A metric grows from its chip: it is the number of the slide.

The last step ends the talk. Sparks in every colour fly from where the way ends, and the camera stays on that
station, as on any slide: the card of the goal is on screen for as long as the speaker leaves it there, and
nothing draws back by itself.

**Back** plays the slide before again, and its station comes again. The cards of the stations already told stay
on the stage, lighter. Turning Motion off brings back the whole way. All of it is on the clock of the story, as
everything that moves in one is: **Pause** holds a slide as it is, half come, and **Replay** plays it again. Under
`prefers-reduced-motion` there is no Motion, and nothing moves.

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

Eighteen months of a company in four phases and twelve milestones, each with its tags, what it takes, a risk, its
numbers and who carries it, and the words to keep marked all along. It is as much as one trail holds. On most
stages it opens as [a map](#from-far-a-map): play it with Motion on, or zoom in on a card, then see it flat, where
it folds into rows.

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
| The same id twice | `"beta" is declared twice` |
| `by`, `-`, `tag`, `owner`, `risk`, `say`, `set` or `now` before the first milestone | `"owner" says something of a milestone: write a milestone before it` |
| A colour that is none | `"pink" is not a colour. Write one of: sky, amber, lilac, mint, coral, sand` |
| A phase that is never closed, or opened in another | `the phase "build" is never closed. Close it with: end` |
| `now` under two milestones | `the team is at one milestone, and it is already at "beta"` |
| Two starts, two goals, two `by` or two owners | `the trail has a goal already: a trail goes to one` |

## Limits

- **One way.** A trail has no fork and no way back: a milestone follows the one before it. Two ways to a goal are
  two trails.
- **No dates to scale.** `by` is words on a card. The distance between two stations says nothing of the time
  between them.
- **Stations are not dragged.** A trail places its stations itself, and nothing a reader moves is written back to
  the text.
- **A wide floor.** Each new station extends the drawing to the right, 254 units a station. Long trails need more
  width in a slide. The flat chart fits the same milestones into several rows.
- **Far is a canvas's word.** A player that is no canvas, a figure in a page, never says its stage is far, and
  writes every card at any width, as an image does. A chart has no signs: its cards stay.
- **An image draws so much.** The cards of a picture say up to 480 rows over the whole trail, a row for each item,
  tag, risk and metric. Past that the picture is the mistake, as for a story with
  [more than an image draws](embedding.md#3-markdown-image).
- **Words are measured, not read.** A card breaks its lines and sizes its badges and the strokes of its marker by
  the widths of the letters of Arial, which a drawing cannot ask a browser for. A line with marked words is
  written exactly that long, so the stroke is under its words in any font. A script with no width in the table,
  an emoji among them, is counted as a wide letter.

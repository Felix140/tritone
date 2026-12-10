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
  - Interview 20 teams that pay for a rival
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
  - 50 teams on the paid plan, free for a month
  set Paying teams = 50
  now
end

phase grow[Grow] in coral
  milestone launch(browser)[Launch]
  by July
  - Pricing page, launch post, a mail to the beta
  risk Churn when the free month ends
  set Paying teams = 400
end
```

Each milestone is a step of the player: **Next** walks the road to the next station, and the words and the metrics
of that milestone are shown beside the scene, as the narration of a [story](language.md) is.

## The statements

| Statement | Says |
| --- | --- |
| `trail <title>` | The first line: the title of the trail |
| `subtitle <text>` | A line under the title |
| `start <text>` | Where the way starts: the first station, a house. A trail with none starts at a station named Start |
| `goal <text>` | Where the way ends: the last station, a flag. Reaching it is the last step. A trail goes to one goal |
| `milestone <id>[Title]` | A station of the road, and a step of the player. The lines under it, up to the next milestone, say more of it |
| `by <when>` | When the milestone is due, in your own words: `by March`, `by Q3`, `by the 12th` |
| `- <item>` | Something the milestone takes: a line of its card |
| `owner <who>` | Who carries it |
| `risk <text>` | What could stop it |
| `say <text>` | A sentence of narration, shown beside the scene at its step |
| `set <metric> = <value>` | A number the reader follows from milestone to milestone |
| `now` | Alone on its line, under a milestone: the team is here. The player opens on that step |
| `phase <id>[Title] in <colour>` … `end` | The milestones between the two lines belong to a phase: they stand on one plate, in its colour |
| `%% <text>` | A comment, to the end of the line |

An id is made of letters, digits, `_` and `-`, and names its milestone or its phase once. A title is whatever is
between the brackets; with none, the id is the title.

## Milestones

A milestone is drawn as a ticked box. It can be any of the [kinds](language.md#kinds) of a story instead, written
before its title or after it, wear an [icon](language.md#icons), and take a colour of its own:

```text
milestone billing(money)[Billing]
milestone beta[Private beta](crowd)
milestone deploy(server)[First deploy] icon aws in mint
milestone audit[Security audit] icon shield
```

With an icon and no kind, the icon stands at the station on a plinth. The colours are those of a story: `sky`,
`amber`, `lilac`, `mint`, `coral`, `sand`. A milestone with no colour of its own takes the colour of its phase.

The card of a milestone has its number and its title, with when it is due beside the title where the two fit on
one line, then its items, its risks and its owner. A line of a card holds 28 characters: an item or a risk that is
longer goes on to a second line, and is cut there with an ellipsis.

## Phases

A phase groups the milestones that belong together: a quarter, a team, a stage of the work. It is a
[zone](language.md#zones) of the floor, a plate with its title, and its milestones stand on it. A phase is not
written in a phase, and a milestone may stand in none.

## How a trail is drawn

On the floor the road is a serpentine. Along a row it sways from one lane to the other, a station at each crest,
and where the row ends it turns round to the next row, further back, which is walked the other way. A row holds
four milestones. The milestones of a phase stay on one plate, so a phase that does not fit in what is left of a
row starts the next one.

The road is on the floor from the first frame, as a band, and its broken middle line is drawn as far as the trail
has been walked. Every station is in sight from the start: the ones the walk has not reached yet stand back, faint,
and each comes forward at its step. A card stands beside its station, clear of the road, of the shapes and of the
other cards.

Asked for flat, a trail is the same road seen from straight above: it sways down the drawing, one station under
the other, with the cards in a column to its right. This is the view for a narrow column and for a phone.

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

- A step for each milestone, in the order they are written, and one more for the goal.
- At a step, a dot walks the road from the station before to the station of the milestone, and the line of the
  road it has walked stays.
- The player opens on the milestone marked `now`, unless the page asks for a step. A picture, with no step,
  plays the whole way in a loop.
- [Motion](embedding.md#motion), [a film](embedding.md#a-film) and the keys are those of a story.

## What one trail holds

| | Reads best | At most |
| --- | --- | --- |
| Milestones | Up to 7 | 12 |
| Items on a card | 2 or 3 | 4 |

Past 12 milestones a reader loses the way: keep the ones that decide it, or tell each phase as a trail of its own.
`advise` of `tritone/advise` says so of a trail, and of a card with more than 4 items.

## Mistakes

A mistake is said with its line, as in a story:

| The text says | The answer |
| --- | --- |
| A line that is no statement | `cannot read "…"` |
| The same id twice | `"beta" is declared twice` |
| `by`, `-`, `owner`, `risk`, `say`, `set` or `now` before the first milestone | `"owner" says something of a milestone: write a milestone before it` |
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
- **A long phase.** A phase of more than four milestones takes more than one row, and its plate is as wide as its
  rows.
- **The walker is the dot of a message**, in the colour of the theme and not in that of its milestone, and a trail
  shows no legend.
- **A small canvas.** The cards are written as large as the room between the stations allows: in a narrow canvas
  on the floor they are small, and the flat view reads better there.

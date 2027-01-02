/**
 * What each piece of the library weighs, held to a budget. The library is what other people put in their pages, so
 * a page must pay for what it shows and nothing else: one of stories fetches no graph code, and a graph fetches
 * the pipeline and its own model, as a pack of icons is fetched by a page whose text names one. A piece that grows
 * past its budget fails here: make it lighter, or write its new weight below and say why in the pull request. The
 * same numbers are in `ARCHITECTURE.md`, `docs/api.md`, `docs/icons.md` and the README, to a tenth of a kB, and the
 * last test holds them there. So a piece built at another tenth than its number fails here too, inside its budget as
 * past it: its number is written again in the change that moves it, and no page is left behind.
 */
import { expect, test } from 'bun:test'

// Bytes: each file built as an entry of its own, minified, then compressed with gzip at level 9. Measured on
// 2026-11-26 with Bun 1.3.9, the pipeline a day later, `index.ts`, `advise.ts` and `server.ts` again on 2026-11-28,
// once the library was laid out by stage, and with `highlight.ts` on 2026-11-30, once a story could have zones, as
// the pipeline and `planes` were once a graph kept its groups in groups, the four again that day, once an actor and
// a zone could wear an icon, and `index.ts`, `server.ts` and the pipeline once more, once a node of a graph view
// could, and the packs of the kit that day too, with `index.ts` and `server.ts`, once a pack's other names were read,
// and those two once more, once a zone came on the stage with its first actor, and once more, with the flat view, once
// a story could be drawn flat, the four of stories once a message could go to a zone, once more once a story
// could give the arrows of its legend words of its own, and once more, with the flat view, once a story could name
// what travels in it, with a sign of its own, and `server.ts` on 2026-12-01, once an image could be the flat view,
// and once it gave the icons a story names as packs, and those two and the flat view on 2026-12-02, once a story was
// worked out once and each step drawn over it, and those two again that day, once an address could be packed, and
// `server.ts` once more, once an image could be of a diagram kept sealed, and `index.ts` on 2026-12-03, once Motion lit
// who plays in the round on the clock, and the four of stories with the flat view that day, once a story could have
// flows, and `index.ts` and the pipeline once more, once Mermaid text could be drawn flat, as the map of stories, and
// `index.ts` on 2026-12-04, once a film could be only to watch, held by its page, and `index.ts`, `server.ts` and the
// pipeline that day, once a map streamed along every link, and `index.ts`, `server.ts` and the flat view once more,
// once a shape was a solid thing, with round edges, a line of light and a soft shadow, and the kinds were 40, and
// `index.ts`, `server.ts` and the pipeline on 2026-12-07, once the line of a message grew from its tail, and
// `index.ts` and `server.ts` that day, once a message set off slowly and slowed down to land, and those two on
// 2026-12-08, once a label came on the clock and the player glided what is said again, and those two on 2026-12-22,
// once a route turned in a curve and shared its line into an actor, and a label stood beside its line, with the flat
// view and the trail that day.
// A model is weighed with the helpers it shares with other models, and the pipeline with the 3 kB it shares with a page
// of stories, the canvas for the most part, the notes of a text and the drawing of an icon, so a page fetches a little
// less than the sum.
const measured: Record<string, number> = {
  // the entry points of the package
  // a page of stories: the story diagram with its 40 kinds of actor, and of a graph only the names of its models.
  // 16458 before a label looked for a place that hides no shape, which the image endpoint draws with too; 16922
  // before the canvas wrote its view once a frame, glided when let go and eased to where a button sends it; 17438
  // before a label of a canvas held its size on the screen, which the image endpoint carries the layout of; 17858
  // before a name made room for the shape beside it; 17942 before a label far from its route had a line to it,
  // which an image draws too; 18365 before the slots, the grooves and the keys of five kinds were faces of them;
  // 18502 before Motion and its camera, the scene alone, actors that grow into their place, and a route that is
  // searched for, so that it passes over no actor, which the image endpoint draws with too; 20687 before that
  // camera went with a message along its route, on a clock with more seconds in it; 20838 before messages that
  // play together, the two ways out of a condition, what springs up over an actor, the controls in a corner of
  // the player and the band of Motion on Back and Next; 21923 before a story could play on by itself, as a film;
  // 22077 before the band of Motion was a line around a control that fills it under a pointer or once pressed;
  // 22263 before one button ran a step, the two that zoom stood at the edge of the player on the line of Back and
  // Next, the button that puts the actors back came once one was dragged and Escape gave the words back; 22539
  // before the library was laid out by stage, with the kinds of actor in five families; 22615 before zones: two
  // statements, a plate on the floor around the actors of each with its title, and the room they take on a staircase;
  // 24160 before icons: the packs of a page by name, the clause, and an icon on a card, on a badge and in a title;
  // 25222 before a graph view found the icons its text names, and the drawing of an icon was shared with it; 25392
  // before a pack's other names, its `aliases`, were read; 25426 before a zone came on the stage with its first actor,
  // which the image endpoint draws too, and grew into its place, or shrank, between two steps; 25922 before a story
  // could be drawn flat: the way to fetch the flat view, the tools it is handed, and the clock and the labels of a
  // story taken out of its drawing, for both drawings to read; 26567 before a message could go to a zone: what the
  // parser refuses of one, a route searched from the edge of a plate, the plate and the title that answer on the
  // clock, a zone that comes with the first message to it, and what the camera holds of one; 27507 before the legend
  // said what an arrow does, and a story could give an arrow words of its own: the statement, and the player's words;
  // 27781 before a story could name what travels in it: the entries of its legend, what a message carries, the sign
  // that runs along a route for each, a legend that says what travels at each step, and their mistakes; 28577 before
  // routes stood side by side where they share a line, a view showed every link at once, with its control in the
  // player, and a drawing could say how a route is searched and where it ends; 29757 before a pointer that hovers
  // lit an actor and its links, which a drawing hands its player the routes for, the camera of Motion held both ends
  // of every message of a round and turned from one round to the next, the labels of a canvas stopped growing
  // beside the drawing once the reader zooms out of it, and what runs along a route passed under every label, whose
  // patch is sheer for the seconds a dot is under it, which an image draws too; 31656 before a story was worked out
  // once and each step drawn over it, which the player keeps from one step to the next; 31943 before an address could
  // be packed: `pack` and `unpack`; 32311 before a diagram too long for its link could be sealed, `seal` and `unseal`;
  // 32814 before a canvas wrote the labels of a floor as large as its names still stand by their shapes, the row of a
  // story of more steps than it has room for was in groups, and Motion lit who plays in the round on the clock, which
  // the drawing says round by round, and its camera went ahead of a long message to who gets it; 33876 before a story
  // could have flows: the statement, a stage of its own for each flow or the whole map with the flow lit, the dims and
  // the ring the flat view had alone and now shares with the floor, and in the player the control that chooses a flow,
  // its list, the row of a flow and its count; 35754 before Mermaid text could be drawn flat, as the map of stories: a
  // node a press, Enter or Space picks, the side it is handed, which says the node's links, and a drag on the map
  // 36565 before a map distinguished a drag from a press and returned keyboard focus to the selected node; 36631
  // before a film could be only to watch: a player with no control, which its page holds and lets play on; 36709
  // before a map streamed along every link: what runs along a route as dashes of no length, and their rules; 36959
  // before a box had round upright edges, a shape a line of light on the edges that face the reader and a shadow
  // that fades, and nine kinds more were drawn, a crowd among them; 38376 before a stream had the colour of where it
  // comes from, the way back of a link stood beside the way there in a colour of its own, a pointer lit a link by its
  // line, and the row of steps under a canvas stopped at a width of its own; 38501 before the line of a message grew
  // from its tail under what runs along it and went into its tip at the next step, the links of a map were dashes
  // that go the way they go, with dots along those of the node lit, and two controls had new signs; 39037 before a
  // message set off slowly and slowed down to land, the line under it on the same curve, which the labels it passes
  // under and the camera that goes with it read too; 39120 before the label of a message and a note came on the
  // clock, and in the player a label the next step shows again glided to its new place, one that comes or goes faded,
  // and the words beside the scene and a metric that changes came in
  // 41170 before the ribbon and callouts moved to the trail pipeline; 40649 before the defs of the floor and the
  // curve of a dot were handed to a trail, its step was written again, whole, when Motion is turned off, and a camera
  // could ride with a step
  // 40097 before a trail was drawn with the parts of a story: the card of a station, the band of its road, and a
  // route that goes the way it is given; 40750 before words could be marked, in a label and a note, with a box under
  // them, and in the words beside the scene, where the player writes a `<mark>`; 41335 before the stage of a trail
  // was far where its cards are too small to read, and showed the sign of each station; 41417 before a line that is
  // not read said what it shows of its mistake: an arrow the language does not have, a message or an actor half written;
  // 41800 before a sequence diagram of Mermaid was handed to the drawing and the player of stories
  // 41918 before a message took the colour of its sender, or of the entry it carries, on its line, its tip, what runs
  // along it and its label, and a return or an `else` an open sign, which the legend shows too
  // 42499 before the player reserved room for each metric and put the legend beside the scene
  // 42686 before a moved node whose numbers are not numbers was a mistake of its text, said on its line, and a place
  // that is none was one `arrange` refuses to write; 42944 before the place of a node with a colon in its name was no
  // note of the name before its colon; 42987 before a model was refused a name the line of a move cannot end with,
  // when it is registered, and a name with dots in it was read
  // 43133 before a later mount on the same element took precedence while a diagram loaded
  // 43202 before a story or map was drawn before its player took the element
  // 43207 before the layouts reserved written cells for actors
  // 43516 before a film needed at least one step to start
  // 43535 before players followed changes in the preference for less motion
  // 43766 before an SVG on its own held the last frame for a reader who asked for less motion
  // 43916 before a handle said what it can do, and the checks a page asks it with: `isHandle`, `hasSteps`, `hasSelection`;
  // 44085 before a page could let a diagram go with `destroy`, which leaves the element as the page had it, and every
  // command of a handle let go or replaced did nothing
  // 44363 before a page could follow a player, with `subscribe` and `getSnapshot` of its handle; 44752 before it could
  // go a step with `previous` and `next`, play one again with `replay` and read the `titles` and the `flows`; 44887
  // before it could run a step with `play`, `pause` and `stop`; 44949 before a page could zoom and fit a canvas with
  // `zoomIn`, `zoomOut` and `fit`, and tell one with `hasCanvas`; 45076 before a page could set Motion, the scene alone
  // and every link at once with `setMotion`, `setBare` and `setLinks`, and tell what a player offers with `hasChoices`;
  // 45320 before a page could select a node of the map of a graph, and follow the node selected there; 45379 before a
  // page could put back the actors a reader dragged with `resetPositions`, follow `canResetPositions` and tell the
  // players that may with `hasPositions`; 45470 before `<tritone-diagram>` drew a text a framework writes in it late
  // or again, on the step and the view it was, and let its player go once it left the page, `run()` let go the
  // diagrams whose element left the page, and `mount` said it was handed no element; 46157 before the two left
  // a diagram the page mounted there to the page, 46178 before the element waited for the whole of a text that streams in;
  // 46271 before a turn of a route was a curve of its path and every tip one size, a route went around a zone neither
  // of its ends is in and shared its line into an actor, the label of a message stood beside the lines of its step and
  // said once what several messages bring one actor, and an actor that is dragged followed the pointer and eased in;
  // 48238 before the tip of a route gave its place to what lands on it, and a plate was as large as who is on the
  // stage and grew between two steps; 49744 before a line said the room it has for the routes along it and a drawing
  // how wide they ask a row to be, a canvas told a map the size its screen asks for, and a drawing said it is a map;
  // 50102 before the frame of the floor held the titles of every flow, a pause held a plate that grows, the name of a
  // dragged actor stayed with its shape and no tip showed under the message that leaves the end of its line; 50295
  // before a diagram that plays had a film: `film`, a drawing held at a second, which says whose name a label is, the
  // colours of a drawing as data, and the way to fetch what directs a film, with what it is handed; 51101 before the
  // camera of Motion was never so far ahead of a long message that the message is out of the shot, and went aside
  // with what walks around the end of a row of a chart; 51199 before the camera of a player was held to what runs
  // along a route and to where the next round sets off from, which stay on its stage at every frame, on a stage that
  // shows as much more as holds messages that play together
  'index.ts': 51752,
  // 550 before `and`, `if`, `else` and `pop`, 567 before `zone` and `end`, 580 before `icon`, 590 before `legend`, 620
  // before an entry of the legend and the clause `as`, 651 before `flow`
  // 655 before the statements of a trail, 789 before `tag`
  'highlight.ts': 791,
  // the story parser, and what it says of a story too large to follow. 2960 while the parser took the names of the
  // colours from the file of the shapes, and with them the other names of every kind; 2285 before zones, when the
  // parser started to ask the layout where actors stand, to say on its line an actor placed on a zone it is not in;
  // 3594 before an actor and a zone could name an icon; 3618 before a message could go to a zone, and the parser said
  // what it refuses of one; 3813 before a story could give the arrows of its legend words of its own; 4015 before a
  // story could name what travels in it, and the parser said what it refuses of an entry and of what a message carries;
  // 4370 before it was told the model a story is drawn in, and said of a flat one what a map holds; 4504 before a story
  // could have flows, whose steps it counts flow by flow, and the parser said what it refuses of one
  // 5214 before it counted the milestones of a trail and the items of each, on its lines; 5528 before the parser
  // took the signs of marked words out of a label and a note; 5665 before a line that is not read said what it shows
  // of its mistake; 5984 before the signs of marked words were left out of what a step says
  // 5990 before the layouts reserved written cells for actors
  'advise.ts': 6128,
  // 454 with two modes: `element`, the third, writes the text itself and has to escape it
  // 531 before an image of a story or trail asked for flat kept that view; 558 before a frame and a picture were
  // named after their story or their trail, whose title it reads, and the frame of a page that says no height was
  // 16 by 10 over a least height
  'markdown-it.ts': 692,
  // 12051 before that search; 13172 before those statements, which an image draws too; 14341 before the two that
  // zoom stood at the edge of the player, and 14446 while the stylesheet of the player, which an image never shows,
  // was in one file with the drawing's and came with it; 11691 while its error picture had an escape of its own;
  // 11677 before zones, which an image draws too; 13143 before icons, which it draws with the packs of the process
  // that serves it, and 14204 while the drawing of an icon was in the file of the story renderer; 14213 before the
  // other names of a pack were read; 14252 before a zone came on the stage with its first actor; 14372 before the clock
  // and the labels of a story were taken out of its drawing, for the flat view to read them too; 14708 before a message
  // could go to a zone, which an image draws too; 15676 before a story could give the arrows of its legend words of its
  // own, which an image never shows but reads, with the parser; 15895 before a story could name what travels in it,
  // which an image draws as the sign of each entry along a route, with no legend; 16458 before an address could ask
  // for the story flat: the tools the flat view is handed, and the way to fetch it, the one file this entry fetches
  // later, which has its budget below; 16986 before `iconsOf`, the icons a story names as packs that hold nothing
  // else, for a page that may fetch none; 17140 before routes stood side by side, which an image draws too; 18027
  // before a drawing said what each round of a step holds and which line is the route of which two ends, which an
  // image never uses and its drawing works out all the same, and before a label let through what runs under it;
  // 19163 before a story was worked out once and its step drawn over it, which an image does for its one step; 19390
  // before it unpacked an address, and refused a story past what an image draws; 19838 before `handleStore`, the store
  // of the diagrams too long for their link; 20404 before an image of one of them, opened with the key of its address;
  // 20720 before a story could have flows, which an image draws: each with a stage of its own, or the whole map lit;
  // 21756 before a drawing could be asked for a stream along every link, which an image of a story never is; 21974
  // before a shape was a solid thing, with round edges, a line of light and a soft shadow, and the kinds were 40;
  // 23356 before a stream had the colour of where it comes from, which an image of a story never shows; 23458 before
  // the line of a message grew from its tail under what runs along it, which an image draws too; 23730 before a
  // message set off slowly and slowed down to land, which an image draws too; 23787 before the label of a message
  // and a note came on the clock, which an image draws too
  // 24789 before a trail image used its own projection; 23997 before the defs of the floor and the curve of a dot
  // were handed to a trail
  // 23819 before the image of a trail, with the card of a station and the band of its road; 24027 before words
  // could be marked, which an image draws too; 24385 before a line that is not read said what it shows of its mistake
  // 24833 before a message took the colour of its sender and a return an open sign, which an image draws too
  // 25266 before the layouts reserved written cells for actors
  // 25405 before a picture carried the rules for the last frame under reduced motion
  // 25488 before a turn of a route was a curve of its path and every tip one size, a route went around a zone neither
  // of its ends is in and shared its line into an actor, and the label of a message stood beside the lines of its step
  // and said once what several messages bring one actor, which an image draws too; 26727 before the tip of a route
  // gave its place to what lands on it and a plate was as large as who is on the stage; 27709 before a line said the
  // room it has for the routes along it and a drawing how wide they ask a row to be, and a drawing said it is a map;
  // 28009 before the frame of the floor held the titles of every flow; 28034 before a drawing could be held at a
  // second, for a film, which an image never is and its drawing can be all the same; 28262 before a step said the route alone of
  // each of its messages, which a camera of a page holds its stage to
  'server.ts': 28286,
  // what `index.ts` fetches the first time a story is asked flat: the layout and the drawing of the flat view. What it
  // shares with the floor, the clock, the routes, the labels and the kinds, it is handed by the page that fetched it,
  // and imports none of: this is all a page fetches for it, and a page of stories on the floor the files it did.
  // 3658 before the label of a message kept off the routes its step plays on; 3772 before a message to a zone ended on
  // the border of its rectangle, which has the ring of who takes part, under the titles written over what runs; 3972
  // before it handed what runs along a route the entries of the legend, for their signs; 3980 before a map of more
  // actors than a phone holds had cells as wide as its longest name, a grid of its own for them, a way to its drawing
  // and back that is its own, and said how large a canvas may write its labels; 4170 before such a map drew the rows
  // and the columns nobody stands on thin: a way to its drawing and back in pieces, one for each row and column, which
  // keeps whole the cells a dragged actor stood on, and a floor whose lines are drawn one by one, since no tile of it
  // repeats; 4826 before the step numbers of an actor went, every picture stood in a tile of one size, and a route
  // ended at one distance from it; 4653 before every flat story said how large its names still stand in their cells,
  // a tile took the pointer for the whole of its picture, and a camera held an actor as wide as its name; 4734
  // before a map was worked out once and each step drawn over it; 4904 before what it dims and the ring of who takes
  // part were handed to it, shared with the floor, which lights a flow on its whole map as a map does
  // 4759 before a graph could reserve saved cells when new nodes join it; 5176 before the copy under a picture left
  // out its line of light and its gloss with its marks
  // 5298 with the trail column in this projection; the trail now draws its own chart; 5200 before it handed a label
  // and a note their marked words
  // 5216 before a message on a map took the colour of its sender and the sign the floor gives it
  // 5193 before the layouts reserved written cells for actors
  // 5190 before the title of a zone moved along its edge off the lines that cross it, a map said how round its routes
  // turn and that a map for a wide screen has one line a side, and a label was handed the lines of its step
  // 5353 before an actor of a map stood on a tile with no outline, its picture larger and in the middle of it
  // 5453 before an actor of a map was a card, its name beside its picture, on dotted paper, a row nobody stands on
  // was as wide as the routes along it ask, and the title of an outer zone was written larger from far
  // 5830 before the rules of a map named its drawing by its class, the title of a zone read from far kept off the end
  // of a route, a name its two lines hold was written whole, and a press found no route again
  'diagrams/story/flat/render.ts': 5961,
  // what `index.ts` fetches the first time a film is asked for: how a film is directed, its camera from the first
  // frame to the last, the light, and the picture of a second. It is handed the camera of a step, the picture of a
  // drawing and the tools by the page that fetched it, as the flat view is, and imports none of them. 3121 before its
  // camera was held to what runs along a route, and set off in time to be where a message goes; 3438 before it was
  // held to where the next round sets off from too, and showed more where two rounds or two messages are far apart;
  // 3489 before the rules of its light were nested in a class, named after its step and 64 bits of them, where an
  // `@scope` needed no name
  'diagrams/story/film.ts': 3633,
  // what `index.ts` and the image endpoint fetch the first time a text is a trail: its parser, its layout and its
  // drawing, handed the mistake of a text, the colours and the tools of a story by who fetched them
  // 5417 before the floor of a trail was a road on the floor of a story, a slab with the shape of each station by it
  // and its card a sign, with a pool of light under what walks, and a step under Motion a slide: its road laid as it
  // is walked, its station come part by part, and sparks at the end of the way
  // 8566 before a card had badges, tags, a ring around its number and the stroke of a marker under its words, all
  // measured with the widths of Arial, which it carries, and the road of a slide came out of a mist; 9843 before
  // the arrows on the road and the sign of a station, which a stage shows from far; 10255 before a line that is not
  // read was told what a line of a trail starts with; 10447 before the labels it places as a story does kept off
  // the lines of their step; 10604 before a trail could be the pictures of a film: the card that is back as the last
  // step ends in the picture of one second, which leaves out the rule for a reader who asked for less motion
  'diagrams/trail/pipeline.ts': 10669,
  // what `index.ts` fetches later, when a text is Mermaid: the pipeline once, and the model the text is drawn in
  // 10123 before that canvas, which it is weighed with; 10606 before the labels of a canvas held their size on
  // the screen and made room for each other; 10934 before its control that shows everything was a compass; 11082
  // before the two that zoom stood in a corner of the widget, out of its side; 11177 before a group in a group was
  // kept: the sources that read it, the tile and its name, and the way to a node in its panel; 11549 before a node and
  // a group wore the icon their text gives them: the sources that read it, the icon before a label, on the floor
  // before the name of a group and in the panel, the drawing of an icon, shared with the story player, and the rule
  // that keeps the line the scene gives a polygon off those of an icon; 12409 before the map of a graph, `mapOf`, and
  // the panel of a node as a function of its own, which the player of a map is handed
  // 12932 before a map checked saved cells and gave Sankey plates their own IDs; 13176 before an edge said that it
  // goes both ways, which a map streams each way and the panel of a node says; 13269 before a group in a group had a
  // colour of its own, a link the colour of the group it leaves, and a link both ways two messages of two colours;
  // 13457 before its control that shows everything was four arrows that point out; 13514 before the source of a
  // sequence diagram, which reads its participants, its messages, its notes and its blocks into a story
  // 15106 before a moved node whose numbers are not numbers was a mistake of its text, said on its line, which a page
  // can mark; 15351 before the place of a node with a colon in its name was no note of the name before its colon;
  // 15384 before a name with dots in it was read
  // 15389 before the layouts reserved written cells for actors
  // 15391 before players followed changes in the preference for less motion
  // 15463 before a graph on its own hid its packets under reduced motion
  // 15532 before the handle of a graph in space said that a page selects its nodes; 15561 before a page could let it
  // go, with the code it shares with the story player for that, and the frame a drag waits for went with it
  // 15819 before a page could follow it, with the code it shares with the story player for that; 16081 before a page
  // could zoom and fit it with its handle, and ask for none of its buttons that do; 16142 before a page could follow the
  // node or the bar selected; 16202 before its side kept its own spacing in the page of a theme, a page could keep its
  // scroll over the canvas it is weighed with, and that canvas held what runs along a route on its stage; 16398
  // before the name of a node in a canvas was cut to the roof it lies on
  'diagrams/graph/pipeline.ts': 16513,
  // 901 before the nodes of a group in a group stood on a tile of their own, in a rectangle of the grid
  'diagrams/graph/models/planes.ts': 1376,
  'diagrams/graph/models/nodes.ts': 823,
  'diagrams/graph/models/city.ts': 881,
  'diagrams/graph/models/tree.ts': 848,
  'diagrams/graph/models/ring.ts': 751,
  'diagrams/graph/models/stages.ts': 940,
  'diagrams/graph/models/lanes.ts': 983,
  'diagrams/graph/models/dominators.ts': 937,
  'diagrams/graph/models/sankey.ts': 1509,
  'diagrams/graph/models/matrix.ts': 1004,
  // the packs of the kit, each fetched the first time a text names one of its icons, by a page that registered it
  // behind a loader, as a bundler hands a page a file of JSON. A hundred marks in their own colours are drawn with
  // more points than two hundred signs in lines: `tech` is the heaviest, about 0.62 kB a mark. 10887 before the signs
  // of networks, of energy and of health, which the stories of the site's resources wear
  'icons/general.json': 12744,
  'icons/tech.json': 61756,
  'icons/k8s.json': 10630,
}
const later = Object.keys(measured).filter((file) => file.startsWith('diagrams/'))

const scan = new Bun.Transpiler({ loader: 'js' })

/** `file` built as an entry: the bytes a page fetches with it, and how many files it may fetch later. */
async function build(file: string) {
  const { outputs } = await Bun.build({
    entrypoints: [`${import.meta.dir}/../src/${file}`],
    target: 'browser',
    minify: true,
    splitting: true,
  })
  const code = new Map<string, string>()
  for (const output of outputs) code.set(output.path, await output.text())
  // the entry and every file it imports with a statement come at once; one behind `import()` waits to be asked for
  const now = new Set<string>()
  const waiting = new Set<string>()
  const take = (path: string) => {
    if (now.has(path)) return
    now.add(path)
    for (const found of scan.scanImports(code.get(path)!)) {
      if (found.kind === 'dynamic-import') waiting.add(found.path)
      else take(found.path)
    }
  }
  take(outputs.find((output) => output.kind === 'entry-point')!.path)
  const bytes = [...now].reduce((sum, path) => sum + Bun.gzipSync(Buffer.from(code.get(path)!), { level: 9 }).length, 0)
  return { bytes, later: waiting.size }
}

// a weight as the documents write it: in kB of 1000 bytes, to a tenth
const kB = (file: string) => (measured[file] / 1000).toFixed(1)

for (const [file, bytes] of Object.entries(measured)) {
  // room for a line or two, and for what a new version of Bun changes: 3%, and 32 bytes for the smallest pieces
  const budget = Math.ceil(bytes * 1.03) + 32
  test(`${file} weighs ${budget} bytes at most, and ${kB(file)} kB to a tenth`, async () => {
    const built = await build(file)
    expect(built.bytes).toBeLessThanOrEqual(budget)
    // What the pages say of it is what is built, to the tenth they write. A piece that fetches others later names
    // them after where its tree is, and was built 3 bytes apart in six folders, on either side of a tenth: give or
    // take 8 bytes for that one, so no machine fails where another passes. Any other is one file, built the same
    // wherever its tree is, and has no such room: with it a model built at 749 bytes passed as the 0.8 kB of its pages
    const near = built.later ? [-8, 0, 8] : [0]
    expect(near.map((more) => ((built.bytes + more) / 1000).toFixed(1))).toContain(kB(file))
    // only `tritone` itself fetches more later, and every piece it fetches has a budget above; the image endpoint
    // fetches two of them: the flat view, for the first picture that is asked flat, and the trail, for the first one
    expect(built.later).toBe(file === 'index.ts' ? later.length : file === 'server.ts' ? 2 : 0)
  })
}

test('the documents give each piece the weight written above', async () => {
  const read = (path: string) => Bun.file(`${import.meta.dir}/../${path}`).text()
  const [architecture, api, readme] = await Promise.all(['ARCHITECTURE.md', 'docs/api.md', 'README.md'].map(read))
  // the table of each page: an entry point of the package, and its weight in the last cell
  const entry = (name: string) => (name === 'tritone' ? 'index.ts' : `${name.slice('tritone/'.length)}.ts`)
  for (const page of [architecture, api]) {
    const rows = [...page.matchAll(/^\| `(tritone[\w/-]*)`.*\| ([\d.]+) kB \|$/gm)]
    expect(rows.map(([, name, weight]) => [name, weight])).toEqual(rows.map(([, name]) => [name, kB(entry(name))]))
    expect(rows).toHaveLength(5)
  }
  // what a page of graphs fetches later: the pipeline, and a model, from the lightest to the heaviest
  const models = later.filter((file) => file.includes('/models/')).sort((a, b) => measured[a] - measured[b])
  const [light, heavy] = [models[0], models.at(-1)!]
  const name = (file: string) => file.split('/').pop()!.replace('.ts', '')
  const pipeline = kB('diagrams/graph/pipeline.ts')
  // a sentence may be cut at the end of a line anywhere; a failure names the words, not the whole page
  const says = (page: string, words: string) =>
    expect([words, page.replace(/\s+/g, ' ').includes(words)]).toEqual([words, true])
  says(architecture, `| The graph pipeline | At the first Mermaid text | ${pipeline} kB |`)
  says(architecture, `| ${kB(light)} kB (\`${name(light)}\`) to ${kB(heavy)} kB (\`${name(heavy)}\`) |`)
  says(
    api,
    `the graph pipeline once, ${pipeline} kB, and the model the text is drawn in, ${kB(light)} to ${kB(heavy)} kB`,
  )
  says(readme, `\`tritone\` is ${kB('index.ts')} kB for a page of stories`)
  // the flat view, fetched the first time a story, or Mermaid text drawn as a map, is asked flat
  const flat = kB('diagrams/story/flat/render.ts')
  says(
    architecture,
    `| The flat view of a story, which also draws Mermaid text as a map | The first time a story or a graph is asked flat | ${flat} kB |`,
  )
  says(api, `the first time a story or a graph is asked for flat, ${flat} kB`)
  // the parser, ribbon and milestone chart of a trail, fetched at the first text that is one
  const film = kB('diagrams/story/film.ts')
  says(architecture, `| What directs a film | The first time a film is asked for | ${film} kB |`)
  says(api, `Tritone fetches what directs a film the first time one is asked for, ${film} kB`)
  const trail = kB('diagrams/trail/pipeline.ts')
  says(architecture, `| The trail pipeline | At the first trail | ${trail} kB |`)
  says(api, `the trail pipeline at the first trail, ${trail} kB`)
  // the packs of the kit: each in the table of docs/icons.md, and the lightest and the heaviest in the two pages
  const packs = Object.keys(measured)
    .filter((file) => file.startsWith('icons/'))
    .sort((a, b) => measured[a] - measured[b])
  const pack = (file: string) => file.slice('icons/'.length, -'.json'.length)
  const icons = await read('docs/icons.md')
  for (const file of packs) {
    const row = new RegExp(`^\\| \`tritone/icons/${pack(file)}\` \\|.*\\| ${kB(file)} kB \\|$`, 'm')
    expect([file, row.test(icons)]).toEqual([file, true])
  }
  const range = `${kB(packs[0])} kB (\`${pack(packs[0])}\`) to ${kB(packs.at(-1)!)} kB (\`${pack(packs.at(-1)!)}\`)`
  says(architecture, `| A pack of the [kit](docs/icons.md) | The first time a text names one of its icons | ${range} |`)
  says(api, `a pack each, ${range}`)
})

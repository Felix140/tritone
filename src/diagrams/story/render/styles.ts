import { TONES } from '../types'

export const MONO = "ui-monospace,'JetBrains Mono',SFMono-Regular,Menlo,Consolas,monospace"

/**
 * Theme of the story diagram. A host page restyles it by setting the public `--tritone-*` properties on any
 * ancestor; each falls back to a light and a dark default. The rules only read the resolved `--t-*` values.
 */
const tokens = `
.tritone-story,.tritone-story-scene{color-scheme:var(--tritone-scheme,light dark);
--t-paper:var(--tritone-paper,light-dark(#ffffff,#010101));
--t-card:var(--tritone-card,light-dark(#f4f4f4,#151515));
--t-ink:var(--tritone-ink,light-dark(#111111,#ededed));
--t-soft:var(--tritone-soft,light-dark(#6b6b6b,#8f8f8f));
--t-grid:var(--tritone-grid,light-dark(#ebebeb,#1a1a1a));
--t-sky:var(--tritone-sky,light-dark(#a8c5f0,#4f73ab));
--t-amber:var(--tritone-amber,light-dark(#f4d58d,#a8873f));
--t-lilac:var(--tritone-lilac,light-dark(#cdc2f0,#6f62ab));
--t-mint:var(--tritone-mint,light-dark(#bfe5c8,#4f8a61));
--t-coral:var(--tritone-coral,light-dark(#f5b8a2,#aa624c));
--t-sand:var(--tritone-sand,light-dark(#e2e2de,#45453f))}
${TONES.map((tone) => `.tritone-story-scene .k-${tone}{--k:var(--t-${tone})}`).join('')}`

/**
 * Rules for the drawing. They travel inside the SVG, so an exported SVG looks the same anywhere. The shapes are
 * the only things with an outline: a label is text on a patch of paper, with no box drawn around it. The two
 * ways out of a condition are told apart by colour and by line: the label and the packet of `yes` are mint, those
 * of `no` are coral and its line is broken. What springs up over an actor is written large, with no patch at all.
 *
 * A shape has two lines. Its edges are a pixel wide at any size, which is what `vector-effect` asks for. Its
 * contour is the copy of it the renderer writes under it, `.rim`: 5 units wide, half of which reaches past the
 * shape, and as heavy as the drawing is large. The rule of `.rim` comes after those of the parts of a shape, which
 * it has to win.
 *
 * A shape is a solid thing, and reads as one by its faces: where two of them meet, a box and a cylinder draw a
 * `.ridge`, a line of light in the colour of the shape, wider than the dark edge under it, which it covers. It comes
 * after the rule of `.bezel`, whose faces it must not be filled as. A `.gloss` is the light on the side of a cylinder,
 * and the shadow of a shape is the ink, thickest under the middle of it and gone at its edge: `tritone-shade`, which
 * the drawing defines once.
 *
 * A detail of a shape is a small face in `.bezel`, `.display` or `.led`. `.bezel` is the dark of the line: a slot
 * has the class itself, and the faces of a lid are in a group that has it, so the rule fills both.
 */
export const storyCss = `${tokens}
.tritone-story-scene{display:block;width:100%;height:auto;font-family:${MONO};user-select:none;-webkit-user-select:none}
.tritone-story-scene .paper{fill:var(--t-paper)}
.tritone-story-scene .grid{stroke:var(--t-grid);stroke-width:1;fill:none}
.tritone-story-scene .floor{pointer-events:none}
.tritone-story-scene .shade{stop-color:var(--t-ink)}
.tritone-story-scene .token :is(polygon,path,ellipse,circle,line){stroke:var(--t-ink);stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}
.tritone-story-scene .token .shadow{fill:url(#tritone-shade);stroke:none}
.tritone-story-scene .token .t{fill:var(--k)}
.tritone-story-scene .token .l{fill:color-mix(in srgb,var(--k) 84%,var(--t-ink))}
.tritone-story-scene .token .r{fill:color-mix(in srgb,var(--k) 70%,var(--t-ink))}
.tritone-story-scene .token .mark{fill:none;opacity:.75}
.tritone-story-scene .token .shine{fill:#fff;opacity:.22;stroke:none;clip-path:inset(0 45% 45% 0)}
.tritone-story-scene .token .gloss{fill:#fff;opacity:.2;stroke:none}
.tritone-story-scene .token .led{fill:var(--t-mint)}
.tritone-story-scene .token :is(.bezel,.bezel *){fill:color-mix(in srgb,var(--t-ink) 82%,var(--t-paper))}
.tritone-story-scene .token .display{fill:var(--t-lilac)}
.tritone-story-scene .token .ridge{fill:none;stroke:color-mix(in srgb,var(--k) 45%,#fff);stroke-width:1.75}
.tritone-story-scene .token .bezel .ridge{stroke:color-mix(in srgb,var(--t-ink) 45%,var(--t-paper))}
.tritone-story-scene .token .rod{fill:none;stroke-width:4;vector-effect:none}
.tritone-story-scene .token .rim *{stroke-width:5;vector-effect:none}
.tritone-story-scene .route{fill:none;stroke:var(--t-ink);stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round;opacity:.22}
.tritone-story-scene .route.now{opacity:1;stroke-width:3}
.tritone-story-scene .route.no{stroke-dasharray:1 7}
.tritone-story-scene marker path{fill:var(--t-ink)}
.tritone-story-scene .pkt{stroke:var(--t-ink);stroke-width:1.5}
.tritone-story-scene .pkt.goes{fill:var(--t-coral)}
.tritone-story-scene .pkt:is(.returns,.yes){fill:var(--t-mint)}
.tritone-story-scene .pkt.no{fill:var(--t-coral)}
.tritone-story-scene .pkt.both{fill:var(--t-paper);stroke:var(--t-mint);stroke-width:3}
.tritone-story-scene .lead{stroke:var(--t-ink);opacity:.5}
.tritone-story-scene .pill .drop{display:none}
.tritone-story-scene .pill rect{fill:var(--t-paper);stroke:color-mix(in srgb,var(--t-ink) 18%,transparent);stroke-width:1}
.tritone-story-scene .pill text{font-size:12px;font-weight:500;fill:var(--t-ink);text-anchor:middle}
.tritone-story-scene .pill.name rect{stroke:none;fill-opacity:.88}
.tritone-story-scene .pill.name text{font-weight:600}
.tritone-story-scene .pill.note rect{fill:var(--t-amber);stroke:none}
.tritone-story-scene .pill.yes rect{fill:var(--t-mint);stroke:none}
.tritone-story-scene .pill.no rect{fill:var(--t-coral);stroke:none}
.tritone-story-scene .pill.pop text{font-size:26px;font-weight:700;paint-order:stroke;stroke:var(--t-paper);stroke-width:4px;stroke-linejoin:round}
.tritone-story-scene .pill.caption rect{fill:var(--t-card);stroke:none}
.tritone-story-scene .pill.caption text{fill:var(--t-soft)}`

/**
 * The rules of the zones, which a drawing carries only when its story has some: a story with none is the picture it
 * was before there were zones. A plate is the colour of its zone mixed into the paper, with a thin edge of it mixed
 * into the ink, or the grey of a card when it has none. Its title is written in the paper on a patch of that colour
 * mixed into the ink, or of the soft grey: dark in the light theme and light in the dark, as no name and no note is.
 */
export const zoneCss = `
.tritone-story-scene .plate{fill:var(--t-card);stroke:color-mix(in srgb,var(--t-ink) 25%,var(--t-paper));vector-effect:non-scaling-stroke}
.tritone-story-scene .plate[class*=k-]{fill:color-mix(in srgb,var(--k) 22%,var(--t-paper));stroke:color-mix(in srgb,var(--k) 75%,var(--t-ink))}
.tritone-story-scene .pill.zone rect{fill:color-mix(in srgb,var(--k,var(--t-soft)) 55%,var(--t-ink));stroke:none}
.tritone-story-scene .pill.zone text{fill:var(--t-paper);font-weight:600}`

/**
 * The rules of a zone that answers, which a drawing carries only when a message of its story goes to a zone or leaves
 * one: a story with none is the picture it was. While a plate answers, its edge is drawn again in the ink, two pixels
 * wide at any size, and the patch of its title is the ink: stronger than any plate and any title, in both themes.
 */
export const answerCss = `
.tritone-story-scene .edge{fill:none;stroke:var(--t-ink);stroke-width:2;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.tritone-story-scene .pill.zone .on{fill:var(--t-ink)}`

/**
 * The stroke of a marker under the words a writer marked, which a drawing carries only when a label of it has some:
 * a story with none is the picture it was. `--tritone-mark` is its colour, and on a note, which is amber, it is the
 * note made lighter. The patch of a label, a `rect` too, comes before it and is not it.
 */
export const markCss = `
.tritone-story-scene .pill rect.hl{fill:var(--tritone-mark,light-dark(#ffe14d,#806600));stroke:none}
.tritone-story-scene .pill.note rect.hl{fill:color-mix(in srgb,var(--t-paper) 62%,var(--t-amber))}`

/**
 * The rule of what runs along a route for an entry of the legend, which a drawing carries only when a message of its
 * story carries one: a story with none is the picture it was. Its shape is filled with the colour of its entry, as a
 * shape of an actor is with its own, and has the line of a dot.
 */
export const entryCss = `
.tritone-story-scene .pkt[class*=k-]{fill:var(--k)}`

/**
 * The rules of the icons, which a drawing carries only when it shows one. An icon drawn in lines takes the colour of
 * the ink, or in the title of a zone that of its words, through `currentColor`: a mark keeps its own colours. The
 * plate of a badge and the card of a plinth are the paper, and under a mark they are light in both themes: the paper,
 * then the ink. A mark before the words of a title has such a plate of its own.
 */
export const iconCss = `
.tritone-story-scene .icon{color:var(--t-ink)}
.tritone-story-scene .pill .icon{color:var(--t-paper)}
.tritone-story-scene .back{fill:var(--t-paper)}
.tritone-story-scene :is(.token,.pill) .back.own{fill:light-dark(var(--t-paper),var(--t-ink))}`

/**
 * The rule of the ring around who takes part in the step on screen, which only a map draws: a flat one, and on the
 * floor a story with flows past `WHOLE` actors. It is in the drawing that has rings, and in no other.
 */
export const ringCss = `
.tritone-story-scene .ring{fill:none;stroke:var(--t-ink);stroke-width:1.5;vector-effect:non-scaling-stroke}`

/**
 * The rule of a drawing that shows every link at once, which it carries only when its view asks for that (`links`): a
 * route no message is on is then a line to read, more than half the ink, where it is otherwise a trace of where a
 * message went. The one a message is on stays the heaviest.
 */
export const linksCss = `
.tritone-story-scene.links .route:not(.now){opacity:.6}`

/**
 * The rules of a stream, which a drawing carries only when its view asks for one (`stream`), and which name that
 * drawing, `streams`: an inline map is one drawing of a page, whose rules would otherwise hide the routes of every
 * story beside it. The line a stream runs along, `way`, is in the colour of the theme it has the class of, made deeper
 * on a light paper and lighter on a dark one, since a line is a few pixels of a map, where the colour of a face, which
 * a contour sets off, would be lost. The first `stroke` is for a browser that works out no colour from another. It is
 * thinner than the line of a message of a story, and broken: a dash and a gap are `DASH` long, which the renderer
 * slides down the line. Its tip has its colour, where a browser gives a tip the colour of its line. The thin line of
 * each route is left out, since a way lies on every one and would show it through its gaps. The dots of a stream are
 * dashes of no length with round ends, as wide as their line, `BEAT` apart, in the same colour: a drawing hides them,
 * and a player shows those of the actor it lights, which it marks `over`. For a reader who asked for less motion the
 * dashes and the dots stand where they start: a player then writes no animation, and an image, which cannot leave
 * its animations out, is held by a rule that weighs more than they do.
 */
export const streamCss = `
.tritone-story-scene.streams :is(.stream,.way){stroke:color-mix(in srgb,var(--k) 60%,var(--t-ink));stroke:light-dark(oklch(from var(--k) calc(l - .22) calc(c*2.2) h),oklch(from var(--k) calc(l + .2) calc(c*1.6) h))}
.tritone-story-scene.streams .pkt.stream{fill:none;stroke-width:6;stroke-linecap:round;stroke-dasharray:0 18}
.tritone-story-scene.streams .pkt.stream:not(.over),.tritone-story-scene.streams .route:not(.now){visibility:hidden}
.tritone-story-scene.streams .route.way{stroke-width:2;stroke-dasharray:5 7}
.tritone-story-scene.streams marker path{fill:context-stroke}
@media (prefers-reduced-motion:reduce){.tritone-story-scene.streams :is(.stream,.way){stroke-dashoffset:0!important}}`

/**
 * The rules of a road, which a drawing carries only when its story is one (`road` of a story, a trail): a story that
 * is none is the picture it was. The band is a shade darker than the paper, as wide as a road is beside the shapes
 * that stand on it. The line of a route is the broken line down its middle, in the paper, with no tip, since a road is
 * walked one way: that rule names the drawing, `road`, as a drawing of a page is one of several. The card of a station
 * is the paper with an edge of the colour of its station, its head written in the paper on a patch of that colour
 * mixed into the ink, as the title of a zone is, and its rows in the ink, from the left.
 */
export const roadCss = `
.tritone-story-scene .band{fill:none;stroke:color-mix(in srgb,var(--t-ink) 13%,var(--t-paper));stroke-width:30;stroke-linecap:round;stroke-linejoin:round}
.tritone-story-scene.road .route:not(.now){stroke:var(--t-paper);stroke-width:2;stroke-dasharray:7 9;opacity:1;marker:none}
.tritone-story-scene .pill.card rect{fill:var(--t-paper);fill-opacity:1;stroke:color-mix(in srgb,var(--k) 75%,var(--t-ink));stroke-width:1}
.tritone-story-scene .pill.card .head{fill:color-mix(in srgb,var(--k) 55%,var(--t-ink));stroke:none}
.tritone-story-scene .pill.card text{fill:var(--t-paper)}
.tritone-story-scene .pill.card .row{fill:var(--t-ink);font-weight:500;text-anchor:start}`

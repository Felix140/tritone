import { TONES } from '../types'

export const MONO = "ui-monospace,'JetBrains Mono',SFMono-Regular,Menlo,Consolas,monospace"

/**
 * The paper, the ink and the soft ink of a drawing in each theme, as the stylesheet below has them: what a film
 * answers, for whoever writes words over its pictures, where no stylesheet can be asked.
 */
export const COLOURS = {
  light: { paper: '#ffffff', ink: '#111111', soft: '#6b6b6b' },
  dark: { paper: '#010101', ink: '#ededed', soft: '#8f8f8f' },
}
const { light, dark } = COLOURS

/**
 * Theme of the story diagram. A host page restyles it by setting the public `--tritone-*` properties on any
 * ancestor; each falls back to a light and a dark default. The rules only read the resolved `--t-*` values.
 */
const tokens = `
.tritone-story,.tritone-story-scene{color-scheme:var(--tritone-scheme,light dark);
--t-paper:var(--tritone-paper,light-dark(${light.paper},${dark.paper}));
--t-card:var(--tritone-card,light-dark(#f4f4f4,#151515));
--t-ink:var(--tritone-ink,light-dark(${light.ink},${dark.ink}));
--t-soft:var(--tritone-soft,light-dark(${light.soft},${dark.soft}));
--t-grid:var(--tritone-grid,light-dark(#ebebeb,#1a1a1a));
--t-sky:var(--tritone-sky,light-dark(#a8c5f0,#4f73ab));
--t-amber:var(--tritone-amber,light-dark(#f4d58d,#a8873f));
--t-lilac:var(--tritone-lilac,light-dark(#cdc2f0,#6f62ab));
--t-mint:var(--tritone-mint,light-dark(#bfe5c8,#4f8a61));
--t-coral:var(--tritone-coral,light-dark(#f5b8a2,#aa624c));
--t-sand:var(--tritone-sand,light-dark(#e2e2de,#45453f))}
${TONES.map((tone) => `.tritone-story-scene .k-${tone}{--k:var(--t-${tone})}`).join('')}`

/**
 * Rules for the drawing. They travel inside the SVG, so an exported SVG looks the same anywhere. One hue
 * ties the packet and label to the line. A stronger shade reads even for mint and sand. A return or an alternative
 * has an open sign and an outlined label so the distinction survives when the packet is gone.
 * Give the line its stroke directly. A marker resolves currentColor against its own ink in Chrome, so even
 * context-stroke would lose the sender's colour. A road and a stream have their own rules.
 * A fine stroke behind dark letters keeps them clear of dark paper when a patch lets a dot through.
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
.tritone-story-scene .tip{fill:var(--t-ink);opacity:.22}
.tritone-story-scene .route.now{opacity:1;stroke-width:3}
.tritone-story-scene .route.no{stroke-dasharray:1 7}
.tritone-story-scene marker path{fill:var(--t-ink);fill:context-stroke}
.tritone-story-scene:not(.road,.streams) :is(.route.now,.pkt,.pill.message){--t-line:color-mix(in srgb,var(--k) 55%,var(--t-ink))}
@supports (color:oklch(from red l c h)){
.tritone-story-scene:not(.road,.streams) :is(.route.now,.pkt,.pill.message){--t-line:light-dark(oklch(from var(--k) calc(l - .26) calc(c*2.2) h),oklch(from var(--k) calc(l + .2) calc(c*1.6) h))}}
.tritone-story-scene:not(.road,.streams) .route.now{stroke:var(--t-line)}
.tritone-story-scene .pkt{fill:var(--t-line);stroke:var(--t-paper);stroke-width:1.5}
.tritone-story-scene .pkt:is(.returns,.no){fill:var(--t-paper);stroke:var(--t-line);stroke-width:3}
.tritone-story-scene .lead{stroke:var(--t-ink);opacity:.5}
.tritone-story-scene .pill .drop{display:none}
.tritone-story-scene .pill rect{fill:var(--t-paper);stroke:color-mix(in srgb,var(--t-ink) 18%,transparent);stroke-width:1}
.tritone-story-scene .pill text{font-size:12px;font-weight:500;fill:var(--t-ink);text-anchor:middle}
.tritone-story-scene .pill.name rect{stroke:none;fill-opacity:.88}
.tritone-story-scene .pill.name text{font-weight:600}
.tritone-story-scene .pill.note rect{fill:var(--t-amber);stroke:none}
.tritone-story-scene .pill.message rect{fill:var(--k);stroke:none}
.tritone-story-scene .pill:is(.message,.note) text{fill:light-dark(var(--t-ink),var(--t-paper));paint-order:stroke;stroke:light-dark(transparent,var(--k,var(--t-amber)));stroke-width:2;stroke-linejoin:round}
.tritone-story-scene .message:is(.k-sky,.k-lilac,.k-sand,.returns,.no){--t-highlight:light-dark(#ffe14d,#806600)}
.tritone-story-scene .pill.message:is(.k-sky,.k-lilac,.k-sand) text{fill:light-dark(var(--t-ink),#fff)}
.tritone-story-scene .pill.message:is(.returns,.no) rect:not(.hl){fill:var(--t-paper);stroke:var(--t-line);stroke-width:1.5}
.tritone-story-scene .pill.message:is(.returns,.no) text{fill:var(--t-ink);stroke:none}
.tritone-story-scene .pill.pop text{font-size:26px;font-weight:700;paint-order:stroke;stroke:var(--t-paper);stroke-width:4px;stroke-linejoin:round}
.tritone-story-scene .pill.caption rect{fill:var(--t-card);stroke:none}
.tritone-story-scene .pill.caption text{fill:var(--t-soft)}`

/**
 * The rules that hold a picture that loops still for a reader who asked for less motion, in the browser that shows
 * it, wherever it was drawn. Its markup is already its last frame, for a viewer that plays no animation (see `within`
 * of the clock): they hide a group that ends before that frame, the line that grows under a dot and what runs along a
 * route, so the whole lines stay with their tips, and hold every other group that comes or dims, and the patch of a
 * label, solid, and a prize at its size. A tip an animation takes off its line, where a message stands on the end of
 * it (see `playing`), stays on it: the one of the route, and the one of the heavy line the picture ends on, hollow
 * for an answer. An animation weighs more than a rule of a stylesheet, so the properties it writes are `!important`. A player writes no animation for that reader, and a trail and a map have rules of their
 * own.
 */
export const stillCss = `
@media (prefers-reduced-motion:reduce){
.tritone-story-scene:not(.road,.streams) :is(.pkt,.route[pathLength],g[opacity="0"]:has(>animate)){display:none}
.tritone-story-scene:not(.road,.streams) :not([opacity]):has(>animate[attributeName="opacity"]){opacity:1!important}
.tritone-story-scene .route:has(>[attributeName="marker-end"]){marker-end:url(#tritone-tip)!important}
.tritone-story-scene .route:is(.returns,.no):has(>[attributeName="marker-end"]){marker-end:url(#tritone-open)!important}
.tritone-story-scene .route:has(>[attributeName="marker-start"]){marker-start:url(#tritone-tip)!important}
.tritone-story-scene .pill.pop>g{transform:none!important}}`

/**
 * The rules of the zones, which a drawing carries only when its story has some: a story with none is the picture it
 * was before there were zones. A plate is the colour of its zone mixed into the paper, with a thin edge of it mixed
 * into the ink, or the grey of a card when it has none. Its title is written in the paper on a patch of that colour
 * mixed into the ink, or of the soft grey: dark in the light theme and light in the dark, as no name and no note is.
 * Less than half of the patch is the colour: more leaves sand, mint and amber, the palest, too light for the paper in
 * the light theme, under the 4.5:1 a word needs.
 */
export const zoneCss = `
.tritone-story-scene .plate{fill:var(--t-card);stroke:color-mix(in srgb,var(--t-ink) 25%,var(--t-paper));vector-effect:non-scaling-stroke}
.tritone-story-scene .plate[class*=k-]{fill:color-mix(in srgb,var(--k) 22%,var(--t-paper));stroke:color-mix(in srgb,var(--k) 75%,var(--t-ink))}
.tritone-story-scene .pill.zone rect{fill:color-mix(in srgb,var(--k,var(--t-soft)) 45%,var(--t-ink));stroke:none}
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
.tritone-story-scene .pill rect.hl,.tritone-story-scene.road rect.hl{fill:var(--tritone-mark,light-dark(#ffe14d,#806600));stroke:none}
.tritone-story-scene .pill.message rect.hl{fill:var(--tritone-mark,var(--t-highlight,#ffe14d))}
.tritone-story-scene .pill.note rect.hl{fill:color-mix(in srgb,light-dark(var(--t-paper),var(--t-ink)) 62%,var(--t-amber))}`

/** A custom sign has the same face and ink outline as its entry in the legend. */
export const entryCss = `
.tritone-story-scene .pkt:is(.square,.triangle,.hexagon,.cross){fill:var(--k);stroke:var(--t-ink)}`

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
 * The rule of the ring around who takes part in the step on screen, which only a map draws: on the floor a story
 * with flows past `WHOLE` actors, and a flat one around a zone a message goes to, where an actor that takes part has
 * a tile that is filled instead (`flatCss` of the flat view). It is in the drawing that has rings, and in no other.
 */
export const ringCss = `
.tritone-story-scene .ring{fill:none;stroke:var(--t-ink);stroke-width:1.5;vector-effect:non-scaling-stroke}`

/**
 * The rule of a drawing that shows every link at once, which it carries only when its view asks for that (`links`): a
 * route no message is on is then a line to read, more than half the ink, where it is otherwise a trace of where a
 * message went. The one a message is on stays the heaviest.
 */
export const linksCss = `
.tritone-story-scene.links :is(.route:not(.now),.tip){opacity:.6}`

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
@media (prefers-reduced-motion:reduce){.tritone-story-scene.streams :is(.stream,.way){stroke-dashoffset:0!important}}`

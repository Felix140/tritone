import { MONO, storyCss } from '../render/styles'
import { TONES } from '../types'

/** From this width of the player the narration stands beside the scene; under it, below the scene. */
export const BESIDE = 720
/** The row of Back, the steps and Next is never wider than this: the two buttons stay within one move of a hand. */
export const REACH = 400
/** From this width the control of Motion says its name beside its sign. */
export const NAMED = 780
/**
 * From this width the title of the story is level with the controls of the scene, beside them: the column of the
 * narration, which they stand over, is by then as wide as their row. Under it they have the first row to themselves.
 */
export const LEVEL = 1230

// The band of Motion: a pink and a blue, the same in both themes, which meet in a lilac where one turns into the
// other. They are `--tritone-red` and `--tritone-cyan`, named after the first colours of the band. It turns round
// its control, once in 5 seconds, so that neither colour ends: a gradient from one side to the other whose direction
// goes round, `--tts-turn`. A conic gradient would turn as well, but one that fills a control meets in a point, a
// pinwheel under the sign. A browser that registers no property keeps the band still, as it is at the start.
// It is a line around a control, whose inside is paper and whose sign is ink. Under a pointer, and on a control
// that is pressed, it fills the control, and what is written on it is white in both themes. The inside is a shadow
// as wide as the control, drawn over the band: a shadow fades away, which a background does not. The band is on
// the control of Motion and, while Motion is on, on Back and Next, which are what a reader presses then.
const FLOW = 'var(--t-red),var(--t-cyan)'
const BAND = `border:2px solid #0000;background:linear-gradient(var(--tts-turn,0deg),${FLOW}) border-box;box-shadow:inset 0 0 0 99px var(--t-paper);color:var(--t-ink);animation:tts-flow 5s linear infinite;transition:.3s`
const FULL = 'box-shadow:inset 0 0 0 99px #0000;color:#fff'

/**
 * The player around the drawing. One surface, and the parts are told apart by the room between them: nothing
 * here draws a box. Three sizes of text say what matters: the title of the story, the title of the step, then the
 * narration; everything that only helps (labels, the list of steps, the keys) is small and soft. A control is a
 * round button with a sign on it, filled so it is found at a glance, and Next is the one in ink. The controls of
 * the scene are 32px wide, in one row that is the first thing in the player and stands in its top right corner:
 * over the narration in a wide player, over the title in a narrow one, and in that same place when the words are
 * put away, so a press on one of them moves none of them. In a frame too narrow for the row, under 200px, it goes
 * on to a second one, and no control is out of the player. Back and Next are 34px under a mouse or a trackpad and
 * 44px, the size a thumb needs, where the pointer is a finger, and dimmed where there is no step to go to. The one
 * that puts the actors back is there only while one stands elsewhere than before the first drag. One that is
 * pressed, the one that shows the scene alone, is in ink. The control of Motion is the one painted
 * otherwise: a band of pink and blue that turns round it, as a line around it, with its name beside its sign from
 * `NAMED` on, in ink. Under a pointer the band fills it, with its sign and its name in white. It holds two signs, a
 * camera and the square that stops it, and the one that applies springs into the place of the other: once pressed
 * the control is the band, filled, with the square alone on it, and its name folds away. While Motion is on the same
 * line is around Back and Next, to say what to press: Next beats, Back is fainter. After Next, in a story where a
 * message travels, a control of the size of those of the scene shows every link at once: pressed, it is the paper
 * with a line of ink around it, since Next beside it is the one in ink.
 *
 * A narrow player is one column in the order of the markup: the controls of the scene, the story, the legend, which
 * says what each arrow is, the scene, Back and Next with the steps as a line between them, then the narration. The two buttons a reader presses most are
 * right under the scene they change, so on a phone both are on screen together. From `BESIDE` on it is a grid:
 * the controls, the story (title | metrics), the scene beside the narration and legend, then Back and Next
 * under both. The controls are the first row, at its end, over the narration: from `LEVEL` on that column is as
 * wide as their row and the title stands beside them, and under it the title starts a row lower, so the two never
 * meet. A trail (`tts-trail`) is its road: the scene has the whole width, and its title is level with the controls
 * from `BESIDE` on, since nothing stands under them but the scene. It has no metrics and shows no narration: what a
 * milestone sets and says is on its card, and the words of a step are in a box of one pixel, cut away, which a
 * screen reader still reads when the step changes. The row of Back and Next is never wider than `REACH`, and stands in the middle of the player at every width: on a
 * phone it has the width of the scene, and in a wide window the two buttons are still one short move of the hand
 * apart, under the scene and the narration and not under the scene alone. At every width a
 * step of the row between them is a bar and nothing else, in the middle
 * of the two buttons: the row is as low as they are, and the room goes to the scene. Where the steps do not all
 * fit, a bar of 12px each and 4px between two, nothing in the row scrolls: it holds the steps of the group the reader
 * is in, and for each other group one bar twice as long, `group`, done or not yet as a step is. The player puts the
 * other steps of a group away, and where even that does not fit, says how far apart the bars are, as it shrinks
 * them. The narration is as tall as its longest step. Each metric stacks its values in one cell, so a change
 * neither wraps the row nor moves the scene. Every measure follows the player's own width (`cqi`),
 * not the window's: a player in a narrow column of a wide page is a narrow player.
 *
 * The legend fills one or two columns from the top, under the narration in a wide player and above the scene
 * when there is no narration or the player is narrow. Each entry keeps its sign beside its words. For an arrow
 * the sign is drawn in ink, filled or open like its packet. An entry uses the same path and colour as on its route.
 * In a story with entries the player marks what no message of the step carries, `rest`. Each such entry is as
 * faint as an actor that stands back.
 *
 * With the class `tritone-bare` on its element the player shows the scene alone: the story, its metrics, the
 * legend, the narration and the keys are put away, and what is left is one column at every width, the controls,
 * where they were, the scene and Back and Next. With `tritone-watch`, a player its page asked for with no controls,
 * none of them is drawn: no control over the scene, no zoom, no Back, Next or row of steps, no control of the flows
 * and no keys, so nothing in it looks pressable, and the title of a wide player stands at its top, where the controls
 * were. With `tritone-motion` the actors that have no part in the step, which the player
 * marks `rest`, stand back with their names. An actor that comes grows from the foot of its shape, which the player says as the point its
 * shape is scaled from, past its size and back as a spring does, and its name comes once it is nearly there; one
 * that leaves swells a little and shrinks into it. Both take their time: 900 and 600 ms. A zone that comes grows
 * the same way from the middle of its plate, with its title, and one that leaves shrinks into it. What comes waits
 * 400 ms, the time a plate takes to be nearly there, for each plate under it that comes too. A plate that leaves
 * waits 600 ms, the time a shape takes to shrink, for what stood on it, and 600 ms more than any plate in it that
 * leaves. The player says how many of those turns each waits, as `--tts-wait`. A plate that stays and is another
 * size, as who stands on it comes or goes, grows or shrinks from the plate it was in 400 ms, which the player
 * animates. The heavy line of a message that had landed, which the player marks `out` and tells it is one long, goes
 * into its end from its tail, as it grew, and fades as it gets there: 600 ms, as a shape that leaves, and what stood
 * on that end, `out` too, fades as the line gets there. A label the next drawing shows again glides to its new place, as an
 * offset the player puts on it that shrinks to nothing in 400 ms. A label of a message or a note the next drawing
 * shows from its first frame, and the last one did not, comes from nothing in 300 ms, which the player marks `in`, as
 * it does a name and a title; one the next drawing does not show, which the player marks `out`, goes to nothing in
 * 300 ms, the title of a zone once its plate has waited its turns. The words beside the scene, which the player marks
 * `turned` from the second time it writes them, come in 300 ms, rising 6 pixels as they do; a value of a metric that
 * changes, `came`, comes as a label does, and one the step gives eases into the ink in as long. The words a writer
 * marked have the stroke of a marker under them, in `--tritone-mark`, drawn across as the words come. The player marks
 * none of it for a reader who asked for less motion. A pause holds what comes and goes on the stage where it is: the player
 * marks the stage `paused`, whose rule comes after every rule that writes the `animation` of something marked `in` or
 * `out` and is as specific as the most specific of them, since the shorthand would set it running again; the player
 * pauses a glide itself.
 *
 * In a canvas the actor under a pointer that hovers stands out, which the player marks `over`: the contour of its
 * shape is nearly twice as heavy, and its name is written in the paper on the ink, as no other name is. The routes
 * that end on it, `over` too, are drawn in the ink, heavier than a route and, on the floor, lighter than one a message
 * is on, and every other route of the drawing, which is then marked `hover`, is fainter than it was. Whoever is at the
 * other end of none of them is `aside`, as faint as an actor that stands back under Motion, a moment after the
 * pointer came: one that only passes over an actor dims nobody. The two rules of the routes name the drawing as an
 * element: they have to win over the rule a drawing with every link carries in its own stylesheet, which is as
 * specific as a rule of classes gets here and comes later in the page.
 *
 * On a map that is handed in, which the player marks `tritone-map`, the actor that has the keyboard and the one that
 * is picked are lit the same way, and every route is one a message is on, all the time: the routes of the actor that
 * is lit keep their colour and what runs along them, and every other route is as faint as a route of a story is then,
 * with what runs along it. Fainter too is the card over the one of who takes part in the step (`.ring.on`): on a map,
 * whoever has a link, so it would say nothing of the actor that is lit, and on one that stands aside it reads as lit.
 * Its actors are buttons, and a pointer over one in a page says so. The one the keyboard reached wears a ring in the
 * ink, as a button of the player does, and one a press gave the keyboard to wears none, being lit: a browser rings any
 * shape that has the keyboard, however it came to have it.
 *
 * Under Motion whoever plays in the round on the clock, which the player marks `lit`, looks as an actor under a
 * pointer does, a heavier contour and its name on the ink, and the floor under it glows in its colour: its shadow,
 * larger, or on a map its card. From far, where the names are left out, the shadow is larger still, a
 * point of light among the shapes that stand back. A zone that plays has the edge of its plate and the patch of its
 * title in the ink, as one that answers a message. Lit comes and goes in a fifth of a second, and a pointer that
 * hovers wins: on a drawing marked `hover` nobody looks lit.
 *
 * As a canvas the player is a floor with the drawing on it and the words over it. The drawing is fitted in its
 * stage, as in a page, but the floor goes on past the stage to the edges of the player, and so does a drawing the
 * reader has moved: the stage does not cut it. What is written (the story, its metrics, the legend, the steps, the narration)
 * then stands on a patch of paper that lets the floor through, blurred, so it reads whatever lies under it. A
 * patch reaches a little past its words on every side and takes no room: every part is where it is in a page.
 * The title of the story and the line under it are small there, the size of a label and no more, and their part is
 * as wide and as tall as they are, at the start of the place it has, so its patch covers the floor under the words
 * and nothing else: the room is the scene's. The two buttons that zoom stand at the right edge of the player, as
 * the controls over the scene do, and low, as on a map. From `BESIDE` on they are on the line of Back and Next, at
 * its end, where the row has the room: in the grid they share that row, and in the one column of the scene alone
 * they are laid over the bottom corner of the player. Narrower, or with no Back and Next, a negative margin lifts
 * them over the bottom of the scene. With a legend beside it and no row of steps they stay in the corner
 * of the scene, clear of the legend. They make no row taller. Where no pointer hovers they are not shown: a finger
 * pinches.
 *
 * As a canvas the scene takes the height its element leaves, and never less than its drawing asks at the width it
 * has (`--tts-shape`, which the player sets from the frame of the drawing), so the drawing fills its stage with
 * no empty band over and under it. The scene asks for that height as what it holds, a part of its own width,
 * whatever gave it that width: the drawing itself takes no room, since it is laid over the scene. That least height is between 180px and `--most`: in a narrow player 440px, and
 * never more than the player is wide; beside the narration 180px, so a canvas still fits an element of a fixed
 * height. A page whose element has no height of its own, and grows with the player, raises it with
 * `--tritone-scene`.
 *
 * A page of documentation styles the lists and the paragraphs of its text with rules of a class and elements, as
 * `.vp-doc ol` or `.markdown li + li`, which may come after the player's in the page. The player's rules for its own
 * lists, items and paragraphs are under the class of its element, two classes, which win over a rule of one class
 * wherever it comes, and a paragraph of the player says its leading, which it would otherwise take from the page.
 */
export const playerCss = `${storyCss}
.tritone-story{--t-red:var(--tritone-red,#f797ff);--t-cyan:var(--tritone-cyan,#2fa8e5);container-type:inline-size;display:block;box-sizing:border-box;border-radius:16px;background:var(--t-paper);color:var(--t-ink);font:15px/1.6 ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;white-space:normal;text-align:left;overflow-wrap:anywhere}
.tritone-story *{box-sizing:border-box}
.tritone-story :is(.tts-flows,.tts-chips,.tts-legend,.tts-steps){margin:0;padding:0;list-style:none}
.tritone-story .tts-body li{margin:0}
.tts-body{--pad:clamp(16px,4cqi,40px);--most:min(var(--tritone-scene,440px),100cqi);display:flex;flex-direction:column;gap:16px;padding:var(--pad)}
.tts-body>*{min-width:0}
.tts-body>[hidden]{display:none}
@container (min-width:${BESIDE}px){
.tts-body{--side:clamp(200px,27cqi,380px);--gap:clamp(24px,4cqi,56px);--most:var(--tritone-scene,180px);display:grid;grid-template-columns:minmax(0,1fr) var(--side);grid-template-rows:auto auto auto 1fr;gap:16px var(--gap)}
.tts-body>*{grid-column:1}
.tts-body>.tts-ctl{grid-area:1/1/2/-1;place-self:start end}
.tts-body>.tts-head{grid-row:2}
.tts-body>.tts-chips{grid-area:2/2;align-self:end}
.tts-body>.tts-side{grid-area:3/2}
.tts-body>.tts-legend{grid-area:4/2;align-self:start}
.tts-body>.tts-stage{grid-row:3/5}
.tts-body:has(>.tts-side[hidden])>.tts-legend{grid-row:3}
.tts-body:has(>.tts-side[hidden])>.tts-stage{grid-row:4}
.tts-trail>.tts-stage{grid-column:1/-1}
.tts-trail>.tts-head{grid-row:1/3}
.tritone-canvas>.tts-trail>.tts-stage::before{padding-top:clamp(180px,calc(var(--tts-shape,.5)*100%),var(--tritone-scene,540px))}
.tts-body>.tts-zoom{grid-area:4/1/5/-1;justify-self:end}
.tts-body:not(:has(>.tts-side[hidden],>.tts-legend:empty,>.tts-nav))>.tts-zoom{grid-column-end:2}
.tts-body>.tts-nav{grid-row:5}
.tts-body>.tts-keys{grid-row:6}
.tts-body:has(>.tts-nav)>.tts-zoom{grid-area:5/1/6/-1;align-self:center;margin:-2px 0}
.tritone-bare>.tts-body:has(>.tts-nav)>.tts-zoom{position:absolute;right:var(--pad);bottom:calc(var(--pad) + 1px);margin:0}
.tritone-watch>.tts-body>.tts-head{grid-row:1/3}
.tts-body>:is(.tts-nav,.tts-keys),.tts-body:has(>.tts-side[hidden])>:is(.tts-stage,.tts-legend){grid-column:1/-1}
}
.tts-title{margin:0;font-size:clamp(20px,3.4cqi,32px);font-weight:600;line-height:1.15;letter-spacing:-.03em;text-wrap:balance}
.tritone-story .tts-sub{margin:6px 0 0;line-height:inherit;color:var(--t-soft)}
.tts-flow{display:flex;align-items:center;gap:8px;max-width:100%;margin:12px 0 0;padding:4px 10px 4px 4px;border:0;border-radius:16px;background:var(--t-card);font-size:14px;font-weight:600;line-height:1.3;text-align:left}
.tts-flow:hover{background:color-mix(in srgb,var(--t-ink) 16%,var(--t-card))}
.tts-flow>span{display:grid;min-width:0}
.tts-flow>span>*{grid-area:1/1;text-wrap:balance}
.tts-flow>span>[aria-hidden]{visibility:hidden}
.tts-flow svg{flex:none;width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
:is(.tts-flow,.tts-flows) b{display:grid;place-items:center;flex:none;min-width:24px;height:24px;padding:0 6px;border-radius:12px;background:var(--t-ink);color:var(--t-paper);font:600 12px/1 ${MONO}}
.tts-flows:popover-open{position:absolute;inset:var(--y) auto auto clamp(8px,var(--x),100% - 8px - min(360px,100% - 16px));width:min(360px,100% - 16px);max-height:min(440px,var(--room));padding:6px;border:0;border-radius:12px;background:var(--t-paper);color:var(--t-ink);box-shadow:0 12px 32px rgb(0 0 0/.25),0 0 0 1px color-mix(in srgb,var(--t-ink) 14%,transparent);overflow:auto;overscroll-behavior:contain}
.tts-flows button{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:2px 10px;width:100%;padding:8px;border:0;border-radius:8px;background:none;line-height:1.35;text-align:left}
.tts-flows button:hover,.tts-flows [aria-current=true]{background:var(--t-card)}
.tts-flows span{font-weight:600}
.tts-flows :is(small,i){grid-column:2;color:var(--t-soft)}
.tts-flows small{font-size:13.5px}
.tts-flows i{font:500 10.5px/1.5 ${MONO};letter-spacing:.08em;text-transform:uppercase}
@supports not selector(:popover-open){.tts-flow{display:none}}
.tts-chips{display:flex;flex-wrap:wrap;gap:8px 32px;font-family:${MONO}}
.tts-chips li{display:grid;align-content:start;min-width:0}
.tts-chips span{visibility:hidden}
.tts-chips small{display:block;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--t-soft)}
.tts-chips :is(b,span){grid-area:2/1;font-size:17px;font-weight:600;color:var(--t-soft)}
.tts-chips li.is-new b{color:var(--t-ink)}
.tts-stage{align-content:center}
.tts-legend{columns:2 110px;column-gap:12px;font:11.5px/1.5 ${MONO};color:var(--t-soft)}
.tts-legend:empty{display:none}
.tts-legend li{display:flex;align-items:center;gap:5px;break-inside:avoid;padding:2px 0}
.tts-legend i{flex:none;width:8px;height:8px;border-radius:50%;border:1.5px solid var(--t-ink)}
.tts-legend :is(.goes,.yes) i{background:var(--t-ink)}
.tts-legend :is(.returns,.no) i{border-width:2px}
.tts-legend :is(.yes,.no) i{border-radius:0;rotate:45deg}
.tts-legend .both i{border-width:0;width:5px;height:5px;background:var(--t-ink);box-shadow:6px 0 var(--t-ink);margin-right:6px}
.tts-legend svg{flex:none;width:12px;height:12px;overflow:visible;fill:var(--k);stroke:var(--t-ink);stroke-width:2;stroke-linejoin:round}
${TONES.map((tone) => `.tts-legend .k-${tone}{--k:var(--t-${tone})}`).join('')}
.tts-legend .rest{opacity:.35}
:where(.tritone-story) button{font:inherit;color:inherit;cursor:pointer}
.tritone-story button:focus-visible{outline:2px solid var(--t-ink);outline-offset:2px}
.tts-btn{display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;border:0;border-radius:50%;background:var(--t-card);color:var(--t-ink)}
.tts-btn:hover:not(:disabled,[aria-disabled=true]){background:color-mix(in srgb,var(--t-ink) 16%,var(--t-card))}
.tts-btn:is(:disabled,[aria-disabled=true]){opacity:.4;cursor:default}
.tts-btn svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.tts-ctl{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:2px;align-self:flex-end}
.tts-ctl>[hidden]{display:none}
.tts-zoom{display:flex;gap:2px;align-self:flex-end;margin:-56px 0 8px}
@media (hover:none){.tts-zoom{display:none}}
.tts-ctl>[data-do=bare][aria-pressed=true]{background:var(--t-ink);color:var(--t-paper)}
.tts-ctl>.tts-btn.tts-motion{display:flex;align-items:center;justify-content:center;width:auto;min-width:32px;border-radius:16px;font-size:12.5px;font-weight:600;line-height:1}
.tts-motion:active{transform:scale(.9)}
.tts-motion i{display:grid}
.tts-motion svg{grid-area:1/1;transition:transform .5s cubic-bezier(.3,1.6,.5,1),opacity .25s}
.tts-motion svg+svg{fill:currentColor}
.tts-motion svg+svg,.tts-motion[aria-pressed=true] svg:first-child{transform:scale(0) rotate(-90deg);opacity:0}
.tts-motion[aria-pressed=true] svg+svg{transform:none;opacity:1}
.tts-motion span{display:none;overflow:hidden;max-width:50px;margin-left:6px;transition:.3s}
.tts-motion[aria-pressed=true] span{max-width:0;margin:0;opacity:0}
@property --tts-turn{syntax:'<angle>';inherits:false;initial-value:0deg}
@keyframes tts-flow{to{--tts-turn:1turn}}
@keyframes tts-beat{50%{transform:scale(1.08)}}
@container (min-width:${NAMED}px){.tts-ctl>.tts-motion:not([aria-pressed=true]){padding:0 10px 0 8px}.tts-motion span{display:block}}
@container (min-width:${LEVEL}px){.tts-body>.tts-head{grid-row:1/3}}
.tts-nav{--go:34px;display:flex;align-items:center;gap:10px;align-self:center;justify-self:center;width:100%;max-width:${REACH}px}
@media (pointer:coarse){.tts-nav{--go:44px}}
.tts-nav>.tts-btn:not([data-do]){width:var(--go);height:var(--go)}
.tts-nav>.tts-btn:not([data-do]) svg{width:18px;height:18px}
.tts-nav>[data-do=links][aria-pressed=true]{background:var(--t-paper);box-shadow:inset 0 0 0 2px var(--t-ink)}
.tts-nav>.go{background:var(--t-ink);color:var(--t-paper)}
.tts-nav>.go:hover:not(:disabled){background:color-mix(in srgb,var(--t-ink) 84%,var(--t-paper))}
.tts-nav>.go:disabled{background:var(--t-card);color:var(--t-soft);opacity:1}
.tts-nav nav{flex:1;min-width:0}
.tts-ctl>.tts-btn.tts-motion,.tritone-motion .tts-nav>.tts-btn:not(:disabled,[data-do]){${BAND}}
.tritone-motion .tts-nav>.tts-btn:not(.go,:disabled,[data-do]){opacity:.55}
.tritone-motion .tts-nav>.go:not(:disabled){animation:tts-flow 5s linear infinite,tts-beat 1.6s ease-in-out infinite}
.tts-ctl>.tts-motion[aria-pressed=true]{${FULL}}
@media (hover:hover){.tts-ctl>.tts-motion:hover,.tritone-motion .tts-nav>.tts-btn:not(:disabled,[data-do]):hover{${FULL}}}
.tts-steps{display:flex;gap:4px}
.tts-steps li{flex:1 1 12px}
.tts-steps .group{flex:2 1 24px}
.tts-steps>[hidden]{display:none}
.tts-steps button{display:block;width:100%;padding:calc(var(--go)/2 - 2px) 0;border:0;background:none}
.tts-steps button::before{content:"";display:block;height:4px;border-radius:2px;background:color-mix(in srgb,var(--t-ink) 16%,transparent)}
.tts-steps li:has(~ li [aria-current=step]) button::before,.tts-steps button:hover::before{background:var(--t-soft)}
.tts-steps button[aria-current=step]::before{background:var(--t-ink)}
.tts-steps button:focus-visible{outline-offset:-2px}
.tts-side{display:grid;max-width:62ch}
.tts-side>*{grid-area:1/1;min-width:0}
.tts-side>[aria-hidden]{visibility:hidden}
.tritone-story .tts-side :where(p){margin:0 0 12px;line-height:inherit}
.tts-side>*>:last-child{margin-bottom:0}
.tts-side .tts-count{margin:0;font:500 11px/1.4 ${MONO};letter-spacing:.1em;text-transform:uppercase;color:var(--t-soft)}
.tts-step{margin:4px 0 10px;font-size:clamp(17px,2.3cqi,22px);font-weight:600;line-height:1.2;letter-spacing:-.02em;text-wrap:balance}
.tts-idea{margin:16px 0 0;padding:2px 0 2px 14px;border-left:2px solid var(--t-ink)}
.tts-idea small{display:block;margin-bottom:2px;font:500 10.5px/1.4 ${MONO};letter-spacing:.1em;text-transform:uppercase;color:var(--t-soft)}
.tritone-story .tts-keys{margin:0;font:11px/1.4 ${MONO};color:var(--t-soft)}
.tts-chips .came{animation:tts-fade .3s ease-out}
.tts-side mark{padding:.05em .2em;margin:0 -.2em;border-radius:.3em;color:inherit;background:linear-gradient(var(--tritone-mark,light-dark(#ffe14d,#806600)) 0 0) 0/100% 100% no-repeat;box-decoration-break:clone;-webkit-box-decoration-break:clone}
.tts-side>.turned>*{animation:tts-said .3s ease-out}
.tts-side>.turned mark{animation:tts-mark .5s .25s ease-out backwards}
@media (prefers-reduced-motion:no-preference){.tts-chips b{transition:color .3s}}
@keyframes tts-said{from{opacity:0;translate:0 6px}}
@keyframes tts-mark{from{background-size:0 100%}}
@media (hover:none){.tts-keys{display:none}}
.tritone-bare>.tts-body{display:flex}
.tritone-bare>.tts-body>.tts-ctl{align-self:flex-end}
.tritone-bare :is(.tts-head,.tts-chips,.tts-legend,.tts-side,.tts-keys){display:none}
.tritone-watch :is(.tts-ctl,.tts-zoom,.tts-nav,.tts-keys,.tts-flow){display:none}
.tts-stage .plate{transform-box:fill-box;transform-origin:center}
.tts-stage :is(.token,.plate).in{animation:tts-in .9s calc(var(--tts-wait,0) * .4s) ease-in-out backwards}
.tts-stage :is(.pill,.lead).in{animation:tts-fade .3s}
.tts-stage .pill:where(.name,.zone).in{animation:tts-fade .5s calc(var(--tts-wait,0) * .4s + .3s) backwards}
.tts-stage .token.out{animation:tts-out .6s ease-in-out forwards;pointer-events:none}
.tts-stage .plate.out{animation:tts-out .6s calc(var(--tts-wait) * .6s) ease-in-out forwards}
.tts-stage .route.out{stroke-dasharray:1 2;animation:tts-undraw .6s ease-in-out forwards}
.tts-stage .pkt.out{animation:tts-gone .25s .35s forwards}
.tts-stage :is(.pill,.lead).out{animation:tts-gone .3s calc(var(--tts-wait,0) * .6s) forwards;pointer-events:none}
.tts-stage .route.gone{animation:tts-gone .25s forwards}
.tts-stage svg.moved :where(.route,.pkt):not(.gone,.out){animation:tts-fade .25s}
.tts-stage.paused :is(.in,.out){animation-play-state:paused}
@keyframes tts-in{0%{transform:scale(0);opacity:0}25%{opacity:1}42%{transform:scale(1.14)}64%{transform:scale(.95)}82%{transform:scale(1.03)}}
@keyframes tts-fade{from{opacity:0}}
@keyframes tts-gone{to{opacity:0}}
@keyframes tts-out{35%{transform:scale(1.12);opacity:1}to{transform:scale(0);opacity:0}}
@keyframes tts-undraw{60%{opacity:1}to{stroke-dashoffset:-1;opacity:0}}
.tritone-motion .tts-stage :is(.token,.pill.name).rest{opacity:.35}
.tts-stage :is(.token.over,svg:not(.hover) .token.lit) .rim *{stroke-width:9}
.tts-stage :is(.pill.name.over,svg:not(.hover) .pill.name.lit) rect{fill:var(--t-ink);fill-opacity:1}
.tts-stage :is(.pill.name.over,svg:not(.hover) .pill.name.lit) text{fill:var(--t-paper)}
.tts-stage .token .shadow{transform-box:fill-box;transform-origin:center}
.tts-stage svg:not(.hover) .token.lit .shadow{fill:var(--k);stroke-opacity:0;opacity:.8;scale:1.2}
.tts-stage.far svg:not(.hover) .token.lit .shadow{scale:2.2}
.tts-stage svg:not(.hover) .token.lit>.tile{fill:var(--k,var(--t-soft));fill-opacity:.35}
.tts-stage svg:not(.hover) .plate.lit{stroke:var(--t-ink);stroke-width:2}
.tts-stage svg:not(.hover) .pill.zone.lit rect{fill:var(--t-ink)}
.tts-stage svg:not(.hover) .pill.zone.lit text{fill:var(--t-paper)}
.tts-stage svg:not(.hover) .pill.zone.lit .icon{color:var(--t-paper)}
.tts-stage svg.hover .route.over{opacity:1;stroke-width:2.5}
.tts-stage svg.hover .route:not(.over,.now){opacity:.12}
.tritone-map .tts-stage svg.hover :is(.route.now,.pkt):not(.over){opacity:.12}
.tritone-map .tts-stage svg.hover .ring{opacity:.35}
.tritone-map .tts-stage [data-actor]{cursor:pointer}
.tritone-map .tts-stage [data-actor]:focus{outline:none}
.tritone-map .tts-stage [data-actor]:focus-visible{outline:2px solid var(--t-ink);outline-offset:2px}
.tts-stage :is(.token,.pill.name).aside{opacity:.35}
.tts-stage.far .pill:is(.name:not(.over),.zone.inner),.tts-stage.far .token :is(.mark,.display,.led,.bezel:not(g)){visibility:hidden}
.tts-stage.far .tritone-story-scene.road .ribbon .station .callout{opacity:0}
.tts-stage.far .tritone-story-scene.road .ribbon .sign{opacity:1}
.tts-stage.far .road .token :is(.mark,.bezel,.display,.led){visibility:visible}
@media (prefers-reduced-motion:no-preference){.tts-stage :is(.token,.pill.name).aside,.tritone-map .tts-stage .ring{transition:opacity .2s .1s}.tts-stage .road .ribbon :is(.callout,.sign){transition:opacity .3s}.tts-stage .token .rim *{transition:stroke-width .2s}.tts-stage .token .shadow{transition:.2s;transition-property:fill,stroke-opacity,opacity,scale}.tts-stage :is(.tile,.pill:is(.name,.zone) :is(rect,text),.plate){transition:.2s;transition-property:fill,fill-opacity,stroke,stroke-width}}
.tritone-canvas>.tts-body{position:relative;min-height:100%;overflow:clip;border-radius:inherit}
.tritone-canvas .tts-body>:not(.tts-stage){position:relative;z-index:1}
.tritone-canvas :is(.tts-head,.tts-chips,.tts-legend,.tts-nav,.tts-side){margin:-6px -12px;padding:6px 12px;border-radius:12px;background:color-mix(in srgb,var(--t-paper) 72%,transparent);-webkit-backdrop-filter:blur(10px) saturate(1.5);backdrop-filter:blur(10px) saturate(1.5)}
@container (min-width:${BESIDE}px){.tritone-canvas .tts-side{align-self:start}}
.tritone-story .tts-trail>.tts-side{position:absolute;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.tritone-canvas .tts-head{place-self:start}
.tritone-canvas .tts-title{font-size:16px;line-height:1.25;letter-spacing:-.01em}
.tritone-canvas .tts-sub{margin-top:2px;font-size:12.5px;line-height:1.4}
.tritone-canvas .tts-flow{margin-top:8px;font-size:13px}
.tritone-canvas .tts-nav{margin:-4px -10px;padding:4px 10px;width:calc(100% + 20px);max-width:${REACH + 20}px}
.tritone-canvas .tts-stage{position:relative;flex:1;cursor:grab;touch-action:pan-y}
.tritone-canvas .tts-stage::before{content:"";display:block;padding-top:clamp(180px,calc(var(--tts-shape,.6)*100%),var(--most))}
.tritone-canvas .tts-stage[data-moved]{touch-action:none}
.tritone-film .tts-stage,.tritone-film .tts-stage [pointer-events]{pointer-events:none}
.tritone-canvas .tts-stage:active{cursor:grabbing}
.tritone-canvas .tts-stage svg{position:absolute;inset:0;height:100%;overflow:visible}
.tritone-canvas .tts-stage [data-actor]{cursor:move}`

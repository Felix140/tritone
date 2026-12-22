import { TONES } from '../../story/types'
import { iconCss, sceneCss, tileCss } from '../render/styles'

/**
 * The panel of a node, which `panelOf` writes: the way to its group in small capitals beside the colour of the group,
 * its name, its amounts, its links. In the colours of the widget; the side of a player of stories gives them its own.
 * Its paragraphs and its list are under the class of the element of either, as their other lists and paragraphs are.
 */
const panelCss = `
:is(.tritone-graph,.tritone-story) .tritone-kicker{display:flex;align-items:center;gap:7px;font:500 11px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.1em;text-transform:uppercase;color:var(--s-muted)}
:is(.tritone-graph,.tritone-story) .tritone-title{font-size:20px;font-weight:600;line-height:1.2;letter-spacing:-.02em}
.tritone-icon{height:.8em;margin-right:.35em;vertical-align:-.05em}
.tritone-icon.own{padding:2px;border-radius:4px;background:light-dark(var(--s-bg),var(--s-fg))}
.tritone-hint{color:var(--s-muted)}
:is(.tritone-graph,.tritone-story) .tritone-amount{font:500 13px/1.4 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--s-muted)}
.tritone-graph i{flex:none;width:8px;height:8px;border-radius:2px;background:var(--h)}
:is(.tritone-graph,.tritone-story) ul.tritone-links{display:grid;gap:2px;margin:16px -10px 0;padding:0;list-style:none}
ul.tritone-links li{display:flex}
ul.tritone-links button:has(+button){width:auto;padding-right:0}
ul.tritone-links button+button{flex:auto;width:auto}
ul.tritone-links button{display:flex;align-items:baseline;gap:8px;width:100%;padding:7px 10px;border:0;border-radius:8px;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
ul.tritone-links button:hover{background:color-mix(in srgb,var(--s-fg) 7%,transparent)}
ul.tritone-links button:focus-visible{outline:2px solid var(--s-accent);outline-offset:1px}
ul.tritone-links b{font-weight:600}
ul.tritone-links span{color:var(--s-muted);font-size:13px}`

/**
 * Everything the mounted widget needs: the drawing rules plus the stage, the node panel and the legend. One
 * surface: the scene and the words beside it are told apart by the room between them, not by a box each.
 *
 * As a canvas the drawing is fitted in its stage, as in a page, but a drawing the reader has zoomed or moved goes
 * on past the stage to the edges of the widget, which is all that cuts it, and a press or the wheel anywhere on
 * that paper is one on the stage. The side (the panel, the legend, the button with the four arrows) then lies over the
 * drawing, on a patch of paper that lets it through, blurred, so the words read whatever passes under them. The
 * patch reaches a little past the side, as far as its button hangs out, and takes no room: every part is where it
 * is in a page.
 * The two buttons that zoom stand on a patch of their own in the bottom right corner of the widget, as on a map,
 * at the edge the words of the side end at. Where no pointer hovers they are not shown: a finger pinches.
 * The icon of a node stands before its name in the panel, a little taller than its capitals, and a mark there is on
 * a plate light in both themes, as in the drawing.
 * Its rules for its lists, items and paragraphs are under the class of its element, as those of the player of stories
 * are: a page of documentation styles the lists and paragraphs of its text with rules of one class, which lose to two
 * wherever they come in the page.
 */
export const widgetCss = `${sceneCss}${tileCss}${iconCss}
.tritone-graph{container-type:inline-size;display:block;box-sizing:border-box;border-radius:16px;background:var(--s-bg);color:var(--s-fg);font:15px/1.6 ui-sans-serif,system-ui,-apple-system,'Segoe UI',sans-serif;white-space:normal;text-align:left}
.tritone-graph *{box-sizing:border-box}
.tritone-graph .tritone-body li{margin:0}
@media (prefers-reduced-motion:reduce){.tritone-graph .tritone-scene :is(.node,.lbl,.badge){transition:none}}
.tritone-body{--pad:clamp(20px,4.5cqi,44px);display:grid;gap:28px;padding:var(--pad)}
@container (min-width:760px){.tritone-body{grid-template-columns:minmax(0,2.2fr) minmax(0,1fr);gap:56px;align-items:start}}
.tritone-stage{min-width:0;border-radius:12px;cursor:grab;touch-action:pan-y}
.tritone-stage:active{cursor:grabbing}
.tritone-stage:focus-visible{outline:2px solid var(--s-accent);outline-offset:2px}
.tritone-stage svg{max-height:min(78vh,760px)}
.tritone-side{display:grid;gap:28px;min-width:0}
.tritone-graph .tritone-panel :where(p){margin:0 0 12px;line-height:inherit}
.tritone-panel p:last-child{margin-bottom:0}${panelCss}
.tritone-graph .tritone-legend{display:flex;flex-wrap:wrap;gap:6px 16px;margin:0;padding:0;list-style:none;font:12px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:var(--s-muted)}
.tritone-legend li{display:flex;align-items:center;gap:6px}
.tritone-ctl{display:flex;gap:2px;margin-left:-12px}
:is(.tritone-ctl,.tritone-zoom) button{padding:8px 12px;border:0;border-radius:8px;background:none;color:var(--s-muted);font:500 12.5px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;cursor:pointer}
:is(.tritone-ctl,.tritone-zoom) button{display:grid;place-items:center}
.tritone-ctl svg{width:16px;height:16px;pointer-events:none;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
:is(.tritone-ctl,.tritone-zoom) button:hover{background:color-mix(in srgb,var(--s-fg) 7%,transparent);color:var(--s-fg)}
:is(.tritone-ctl,.tritone-zoom) button:focus-visible{outline:2px solid var(--s-accent);outline-offset:1px}
.tritone-canvas>.tritone-body{position:relative;min-height:100%;grid-template-rows:minmax(0,1fr);align-items:stretch;overflow:clip;border-radius:inherit}
.tritone-canvas .tritone-side{position:relative;z-index:1;align-self:start;margin:-12px -16px;padding:12px 16px;border-radius:12px;background:color-mix(in srgb,var(--s-bg) 72%,transparent);-webkit-backdrop-filter:blur(10px) saturate(1.5);backdrop-filter:blur(10px) saturate(1.5)}
.tritone-canvas .tritone-stage{position:relative;min-height:300px}
.tritone-zoom{position:absolute;right:var(--pad);bottom:var(--pad);z-index:1;display:flex;gap:2px;padding:2px;border-radius:12px;background:color-mix(in srgb,var(--s-bg) 72%,transparent);-webkit-backdrop-filter:blur(10px) saturate(1.5);backdrop-filter:blur(10px) saturate(1.5)}
@media (hover:none){.tritone-zoom{display:none}}
.tritone-canvas .tritone-stage::before{content:"";position:absolute;inset:-100vmax}
.tritone-canvas .tritone-stage[data-moved]{touch-action:none}
.tritone-canvas .tritone-stage svg{position:absolute;inset:0;height:100%;max-height:none;overflow:visible}`

/**
 * The panel of a node as the side of the player of stories, which the model `flat` hands it (see `sideOf`): the rules
 * of the widget, in the colours of the player, and the colour of a group that of its plate on the map, the one of
 * `TONES` its place among the outermost groups gives it, as `mapOf` does.
 */
export const sideCss = `.tts-side{--s-bg:var(--t-paper);--s-fg:var(--t-ink);--s-muted:var(--t-soft);--s-accent:var(--t-ink)}${panelCss}
.tts-side .tritone-kicker i{flex:none;width:8px;height:8px;border-radius:2px;background:var(--h)}
${TONES.slice(0, 5)
  .map((tone, i) => `.tts-side .g${i}{--h:var(--t-${tone})}`)
  .join('')}`

/**
 * Theme. A host page restyles Tritone by setting the public `--tritone-*` properties on any ancestor; each one
 * falls back to a light and a dark default. The rules below only read the resolved `--s-*` values.
 */
const tokens = `
.tritone-graph,.tritone-scene{color-scheme:var(--tritone-scheme,light dark);
--s-bg:var(--tritone-bg,light-dark(#ffffff,#010101));
--s-surface:var(--tritone-surface,light-dark(#ffffff,#111111));
--s-line:var(--tritone-line,light-dark(#e2e2e2,#262626));
--s-fg:var(--tritone-fg,light-dark(#111111,#ededed));
--s-muted:var(--tritone-muted,light-dark(#6b6b6b,#8f8f8f));
--s-accent:var(--tritone-accent,light-dark(#d91a4b,#ff4d79));
--s-g0:var(--tritone-group-1,light-dark(#2f7bf6,#6aa5ff));
--s-g1:var(--tritone-group-2,light-dark(#249a72,#3fd09d));
--s-g2:var(--tritone-group-3,light-dark(#0a9fb5,#2fd0e6));
--s-g3:var(--tritone-group-4,light-dark(#b7791f,#f0b94a));
--s-g4:var(--tritone-group-5,light-dark(#d6457f,#ff7aa8));
--s-gx:var(--tritone-group-none,light-dark(#7d8590,#8b93a1))}
${['0', '1', '2', '3', '4', 'x'].map((g) => `.tritone-graph .g${g},.tritone-scene .g${g}{--h:var(--s-g${g})}`).join('')}`

/** Rules for the drawing itself. `render()` puts them inside the SVG, so the SVG stands on its own. */
export const sceneCss = `${tokens}
.tritone-scene{display:block;width:100%;height:auto;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;user-select:none;-webkit-user-select:none}
.tritone-scene polygon,.tritone-scene circle.t{stroke-width:1;stroke-linejoin:round}
.tritone-scene .slab polygon{stroke:color-mix(in srgb,var(--h) 50%,var(--s-line))}
.tritone-scene .slab .t{fill:color-mix(in srgb,var(--h) 8%,var(--s-surface));fill-opacity:.82}
.tritone-scene .slab .l{fill:color-mix(in srgb,var(--h) 22%,var(--s-surface))}
.tritone-scene .slab .r{fill:color-mix(in srgb,var(--h) 34%,var(--s-surface))}
.tritone-scene .floor{font-weight:700;letter-spacing:.06em;fill:color-mix(in srgb,var(--h) 70%,var(--s-fg));pointer-events:none}
.tritone-scene .node{cursor:pointer;outline:none;opacity:calc(var(--fog,1)*var(--dim,1));transition:opacity .25s}
.tritone-scene .node polygon,.tritone-scene .node circle.t{stroke:color-mix(in srgb,var(--h) 62%,var(--s-fg))}
.tritone-scene .node polygon.t{fill:var(--s-surface)}
.tritone-scene .node .l{fill:color-mix(in srgb,var(--h) 20%,var(--s-surface))}
.tritone-scene .node .r{fill:color-mix(in srgb,var(--h) 38%,var(--s-surface))}
.tritone-scene .node circle.t{fill:color-mix(in srgb,var(--h) 78%,var(--s-surface))}
.tritone-scene .node .shine{pointer-events:none}
.tritone-scene .node:hover polygon.t{fill:color-mix(in srgb,var(--h) 16%,var(--s-surface))}
.tritone-scene .node.is-sel polygon,.tritone-scene .node.is-sel circle.t{stroke:var(--s-accent);stroke-width:2}
.tritone-scene .node.is-sel polygon.t{fill:color-mix(in srgb,var(--s-accent) 12%,var(--s-surface))}
.tritone-scene .node:focus-visible .t{stroke:var(--s-accent);stroke-width:2.5}
.tritone-scene .is-dim{--dim:.28}
.tritone-scene .lbl{font-weight:600;font-size:calc(13.5px*var(--m,1));fill:var(--s-fg);paint-order:stroke;stroke:var(--s-surface);stroke-width:.3em;stroke-linejoin:round;text-anchor:middle;dominant-baseline:central;pointer-events:none;opacity:calc(var(--fog,1)*var(--dim,1));transition:opacity .25s}
.tritone-scene .edge-lbl{font-weight:500;font-size:calc(12px*var(--m,1));fill:var(--s-accent)}
.tritone-scene .edge{fill:none;stroke:var(--s-muted);stroke-width:1.2;opacity:calc(.62*var(--fog,1));pointer-events:none}
.tritone-scene .edge.on{stroke:var(--s-accent);stroke-width:2.2;opacity:1}
.tritone-scene .edge.off{opacity:.07}
.tritone-scene .band{fill:var(--h);fill-opacity:.3;stroke:var(--h);stroke-opacity:.55;stroke-width:1;stroke-linejoin:round;opacity:var(--fog,1);pointer-events:none}
.tritone-scene .band.on{fill:var(--s-accent);stroke:var(--s-accent);fill-opacity:.5;stroke-opacity:.9}
.tritone-scene .band.off{opacity:.25}
.tritone-scene .pkt{fill:var(--s-accent);pointer-events:none}
.tritone-scene .pkt.idle{opacity:.8}
@media (prefers-reduced-motion:reduce){.tritone-scene .pkt{display:none}}
.tritone-scene marker path{fill:var(--s-muted)}
.tritone-scene #tritone-arrow-on path{fill:var(--s-accent)}`

/**
 * The rules of the tile of a group in another, which a drawing carries only when it has one: a drawing with none is
 * the picture it was before. A tile is more of its colour than the plane under it, with a stronger edge, and its
 * name is a label in that colour.
 */
export const tileCss = `
.tritone-scene .slab.tile polygon{stroke:color-mix(in srgb,var(--h) 75%,var(--s-line))}
.tritone-scene .slab.tile .t{fill:color-mix(in srgb,var(--h) 18%,var(--s-surface))}
.tritone-scene .lbl.tile{font-weight:700;fill:color-mix(in srgb,var(--h) 72%,var(--s-fg))}`

/**
 * The rules of the icons, which a drawing carries only when it shows one: a drawing with none is the picture it was
 * before. An icon drawn in lines takes the colour of the words it stands before, through `currentColor`, and a mark
 * keeps its own colours. The plate under the icon of a label is the surface a label is written on, as the line
 * around its words is, and under a mark it is light in both themes: the surface, then the ink. The icon of a label
 * fades with its words.
 * The scene's rule for polygons reaches those of an icon, in the <defs> a <use> shows: the first gives back their line.
 */
export const iconCss = `
.tritone-scene symbol polygon{stroke-width:inherit;stroke-linejoin:inherit}
.tritone-scene .badge{opacity:calc(var(--fog,1)*var(--dim,1));transition:opacity .25s;pointer-events:none}
.tritone-scene .icon{color:var(--s-fg)}
.tritone-scene .tile .icon{color:color-mix(in srgb,var(--h) 72%,var(--s-fg))}
.tritone-scene .slab .icon{color:color-mix(in srgb,var(--h) 70%,var(--s-fg))}
.tritone-scene .back{fill:var(--s-surface)}
.tritone-scene .back.own{fill:light-dark(var(--s-surface),var(--s-fg))}`

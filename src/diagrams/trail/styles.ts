/** The road, its stations and their typography travel inside the SVG. All inks are derived from the host theme.
 * Keeping the colour at full strength on the road leaves the type free to carry the detail. A card under Motion that
 * is not of the step (`rest`, which the player says) steps back, as light as one the walk has left: see `LEFT`. The
 * slab of a road is a line of the floor, 34 wide there. A badge is words in the middle of a pill (`chip`): of its phase in the colour of the station,
 * of its date an outline, of where the team is the ink, of a tag a grey, of a risk coral. What is written on the colour
 * of a station, its number and who carries it, is the darker of the ink and the paper, which reads in both themes: the
 * colour is lightened in the dark theme, and never under .58, where sand would be too dark for it. The ink on the coral
 * of a risk, and on the stop that has the number in a chart, reads in the dark theme on the colour made deeper with the
 * paper. What is said at a station is in a lighter ink, and its marked words in the full ink, which reads on the
 * stroke of a marker. Every word on a colour reads at 4.5:1 or more on it. The sign of a station, its number and its
 * title in large letters with the paper around them, is not seen: a player shows it in place of the card on a stage
 * that is far. */
export const ribbonCss = `
.tritone-story-scene.road{font-family:Arial,Helvetica,sans-serif}
.tritone-story-scene.road :is(.station,.band,.tint){--accent:var(--k);--accent:light-dark(oklch(from var(--k) clamp(.46,calc(l - .16),.78) clamp(0,calc(c * 2.8),.21) h),oklch(from var(--k) clamp(.58,calc(l + .12),.82) clamp(0,calc(c * 1.5),.17) h))}
.tritone-story-scene.road .band :is(.top,.side){fill:none;stroke:var(--accent);stroke-width:34;stroke-linejoin:round}
.tritone-story-scene.road .band .side{stroke:color-mix(in srgb,var(--accent) 58%,var(--t-ink))}
.tritone-story-scene.road .curb{fill:color-mix(in srgb,var(--accent) 58%,var(--t-ink))}
.tritone-story-scene.road .glow{stop-color:var(--accent)}.tritone-story-scene.road .spark{fill:var(--k)}
.tritone-story-scene.road .lane{fill:none;stroke:var(--t-paper);stroke-width:2.5;stroke-dasharray:9 10;opacity:.6}
.tritone-story-scene.road .way{fill:none;stroke:var(--t-paper);stroke-width:4.5;stroke-linecap:round;stroke-linejoin:round}
.tritone-story-scene.road .sign{opacity:0;pointer-events:none}
.tritone-story-scene.road .sign .number{font-size:60px}
.tritone-story-scene.road .title{font-size:74px;font-weight:700;letter-spacing:-.03em;text-anchor:middle;fill:var(--t-ink);stroke:var(--t-paper);stroke-width:12;stroke-linejoin:round;paint-order:stroke}
.tritone-story-scene.road .title.end{font-size:49px;letter-spacing:.06em;fill:var(--t-soft)}
.tritone-story-scene.road .ahead{opacity:.3}
.tritone-story-scene.road .stem{fill:none;stroke:var(--accent);stroke-width:1.75}
.tritone-story-scene.road .stop{fill:var(--t-paper);stroke:var(--accent);stroke-width:4}
.tritone-story-scene.road .number{font-size:15px;font-weight:700;fill:var(--t-ink);text-anchor:middle;font-variant-numeric:tabular-nums}
.tritone-story-scene.road .heading,.tritone-story-scene.road .subject{fill:var(--t-ink);font-weight:700;letter-spacing:-.035em}
.tritone-story-scene.road .heading{font-size:36px}.tritone-story-scene.road .subject{font-size:25px}
.tritone-story-scene.road .endpoint{fill:var(--t-ink);font-weight:600;letter-spacing:-.02em;font-size:21px}
.tritone-story-scene.road :is(.tab,.chip){fill:color-mix(in srgb,var(--k) 64%,var(--t-paper))}
.tritone-story-scene.road :is(.detail,.said),.tritone-story-scene.road .subtitle{font-size:17px;fill:var(--t-ink)}
.tritone-story-scene.road .badge{font-weight:700;font-size:12.5px;text-anchor:middle;fill:var(--t-ink)}
.tritone-story-scene.road :is(.phase,.here,.risk){letter-spacing:.05em}.tritone-story-scene.road .risk{font-size:11.5px}
.tritone-story-scene.road .tag{font-size:13px;font-weight:600}.tritone-story-scene.road .who{font-size:12px}
.tritone-story-scene.road .chip.due{fill:none;stroke:var(--accent);stroke-width:1.5}
.tritone-story-scene.road .chip.here{fill:var(--t-ink)}.tritone-story-scene.road .badge.here{fill:var(--t-paper)}
.tritone-story-scene.road .chip.tag{fill:color-mix(in srgb,var(--t-ink) 9%,var(--t-paper))}
.tritone-story-scene.road .chip.risk{fill:light-dark(var(--t-coral),color-mix(in srgb,var(--t-coral) 75%,var(--t-paper)))}.tritone-story-scene.road .chip.who{fill:var(--accent)}
.tritone-story-scene.road .gauge{fill:none;stroke:var(--accent);stroke-width:3;opacity:.25}
.tritone-story-scene.road .gauge.so{opacity:1;stroke-linecap:round}
.tritone-story-scene.road .badge.stat{font-size:16.5px}
.tritone-story-scene.road .credit,.tritone-story-scene.road .subtitle{fill:var(--t-soft)}.tritone-story-scene.road .said{fill-opacity:.72}.tritone-story-scene.road .said .kept{fill-opacity:1}.tritone-story-scene.road .credit{font-size:15.5px}
.tritone-story-scene.road .item-dot{fill:var(--accent)}
.tritone-story-scene.road .illustration :is(path,ellipse,circle,line,polygon){vector-effect:none;stroke-width:2}
.tritone-story-scene.road .route.now,.tritone-story-scene.road .walked{fill:none;stroke:var(--t-paper);stroke-width:3.5;stroke-linecap:round;opacity:1;marker:none}
.tritone-story-scene.road .pkt.goes{fill:var(--t-ink);stroke:var(--t-paper);stroke-width:2}
.tritone-story-scene.road .glint{fill:var(--t-paper);opacity:.55}
.tritone-story-scene.road .cast{fill:#000;opacity:.14}
.tritone-story-scene.road .panel{fill:var(--t-paper);stroke:color-mix(in srgb,var(--t-ink) 16%,transparent);stroke-width:1.5}
.tritone-story-scene.road .disc{fill:var(--accent)}.tritone-story-scene.road :is(.disc+.number,.badge.who){fill:light-dark(var(--t-ink),var(--t-paper))}
.tritone-story-scene.road .terminal{fill:var(--t-ink)}
.tritone-story-scene.road .chart .band{fill:none;stroke:var(--t-soft);opacity:.52;stroke-width:4;stroke-dasharray:0 10;stroke-linecap:round;stroke-linejoin:round}
.tritone-story-scene.road .chart .stop{fill:light-dark(var(--k),color-mix(in srgb,var(--k) 75%,var(--t-paper)));stroke:var(--t-paper);stroke-width:2}
.tritone-story-scene.road .chart .route.now,.tritone-story-scene.road .chart .walked{stroke:var(--t-ink);stroke-width:2.5}
.tritone-story-scene.road .chart .walked,.tritone-story-scene.road .chart .route.now:not([pathLength]){stroke-dasharray:0 10;stroke-width:4;stroke-linecap:round}
.tritone-story-scene.road .arrival{fill:none;stroke:var(--t-ink);stroke-width:2}.tritone-story-scene.road .quiet{display:none}
.tritone-story-scene.road .station.rest :is(.callout,.stem){opacity:.4}
.tritone-canvas .tritone-story-scene.road [data-actor]{cursor:grab}`

/**
 * The rule that shows a reader who asked for less motion a trail settled, with nothing that walks: for every drawing
 * of one but the picture of a second, which is a frame of a film and answers no preference of who looks at it. A
 * browser applies a rule like this one to a picture a canvas draws too.
 */
export const quietCss =
  '@media (prefers-reduced-motion:reduce){.tritone-story-scene.road .journey{display:none}.tritone-story-scene.road .quiet{display:inline}}'

import { esc } from '../../../shared/escape'
import { own, symbols, use } from '../../../shared/icons'
import { marked } from '../../../shared/marks'
import { kindOf } from '../kinds'
import { bounds, contour, n } from '../kinds/shapes'
import { CELL, misplaced, plates } from '../layout'
import { clock } from './clock'
import { boxOf, clip, places, settle, width, write } from './labels'
import { UNIT } from './project'
import {
  along,
  captions,
  crossed,
  DEFS,
  eased,
  edges,
  FADE,
  framing,
  line,
  named,
  pair,
  paths,
  played,
  playing,
  signOf,
  TIP,
  taking,
  tonesOf,
  voiced,
  wanted,
  wiring,
} from './renderer'
import { ringCss } from './styles'

/**
 * What a drawing of a story is made with, besides where its actors stand and what they look like: the clock, the
 * routes, the labels, the shapes of the kinds and the icons. The floor imports them. The flat view, which a page
 * fetches the first time a story is asked for flat, is handed them, and imports none: imported, they would be cut
 * out of `tritone` into files of their own, which every page of stories would fetch, two files and a kilobyte more.
 * Handed in, they are the copy the page already has.
 */
export const tools = {
  // the clock, the routes, what plays on them, the labels it runs under and how a player knows a route, the
  // captions of a picture that loops, what a camera is told
  clock,
  paths,
  pair,
  taking,
  along,
  eased,
  line,
  wiring,
  edges,
  playing,
  played,
  voiced,
  wanted,
  signOf,
  tonesOf,
  crossed,
  framing,
  captions,
  named,
  TIP,
  FADE,
  DEFS,
  ringCss,
  // the labels
  settle,
  boxOf,
  clip,
  width,
  write,
  places,
  // the floor and its plates, the shapes of the kinds, the icons, and the one way to escape a text
  CELL,
  UNIT,
  plates,
  misplaced,
  kindOf,
  bounds,
  contour,
  n,
  esc,
  own,
  symbols,
  use,
  // the words a writer marked
  marked,
}
export type Tools = typeof tools

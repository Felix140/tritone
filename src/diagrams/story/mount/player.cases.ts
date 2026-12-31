/**
 * The page `player.test.ts` opens in a browser: the player at every width that matters, with every kind of
 * content, each one measured. It is also the page to look at after a change to the player: all of its layouts,
 * one under the other.
 */

import { hasChoices, hasPositions, hasSelection, hasSteps } from '../../../shared/diagram'
import type { FoundIcon } from '../../../shared/icons'
import { mapOf } from '../../graph/map'
import { nodes } from '../../graph/models/nodes'
import { sideOf } from '../../graph/mount/panel'
import { mountScene } from '../../graph/mount/widget'
import type { Graph } from '../../graph/types'
import { flat } from '../flat/render'
import { arrange, parseStory } from '../language/parser'
import { CELL, plates } from '../layout'
import { isometric, renderStory, SHAPES } from '../render/renderer'
import { tools } from '../render/tools'
import { TONES } from '../types'
import { mountStory } from './player'
import { BESIDE } from './styles'

/** A part of the player, in pixels from the corner of the player. `undefined`: the part is not shown. */
export type Box = { x: number; y: number; w: number; h: number }
export type Case = {
  story: keyof typeof STORIES
  width: number
  /** How the player is mounted: a figure in a page, a canvas in a frame of a fixed height, or a canvas in a frame
   * that grows with it and says how tall the scene may ask to be, as a chat does. */
  mode: (typeof MODES)[number]
  parts: Record<(typeof PARTS)[number], Box | undefined>
  /** The elements that reach outside the player, or that hold more than they show. */
  spill: string[]
  /** Font sizes, in pixels. */
  type: { title: number; step: number; say: number; label: number }
  /** How much taller the part of the title is than the title and the line under it, in pixels. */
  loose: number
  /** The height of the drawing over its width. */
  shape: number
  /** Every round button of the scene's controls, and Back and Next: its width and its height. */
  round: [w: number, h: number][]
  /** Where Back and Next are from the top of the player, and how tall the player is, at each step in turn. */
  nav: number[]
  tall: number[]
  /** At each step, the parts that must stay put even when the value of a metric wraps. */
  fixed: Box[][]
  /** The entries in reading order and the patch of the legend in a canvas. */
  items: Box[]
  patch: boolean
  /** At the last step, whether the list of steps shows that step. */
  current: boolean
  /**
   * The list of steps: the words drawn in it, how tall its tallest button is, and whether every button says its
   * step, by number and by title, to a screen reader and to a pointer that waits on it.
   */
  steps: { words: string; tall: number; named: boolean }
  /** At the first step, how many groups of steps the row shows as one mark each: none where every step has its own. */
  grouped: number
  /** The legend: its name for a screen reader, and the words it shows for each kind of message, in its order. */
  legend: { name: string | null; words: string[] }
  /** At each step, the words of the legend that are at rest: what no message of the step carries. */
  rests: string[][]
  /**
   * The names the code gives the kinds of message (`goes`, `returns`, `both`, `yes`, `no`), and the words of a call to
   * an API it gave them before (`request`, `response`, `handshake`), that the player shows a reader, to the eye, to a
   * screen reader or under a pointer that waits, and that neither the text of the story nor the words the legend says
   * of an arrow by itself say: "returns", where the legend says "comes back". And the names of the shapes of the
   * entries of a story's own, which are classes too.
   */
  leaks: string[]
  /** Whether the floor is drawn to every edge of the player, and nothing cuts it at the scene. */
  floor: boolean
  /** The parts whose patch of paper lies over the scene, where the drawing is. */
  covered: string[]
  /** At any step, the names, the labels of messages and the titles of zones that lie over a shape, each with the
   * actor it hides. */
  hidden: string[]
  /**
   * In the release, at the step it goes to production: the labels that lie over the end of its route on the edge of
   * production, with the tip of the line and the dot that lands there, 10 units of the drawing around it.
   */
  edge?: string[]
  /**
   * How tall the words of a label of the drawing are on the screen, in pixels, and 12 units of the drawing, and how many
   * times as large as the drawing has them a canvas may write them, which the drawing says: see `most` of a drawing.
   */
  words: number
  drawn: number
  most: number
  /**
   * Whether the stage is `far`, where a label is too small to read, and how many names the browser leaves out there:
   * see `FAR` in `player.ts`.
   */
  far: boolean
  left: number
  /**
   * How heavy the browser draws the lines of a shape, and whether a zoom leaves them alone, each kind of line once:
   * the edges of its faces, then the lines of the copy under it, which is its contour.
   */
  line: [faces: string[], contour: string[]]
  /**
   * The colours the browser gives the dark faces of the shapes: a slot or a groove, which has the class itself, and
   * the faces of a lid, which are in a group that has it.
   */
  dark: string[]
  /** Where there is a button that puts the actors back, what it does: see `Back`. */
  back?: Back
  /**
   * In a story with zones, an actor dragged onto a cell of a zone it is not in: whether it is still drawn where it
   * was, whether nobody was told of a move, and whether the button that puts the actors back is still away.
   */
  refused?: boolean[]
  /** How many of the two controls that zoom are shown: in a canvas, where a pointer hovers. */
  zooms: number
  /** Where they are shown: see `Zoom`. */
  zoom?: Zoom
  /** Whether this browser has a pointer that hovers: the line that says the keys is for those that do. */
  hovers: boolean
  /**
   * The control of Motion, where there is one: how wide and how tall it is, whether it says its name beside its
   * sign, and how it is painted: the picture behind it, and what moves that picture.
   */
  motion?: { w: number; h: number; named: boolean; paint: string[]; set: boolean[] }
  /**
   * Whether the handle of the player sets the choices of its reader, then whether its snapshot says it offers Motion,
   * the scene alone and every link at once.
   */
  offers: boolean[]
  /** Where there is a control that shows the scene alone, what its two presses do: see `Alone`. */
  alone?: Alone
  /** Where there is a control that shows every link at once, what its two presses do: see `Wired`. */
  wired?: Wired
  /**
   * In the release on the floor, at both deployments in each theme. The colours of the edge, the patch under the title
   * and the ink of a route at rest. The canvas test runs the clock to the end and checks both parts are visible.
   */
  answers?: string[][]
  /**
   * In the story with icons, in the light theme and then in the dark: the colours the browser gives the plate under
   * an icon drawn in lines and that icon, and the plates under the marks in colours of their own (on a badge, on the
   * card of a plinth, before the words of the title of a zone).
   */
  icons?: { plate: string; line: string; marks: string[] }[]
  /**
   * In the story with entries of its own, in the light theme and then in the dark: for each entry, the colour the
   * browser gives its sign in the legend and the shape that runs along a route for it, at a step that carries it,
   * and whether the two are drawn with the same path.
   */
  entries?: { legend: string; route: string; same: boolean }[][]
  /** The lines and labels of every sign, with the contrast of each on its background in both themes. */
  colours?: {
    sign: string
    source: string
    tone: string
    packetTone: string
    labelTone: string
    paper: string
    outline: string
    filled?: boolean
    stroke: string
    growing?: string
    tip: string
    packet: string
    patch: string
    line: number
    words: number
    mark: number
  }[][]
}
/**
 * The row of a story of more steps than it has room for, at one width, Next pressed from the first step to the last.
 * At each step: how many marks reach out of the row, how much more it holds than it shows, and where the middle of
 * the mark of the step on screen is, in pixels from the left of the row. At the first step: the least width of a
 * mark, the room between two, and the names of the marks.
 */
export type Row = {
  count: number
  width: number
  mode: 'page' | 'canvas'
  out: number[]
  more: number[]
  at: number[]
  least: number
  gap: number
  names: string[]
}
/**
 * Where the two controls that zoom stand, in pixels, read from the browser as it is: the margin that lifts them over
 * the scene is no patch hanging out, as `box` reads one. How far their right edge is from that of the controls over
 * the scene, how far their middle is from that of Back and Next where there are both, and how far their bottom is
 * over that of the scene.
 */
export type Zoom = { right: number; line?: number; over: number }
/** What the player of a story with flows says at a moment: see `Flowing`. */
export type Said = {
  /** The count beside the scene, and the name of the control of the flow on screen. */
  count: string
  name: string
  /** The names of the marks the row shows, `(current)` for the step on screen. */
  row: string[]
  /** Each metric and its value, as `name = value`. */
  metrics: string[]
  /** What Next says it leads to. */
  next: string
  /** How many actors are on the stage. */
  actors: number
  /** Where the control of the flow is, from the corner of the player. */
  control: Box
}
/**
 * A story of three flows at one width, in a page or as a canvas: what the player says at its first step and at the last
 * of the first flow; the list the control opens; the second flow chosen there; Next from there to the end, then Back;
 * and the story mounted on its fourth step, as an address that asks for that step does.
 */
export type Flowing = {
  width: number
  mode: 'page' | 'canvas'
  first: Said[]
  /**
   * The list, once the control is pressed 214 pixels over the foot of the window: whether it is open, its left, right
   * and bottom edges and the size of the window, how far under the control it starts, whether the browser has each of
   * its flows over everything else once it is in sight, and what each says: its letter, its title, its subtitle and how
   * many steps it has, `(current)` for the flow on screen. Then how high it is, opened again 114 pixels over the foot.
   */
  list: {
    open: boolean
    left: number
    right: number
    bottom: number
    window: [w: number, h: number]
    below: number
    over: boolean
    items: string[]
    least: number
  }
  /** The second flow chosen in the list: whether the list is still open, and what the player says. */
  chosen: Said & { open: boolean }
  /** What the player says after each of two presses on Next and one on Back, and whether Next is off at the end. */
  walk: Said[]
  end: boolean
  asked: Said
}
/** What the side of a map says at a moment: see `Mapped`. */
export type Picked = {
  /** Its paragraphs and the items of its list, as they read. */
  side: string
  /** The actors that say they are pressed, and the one that has the keyboard. */
  pressed: string[]
  focus: string | undefined
}
/**
 * The map of a graph, handed to the player as the model `flat` hands it (see `Handed` in `player.ts`), at one
 * width, in a page or as a canvas: the parts it shows, where the scene and the side are, what reaches outside it, how
 * it plays, its actors, and what the side says as a reader picks one and lets it go.
 */
export type Mapped = {
  width: number
  mode: 'page' | 'canvas'
  /** The parts of the player that are shown, by their class. */
  shown: string[]
  stage: Box
  side: Box
  /** The elements that reach outside the player. */
  spill: string[]
  /** Whether the drawing plays for ever, and whether it is drawn with every link. */
  loops: boolean
  links: boolean
  /**
   * The class of each stream of the drawing, and how many of them are in sight before a node is picked and while Cart,
   * the first node picked, is.
   */
  streams: string[]
  over: number[]
  /** How many lines of a route are in sight, and the dashes the first of them is broken in: a thin route is in none. */
  lines: [number, string]
  /** Each actor as a screen reader has it: its role, its name and whether it is pressed, then whether Tab reaches it. */
  actors: string[]
  /**
   * What the side says: at first; after a press on Cart that moves nothing; after a press on the link to the Cache in
   * the side; after Enter on the Web shop, then Escape; after a press on Cart, then a second one; after a press on Cart
   * again, then one on the floor.
   */
  said: Picked[]
  /** Whether its handle selects, then what its snapshot says is selected at each of those moments. */
  selected: (string | number | null | boolean)[]
  /**
   * From a button of the page, after `select('orders')`, the same again and `select()`: what the snapshot says is
   * selected, what is pressed, what the side says and whether the button still has the keyboard.
   */
  commanded: string[]
  /** How many moves the holder of the text was told of: a press that moves nothing picks, and moves nothing. */
  moves: number
}
/** Every link at once, and the links as the story reaches them again. */
export type Wired = {
  /** What the control says a press does, and whether it is pressed: at first, after one press, after two. */
  says: string[]
  /**
   * What the scene holds at each of those three moments: how many actors, how many routes, how strong the browser
   * draws a route nothing plays on, and the step it says it is on.
   */
  shows: { actors: number; routes: number; ink: string; step: string }[]
  /**
   * Set by the page instead: whether `setLinks(true)` does what the first press did, whether the same value again draws
   * nothing, and whether `setLinks(false)` does what the second press did.
   */
  set: boolean[]
}
/** The scene alone, with the words put away, and the words back again. */
export type Alone = {
  /** What the control says a press does, and whether it is pressed: at first, after one press, after two. */
  says: string[]
  /** The parts with words that are still shown after the first press. */
  words: string[]
  /** The scene before and after that press, and whether Back and Next are still under it. */
  stage: [before: Box, after: Box]
  /** The row of the controls before and after that press: a press on one of them must move none. */
  ctl: [before: Box, after: Box]
  /** Where the two controls that zoom are shown, after that press: see `Zoom`. */
  zoom?: Zoom
  nav: boolean
  /** Whether nothing sticks out of the player then, and whether the second press puts every part back where it was. */
  fits: boolean
  same: boolean
  /**
   * Set by the page instead: whether `setBare(true)` puts the words away as the press did, whether the same value again
   * leaves the drawing and the control as they are, and whether Escape then brings every part back where it was.
   */
  set: boolean[]
}
/**
 * Actors dragged to other cells, and the button that puts them back. First with nobody holding the text, as in a
 * page that only shows a story; then with a holder that writes every move into the text and mounts the story
 * again, as the live editor does.
 */
export type Back = {
  /**
   * Whether the button is out of sight. With nobody holding the text: before anything moved, after a drag, after
   * its press. With a holder: after two drags, after its press, and after a drag in a text the writer then changed.
   */
  off: boolean[]
  /** Whether its press named no actor as dragged, and gave every actor an empty place. */
  told: boolean
  /** Whether every actor is then drawn where it was at first. */
  home: boolean
  /** Whether the two drags changed the text of the holder, and whether the press gave it back to the byte. */
  text: [changed: boolean, same: boolean]
  /**
   * Whether the keyboard is in the player, on the player itself, after a press on the button, which then goes: with
   * nobody holding the text, and with a holder.
   */
  focus: boolean[]
  /**
   * The same from a button of the page, through the handle, with a holder: whether the handle puts the actors back;
   * what its snapshot says before the two drags, after them, after the command and in the mount of the text it gave;
   * how many moves were told by the command of the handle the second mount replaced, by the command, and by the
   * command again with every actor home; whether the text came back to the byte, and whether the button kept the
   * keyboard.
   */
  page: { has: boolean; can: boolean[]; told: number[]; same: boolean; kept: boolean }
}

const MODES = ['page', 'canvas', 'chat'] as const
const PARTS = [
  'body',
  'head',
  'chips',
  'legend',
  'ctl',
  'stage',
  'nav',
  'back',
  'rail',
  'next',
  'links',
  'side',
  'keys',
] as const
const SELECTORS: Record<(typeof PARTS)[number], string> = {
  body: '.tts-body',
  head: '.tts-head',
  chips: '.tts-chips',
  legend: '.tts-legend',
  ctl: '.tts-ctl',
  stage: '.tts-stage',
  nav: '.tts-nav',
  back: '.tts-nav>[data-go="-1"]',
  rail: '.tts-nav>nav',
  next: '.tts-nav>.go',
  links: '.tts-nav>[data-do=links]',
  side: '.tts-side',
  keys: '.tts-keys',
}

// one word no line can hold: an address, a path, a name with no spaces
const WORD = 'https://example.org/a/very/long/address/that/has/no/space/to/break/at/anywhere'
/** What the legend says of each arrow by itself, where a story gives it no words: `LEGEND` in `player.ts`. */
const WORDS = 'goes, comes back, both ways, yes, no'
// a message to a zone: the release of the issue that asked for it goes to production, and production answers
const RELEASE = `story Shipping a release
subtitle Nobody in production gets the release: all of it is replaced.

dev(laptop)[Developer]
ci(service)[CI]

zone prod[Production] in amber
  web(server)[Web app]
  db(database)[Orders DB]
end

step Push
  dev -> ci: git push
  say The developer pushes the release.

step Deploy
  ci -> prod: deploy v2
  prod --> ci: live
  say The release goes to the whole environment: every service in it is replaced.
  set Version = 2

step Check
  ci -> web: GET /health
  web --> ci: 200

step Roll back
  ci -> prod: deploy v1
`
const STORIES = {
  // what most stories look like
  plain: `story Why checkout was slow
subtitle Two reads, one cache.

you(laptop)[Browser]
api(server)[API]
db(database)[DB]

step Before
  you -> api: POST /checkout
  api -> db: SELECT prices
  db --> api: rows
  say Each checkout read the whole price list.
  set Checkout = 480 ms

step After
  you -> api: POST /checkout
  api --> you: 200 OK
  say Prices now come from a cache.
  idea Cache what you read twice.
  set Checkout = 35 ms after the first read of the price list

step Later
  you <-> api: keep-alive
`,
  // everything a writer can make long: titles, narration, the number of steps and of metrics, a word with no space,
  // the words of the legend, one of them markup, each cut where a name is
  long: `story What happens between the moment you press the button and the moment the receipt reaches your inbox, hop by hop
subtitle Every service on the way, what it waits for, and what it does when the one after it is slow or gone. ${WORD}
legend -> a request that goes on past the place where it is cut
legend --> <b>what comes back</b> & "more", cut

you(laptop)[Browser]
api(server)[API]
db(database)[DB]
${Array.from(
  { length: 12 },
  (_, i) => `
step Step ${i + 1} has a title long enough to need more than one line wherever it is shown
  you -> api: request ${i + 1}
  api -> db: query
  db --> api: rows
  say The first paragraph of the narration of this step, which goes on for a while to see where the lines end. ${WORD}
  say A second paragraph, because one is not always enough to say what a step does and why it is there.
  say A third one, so the narration is taller than the scene beside it.
  idea The one thing to remember from this step, said in a sentence that is not short either.
  set Metric number ${(i % 6) + 1} = ${i * 137} ms
`,
).join('')}`,
  // every kind of message, and no legend line: the legend says what each arrow does
  kinds: `story Paying for an order
subtitle Every arrow there is, and no word for any of them.

you(laptop)[Browser]
shop(server)[Shop]
bank(bank)[Bank]
mail(mail)[Receipt]

step Connect
  you <-> shop: keep-alive
  say The browser and the shop keep one connection open.

step Pay
  you -> shop: POST /pay
  shop -> bank: charge 40 EUR
  bank --> shop: paid
  say The shop asks the bank, which answers.
  set Paid = 40 EUR

step Paid, or not
  if shop -> mail: send it
  else shop --> you: declined
  say Paid, a receipt is sent. Declined, the browser is told.
`,
  // Four entries of the story's own, each called by a class of the player or of the drawing, one with no colour, one
  // too long, one that tries to be markup, and every arrow there is: which of them travel at each step, and none at
  // the last, which plays no message
  entries: `story A parcel, paid for and sent
subtitle Four things travel, each with a sign of its own, beside every arrow there is.
legend now[The order]
legend no[The money that goes from one bank to the other] in amber
legend route[<b>The parcel</b> & "box"] in sand
legend rest[A notice] in lilac
legend <-> both sides

you(laptop)[You]
shop(store)[Shop] in coral
bank(bank)[Bank] in amber
card(lock)[Card] in lilac
carrier(truck)[Carrier] in mint

step Order
  you -> shop as now: ==one== lamp
  and you <-> shop: a session
  say You order a lamp, in a session the two of you keep open.

step Pay
  card -> bank as no: ==40== EUR
  shop -> bank: is it ==paid==?
  bank --> shop as no: 40 EUR
  say The money goes through the bank.
  set Paid = 40 EUR

step Paid, or not
  if shop -> carrier: send it
  else shop --> you: declined
  say Paid, the lamp leaves. Declined, you are told.

step On its way
  shop -> carrier as route: the lamp
  carrier -> you as rest: arriving today
  carrier --> shop: ==delivered==
  say The carrier tells you when, and the shop when it is done.

step Done
  say Nothing travels any more.
`,
  // a still picture: nothing to step through and nothing to say
  bare: `story A still picture

app(service)[App]
db(database)[DB]
`,
  // icons: a badge on three shapes, an icon that is a kind, and a zone whose title has one, all of them marks but the
  // badge of the laptop
  icons: `story Resizing an upload
subtitle Each part wears the mark of what it is.

you(laptop)[You] icon globe

zone aws[AWS · eu-west-1] icon cloud-mark in amber
  files(storage)[Uploads] icon bucket-mark
  fn(lambda-mark)[Resize function]
end

db(database)[Orders DB] icon octo-mark

step Upload
  you -> files: PUT photo.jpg
  files -> fn: object created
  fn -> db: save sizes
  say The upload lands in the bucket, which calls the function, which writes the sizes it made.
  set Sizes = 3

step Done
  db --> fn: saved
  fn --> you: three sizes
`,
  // the flat view: the story of the issue that asked for it, four zones, two of them in a third, drawn flat
  flat: `story A nurse changes wards
subtitle The same desktop follows her from one screen to the next.

zone hospital[Main hospital]
  w4(laptop)[Ward 4 West]
  w6(laptop)[Ward 6 East]
end

lb(gateway)[Global balancer]

zone pod[Main campus · Pod A]
  zone servers[Horizon servers]
    conn(server)[Connection servers]
  end
  zone desks[Desktop cluster]
    vm(service)[Nursing desktops]
  end
end

ad(lock)[Active Directory]

step She taps her badge
  w4 -> lb: sign in
  say At the nurses' station of Ward 4 West, at the start of her round.
  set Sign-ins = 1

step Sent to pod A
  lb -> conn: a session, please
  conn <-> ad: who is she?
  say The balancer sends the wards to the main campus.

step Her session opens
  conn -> vm: a desktop
  vm --> w4: her screen
  say A spare desktop becomes hers, with her apps and her settings.

step She taps in on Ward 6 East
  w6 -> lb: sign in
  lb -> conn: the same session
  vm --> w6: her screen
  idea The session follows the badge, not the machine.
  set Sign-ins = 2
`,
  // a message to a zone and back, drawn on the floor and flat
  release: RELEASE,
  'release flat': RELEASE,
  // zones: two plates, one with a third in it, which comes with its actor at the second step
  zones: `story Signing in to a protected page
subtitle The browser never talks to AWS: the web server does.

zone aws[AWS · eu-west-1] in amber
  zone private[Private subnet]
    hook(chip)[Post-auth Lambda]
  end
  cognito(lock)[Amazon Cognito]
end

you(laptop)[Browser]

zone app[Web platform] in sky
  web(server)[Next.js]
  api(gateway)[Platform API]
end

step Ask for the page
  you -> web: GET /dashboard
  web -> cognito: is this session valid?
  say The web server asks Cognito about the cookie it was sent.
  set Round trips = 2

step Cognito runs its hook
  cognito -> hook: post-authentication
  hook --> cognito: claims
  cognito --> web: a token
  say The hook runs in the private subnet. Nothing outside AWS can call it.
  set Round trips = 4
`,
  // Three flows over one floor, each a story of its own on it: a metric in each of the first two, the title of the
  // second long enough to need two lines on a phone, a subtitle for each of them, and a last flow of one step
  flows: `story A shop
subtitle One map, and what goes through it.

customer(user)[Customer]
web(laptop)[Web shop]
orders(server)[Orders]
db(database)[Orders DB]
bank(bank)[Bank]

flow An order is placed
subtitle From the basket to the receipt.

step She pays
  customer -> web: pay
  web -> orders: place the order
  say She pays for what is in her basket.
  set Orders = 1

step The bank answers
  orders -> bank: charge the card
  bank --> orders: paid
  orders -> db: save the order
  say The order is saved once the bank has said yes.

flow A parcel never arrives, and its order is refunded weeks later
subtitle The same parts, the other way.

step He asks for his money
  customer -> web: refund
  web -> orders: cancel the order
  say He asks for his money back.
  set Refunds = 1

step The money goes back
  orders -> bank: give it back
  orders -> db: mark it refunded
  set Refunds = 1 parcel refunded in full this week

flow Every night

step The orders are counted
  orders -> db: count the day
  say A job counts the orders of the day.
`,
}

/**
 * The icons of the story with icons, as `findIcons` would find them in the packs of a page: one drawn in lines, in
 * `currentColor`, and four marks in colours of their own, two of them near black. None is a vendor's mark.
 */
const icon = (id: string, body: string): [string, FoundIcon] => [
  id,
  { id: `cases:${id}`, body, width: 24, height: 24, left: 0, top: 0 },
]
const ICONS = new Map([
  icon(
    'globe',
    '<g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.3 3 14.7 0 18M12 3c-3 3.3-3 14.7 0 18"/></g>',
  ),
  icon(
    'lambda-mark',
    '<rect width="24" height="24" rx="5" fill="#e8701a"/><path fill="none" stroke="#fff" stroke-width="2.5" d="M7 6h4l7 12M12 12l-5 7"/>',
  ),
  icon(
    'bucket-mark',
    '<rect width="24" height="24" rx="5" fill="#3f8a2f"/><path fill="#fff" d="M6 7h12l-1.7 11a1.5 1.5 0 0 1-1.5 1.3H9.2a1.5 1.5 0 0 1-1.5-1.3z"/>',
  ),
  icon(
    'cloud-mark',
    '<rect width="24" height="24" rx="5" fill="#1b1f27"/><path fill="#fff" d="M17 17H8a4 4 0 1 1 .8-7.9A5 5 0 0 1 18 11a3 3 0 0 1-1 6z"/>',
  ),
  icon(
    'octo-mark',
    '<path fill="#161614" d="M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zM7.5 8l2.2 2.2h4.6L16.5 8v7a4.5 4.5 0 0 1-9 0z"/>',
  ),
])

// a pointer made up here is not one the browser holds: there is nothing to capture
Element.prototype.setPointerCapture = () => {}

/** How each story is seen: those named flat from above, as `mount` sees a story asked for flat, the others on the floor. */
const seen = (story: keyof typeof STORIES) => (story.endsWith('flat') ? flat(tools) : isometric)

/** The height of the frame a canvas is given. */
const FRAME = 680

/**
 * The widths a player is measured at: a frame narrower than any phone, as a picture of a phone in a page is, three
 * phones, a narrow column, each side of the two layouts, a wide window.
 */
const WIDTHS = [260, 320, 360, 375, 560, BESIDE - 1, BESIDE, 900, 1200, 1600]

/** A colour in sRGB, as a canvas paints it: the browser gives a relative colour or a mix as `color(srgb …)`. */
const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
const srgb = (paint: string) => {
  pen.fillStyle = paint
  pen.fillRect(0, 0, 1, 1)
  return Array.from(pen.getImageData(0, 0, 1, 1).data.slice(0, 3))
}
/** The relative luminance of a colour, and the contrast of two, as WCAG works them out. */
const luminance = (paint: string) => {
  const [r, g, b] = srgb(paint).map((v) => {
    const c = v / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.05 + 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contrast = (a: string, b: string) => {
  const ratio = luminance(a) / luminance(b)
  return Math.max(ratio, 1 / ratio)
}

/**
 * How long each group of cases took, in milliseconds, in the order they are measured in: the cases of each story,
 * then each group after them. The test prints it, so a run says where the time of its page went.
 */
const took: [group: string, ms: number][] = []
let since = performance.now()
const lap = (group: string) => {
  const now = performance.now()
  took.push([group, Math.round(now - since)])
  since = now
}

const cases: Case[] = []
for (const story of Object.keys(STORIES) as (keyof typeof STORIES)[]) {
  for (const mode of MODES) {
    for (const width of WIDTHS) {
      // Each case in a part of the page of its own, put away once it is measured: a case lays out the page it is in,
      // and one at the end of a page of every case before it took several times as long. They are all shown again
      // once the last is measured, so the page is still the one to look at
      const part = document.body.appendChild(document.createElement('section'))
      const host = document.createElement('div')
      host.style.width = `${width}px`
      part.insertAdjacentHTML('beforeend', `<h2>${story} · ${width}px · ${mode}</h2>`)
      if (mode === 'canvas') {
        // a canvas fills the frame it is given, and what does not fit scrolls in that frame: as in the live editor
        const frame = document.createElement('div')
        frame.style.cssText = `width:${width}px;height:${FRAME}px;overflow:auto;scrollbar-width:none`
        host.style.height = '100%'
        frame.append(host)
        part.append(frame)
      } else part.append(host)
      // the page of the MCP server: its element has no height, and it lets the scene ask for this much
      if (mode === 'chat') host.style.setProperty('--tritone-scene', '440px')
      const projection = seen(story)
      let handle = mountStory(host, parseStory(STORIES[story]), { canvas: mode !== 'page' }, ICONS, projection)
      const { most } = projection.draw(parseStory(STORIES[story]), { icons: ICONS })
      const onStage = () => host.querySelector('.tts-stage svg')

      const frame = host.getBoundingClientRect()
      // Where a part stands in the layout. In a canvas a part with words has a patch of paper under it, which
      // reaches past the part by a margin under zero and takes no room: the part is its box less that reach.
      const box = (element: Element | null): Box | undefined => {
        if (!element?.getClientRects().length) return
        const { x, y, width: w, height: h } = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        const [top, right, bottom, left] = [
          style.marginTop,
          style.marginRight,
          style.marginBottom,
          style.marginLeft,
        ].map((margin) => Math.min(0, Number.parseFloat(margin)))
        return { x: x - frame.x - left, y: y - frame.y - top, w: w + left + right, h: h + top + bottom }
      }
      const zoomAt = (): Zoom | undefined => {
        const [zoom, ctl, nav, scene] = ['.tts-zoom', '.tts-ctl', '.tts-nav', '.tts-stage'].map((part) =>
          host.querySelector(part)?.getBoundingClientRect(),
        )
        if (!zoom?.width || !ctl || !scene) return undefined
        const middle = (at: DOMRect) => at.top + at.height / 2
        return {
          right: Math.round(ctl.right - zoom.right),
          line: nav?.width ? Math.round(middle(nav) - middle(zoom)) : undefined,
          over: Math.round(scene.bottom - zoom.bottom),
        }
      }
      const size = (selector: string) => {
        const element = host.querySelector(selector)
        return element ? Number.parseFloat(getComputedStyle(element).fontSize) : 0
      }
      const spill = Array.from(host.querySelectorAll<HTMLElement>('*'))
        // of what is shown: a drawing is cut by its own frame
        .filter((element) => element.getClientRects().length && !element.closest('svg'))
        .filter((element) => {
          const { left, right } = element.getBoundingClientRect()
          return left < frame.left - 1 || right > frame.right + 1 || element.scrollWidth > element.clientWidth + 1
        })
        .map((element) => element.className || element.tagName.toLowerCase())

      const parts = Object.fromEntries(
        PARTS.map((part) => [part, box(host.querySelector(SELECTORS[part]))]),
      ) as Case['parts']
      // the title and the line under it are blocks, as wide as their part whatever it is: only its height tells a
      // part that holds them from one stretched over the place it was given
      const head = host.querySelector('.tts-head')!
      // of what the part shows: the list of the flows of a story is closed, and takes no room
      const lines = Array.from(head.children).filter((line) => line.getClientRects().length)
      const loose =
        head.getBoundingClientRect().height -
        2 * Number.parseFloat(getComputedStyle(head).paddingTop) -
        (lines.at(-1)!.getBoundingClientRect().bottom - lines[0].getBoundingClientRect().top)
      const type = {
        title: size('.tts-title'),
        step: size('.tts-step'),
        say: size('.tts-side p:not(.tts-count)'),
        label: size('.tts-count'),
      }
      // The floor of a canvas goes on past the scene, under the words, and each part with words has a patch of
      // paper under it: the floor has to reach every edge of the player, and no patch may reach the scene.
      const svg = host.querySelector<SVGSVGElement>('.tts-stage svg')!
      const ground = svg.querySelector('.floor')!.getBoundingClientRect()
      const floor =
        getComputedStyle(svg).overflow === 'visible' &&
        ground.left <= frame.left &&
        ground.right >= frame.right &&
        ground.top <= frame.top &&
        ground.bottom >= frame.bottom
      const scene = svg.getBoundingClientRect()
      const covered = ['.tts-head', '.tts-chips', '.tts-legend', '.tts-nav', '.tts-side'].filter((selector) => {
        const patch = host.querySelector(selector)?.getBoundingClientRect()
        return (
          patch?.width &&
          patch.left < scene.right &&
          patch.right > scene.left &&
          patch.top < scene.bottom &&
          patch.bottom > scene.top
        )
      })
      const drawing = svg.viewBox.baseVal
      // a label is written 12 units tall in a box of 22, or of two lines, which says how tall it is: a name, since
      // from far a map writes the title of a zone in no other larger than its other labels
      const patch = svg.querySelector('.pill.name rect:not(.drop)')!
      const words = (patch.getBoundingClientRect().height * 12) / Number(patch.getAttribute('height'))
      const drawn = svg.getScreenCTM()!.a * 12
      // those that are shown, in a canvas all of them: the one of Motion is measured on its own
      const round = Array.from(host.querySelectorAll('.tts-btn:not(.tts-motion)'))
        .filter((button) => button.getClientRects().length)
        .map((button): [number, number] => {
          const { width: w, height: h } = button.getBoundingClientRect()
          return [w, h]
        })
      const nav: number[] = []
      const tall: number[] = []
      const fixed: Box[][] = []
      const legend = host.querySelector('.tts-legend')!
      const items = Array.from(legend.children, (item) => box(item)!)
      const hidden: string[] = []
      const edge: string[] = []
      // What the player shows a reader: every word, to the eye and to a screen reader, and what a pointer that waits on
      // a part is told. Not the stylesheet of the drawing, which names the kinds of message as classes
      const told = () => {
        const parts = Array.from(host.querySelectorAll('[aria-label],[title]'), (part) =>
          [part.getAttribute('aria-label'), part.getAttribute('title')].join(' '),
        )
        const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT)
        while (walk.nextNode())
          if (!walk.currentNode.parentElement?.closest('style')) parts.push(walk.currentNode.textContent ?? '')
        return parts.join(' ')
      }
      const shown = [told()]
      const rests: string[][] = []
      const steps = host.querySelectorAll<HTMLElement>('[data-step]')
      // The browser in plain and Orders across all three flows stand on the same cell throughout.
      const actor = story === 'plain' ? 'you' : story === 'flows' ? 'orders' : undefined
      const steady = ['.tts-chips', '.tts-legend', '.tts-side', '.tts-stage']
      if (actor) steady.push(`[data-actor="${actor}"]`)
      for (const step of steps) {
        step.click()
        shown.push(told())
        rests.push(Array.from(host.querySelectorAll('.tts-legend .rest'), (entry) => entry.textContent ?? ''))
        const at = box(host.querySelector('.tts-nav'))
        if (at) nav.push(at.y)
        tall.push(host.getBoundingClientRect().height)
        fixed.push(steady.map((part) => box(host.querySelector(part))!))
        // Where the browser draws each shape, less the shadow it stands on, and the box of each label: a pixel of
        // one over the other is the line around them, more is a label over a shape.
        // Not a shape that leaves the stage, as one does when a flow opens after another: it shrinks into its place
        // On a map a name is written on the card of its actor, beside its picture: its words, which its box keeps
        // room around, lie over no picture, and any other label over no card
        for (const label of host.querySelectorAll('.tts-stage :is(.pill.message, .pill.name, .pill.zone)')) {
          const own = label.matches('.flat .pill.name')
          const words = label.querySelector(own ? 'text' : 'rect:not(.drop)')!.getBoundingClientRect()
          for (const part of host.querySelectorAll(
            `.tts-stage .token[data-actor] > :not(.shadow${own ? ', .tile' : ''})`,
          )) {
            const shape = part.getBoundingClientRect()
            if (
              shape.left < words.right - 1 &&
              shape.right > words.left + 1 &&
              shape.top < words.bottom - 1 &&
              shape.bottom > words.top + 1
            )
              hidden.push(`${label.textContent} over ${part.parentElement!.getAttribute('data-actor')}`)
          }
        }
        // the route of the release ends on the edge, past its line that plays: its first message is sent by CI
        if (!story.startsWith('release') || step.dataset.step !== '1') continue
        const drawing = host.querySelector<SVGSVGElement>('.tts-stage svg')!
        const line = drawing.querySelector<SVGPathElement>('.route.now')!
        const end = line.getPointAtLength(line.getTotalLength()).matrixTransform(drawing.getScreenCTM()!)
        const reach = 10 * drawing.getScreenCTM()!.a
        for (const label of host.querySelectorAll('.tts-stage .pill')) {
          const words = label.querySelector('rect:not(.drop)')?.getBoundingClientRect()
          if (
            words &&
            words.left < end.x + reach - 1 &&
            words.right > end.x - reach + 1 &&
            words.top < end.y + reach - 1 &&
            words.bottom > end.y - reach + 1
          )
            edge.push(label.textContent!)
        }
      }
      const rail = host.querySelector('.tts-steps')?.getBoundingClientRect()
      const last = host.querySelector('[aria-current=step]')?.getBoundingClientRect()
      const current = !rail || !last || (last.left >= rail.left - 1 && last.right <= rail.right + 1)
      steps[0]?.click()
      const asWritten = parseStory(STORIES[story])
      const titles = asWritten.steps.map((step) => step.title)
      const flows = asWritten.flows ?? []
      const bars = {
        words: host.querySelector('.tts-steps')?.textContent ?? '',
        tall: Math.max(0, ...Array.from(steps, (step) => step.getBoundingClientRect().height)),
        // A mark the row shows: a step's, or a group's, named for the steps it holds, up to the next mark. In a story
        // with flows a step is numbered in its flow, and a group is a flow, named for it
        named: Array.from(steps)
          .filter((step) => step.getClientRects().length)
          .every((step, i, shown) => {
            const at = Number(step.dataset.step)
            const group = step.parentElement!.classList.contains('group')
            const f = flows.filter((flow) => flow.first <= at).length - 1
            const name = group
              ? flows.length
                ? `Flow ${String.fromCharCode(65 + f)}: ${flows[f].title}`
                : `Steps ${at + 1} to ${shown[i + 1]?.dataset.step ?? steps.length}`
              : `Step ${at + 1 - (flows[f]?.first ?? 0)}: ${titles[at]}`
            return step.getAttribute('aria-label') === name && step.title === (group ? name : titles[at])
          }),
      }
      const grouped = host.querySelectorAll('.tts-steps .group:not([hidden])').length

      const film = host.querySelector('.tts-motion')
      const paint = film && getComputedStyle(film)
      const motion = film &&
        paint && {
          w: film.getBoundingClientRect().width,
          h: film.getBoundingClientRect().height,
          named: Boolean(film.querySelector('span')!.getClientRects().length),
          paint: [paint.backgroundImage.split('(')[0], paint.animationName],
          set: [] as boolean[],
        }
      const { canSetMotion, canSetBare, canSetLinks } = handle.getSnapshot()
      const offers = [hasChoices(handle), canSetMotion, canSetBare, canSetLinks]

      // the scene alone: one press puts the words away, the next one brings them back
      let alone: Alone | undefined
      const eye = host.querySelector<HTMLElement>('[data-do=bare]')
      if (eye) {
        const says = () => `${eye.getAttribute('aria-label')} ${eye.getAttribute('aria-pressed')}`
        const all = () => JSON.stringify(PARTS.map((part) => box(host.querySelector(SELECTORS[part]))))
        const [first, before] = [says(), all()]
        eye.click()
        const away = all()
        const { left, right } = host.getBoundingClientRect()
        alone = {
          says: [first, says()],
          words: ['head', 'chips', 'legend', 'side', 'keys'].filter((part) =>
            box(host.querySelector(SELECTORS[part as keyof typeof SELECTORS])),
          ),
          stage: [parts.stage!, box(host.querySelector('.tts-stage'))!],
          ctl: [parts.ctl!, box(host.querySelector('.tts-ctl'))!],
          zoom: zoomAt(),
          nav: Boolean(box(host.querySelector('.tts-nav'))) === Boolean(parts.nav),
          fits: Array.from(host.querySelectorAll('.tts-body>*')).every((part) => {
            const at = part.getBoundingClientRect()
            return !at.width || (at.left >= left - 13 && at.right <= right + 13)
          }),
          same: false,
          set: [],
        }
        eye.click()
        alone.says.push(says())
        alone.same = all() === before
        // the same through the handle of the page, and back with Escape
        if (!hasChoices(handle)) throw new Error('player.cases.ts: a canvas has no handle of choices')
        handle.setBare(true)
        alone.set.push(says() === alone.says[1] && all() === away)
        const shown = onStage()
        handle.setBare(true)
        alone.set.push(says() === alone.says[1] && onStage() === shown)
        host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
        alone.set.push(says() === first && all() === before)
      }

      // every link at once: one press puts everyone on the stage and every route in the ink, the next takes them back
      let wired: Wired | undefined
      const all = host.querySelector<HTMLElement>('[data-do=links]')
      if (all) {
        const says = () => `${all.getAttribute('aria-label')} ${all.getAttribute('aria-pressed')}`
        const shows = () => {
          const routes = host.querySelectorAll<SVGElement>('.tts-stage .route:not(.now)')
          return {
            actors: host.querySelectorAll('.tts-stage [data-actor]').length,
            routes: routes.length,
            ink: routes[0] ? getComputedStyle(routes[0]).opacity : '',
            step: host.querySelector('.tts-count')?.textContent ?? '',
          }
        }
        wired = { says: [says()], shows: [shows()], set: [] }
        for (let press = 0; press < 2; press++) {
          all.click()
          wired.says.push(says())
          wired.shows.push(shows())
        }
        // the same through the handle of the page
        if (!hasChoices(handle)) throw new Error('player.cases.ts: a story has no handle of choices')
        const said = () => JSON.stringify([says(), shows()])
        handle.setLinks(true)
        wired.set.push(said() === JSON.stringify([wired.says[1], wired.shows[1]]))
        const shown = onStage()
        handle.setLinks(true)
        wired.set.push(onStage() === shown)
        handle.setLinks(false)
        wired.set.push(said() === JSON.stringify([wired.says[2], wired.shows[2]]))
      }

      let back: Back | undefined
      let refused: boolean[] | undefined
      if (host.querySelector('[data-do=reset]')) {
        const button = () => host.querySelector<HTMLElement>('[data-do=reset]')!
        const off = () => !button().getClientRects().length
        // from the corner of the player: the keyboard on a button brings it in sight, and the page scrolls
        const spots = () => {
          const corner = host.getBoundingClientRect()
          return Array.from(host.querySelectorAll('[data-actor]'), (actor) => {
            const { x, y } = actor.getBoundingClientRect()
            return `${Math.round(x - corner.x)},${Math.round(y - corner.y)}`
          }).join(' ')
        }
        let moved: { id?: string; at: Record<string, [number, number] | []> } = { at: {} }
        let told = 0
        host.addEventListener('tritone:move', (event) => {
          moved = (event as CustomEvent).detail
          told++
        })
        // the text of the story on the stage, which a holder writes each move into
        let text = STORIES[story]
        /** A pointer takes the actor in place `nth` of the drawing, or the one called `nth`, that many cells away. */
        const drag = (nth: number | string, cols: number, rows: number) => {
          const actor =
            typeof nth === 'string'
              ? host.querySelector(`[data-actor=${nth}]`)!
              : host.querySelectorAll('[data-actor]')[nth]
          const stage = host.querySelector('.tts-stage')!
          const { x, y, width, height } = actor.getBoundingClientRect()
          // by the way of the drawing on the stage: on a map a row nobody stands on is not as tall as the others
          const now = parseStory(text)
          const [way, from] = [projection.of(now), projection.place(now).get(actor.getAttribute('data-actor')!)!]
          const [here, there] = [way.at(from[0], from[1]), way.at(from[0] + cols * CELL, from[1] + rows * CELL)]
          const [u, v] = [there[0] - here[0], there[1] - here[1]]
          const k = host.querySelector<SVGSVGElement>('.tts-stage svg')!.getScreenCTM()!.a
          const send = (to: Element, type: string, clientX: number, clientY: number) =>
            to.dispatchEvent(new PointerEvent(type, { pointerId: 1, isPrimary: true, clientX, clientY, bubbles: true }))
          send(actor, 'pointerdown', x + width / 2, y + height / 2)
          send(stage, 'pointermove', x + width / 2 + u * k, y + height / 2 + v * k)
          send(stage, 'pointerup', x + width / 2 + u * k, y + height / 2 + v * k)
          // let go, the actor glides from the pointer into its cell, or back to the one it was refused from: it is
          // read once it is there
          for (const part of host.querySelectorAll('.tts-stage :is([data-actor], .pill.name)'))
            for (const glide of part.getAnimations()) glide.finish()
        }
        const press = () => {
          button().focus()
          button().click()
        }
        const first = spots()
        // an actor in no zone, taken to a cell of a plate nobody stands on: the drop is refused. The browser onto the
        // plate of AWS, on the floor; the balancer onto the plate of the pod, flat
        const outside = { zones: ['you', 'aws'], flat: ['lb', 'pod'] }[story as string]
        if (outside) {
          const zoned = parseStory(STORIES[story])
          const placed = projection.place(zoned)
          const cell = (id: string) => placed.get(id)!.map((value) => Math.round(value / CELL))
          const taken = zoned.actors.map((actor) => String(cell(actor.id)))
          const [c0, r0, c1, r1] = plates(zoned, placed).get(outside[1])!
          let free = [0, 0]
          for (let col = Math.ceil(c0); col <= c1; col++) {
            for (let row = Math.ceil(r0); row <= r1; row++) if (!taken.includes(`${col},${row}`)) free = [col, row]
          }
          const [col, row] = cell(outside[0])
          drag(outside[0], free[0] - col, free[1] - row)
          refused = [spots() === first, told === 0, off()]
        }
        back = {
          off: [off()],
          told: false,
          home: false,
          text: [false, false],
          focus: [],
          page: { has: false, can: [], told: [], same: false, kept: false },
        }
        // The two moves: the first actor two cells along one way, the second two along the other. Flat, where those
        // cells are taken, the directory and the balancer one along each, to a cell of no zone
        const moves: [number | string, number, number][] =
          story === 'flat'
            ? [
                ['ad', 1, 0],
                ['lb', 1, 0],
              ]
            : [
                [0, 0, 2],
                [1, 2, 0],
              ]

        // nobody holds the text: the player is the only one that knows where the actors were
        drag(...moves[0])
        back.off.push(off())
        press()
        back.off.push(off())
        back.told = moved.id === undefined && Object.values(moved.at).every((place) => !place.length)
        back.home = spots() === first
        back.focus.push(document.activeElement === host)

        // a holder of the text: what it is told is written into the text, and the text is mounted again
        const held = (changed = (text: string) => text) => {
          text = changed(arrange(text, moved.at))
          handle = mountStory(host, parseStory(text), { canvas: true }, ICONS, projection)
        }
        drag(...moves[0])
        held()
        drag(...moves[1])
        held()
        back.text[0] = text !== STORIES[story]
        back.off.push(off())
        press()
        held()
        back.text[1] = text === STORIES[story]
        back.off.push(off())
        back.focus.push(document.activeElement === host)

        // the same from a button of the page, through the handle: what its snapshot says, the one move it tells, the
        // text given back, and the keyboard left on the button. The handle a later mount replaced tells nothing, and
        // neither does the command with every actor home
        // the button is under the player, and brings no scroll: the page scrolled, the cases after this one would be
        // measured as it scrolls back while their player changes height
        const page = host.parentElement!.appendChild(document.createElement('button'))
        page.focus({ preventScroll: true })
        const can = () => hasPositions(handle) && handle.getSnapshot().canResetPositions
        const command = () => {
          const before = told
          if (hasPositions(handle)) handle.resetPositions()
          return told - before
        }
        back.page.has = hasPositions(handle)
        back.page.can.push(can())
        drag(...moves[0])
        held()
        const replaced = handle
        drag(...moves[1])
        held()
        back.page.can.push(can())
        const current = handle
        handle = replaced
        back.page.told.push(command())
        handle = current
        back.page.told.push(command())
        back.page.can.push(can())
        held()
        back.page.can.push(can())
        back.page.same = text === STORIES[story]
        back.page.told.push(command())
        back.page.kept = document.activeElement === page
        page.remove()

        // a text the writer changed is another text: its actors are where it says, and that is where they start
        drag(...moves[0])
        held((text) => text.replace('story ', 'story Now '))
        back.off.push(off())
        // the page is left as it was measured
        handle = mountStory(host, parseStory(STORIES[story]), { canvas: true }, ICONS, projection)
      }

      // the theme of the stage is asked for, one and then the other: the colours of the plates follow it
      const icons =
        story === 'icons'
          ? ['light', 'dark'].map((scheme) => {
              host.style.setProperty('--tritone-scheme', scheme)
              const fill = (part: Element) => getComputedStyle(part).fill
              const plate = host.querySelector('.tts-stage .back:not(.own)')!
              const line = plate.nextElementSibling!
              return {
                plate: fill(plate),
                line: getComputedStyle(line).color,
                // the card of a plinth is also in the copy under the shape, its contour
                marks: Array.from(host.querySelectorAll('.tts-stage .back.own:not(.rim *)'), fill),
              }
            })
          : undefined
      const answers =
        story === 'release'
          ? ['light', 'dark'].flatMap((scheme) => {
              host.style.setProperty('--tritone-scheme', scheme)
              return [1, 3].map((step) => {
                host.querySelector<HTMLElement>(`[data-step="${step}"]`)!.click()
                const paint = (selector: string, what: 'stroke' | 'fill') =>
                  getComputedStyle(host.querySelector(`.tts-stage ${selector}`)!)[what]
                return [paint('.edge', 'stroke'), paint('.pill.zone .on', 'fill'), paint('.route:not(.now)', 'stroke')]
              })
            })
          : undefined
      // and so do the colours of the signs of the entries, in the legend and along a route, at a step that carries each
      const parsed = parseStory(STORIES[story])
      let colours: Case['colours']
      if (story === 'entries' && width === 900 && mode === 'page') {
        colours = ['light', 'dark'].map((scheme) => {
          host.style.setProperty('--tritone-scheme', scheme)
          const paper = getComputedStyle(host).backgroundColor
          return parsed.steps.flatMap((step, at) => {
            host.querySelector<HTMLElement>(`[data-step="${at}"]`)!.click()
            const svg = host.querySelector('.tts-stage svg')!
            const packets = svg.querySelectorAll('.pkt')
            // The line of each message, in the order of the messages: the one that grows under its dot, or, for the
            // way a condition does not take, the broken one that comes into sight. A line is whole, with a tip of its
            // own, only while its message is the last said on its route, so not every message has that one
            const lines = Array.from(svg.querySelectorAll<SVGPathElement>('.route.now:not(.out)')).filter(
              (line) => line.hasAttribute('pathLength') || line.classList.contains('no'),
            )
            return lines.map((path, i) => {
              const { from, kind, carries } = step.messages[i]
              const sign = packets[i].classList[1]
              const entry = parsed.entries!.findIndex(({ id }) => id === carries)
              const source =
                entry >= 0
                  ? host.querySelectorAll('.tts-legend li')[entry]
                  : kind === 'both'
                    ? svg.querySelector('.pkt.both')!
                    : svg.querySelector(`[data-actor="${from}"]`)!
              const key = carries ? undefined : getComputedStyle(host.querySelector(`.tts-legend .${kind} i`)!)
              const growing = kind === 'no' ? null : path
              const packet = getComputedStyle(packets[i])
              const label = svg.querySelectorAll('.pill.message:not(.out)')[i]
              const rect = getComputedStyle(label.querySelector('rect:not(.drop)')!)
              const patch = rect.fill
              const mark = label.querySelector('.hl')
              const words = getComputedStyle(label.querySelector('text')!).fill
              // A marker resolves currentColor against its own ink. The line must supply an independent stroke.
              path.style.color = paper
              const tip = !carries && (kind === 'returns' || kind === 'no') ? '#tritone-open' : '#tritone-tip'
              const stroke = getComputedStyle(path).stroke
              return {
                sign,
                source: getComputedStyle(source).getPropertyValue('--k'),
                tone: getComputedStyle(path).getPropertyValue('--k'),
                packetTone: packet.getPropertyValue('--k'),
                labelTone: getComputedStyle(label).getPropertyValue('--k'),
                paper,
                outline: rect.stroke,
                filled: key && key.backgroundColor === key.borderTopColor,
                stroke,
                growing: growing ? getComputedStyle(growing).stroke : undefined,
                tip: getComputedStyle(svg.querySelector(`${tip} path`)!).fill,
                packet: sign === 'returns' || sign === 'no' ? packet.stroke : packet.fill,
                patch,
                line: contrast(stroke, paper),
                words: contrast(words, patch),
                mark: contrast(words, mark ? getComputedStyle(mark).fill : patch),
              }
            })
          })
        })
      }
      const entries =
        story === 'entries'
          ? ['light', 'dark'].map((scheme) => {
              host.style.setProperty('--tritone-scheme', scheme)
              return parsed.entries!.map(({ id }, i) => {
                const at = parsed.steps.findIndex((step) => step.messages.some((m) => m.carries === id))
                host.querySelector<HTMLElement>(`[data-step="${at}"]`)!.click()
                const sign = host.querySelectorAll('.tts-legend li')[i].querySelector('path')!
                const run = host.querySelector(`.tts-stage .pkt.${SHAPES[i][0]}`)!
                return {
                  legend: getComputedStyle(sign).fill,
                  route: getComputedStyle(run).fill,
                  same: sign.getAttribute('d') === run.getAttribute('d'),
                }
              })
            })
          : undefined
      host.querySelector<HTMLElement>('[data-step="0"]')?.click()
      host.style.removeProperty('--tritone-scheme')
      // Motion set by the page, last, since its camera goes on with the step: on as its control says, the same value
      // again draws nothing, and off as its control says
      if (motion && hasChoices(handle)) {
        const says = () =>
          `${host.querySelector('.tts-motion')!.getAttribute('aria-pressed')} ${host.classList.contains('tritone-motion')}`
        handle.setMotion(true)
        motion.set.push(says() === 'true true' && handle.getSnapshot().motion)
        const shown = onStage()
        handle.setMotion(true)
        motion.set.push(onStage() === shown)
        handle.setMotion(false)
        motion.set.push(says() === 'false false' && !handle.getSnapshot().motion)
      }

      const heavy = (parts: string) => [
        ...new Set(
          // a shape is in a group of its own, which makes it a little smaller than its kind draws it
          Array.from(host.querySelectorAll(`.tts-stage .token>g>${parts}`), (part) => {
            const style = getComputedStyle(part)
            return `${style.strokeWidth} ${style.vectorEffect}`
          }),
        ),
      ]
      cases.push({
        story,
        width,
        mode,
        parts,
        spill,
        type,
        loose,
        shape: drawing.height / drawing.width,
        round,
        nav,
        tall,
        fixed,
        items,
        patch: getComputedStyle(legend).backdropFilter !== 'none',
        current,
        steps: bars,
        grouped,
        legend: {
          name: host.querySelector('.tts-legend')!.getAttribute('aria-label'),
          words: Array.from(host.querySelectorAll('.tts-legend li'), (entry) => entry.textContent ?? ''),
        },
        rests,
        // a name the text of the story says, or the legend says of an arrow by itself, is a word, and may be shown
        leaks: [
          ...['goes', 'returns', 'both', 'yes', 'no', 'request', 'response', 'handshake'],
          ...SHAPES.map(([shape]) => shape),
        ].filter((name) => {
          const word = new RegExp(`\\b${name}\\b`, 'i')
          return shown.some((text) => word.test(text)) && !word.test(`${STORIES[story]} ${WORDS}`)
        }),
        floor,
        covered,
        hidden,
        edge: story.startsWith('release') ? edge : undefined,
        words,
        drawn,
        most,
        // of the drawing on the stage now, which a case may have written again since it was measured
        far: host.querySelector('.tts-stage')!.classList.contains('far'),
        left: Array.from(host.querySelectorAll('.tts-stage .pill.name')).filter(
          (name) => getComputedStyle(name).visibility === 'hidden',
        ).length,
        line: [heavy(':is(.t,.l,.r)'), heavy('.rim>*')],
        dark: [
          ...new Set(
            Array.from(
              host.querySelectorAll('.tts-stage .token :is(polygon,path):is(.bezel,.bezel *):not(.ridge)'),
              (part) => getComputedStyle(part).fill,
            ),
          ),
        ],
        back,
        refused,
        hovers: matchMedia('(hover: hover)').matches,
        zoom: zoomAt(),
        zooms: Array.from(host.querySelectorAll('.tts-zoom>button')).filter((button) => button.getClientRects().length)
          .length,
        motion: motion || undefined,
        offers,
        alone,
        wired,
        icons,
        answers,
        entries,
        colours,
      })
      part.hidden = true
    }
  }
  lap(`cases of ${story}`)
}

/**
 * The row of a story of 35 steps, more than the widest row has a mark for, and of one of 100, at every width, in a
 * page and as a canvas, which a chat frames as wide. Two actors, and a message at each step.
 */
const marked: Row[] = []
for (const count of [35, 100]) {
  const steps = Array.from({ length: count }, (_, i) => `\nstep Call ${i + 1}\n  you -> api: call ${i + 1}\n`)
  const story = `story ${count} steps\n\nyou(laptop)[Browser]\napi(server)[API]\n${steps.join('')}`
  for (const mode of ['page', 'canvas'] as const) {
    for (const width of WIDTHS) {
      // in a part of the page of its own, put away once it is measured, as each case above
      const part = document.body.appendChild(document.createElement('section'))
      part.insertAdjacentHTML('beforeend', `<h2>${count} steps · ${width}px · ${mode}</h2>`)
      const host = part.appendChild(document.createElement('div'))
      host.style.cssText = `width:${width}px${mode === 'canvas' ? `;height:${FRAME}px` : ''}`
      mountStory(host, parseStory(story), { canvas: mode === 'canvas' })
      const rail = host.querySelector<HTMLElement>('.tts-steps')!
      const shown = () => Array.from(rail.querySelectorAll('button')).filter((mark) => mark.getClientRects().length)
      const row: Row = { count, width, mode, out: [], more: [], at: [], least: 0, gap: 0, names: [] }
      row.least = Math.min(...shown().map((mark) => mark.getBoundingClientRect().width))
      row.gap = Number.parseFloat(getComputedStyle(rail).columnGap)
      row.names = shown().map((mark) => mark.getAttribute('aria-label')!)
      for (let step = 0; step < count; step++) {
        if (step) host.querySelector<HTMLElement>('.tts-nav>.go')!.click()
        const { left, right } = rail.getBoundingClientRect()
        const marks = shown().map((mark) => mark.getBoundingClientRect())
        const at = rail.querySelector('[aria-current=step]')!.getBoundingClientRect()
        row.out.push(marks.filter((mark) => mark.left < left - 0.5 || mark.right > right + 0.5).length)
        row.more.push(rail.scrollWidth - rail.clientWidth)
        row.at.push(at.left + at.width / 2 - left)
      }
      marked.push(row)
      // left at a step with groups behind it and ahead of it, for whoever looks at the page
      host.querySelector<HTMLElement>(`[data-step="${Math.round(count * 0.4)}"]`)!.click()
      part.hidden = true
    }
  }
}
lap('rows')

/**
 * A story of three flows, in a page and as a canvas, on a phone and in a wide window: what its player says at the first
 * step and at the last of the first flow, the list its control opens, the second flow chosen there, Next to the end and
 * Back, and the story mounted again on its fourth step. Made-up presses: they move no keyboard, which `canvas.test.ts`
 * holds under real keys, a real mouse and a finger.
 */
const flowing: Flowing[] = []
for (const mode of ['page', 'canvas'] as const) {
  for (const width of [375, 1200]) {
    const part = document.body.appendChild(document.createElement('section'))
    part.insertAdjacentHTML('beforeend', `<h2>flows · ${width}px · ${mode}</h2>`)
    const host = part.appendChild(document.createElement('div'))
    host.style.cssText = `width:${width}px${mode === 'canvas' ? `;height:${FRAME}px` : ''}`
    const mount = (step?: number) => mountStory(host, parseStory(STORIES.flows), { canvas: mode === 'canvas', step })
    mount()
    const control = () => host.querySelector<HTMLElement>('.tts-flow')!
    const list = () => host.querySelector<HTMLElement>('.tts-flows')!
    const press = (selector: string) => host.querySelector<HTMLElement>(selector)!.click()
    const said = (): Said => {
      const corner = host.getBoundingClientRect()
      const { x, y, width: w, height: h } = control().getBoundingClientRect()
      return {
        count: host.querySelector('.tts-count')!.textContent!,
        name: control().getAttribute('aria-label')!,
        row: Array.from(
          host.querySelectorAll('.tts-steps li:not([hidden]) button'),
          (mark) => `${mark.getAttribute('aria-label')}${mark.getAttribute('aria-current') ? ' (current)' : ''}`,
        ),
        metrics: Array.from(
          host.querySelectorAll('.tts-chips li'),
          (chip) => `${chip.querySelector('small')!.textContent} = ${chip.querySelector('b')!.textContent}`,
        ),
        next: host.querySelector('.tts-nav>.go')!.getAttribute('aria-label')!,
        actors: host.querySelectorAll('.tts-stage [data-actor]').length,
        control: { x: x - corner.x, y: y - corner.y, w, h },
      }
    }
    const first = [said()]
    press('[data-step="1"]')
    first.push(said())
    // The list has the window under the control, less 14 pixels, and never less than two flows. The page is scrolled
    // until the control has 214 pixels under it, which leaves the list less room than its flows need, as a reader who
    // scrolled there, then 114, less than two flows: the same on every machine, whatever its window and its fonts. The
    // section has the height of the window over and under it to scroll in
    part.style.padding = '100vh 0'
    const open = (room: number) => {
      scrollBy(0, control().getBoundingClientRect().bottom - (document.documentElement.clientHeight - 14 - room))
      control().click()
    }
    open(200)
    const { left, right, top, bottom } = list().getBoundingClientRect()
    const items = Array.from(list().querySelectorAll<HTMLElement>('[data-flow]'))
    const listed = {
      open: list().matches(':popover-open'),
      left,
      right,
      bottom,
      window: [document.documentElement.clientWidth, document.documentElement.clientHeight] as [number, number],
      below: top - control().getBoundingClientRect().bottom,
      // each in sight in turn, as a reader scrolls the list to it
      over: items.every((item) => {
        item.scrollIntoView({ block: 'nearest' })
        const { x, y, width: w, height: h } = item.getBoundingClientRect()
        return item.contains(document.elementFromPoint(x + w / 2, y + h / 2))
      }),
      items: items.map(
        (item) =>
          `${Array.from(item.children, (line) => line.textContent).join(' · ')}${item.getAttribute('aria-current') === 'true' ? ' (current)' : ''}`,
      ),
    }
    list().hidePopover()
    open(100)
    const least = list().getBoundingClientRect().height
    part.style.padding = ''
    scrollTo(0, 0)
    press('[data-flow="1"]')
    const chosen = { ...said(), open: list().matches(':popover-open') }
    const walk: Said[] = []
    for (const go of ['.tts-nav>.go', '.tts-nav>.go']) {
      press(go)
      walk.push(said())
    }
    // the last step of the last flow
    const end = host.querySelector<HTMLButtonElement>('.tts-nav>.go')!.disabled
    press('[data-go="-1"]')
    walk.push(said())
    mount(3)
    flowing.push({ width, mode, first, list: { ...listed, least }, chosen, walk, end, asked: said() })
    part.hidden = true
  }
}
lap('flows')

/**
 * A platform in groups three deep, a node in none with an icon, a note of two lines and a group with no node of its own
 * but the group in it: the graph the map of the cases is drawn from.
 */
const PLATFORM: Graph = {
  type: 'flowchart-v2',
  nodes: [
    { id: 'customer', label: 'Customer', icon: 'globe' },
    { id: 'web', label: 'Web shop', group: 'cloud', in: 'shop' },
    { id: 'cart', label: 'Cart', group: 'cloud', in: 'shop', note: 'Keeps a basket for a day.\nNever charges a card.' },
    { id: 'orders', label: 'Orders', group: 'cloud', in: 'shop' },
    { id: 'cache', label: 'Cache', group: 'cloud', in: 'data' },
    { id: 'db', label: 'Orders DB', group: 'cloud', in: 'data' },
    { id: 'bank', label: 'Bank', group: 'partners' },
  ],
  groups: [
    { id: 'cloud', label: 'Cloud' },
    { id: 'partners', label: 'Partners' },
  ],
  inner: [
    { id: 'services', label: 'Services', in: 'cloud' },
    { id: 'shop', label: 'Shop', in: 'services' },
    { id: 'data', label: 'Data', in: 'cloud' },
  ],
  edges: [
    { from: 'customer', to: 'web', label: 'opens' },
    { from: 'web', to: 'cart', label: 'basket' },
    { from: 'web', to: 'orders', label: 'checkout' },
    { from: 'cart', to: 'cache', label: 'reads' },
    { from: 'orders', to: 'db', label: 'writes', both: true },
    { from: 'orders', to: 'bank', label: 'charges' },
  ],
}

/**
 * The map of `PLATFORM`, handed to the player as the model `flat` hands it, in a page and as a canvas, on a phone,
 * on each side of `BESIDE` and in a wide window. Made-up presses and keys: `canvas.test.ts` has a real mouse, a
 * finger and real keys.
 */
const mapped: Mapped[] = []
for (const mode of ['page', 'canvas'] as const) {
  for (const width of [375, BESIDE - 1, BESIDE, 1200]) {
    const part = document.body.appendChild(document.createElement('section'))
    part.insertAdjacentHTML('beforeend', `<h2>a map · ${width}px · ${mode}</h2>`)
    const host = part.appendChild(document.createElement('div'))
    host.style.cssText = `width:${width}px${mode === 'canvas' ? `;height:${FRAME}px` : ''}`
    let moves = 0
    host.addEventListener('tritone:move', () => moves++)
    const canvas = mode === 'canvas'
    const handle = mountStory(
      host,
      mapOf(PLATFORM, new Map()),
      { canvas, model: 'flat' },
      ICONS,
      flat(tools),
      sideOf(PLATFORM, ICONS, canvas),
    )
    if (!hasSelection(handle)) throw new Error('player.cases.ts: a map has no handle that selects')
    const corner = host.getBoundingClientRect()
    const box = (selector: string): Box => {
      const { x, y, width: w, height: h } = host.querySelector(selector)!.getBoundingClientRect()
      return { x: x - corner.x, y: y - corner.y, w, h }
    }
    const actor = (id: string) => host.querySelector<SVGElement>(`.tts-stage [data-actor="${id}"]`)!
    // a press that moves nothing, down and up in the middle of what it lands on
    const press = (on: Element) => {
      const { x, y, width: w, height: h } = on.getBoundingClientRect()
      const at = { pointerId: 1, isPrimary: true, button: 0, clientX: x + w / 2, clientY: y + h / 2, bubbles: true }
      for (const type of ['pointerdown', 'pointerup']) on.dispatchEvent(new PointerEvent(type, at))
    }
    const key = (on: Element, key: string) =>
      on.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
    const read = (): Picked => ({
      side: Array.from(host.querySelectorAll('.tts-side :is(p, li)'), (line) => line.textContent).join(' | '),
      pressed: Array.from(
        host.querySelectorAll<SVGElement>('.tts-stage [aria-pressed=true]'),
        (one) => one.dataset.actor!,
      ),
      focus: (document.activeElement as SVGElement | null)?.dataset?.actor,
    })
    // the keyboard is nowhere yet: it may still be in the case before, which is put away
    ;(document.activeElement as HTMLElement | null)?.blur()
    const said = [read()]
    const selected: Mapped['selected'] = [hasSelection(handle), handle.getSnapshot().selected]
    const sight = (selector: string) =>
      Array.from(host.querySelectorAll(`.tts-stage ${selector}`)).filter((one) =>
        one.checkVisibility({ visibilityProperty: true }),
      )
    const over = [sight('.pkt.stream').length]
    for (const [i, step] of [
      () => press(actor('cart')),
      () => host.querySelector<HTMLElement>('.tts-side [data-id="cache"]')!.click(),
      () => key(actor('web'), 'Enter'),
      () => key(actor('web'), 'Escape'),
      () => press(actor('cart')),
      () => press(actor('cart')),
      () => press(actor('cart')),
      () => press(host.querySelector('.tts-stage')!),
    ].entries()) {
      step()
      said.push(read())
      selected.push(handle.getSnapshot().selected)
      // the streams of the links of the first node picked, which stand out with them
      if (!i) over.push(sight('.pkt.stream').length)
    }
    // a button of the page selects a node, the same one again and none, and keeps the keyboard
    const page = part.appendChild(document.createElement('button'))
    page.focus()
    const commanded: string[] = []
    for (const id of ['orders', 'orders', undefined]) {
      handle.select(id)
      const { side, pressed } = read()
      commanded.push(
        `${handle.getSnapshot().selected} · ${pressed.join() || 'none'} · ${side.split(' | ')[1] ?? side} · ${document.activeElement === page ? 'page' : 'moved'}`,
      )
    }
    page.remove()
    const svg = host.querySelector('.tts-stage svg')!
    mapped.push({
      width,
      mode,
      // the two that zoom are left out: they are shown only where a pointer hovers, which a machine may not have
      shown: ['tts-ctl', 'tts-head', 'tts-chips', 'tts-legend', 'tts-stage', 'tts-nav', 'tts-side', 'tts-keys'].filter(
        (name) => host.querySelector(`.${name}`)?.getClientRects().length,
      ),
      stage: box('.tts-stage'),
      side: box('.tts-side'),
      spill: Array.from(host.querySelectorAll<HTMLElement>('*'))
        .filter((element) => element.getClientRects().length && !element.closest('svg'))
        .filter((element) => {
          const { left, right } = element.getBoundingClientRect()
          return left < corner.left - 1 || right > corner.right + 1 || element.scrollWidth > element.clientWidth + 1
        })
        .map((element) => element.className || element.tagName.toLowerCase()),
      loops: svg.innerHTML.includes('repeatCount="indefinite"'),
      links: svg.classList.contains('links'),
      // less the mark of the one that stands out at the end, with the node the keyboard is still on
      streams: Array.from(svg.querySelectorAll('.pkt'), (one) =>
        one.getAttribute('class')!.replace(' over', ''),
      ).sort(),
      over,
      lines: [sight('.route').length, getComputedStyle(sight('.route')[0]).strokeDasharray],
      actors: Array.from(
        host.querySelectorAll<SVGElement>('.tts-stage [data-actor]'),
        (one) =>
          `${one.getAttribute('role')} ${one.getAttribute('aria-label')} ${one.getAttribute('aria-pressed')} ${one.tabIndex}`,
      ),
      said,
      selected,
      commanded,
      moves,
    })
    part.hidden = true
  }
}
lap('mapped')

/**
 * How many actors a flat story holds on a phone: a story of 2 actors, then of 3 and so on to 40, in no zone, each
 * drawn flat as a canvas 380 pixels wide in a frame of the same height as the others, the pixels its labels are read
 * at, and how many times as large as the drawing has them they are written. Once with names of 7 letters, which a
 * card has room for twice as large, and once with names of 14, which fill their line of a card.
 */
const [phone, long]: [actors: number, words: number, size: number][][] = [[], []]
for (const [rows, name] of [
  [phone, (i: number) => `Node ${String(i).padStart(2, '0')}`],
  [long, (i: number) => `Service ${String(i).padStart(2, '0')} API`],
] as const) {
  for (let count = 2; count <= 40; count++) {
    const frame = document.createElement('div')
    frame.style.cssText = `width:380px;height:${FRAME}px;overflow:auto;scrollbar-width:none`
    const host = document.createElement('div')
    host.style.height = '100%'
    frame.append(host)
    document.body.append(frame)
    const actors = Array.from({ length: count }, (_, i) => `a${i}(server)[${name(i)}]`)
    mountStory(
      host,
      parseStory(`story Many\n${actors.join('\n')}\nstep s\n  a0 -> a1: go`),
      { canvas: true },
      ICONS,
      flat(tools),
    )
    const words = (host.querySelector('.tts-stage .pill rect:not(.drop)')!.getBoundingClientRect().height * 12) / 22
    rows.push([count, words, Number(host.querySelector<SVGElement>('.tts-stage .pill')!.style.scale)])
    frame.remove()
  }
}
lap('phone')

/**
 * An actor dragged on a map for a wide screen, where a row and a column nobody stands on are drawn thin: 16 actors,
 * 15 of them in three zones and one in none, alone in its row and in its column, drawn flat as a canvas. A pointer
 * takes that one to the middle of a cell two rows down and two columns on, as the drawing has it when it is pressed,
 * moves once more without going anywhere, and lets go. The cell the actor stood on and the one it was taken to,
 * whether it stood alone in its row, which would go thin behind it, whether nobody stands in the column it was taken
 * to, a thin one past the last of the map, and the cell the holder of the text is then told.
 */
const map = { from: [8, 2], to: [10, 4], alone: false, thin: false, told: [] as number[] }
{
  const frame = document.createElement('div')
  frame.style.cssText = `width:1200px;height:${FRAME}px;overflow:auto;scrollbar-width:none`
  const host = document.createElement('div')
  host.style.height = '100%'
  frame.append(host)
  document.body.append(frame)
  const zones = ['a', 'b', 'c'].map(
    (zone) =>
      `zone ${zone}[Zone ${zone}]\n${Array.from({ length: 5 }, (_, i) => `  ${zone}${i}(server)[Service ${zone}${i}]`).join('\n')}\nend`,
  )
  const story = parseStory(
    `story A map\nlone(user)[Somebody] at ${map.from}\n${zones.join('\n')}\nstep s\n  lone -> a0: go`,
  )
  const projection = flat(tools)
  mountStory(host, story, { canvas: true }, ICONS, projection)
  host.addEventListener('tritone:move', (event) => {
    map.told = (event as CustomEvent).detail.at.lone
  })
  const placed = projection.place(story)
  const others = [...placed].flatMap(([id, spot]) =>
    id === 'lone' ? [] : [spot.map((value) => Math.round(value / CELL))],
  )
  map.alone = others.every(([, row]) => row !== map.from[1])
  map.thin = others.every(([col]) => col !== map.to[0]) && others.some(([, row]) => row === map.to[1])
  const [actor, stage] = [host.querySelector('[data-actor=lone]')!, host.querySelector('.tts-stage')!]
  const { x, y, width, height } = actor.getBoundingClientRect()
  const { at } = projection.of(story)
  const [here, there] = [at(...placed.get('lone')!), at(map.to[0] * CELL, map.to[1] * CELL)]
  const k = host.querySelector<SVGSVGElement>('.tts-stage svg')!.getScreenCTM()!.a
  const send = (to: Element, type: string, dx: number, dy: number) =>
    to.dispatchEvent(
      new PointerEvent(type, {
        pointerId: 1,
        isPrimary: true,
        clientX: x + width / 2 + dx * k,
        clientY: y + height / 2 + dy * k,
        bubbles: true,
      }),
    )
  send(actor, 'pointerdown', 0, 0)
  for (const type of ['pointermove', 'pointermove', 'pointerup'])
    send(stage, type, there[0] - here[0], there[1] - here[1])
}
lap('map')

/**
 * The story of three flows moved by the commands of its handle, with no controls (`controls: false`), beside its twin
 * moved by the player's own buttons and keys, on the floor and flat: after each move, what it was, whether the twins
 * say the same, the step, how it plays and whether the drawing is still the one from before: what each twin says
 * includes what the button that runs the step would do. Then the steps and the flows the handle says, and those of a
 * story of one step and of one of actors alone, as each command leaves them.
 */
export type Commanded = {
  view: 'floor' | 'flat'
  moves: string[]
  titles: readonly string[]
  flows: readonly { title: string; subtitle?: string; first: number }[]
  /** For each of the two other stories: its titles, how many steps it says, then what each command left. */
  others: [titles: readonly string[], steps: number, after: string[]][]
}
const commanded: Commanded[] = (['floor', 'flat'] as const).map((view) => {
  const part = document.body.appendChild(document.createElement('section'))
  part.insertAdjacentHTML('beforeend', `<h2>flows, commanded, ${view}</h2>`)
  const projection = view === 'flat' ? flat(tools) : isometric
  const twin = (options: { controls?: boolean }, text = STORIES.flows) => {
    const host = part.appendChild(document.createElement('div'))
    host.style.width = '560px'
    return [host, mountStory(host, parseStory(text), options, ICONS, projection)] as const
  }
  const [pressed] = twin({})
  const [host, told] = twin({ controls: false })
  if (!hasSteps(told) || !hasChoices(told)) throw new Error('player.cases.ts: a story has no handle of steps')
  const drawing = (of: HTMLElement) => of.querySelector('.tts-stage svg')
  const said = (of: HTMLElement) =>
    [
      of.querySelector('.tts-count')?.textContent,
      of.querySelector('[aria-current=step]')?.getAttribute('aria-label'),
      of.querySelector('.tts-nav>.go')?.getAttribute('aria-label'),
      of.querySelector('.tts-side [aria-live]')?.textContent,
      Array.from(of.querySelectorAll('.tts-chips li'), (chip) => chip.textContent).join(', '),
      of.querySelector('[data-do=play]')?.getAttribute('aria-label'),
      of.querySelector('[data-do=links]')?.getAttribute('aria-label'),
    ].join(' | ')
  const press = (selector: string) => pressed.querySelector<HTMLButtonElement>(selector)!.click()
  const key = (name: string) => pressed.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))
  const moves: string[] = []
  const move = (what: string, command: () => void, byPress: () => void) => {
    const before = drawing(host)
    command()
    byPress()
    const { step, playback } = told.getSnapshot()
    moves.push(
      `${what}: ${said(host) === said(pressed) ? 'same' : 'differs'} · ${step} · ${playback} · ${drawing(host) === before ? 'kept' : 'drawn'}`,
    )
  }
  move('previous', told.previous, () => press('[data-go="-1"]'))
  for (let i = 0; i < 5; i++) move('next', told.next, () => press('.tts-nav>.go'))
  move('→', told.next, () => key('ArrowRight'))
  move(
    'pause',
    () => told.hold(true),
    () => press('[data-do=play]'),
  )
  move('replay', told.replay, () => key('r'))
  for (const index of [1.5, Number.NaN])
    move(
      `show ${index}`,
      () => told.show(index),
      () => {},
    )
  move(
    'show -Infinity',
    () => told.show(Number.NEGATIVE_INFINITY),
    () => press('[data-step="0"]'),
  )
  move(
    'show 2',
    () => told.show(2),
    () => press('[data-step="2"]'),
  )
  move('←', told.previous, () => key('ArrowLeft'))
  // Pause, Play and Stop of the page, twice each, beside the button that runs the step and the mark of the first step.
  // The clock of a drawing is still before the page has loaded: the canvas cases and the package hold it
  move('pause', told.pause, () => press('[data-do=play]'))
  move('pause', told.pause, () => {})
  move('play', told.play, () => press('[data-do=play]'))
  move('play', told.play, () => {})
  move('stop', told.stop, () => {
    press('[data-step="0"]')
    press('[data-do=play]')
  })
  move('stop', told.stop, () => {})
  move('play', told.play, () => press('[data-do=play]'))
  // Every link at once of the page, beside its button: on, the same value again, which draws nothing, and off
  move(
    'links',
    () => told.setLinks(true),
    () => press('[data-do=links]'),
  )
  move(
    'links',
    () => told.setLinks(true),
    () => {},
  )
  move(
    'links off',
    () => told.setLinks(false),
    () => press('[data-do=links]'),
  )
  // a story of one step and one of actors alone, with no controls: what their handles say, and what each command does
  const others = ['story One step\napp(service)[App]\ndb(database)[DB]\nstep Read\n  app -> db: get', STORIES.bare].map(
    (text) => {
      const [of, handle] = twin({ controls: false }, text)
      if (!hasSteps(handle)) throw new Error('player.cases.ts: a story has no handle of steps')
      const after = [handle.previous, handle.next, handle.replay, handle.pause, handle.play, handle.stop].map(
        (command) => {
          const before = drawing(of)
          command()
          return `${handle.getSnapshot().step} ${drawing(of) === before ? 'kept' : 'drawn'}`
        },
      )
      return [handle.titles, handle.getSnapshot().steps, after] as Commanded['others'][number]
    },
  )
  part.hidden = true
  return { view, moves, titles: told.titles, flows: told.flows, others }
})
lap('commanded')

/**
 * A story with flows drawn with no controls (`controls: false`), as a canvas, at a narrow width and at two wide ones,
 * with its words and as the scene alone, which the element kept from before or its page set (`setBare`), then with its
 * words again, which Escape brought back: how many of its buttons are shown, and how far under the padding of the
 * player its title is, or its scene where the words are put away. The controls stood there.
 */
export type Watched = { width: number; bare: boolean | 'set' | 'escaped'; shown: number; top: number }
const watched: Watched[] = [360, 900, 1300].flatMap((width) => {
  const measured = (bare: Watched['bare'], host: HTMLElement): Watched => {
    const body = host.querySelector('.tts-body')!
    const first = host.querySelector(bare === true || bare === 'set' ? '.tts-stage' : '.tts-title')!
    const top = first.getBoundingClientRect().top - body.getBoundingClientRect().top
    const shown = Array.from(host.querySelectorAll('button')).filter((button) => button.getClientRects().length)
    return { width, bare, shown: shown.length, top: top - Number.parseFloat(getComputedStyle(body).paddingTop) }
  }
  return [false, true].flatMap((bare) => {
    const frame = document.body.appendChild(document.createElement('div'))
    frame.style.cssText = `width:${width}px;height:${FRAME}px`
    const host = frame.appendChild(document.createElement('div'))
    host.style.height = '100%'
    host.classList.toggle('tritone-bare', bare)
    const handle = mountStory(host, parseStory(STORIES.flows), { canvas: true, controls: false })
    const seen = [measured(bare, host)]
    // with its words, the page puts them away, and Escape brings them back
    if (!bare && hasChoices(handle)) {
      handle.setBare(true)
      seen.push(measured('set', host))
      host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      seen.push(measured('escaped', host))
    }
    frame.remove()
    return seen
  })
})
lap('watched')

/**
 * Every word a story writes on a patch, on the floor and flat, in the light theme and then in the dark: the label of a
 * message from an actor of each colour and from one its kind gives a colour, of a return, an `if`, an `else`, one both
 * ways and one that carries an entry of the story's own; a note; the name of an actor; the title of a zone of each
 * colour and of one of no colour, and on the floor the patch of ink a zone answers a message with, the message first in
 * its step: a zone answers from the second the message lands to the end of the step, and the last one lands as the
 * step ends; the words marked on a label; and the caption of a step, which a picture that loops writes. Each is a
 * pair, the colour of the patch and of the words on it, in sRGB as a canvas paints them: the browser gives a mix as
 * `color(srgb …)`.
 */
export type Painted = {
  view: 'floor' | 'flat'
  theme: 'light' | 'dark'
  /** What the words are, by the classes of their label: its kind, its sign, its colour, then `mark` or `answers`. */
  what: string
  patch: number[]
  words: number[]
  /** The contrast of the two, as WCAG works it out. */
  ratio: number
}
const ON = `story Words on colour
legend card[A card] in lilac

${TONES.map((tone) => `zone in-${tone}[A zone in ${tone}] in ${tone}\n  ${tone}(service)[An actor in ${tone}] in ${tone}\nend`).join('\n')}
zone grey[A zone of no colour]
  plain(server)[Of its kind]
end
db(database)[DB]

step Every colour
${TONES.map((tone) => `  ${tone} -> db: from ==${tone}==`).join('\n')}
  plain -> db: of ==its kind==
  note db: a ==note==

step Back
${TONES.map((tone) => `  db --> ${tone}: back to ==${tone}==`).join('\n')}

step Either way
${TONES.map((tone) => `  if ${tone} -> db: if ==${tone}==\n  else ${tone} -> plain: else ==${tone}==`).join('\n')}

step Both ways, a card and a zone
  amber -> in-coral: to a zone
  plain <-> db: both ==ways==
  sky -> db as card: a ==card==
`
const painted: Painted[] = []
{
  const named = (name: string) =>
    ['message', 'note', 'name', 'zone', 'caption', 'goes', 'returns', 'both', 'yes', 'no'].includes(name) ||
    name.startsWith('k-')
  const story = parseStory(ON)
  // Every part is on the page before any is read, and a story on the floor after them all: a drawing carries its rules
  // into the page, where those of a later one come last, so a map is read with the rules of a floor before it and after
  // it, and a floor with those of a map
  const parts = (['floor', 'flat'] as const).flatMap((view) => {
    const projection = view === 'flat' ? flat(tools) : isometric
    return (['light', 'dark'] as const).map((theme) => {
      // The stage is in its theme before it draws anything, so no colour is read on its way from the other theme. The
      // part stays on the page, to be looked at
      const part = document.body.appendChild(document.createElement('section'))
      part.insertAdjacentHTML('beforeend', `<h2>words on colour · ${view} · ${theme}</h2>`)
      const [host, image] = [0, 1].map(() => part.appendChild(document.createElement('div')))
      for (const each of [host, image]) each.style.cssText = `width:1200px;--tritone-scheme:${theme}`
      mountStory(host, story, {}, ICONS, projection)
      image.innerHTML = renderStory(story, { loop: true }, projection.draw(story, { loop: true }))
      return { view, theme, host, image }
    })
  })
  const last = document.body.appendChild(document.createElement('section'))
  last.innerHTML = `<h2>words on colour · a floor after them</h2>${renderStory(story, { loop: true })}`
  for (const { view, theme, host, image } of parts) {
    const pair = (what: string, patch: Element, words: Element) => {
      const [under, over] = [patch, words].map((part) => getComputedStyle(part).fill)
      painted.push({ view, theme, what, patch: srgb(under), words: srgb(over), ratio: contrast(over, under) })
    }
    const read = (pill: Element) => {
      const patch = pill.querySelector('rect:not(.drop,.hl,.on,.back)')!
      const words = pill.querySelector('text')!
      const what = [...pill.classList, ...patch.classList].filter(named).join(' ')
      pair(what, patch, words)
      for (const mark of pill.querySelectorAll('.hl')) pair(`${what} mark`, mark, words)
      for (const on of pill.querySelectorAll('.on')) pair(`${what} answers`, on, words)
    }
    story.steps.forEach((_, at) => {
      host.querySelector<HTMLElement>(`[data-step="${at}"]`)!.click()
      for (const pill of host.querySelectorAll('.tts-stage .pill:not(.pop,.out)')) read(pill)
    })
    for (const caption of image.querySelectorAll('.pill.caption')) read(caption)
  }
}
lap('painted')

/**
 * A page of documentation styles the lists and the paragraphs of its text with rules of a class and elements, which
 * may come after the player's in the page: the rules of VitePress 1.6.4 and of Docusaurus 3.10.2 (Infima), as their
 * themes write them. A story in a page and as a canvas, one with flows, the map of a graph with a node picked and a graph
 * in space with a node selected, each mounted in a part of no theme and in a part of each theme: for every list, item
 * and paragraph of the player, where it stands, its margin, its padding, its marker and its leading.
 */
export type Themed = { what: string; theme: string; parts: string[] }
const THEMES = {
  'vp-doc':
    '.vp-doc p,.vp-doc summary{margin:16px 0}.vp-doc p{line-height:28px}.vp-doc ul,.vp-doc ol{padding-left:1.25rem;margin:16px 0}.vp-doc ul{list-style:disc}.vp-doc ol{list-style:decimal}.vp-doc li+li{margin-top:8px}.vp-doc li>ol,.vp-doc li>ul{margin:8px 0 0}',
  markdown: '.markdown li{word-wrap:break-word}.markdown li>p{margin-top:1rem}.markdown li+li{margin-top:.25rem}',
}
const themed: Themed[] = []
{
  const part = document.body.appendChild(document.createElement('section'))
  part.insertAdjacentHTML('beforeend', '<h2>in a page of no theme, of VitePress, of Docusaurus</h2>')
  const subjects: [what: string, frame: string, mount: (host: HTMLElement) => void][] = [
    ['a story in a page', 'width:900px', (host) => mountStory(host, parseStory(STORIES.plain), {})],
    [
      'a story as a canvas',
      `width:560px;height:${FRAME}px`,
      (host) => mountStory(host, parseStory(STORIES.plain), { canvas: true }),
    ],
    ['flows', 'width:560px', (host) => mountStory(host, parseStory(STORIES.flows), {})],
    [
      'a map, a node picked',
      'width:900px',
      (host) => {
        const handle = mountStory(
          host,
          mapOf(PLATFORM, new Map()),
          { model: 'flat' },
          ICONS,
          flat(tools),
          sideOf(PLATFORM, ICONS),
        )
        if (hasSelection(handle)) handle.select('cart')
      },
    ],
    [
      'a graph in space, a node selected',
      'width:900px',
      (host) => mountScene(host, PLATFORM, nodes(PLATFORM)).select('cart'),
    ],
  ]
  const mounted = subjects.flatMap(([what, frame, mount]) =>
    ['none', ...Object.keys(THEMES)].map((theme) => {
      const page = part.appendChild(document.createElement('div'))
      page.className = theme
      const host = page.appendChild(document.createElement('div'))
      host.style.cssText = frame
      mount(host)
      return { what, theme, host }
    }),
  )
  // after the player's rules, as a theme the page loads later
  document.head.insertAdjacentHTML('beforeend', `<style>${Object.values(THEMES).join('')}</style>`)
  const round = (n: number) => Math.round(n * 100) / 100
  for (const { what, theme, host } of mounted) {
    // the list of flows, open, as its control opens it: the room it has under the control depends on where the case
    // stands in the window, so it is given the same room in every part
    const list = host.querySelector<HTMLElement>('.tts-flows')
    list?.showPopover()
    list?.style.setProperty('--room', '440px')
    const corner = host.getBoundingClientRect()
    const parts = Array.from(host.querySelectorAll<HTMLElement>('ul, ol, li, p'), (one) => {
      const { x, y, width, height } = one.getBoundingClientRect()
      const { margin, padding, listStyleType, lineHeight } = getComputedStyle(one)
      const name = `${one.parentElement!.className.split(' ')[0]} > ${one.localName}${one.className ? `.${one.className.split(' ')[0]}` : ''}`
      // a part that is not shown, as the metrics of a map, has no place of its own
      const at = one.getClientRects().length
        ? `at ${round(x - corner.x)},${round(y - corner.y)} ${round(width)}x${round(height)}`
        : 'not shown'
      return `${name} ${at} · margin ${margin} · padding ${padding} · ${listStyleType} · ${lineHeight}`
    })
    list?.hidePopover()
    themed.push({ what, theme, parts })
  }
}
lap('themed')

// Every part is shown again, for whoever looks at the page: here, once the last group is measured, and no sooner. A
// group measured in a page that shows every case before it lays them all out at each read: the groups after the map
// of a graph once were, and took four fifths of the time of the page
for (const part of document.querySelectorAll('section')) part.hidden = false

// the test reads the measures from the page as a browser prints it
for (const [id, measured] of [
  ['cases', cases],
  ['rows', marked],
  ['flows', flowing],
  ['commanded', commanded],
  ['phone', phone],
  ['long', long],
  ['map', map],
  ['mapped', mapped],
  ['watched', watched],
  ['painted', painted],
  ['themed', themed],
  ['took', took],
] as const) {
  const out = document.createElement('script')
  out.type = 'application/json'
  out.id = id
  out.textContent = JSON.stringify(measured)
  document.body.append(out)
}

/** What a `story` text says, before any drawing decision. */
export interface Story {
  title: string
  subtitle?: string
  actors: Actor[]
  /** In the order they are opened: a zone comes after the one it is in. */
  zones: Zone[]
  steps: Step[]
  /**
   * The words the legend of the player says of a kind of message, where the story gives it its own with
   * `legend -> <words>`, `legend if <words>` and the others. A kind with none has the player's words.
   */
  legend?: Partial<Record<MessageKind, string>>
  /**
   * The entries of the legend that are the story's own, `legend <id>[Label] in <colour>`, in the order they are
   * declared: the kinds of thing that travel in it, which a message carries with `as <id>`. Four at most.
   */
  entries?: Entry[]
  /**
   * The flows of the story, where it has them, each written with `flow <title>`: several walks over its one map, an
   * order placed and an order refunded, which a reader chooses among. The steps stay one list, in the order written,
   * and a flow is a run of them, from its `first` to the first of the next flow: with flows, every step is in one. A
   * story with no `flow` has none.
   */
  flows?: Flow[]
  /**
   * On a trail, which is drawn as a story (see `storyOf` in diagrams/trail/layout.ts): its routes are a road. Under
   * each lies a band, from the middle of one actor to the middle of the next, and the line of the route is the broken
   * line down its middle, with no tip. Everyone is on the stage from the first frame, and whoever has not taken part
   * yet is dimmed, on the floor as on a flat map. The story language never writes it.
   */
  road?: boolean
}

/** A walk over the map of a story, which its steps take from `first` on: see `flows` of a story. */
export interface Flow {
  title: string
  /** The line that says what it is, written with `subtitle` right after its `flow`. */
  subtitle?: string
  /** The place of its first step among the steps of the story. */
  first: number
}

/**
 * From how many actors a story with flows shows its whole map in every flow. Up to this many, a flow plays as a story
 * of its own, from an empty floor; past it the story is a map, whose floor would be empty for a flow of two of them,
 * so every actor is there, and whoever the flow has not reached yet is dimmed. For now: pictures may move it.
 */
export const WHOLE = 20

/** The letter a flow is called by, from its place among the flows: A to Z, then AA, AB and on. */
export const letter = (flow: number): string =>
  (flow > 25 ? letter(Math.floor(flow / 26) - 1) : '') + String.fromCharCode(65 + (flow % 26))

/**
 * A kind of thing that travels in a story, an entry of its legend. What runs along the route of a message that carries
 * it is its shape, the one of `SHAPES` in the place it was declared in, in its colour, and so is its sign in the legend.
 */
export interface Entry {
  id: string
  label: string
  /** One of the colours no arrow has, and no other entry: written with `in`, or the first of them that is left. */
  tone: string
}

export interface Actor {
  id: string
  /**
   * Name of a registered kind: decides the shape. Another name draws as the plinth of the icon of that name, where a
   * pack of the page has one, and as `service` where none has.
   */
  kind: string
  label: string
  /** The name of an icon, written with `icon <name>`: drawn on its shape when a pack of the page has it. */
  icon?: string
  /** Colour written with `in <tone>`: one of `TONES`. Without it the actor has the colour of its kind. */
  tone?: string
  /** Floor cell written with `at col,row`. Without it the actor takes the next cell of the staircase. */
  at?: [col: number, row: number]
  /** The zone it is declared in, the innermost of those that are open. */
  zone?: string
  /**
   * On a trail, the card of a station: its lines, the first its head. It is written in place of the name, beside the
   * shape and over no road, as tall as its lines. The story language never writes it.
   */
  card?: string[]
}

/** An environment some actors live in, written as a block: `zone <id>[Label] in <tone>`, the actors, `end`. */
export interface Zone {
  id: string
  label: string
  /** The name of an icon, written with `icon <name>`: drawn before the words of its title when a pack has it. */
  icon?: string
  /** The tint of its floor: one of `TONES`. Without it the floor is a grey of the theme. */
  tone?: string
  /** The zone it is opened in. */
  in?: string
}

/**
 * What a message does, by its arrow: it `goes` (`->`), it `returns`, which is what comes back (`-->`), or it goes
 * `both` ways, what two sides do together (`<->`). `yes` and `no` are the two ways out of a condition, written with
 * `if` and `else`. Each is the class of what runs along its route; the legend of the player says it in words, the
 * player's or the story's own.
 */
export type MessageKind = 'goes' | 'returns' | 'both' | 'yes' | 'no'

export interface Message {
  /** The id of an actor, or of a zone when the message leaves the edge of its plate: then `to` is an actor outside it. */
  from: string
  /** The id of an actor, or of a zone when the message ends on the edge of its plate: then `from` is an actor outside it. */
  to: string
  kind: MessageKind
  label?: string
  /** The runs of the label that are marked, written `==like this==`: where each starts and ends. */
  marks?: number[][]
  /** Written with `and` or `else`: it plays together with the message before it, and not after it. */
  with?: boolean
  /**
   * The id of the entry of the legend it carries, written with `as <id>`: what runs along its route is that entry's
   * sign. Its arrow still says which way it goes.
   */
  carries?: string
  /**
   * On a map another diagram hands the player, a link of `mapOf` of a graph: the colour of the stream along it, one of
   * `TONES`. A message that has one has a route of its own, from its sender to its receiver, beside the route of the
   * message that comes back: a link both ways is two arrows. The story language never writes it.
   */
  tone?: string
  /**
   * On a road (`road` of a story), the way of its route: a curve, as points of it in cells, from the cell of its
   * sender to the cell of its receiver. Its route is that line, and none is searched for. The story language never
   * writes it.
   */
  via?: [number, number][]
}

export interface Step {
  title: string
  /** Played one after the other, in the order written, but one that plays `with` the one before it. */
  messages: Message[]
  /** Narration paragraphs. */
  say: string[]
  /** The one thing to remember from this step. */
  idea?: string
  /** Labels pinned to an actor while this step is on screen. */
  notes: { actor: string; text: string; marks?: number[][] }[]
  /**
   * What springs up over an actor: a prize, a mark, most often an emoji. `after` is how many messages of the step
   * were written before it: it comes when the last of them has landed, or as the step starts.
   */
  pops: { actor: string; text: string; after: number }[]
  /** Metric values from this step onwards. */
  set: { metric: string; value: string }[]
}

/** A point on the floor, in grid units: `u` runs to the lower right of the screen, `v` to the lower left. */
export type Floor = [u: number, v: number]

/** The colours of the theme a shape may take: each kind has one, and an actor may be given another with `in`. */
export const TONES = ['sky', 'amber', 'lilac', 'mint', 'coral', 'sand']

export interface Kind {
  /** Colour family: one of `TONES`. */
  tone: string
  /** Height of the shape in floor units: notes are pinned above it. */
  top: number
  /** SVG markup of the shape standing on floor point (u, v). Use `box`, `tube`, `ball` and `iso`. */
  draw(u: number, v: number): string
}

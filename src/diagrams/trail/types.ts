/** What a `trail` text says, before any drawing decision: the way to a goal, milestone by milestone. */
export interface Trail {
  title: string
  subtitle?: string
  /** Where the way starts, written with `start`. */
  start?: string
  /** Where it ends, written with `goal`. */
  goal?: string
  /** In the order they are written, which is the order they are reached in. */
  milestones: Milestone[]
  phases: Phase[]
  /** The place among the milestones of the one the team is at, written with `now` under it. */
  now?: number
}

/** A station on the way, and what is written under it. */
export interface Milestone {
  id: string
  title: string
  /** The name of a kind of actor, or of an icon: the shape that stands at the station. */
  kind?: string
  /** The name of an icon, written with `icon <name>`. */
  icon?: string
  /** Colour written with `in <tone>`. Without it the milestone has the colour of its phase, or one by its place. */
  tone?: string
  /** When it is due, in words, written with `by`. */
  by?: string
  /** What it takes, each written with `-`. */
  items: string[]
  /** A word or two on its card, each written with `tag`: its state, its size, what kind of work it is. */
  tags: string[]
  /** Who carries it, written with `owner`. */
  owner?: string
  /** What could stop it, each written with `risk`. */
  risks: string[]
  /** The numbers it sets, each written with `set`: a chip on its card. */
  set: { metric: string; value: string }[]
  /** Narration paragraphs. */
  say: string[]
  /** The phase it is written in. */
  phase?: string
}

/** A run of milestones under one name, written as a block: `phase <id>[Title] in <tone>`, the milestones, `end`. */
export interface Phase {
  id: string
  label: string
  tone?: string
}

/** What a Mermaid text becomes before any 3D decision: Mermaid's own `LayoutData`, trimmed to what a model needs. */
export interface Graph {
  /** Mermaid diagram type the text was detected as. */
  type: string
  nodes: GraphNode[]
  /** The outermost groups, in the order written. */
  groups: GraphGroup[]
  /**
   * The groups inside another group, in the order written, each after the one it is in: there only when the text
   * has some, so a graph with none is what it was before they were kept.
   */
  inner?: GraphGroup[]
  edges: GraphEdge[]
}

export interface GraphNode {
  id: string
  label: string
  /** Outermost group the node sits in, whatever groups it is in inside that one. */
  group?: string
  /** The inner group the node stands in directly, when it stands in one. */
  in?: string
  /** Text of the `%% @id: …` lines written for this node. */
  note?: string
  /** The name of the icon the text gives the node: drawn before its label when a pack of the page has it. */
  icon?: string
}

export interface GraphGroup {
  id: string
  label: string
  /** The group this one is in: an inner group has one, an outermost group none. */
  in?: string
  /** The name of the icon the text gives the group: drawn before its name when a pack of the page has it. */
  icon?: string
}

export interface GraphEdge {
  from: string
  to: string
  label?: string
  /** How much goes along the edge, when the text says it: a sankey does, a flowchart does not. */
  value?: number
  /** The text says it goes both ways, `<-->`: there only where it does, so a graph with none is what it was. */
  both?: true
}

/** Scene space, in grid units: x to the right, y towards the viewer, z up. Models centre the scene on the z axis. */
export type Vec3 = [x: number, y: number, z: number]

/**
 * The 3D primitives a model may place. They are drawn in ascending `layer`; inside one layer the renderer sorts
 * them back to front. `at` is the lowest corner of a slab, box or bar and the centre of a ball. A link `path` is a
 * straight line (2 points), a quadratic curve (3) or a cubic curve (4), running from the edge's `from` to its `to`.
 * A bar stands for links, not for a node: `edges` are the indexes of the ones it counts, `label` says what they
 * have in common, `group` gives it a colour, and its roof shows how many they are.
 * A link with a `width` is a band: `width` is the way from one of its sides to the other, so `[0, 2, 0]` is a band
 * 2 wide along y, lying flat. The path is its middle.
 */
export type Item =
  | { kind: 'slab'; layer: number; at: Vec3; size: Vec3; group: string }
  | { kind: 'box'; layer: number; at: Vec3; size: Vec3; node: string }
  | { kind: 'ball'; layer: number; at: Vec3; r: number; node: string }
  | { kind: 'bar'; layer: number; at: Vec3; size: Vec3; group: string; edges: number[]; label: string }
  | { kind: 'link'; layer: number; path: Vec3[]; edge: number; width?: Vec3 }

/** Degrees. Yaw turns the scene about the z axis; pitch is how far above the horizon the eye sits. */
export interface Camera {
  yaw: number
  pitch: number
}

export interface Scene {
  items: Item[]
  /** The view the diagram opens with. */
  camera: Camera
  yawRange: [number, number]
  pitchRange: [number, number]
  /** Fade what is far from the eye. For scenes with no floor to read depth from. */
  fog: boolean
}

/** A representation model: where each node, group and edge of a graph goes in space. */
export type Model = (graph: Graph) => Scene

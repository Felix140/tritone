/**
 * A model of the playground's own: `row`, the example of docs/plugins.md, every node a ball on one line. The page
 * registers it beside the built-in ones, so it is drawn next to any of them. It is here to be changed: a model you
 * write starts as a file like this one, registered under its name in `playground.ts`, and becomes a file of
 * `src/diagrams/graph/models/` once it draws what you meant.
 */
import type { Model } from '../src/index'

export const row: Model = (graph) => ({
  items: graph.nodes.map((node, i) => ({
    kind: 'ball',
    layer: 0,
    at: [(i - (graph.nodes.length - 1) / 2) * 2, 0, 0],
    r: 0.4,
    node: node.id,
  })),
  camera: { yaw: 20, pitch: 20 },
  yawRange: [-180, 180],
  pitchRange: [0, 45],
  fog: true,
})

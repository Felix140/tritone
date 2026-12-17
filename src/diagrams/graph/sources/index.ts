import type { Story } from '../../story/types'
import type { Graph } from '../types'
import { fromArchitecture } from './architecture'
import { fromFlowchart } from './flowchart'
import { parseNotes, parsePlaces } from './notes'
import { fromSankey } from './sankey'
import { fromSequence } from './sequence'

/**
 * The slice of the `mermaid` object Tritone uses. `parse` is public API. `mermaidAPI.getDiagramFromText` is
 * marked internal by Mermaid: it is the only way to reach a parsed flowchart, so the Mermaid version is pinned.
 */
export interface MermaidLike {
  parse(text: string): Promise<unknown>
  mermaidAPI: { getDiagramFromText(text: string): Promise<{ db: unknown }> }
}

/** Mermaid diagram type → the reader of that diagram's db. Add a Mermaid diagram to Tritone by adding a line. */
const sources: Record<string, (db: unknown) => Pick<Graph, 'nodes' | 'groups' | 'inner' | 'edges'>> = {
  flowchart: fromFlowchart,
  'flowchart-v2': fromFlowchart,
  'flowchart-elk': fromFlowchart,
  architecture: fromArchitecture,
  sankey: fromSankey,
}

/**
 * What Mermaid read of `text`: a graph, which a model draws, or, of a sequence diagram, a story, which plays: it has
 * `steps`, and a graph has none.
 */
export async function parseMermaid(mermaid: MermaidLike, text: string): Promise<Graph | Story> {
  // validates the text (throws Mermaid's own error) and loads the code of that diagram type
  const { diagramType } = (await mermaid.parse(text).catch((error: Error) => {
    // Mermaid's own wording for a text it has no name for tells the writer of a story nothing
    if (error.name !== 'UnknownDiagramError') throw error
    throw new Error('Tritone: this is not a story (a story starts with: story <title>) and not Mermaid text either')
  })) as { diagramType: string }
  const source = sources[diagramType]
  if (!source && diagramType !== 'sequence') {
    throw new Error(
      `Tritone: a "${diagramType}" diagram of Mermaid is not drawn yet. Those that are: flowchart, architecture-beta, sankey and sequenceDiagram`,
    )
  }
  const { db } = await mermaid.mermaidAPI.getDiagramFromText(text)
  // A sequence diagram is no graph: its actors where a reader moved them, which are cells, as on the map
  if (!source)
    return fromSequence(db, parsePlaces(text, 'flat', new Set((db as { getActorKeys(): string[] }).getActorKeys())))
  const graph = { type: diagramType, ...source(db) }
  const notes = parseNotes(text, new Set(graph.nodes.map(({ id }) => id)))
  for (const node of graph.nodes) node.note = notes.get(node.id)
  return graph
}

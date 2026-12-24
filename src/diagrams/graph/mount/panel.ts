import { esc } from '../../../shared/escape'
import { type FoundIcon, own, use } from '../../../shared/icons'
import { amounts } from '../models/shared/amounts'
import { tone } from '../render/svg'
import type { Graph, GraphGroup, GraphNode } from '../types'
import { sideCss } from './styles'

/**
 * What the panel says of a node: the way to the group it stands in, from the outermost one, its icon before its name,
 * how much goes through it where the graph says amounts, its note, a paragraph a line, and its links, each a button
 * that leads to the node at its other end (`data-id`) with the label of the edge, and an arrow that says which way the
 * edge goes from this node: to the other, from it, or both ways. Markup, of a graph and a node, with
 * nothing of a page: the widget writes it beside its scene, and the model `flat` hands it to the player of stories as
 * the side of the node that is picked (see `sideOf`). The icon is used from the `<defs>` of the drawing beside it.
 * What every node of the graph shares, its amounts and its groups, is worked out once.
 */
export function panelOf(graph: Graph, icons: Map<string, FoundIcon>) {
  // amounts are said when the text has them, whatever the model: a flowchart has none
  const amount = graph.edges.some((e) => e.value !== undefined) ? amounts(graph) : undefined
  // the way to a group: the groups it is in, from the outermost one, then itself. The panel of a node says the way to
  // the group it stands in, in every model
  const groups = [...graph.groups, ...(graph.inner ?? [])]
  const way = (id?: string): GraphGroup[] => {
    const group = groups.find((g) => g.id === id)
    return group ? [...way(group.in), group] : []
  }
  const label = (id: string) => graph.nodes.find((n) => n.id === id)?.label ?? id
  return (node: GraphNode) => {
    const where = way(node.in ?? node.group)
    // the icon of the node before its name, as in its label, used from the <defs> of the drawing beside the panel
    const icon = icons.get(node.icon ?? '')
    const sign = icon
      ? `<svg class="tritone-icon${own(icon)}" viewBox="0 0 ${icon.width} ${icon.height}" aria-hidden="true">${use(icon, 0, 0, icon.width, icon.height)}</svg>`
      : ''
    const links = graph.edges.flatMap((e) => {
      if (e.from !== node.id && e.to !== node.id) return []
      const [way, arrow] = e.both ? ['to and from', '↔'] : e.from === node.id ? ['to', '→'] : ['from', '←']
      return [{ way, arrow, other: e.from === node.id ? e.to : e.from, text: e.label ?? amount?.link(e) }]
    })
    return (
      (where.length
        ? `<p class="tritone-kicker ${tone(graph, node.group)}"><i></i>${where.map((g) => esc(g.label)).join(' › ')}</p>`
        : '') +
      `<p class="tritone-title">${sign}${esc(node.label)}</p>` +
      (amount ? `<p class="tritone-amount">${esc(amount.node(node.id))}</p>` : '') +
      (node.note ?? '')
        .split('\n')
        .filter(Boolean)
        .map((line) => `<p>${esc(line)}</p>`)
        .join('') +
      `<ul class="tritone-links">${links
        .map(
          (l) =>
            `<li><button type="button" data-id="${esc(l.other)}" aria-label="${l.way} ${esc(label(l.other))}${l.text ? `: ${esc(l.text)}` : ''}"><span>${l.arrow}</span><b>${esc(label(l.other))}</b>${l.text ? `<span>${esc(l.text)}</span>` : ''}</button></li>`,
        )
        .join('')}</ul>`
    )
  }
}

/**
 * What the model `flat` hands the player of stories with the map of a graph (see `Handed` of the player): the panel of
 * the node that is picked as its side, and before one is picked what a press does there, with the rules of that
 * markup. `canvas` is a player whose reader drags nodes, zooms and moves around, and `scrolls` one whose page keeps its
 * scroll, where the wheel alone moves nothing.
 */
export function sideOf(graph: Graph, icons: Map<string, FoundIcon>, canvas?: boolean, scrolls?: boolean) {
  const write = panelOf(graph, icons)
  const hint = `<p class="tritone-hint">Select a node to read its notes and links.${canvas ? ` Drag a node to move it. Pinch to zoom${scrolls ? '' : ', then scroll to move'}.` : ''}</p>`
  return {
    side: (id?: string) => {
      const node = graph.nodes.find((n) => n.id === id)
      return node ? write(node) : hint
    },
    css: sideCss,
  }
}

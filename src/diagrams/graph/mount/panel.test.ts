/** What the side of a map says before a node is picked: `sideOf` in `panel.ts`. */
import { expect, test } from 'bun:test'
import { sideOf } from './panel'

test('the hint of a map names the wheel only where the wheel alone moves the view', () => {
  const graph = { type: 'flowchart', nodes: [], groups: [], edges: [] }
  const hint = (canvas?: boolean, scrolls?: boolean) => sideOf(graph, new Map(), canvas, scrolls).side()
  expect(hint()).not.toContain('Pinch')
  expect(hint(true)).toEndWith('Pinch to zoom, then scroll to move.</p>')
  // over a page that keeps its scroll the wheel alone is the page's
  expect(hint(true, true)).toEndWith('Pinch to zoom.</p>')
})

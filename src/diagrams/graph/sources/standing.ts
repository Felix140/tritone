/**
 * Where a node stands, from the group it is written in, by a map of each group to the one it is in: `group` is the
 * outermost of them, which every model reads, and `in` the group itself when that one is inside another. A node in
 * no inner group has no `in`, so a graph with no group in a group is the value it was before inner groups were kept.
 */
export function standing(parentOf: Map<string, string | undefined>) {
  return (id?: string): { group?: string; in?: string } => {
    let top = id
    // the size guard stops a parent loop from hanging the page
    for (let hops = 0; top && parentOf.get(top) && hops < parentOf.size; hops++) top = parentOf.get(top)
    return top === id ? { group: top } : { group: top, in: id }
  }
}

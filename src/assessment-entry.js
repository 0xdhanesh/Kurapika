// Entry hints describe the imported graph at the current timeline position.
export function entryFunctions(graph) {
  const functions = [...graph.nodes.values()].filter(node => node.kind === 'function')
  const marked = functions.filter(node => node.entry === true)
  if (marked.length) return { candidates: marked, reason: 'Marked as an entry in the assessment.' }

  const named = functions.filter(node => /^(?:main|wmain|winmain|wwinmain|_start)$/i.test(node.symbol))
  if (named.length) return { candidates: named, reason: 'Recognized entry symbol.' }

  const called = new Set()
  for (const edge of graph.relationships.values()) {
    if (edge.source !== edge.target && edge.target !== null && ['call', 'calls'].includes(edge.type.toLowerCase())) called.add(edge.target)
  }
  return { candidates: functions.filter(node => !called.has(node.id)), reason: 'No incoming call from another node in this assessment.' }
}

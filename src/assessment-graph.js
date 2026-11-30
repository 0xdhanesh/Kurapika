import { withAnnotations } from './annotations.js'
import { graphTables } from './assessment-format.js'

export function isIndependent(subject, record) {
  return Boolean(subject.agent && record.agent !== subject.agent && record.result === 'confirmed')
}

function hasAnalysis(item) {
  return Boolean((typeof item.summary === 'string' ? item.summary.trim() : item.summary?.hasText) ||
    ['analyzed', 'validated'].includes(item.status))
}

export function functionState(item, inventory) {
  if (item.analysisState) return item.analysisState
  if (item.status === 'blocked' || item.status === 'in_progress') return item.status
  if (inventory) return 'not_started'
  return hasAnalysis(item) ? 'completed' : 'not_started'
}

export const stateLabels = { blocked: 'Blocked', in_progress: 'In progress',
  completed: 'Analysis completed', not_started: 'No recorded analysis' }

export function functionCoverage(graph) {
  const files = new Map(graph.files?.map(file => [file.path, []]))
  let total = 0, completed = 0
  for (const item of graph.nodes.values()) {
    if (item.kind !== 'function') continue
    total++
    const state = functionState(item, graph.files)
    const complete = state === 'completed'
    if (complete) completed++
    const label = stateLabels[state]
    const byFile = new Map()
    for (const loc of item.locations) {
      if (!byFile.has(loc.file)) byFile.set(loc.file, [])
      if (loc.line) byFile.get(loc.file).push(loc)
    }
    if (!byFile.size) byFile.set('', [])
    for (const [file, ranges] of byFile) {
      ranges.sort((a, b) => a.line - b.line)
      if (!files.has(file)) files.set(file, [])
      files.get(file).push({ item, symbol: item.symbol || item.id, ranges, complete, label })
    }
  }
  for (const rows of files.values()) rows.sort((a, b) =>
    (a.ranges[0]?.line ?? Infinity) - (b.ranges[0]?.line ?? Infinity) || a.symbol.localeCompare(b.symbol))
  return { files, completed, total }
}

export function coverage(graph, table) {
  const subjects = table === 'chains' ? [...graph.chains.values()] : [...graph.nodes.values()].filter(n => n.kind === 'function')
  const unresolvedNodes = new Set()
  const unresolvedEdges = new Set()
  for (const edge of graph.relationships.values()) {
    if (edge.status !== 'unresolved') continue
    unresolvedNodes.add(edge.source)
    unresolvedNodes.add(edge.target)
    unresolvedEdges.add(edge.id)
  }
  const counts = { indexed: subjects.length, analyzed: 0, validated: 0, unresolved: 0, blocked: 0 }
  for (const item of subjects) {
    if (table === 'nodes' && (item.analysisState || graph.files) ? functionState(item, graph.files) === 'completed' : hasAnalysis(item)) counts.analyzed++
    if (item.validations.some(v => isIndependent(item, v))) counts.validated++
    const unresolved = table === 'chains' ? item.relationships.some(id => unresolvedEdges.has(id)) : unresolvedNodes.has(item.id)
    if (item.status === 'unresolved' || unresolved) counts.unresolved++
    if ((item.analysisState ?? item.status) === 'blocked') counts.blocked++
  }
  return counts
}

function component(root, edges) {
  const neighbors = new Map()
  for (const { source, target } of edges) {
    if (target === null) continue
    if (!neighbors.has(source)) neighbors.set(source, [])
    if (!neighbors.has(target)) neighbors.set(target, [])
    neighbors.get(source).push(target)
    neighbors.get(target).push(source)
  }
  const reached = new Set([root])
  const stack = [root]
  while (stack.length) {
    for (const next of neighbors.get(stack.pop()) ?? []) {
      if (reached.has(next)) continue
      reached.add(next)
      stack.push(next)
    }
  }
  return reached
}

export function filterGraph(graph, filters = {}, selection = null) {
  const query = (filters.symbol ?? '').trim().toLowerCase()
  let nodes = [...graph.nodes.values()].filter(n =>
    (!query || n.symbol.toLowerCase().includes(query) || n.id.toLowerCase().includes(query)) &&
    (!filters.file || n.locations.some(loc => loc.file === filters.file)) &&
    (!filters.language || n.language === filters.language) &&
    (!filters.status || n.status === filters.status))
  const allowed = new Set(nodes.map(n => n.id))
  const agentMatches = new Set()
  const chainMembers = new Set()
  const chainEdges = new Set()
  if (filters.agent) {
    const contributed = item => item.agent === filters.agent || item.validations.some(v => v.agent === filters.agent)
    for (const node of nodes) if (contributed(node)) agentMatches.add(node.id)
    for (const chain of graph.chains.values()) {
      if (!contributed(chain)) continue
      for (const id of chain.members) chainMembers.add(id)
      for (const id of chain.relationships) chainEdges.add(id)
    }
  }
  let edges = [...graph.relationships.values()].filter(e =>
    allowed.has(e.source) && (e.target === null || allowed.has(e.target)) &&
    (!filters.type || e.type === filters.type) && (!filters.unresolved || e.status === 'unresolved') &&
    (!filters.agent || e.agent === filters.agent || chainEdges.has(e.id) || agentMatches.has(e.source) || agentMatches.has(e.target)))
  if (filters.type || filters.unresolved || filters.agent) {
    const endpoints = new Set(edges.flatMap(e => [e.source, e.target]))
    const includeContributors = filters.agent && !filters.type && !filters.unresolved
    nodes = nodes.filter(n => endpoints.has(n.id) || (includeContributors && (agentMatches.has(n.id) || chainMembers.has(n.id))))
  }
  if (filters.isolate && selection) {
    let keep
    if (selection.table === 'chains') {
      const chain = graph.chains.get(selection.id)
      keep = new Set(chain?.members)
      if (chain?.relationships.length) {
        const links = new Set(chain.relationships)
        edges = edges.filter(e => links.has(e.id))
        for (const edge of edges) { keep.add(edge.source); keep.add(edge.target) }
      }
    } else keep = component(selection.id, edges)
    nodes = nodes.filter(n => keep.has(n.id))
    edges = edges.filter(e => keep.has(e.source) && (e.target === null || keep.has(e.target)))
  }
  return { nodes, edges }
}

export function compareGraphs(before, after) {
  const rows = []
  for (const table of [...graphTables, 'evidence']) {
    for (const id of new Set([...before[table].keys(), ...after[table].keys()])) {
      const old = before[table].get(id)
      const current = after[table].get(id)
      if (!old || !current) {
        rows.push({ table, id, change: old ? 'Removed' : 'Added', fields: [], old, current })
      } else {
        const fields = Object.keys(current).filter(key => JSON.stringify(current[key]) !== JSON.stringify(old[key]))
        if (fields.length) rows.push({ table, id, change: 'Changed', fields, old, current })
      }
    }
  }
  return rows
}

export function sourceLabel(loc) {
  if (loc.line === null) return loc.file
  return loc.file + ':' + loc.line + (loc.endLine && loc.endLine !== loc.line ? '–' + loc.endLine : '')
}

// Mermaid node attributes use YAML quoted scalars. Escape grammar characters before parsing
// and preserve literal angle brackets through Mermaid's SVG text sanitizer.
function nodeLabel(value) {
  return value.replace(/\s+/gu, ' ').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replace(/[^\p{L}\p{N} ._:/-]/gu, ch => {
      const point = ch.codePointAt(0)
      return point <= 0xffff ? '\\u' + point.toString(16).padStart(4, '0') : '\\U' + point.toString(16).padStart(8, '0')
    })
}

function edgeLabel(value) {
  return value.replace(/\s+/gu, ' ').replace(/[&<>"#%`|\\$\x00-\x1f]/gu, ch => {
    if (ch === '<') return '#lt;'
    if (ch === '>') return '#gt;'
    if (ch === '&') return '#amp;'
    return '#' + ch.codePointAt(0) + ';'
  })
}

export function toMermaid(view, inventory) {
  const lines = ['%% Kurapika assessment', 'flowchart LR']
  const aliases = new Map()
  const originalIds = new Map()
  const strokes = new Map([['analyzed', '#738bb6'], ['validated', '#4e9874'], ['unresolved', '#b18a35'], ['blocked', '#be7771'], ['completed', '#4e9874'], ['in_progress', '#c08b24'], ['not_started', '#89909a']])
  const usedStyles = new Set()
  view.nodes.forEach((node, index) => {
    const alias = 'n' + index
    aliases.set(node.id, alias)
    originalIds.set(alias, node.id)
    lines.push('  ' + alias + '@{ shape: rect, label: "' + nodeLabel(node.symbol || node.id) + '" }')
    const status = node.kind === 'function' && (node.analysisState || inventory) ? functionState(node, inventory) : node.status
    if (strokes.has(status)) {
      usedStyles.add(status)
      lines.push('  class ' + alias + ' s_' + status)
    }
  })
  view.edges.forEach((edge, index) => {
    let target = aliases.get(edge.target)
    if (edge.target === null) {
      target = 'unknown' + index
      lines.push('  ' + target + '(["Unknown target"])')
    }
    const arrow = edge.status === 'unresolved' ? '-.->' : '-->'
    lines.push('  ' + aliases.get(edge.source) + ' e' + index + '@' + arrow + '|"' + edgeLabel(edge.type) + '"| ' + target)
  })
  for (const status of usedStyles) lines.push('  classDef s_' + status + ' stroke:' + strokes.get(status) + ',stroke-width:2px')
  return { diagram: lines.join('\n'), aliases, originalIds }
}

export function exportMermaid(view, compiled, reviews) {
  const annotations = new Map()
  for (const node of view.nodes) {
    const review = reviews.get(JSON.stringify(['nodes', node.id]))
    const references = [...node.locations.map(sourceLabel), review?.references].filter(Boolean).join('\n')
    if (references || review?.notes) annotations.set(compiled.aliases.get(node.id), { references, notes: review?.notes || '' })
  }
  return withAnnotations(compiled.diagram, annotations)
}

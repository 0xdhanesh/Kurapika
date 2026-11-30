import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeAssessment, snapshotAt } from '../src/assessment-format.js'
import { functionCoverage } from '../src/assessment-graph.js'

test('file coverage follows timeline state, counts functions once and preserves unknown locations', () => {
  const [run] = normalizeAssessment({
    runId: "fixture",
    nodes: [
      { id: 'b', file: 'app.js', line: 9 },
      { id: 'a', locations: [{ file: 'app.js', line: 2, endLine: 5 }, { file: 'alt.js' }] },
      { id: 'c', status: 'blocked', summary: 'Awaiting input' },
      { id: 'd', status: 'in_progress' },
      { id: 'library', kind: 'module' }
    ], events: [{ nodes: [{ id: 'a', status: 'analyzed' }] }]
  })
  assert.equal(functionCoverage(snapshotAt(run, 0)).completed, 0)
  const { total, completed, files } = functionCoverage(snapshotAt(run, 1))
  assert.deepEqual([completed, total], [1, 4])
  assert.deepEqual(files.get('app.js').map(r => [r.symbol, r.label]), [
    ['a', 'Analysis completed'], ['b', 'No recorded analysis']
  ])
  assert.equal(files.get('app.js')[0].ranges[0].endLine, 5)
  assert.deepEqual(files.get('').map(r => r.label), ['Blocked', 'In progress'])
})

test('Igris inventory survives import, replay and rewind with explicit completion evidence', async () => {
  await import('fake-indexeddb/auto')
  const { importAssessmentText } = await import('../src/assessment-import.js')
  const { getRunIndex, stageCursor } = await import('../src/assessment-store.js')
  const { coverage, toMermaid } = await import('../src/assessment-graph.js')
  const run = { repository: 'inventory', runId: 'one', indexHash: 'fixed-index',
    files: [{ path: 'app.js', outcome: 'indexed' }, { path: 'empty.js', outcome: 'indexed' },
      { path: 'failed.py', outcome: 'failed', reason: 'Parser unavailable' }],
    nodes: [{ id: 'f', file: 'app.js', analysisState: 'not_started', summary: 'Indexed symbol', completions: [] }],
    evidence: [{ id: 'ev', label: 'Source observation' }],
    events: [{ nodes: [{ id: 'f', analysisState: 'in_progress' }] },
      { nodes: [{ id: 'f', analysisState: 'completed', completions: [
        { agent: 'reviewer', result: 'reviewed', receipt: 'receipts/1.json', evidenceIds: ['ev'] }
      ] }] }] }
  await importAssessmentText(JSON.stringify(run))
  const cursor = stageCursor(await getRunIndex('inventory', 'one'))
  for (const [step, expected] of [[0, 0], [1, 0], [2, 1], [0, 0]]) {
    const { graph } = await cursor.seek(step)
    assert.equal(graph.indexHash, run.indexHash)
    const view = functionCoverage(graph)
    assert.equal(view.files.size, 3)
    assert.equal(view.completed, expected)
    assert.equal(coverage(graph, 'nodes').analyzed, expected)
    assert.equal(graph.files[2].reason, 'Parser unavailable')
    const node = graph.nodes.get('f')
    assert.match(toMermaid({ nodes: [node], edges: [] }, graph.files).diagram, new RegExp('class n0 s_' + node.analysisState))
    assert.equal(node.completions[0]?.receipt, step === 2 ? 'receipts/1.json' : undefined)
  }
  await assert.rejects(importAssessmentText(JSON.stringify({ ...run, indexHash: 'different' })), /different observations/)
})

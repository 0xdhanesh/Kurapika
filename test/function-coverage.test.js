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

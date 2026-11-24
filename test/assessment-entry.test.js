import test from 'node:test'
import assert from 'node:assert/strict'
import { parseAssessment, snapshotAt } from '../src/assessment-format.js'
import { entryFunctions } from '../src/assessment-entry.js'

function candidates(nodes, relationships = []) {
  const run = parseAssessment(JSON.stringify({ nodes, relationships }))[0]
  return entryFunctions(snapshotAt(run)).candidates.map(n => n.id)
}

test('explicit entry markers take priority and preserve multiple entries', () => {
  assert.deepEqual(candidates([{ id: 'main' }, { id: 'a', entry: true }, { id: 'b', entry: true }]), ['a', 'b'])
  assert.deepEqual(candidates([{ id: 'f', symbol: '_start' }, { id: 'unused' }]), ['f'])
})

test('call roots ignore self recursion, parallel calls and non-call references', () => {
  const nodes = [{ id: 'a' }, { id: 'b' }, { id: 'data', kind: 'module' }]
  const edges = [{ source: 'a', target: 'a' }, { source: 'a', target: 'b' }, { source: 'a', target: 'b' }]
  assert.deepEqual(candidates(nodes, [...edges, { source: 'b', target: 'a', type: 'references' }]), ['a'])
  assert.deepEqual(candidates(nodes, [...edges, { source: 'b', target: 'a' }]), [])
  assert.deepEqual(candidates(nodes), ['a', 'b'])
})

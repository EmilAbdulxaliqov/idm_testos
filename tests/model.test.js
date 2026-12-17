import { test } from 'node:test'
import assert from 'node:assert/strict'
import { arrange, base, makeJobs, samples, speeds, step } from '../src/model.js'

test('batch addition decodes names and categorizes items without fetching them', () => {
  const jobs = makeJobs(
    'https://example.com/Art%20book.pdf\nhttps://example.com/demo.mp4',
    '',
    '',
    'Queue',
    0,
    'Documents',
  )
  assert.deepEqual(
    jobs.map((j) => j.name),
    ['Art book.pdf', 'demo.mp4'],
  )
  assert.deepEqual(
    jobs.map((j) => j.category),
    ['Documents', 'Videos'],
  )
  assert.ok(jobs.every((j) => j.status === 'Queued'))
})
test('invalid links and past schedules are rejected', () => {
  assert.throws(() => makeJobs('file:///abc', '', '', 'Queue'))
  assert.throws(() => makeJobs('https://example.com/a', '', '', 'Schedule', 0))
})
test('only eligible queue entries fill open slots', () => {
  const queued = { status: 'Queued' }
  const jobs = arrange(
    [
      { ...queued, id: 1, trash: true },
      { ...queued, id: 2, when: Date.now() + 60000 },
      { ...queued, id: 3 },
      { ...queued, id: 4, priority: 2 },
    ],
    { ...base, parallel: 1 },
  )
  assert.deepEqual(
    jobs.filter((j) => j.status === 'Downloading').map((j) => j.id),
    [4],
  )
})
test('the speed limit is shared across active downloads', () => {
  const rates = speeds(samples(), { ...base, limit: 3 }, 0)
  assert.equal(Object.keys(rates).length, 3)
  assert.ok(Math.abs(Object.values(rates).reduce((a, b) => a + b) - 3) < 0.0001)
})
test('finishing a transfer advances the queue and leaves paused items alone', () => {
  const jobs = samples()
  jobs[0].done = jobs[0].total - 1
  const next = step(jobs, base, speeds(jobs, base, 0))
  assert.equal(next[0].done, next[0].total)
  assert.equal(next[0].status, 'Completed')
  assert.equal(next[4].status, 'Downloading')
  assert.equal(next[3].done, jobs[3].done)
})

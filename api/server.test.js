const { test, before, after } = require('node:test')
const assert = require('node:assert/strict')
const app = require('./server')
let server, base

before(async () => {
  server = app.listen(0)
  await new Promise(resolve => server.once('listening', resolve))
  base = 'http://localhost:' + server.address().port + '/api'
})
after(() => server.close())

async function call(path, status = 200, method = 'GET', data) {
  const response = await fetch(base + path, {
    method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
  })
  assert.equal(response.status, status, method + ' ' + path)
  assert.equal(response.headers.get('access-control-allow-origin'), '*')
  if (status === 204) return assert.equal(await response.text(), '')
  const result = await response.json()
  if (status >= 400) assert.ok(result.error)
  return result
}

test('Health, student info and preflight', async () => {
  const health = await call('/health')
  assert.equal(health.status, 'ok')
  assert.ok(Date.parse(health.time))
  assert.equal((await call('/about')).studentId, '26560028')
  await call('/todos', 204, 'OPTIONS')
})

test('Filter, search and stats', async () => {
  assert.deepEqual(await call('/todos/stats'), { total: 5, done: 2, remaining: 3 })
  assert.equal((await call('/todos?done=false')).length, 3)
  assert.deepEqual(await call('/todos?done=true&q=rEact'), [await call('/todos/2')])
})

test('Todo validation and CRUD', async () => {
  for (const title of [undefined, 3, '   ', 'a'.repeat(101)]) {
    await call('/todos', 400, 'POST', { title })
  }
  const todo = await call('/todos', 201, 'POST', { title: ' Lab 5 ' })
  const path = '/todos/' + todo.id
  assert.equal(todo.title, 'Lab 5')
  await call('/todos', 409, 'POST', { title: 'lab 5' })
  await call(path, 400, 'PUT', { title: 'Changed', done: 'false' })
  assert.deepEqual(await call(path), todo)
  assert.equal((await call(path, 200, 'PUT', { done: true })).done, true)
  await call(path, 204, 'DELETE')
  for (const method of ['GET', 'PUT', 'DELETE']) await call(path, 404, method)
})

test('Note validation, sorting, search and CRUD', async () => {
  await call('/notes', 400, 'POST', { title: ' ' })
  await call('/notes', 400, 'POST', { title: 'A', content: 'x'.repeat(1001) })
  const a = await call('/notes', 201, 'POST', { title: 'A', content: 'x'.repeat(1000) })
  const b = await call('/notes', 201, 'POST', { title: 'B' })
  assert.deepEqual(await call('/notes?sort=oldest'), [a,b])
  assert.deepEqual(await call('/notes?sort=newest'), [b,a])
  const path = '/notes/' + a.id
  const updated = await call(path, 200, 'PUT', { content: 'Keyword' })
  assert.equal(updated.createdAt, a.createdAt)
  assert.ok(updated.updatedAt >= a.createdAt)
  assert.deepEqual(await call('/notes?q=KEY'), [updated])
  assert.deepEqual(await call(path), updated)
  await call(path, 204, 'DELETE')
  for (const method of ['GET', 'PUT', 'DELETE']) await call(path, 404, method)
})

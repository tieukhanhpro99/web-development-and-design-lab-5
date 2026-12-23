// Capture real Express responses for the static report, using an isolated server.
const app = require('./server')
const fs = require('node:fs')
const path = require('node:path')
const assert = require('node:assert/strict')
const groups = {
  exercise1: ['Hello, Express', [
    ['GET', '/health', 200], ['GET', '/about', 200],
  ]],
  exercise2: ['Read Endpoints', [
    ['GET', '/todos', 200], ['GET', '/todos/2', 200],
    ['GET', '/todos?done=false&q=react', 200], ['GET', '/todos?done=true', 200],
  ]],
  exercise3: ['Create with Validation', [
    ['POST', '/todos', 201, { title: 'Finish Lab 5' }],
    ['POST', '/todos', 400, { title: ' ' }],
    ['POST', '/todos', 400, { title: 42 }],
    ['POST', '/todos', 400, { title: 'x'.repeat(101) }],
    ['POST', '/todos', 409, { title: 'finish lab 5' }],
  ]],
  exercise4: ['Update and Delete', [
    ['PUT', '/todos/6', 200, { done: true }], ['GET', '/todos/stats', 200],
    ['DELETE', '/todos/6', 204], ['GET', '/todos/6', 404], ['GET', '/todos/stats', 200],
  ]],
  homework1: ['Notes API', [
    ['POST', '/notes', 201, { title: 'Lab 5', content: 'Test the API' }],
    ['GET', '/notes/1', 200], ['PUT', '/notes/1', 200, { content: 'Test the React client' }],
    ['GET', '/notes?sort=newest&q=React', 200], ['DELETE', '/notes/1', 204],
    ['POST', '/notes', 400, { title: '' }],
  ]],
}
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')

async function generate(server) {
  const nav = Object.keys(groups).map(key =>
    '<a href="../' + key + '/">' + key.replace('exercise','Ex. ').replace('homework','HW ') + '</a>'
  ).join(' ')
  for (const [name, [title, examples]] of Object.entries(groups)) {
    let body = ''
    for (const [method, route, status, data] of examples) {
      const response = await fetch('http://127.0.0.1:' + server.address().port + '/api' + route, {
        method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
      })
      assert.equal(response.status, status)
      const result = status === 204 ? '(empty body)' : JSON.stringify(await response.json(), null, 2)
      body += `<article><h2>${method} /api${escape(route)}</h2>
        ${data ? '<pre>' + escape(JSON.stringify(data)) + '</pre>' : ''}
        <strong>${status} ${response.statusText}</strong><pre>${escape(result)}</pre></article>`
    }
    const dir = path.join(__dirname, '../client/dist', name)
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="en">
      <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
      <title>${title} · Lab 5</title><style>
      body{margin:40px auto;padding:0 16px;max-width:760px;background:#f9f8f3;color:#203e36;font:16px/1.5 system-ui}
      a,strong{color:#20634f}a{margin-right:14px}h1{font: bold 38px Georgia}h2{font-size:18px;overflow-wrap:anywhere}
      article{background:white;border:1px solid #dedfd7;border-radius:14px;padding:4px 20px;margin:20px 0}
      pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#eff4ee;padding:14px;border-radius:8px}
      </style><nav><a href="../">Daybook</a> ${nav} <a href="../#notes">Notes</a></nav>
      <h1>${title}</h1><p>Sample responses recorded from Express during the site build.</p>${body}</html>`)
  }
}
const server = app.listen(0, '127.0.0.1', () => generate(server).finally(() => server.close()))

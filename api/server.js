const express = require('express')
const cors = require('cors')
const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req, res) => res.send('Hello from my first API!'))
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }))
app.get('/api/about', (req, res) => res.json({
  name: 'Nguyễn Nam Khánh',
  studentId: '26560028',
  course: 'Web Development and Design',
}))

const todos = [
  { id: 1, title: 'Learn HTML', done: true },
  { id: 2, title: 'Learn React', done: true },
  { id: 3, title: 'Build an Express API', done: false },
  { id: 4, title: 'Test routes in Postman', done: false },
  { id: 5, title: 'Connect React to the API', done: false },
]
let nextTodoId = 6

function matches(text, query) {
  return text.toLowerCase().includes(String(query ?? '').toLowerCase())
}

app.get('/api/todos', (req, res) => {
  const { done, q } = req.query
  if (done !== undefined && !['true', 'false'].includes(done)) {
    return res.status(400).json({ error: 'done must be true or false' })
  }
  res.json(todos.filter(t => (done === undefined || String(t.done) === done) && matches(t.title, q)))
})

app.get('/api/todos/stats', (req, res) => {
  const done = todos.filter(t => t.done).length
  res.json({ total: todos.length, done, remaining: todos.length - done })
})

// Share lookup and 404 handling across GET, PUT and DELETE.
function findById(items, label) {
  return (req, res, next) => {
    const item = items.find(item => item.id === Number(req.params.id))
    if (!item) return res.status(404).json({ error: label + ' not found' })
    res.locals.item = item
    next()
  }
}

function removeFrom(items) {
  return (req, res) => {
    items.splice(items.indexOf(res.locals.item), 1)
    res.status(204).end()
  }
}

function saveTodo(req, res) {
  const existing = res.locals.item
  const { title = existing?.title, done = existing?.done ?? false } = req.body ?? {}
  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Enter a task title.' })
  }
  if ([...title.trim()].length > 100) {
    return res.status(400).json({ error: 'Task titles can contain up to 100 characters.' })
  }
  if (typeof done !== 'boolean') {
    return res.status(400).json({ error: 'done must be true or false' })
  }
  if (todos.some(t => t !== existing && t.title.toLowerCase() === title.trim().toLowerCase())) {
    return res.status(409).json({ error: 'A task with this title already exists.' })
  }
  const todo = existing ?? { id: nextTodoId++ }
  Object.assign(todo, { title: title.trim(), done })
  if (!existing) todos.push(todo)
  res.status(existing ? 200 : 201).json(todo)
}

app.post('/api/todos', saveTodo)
app.route('/api/todos/:id')
  .all(findById(todos, 'Todo'))
  .get((req, res) => res.json(res.locals.item))
  .put(saveTodo)
  .delete(removeFrom(todos))

const notes = []
let nextNoteId = 1

app.get('/api/notes', (req, res) => {
  const { sort = 'newest', q } = req.query
  if (!['newest', 'oldest'].includes(sort)) {
    return res.status(400).json({ error: 'Choose newest or oldest.' })
  }
  const results = notes.filter(n => matches(n.title, q) || matches(n.content, q))
  // Notes are appended in creation order. Editing preserves that order.
  res.json(sort === 'newest' ? results.reverse() : results)
})

function saveNote(req, res) {
  const existing = res.locals.item
  const { title = existing?.title, content = existing?.content ?? '' } = req.body ?? {}
  if (typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Enter a note title.' })
  }
  if (typeof content !== 'string' || [...content].length > 1000) {
    return res.status(400).json({ error: 'Content must be text of up to 1000 characters.' })
  }
  const now = new Date().toISOString()
  const note = existing ?? { id: nextNoteId++, createdAt: now }
  Object.assign(note, { title: title.trim(), content, updatedAt: now })
  if (!existing) notes.push(note)
  res.status(existing ? 200 : 201).json(note)
}

app.post('/api/notes', saveNote)
app.route('/api/notes/:id')
  .all(findById(notes, 'Note'))
  .get((req, res) => res.json(res.locals.item))
  .put(saveNote)
  .delete(removeFrom(notes))

app.use((req, res) => res.status(404).json({ error: 'Route not found' }))
app.use((err, req, res, next) => {
  res.status(err.status || 500).json({ error: err.type === 'entity.parse.failed' ? 'Invalid JSON' : 'Request failed' })
})

if (require.main === module) {
  const port = Number(process.env.PORT || 3000)
  app.listen(port, err => {
    if (err) throw err
    console.log('Server running at http://localhost:' + port)
  })
}
module.exports = app

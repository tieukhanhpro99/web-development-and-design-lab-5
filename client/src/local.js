// GitHub Pages has no Node runtime. Keep the demo private to this browser.
const key = 'uit.lab5.daybook.v1'
const initial = {
  todos: ['Learn HTML', 'Learn React', 'Build an Express API', 'Test routes in Postman', 'Connect React to the API']
    .map((title, i) => ({ id: i + 1, title, done: i < 2 })),
  notes: [],
  nextId: 6,
}

export function localRequest(path, method, data) {
  const db = JSON.parse(localStorage.getItem(key)) ?? structuredClone(initial)
  const { pathname, searchParams } = new URL(path, location.origin)
  const [, resource, id] = pathname.split('/')
  const tasks = resource === 'todos'
  const items = db[resource]
  if (method === 'GET') {
    if (tasks) {
      const done = searchParams.get('done')
      return items.filter(t => done === null || String(t.done) === done)
    }
    const q = (searchParams.get('q') ?? '').toLowerCase()
    const matches = items.filter(n => [n.title, n.content].some(s => s.toLowerCase().includes(q)))
    return searchParams.get('sort') === 'oldest' ? matches : matches.reverse()
  }

  const index = items.findIndex(item => item.id === Number(id))
  if (index < 0 && method !== 'POST') throw new Error('Item no longer exists. Refresh to try again.')
  const now = new Date().toISOString()
  let result
  if (method === 'DELETE') {
    items.splice(index, 1)
  } else {
    const item = items[index] ?? { id: db.nextId++, ...(tasks ? { done: false } : { createdAt: now }) }
    const title = (data.title ?? item.title).trim()
    if (!title) throw new Error(tasks ? 'Enter a task title.' : 'Enter a note title.')
    if (tasks) {
      if ([...title].length > 100) throw new Error('Task titles can contain up to 100 characters.')
      if (items.some(t => t !== item && t.title.toLowerCase() === title.toLowerCase())) {
        throw new Error('A task with this title already exists.')
      }
    } else if ([...data.content].length > 1000) {
      throw new Error('Content must be text of up to 1000 characters.')
    }
    result = Object.assign(item, data, { title }, tasks ? {} : { updatedAt: now })
    if (index < 0) items.push(result)
  }
  localStorage.setItem(key, JSON.stringify(db))
  return result
}

import { useEffect, useState } from 'react'
import { BookOpen, ListChecks, NotebookPen, Plus, Trash2, Check, Search, Pencil, X } from 'lucide-react'
import { request, useList } from './api'

function Status({ list, empty }) {
  if (list.loading) return <p role="status">Loading…</p>
  if (list.error) return <p role="alert"><span>{list.error}</span> <button onClick={list.refresh} disabled={list.busy}>Retry</button></p>
  if (!list.items.length) return <p className="empty">{empty}</p>
}

function Tasks() {
  const [filter, setFilter] = useState('All')
  const [title, setTitle] = useState('')
  const [editing, setEditing] = useState(null)
  const list = useList('/todos' + (filter === 'All' ? '' : '?done=' + (filter === 'Done')))
  const visible = task => filter === 'All' || task.done === (filter === 'Done')

  function add(event) {
    event.preventDefault()
    list.save(async () => {
      const task = await request('/todos', 'POST', { title })
      if (visible(task)) list.setItems(prev => [...prev, task])
      else setFilter('All')
      setTitle('')
    })
  }

  function update(task, changes) {
    list.save(async () => {
      const result = await request('/todos/' + task.id, 'PUT', changes)
      list.setItems(prev => prev.map(t => t.id === task.id ? result : t).filter(visible))
      setEditing(null)
    })
  }

  function remove(id) {
    list.save(async () => {
      await request('/todos/' + id, 'DELETE')
      list.setItems(prev => prev.filter(t => t.id !== id))
    })
  }

  return <>
    <form className="add" onSubmit={add}>
      <input aria-label="New task" placeholder="Add a new task…" disabled={list.busy} value={title} onChange={e => setTitle(e.target.value)} />
      <button className="primary" disabled={list.busy}><Plus/>Add task</button>
    </form>
    <div className="toolbar">
      {['All','Active','Done'].map(f => <button key={f} aria-pressed={filter === f} disabled={list.busy}
        onClick={() => { setEditing(null); setFilter(f) }}>{f}</button>)}
      <small>{list.items.length} {list.items.length === 1 ? 'task' : 'tasks'}</small>
    </div>
    <Status list={list} empty="No tasks here"/>
    {!list.loading && <ul>{list.items.map(t => <li key={t.id}>
      {editing?.id === t.id ?
        <form className="row" onSubmit={e => { e.preventDefault(); update(t, { title: editing.title }) }}>
          <input autoFocus aria-label="Edit title" value={editing.title} disabled={list.busy}
            onChange={e => setEditing({ ...t, title: e.target.value })}/>
          <button disabled={list.busy}>Save</button>
          <button disabled={list.busy} type="button" aria-label="Cancel" onClick={() => setEditing(null)}><X/></button>
        </form> :
        <>
          <button className="task" disabled={list.busy} aria-pressed={t.done} onClick={() => update(t, { done: !t.done })}>
            <span>{t.done && <Check size={14}/>}</span>{t.title}
          </button>
          <Actions item={t} busy={list.busy} edit={setEditing} remove={remove}/>
        </>}
    </li>)}</ul>}
  </>
}

function Actions({ item, busy, edit, remove }) {
  return <>
    <button disabled={busy} aria-label={'Edit ' + item.title} onClick={() => edit(item)}><Pencil/></button>
    <button disabled={busy} className="delete" aria-label={'Delete ' + item.title} onClick={() => remove(item.id)}><Trash2/></button>
  </>
}

function Notes() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState('newest')
  const [draft, setDraft] = useState(null)
  const list = useList('/notes?' + new URLSearchParams({ sort, q: query }))

  useEffect(() => {
    const timer = setTimeout(() => setQuery(search), 300)
    return () => clearTimeout(timer)
  }, [search])

  function submit(event) {
    event.preventDefault()
    list.save(async () => {
      const { id, title, content } = draft
      await request(id ? '/notes/' + id : '/notes', id ? 'PUT' : 'POST', { title, content })
      setDraft(null)
      setSearch('')
      setQuery('')
      list.refresh()
    })
  }

  function remove(id) {
    list.save(async () => {
      await request('/notes/' + id, 'DELETE')
      list.setItems(prev => prev.filter(n => n.id !== id))
    })
  }

  return <>
    <div className="row tools">
      <label><Search/><input type="search" aria-label="Search notes" placeholder="Search notes" value={search}
        disabled={list.saving} onChange={e => setSearch(e.target.value)}/></label>
      <select aria-label="Sort notes" disabled={list.busy} value={sort} onChange={e => setSort(e.target.value)}>
        <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
      </select>
      <button className="primary" disabled={list.busy || !!draft} onClick={() => setDraft({ title: '', content: '' })}><Plus/>New note</button>
    </div>
    {draft && <form className="editor" onSubmit={submit}>
      <input autoFocus aria-label="Title" placeholder="Title" value={draft.title} disabled={list.saving}
        onChange={e => setDraft({ ...draft, title: e.target.value })}/>
      <textarea aria-label="Content" placeholder="Write a note…" rows="5" value={draft.content} disabled={list.saving}
        onChange={e => setDraft({ ...draft, content: e.target.value })}/>
      <div className="row"><small>{[...draft.content].length}/1000</small>
        <button type="button" disabled={list.saving} onClick={() => setDraft(null)}>Cancel</button>
        <button className="primary" disabled={list.busy}>Save note</button>
      </div>
    </form>}
    <Status list={list} empty={query ? 'No matching notes' : draft ? '' : 'No notes yet'}/>
    {!list.loading && list.items.map(n => <article key={n.id}>
      <div className="row"><h2>{n.title}</h2><Actions item={n} busy={list.busy || !!draft} edit={setDraft} remove={remove}/></div>
      <p>{n.content}</p><small>Updated {new Date(n.updatedAt).toLocaleString()}</small>
    </article>)}
  </>
}

export default function App() {
  const currentPage = () => location.hash === '#notes' ? 'Notes' : 'Tasks'
  const [page, setPage] = useState(currentPage)
  useEffect(() => {
    const navigate = () => setPage(currentPage())
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  return <>
    <header><nav>
      <strong><BookOpen/>Daybook</strong>
      <button aria-pressed={page === 'Tasks'} onClick={() => { location.hash = 'tasks' }}><ListChecks/>Tasks</button>
      <button aria-pressed={page === 'Notes'} onClick={() => { location.hash = 'notes' }}><NotebookPen/>Notes</button>
      <b title="Nguyễn Nam Khánh">NK</b>
    </nav></header>
    <main>
      <section>
        <time>{new Date().toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric' })}</time>
        <h1>My {page.toLowerCase()}</h1>
      </section>
      {page === 'Tasks' ? <Tasks/> : <Notes/>}
      {import.meta.env.MODE === 'pages' && <footer>
        <small>Demo · Saved in this browser</small>
        <a href="exercise1/">API examples</a>
        <a href="LAB5_Nguyen_Nam_Khanh_26560028.pdf">Lab report</a>
      </footer>}
    </main>
  </>
}

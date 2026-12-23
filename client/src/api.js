import { useEffect, useState } from 'react'

export async function request(path, method = 'GET', data, signal) {
  if (import.meta.env.MODE === 'pages') {
    const { localRequest } = await import('./local')
    signal?.throwIfAborted()
    return localRequest(path, method, data)
  }
  const response = await fetch(import.meta.env.VITE_API_URL + path, {
    method, signal,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: JSON.stringify(data),
  })
  if (response.status === 204) return
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'HTTP ' + response.status)
  return result
}

export function useList(path) {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  const refresh = () => setRevision(n => n + 1)

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    setLoading(true)
    setError('')
    request(path, 'GET', undefined, signal)
      .then(data => { if (!signal.aborted) setItems(data) })
      .catch(err => { if (!signal.aborted) setError(err.message) })
      .finally(() => { if (!signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [path, revision])

  async function save(action) {
    setSaving(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }
  return { items, setItems, loading, saving, busy: loading || saving, error, save, refresh }
}

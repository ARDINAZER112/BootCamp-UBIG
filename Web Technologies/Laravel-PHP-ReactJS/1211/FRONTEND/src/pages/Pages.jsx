import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, pickList, slugify } from '../api'
import { useHotkeys, useTitle } from '../hooks'
import { ConfirmDialog, Field, Modal, Navbar } from '../components/ui'

const EMPTY = { title: '', slug: '', summary: '' }

export default function Pages() {
  useTitle('Pages')
  const [pages, setPages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null) // null | 'new' | page
  const [deleting, setDeleting] = useState(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api('/pages')
      setPages(pickList(res.data, 'pages'))
      setError('')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  useHotkeys({
    'alt+n': () => { setDeleting(null); setEditing('new') },
    escape: () => { setEditing(null); setDeleting(null) },
  })

  const onSaved = () => {
    setEditing(null)
    load()
  }

  const confirmDelete = async () => {
    setDeleteBusy(true)
    try {
      await api(`/pages/${deleting.slug}`, { method: 'DELETE' })
      setPages((p) => p.filter((x) => x.id !== deleting.id))
      setDeleting(null)
    } catch (err) {
      setError(err.message)
      setDeleting(null)
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <div className="app-layout">
      <Navbar />
      <main className="app-main">
        <div className="page-container">
          <div className="page-header">
            <div className="page-header__left">
              <h1 className="page-title">My Pages</h1>
              <p className="page-subtitle">{pages.length} page{pages.length === 1 ? '' : 's'} · manage your web content</p>
            </div>
            <div>
              <button className="btn btn--primary" type="button" onClick={() => setEditing('new')}>
                + New Page <span className="kbd">Alt+N</span>
              </button>
            </div>
          </div>

          {error && <div className="alert" style={{ marginBottom: '1rem' }}>{error}</div>}

          {loading ? (
            <div className="loading">Loading pages…</div>
          ) : pages.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">□</div>
              <div className="empty-state__title">No pages yet</div>
              <div className="empty-state__text">Create your first page to start building.</div>
              <button className="btn btn--primary" type="button" onClick={() => setEditing('new')}>+ New Page</button>
            </div>
          ) : (
            <div className="pages-grid">
              {pages.map((p) => (
                <div className="page-item" key={p.id}>
                  <div className="page-item__info">
                    <span className="page-item__title">
                      <Link to={`/pages/${p.slug}/builder`}>{p.title}</Link>
                      <span className="page-item__title-arrow">→</span>
                    </span>
                    <div className="page-item__meta">
                      <span className="page-item__slug">/{p.slug}</span>
                      {p.summary && <span className="page-item__summary">{p.summary}</span>}
                    </div>
                  </div>
                  <div className="page-item__actions">
                    <Link to={`/pages/${p.slug}/builder`} className="btn btn--ghost btn--sm">Build</Link>
                    <button className="btn btn--ghost btn--sm" type="button" onClick={() => setEditing(p)}>Edit</button>
                    <button className="btn btn--danger btn--sm" type="button" onClick={() => setDeleting(p)}>Delete</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {editing && (
        <PageForm page={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={onSaved} />
      )}

      {deleting && (
        <ConfirmDialog title="Delete Page" okLabel="Ok" busy={deleteBusy}
          onCancel={() => setDeleting(null)} onConfirm={confirmDelete}>
          Are you sure you want to delete <strong>&quot;{deleting.title}&quot;</strong>?<br />
          This action cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  )
}

function PageForm({ page, onClose, onSaved }) {
  const isEdit = !!page
  const [form, setForm] = useState(page ? { title: page.title, slug: page.slug, summary: page.summary || '' } : EMPTY)
  const [slugTouched, setSlugTouched] = useState(isEdit)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const onTitle = (e) => {
    const title = e.target.value
    setForm((f) => ({ ...f, title, slug: slugTouched ? f.slug : slugify(title) }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    setMessage('')
    try {
      if (isEdit) await api(`/pages/${page.slug}`, { method: 'PUT', body: form })
      else await api('/pages', { method: 'POST', body: form })
      onSaved()
    } catch (err) {
      if (err.status === 422) setErrors(err.errors)
      else setMessage(err.message)
      setBusy(false)
    }
  }

  return (
    <Modal title={isEdit ? 'Edit Page' : 'New Page'} onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <div className="modal__body">
          {message && <div className="alert">{message}</div>}
          <Field label="Title" id="page-title" placeholder="e.g. Homepage" value={form.title}
            onChange={onTitle} error={errors.title} autoFocus />
          <Field label="Slug" id="page-slug" placeholder="e.g. homepage" value={form.slug}
            onChange={(e) => { setSlugTouched(true); setForm({ ...form, slug: e.target.value }) }}
            error={errors.slug} hint="Auto-generated from title. Lowercase letters, numbers and hyphens." />
          <Field label="Summary (optional)" id="page-summary" as="textarea" placeholder="Brief description of this page…"
            value={form.summary} onChange={(e) => setForm({ ...form, summary: e.target.value })} error={errors.summary} />
        </div>
        <div className="modal__footer">
          <button className="btn btn--ghost" type="button" onClick={onClose}>Cancel</button>
          <button className="btn btn--primary" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  )
}

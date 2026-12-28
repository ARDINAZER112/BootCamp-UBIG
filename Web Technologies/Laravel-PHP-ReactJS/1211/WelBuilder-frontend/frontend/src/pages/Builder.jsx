import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, fieldKey, humanize, normalizeFields, pickList } from '../api'
import { useHotkeys, useTitle } from '../hooks'
import { ConfirmDialog, Navbar } from '../components/ui'

const pad = (n) => String(n).padStart(2, '0')

const normalizeSection = (s, templates) => {
  const tpl = s.template || templates.find((t) => t.id === s.template_id) || {}
  return { id: s.id, position: s.position, template: tpl, fields: normalizeFields(s.fields) }
}

const draftOf = (section) =>
  Object.fromEntries(section.fields.map((f) => [f.id, f.value ?? '']))

export default function Builder() {
  const { slug } = useParams()
  const [page, setPage] = useState(null)
  const [sections, setSections] = useState([])
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState(null) // { type, text }
  const [openId, setOpenId] = useState(null)
  const [drafts, setDrafts] = useState({})
  const [savingId, setSavingId] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [showAdd, setShowAdd] = useState(false)
  const [removing, setRemoving] = useState(null)
  const [removeBusy, setRemoveBusy] = useState(false)
  const [dragId, setDragId] = useState(null)
  const [overId, setOverId] = useState(null)

  useTitle('Page Builder')

  const load = useCallback(async () => {
    try {
      const [p, t] = await Promise.all([api(`/pages/${slug}`), api('/templates')])
      const tpls = pickList(t.data, 'templates', 'Template').map((x) => ({ ...x, fields: normalizeFields(x.fields) }))
      const secs = (p.data.sections || []).map((s) => normalizeSection(s, tpls)).sort((a, b) => a.position - b.position)
      setTemplates(tpls)
      setPage(p.data)
      setSections(secs)
      setDrafts(Object.fromEntries(secs.map((s) => [s.id, draftOf(s)])))
      setLoadError('')
    } catch (err) {
      setLoadError(err.status === 404 ? 'Page not found.' : err.status === 403 ? 'You do not have access to this page.' : err.message)
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => { load() }, [load])

  const flash = (type, text) => {
    setNotice({ type, text })
    clearTimeout(flash.t)
    flash.t = setTimeout(() => setNotice(null), 3000)
  }

  useHotkeys({
    'alt+s': () => { if (page) setShowAdd(true) },
    escape: () => {
      if (removing) setRemoving(null)
      else if (showAdd) setShowAdd(false)
      else setOpenId(null)
    },
  })

  const toggle = (id) => setOpenId((cur) => (cur === id ? null : id))

  const setDraft = (sectionId, fieldId, value) =>
    setDrafts((d) => ({ ...d, [sectionId]: { ...d[sectionId], [fieldId]: value } }))

  const discard = (section) => {
    setDrafts((d) => ({ ...d, [section.id]: draftOf(section) }))
    setFieldErrors((e) => ({ ...e, [section.id]: null }))
  }

  const save = async (section) => {
    setSavingId(section.id)
    setFieldErrors((e) => ({ ...e, [section.id]: null }))
    try {
      const d = drafts[section.id] || {}
      const res = await api(`/pages/${slug}/sections/${section.id}/fields`, {
        method: 'PUT',
        body: { fields: section.fields.map((f) => ({ field_id: f.id, value: d[f.id] ?? '' })) },
      })
      const fields = normalizeFields(res.data?.fields)
      const updated = { ...section, fields: fields.length ? fields : section.fields.map((f) => ({ ...f, value: d[f.id] })) }
      setSections((list) => list.map((s) => (s.id === section.id ? updated : s)))
      setDrafts((all) => ({ ...all, [section.id]: draftOf(updated) }))
      flash('success', `"${section.template.name}" saved.`)
    } catch (err) {
      if (err.status === 422) setFieldErrors((e) => ({ ...e, [section.id]: err.errors }))
      flash('error', err.message)
    } finally {
      setSavingId(null)
    }
  }

  const addSection = async (templateId) => {
    const res = await api(`/pages/${slug}/sections`, {
      method: 'POST',
      body: { template_id: Number(templateId), position: sections.length + 1 },
    })
    const s = normalizeSection(res.data, templates)
    setSections((list) => [...list, s])
    setDrafts((d) => ({ ...d, [s.id]: draftOf(s) }))
    setOpenId(s.id)
    setShowAdd(false)
    flash('success', `"${s.template.name}" added.`)
  }

  const confirmRemove = async () => {
    setRemoveBusy(true)
    try {
      await api(`/pages/${slug}/sections/${removing.id}`, { method: 'DELETE' })
      setSections((list) => list.filter((s) => s.id !== removing.id).map((s, i) => ({ ...s, position: i + 1 })))
      flash('success', 'Section removed.')
    } catch (err) {
      flash('error', err.message)
    } finally {
      setRemoveBusy(false)
      setRemoving(null)
    }
  }

  const drop = async (targetId) => {
    const fromId = dragId
    setDragId(null)
    setOverId(null)
    if (!fromId || fromId === targetId) return
    const prev = sections
    const next = [...prev]
    const from = next.findIndex((s) => s.id === fromId)
    const to = next.findIndex((s) => s.id === targetId)
    const [moved] = next.splice(from, 1)
    next.splice(to, 0, moved)
    const ordered = next.map((s, i) => ({ ...s, position: i + 1 }))
    setSections(ordered)
    try {
      await api(`/pages/${slug}/sections/reorder`, { method: 'PUT', body: { sections: ordered.map((s) => s.id) } })
      flash('success', 'Order saved.')
    } catch (err) {
      setSections(prev)
      flash('error', `Reorder failed: ${err.message}`)
    }
  }

  return (
    <div className="app-layout">
      <Navbar />
      <div className="app-main">
        {loading ? (
          <div className="loading">Loading builder…</div>
        ) : loadError ? (
          <div className="page-container">
            <div className="empty-state">
              <div className="empty-state__title">{loadError}</div>
              <Link to="/pages" className="btn btn--ghost">← Back to Pages</Link>
            </div>
          </div>
        ) : (
          <div className="builder-layout">
            <div className="builder-main">
              <div className="builder-toolbar">
                <div className="builder-toolbar__left">
                  <div className="builder-breadcrumb">
                    <Link to="/pages">Pages</Link>
                    <span>→</span>
                    <span>{page.title}</span>
                  </div>
                  <span className="builder-sidebar__slug">/{page.slug}</span>
                  <div className="builder-toolbar__divider" />
                  <span className="tag">{sections.length} section{sections.length === 1 ? '' : 's'}</span>
                </div>
                <div className="navbar__actions">
                  <button className="btn btn--primary btn--sm" type="button" onClick={() => setShowAdd(true)}>
                    + Add Section <span className="kbd">Alt+S</span>
                  </button>
                  <Link to={`/pages/${page.slug}/preview`} className="btn btn--ghost btn--sm">Preview</Link>
                </div>
              </div>

              <div className="builder-canvas">
                {notice && <div className={`alert${notice.type === 'success' ? ' alert--success' : ''}`}>{notice.text}</div>}

                {sections.length === 0 && !showAdd && (
                  <div className="empty-state">
                    <div className="empty-state__title">No sections yet</div>
                    <div className="empty-state__text">Add a section from a template to start building this page.</div>
                    <button className="btn btn--primary" type="button" onClick={() => setShowAdd(true)}>+ Add Section</button>
                  </div>
                )}

                {sections.map((s, i) => (
                  <SectionEditor
                    key={s.id}
                    index={i}
                    section={s}
                    open={openId === s.id}
                    draft={drafts[s.id] || {}}
                    errors={fieldErrors[s.id]}
                    saving={savingId === s.id}
                    dragging={dragId === s.id}
                    dropTarget={overId === s.id && dragId !== s.id}
                    onToggle={() => toggle(s.id)}
                    onChange={(fid, v) => setDraft(s.id, fid, v)}
                    onSave={() => save(s)}
                    onDiscard={() => discard(s)}
                    onRemove={() => setRemoving(s)}
                    onDragStart={() => setDragId(s.id)}
                    onDragEnd={() => { setDragId(null); setOverId(null) }}
                    onDragOver={() => dragId && setOverId(s.id)}
                    onDrop={() => drop(s.id)}
                  />
                ))}

                {showAdd && <AddSectionPanel templates={templates} onAdd={addSection} onClose={() => setShowAdd(false)} />}
              </div>
            </div>
          </div>
        )}
      </div>

      {removing && (
        <ConfirmDialog title="Remove Section" okLabel="Ok, Remove" busy={removeBusy}
          onCancel={() => setRemoving(null)} onConfirm={confirmRemove}>
          Remove <strong>&quot;{removing.template.name}&quot;</strong> from this page?<br />
          This action cannot be undone.
        </ConfirmDialog>
      )}
    </div>
  )
}

function SectionEditor({
  index, section, open, draft, errors, saving, dragging, dropTarget,
  onToggle, onChange, onSave, onDiscard, onRemove, onDragStart, onDragEnd, onDragOver, onDrop,
}) {
  const filled = section.fields.filter((f) => f.value)
  const cls = ['field-editor', open && 'field-editor--open', dragging && 'field-editor--dragging', dropTarget && 'field-editor--drop-target']
    .filter(Boolean).join(' ')

  return (
    <div
      className={cls}
      onDragOver={(e) => { e.preventDefault(); onDragOver() }}
      onDrop={(e) => { e.preventDefault(); onDrop() }}
    >
      <div
        className="field-editor__header"
        draggable
        onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', String(section.id)); onDragStart() }}
        onDragEnd={onDragEnd}
        onClick={onToggle}
        title="Click to edit · drag to reorder"
      >
        <div className="field-editor__header-left">
          <span className="field-editor__drag" aria-hidden>⠿</span>
          <div>
            <div className="field-editor__title">
              <span className="tag">{pad(index + 1)}</span>&nbsp; {section.template.name}
            </div>
            <div className="field-editor__meta">template: {section.template.slug} · {section.fields.length} fields</div>
          </div>
        </div>
        <div className="navbar__actions">
          <button className="btn btn--danger btn--sm" type="button"
            onClick={(e) => { e.stopPropagation(); onRemove() }}>Remove</button>
          <div className="field-editor__toggle">
            <span>{open ? 'Collapse' : 'Expand'}</span>
            <svg className="field-editor__chevron" width="12" height="8" viewBox="0 0 12 8" fill="none">
              <path d="M1 1l5 5 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
            </svg>
          </div>
        </div>
      </div>

      {!open && (
        <div className="field-editor__values">
          {filled.length === 0
            ? <span>No content yet — click to edit.</span>
            : filled.map((f) => (
              <span key={f.id}><b>{fieldKey(f)}:</b> {String(f.value).length > 60 ? `${String(f.value).slice(0, 60)}…` : f.value}</span>
            ))}
        </div>
      )}

      {open && (
        <>
          <div className="field-editor__body">
            {section.fields.map((f) => {
              const id = `f-${section.id}-${f.id}`
              const idx = section.fields.indexOf(f)
              const err = errors?.[`fields.${idx}.value`] || errors?.[`fields.${idx}.field_id`]
              const isImage = f.type === 'image'
              const long = /description|subtitle/.test(fieldKey(f))
              const Tag = long && !isImage ? 'textarea' : 'input'
              return (
                <div className="form-group" key={f.id}>
                  <label className="form-label" htmlFor={id}>{humanize(fieldKey(f))}{isImage ? ' (Image URL)' : ''}</label>
                  <Tag
                    id={id}
                    className={`form-input${err ? ' form-input--error' : ''}`}
                    type={isImage ? 'url' : 'text'}
                    placeholder={isImage ? 'https://example.com/image.jpg' : `Enter ${humanize(fieldKey(f)).toLowerCase()}…`}
                    value={draft[f.id] ?? ''}
                    onChange={(e) => onChange(f.id, e.target.value)}
                  />
                  {err && <span className="form-error">{err[0]}</span>}
                  {isImage && draft[f.id] && (
                    <img className="field-editor__img-thumb" src={draft[f.id]} alt={fieldKey(f)}
                      onError={(e) => { e.currentTarget.style.display = 'none' }}
                      onLoad={(e) => { e.currentTarget.style.display = 'block' }} />
                  )}
                </div>
              )
            })}
          </div>
          <div className="field-editor__footer">
            <div className="shortcuts-hint"><span className="kbd">Esc</span> to close</div>
            <div className="field-editor__footer-actions">
              <button className="btn btn--ghost btn--sm" type="button" onClick={onDiscard}>Discard</button>
              <button className="btn btn--primary btn--sm" type="button" onClick={onSave} disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function AddSectionPanel({ templates, onAdd, onClose }) {
  const [templateId, setTemplateId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!templateId) return setError('Please choose a template.')
    setBusy(true)
    setError('')
    try {
      await onAdd(templateId)
    } catch (err) {
      setError(err.errors?.template_id?.[0] || err.errors?.position?.[0] || err.message)
      setBusy(false)
    }
  }

  return (
    <form className="add-section-panel" onSubmit={submit}>
      <div className="add-section-panel__header">
        <span className="add-section-panel__title">Add Section</span>
        <button className="btn btn--ghost btn--sm btn--icon" type="button" onClick={onClose} aria-label="Close">✕</button>
      </div>
      <div className="form-wrap">
        <div className="form-group">
          <label className="form-label" htmlFor="section-template">Section Template</label>
          <select id="section-template" className={`form-input${error ? ' form-input--error' : ''}`}
            value={templateId} onChange={(e) => setTemplateId(e.target.value)} autoFocus>
            <option value="" disabled>Choose a template…</option>
            {templates.map((t) => (
              <option key={t.id} value={t.id}>{t.slug} — {t.name}</option>
            ))}
          </select>
          {error && <span className="form-error">{error}</span>}
          <span className="form-hint">The section will be added at the bottom of the page.</span>
        </div>
        <button className="btn btn--primary" type="submit" style={{ alignSelf: 'flex-start' }} disabled={busy}>
          {busy ? 'Adding…' : 'Add'}
        </button>
      </div>
    </form>
  )
}

import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, fieldKey, humanize, normalizeFields } from '../api'
import { useTitle } from '../hooks'

const pad = (n) => String(n).padStart(2, '0')

function Img({ src, alt, className, placeholderClass, label }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [src])
  if (!src || failed) {
    return <div className={placeholderClass}><span>{src ? 'Image could not be loaded' : (label || alt)}</span></div>
  }
  return <img src={src} alt={alt} className={className} onError={() => setFailed(true)} />
}

const renderers = {
  hero: (v) => (
    <div className="preview-hero-section">
      <div className="preview-hero-section__content">
        <h2 className="preview-hero-section__title">{v.title}</h2>
        {v.subtitle && <p className="preview-hero-section__subtitle">{v.subtitle}</p>}
      </div>
      <Img src={v.background_image} alt="background_image" className="preview-img-cover"
        placeholderClass="preview-hero-section__image-placeholder" label="No image URL provided" />
    </div>
  ),
  about: (v) => (
    <div className="preview-about">
      <Img src={v.image} alt="image" className="preview-img-cover"
        placeholderClass="preview-about__image-placeholder" label="No image URL provided" />
      <div className="preview-about__body">
        <div className="preview-about__label">About Us</div>
        <h2 className="preview-about__heading">{v.heading}</h2>
        {v.description && <p className="preview-about__description">{v.description}</p>}
      </div>
    </div>
  ),
  services: (v) => {
    const items = Object.keys(v)
      .map((k) => k.match(/^service_(\d+)_name$/)?.[1])
      .filter(Boolean)
      .sort((a, b) => a - b)
      .map((n) => ({ n, name: v[`service_${n}_name`], icon: v[`service_${n}_icon`] }))
    return (
      <div className="preview-services">
        <div className="preview-services__heading">{v.title || 'Our Services'}</div>
        <div className="preview-services__grid">
          {items.map((s) => (
            <div className="preview-service-card" key={s.n}>
              <div className="preview-service-card__icon">
                {s.icon ? <img src={s.icon} alt={`service ${s.n} icon`} /> : '□'}
              </div>
              <div className="preview-service-card__name">{s.name}</div>
            </div>
          ))}
        </div>
      </div>
    )
  },
  contact: (v) => (
    <div className="preview-contact">
      <div className="preview-contact__left">
        <h2 className="preview-contact__title">{v.title}</h2>
        <div className="preview-contact__details">
          {v.email && (
            <div className="preview-contact__detail">
              <div className="preview-contact__detail-icon">@</div>
              <a className="preview-contact__detail-value" href={`mailto:${v.email}`}>{v.email}</a>
            </div>
          )}
          {v.phone && (
            <div className="preview-contact__detail">
              <div className="preview-contact__detail-icon">☎</div>
              <span className="preview-contact__detail-value">{v.phone}</span>
            </div>
          )}
        </div>
      </div>
      <Img src={v.map_image} alt="map_image" className="preview-img-cover"
        placeholderClass="preview-contact__map-placeholder" label="No map image provided" />
    </div>
  ),
  cta: (v) => (
    <div className={`preview-cta${v.background_image ? ' preview-cta--bg' : ''}`}
      style={v.background_image ? { backgroundImage: `linear-gradient(rgba(0,0,0,.45),rgba(0,0,0,.45)), url("${v.background_image}")` } : undefined}>
      <div className="preview-cta__text">{v.title}</div>
      {v.button_text && <button className="btn btn--primary" type="button">{v.button_text}</button>}
    </div>
  ),
  footer: (v) => {
    const logo = v.logo || v.logo_url
    return (
      <div className="preview-footer">
        <div className="preview-footer__top">
          <div className="preview-footer__logo-placeholder">
            {logo ? <img src={logo} alt="logo" className="preview-footer__logo-img" /> : <span className="preview-footer__logo-label">logo</span>}
          </div>
          <div className="preview-footer__socials">
            {v.instagram_link && <a href={v.instagram_link} target="_blank" rel="noreferrer" className="preview-footer__social-link">Instagram</a>}
            {v.facebook_link && <a href={v.facebook_link} target="_blank" rel="noreferrer" className="preview-footer__social-link">Facebook</a>}
          </div>
        </div>
        <div className="preview-footer__bottom">
          <span className="preview-footer__copyright">{v.copyright_text}</span>
        </div>
      </div>
    )
  },
}

function GenericSection({ fields }) {
  return (
    <div className="preview-text">
      {fields.map((f) => (
        f.type === 'image'
          ? (f.value ? <img key={f.id} src={f.value} alt={fieldKey(f)} className="preview-hero__image" /> : null)
          : <p key={f.id}><strong>{humanize(fieldKey(f))}:</strong> {f.value}</p>
      ))}
    </div>
  )
}

export default function Preview() {
  const { slug } = useParams()
  const [page, setPage] = useState(null)
  const [error, setError] = useState('')
  useTitle(page ? `Preview: ${page.title}` : 'Preview')

  useEffect(() => {
    api(`/pages/${slug}`)
      .then((res) => setPage(res.data))
      .catch((err) => setError(err.status === 404 ? 'Page not found.' : err.status === 403 ? 'You do not have access to this page.' : err.message))
  }, [slug])

  const sections = [...(page?.sections || [])].sort((a, b) => a.position - b.position)

  return (
    <div className="preview-layout">
      <div className="preview-topbar">
        <div className="preview-topbar__info">
          <span className="preview-topbar__badge">Preview</span>
          <span className="preview-topbar__title">{page?.title}</span>
          {page && <span className="preview-topbar__slug">/{page.slug}</span>}
        </div>
        <Link to={`/pages/${slug}/builder`} className="btn btn--ghost btn--sm">← Back to Builder</Link>
      </div>

      <div className="preview-content">
        {error && <div className="alert">{error}</div>}
        {!page && !error && <div className="loading">Loading preview…</div>}
        {page && sections.length === 0 && (
          <div className="empty-state">
            <div className="empty-state__title">This page has no sections yet</div>
            <Link to={`/pages/${slug}/builder`} className="btn btn--primary">Open Builder</Link>
          </div>
        )}
        {sections.map((s, i) => {
          const fields = normalizeFields(s.fields)
          const values = Object.fromEntries(fields.map((f) => [fieldKey(f), f.value || '']))
          const render = renderers[s.template?.slug]
          return (
            <div className="preview-section" key={s.id}>
              <div className="preview-section__label">
                <span className="preview-section__num">{pad(i + 1)}</span>
                <span className="preview-section__template-name">{s.template?.slug}</span>
              </div>
              <div className="preview-section__body">
                {render ? render(values) : <GenericSection fields={fields} />}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

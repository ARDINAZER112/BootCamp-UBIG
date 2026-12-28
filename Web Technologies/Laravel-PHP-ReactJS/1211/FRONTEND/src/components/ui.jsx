import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'

export function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }
  return (
    <nav className="navbar">
      <Link to="/pages" className="navbar__brand">WelBuilder</Link>
      <div className="navbar__actions">
        {user?.name && (
          <span className="btn btn--ghost btn--sm navbar__user">
            <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
              <circle cx="6.5" cy="4.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
              <path d="M1 12c0-2.485 2.462-4.5 5.5-4.5S12 9.515 12 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" />
            </svg>
            {user.name}
          </span>
        )}
        <button className="btn btn--ghost btn--sm" type="button" onClick={handleLogout}>Logout</button>
      </div>
    </nav>
  )
}

const ErrorIcon = () => (
  <svg width="13" height="13" viewBox="0 0 13 13" fill="none">
    <circle cx="6.5" cy="6.5" r="5.5" stroke="#c0392b" strokeWidth="1.5" />
    <path d="M6.5 4v3" stroke="#c0392b" strokeWidth="1.5" strokeLinecap="square" />
    <circle cx="6.5" cy="9" r="0.7" fill="#c0392b" />
  </svg>
)

export function Field({ label, id, error, hint, as = 'input', children, ...props }) {
  const Tag = as
  return (
    <div className="form-group">
      <label className="form-label" htmlFor={id}>{label}</label>
      <Tag id={id} className={`form-input${error ? ' form-input--error' : ''}`} {...props}>{children}</Tag>
      {error && <span className="form-error"><ErrorIcon />{Array.isArray(error) ? error[0] : error}</span>}
      {!error && hint && <span className="form-hint">{hint}</span>}
    </div>
  )
}

export function Modal({ title, onClose, children, footer, className = '' }) {
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`modal ${className}`} role="dialog" aria-modal="true">
        <div className="modal__header">
          <h2 className="modal__title">{title}</h2>
          <button className="modal__close" type="button" aria-label="Close" onClick={onClose}>✕</button>
        </div>
        {children}
        {footer && <div className="modal__footer">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({ title, children, okLabel = 'Ok', busy, onCancel, onConfirm }) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      className="confirm-dialog"
      footer={<>
        <button className="btn btn--ghost" type="button" onClick={onCancel}>Cancel</button>
        <button className="btn btn--danger" type="button" onClick={onConfirm} disabled={busy} autoFocus>
          {busy ? 'Please wait…' : okLabel}
        </button>
      </>}
    >
      <div className="modal__body">
        <div className="confirm-dialog__icon">!</div>
        <p className="confirm-dialog__text">{children}</p>
      </div>
    </Modal>
  )
}

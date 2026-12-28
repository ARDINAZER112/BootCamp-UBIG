import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../api'
import Alert from '../components/Alert.jsx'
import PageHeader from '../components/PageHeader.jsx'

const emptyForm = {
  job_category: '',
  job_position: '',
  has_experience: '',
  work_experience: '',
  reason_accepted: '',
}

export default function ValidationCreate() {
  const navigate = useNavigate()
  const [categories, setCategories] = useState([])
  const [existing, setExisting] = useState(false)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [message, setMessage] = useState(null)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    let active = true
    Promise.all([api.get('/validations'), api.get('/job_categories')])
      .then(([v, c]) => {
        if (!active) return
        setExisting(Boolean(v.data.validation))
        setCategories(c.data.job_categories || [])
      })
      .catch((err) => active && setMessage({ type: 'danger', text: errorMessage(err) }))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value })

  const canSubmit =
    form.job_category &&
    form.reason_accepted.trim() &&
    form.has_experience &&
    (form.has_experience === 'no' || form.work_experience.trim())

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage(null)
    setErrors({})
    setSubmitting(true)
    try {
      const { data } = await api.post('/validation', {
        job_category: form.job_category,
        job_category_id: form.job_category,
        job_position: form.job_position || null,
        work_experience: form.has_experience === 'yes' ? form.work_experience : null,
        reason_accepted: form.reason_accepted,
      })
      setMessage({ type: 'success', text: data.message })
      setTimeout(() => navigate('/dashboard', { replace: true }), 1200)
    } catch (err) {
      setMessage({ type: 'danger', text: errorMessage(err) })
      setErrors(fieldErrors(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (!loading && existing && !message) return <Navigate to="/dashboard" replace />

  const errorText = (field) => errors[field]?.[0] && <small className="text-danger">{errors[field][0]}</small>

  return (
    <main>
      <PageHeader title="Request Data Validation" />
      <div className="container">
        <Alert type={message?.type}>{message?.text}</Alert>
        {loading ? (
          <div className="text-muted">Loading...</div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="row mb-4">
              <div className="col-md-6">
                <div className="form-group">
                  <div className="d-flex align-items-center mb-3">
                    <label className="mr-3 mb-0">Job Category</label>
                    <select className="form-control-sm" value={form.job_category} onChange={update('job_category')}>
                      <option value="" disabled>
                        -- Choose job category --
                      </option>
                      {categories.map((category) => (
                        <option key={category.id} value={category.id}>
                          {category.job_category}
                        </option>
                      ))}
                    </select>
                  </div>
                  {errorText('job_category_id')}
                  {form.job_category && (
                    <textarea
                      className="form-control"
                      cols="30"
                      rows="5"
                      placeholder="Job position sparate with , (comma)"
                      value={form.job_position}
                      onChange={update('job_position')}
                    />
                  )}
                </div>
              </div>

              <div className="col-md-6">
                <div className="form-group">
                  <div className="d-flex align-items-center mb-3">
                    <label className="mr-3 mb-0">Work Experiences ?</label>
                    <select className="form-control-sm" value={form.has_experience} onChange={update('has_experience')}>
                      <option value="" disabled>
                        -- Choose --
                      </option>
                      <option value="yes">Yes, I have</option>
                      <option value="no">No</option>
                    </select>
                  </div>
                  {form.has_experience === 'yes' && (
                    <textarea
                      className="form-control"
                      cols="30"
                      rows="5"
                      placeholder="Describe your work experiences"
                      value={form.work_experience}
                      onChange={update('work_experience')}
                    />
                  )}
                  {errorText('work_experience')}
                </div>
              </div>

              <div className="col-md-12">
                <div className="form-group">
                  <div className="d-flex align-items-center mb-3">
                    <label className="mr-3 mb-0">Reason Accepted</label>
                  </div>
                  <textarea
                    className="form-control"
                    cols="30"
                    rows="6"
                    placeholder="Explain why you should be accepted"
                    value={form.reason_accepted}
                    onChange={update('reason_accepted')}
                  />
                  {errorText('reason_accepted')}
                </div>
              </div>
            </div>
            <button className="btn btn-primary" disabled={!canSubmit || submitting}>
              {submitting ? 'Sending...' : 'Send Request'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}

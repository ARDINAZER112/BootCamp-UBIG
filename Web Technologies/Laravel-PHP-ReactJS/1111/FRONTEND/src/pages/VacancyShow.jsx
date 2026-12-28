import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import api, { errorMessage, fieldErrors } from '../api'
import Alert from '../components/Alert.jsx'

async function fetchVacancyState(id) {
  const [v, j, a] = await Promise.all([
    api.get('/validations'),
    api.get(`/job_vacancies/${id}`),
    api.get('/applications'),
  ])
  return {
    accepted: v.data.validation?.status === 'accepted',
    vacancy: j.data.vacancy,
    applied: (a.data.vacancies || []).some((item) => String(item.id) === String(id)),
  }
}

export default function VacancyShow() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [accepted, setAccepted] = useState(true)
  const [vacancy, setVacancy] = useState(null)
  const [applied, setApplied] = useState(false)
  const [selected, setSelected] = useState([])
  const [notes, setNotes] = useState('')
  const [message, setMessage] = useState(null)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    let active = true
    fetchVacancyState(id)
      .then((state) => {
        if (!active) return
        setAccepted(state.accepted)
        setVacancy(state.vacancy)
        setApplied(state.applied)
      })
      .catch((err) => active && setMessage({ type: 'danger', text: errorMessage(err) }))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [id])

  const toggle = (positionId) =>
    setSelected((current) =>
      current.includes(positionId) ? current.filter((item) => item !== positionId) : [...current, positionId],
    )

  const handleSubmit = async (event) => {
    event.preventDefault()
    setMessage(null)
    setErrors({})
    setSubmitting(true)
    try {
      const { data } = await api.post('/applications', {
        vacancy_id: Number(id),
        positions: selected,
        notes,
      })
      setMessage({ type: 'success', text: data.message })
      setSelected([])
      setNotes('')
      setTimeout(() => navigate('/dashboard', { replace: true }), 1200)
    } catch (err) {
      setMessage({ type: 'danger', text: errorMessage(err) })
      setErrors(fieldErrors(err))
    } finally {
      setSubmitting(false)
    }
  }

  if (!loading && !accepted) return <Navigate to="/dashboard" replace />

  const errorList = Object.values(errors).flat()

  return (
    <main>
      <header className="jumbotron">
        <div className="container text-center">
          <div>
            <h1 className="display-4">{vacancy?.company || 'Job Vacancy'}</h1>
            <span className="text-muted">{vacancy?.address}</span>
          </div>
        </div>
      </header>

      <div className="container">
        {message && (
          <Alert type={message.type}>
            {message.text}
            {errorList.length > 0 && (
              <ul className="mb-0">
                {errorList.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            )}
          </Alert>
        )}
        {loading && <div className="text-muted">Loading...</div>}
        {vacancy && (
          <form onSubmit={handleSubmit} className="row">
            <div className="col-md-12">
              <div className="form-group">
                <h3>Description</h3>
                {vacancy.description}
                <hr />
              </div>

              <div className="form-group">
                <h3>Select position</h3>
                <table className="table table-bordered table-hover table-striped">
                  <thead>
                    <tr>
                      <th width="1">#</th>
                      <th>Position</th>
                      <th>Capacity</th>
                      <th>Application / Max</th>
                      <th rowSpan="2" />
                    </tr>
                  </thead>
                  <tbody>
                    {vacancy.available_position.map((position) => {
                      const full = position.apply_count >= position.apply_capacity
                      const disabled = full || applied
                      return (
                        <tr key={position.id} className={full ? 'table-warning' : ''}>
                          <td>
                            <input
                              type="checkbox"
                              disabled={disabled}
                              checked={selected.includes(position.id)}
                              onChange={() => toggle(position.id)}
                            />
                          </td>
                          <td>{position.position}</td>
                          <td>{position.capacity}</td>
                          <td>
                            {position.apply_count}/{position.apply_capacity}
                          </td>
                          <td>{full && <span className="badge badge-danger">Full</span>}</td>
                        </tr>
                      )
                    })}
                    <tr>
                      <td colSpan="4" />
                      <td>
                        <button className="btn btn-primary btn-lg" disabled={applied || submitting || selected.length === 0}>
                          {applied ? 'Already applied' : submitting ? 'Applying...' : 'Apply for this job'}
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div className="col-md-12">
              <div className="form-group">
                <div className="d-flex align-items-center mb-3">
                  <label className="mr-3 mb-0">Notes for Company</label>
                </div>
                <textarea
                  className="form-control"
                  cols="30"
                  rows="6"
                  placeholder="Explain why you should be accepted"
                  value={notes}
                  disabled={applied}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </div>
          </form>
        )}
      </div>
    </main>
  )
}

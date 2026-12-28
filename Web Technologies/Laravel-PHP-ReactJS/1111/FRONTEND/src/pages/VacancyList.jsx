import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import api, { errorMessage } from '../api'
import Alert from '../components/Alert.jsx'
import PageHeader from '../components/PageHeader.jsx'

export default function VacancyList() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [accepted, setAccepted] = useState(true)
  const [vacancies, setVacancies] = useState([])
  const [appliedIds, setAppliedIds] = useState([])

  useEffect(() => {
    let active = true
    Promise.all([api.get('/validations'), api.get('/job_vacancies'), api.get('/applications')])
      .then(([v, j, a]) => {
        if (!active) return
        setAccepted(v.data.validation?.status === 'accepted')
        setVacancies(j.data.vacancies || [])
        setAppliedIds((a.data.vacancies || []).map((item) => item.id))
      })
      .catch((err) => active && setError(errorMessage(err)))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  if (!loading && !accepted) return <Navigate to="/dashboard" replace />

  return (
    <main>
      <PageHeader title="Job Vacancies" subtitle="List of job vacancies based on your job category" />
      <div className="container mb-5">
        <Alert>{error}</Alert>
        {loading && <div className="text-muted">Loading...</div>}
        {!loading && vacancies.length === 0 && <div className="alert alert-info">No job vacancies available.</div>}
        <div className="section-body">
          {vacancies.map((vacancy) => {
            const applied = appliedIds.includes(vacancy.id)
            return (
              <article key={vacancy.id} className={`spot${applied ? ' unavailable' : ''}`}>
                <div className="row">
                  <div className="col-5">
                    <h5 className="text-primary">{vacancy.company}</h5>
                    <span className="text-muted">{vacancy.address}</span>
                  </div>
                  <div className="col-4">
                    <h5>Available Position (Capacity)</h5>
                    <span className="text-muted">
                      {vacancy.available_position
                        .map((p) => `${p.position} (${p.capacity})`)
                        .join(', ')}
                    </span>
                  </div>
                  <div className="col-3">
                    {applied ? (
                      <div className="bg-success p-2 text-white">
                        <i className="fa fa-check"></i> Vacancies have been submitted
                      </div>
                    ) : (
                      <Link to={`/vacancies/${vacancy.id}`} className="btn btn-danger btn-lg btn-block">
                        Detail / Apply
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </main>
  )
}

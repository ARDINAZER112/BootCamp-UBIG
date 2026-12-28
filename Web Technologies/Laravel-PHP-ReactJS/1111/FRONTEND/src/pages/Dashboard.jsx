import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { errorMessage } from '../api'
import Alert from '../components/Alert.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { capitalize, formatDate, statusBadge } from '../utils'

function categoryName(validation, categories) {
  const value = validation?.job_category
  if (value && typeof value === 'object') return value.job_category
  return categories.find((c) => String(c.id) === String(value))?.job_category || value || '-'
}

export default function Dashboard() {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [validation, setValidation] = useState(null)
  const [categories, setCategories] = useState([])
  const [applications, setApplications] = useState([])

  useEffect(() => {
    let active = true
    Promise.all([api.get('/validations'), api.get('/job_categories'), api.get('/applications')])
      .then(([v, c, a]) => {
        if (!active) return
        setValidation(v.data.validation)
        setCategories(c.data.job_categories || [])
        setApplications(a.data.vacancies || [])
      })
      .catch((err) => active && setError(errorMessage(err)))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const accepted = validation?.status === 'accepted'

  return (
    <main>
      <PageHeader title="Dashboard" />
      <div className="container">
        <Alert>{error}</Alert>
        {loading ? (
          <div className="text-muted mb-5">Loading...</div>
        ) : (
          <>
            <section className="validation-section mb-5">
              <div className="section-header mb-3">
                <h4 className="section-title text-muted">My Data Validation</h4>
              </div>
              <div className="row">
                <div className="col-md-4">
                  <div className="card card-default">
                    <div className="card-header border-0">
                      <h5 className="mb-0">Data Validation</h5>
                    </div>
                    {!validation ? (
                      <div className="card-body">
                        <Link to="/validation" className="btn btn-primary btn-block">
                          + Request validation
                        </Link>
                      </div>
                    ) : (
                      <div className="card-body p-0">
                        <table className="table table-striped mb-0">
                          <tbody>
                            <tr>
                              <th>Status</th>
                              <td>
                                <span className={`badge ${statusBadge[validation.status] || 'badge-info'}`}>
                                  {capitalize(validation.status)}
                                </span>
                              </td>
                            </tr>
                            <tr>
                              <th>Job Category</th>
                              <td className="text-muted">{categoryName(validation, categories)}</td>
                            </tr>
                            <tr>
                              <th>Job Position</th>
                              <td className="text-muted">{validation.job_position || '-'}</td>
                            </tr>
                            <tr>
                              <th>Work Experience</th>
                              <td className="text-muted">{validation.work_experience || '-'}</td>
                            </tr>
                            <tr>
                              <th>Reason Accepted</th>
                              <td className="text-muted">{validation.reason_accepted || '-'}</td>
                            </tr>
                            <tr>
                              <th>Validator</th>
                              <td className="text-muted">{validation.validator?.name || '-'}</td>
                            </tr>
                            <tr>
                              <th>Validator Notes</th>
                              <td className="text-muted">{validation.validator_notes || '-'}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            <section className="validation-section mb-5">
              <div className="section-header mb-3">
                <div className="row">
                  <div className="col-md-8">
                    <h4 className="section-title text-muted">Job Applications</h4>
                  </div>
                  {accepted && (
                    <div className="col-md-4">
                      <Link to="/vacancies" className="btn btn-primary btn-lg btn-block">
                        + Add Job Applications
                      </Link>
                    </div>
                  )}
                </div>
              </div>
              <div className="section-body">
                <div className="row mb-4">
                  {!accepted && (
                    <div className="col-md-12">
                      <div className="alert alert-warning">
                        Your data validator must be approved by validator to applying job.
                      </div>
                    </div>
                  )}
                  {accepted && applications.length === 0 && (
                    <div className="col-md-12">
                      <div className="alert alert-info">You haven&apos;t applied for any job yet.</div>
                    </div>
                  )}
                  {applications.map((application) => (
                    <div key={application.id} className="col-md-6 mb-4">
                      <div className="card card-default">
                        <div className="card-header border-0">
                          <h5 className="mb-0">{application.company}</h5>
                        </div>
                        <div className="card-body p-0">
                          <table className="table table-striped mb-0">
                            <tbody>
                              <tr>
                                <th>Address</th>
                                <td className="text-muted">{application.address}</td>
                              </tr>
                              <tr>
                                <th>Position</th>
                                <td className="text-muted">
                                  <ul className="mb-0">
                                    {application.position.map((item) => (
                                      <li key={item.position}>
                                        {item.position}{' '}
                                        <span className={`badge ${statusBadge[item.apply_status] || 'badge-info'}`}>
                                          {capitalize(item.apply_status)}
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                </td>
                              </tr>
                              <tr>
                                <th>Apply Date</th>
                                <td className="text-muted">{formatDate(application.apply_date)}</td>
                              </tr>
                              <tr>
                                <th>Notes</th>
                                <td className="text-muted">{application.position[0]?.notes || '-'}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </main>
  )
}

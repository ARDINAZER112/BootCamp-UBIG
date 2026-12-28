import { useEffect, useState } from 'react'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext.jsx'
import Pagination from '../components/Pagination.jsx'
import { TYPE_LABEL, dateTime, rupiah } from '../utils/format.js'

export default function Savings() {
  const { refresh } = useAuth()
  const [data, setData] = useState({ data: [], meta: null, balance: '0', by_type: {} })
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  const [dep, setDep] = useState({ type: 'wajib', amount: '' })
  const [wd, setWd] = useState('')
  const [msg, setMsg] = useState(null)

  const load = () =>
    api.get('/savings', { params: { type: type || undefined, page, per_page: 8 } })
      .then((r) => setData(r.data))
      .catch((e) => setMsg({ type: 'err', text: errMsg(e) }))
  useEffect(() => { load() }, [type, page])  // eslint-disable-line

  const act = async (fn, okText) => {
    setMsg(null)
    try { await fn(); setMsg({ type: 'ok', text: okText }); await load(); await refresh() }
    catch (e) { setMsg({ type: 'err', text: errMsg(e) }) }
  }

  const deposit = (e) => {
    e.preventDefault()
    act(() => api.post('/savings/deposit', dep), 'Setoran berhasil dicatat').then(() => setDep({ ...dep, amount: '' }))
  }
  const withdraw = (e) => {
    e.preventDefault()
    act(() => api.post('/savings/withdraw', { amount: wd }), 'Penarikan berhasil').then(() => setWd(''))
  }

  return (
    <div>
      <h2>Simpanan Saya</h2>
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="stats">
        <div className="stat big"><small>Total simpanan</small><b>{rupiah(data.balance)}</b></div>
        {['pokok', 'wajib', 'sukarela'].map((t) => (
          <div className="stat" key={t}><small>{TYPE_LABEL[t]}</small><b>{rupiah(data.by_type[t])}</b></div>
        ))}
      </div>

      <div className="two">
        <form className="card" onSubmit={deposit}>
          <h3>Setor Simpanan</h3>
          <label>Jenis</label>
          <select value={dep.type} onChange={(e) => setDep({ ...dep, type: e.target.value })}>
            <option value="pokok">Pokok (sekali)</option><option value="wajib">Wajib</option><option value="sukarela">Sukarela</option>
          </select>
          <label>Nominal (min Rp 10.000)</label>
          <input type="number" min="10000" value={dep.amount} onChange={(e) => setDep({ ...dep, amount: e.target.value })} required />
          <button className="btn btn-primary block">Setor</button>
        </form>

        <form className="card" onSubmit={withdraw}>
          <h3>Tarik Simpanan Sukarela</h3>
          <label>Nominal</label>
          <input type="number" min="10000" value={wd} onChange={(e) => setWd(e.target.value)} required />
          <button className="btn btn-gold block">Tarik</button>
          <p className="muted small">Hanya simpanan sukarela yang dapat ditarik, dan tidak saat ada pinjaman aktif.</p>
        </form>
      </div>

      <div className="row between">
        <h3>Riwayat</h3>
        <select value={type} onChange={(e) => { setType(e.target.value); setPage(1) }}>
          <option value="">Semua jenis</option>
          {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </div>
      <table className="table">
        <thead><tr><th>Kode</th><th>Waktu</th><th>Jenis</th><th>Nominal</th><th>Saldo</th></tr></thead>
        <tbody>
          {data.data.length === 0 && <tr><td colSpan="5" className="muted">Belum ada transaksi</td></tr>}
          {data.data.map((t) => (
            <tr key={t.id}>
              <td>{t.code}</td><td>{dateTime(t.created_at.iso)}</td><td>{TYPE_LABEL[t.type]}</td>
              <td className={t.direction === 'in' ? 'plus' : 'minus'}>{t.direction === 'in' ? '+' : '−'}{rupiah(t.amount)}</td>
              <td>{rupiah(t.balance_after)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <Pagination meta={data.meta} onPage={setPage} />
    </div>
  )
}

import { useEffect, useState } from 'react'
import api, { errMsg } from '../api'
import Status from '../components/Status.jsx'
import { dateTime, rupiah } from '../utils/format.js'

const RATE = 1.5   // % per bulan (flat) -- sama dengan config/kopdes.php

export default function Loans() {
  const [loans, setLoans] = useState([])
  const [form, setForm] = useState({ amount: '', tenor_months: 6, purpose: '' })
  const [msg, setMsg] = useState(null)

  const load = () => api.get('/loans', { params: { per_page: 20 } }).then((r) => setLoans(r.data.data))
  useEffect(() => { load() }, [])

  // simulasi cicilan di sisi UI (hanya tampilan; angka resmi dihitung server)
  const amount = Number(form.amount) || 0
  const totalPay = amount + (amount * RATE / 100) * form.tenor_months
  const installment = form.tenor_months ? totalPay / form.tenor_months : 0

  const apply = async (e) => {
    e.preventDefault(); setMsg(null)
    try {
      const { data } = await api.post('/loans', form)
      setMsg({ type: 'ok', text: `Pengajuan ${data.data.code} dikirim, menunggu persetujuan admin.` })
      setForm({ amount: '', tenor_months: 6, purpose: '' }); load()
    } catch (err) { setMsg({ type: 'err', text: errMsg(err) }) }   // 403 / 409 / 422
  }

  const pay = async (l) => {
    if (!confirm(`Lunasi pinjaman ${l.code} sebesar ${rupiah(l.total_payable)}?`)) return
    try { await api.post(`/loans/${l.id}/pay`); setMsg({ type: 'ok', text: `${l.code} lunas.` }); load() }
    catch (err) { setMsg({ type: 'err', text: errMsg(err) }) }
  }

  return (
    <div>
      <h2>Pinjaman</h2>
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="two">
        <form className="card" onSubmit={apply}>
          <h3>Ajukan Pinjaman</h3>
          <label>Nominal (Rp)</label>
          <input type="number" min="100000" step="50000" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          <label>Tenor (bulan)</label>
          <select value={form.tenor_months} onChange={(e) => setForm({ ...form, tenor_months: Number(e.target.value) })}>
            {[3, 6, 9, 12, 18, 24].map((n) => <option key={n} value={n}>{n} bulan</option>)}
          </select>
          <label>Keperluan</label>
          <input value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
          <button className="btn btn-primary block">Ajukan</button>
        </form>

        <div className="card sim">
          <h3>Simulasi</h3>
          <p>Bunga flat <b>{RATE}%</b> / bulan</p>
          <p>Total dibayar<br /><b>{rupiah(totalPay)}</b></p>
          <p>Cicilan per bulan<br /><b>{rupiah(installment)}</b></p>
          <p className="muted small">Syarat: anggota ≥ 90 hari, simpanan pokok lunas, tanpa pinjaman aktif, maksimal 3× total simpanan.</p>
        </div>
      </div>

      <h3>Riwayat Pinjaman</h3>
      {loans.length === 0 ? <p className="muted">Belum ada pinjaman.</p> : (
        <div className="list">
          {loans.map((l) => (
            <div className="card" key={l.id}>
              <div className="row between">
                <div><b>{l.code}</b><br /><small className="muted">{dateTime(l.created_at.iso)} · {l.purpose || '-'}</small></div>
                <Status value={l.status} />
              </div>
              <div className="row">
                <span>Pokok <b>{rupiah(l.amount)}</b></span>
                <span>Tenor <b>{l.tenor_months} bln</b></span>
                <span>Cicilan <b>{rupiah(l.installment)}</b></span>
                <span>Total <b>{rupiah(l.total_payable)}</b></span>
              </div>
              {l.note && <small className="muted">Catatan: {l.note}</small>}
              {l.status === 'disbursed' && <button className="btn btn-gold" onClick={() => pay(l)}>Lunasi</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

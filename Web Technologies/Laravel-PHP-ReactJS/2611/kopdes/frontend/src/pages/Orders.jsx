import { useEffect, useState } from 'react'
import api, { errMsg } from '../api'
import Pagination from '../components/Pagination.jsx'
import Status from '../components/Status.jsx'
import { dateTime, rupiah, statusLabel } from '../utils/format.js'

const STATUSES = ['pending', 'paid', 'completed', 'cancelled']

export default function Orders() {
  const [orders, setOrders] = useState([])
  const [meta, setMeta] = useState(null)
  const [summary, setSummary] = useState({})
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState(null)
  const [msg, setMsg] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = () => {
    setLoading(true)
    api.get('/orders', { params: { status: status || undefined, page, per_page: 5 } })
      .then((r) => { setOrders(r.data.data); setMeta(r.data.meta); setSummary(r.data.summary || {}) })
      .catch((e) => setMsg({ type: 'err', text: errMsg(e) }))
      .finally(() => setLoading(false))
  }
  useEffect(load, [status, page])            // eslint-disable-line

  const cancel = async (o) => {
    if (!confirm(`Batalkan pesanan ${o.code}?`)) return
    try {
      await api.post(`/orders/${o.id}/cancel`)
      setMsg({ type: 'ok', text: `Pesanan ${o.code} dibatalkan, stok dikembalikan.` })
      load()
    } catch (e) { setMsg({ type: 'err', text: errMsg(e) }) }   // 409 bila status sudah berubah
  }

  return (
    <div>
      <h2>Pesanan Saya</h2>
      {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

      <div className="chips">
        <button className={`chip ${status === '' ? 'on' : ''}`} onClick={() => { setStatus(''); setPage(1) }}>Semua</button>
        {STATUSES.map((s) => (
          <button key={s} className={`chip ${status === s ? 'on' : ''}`} onClick={() => { setStatus(s); setPage(1) }}>
            {statusLabel(s)} {summary[s] ? `(${summary[s].count} · ${rupiah(summary[s].total)})` : ''}
          </button>
        ))}
      </div>

      {loading ? <p className="muted">Memuat...</p> : orders.length === 0 ? <p className="muted">Belum ada pesanan.</p> : (
        <div className="list">
          {orders.map((o) => (
            <div className="card" key={o.id}>
              <div className="row">
                <div><b>{o.code}</b><br /><small className="muted">{dateTime(o.created_at.iso)}</small></div>
                <div className="right"><Status value={o.status} /><br /><b>{rupiah(o.total)}</b></div>
              </div>
              <button className="link" onClick={() => setOpen(open === o.id ? null : o.id)}>
                {open === o.id ? 'Tutup rincian' : 'Lihat rincian'}
              </button>
              {open === o.id && (
                <table className="table">
                  <thead><tr><th>Produk</th><th>Qty</th><th>Harga</th><th>Subtotal</th></tr></thead>
                  <tbody>
                    {o.items.map((i) => (
                      <tr key={i.product_id}><td>{i.name}</td><td>{i.qty} {i.unit}</td><td>{rupiah(i.price)}</td><td>{rupiah(i.subtotal)}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              {o.status === 'pending' && <button className="btn btn-danger" onClick={() => cancel(o)}>Batalkan</button>}
            </div>
          ))}
        </div>
      )}
      <Pagination meta={meta} onPage={setPage} />
    </div>
  )
}

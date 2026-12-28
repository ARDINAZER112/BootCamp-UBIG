import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { errMsg } from '../api'
import { useAuth } from '../context/AuthContext.jsx'
import Pagination from '../components/Pagination.jsx'
import { rupiah } from '../utils/format.js'

const SORTS = [
  { v: 'created_at|desc', t: 'Terbaru' },
  { v: 'sold_qty|desc',   t: 'Terlaris' },
  { v: 'price|asc',       t: 'Harga termurah' },
  { v: 'price|desc',      t: 'Harga termahal' },
  { v: 'name|asc',        t: 'Nama A-Z' },
]

export default function Products() {
  const { user } = useAuth()
  const nav = useNavigate()

  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [cats, setCats] = useState([])
  const [filters, setFilters] = useState({ search: '', category: '', in_stock: false, sort: 'created_at|desc' })
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [msg, setMsg] = useState(null)             // { type: 'ok' | 'err', text }
  const [cart, setCart] = useState({})            // { [productId]: { product, qty } }
  const [busy, setBusy] = useState(false)

  useEffect(() => { api.get('/categories').then((r) => setCats(r.data.data)) }, [])

  const load = () => {
    const [sort_by, sort_dir] = filters.sort.split('|')
    setLoading(true)
    api.get('/products', {
      params: {
        search: filters.search || undefined,
        category: filters.category || undefined,
        in_stock: filters.in_stock ? 1 : undefined,
        sort_by, sort_dir, page, per_page: 8,
      },
    })
      .then((r) => { setItems(r.data.data); setMeta(r.data.meta) })
      .catch((e) => setMsg({ type: 'err', text: errMsg(e) }))
      .finally(() => setLoading(false))
  }
  useEffect(load, [filters, page])           // eslint-disable-line

  const setFilter = (patch) => { setFilters({ ...filters, ...patch }); setPage(1) }

  // ---- keranjang ----
  const add = (p) => {
    const cur = cart[p.id]?.qty || 0
    if (cur + 1 > p.stock) return setMsg({ type: 'err', text: `Stok ${p.name} hanya ${p.stock}` })
    setCart({ ...cart, [p.id]: { product: p, qty: cur + 1 } })
  }
  const dec = (id) => {
    const cur = cart[id]; if (!cur) return
    const next = { ...cart }
    if (cur.qty <= 1) delete next[id]; else next[id] = { ...cur, qty: cur.qty - 1 }
    setCart(next)
  }
  const lines = Object.values(cart)
  const total = lines.reduce((s, l) => s + Number(l.product.price) * l.qty, 0)

  const checkout = async () => {
    if (!user) return nav('/login')
    setBusy(true); setMsg(null)
    try {
      const { data } = await api.post('/orders', {
        items: lines.map((l) => ({ product_id: l.product.id, qty: l.qty })),
      })
      setCart({})
      setMsg({ type: 'ok', text: `Pesanan ${data.data.code} berhasil dibuat (${rupiah(data.data.total)})` })
      load()                                     // stok berubah -> muat ulang
    } catch (e) {
      setMsg({ type: 'err', text: errMsg(e) })   // 409: stok tidak cukup
    } finally { setBusy(false) }
  }

  return (
    <div className="shop">
      <section>
        <h2>Toko Koperasi</h2>
        {msg && <div className={`alert alert-${msg.type}`}>{msg.text}</div>}

        <form className="filters" onSubmit={(e) => { e.preventDefault(); setFilter({ search: q }) }}>
          <input placeholder="Cari produk / SKU..." value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={filters.category} onChange={(e) => setFilter({ category: e.target.value })}>
            <option value="">Semua kategori</option>
            {cats.map((c) => <option key={c.id} value={c.slug}>{c.name} ({c.products_count})</option>)}
          </select>
          <select value={filters.sort} onChange={(e) => setFilter({ sort: e.target.value })}>
            {SORTS.map((s) => <option key={s.v} value={s.v}>{s.t}</option>)}
          </select>
          <label className="check">
            <input type="checkbox" checked={filters.in_stock} onChange={(e) => setFilter({ in_stock: e.target.checked })} /> Stok tersedia
          </label>
          <button className="btn btn-primary">Cari</button>
        </form>

        {loading ? <p className="muted">Memuat produk...</p>
          : items.length === 0 ? <p className="muted">Produk tidak ditemukan.</p>
          : (
            <div className="products">
              {items.map((p) => (
                <article className="product" key={p.id}>
                  <div className="thumb">{p.name[0]}</div>
                  <h4>{p.name}</h4>
                  <div className="tags">{p.categories?.map((c) => <span key={c.id} className="tag">{c.name}</span>)}</div>
                  <div className="price">{rupiah(p.price)} <small>/ {p.unit}</small></div>
                  <small className="muted">Stok {p.stock} · Terjual {p.sold_qty ?? 0}</small>
                  <button className="btn btn-primary block" disabled={p.stock === 0} onClick={() => add(p)}>
                    {p.stock === 0 ? 'Habis' : '+ Keranjang'}
                  </button>
                </article>
              ))}
            </div>
          )}
        <Pagination meta={meta} onPage={setPage} />
      </section>

      <aside className="cart card">
        <h3>Keranjang</h3>
        {lines.length === 0 ? <p className="muted">Belum ada item.</p> : (
          <>
            {lines.map((l) => (
              <div className="cart-line" key={l.product.id}>
                <div><b>{l.product.name}</b><br /><small>{rupiah(l.product.price)} × {l.qty}</small></div>
                <div className="qty">
                  <button onClick={() => dec(l.product.id)}>−</button>
                  <span>{l.qty}</span>
                  <button onClick={() => add(l.product)}>+</button>
                </div>
              </div>
            ))}
            <div className="cart-total"><span>Total</span><b>{rupiah(total)}</b></div>
            <button className="btn btn-gold block" disabled={busy} onClick={checkout}>
              {busy ? 'Memproses...' : user ? 'Checkout' : 'Masuk untuk checkout'}
            </button>
          </>
        )}
      </aside>
    </div>
  )
}

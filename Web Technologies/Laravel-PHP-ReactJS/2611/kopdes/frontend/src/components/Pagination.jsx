// meta berasal dari response paginate Laravel: { current_page, last_page, total }
export default function Pagination({ meta, onPage }) {
  if (!meta || meta.last_page <= 1) return null
  return (
    <div className="pager">
      <button className="btn btn-light" disabled={meta.current_page <= 1} onClick={() => onPage(meta.current_page - 1)}>« Sebelumnya</button>
      <span>Hal. {meta.current_page} / {meta.last_page} ({meta.total} data)</span>
      <button className="btn btn-light" disabled={meta.current_page >= meta.last_page} onClick={() => onPage(meta.current_page + 1)}>Berikutnya »</button>
    </div>
  )
}

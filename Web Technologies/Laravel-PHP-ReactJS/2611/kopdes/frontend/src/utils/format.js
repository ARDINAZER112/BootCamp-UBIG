// ===== UI DATA FORMATTING =====
const TZ = 'Asia/Jakarta'

// "68000.00" -> "Rp 68.000"
export const rupiah = (v) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency', currency: 'IDR', maximumFractionDigits: 0,
  }).format(Number(v) || 0)

// ISO 8601 dari API -> "25 November 2026 19.00"
export const dateTime = (iso) =>
  iso
    ? new Intl.DateTimeFormat('id-ID', {
        dateStyle: 'long', timeStyle: 'short', timeZone: TZ,
      }).format(new Date(iso))
    : '-'

export const dateOnly = (iso) =>
  iso
    ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: TZ }).format(new Date(iso))
    : '-'

// label status yang ramah
export const STATUS_LABEL = {
  pending: 'Menunggu', paid: 'Dibayar', completed: 'Selesai', cancelled: 'Dibatalkan',
  approved: 'Disetujui', rejected: 'Ditolak', disbursed: 'Dicairkan',
}
export const statusLabel = (s) => STATUS_LABEL[s] || s

// kelas CSS badge
export const badgeClass = (s) => `badge badge-${s}`

export const TYPE_LABEL = { pokok: 'Simpanan Pokok', wajib: 'Simpanan Wajib', sukarela: 'Simpanan Sukarela' }

export const statusBadge = {
  pending: 'badge-info',
  accepted: 'badge-success',
  rejected: 'badge-danger',
  declined: 'badge-danger',
}

export function capitalize(value) {
  if (!value) return '-'
  return value.charAt(0).toUpperCase() + value.slice(1)
}

export function formatDate(value) {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

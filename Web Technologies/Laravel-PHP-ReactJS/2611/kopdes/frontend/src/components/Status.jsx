import { badgeClass, statusLabel } from '../utils/format.js'

export default function Status({ value }) {
  return <span className={badgeClass(value)}>{statusLabel(value)}</span>
}

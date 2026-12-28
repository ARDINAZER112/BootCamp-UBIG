import { useEffect, useRef } from 'react'

export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} — WelBuilder` : 'WelBuilder'
  }, [title])
}

/* bindings: { 'alt+n': fn, 'escape': fn } */
export function useHotkeys(bindings) {
  const ref = useRef(bindings)
  ref.current = bindings
  useEffect(() => {
    const handler = (e) => {
      const key = e.key?.toLowerCase()
      const combo = e.altKey ? `alt+${e.code?.replace(/^Key/, '').toLowerCase() || key}` : key
      const fn = ref.current[combo]
      if (fn) {
        e.preventDefault()
        fn(e)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])
}

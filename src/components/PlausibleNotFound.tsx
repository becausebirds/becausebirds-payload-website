'use client'

import { useEffect } from 'react'

declare const plausible: (event: string, options?: { props?: Record<string, string> }) => void

export default function PlausibleNotFound() {
  useEffect(() => {
    if (typeof plausible === 'function') {
      plausible('404', { props: { path: document.location.pathname } })
    }
  }, [])

  return null
}

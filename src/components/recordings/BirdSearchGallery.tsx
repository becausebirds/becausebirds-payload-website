'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import RecordingGallery, { type BirdEntry } from './RecordingGallery'

export default function BirdSearchGallery({ birds }: { birds: BirdEntry[] }) {
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return birds
    return birds.filter((b) => b.name.toLowerCase().includes(q))
  }, [birds, query])

  return (
    <>
      <div className="relative mb-6 max-w-md">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 dark:text-gray-400"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search birds by name..."
          aria-label="Search birds by name"
          className="w-full border-2 border-black dark:border-border bg-white dark:bg-gray-700 py-2 pl-10 pr-3 text-sm font-bold text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
        />
      </div>

      {filtered.length > 0 ? (
        <RecordingGallery birds={filtered} />
      ) : (
        <div className="text-center py-20">
          <p className="text-2xl font-black mb-2">No birds match “{query.trim()}”</p>
        </div>
      )}
    </>
  )
}

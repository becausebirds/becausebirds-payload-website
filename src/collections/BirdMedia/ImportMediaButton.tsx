'use client'

import React, { useState } from 'react'

interface MediaResult {
  imported: number
  skipped: number
  errors: string[]
}

export const ImportMediaButton = () => {
  const [isLoading, setIsLoading] = useState(false)
  const [currentStatus, setCurrentStatus] = useState('')
  const [result, setResult] = useState<MediaResult | null>(null)

  const handleImport = async () => {
    if (!confirm('This will fetch new media from your eBird catalog. Continue?')) return

    setIsLoading(true)
    setResult(null)
    setCurrentStatus('Starting import...')

    try {
      const response = await fetch('/api/import-ebird-media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      })

      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.message || 'Import failed')
      }

      const reader = response.body?.getReader()
      if (!reader) throw new Error('No response body')
      const decoder = new TextDecoder()
      let buffer = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          try {
            const { type, data } = JSON.parse(line.slice(6))
            if (type === 'status' || type === 'progress') {
              if (data.message) setCurrentStatus(data.message)
            }
            if (type === 'complete') {
              setResult({ imported: data.imported, skipped: data.skipped, errors: data.errors || [] })
              setCurrentStatus('Import complete.')
              setIsLoading(false)
              window.location.reload()
            }
            if (type === 'error') {
              setCurrentStatus(`Error: ${data.message}`)
              setIsLoading(false)
            }
          } catch {
            /* skip malformed */
          }
        }
      }
    } catch (error: any) {
      setResult({ imported: 0, skipped: 0, errors: [error.message || 'Import failed'] })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4 space-y-4">
      <div className="py-5 flex items-center justify-center gap-2">
        <button
          onClick={handleImport}
          disabled={isLoading}
          className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {isLoading ? 'Importing...' : 'Import eBird Media'}
        </button>
      </div>

      {isLoading && (
        <div className="space-y-1.5">
          <p className="text-xs text-zinc-400 text-center">{currentStatus}</p>
          <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden">
            <div className="h-full bg-emerald-500 rounded-full animate-pulse" style={{ width: '30%' }} />
          </div>
        </div>
      )}

      {result && !isLoading && (
        <div className="rounded-md bg-zinc-950 border border-zinc-800 p-3">
          <div className="flex gap-3 text-xs">
            <span className="text-emerald-400">{result.imported} imported</span>
            <span className="text-amber-400">{result.skipped} skipped</span>
            {result.errors.length > 0 && (
              <span className="text-red-400">
                {result.errors.length} error{result.errors.length !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          {result.errors.length > 0 && (
            <div className="mt-2 text-xs text-red-400 space-y-0.5 max-h-24 overflow-y-auto">
              {result.errors.map((err, i) => <p key={i}>{err}</p>)}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import WaveSurfer from 'wavesurfer.js'
import SpectrogramPlugin from 'wavesurfer.js/dist/plugins/spectrogram.esm.js'
import { Play, Pause, ChevronUp } from 'lucide-react'

export type Track = {
  id: string
  url: string
  birdName: string
  soundTypes: string[]
  date: string
  location: string | null
  notes: string | null
  // Built where tracks are mapped, using the same logic as FeaturedPhotoSection:
  // `/bird-checklists/${slug}` → fallback `/bird-checklists/${ebirdChecklistId ?? id}` → null
  checklistHref?: string | null
}

type Spectrogram = ReturnType<typeof SpectrogramPlugin.create>

function fmt(s: number) {
  if (!isFinite(s)) return '--:--'
  const m = Math.floor(s / 60)
  return `${m}:${Math.floor(s % 60).toString().padStart(2, '0')}`
}

export default function MediaControlBar({
  track,
  requestId,
}: {
  track: Track | null
  requestId: number
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WaveSurfer | null>(null)
  const spectroRef = useRef<Spectrogram | null>(null)

  const [expanded, setExpanded] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const barRef = useRef<HTMLDivElement>(null)


  // Create the player once, with the same spectrogram settings as the editor
  useEffect(() => {
    const spectrogram = SpectrogramPlugin.create({
      labels: true,
      scale: 'linear',
      fftSamples: 128,
      height: 150,
      frequencyMin: 200,
      labelsColor: 'rgba(0, 0, 0)',
      labelsHzColor: '#000000',
      colorMap: 'gray',
      useWebWorker: true,
    })

    const ws = WaveSurfer.create({
      container: containerRef.current!,
      waveColor: '#64748b',
      progressColor: '#2563eb',
      cursorColor: '#22d3ee',
      minPxPerSec: 150,
      fillParent: true,
      height: 0,
      autoScroll: true,
      hideScrollbar: true,
      plugins: [spectrogram],
    })

    ws.on('play', () => setIsPlaying(true))
    ws.on('pause', () => setIsPlaying(false))
    ws.on('finish', () => setIsPlaying(false))
    ws.on('timeupdate', (t) => setTime(t))
    ws.on('ready', (d) => setDuration(d))

    wsRef.current = ws
    spectroRef.current = spectrogram

    return () => {
      ws.destroy()
      wsRef.current = null
      spectroRef.current = null
    }
  }, [])

  // Load and play when a recording is chosen
  useEffect(() => {
    const ws = wsRef.current
    if (!ws || !track) return
    let cancelled = false

    ws.load(track.url)
      .then(() => {
        if (cancelled) return
        // No manual spectrogram re-init: in v7 the plugin subscribes to
        // 'decode' / 'redraw' and rebuilds itself for the new buffer.
        return ws.play()
      })
      .catch((err) => console.error('Failed to load recording:', err))

    return () => {
      cancelled = true
    }
    // requestId changes on every Play click, including repeat clicks on the same track
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId])

  // Panel was clipped to zero height at create time; force a repaint with its
  // real width once it's visible.
  useEffect(() => {
    if (!expanded) return
    const ws = wsRef.current
    if (!ws) return
    const t = setTimeout(() => {
      spectroRef.current?.clearCache() // drop frequencies computed at the wrong size
      ws.setOptions({})               // documented no-op that triggers a re-render
    }, 320)
    return () => clearTimeout(t)
  }, [expanded])

  // Collapse when clicking anywhere outside the bar while it's open
useEffect(() => {
  if (!expanded) return
  const handleDocumentClick = (e: MouseEvent) => {
    if (barRef.current && !barRef.current.contains(e.target as Node)) {
      setExpanded(false)
    }
  }
  document.addEventListener('click', handleDocumentClick)
  return () => document.removeEventListener('click', handleDocumentClick)
}, [expanded])


  const soundType = track ? track.soundTypes.join(', ') || 'Recording' : null

  return (
   <div
  ref={barRef}
  onClick={(e) => {
    const target = e.target as HTMLElement
    // Ignore clicks on buttons and links, and on the waveform (which seeks)
    if (target.closest('button, a, input')) return
    if (containerRef.current?.contains(target)) return
    if (expanded) setExpanded(false)
  }}
  className="fixed inset-x-0 bottom-0 z-50 w-full max-w-[100vw] border-black bg-yellow-300 pb-[env(safe-area-inset-bottom)] shadow-[0px_-4px_0px_0px_rgba(0,0,0,1)]"
>


      {/* Drawer handle: arrow riding the top edge, so it sits at the top center
          of the layer whether the panel is open or closed. */}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        aria-controls="spectrogram-panel"
        aria-label={expanded ? 'Collapse spectrogram' : 'Expand spectrogram'}
        className="absolute left-1/2 top-0 z-20 flex h-6 w-30 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-black bg-fuchsia-500 text-white shadow-[0_2px_0px_0px_rgba(0,0,0,1)] transition-colors hover:bg-fuchsia-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
      >
        <ChevronUp
          className={`h-4 w-4 mr-2 transition-transform duration-300 ${
            expanded ? 'rotate-180' : 'rotate-0'
          }`}
        /> <span className="text-xs">{expanded ? 'hide detail' : 'view detail'}</span>
      </button>

      <div
        id="spectrogram-panel"
        className={`overflow-hidden transition-[max-height] duration-300 ${
          expanded ? 'max-h-[min(460px,70dvh)]' : 'max-h-0'
        }`}
      >
        <div className="mx-auto w-full min-w-0 max-w-full px-3 pb-0 pt-4 sm:px-4">
          {/* Hard width ceiling: the 15k px wavesurfer track is clipped here
              instead of widening the bar. */}
          <div className="w-full min-w-0 max-w-full overflow-hidden">
            <div
              ref={containerRef}
              className="player-wave block w-full max-w-full min-w-0 border-2 border-black bg-background"
            />
          </div>
        </div>
      </div>

      {/* Always-visible control bar, capped at max-w-2xl and centered on desktop */}
      <div className="mx-auto w-full min-w-0 max-w-2xl px-4 pb-3 pt-5">
        {/* Metadata on the left, play button vertically centered on the right */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0 flex-1">
            {/* Row 1: bird name */}
            <p className="min-w-0 truncate font-black leading-tight text-gray-900">
              {track ? track.birdName : 'Select a recording'}
            </p>

            {/* Row 2: timestamp, date, and sound type on one line */}
            {track && (
              <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-mono text-[11px] font-bold tabular-nums text-gray-600">
                  {fmt(time)} / {fmt(duration)}
                </span>
                <span className="text-[11px] font-bold text-gray-600">
                  {track.date}
                </span>
                <span className="rounded border-2 border-black bg-cyan-200 px-1.5 py-px text-[10px] font-black uppercase leading-tight text-gray-900">
                  {soundType}
                </span>
              </div>
            )}

            {/* Row 3: location on its own line */}
            <p
              className="mt-1 break-words text-[11px] font-bold text-gray-600"
              title={track?.notes ?? undefined}
            >
              {track ? track.location ?? '—' : '—'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => wsRef.current?.playPause()}
            disabled={!track}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-black bg-fuchsia-500 text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] disabled:opacity-40"
          >
            {isPlaying ? (
              <Pause className="h-5 w-5 fill-current" />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

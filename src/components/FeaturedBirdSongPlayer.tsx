'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import WaveSurfer from 'wavesurfer.js'
import SpectrogramPlugin from 'wavesurfer.js/dist/plugins/spectrogram.esm.js'
import { Play, Pause } from 'lucide-react'

declare global {
  interface Window {
    plausible?: (
      eventName: string,
      options?: { props?: Record<string, string>; callback?: () => void }
    ) => void
  }
}

export type FeaturedTrack = {
  url: string
  birdName: string
  soundTypes: string[]
  date: string
  location: string | null
  notes: string | null
  checklistHref?: string | null
}

function fmt(s: number) {
  if (!isFinite(s)) return '--:--'
  const m = Math.floor(s / 60)
  return `${m}:${Math.floor(s % 60).toString().padStart(2, '0')}`
}

export default function FeaturedBirdSongPlayer({ track }: { track: FeaturedTrack }) {
  const containerRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WaveSurfer | null>(null)
  const loadedRef = useRef(false)

  const [isPlaying, setIsPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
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
      plugins: [
        SpectrogramPlugin.create({
          labels: false,
          scale: 'linear',
          fftSamples: 128,
          height: 300,
          frequencyMin: 200,
          labelsColor: 'rgba(0, 0, 0)',
          labelsHzColor: '#000000',
          colorMap: 'gray',
          useWebWorker: true,
        }),
      ],
    })

    ws.on('play', () => setIsPlaying(true))
    ws.on('pause', () => setIsPlaying(false))
    ws.on('finish', () => setIsPlaying(false))
    ws.on('timeupdate', (t) => setTime(t))
    ws.on('ready', (d) => setDuration(d))

    wsRef.current = ws

    // Load the clip on mount so the spectrogram renders without clicking play.
    // The cancelled flag guards against React Strict Mode's double mount.
    let cancelled = false
    ws.load(track.url).catch((err) => {
      if (!cancelled) console.error('Failed to load recording:', err)
    })

    return () => {
      cancelled = true
      ws.destroy()
      wsRef.current = null
    }
  }, [track.url])

  const handlePlayPause = () => {
    const ws = wsRef.current
    if (!ws) return

    if (!isPlaying) {
      window.plausible?.('Play Audio', {
        props: {
          bird: track.birdName,
          location: track.location ?? 'Unknown',
          date: track.date,
        },
      })
    }

    ws.playPause()
  }

  const soundType = track.soundTypes.join(', ') || 'Recording'

  return (
    <div className="border-2 border-black bg-purple-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:border-border dark:bg-mauve-600 dark:shadow-[4px_4px_0px_0px_hsl(var(--border))]">
      {/* Spectrogram (always visible) */}
      <div className="w-full min-w-0 px-3 pt-4 sm:px-4">
        <div className="w-full min-w-0 max-w-full overflow-hidden">
          <div
            ref={containerRef}
            className="player-wave block w-full max-w-full min-w-0 border-2 border-black bg-background"
          />
        </div>
      </div>

      <div className="px-4 pb-4 pt-3">
        {/* Metadata on the left, play button vertically centered on the right */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="min-w-0 flex-1">
            {/* Row 1: bird name */}
            <p className="min-w-0 truncate font-black leading-tight text-gray-900 dark:text-gray-100">
              {track.checklistHref ? (
                <Link href={track.checklistHref} className="hover:underline">
                  {track.birdName}
                </Link>
              ) : (
                track.birdName
              )}
            </p>

            {/* Row 2: timestamp, date, sound type */}
            <div className="mt-1 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-mono text-[11px] font-bold tabular-nums text-gray-600 dark:text-gray-300">
                {fmt(time)} / {fmt(duration)}
              </span>
              <span className="text-[11px] font-bold text-gray-600 dark:text-gray-300">{track.date}</span>
              <span className="rounded border-2 border-black bg-cyan-200 px-1.5 py-px text-[10px] font-black uppercase leading-tight text-gray-900">
                {soundType}
              </span>
            </div>

            {/* Row 3: location */}
            <p
              className="mt-1 break-words text-[11px] font-bold text-gray-600 dark:text-gray-300"
              title={track.notes ?? undefined}
            >
              {track.location ?? '—'}
            </p>
          </div>

          <button
            type="button"
            onClick={handlePlayPause}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-black bg-fuchsia-500 text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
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

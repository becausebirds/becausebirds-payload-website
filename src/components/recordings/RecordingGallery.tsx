'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { ChevronDown, ChevronUp, Clock, Calendar, MapPin, Headphones } from 'lucide-react'
import { Button } from '@/components/ui/button'
import MediaControlBar, { type Track } from './MediaControlBar'

declare global {
  interface Window {
    plausible?: (
      eventName: string,
      options?: { props?: Record<string, string>; callback?: () => void }
    ) => void
  }
}

export type Recording = {
  id: string
  url: string
  soundTypes: string[]
  date: string | null
  county: string | null
  region: string | null
  country: string | null
  mediaNotes: string | null
}

export type BirdEntry = {
  id: string
  name: string
  thumbUrl: string | null
  recordings: Recording[]
}

// Strip the origin from absolute URLs so next/image serves them from this app
function toRelativeSrc(url?: string | null): string | null {
  if (!url) return null
  const relative = url.startsWith('http') ? url.replace(/^https?:\/\/[^/]+/, '') : url
  return relative.startsWith('/') ? relative : `/${relative}`
}

function formatDate(iso: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function formatDuration(seconds: number | null) {
  if (seconds == null) return '--:--'
  const m = Math.floor(seconds / 60)
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0')
  return `${m}:${s}`
}

// Reads duration from metadata only (no full download), like SpeciesAudioPlayer
function useDuration(src: string | null) {
  const [duration, setDuration] = useState<number | null>(null)
  useEffect(() => {
    if (!src) return
    const audio = new Audio()
    audio.preload = 'metadata'
    const onMeta = () => {
      if (isFinite(audio.duration)) setDuration(audio.duration)
    }
    audio.addEventListener('loadedmetadata', onMeta)
    audio.src = src
    return () => {
      audio.removeEventListener('loadedmetadata', onMeta)
      audio.src = ''
    }
  }, [src])
  return duration
}

function RecordingRow({ rec, onPlay }: { rec: Recording; onPlay: () => void }) {
  const duration = useDuration(rec.url)
  const location = [rec.county, rec.region, rec.country].filter(Boolean).join(' · ') || '—'

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b-2 border-black last:border-b-0 hover:bg-gray-100 dark:hover:bg-teal-950 transition-colors">
      {/* Metadata column (left) */}
      <div className="flex flex-col gap-2 min-w-0 flex-1">
        {/* Sound type tags / untagged */}
        <div className="flex flex-wrap gap-1.5">
          {rec.soundTypes.length > 0 ? (
            rec.soundTypes.map((t) => (
              <span
                key={t}
                className="rounded-md border-2 border-black bg-fuchsia-200 px-2 py-0.5 text-[10px] font-black uppercase tracking-wide shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] text-gray-900"
              >
                {t}
              </span>
            ))
          ) : (
            <span className="text-xs font-bold text-muted-foreground">Untagged</span>
          )}
        </div>

        {/* Duration + date on one line */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1 text-xs font-bold text-gray-600 dark:text-gray-300">
            <Clock className="h-3 w-3 flex-shrink-0" /> {formatDuration(duration)}
          </span>
          <span className="flex items-center gap-1 text-xs font-bold text-gray-600 dark:text-gray-300">
            <Calendar className="h-3 w-3 flex-shrink-0" /> {formatDate(rec.date)}
          </span>
        </div>

        {/* Location on its own line, truncates if too long */}
        <span className="flex items-center gap-1 min-w-0 text-xs font-bold text-gray-600 dark:text-gray-300">
          <MapPin className="h-3 w-3 flex-shrink-0" />
          <span className="truncate">{location}</span>
        </span>
      </div>

      {/* Action (right, always) */}
      <Button
        onClick={onPlay}
        className="flex-shrink-0 self-center font-black rounded-base bg-fuchsia-500 text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-none"
      >
        Play
      </Button>
    </div>
  )
}

function BirdThumb({ label, src }: { label: string; src: string | null }) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <span className="flex h-full w-full items-center justify-center text-2xl font-black text-gray-900">
        {label.charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    <Image
      src={src}
      alt={label}
      fill
      className="object-cover"
      sizes="(max-width: 640px) 64px, 80px"
      onError={() => setFailed(true)}
    />
  )
}

function BirdItem({
  bird,
  isOpen,
  onToggle,
  onPlay,
}: {
  bird: BirdEntry
  isOpen: boolean
  onToggle: () => void
  onPlay: (bird: BirdEntry, rec: Recording) => void
}) {
  const label = bird.name ?? 'Unknown'
  const thumbSrc = toRelativeSrc(bird.thumbUrl)

  return (
    <div className="border-b-2 border-black">
      <button
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full flex items-center gap-4 px-4 py-3 text-left hover:bg-gray-200 dark:hover:bg-teal-950 transition-colors"
      >
        <div className="relative h-16 w-16 sm:h-20 sm:w-20 flex-shrink-0 rounded-full border-2 border-black overflow-hidden bg-yellow-200">
          <BirdThumb key={thumbSrc ?? 'none'} label={label} src={thumbSrc} />
        </div>

        <div className="flex-1 min-w-0">
          <h2 className="text-base sm:text-lg font-black text-gray-900 dark:text-gray-300">
            {label}
          </h2>
          <p className="text-xs font-bold text-gray-500 dark:text-gray-300 mt-1">
            {bird.recordings.length} {bird.recordings.length === 1 ? 'recording' : 'recordings'}
          </p>
        </div>

        {isOpen ? (
          <ChevronUp className="h-6 w-6 flex-shrink-0" />
        ) : (
          <ChevronDown className="h-6 w-6 flex-shrink-0" />
        )}
      </button>

      {isOpen && (
        <div className="border-t-2 border-black bg-gray-200 dark:bg-gray-800">
          {bird.recordings.length === 0 ? (
            <p className="flex items-center gap-2 p-4 text-sm font-bold text-muted-foreground">
              <Headphones className="h-4 w-4" /> No recordings yet
            </p>
          ) : (
            bird.recordings.map((rec) => (
              <RecordingRow key={rec.id} rec={rec} onPlay={() => onPlay(bird, rec)} />
            ))
          )}
        </div>
      )}
    </div>
  )
}

export default function RecordingGallery({ birds }: { birds: BirdEntry[] }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [track, setTrack] = useState<Track | null>(null)
  const [requestId, setRequestId] = useState(0)

  const handlePlay = (bird: BirdEntry, rec: Recording) => {
    const location = [rec.county, rec.region, rec.country].filter(Boolean).join(' · ') || null
    const date = formatDate(rec.date)

    window.plausible?.('Play Audio', {
      props: {
        bird: bird.name,
        location: location ?? 'Unknown',
        date,
      },
    })

    setTrack({
      id: rec.id,
      url: rec.url,
      birdName: bird.name,
      soundTypes: rec.soundTypes,
      date,
      location,
      notes: rec.mediaNotes,
    })
    setRequestId((n) => n + 1) // bump so replaying the same track still triggers load
  }

  return (
    <>
      <div className="bg-white dark:bg-background border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        {birds.map((bird) => (
          <BirdItem
            key={bird.id}
            bird={bird}
            isOpen={openId === bird.id}
            onToggle={() => setOpenId((cur) => (cur === bird.id ? null : bird.id))}
            onPlay={handlePlay}
          />
        ))}
      </div>

      <MediaControlBar track={track} requestId={requestId} />
    </>
  )
}

import { getPayload } from 'payload'
import configPromise from '@payload-config'
import NavBar from '@/components/navbar'
import { Footer } from '@/Footer/Component'
import { Mic } from 'lucide-react'
import BirdSearchGallery from '@/components/recordings/BirdSearchGallery'
import type { BirdEntry, Recording } from '@/components/recordings/RecordingGallery'

export const metadata = {
  title: 'Birdsong gallery | Because Birds',
  description: 'Listen to my field recordings of bird songs and calls, organized by species.',
}

const SOUND_TYPE_LABELS: Record<string, string> = {
  song: 'Song',
  call: 'Call',
  flightSong: 'Flight Song',
  flightCall: 'Flight Call',
  mechanicalSound: 'Mechanical Sound',
  dawnSong: 'Dawn Song',
  duet: 'Duet',
}

const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL ?? ''

// Same logic as the featured-checklist component: keep absolute and root-relative URLs,
// prefix anything else with the server URL.
function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null
  if (url.startsWith('http') || url.startsWith('/')) return url
  return `${baseUrl}${url}`
}

export default async function BirdSongPage() {
  const payload = await getPayload({ config: configPromise })

  const [birdsRes, mediaRes, photosRes] = await Promise.all([
    payload.find({
      collection: 'birds',
      depth: 1,
      sort: 'comName',
      pagination: false,
      where: { taxonomicStatus: { in: ['current', 'split'] } }, // hide lumped and deprecated entries
    }),
    payload.find({
      collection: 'bird-media',
      where: { mimeType: { like: 'audio/' } },
      depth: 2,
      pagination: false,
    }),
    // Image media, highest rating first, so the first match per species is its best photo
    payload.find({
      collection: 'bird-media',
      where: { mimeType: { like: 'image/' } },
      sort: '-rating',
      depth: 0,
      pagination: false,
    }),
  ])

  // Best photo per species id (same approach as getBestPhotoForBird in the featured-checklist component)
  const bestPhotoByBird = new Map<string, string>()
  for (const p of photosRes.docs) {
    const photoUrl = resolveMediaUrl(p.url)
    if (!photoUrl) continue
    for (const s of (p.species ?? []) as any[]) {
      const birdId = String(typeof s === 'object' ? s.id : s)
      if (!bestPhotoByBird.has(birdId)) bestPhotoByBird.set(birdId, photoUrl)
    }
  }

  // Group recordings by species id
  const recsByBird = new Map<string, Recording[]>()

  for (const m of mediaRes.docs) {
    const checklist = m.checklistId && typeof m.checklistId === 'object' ? m.checklistId : null
    const tags = m.soundTypeTags ?? {}
    const soundTypes = Object.entries(tags)
      .filter(([, v]) => v)
      .map(([k]) => SOUND_TYPE_LABELS[k] ?? k)

    const url = resolveMediaUrl(m.url)
    if (!url) continue

    const rec: Recording = {
      id: String(m.id),
      url,
      soundTypes,
      date: checklist?.date ?? null,
      county: checklist?.county ?? null,
      region: checklist?.region ?? null,
      country: (checklist as any)?.country ?? null,
      mediaNotes: m.mediaNotes ?? null,
    }

    for (const s of (m.species ?? []) as any[]) {
      const birdId = String(typeof s === 'object' ? s.id : s)
      if (!recsByBird.has(birdId)) recsByBird.set(birdId, [])
      recsByBird.get(birdId)!.push(rec)
    }
  }

  // Newest first within each bird
  for (const list of recsByBird.values()) {
    list.sort(
      (a, b) =>
        (b.date ? new Date(b.date).getTime() : 0) - (a.date ? new Date(a.date).getTime() : 0),
    )
  }

  const birds: BirdEntry[] = birdsRes.docs
    .map((bird: any) => ({
      id: String(bird.id),
      name: bird.comName ?? 'Unnamed bird',
      thumbUrl: bestPhotoByBird.get(String(bird.id)) ?? null,
      recordings: recsByBird.get(String(bird.id)) ?? [],
    }))
    .filter((b) => b.recordings.length > 0) // hide species with no recordings
    .sort(
      (a, b) =>
        b.recordings.length - a.recordings.length || a.name.localeCompare(b.name), // most recordings first, then A–Z
    )

  return (
    <div className="relative min-h-screen bg-white dark:bg-background p-2 sm:p-4 md:p-6 lg:p-8">
      <div className="relative z-10 mx-auto w-full bg-white dark:bg-card border-2 border-black dark:border-border sm:border-2 md:border-4 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] md:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] min-h-[calc(100vh-1rem)] sm:min-h-[calc(100vh-2rem)] md:min-h-[calc(100vh-3rem)]">
        <NavBar />

        <main className="flex-1 max-w-6xl mx-auto px-6 py-8 pb-32 w-full">
          <div className="my-5 pb-6 border-b-2 border-gray-200 dark:border-white">
  <h1 className="text-4xl md:text-4xl font-bold tracking-tighter text-gray-900 dark:text-foreground mb-4">
    Birdsong gallery{' '}
    <Mic className="inline-block w-8 h-8 align-middle text-black dark:text-white" />
  </h1>
  <p className="text-base leading-relaxed max-w-3xl text-gray-600 dark:text-gray-400">
    Listen to my field recordings of bird songs and calls, organized by species.
  </p>
</div>


          <BirdSearchGallery birds={birds} />
        </main>

        <Footer />
      </div>
    </div>
  )
}

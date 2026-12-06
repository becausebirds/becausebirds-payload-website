import { getPayload } from 'payload'
import configPromise from '@payload-config'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { AudioLines } from 'lucide-react'
import FeaturedBirdSongPlayer, { type FeaturedTrack } from '@/components/FeaturedBirdSongPlayer'

export default async function FeaturedBirdSongSection() {
  const payload = await getPayload({ config: configPromise })

  let track: FeaturedTrack | null = null

  try {
        const { docs } = await payload.find({
      collection: 'bird-media',
      draft: false,
      limit: 1,
      depth: 2,
      sort: '-updatedAt',
      where: {
        and: [
          { featured: { equals: true } },
          { mimeType: { like: 'audio/' } },
        ],
      },
    })

    const m = docs[0] as any
    if (!m || !m.url) return null

    console.log('birdsong featured doc', {
  id: m.id,
  mimeType: m.mimeType,
  url: m.url,
  species: m.species,
  checklistId: m.checklistId,
})

    const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL ?? ''
    const url: string = m.url
    const speciesArray = Array.isArray(m.species) ? m.species : m.species ? [m.species] : []
    const firstSpecies =
      (speciesArray.find(
        (s: any) => s && typeof s === 'object' && !Array.isArray(s),
      ) as { comName?: string } | undefined) ?? null

    const checklistRel =
      m.checklistId && typeof m.checklistId === 'object' && !Array.isArray(m.checklistId)
        ? (m.checklistId as any)
        : null

    const checklistSlug = checklistRel?.slug ?? null
    const checklistId = checklistRel?.ebirdChecklistId ?? checklistRel?.id ?? null

    track = {
      url: url.startsWith('http') || url.startsWith('/') ? url : `${baseUrl}${url}`,
      birdName: firstSpecies?.comName ?? 'Bird song',
      soundTypes: Array.isArray(m.soundTypes) ? m.soundTypes : [],
      date: checklistRel?.date
        ? new Date(checklistRel.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : '',
      location: checklistRel?.locationName ?? null,
      notes: m.notes ?? null,
      checklistHref: checklistSlug
        ? `/bird-checklists/${checklistSlug}`
        : checklistId
          ? `/bird-checklists/${checklistId}`
          : null,
    }
  } catch (err) {
    console.error('FeaturedBirdSongSection failed:', err)
    return null
  }

  if (!track) return null

  return (
    <section className="mb-6">
      <h2 className="text-4xl sm:text2xl font-black mb-6 tracking-tight text-gray-900 dark:text-foreground">
        Featured bird song
        <AudioLines className="inline-block h-6 w-6 text-muted-foreground ml-1.5" />
      </h2>

      <FeaturedBirdSongPlayer track={track} />

      <div className="mt-5 text-center">
        <Button asChild className="bg-purple-300 font-black rounded-base">
          <Link href="/recordings">
            <AudioLines className="h-4 w-4" />
            Hear more bird songs →
          </Link>
        </Button>
      </div>
    </section>
  )
}

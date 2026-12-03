import { getPayload } from 'payload'
import configPromise from '@payload-config'
import ImageCard from '@/components/ui/image-card'
import Link from 'next/link'
import { Camera } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default async function FeaturedPhotoSection() {
  const payload = await getPayload({ config: configPromise })

  let imageUrl = ''
  let birdName = ''
  let locationName = ''
  let dateStr = ''
  let checklistSlug: string | null = null
  let checklistId: string | null = null

  try {
    const { docs } = await payload.find({
      collection: 'bird-media',
      draft: false,
      limit: 1,
      depth: 2,
      sort: '-updatedAt',
      where: {
        featured: { equals: true },
      },
    })

    const m = docs[0] as any
    if (!m) return null

    imageUrl = m.url ?? ''

    // species is hasMany: true, so handle it as an array
    const speciesArray = Array.isArray(m.species)
      ? m.species
      : m.species
        ? [m.species]
        : []
    const firstSpecies = (speciesArray.find(
      (s: any) => s && typeof s === 'object' && !Array.isArray(s),
    ) as { comName?: string; slug?: string } | undefined) ?? null
    birdName = firstSpecies?.comName ?? ''

    // locationName, date, and checklist link come from the linked checklist
    const checklistRel =
      m.checklistId && typeof m.checklistId === 'object' && !Array.isArray(m.checklistId)
        ? (m.checklistId as any)
        : null
    if (checklistRel) {
      locationName = checklistRel.locationName ?? ''
      dateStr = checklistRel.date
        ? new Date(checklistRel.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : ''
      checklistSlug = checklistRel.slug ?? null
      checklistId = checklistRel.ebirdChecklistId ?? checklistRel.id ?? null
    }
  } catch (err) {
    console.error('FeaturedPhotoSection failed:', err)
    return null
  }

  if (!imageUrl) return null

  const checklistHref = checklistSlug
    ? `/bird-checklist/${checklistSlug}`
    : checklistId
      ? `/bird-checklist/${checklistId}`
      : null

  const hasCaption = birdName || locationName || dateStr
  const caption = hasCaption ? (
    <div className="flex flex-col gap-0.5">
      {birdName && (
        <span className="block font-black leading-tight">{birdName}</span>
      )}
      {(locationName || dateStr) && (
        <span className="block text-xs font-medium text-muted-foreground leading-tight">
          {[locationName, dateStr].filter(Boolean).join(' · ')}
        </span>
      )}
    </div>
  ) : (
    'Featured photo'
  )

  return (
    <section className="mb-6">
      <h2 className="text-4xl sm:text2xl font-black mb-6 tracking-tight text-gray-900 dark:text-foreground">
        Photo spotlight
        <Camera className="inline-block h-6 w-6 text-muted-foreground ml-1.5" />
      </h2>

      <ImageCard caption={caption} imageUrl={imageUrl} className="w-full mb-8" />

      <div className="mt-5 text-center">
        <Button asChild className="bg-main font-black rounded-base">
          <Link href="/photography">
            <Camera className="h-4 w-4" />
            View more photos →
          </Link>
        </Button>
      </div>
    </section>
  )
}

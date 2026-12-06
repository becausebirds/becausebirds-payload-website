// components/FeaturedPhotoSection.tsx
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import Image from 'next/image'
import Link from 'next/link'
import { Camera } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { FeaturedPhotoLightboxTrigger } from '@/components/FeaturedPhotoLightboxTrigger'

export default async function FeaturedPhotoSection() {
  const payload = await getPayload({ config: configPromise })

  let photoUrl: string | null = null
  let photoAlt = ''
  let birdName = ''
  let locationName = ''
  let dateStr = ''
  let checklistHref: string | null = null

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
          { mimeType: { like: 'image/' } },
        ],
      },

    })

    const m = docs[0] as any
    if (!m || !m.url) return null

    const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL ?? ''
    const url: string = m.url
    photoUrl = url.startsWith('http') || url.startsWith('/') ? url : `${baseUrl}${url}`
    photoAlt = m.alt ?? ''

    const speciesArray = Array.isArray(m.species) ? m.species : m.species ? [m.species] : []
    const firstSpecies =
      (speciesArray.find(
        (s: any) => s && typeof s === 'object' && !Array.isArray(s),
      ) as { comName?: string } | undefined) ?? null
    birdName = firstSpecies?.comName ?? ''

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
      const checklistSlug = checklistRel.slug ?? null
      const checklistId = checklistRel.ebirdChecklistId ?? checklistRel.id ?? null
      checklistHref = checklistSlug
        ? `/bird-checklists/${checklistSlug}`
        : checklistId
          ? `/bird-checklists/${checklistId}`
          : null
    }
  } catch (err) {
    console.error('FeaturedPhotoSection failed:', err)
    return null
  }

  if (!photoUrl) return null

  const caption = birdName || locationName || dateStr

  return (
    <section className="mb-6">
      <h2 className="text-4xl sm:text2xl font-black mb-6 tracking-tight text-gray-900 dark:text-foreground">
        Photo spotlight
        <Camera className="inline-block h-6 w-6 text-muted-foreground ml-1.5" />
      </h2>

      <div className="group block w-full mb-8">
        <div className="border-2 border-black bg-white dark:bg-card shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_hsl(var(--border))]">
          <div className="relative aspect-[4/3] w-full overflow-hidden border-b-2 border-black">
            <FeaturedPhotoLightboxTrigger
  src={photoUrl}
  alt={photoAlt || birdName || 'Featured bird photo'}
/>
          </div>

          <div className="bg-gray-200 dark:bg-gray-800 p-4">
            {birdName && (
              <p className="font-black leading-tight text-gray-900 dark:text-gray-100">
                {checklistHref ? (
                  <Link href={checklistHref} className="hover:underline">
                    {birdName}
                  </Link>
                ) : (
                  birdName
                )}
              </p>
            )}
            {(locationName || dateStr) && (
              <p className="mt-0.5 text-xs font-medium text-muted-foreground leading-tight">
                {[locationName, dateStr].filter(Boolean).join(' · ')}
              </p>
            )}
            {!caption && <p className="text-sm font-bold">Featured photo</p>}
          </div>
        </div>
      </div>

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

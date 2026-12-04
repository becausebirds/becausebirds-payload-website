//SpeciesMediaCarousel.tsx
'use client'

import { useEffect, useId, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from '@/components/ui/carousel'
import { Card, CardContent } from '@/components/ui/card'
import { ImageIcon, Star } from 'lucide-react'
import { useLightbox } from '@/components/Lightbox'

interface ChecklistInfo {
  id: string
  slug?: string | null
  ebirdChecklistId?: string | null
  date?: string | null
  locationName?: string | null
}

interface PhotoItem {
  id: string
  url?: string | null
  filename?: string | null
  alt?: string | null
  width?: number | null
  height?: number | null
  rating?: number | null
  mediaNotes?: string | null
  locationName?: string | null
  date?: string | null
  checklistId?: ChecklistInfo | string | null
  ebirdChecklistId?: string | null
}

interface SpeciesMediaCarouselProps {
  photos: PhotoItem[]
}

// Use relative path - remove the domain if it exists
function toRelativeSrc(url?: string | null) {
  return url?.startsWith('http') ? url.replace(/^https?:\/\/[^\/]+/, '') : url ?? ''
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function SpeciesMediaCarousel({ photos }: SpeciesMediaCarouselProps) {
  const { open, registerImages, unregisterImages } = useLightbox()
  const groupId = useId()

  const sortedPhotos = useMemo(
    () =>
      [...photos].sort((a, b) => {
        const ratingA = a.rating ?? 0
        const ratingB = b.rating ?? 0
        if (ratingB !== ratingA) return ratingB - ratingA
        const dateA = a.date ?? ''
        const dateB = b.date ?? ''
        return dateB.localeCompare(dateA)
      }),
    [photos],
  )

  // One lightbox item per carousel slide, in the same order as the slides
  const lightboxItems = useMemo(
    () =>
      sortedPhotos.map((photo) => ({
        src: toRelativeSrc(photo.url),
        alt: photo.alt ?? photo.filename ?? 'Bird photo',
        width: photo.width || 1000,
        height: photo.height || 600,
      })),
    [sortedPhotos],
  )

  // Register all carousel photos as one group so the lightbox can step between them
  useEffect(() => {
    registerImages(groupId, lightboxItems)
    return () => unregisterImages(groupId)
  }, [groupId, lightboxItems, registerImages, unregisterImages])

  if (photos.length === 0) {
    return (
      <div className="flex h-[250px] w-full items-center justify-center rounded-lg border-2 border-black bg-white md:h-[300px]">
        <p className="flex items-center gap-2 text-sm font-bold text-muted-foreground">
          <ImageIcon className="h-4 w-4" />
          No photos available
        </p>
      </div>
    )
  }

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <Carousel className="w-full max-w-sm md:max-w-md lg:max-w-lg">
        <CarouselContent>
          {sortedPhotos.map((photo, index) => {
            // Get checklist data from populated relationship or flattened fields
            const checklist =
              photo.checklistId && typeof photo.checklistId === 'object'
                ? photo.checklistId
                : null

            const dateStr = checklist?.date ?? photo.date
            const locationName = checklist?.locationName ?? photo.locationName
            const checklistSlug =
              photo.ebirdChecklistId ??
              checklist?.ebirdChecklistId ??
              checklist?.slug ??
              null

            const item = lightboxItems[index]

            return (
              <CarouselItem key={photo.id}>
                <div className="p-[10px]">
                  <Card className="mx-auto w-fit border-2 border-black bg-white p-0 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <CardContent className="flex items-center justify-center p-0">
                      <button
                        type="button"
                        onClick={() => open(item)}
                        className="group relative block cursor-zoom-in overflow-hidden rounded-[inherit]"
                        aria-label={`Enlarge ${item.alt}`}
                      >
                        <Image
                          src={item.src}
                          alt={item.alt}
                          width={1000}
                          height={600}
                          quality={85}
                          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 500px, 500px"
                          className="max-h-[250px] w-auto rounded-[inherit] transition-opacity group-hover:opacity-90 md:max-h-[300px]"
                        />
                        <span className="absolute right-3 top-3 rounded bg-black/40 px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
                          Click to enlarge
                        </span>
                      </button>
                    </CardContent>
                  </Card>
                </div>
                <div className="mt-2 flex items-center justify-between px-3">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {dateStr ? formatDate(dateStr) : 'Date unknown'}
                    {locationName && <> · {locationName}</>}
                    {checklistSlug && (
                      <>
                        {' · '}
                        <Link
                          href={`/bird-checklists/${checklistSlug}`}
                          className="font-bold underline hover:underline"
                        >
                          View checklist
                        </Link>
                      </>
                    )}
                  </p>
                  {photo.rating && (
                    <div className="flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                      <span className="text-xs font-semibold">{photo.rating}</span>
                    </div>
                  )}
                </div>
                {photo.mediaNotes && (
                  <p className="mt-1 px-3 text-xs italic text-muted-foreground">
                    {photo.mediaNotes}
                  </p>
                )}
              </CarouselItem>
            )
          })}
        </CarouselContent>
        <CarouselPrevious />
        <CarouselNext />
      </Carousel>
    </div>
  )
}

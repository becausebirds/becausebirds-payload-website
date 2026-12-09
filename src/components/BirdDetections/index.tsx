import Link from 'next/link'
import Image from 'next/image'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import config from '@payload-config'

interface BirdMediaItem {
  id: string
  filename?: string | null
  mimeType?: string | null
  url?: string | null
  alt?: string | null
  rating?: number | null
}

async function getBestPhotoForBird(birdId: string): Promise<BirdMediaItem | null> {
  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SERVER_URL}/api/bird-media?where[species][equals]=${birdId}&depth=0&limit=10&fields=id,filename,mimeType,url,alt,rating&sort=-rating`,
      { next: { revalidate: 3600 } },
    )
    if (!res.ok) return null
    const data = await res.json()
    const photos: BirdMediaItem[] = data.docs ?? []
    return photos.find((m) => m.mimeType?.startsWith('image/') && m.url) ?? null
  } catch {
    return null
  }
}

const getBirdDetections = unstable_cache(
  async () => {
    const payload = await getPayload({ config })
    const data = await payload.findGlobal({ slug: 'bird-detections', depth: 0 })

    const names = (data.birds ?? []).slice(0, 5).map((b) => b.name)
    const birdByName: Record<string, { id: string; slug?: string | null }> = {}

    if (names.length > 0) {
      const res = await payload.find({
        collection: 'birds',
        where: { comName: { in: names } },
        limit: names.length,
        depth: 0,
      })

      for (const bird of res.docs) {
        if (bird.comName) birdByName[bird.comName] = { id: String(bird.id), slug: bird.slug }
      }
    }

    // Fetch the best photo for each of the top birds
    const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL ?? ''
    const photoByName: Record<string, { url: string; alt: string }> = {}

    await Promise.all(
      names.map(async (name) => {
        const birdId = birdByName[name]?.id
        if (!birdId) return

        const photo = await getBestPhotoForBird(birdId)
        if (!photo?.url) return

        const url =
          photo.url.startsWith('http') || photo.url.startsWith('/')
            ? photo.url
            : `${baseUrl}${photo.url}`

        photoByName[name] = { url, alt: photo.alt ?? name }
      }),
    )

    return { data, birdByName, photoByName }
  },
  ['bird-detections'],
  { revalidate: 900, tags: ['bird-detections'] },
)

const TIME_ZONE = 'America/Los_Angeles'

type Row = {
  name: string
  count: number
  slug?: string | null
  photoUrl?: string
  alt?: string
  initials: string
}

function initialsOf(name: string) {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
}

function Avatar({ row, className }: { row: Row; className: string }) {
  return (
    <span
      className={`shrink-0 overflow-hidden rounded-full border-2 border-black bg-blue-200 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] dark:bg-blue-800 ${className}`}
    >
      {row.photoUrl ? (
        <Image
          src={row.photoUrl}
          alt={row.alt ?? row.name}
          width={96}
          height={96}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="flex h-full w-full items-center justify-center text-[10px] font-black leading-none text-black dark:text-white">
          {row.initials}
        </span>
      )}
    </span>
  )
}

function NameLabel({ row, className = '' }: { row: Row; className?: string }) {
  return row.slug ? (
    <Link href={`/birds/${row.slug}`} className={`underline decoration-2 underline-offset-2 ${className}`}>
      {row.name}
    </Link>
  ) : (
    <span className={className}>{row.name}</span>
  )
}

function CountSticker({ count }: { count: number }) {
  return (
    <span className="rounded border-2 border-black bg-cyan-200 px-1.5 py-px text-[10px] font-black tabular-nums text-gray-900">
      {count}
    </span>
  )
}

function BarsView({ rows }: { rows: Row[] }) {
  const max = Math.max(...rows.map((r) => r.count), 1)
  return (
    <div>
      {/* Header: title on the left, Chirps label over the count column */}
      <div className="mb-2 flex items-end gap-3 border-b-2 border-black pb-1">
        <span className="h-8 w-8 shrink-0" />
        <span className="flex-1 text-left text-xs font-black uppercase tracking-wider text-gray-900 dark:text-gray-100">
          Top 5 Birds
        </span>
        <span className="w-12 text-center text-[9px] font-black uppercase leading-none tracking-wider text-gray-600 dark:text-gray-300">
          Chirps
        </span>
      </div>

      <ol className="space-y-2">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-3">
            <Avatar row={row} className="h-8 w-8" />

            <div className="min-w-0 flex-1">
              <div className="mb-1 truncate text-left text-xs font-bold text-gray-900 dark:text-gray-100">
                <NameLabel row={row} />
              </div>
              <div className="h-3 w-full overflow-hidden border-2 border-black bg-white dark:bg-mauve-700">
                <div className="h-full bg-cyan-300" style={{ width: `${(row.count / max) * 100}%` }} />
              </div>
            </div>

            <span className="flex w-12 justify-center">
              <CountSticker count={row.count} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}

export default async function BirdDetections() {
  const { data, birdByName, photoByName } = await getBirdDetections()

  const rows: Row[] = (data.birds ?? []).slice(0, 5).map((b) => ({
    name: b.name,
    count: b.count,
    slug: birdByName[b.name]?.slug,
    photoUrl: photoByName[b.name]?.url,
    alt: photoByName[b.name]?.alt,
    initials: initialsOf(b.name),
  }))

  if (rows.length === 0) return null

  const updatedDate = data.fetchedAt ? new Date(data.fetchedAt) : null

  const updatedDateText = updatedDate
    ? updatedDate.toLocaleDateString('en-US', {
        timeZone: TIME_ZONE,
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  const updatedTimeText = updatedDate
    ? updatedDate.toLocaleTimeString('en-US', {
        timeZone: TIME_ZONE,
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      })
    : null

  return (
    <div className="mx-auto mb-2 max-w-md">
      <div className="border-2 border-black bg-amber-300 p-4 text-center shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:border-border dark:bg-mauve-600 dark:shadow-[4px_4px_0px_0px_hsl(var(--border))]">
        <h3 className="mb-1 text-sm font-black uppercase tracking-wider text-gray-900 dark:text-gray-100">
          Bird Chirp Detections
        </h3>

        <p className="mb-3 text-[11px] font-semibold text-gray-600 dark:text-gray-300">
          A <a className="underline" href="/haikubox-bird-id-station-review-elevate-your-backyard-birdwatching-experience">Haikubox</a> listens and identifies my backyard birds by their sound.
        </p>

        <div className="mb-4 flex flex-col items-center">
          <span className="text-3xl font-black leading-none tabular-nums text-gray-900 dark:text-gray-100">
            {data.totalDetections}
          </span>
          <span className="mt-1 text-[11px] font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
            detections today
          </span>
        </div>

        <BarsView rows={rows} />
      </div>

      {updatedDateText && updatedTimeText && (
        <p className="mt-2 text-center text-[11px] font-bold text-gray-600 dark:text-gray-300">
          Updated {updatedDateText} · {updatedTimeText} PT
        </p>
      )}
    </div>
  )
}

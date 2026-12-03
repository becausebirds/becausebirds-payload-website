import { getPayload } from 'payload'
import configPromise from '@payload-config'
import Link from 'next/link'
import NavBar from '@/components/navbar'
import Footer from '@/components/Footer'
import type { Poetry } from '@/payload-types'
import { Feather } from 'lucide-react'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Poetry',
}

/* ── Poem List Item ── */
const PoemListItem = ({ poem }: { poem: Poetry }) => {
  const authors = ((poem as any).populatedAuthors ?? []) as { id: string; name: string }[]
  const authorNames = authors.map((a) => a?.name).filter(Boolean)
  const dateSource = poem.publishedAt || poem.createdAt

  return (
    <Link href={`/poetry/${poem.slug}`} className="group block">
      <div className="flex gap-5 items-center border-b-2 border-gray-200 dark:border-white py-5 transition-all hover:bg-gray-50 dark:hover:bg-gray-900 px-4 -mx-4">
        <div className="flex-1 min-w-0">
          <h2 className="text-base sm:text-lg font-black group-hover:underline underline-offset-2">
            {poem.title}
          </h2>
          <p className="text-xs font-bold text-gray-500 dark:text-gray-400 mt-1">
            {new Date(dateSource).toLocaleDateString('en-US', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
            {authorNames.length > 0 && <> — by {authorNames.join(', ')}</>}
          </p>
        </div>

        <span className="text-2xl font-black flex-shrink-0 group-hover:translate-x-1 transition-transform">
          →
        </span>
      </div>
    </Link>
  )
}

/* ── Page ── */
export default async function PoetryListPage() {
  const payload = await getPayload({ config: configPromise })

  const poems = await payload.find({
    collection: 'poetry',
    draft: false,
    limit: 1000,
    pagination: false,
    sort: '-publishedAt',
    depth: 0,
    overrideAccess: false,
  })

  return (
    <div className="relative min-h-screen bg-white dark:bg-background p-2 sm:p-4 md:p-6 lg:p-8">
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-100"
        style={{ backgroundImage: 'url(/landing-dark.svg)' }}
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto w-full max-w-full bg-white dark:bg-card border-2 border-black dark:border-border overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_hsl(var(--border))] sm:border-2 md:border-4 md:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:md:shadow-[12px_12px_0px_0px_hsl(var(--border))] min-h-[calc(100vh-1rem)] sm:min-h-[calc(100vh-2rem)] md:min-h-[calc(100vh-3rem)] lg:min-h-[calc(100vh-4rem)]">
        <NavBar />

        <main className="flex-1 max-w-6xl mx-auto px-6 pt-24 pb-8 w-full">
          <div className="mb-10 pb-8 border-b-2 border-gray-200 dark:border-white">
  <div className="flex items-center gap-3 mb-4">
    <Feather className="w-8 h-8 shrink-0 text-black dark:text-white" />
    <h1 className="text-3xl md:text-4xl font-bold uppercase tracking-tighter">
      Bird poetry
    </h1>
  </div>
  <p className="text-base leading-relaxed max-w-3xl text-gray-600 dark:text-gray-400">
    I recently started writing bird poetry for fun. These poems are mostly haikus.
  </p>
</div>


          {poems.docs.length > 0 ? (
            <div>
              {poems.docs.map((poem) => (
                <PoemListItem key={poem.id} poem={poem} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-2xl font-black mb-2">No poems yet</p>
            </div>
          )}

          <p className="text-xs font-bold text-gray-400 dark:text-gray-500 mt-6 text-right">
            Showing {poems.docs.length} poem{poems.docs.length !== 1 ? 's' : ''}
          </p>
        </main>

        <Footer />
      </div>
    </div>
  )
}

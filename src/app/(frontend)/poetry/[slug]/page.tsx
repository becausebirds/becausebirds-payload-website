// app/(frontend)/poetry/[slug]/page.tsx
import type { Metadata } from 'next'

import NavBar from '@/components/navbar'
import { Footer } from '@/components/Footer'
import { PayloadRedirects } from '@/components/PayloadRedirects'
import configPromise from '@payload-config'
import { getPayload } from 'payload'
import { draftMode } from 'next/headers'
import React, { cache } from 'react'
import dynamicImport from 'next/dynamic'

import type { Poetry } from '@/payload-types'
import { generateMeta } from '@/utilities/generateMeta'
import PageClient from '../../[slug]/page.client'
import RichText from '@/components/RichTextServer'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Feather } from 'lucide-react'



const LivePreviewListener = dynamicImport(
  () =>
    import('@/components/LivePreviewListener').then(
      (mod) => ({ default: mod.LivePreviewListener }),
    ),
)

export const dynamic = 'force-static'

export async function generateStaticParams() {
  const payload = await getPayload({ config: configPromise })

  const poems = await payload.find({
    collection: 'poetry',
    draft: false,
    limit: 1000,
    depth: 0,
    overrideAccess: false,
    pagination: false,
    select: { slug: true },
  })

  return poems.docs.map(({ slug }) => ({ slug }))
}

type Args = {
  params: Promise<{ slug: string }>
}

export default async function PoemPage({ params: paramsPromise }: Args) {
  const { slug } = await paramsPromise
  const decodedSlug = decodeURIComponent(slug)
  const url = '/poetry/' + decodedSlug
  const { isEnabled: draft } = await draftMode()

  const poem = await queryPoemBySlug({ slug: decodedSlug })
  if (!poem) {
    return <PayloadRedirects url={url} />
  }

  const authors = (poem.populatedAuthors ?? []) as { id: string; name: string }[]
const authorNames = authors.map((a) => a?.name).filter(Boolean) as string[]

  const categoryTitles = ((poem.categories ?? []) as any[])
    .map((c) => (typeof c === 'object' ? c?.title : null))
    .filter(Boolean) as string[]


       return (
    <div className="relative min-h-screen bg-white dark:bg-background p-2 sm:p-4 md:p-6 lg:p-8">
      {/* SVG Background */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat opacity-100"
        style={{ backgroundImage: 'url(/landing-dark.svg)' }}
        aria-hidden="true"
      />

      {/* Neobrutalism Frame */}
      <div className="relative z-10 mx-auto w-full max-w-full bg-white dark:bg-card border-2 border-black dark:border-border overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_hsl(var(--border))] sm:border-2 md:border-4 md:shadow-[12px_12px_0px_0px_rgba(0,0,0,1)] dark:md:shadow-[12px_12px_0px_0px_hsl(var(--border))] min-h-[calc(100vh-1rem)] sm:min-h-[calc(100vh-2rem)] md:min-h-[calc(100vh-3rem)] lg:min-h-[calc(100vh-4rem)]">
        <NavBar />
        <article className="pt-16 pb-16">
          <PageClient />
          <PayloadRedirects disableNotFound url={url} />
          {draft && <LivePreviewListener />}

          <div className="flex flex-col items-center pt-6">
            <div className="container">
              <div className="max-w-[48rem] mx-auto">
               <h1 className="flex items-center gap-2 text-4xl font-black mb-6 tracking-tight text-gray-900 dark:text-foreground">
        Bird poem
        <Feather className="h-6 w-6 text-muted-foreground" />
      </h1>
              </div>
            </div>
          </div>

                    <div className="flex flex-col items-center gap-4 pt-8">
            <div className="container">
              <div className="max-w-[36rem] mx-auto border-2 md:border-4 border-black dark:border-border bg-amber-50 dark:bg-background shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_hsl(var(--border))] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] dark:md:shadow-[8px_8px_0px_0px_hsl(var(--border))] p-6 md:p-10">
                <RichText
                  className="max-w-none mx-auto"
                  data={poem.content}
                  enableGutter={false}
                />
              </div>
<div className="max-w-[36rem] mx-auto pt-2">
<div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
  <h2 className="font-bold">{poem.title}</h2>
                  {poem.publishedAt && (
                    <time dateTime={poem.publishedAt}>
                      {new Date(poem.publishedAt).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </time>
                  )}
                  {authorNames.length > 0 && <span>by {authorNames.join(', ')}</span>}
                  {categoryTitles.length > 0 && <span>in {categoryTitles.join(', ')}</span>}
                </div>
</div>
              <div className="max-w-[48rem] mx-auto pt-12">
                <Button asChild className="font-bold">
                <Link href="/poetry">← All bird poems</Link>
                </Button>
              </div>
            </div>
          </div>

        </article>
        <Footer />
      </div>
    </div>
  )

}

export async function generateMetadata({ params: paramsPromise }: Args): Promise<Metadata> {
  const { slug } = await paramsPromise
  const poem = await queryPoemBySlug({ slug: decodeURIComponent(slug) })
  return generateMeta({ doc: poem as any })
}

const queryPoemBySlug = cache(async ({ slug }: { slug: string }) => {
  const { isEnabled: draft } = await draftMode()
  const payload = await getPayload({ config: configPromise })

  const result = await payload.find({
    collection: 'poetry',
    draft,
    limit: 1,
    overrideAccess: draft,
    pagination: false,
    where: {
      slug: {
        equals: slug,
      },
    },
    depth: 2,
  })

  return (result.docs?.[0] as Poetry) || null
})

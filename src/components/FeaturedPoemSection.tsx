import { getPayload } from 'payload'
import configPromise from '@payload-config'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import RichText from '@/components/RichTextServer'
import { Feather } from 'lucide-react'

export default async function FeaturedPoemSection() {
  const payload = await getPayload({ config: configPromise })

  const { docs } = await payload.find({
    collection: 'poetry',
    draft: false,
    limit: 1,
    depth: 0,
    sort: '-publishedAt',
    where: {
      featured: { equals: true },
    },
  })

  const poem = docs[0]
  if (!poem) return null
  const authors = (poem.populatedAuthors ?? []) as { id: string; name: string }[]
const authorNames = authors.map((a) => a?.name).filter(Boolean) as string[]

  const categoryTitles = ((poem.categories ?? []) as any[])
    .map((c) => (typeof c === 'object' ? c?.title : null))
    .filter(Boolean) as string[]
  return (
    <section className="mb-6">
      <h2 className="flex items-center gap-2 text-4xl font-black mb-6 tracking-tight text-gray-900 dark:text-foreground">
        Bird poem
        <Feather className="h-6 w-6 text-muted-foreground" />
      </h2>

      <Card className="border-2 pb-8 pt-3 border-black dark:border-border bg-amber-50 dark:bg-background shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] dark:shadow-[4px_4px_0px_0px_hsl(var(--border))]">
        <CardHeader className="">
        </CardHeader>
        <CardContent>
          <RichText className="max-w-none" data={poem.content} enableGutter={false} />
        </CardContent>
      </Card>
<div className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-sm text-muted-foreground">
  <Link href={`/poetry/${poem.slug}`} className="hover:underline text-foreground"><span className="font-bold">{poem.title}</span></Link>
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
      <div className="flex justify-center mt-8">
        <Button asChild className="rounded-base text-gray-900 font-bold !bg-rose-300">
          <Link href="/poetry">
            <Feather className="h-4 w-4" />
            View all poems →
          </Link>
        </Button>
      </div>
    </section>
  )
}

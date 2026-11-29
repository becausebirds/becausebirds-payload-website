import clsx from 'clsx'
import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Layers } from 'lucide-react'
import RichText from '@/components/RichText'
import { Badge } from '@/components/ui/badge'
import { formatDateTime } from 'src/utilities/formatDateTime'

import type { Post } from '@/payload-types'
import { DefaultTypedEditorState } from '@payloadcms/richtext-lexical'

export type RelatedPostsProps = {
  className?: string
  docs?: Post[]
  introContent?: DefaultTypedEditorState
}

const formatDate = (value?: string | Date | null) => {
  if (!value) return '—'
  const date = new Date(value)
  return isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export const RelatedPosts: React.FC<RelatedPostsProps> = (props) => {
  const { className, docs, introContent } = props

  const posts = (docs ?? []).filter((post): post is Post => typeof post !== 'string')

  return (
    <div className={clsx('lg:container', className)}>
      {introContent && <RichText data={introContent} enableGutter={false} />}

      <h2 className="flex items-center gap-2 text-4xl font-black text-gray-900 dark:text-foreground mb-8 tracking-tight">
        Related Posts
        <Layers className="h-6 w-6 text-muted-foreground" />
      </h2>

      <div className="overflow-x-auto border-2 border-black dark:border-border rounded-base">
        <table className="w-full text-left text-sm">
          <tbody>
            {posts.map((post, index) => {
              const categories = Array.isArray(post.categories) ? post.categories : []
              const href = `/${post.slug}`
              const thumb =
                post.heroImage && typeof post.heroImage !== 'number' && 'url' in post.heroImage
                  ? post.heroImage.url
                  : null

              return (
                <tr
                  key={post.id ?? index}
                  className={clsx(
                    'border-t-2 border-black dark:border-border first:border-t-0',
                    index % 2 === 1 ? 'bg-muted/40' : 'bg-transparent',
                  )}
                >
                  <td className="p-0 align-top w-24">
                    <Link href={href} className="group block px-4 py-3">
                      {thumb && (
                        <div className="relative w-20 h-14 rounded-base overflow-hidden">
                          <Image src={thumb} alt={post.title} fill className="object-cover" />
                        </div>
                      )}
                    </Link>
                  </td>
                  <td className="p-0 align-top">
                    <Link href={href} className="group block px-4 py-3">
                      <span className="font-black text-foreground group-hover:underline underline-offset-2">
                        {post.title}
                      </span>
                      <p className="mt-1 text-muted-foreground line-clamp-2">
                        {post.meta?.description || 'No description available'}
                      </p>
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

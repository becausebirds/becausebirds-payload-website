import type { CollectionAfterReadHook } from 'payload'

export const populateAuthors: CollectionAfterReadHook = async ({ doc, req }) => {
  if (!doc?.authors?.length) return doc

  const populated: { id: string; name: string }[] = []
  for (const author of doc.authors) {
    const id = typeof author === 'object' ? author?.id : author
    if (!id) continue
    try {
      const user = await req.payload.findByID({
        collection: 'users',
        id,
        depth: 0,
        overrideAccess: true,
        disableErrors: true,
      })
      if (user) populated.push({ id: String(user.id), name: (user as any).name ?? '' })
    } catch {
      // skip authors that can't be loaded
    }
  }

  doc.populatedAuthors = populated
  return doc
}

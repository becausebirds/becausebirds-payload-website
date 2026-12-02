import type { CollectionBeforeValidateHook } from 'payload'

const norm = (s: unknown) =>
  String(s ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()

export const resolveSpeciesRecords: CollectionBeforeValidateHook = async ({ data, req }) => {
  const species: any[] = Array.isArray(data?.species) ? data.species : []
  const existing: any[] = Array.isArray(data?.speciesRecords) ? data.speciesRecords : []

  // Nothing to resolve, or rows are already linked (prevents duplicates on re-save)
  if (species.length === 0 || existing.length > 0) return data

  const birds = await req.payload.find({
    collection: 'birds',
    pagination: false,
    depth: 0,
    req,
  })

  const bySci = new Map<string, number | string>()
  const byCom = new Map<string, number | string>()
  for (const b of birds.docs) {
    if (b.sciName) bySci.set(norm(b.sciName), b.id)
    if (b.comName) byCom.set(norm(b.comName), b.id)
  }

  const speciesRecords: { id: string; bird: number | string; count: string; comments: string }[] = []
  const unmatched: string[] = []

  for (const s of species) {
    const birdId =
      (s.scientificName && bySci.get(norm(s.scientificName))) ||
      (s.commonName && byCom.get(norm(s.commonName))) ||
      null

    if (birdId != null) {
      speciesRecords.push({
        id: crypto.randomUUID(),
        bird: birdId,
        count: String(s.count ?? ''),
        comments: String(s.comments ?? ''),
      })
    } else {
      unmatched.push(s.scientificName || s.commonName || '(unknown)')
    }
  }

  if (unmatched.length > 0) {
    req.payload.logger.warn(
      `eBird import: ${unmatched.length} species not in Birds collection: ${unmatched.join(', ')}`,
    )
  }

  return { ...data, speciesRecords, speciesCount: speciesRecords.length }
}

import { ImportEbirdButton } from '@/collections/BirdChecklists/ImportEbirdButton'
import type { CollectionConfig } from 'payload'
import { generatePreviewPath } from '../utilities/generatePreviewPath'
import { resolveSpeciesRecords } from '@/collections/BirdChecklists/resolveSpeciesRecords'

export const BirdChecklists: CollectionConfig = {
  slug: 'bird-checklists',

  admin: {
  useAsTitle: 'title',
  defaultColumns: ['title', 'date', 'locationName', 'speciesCount', 'updatedAt'],
  group: 'Birding',
  description: 'Bird checklists created and managed in your CMS',
  components: {
  beforeList: [
    '@/collections/BirdChecklists/ImportEbirdButton#ImportEbirdButton',
  ],
},
  livePreview: {
    url: ({ data, req }) => {
      if (data?.private) {
        return ''
      }

      return generatePreviewPath({
        slug: data?.slug,
        collection: 'bird-checklists',
        req,
      })
    },
  },

  preview: (data, { req }) => {
    if (data?.private) {
      return ''
    }

    return generatePreviewPath({
      slug: data?.slug as string | null | undefined,
      collection: 'bird-checklists',
      req,
    })
  },
},


  access: {
    read: () => true,
  },

  hooks: {
    beforeValidate: [resolveSpeciesRecords],
    afterChange: [
  ({ doc, operation }) => {
    if (operation === 'create' || operation === 'update') {
      fetch(
        `${process.env.REVALIDATION_SERVER_URL}/api/revalidate?` +
          `secret=${process.env.REVALIDATION_SECRET}` +
          `&path=/bird-checklists` +
          `&path=/birds`,
        { signal: AbortSignal.timeout(5000) },
      ).catch((err) => {
        console.error('Revalidation failed (BirdChecklists afterChange):', err)
      })
    }
  },
],

    afterDelete: [
      async () => {
        try {
          await fetch(
            `${process.env.REVALIDATION_SERVER_URL}/api/revalidate?secret=${process.env.REVALIDATION_SECRET}`,
            { signal: AbortSignal.timeout(5000) }
          )
        } catch (err) {
          console.error('Revalidation failed (BirdChecklists afterDelete):', err)
        }
      },
    ],
  },

  fields: [

      {
    name: 'importField',
    type: 'text',
    label: 'Import from eBird',
    admin: {
      hidden: false,  // ← Hide it from the UI if you don't want to see it
      components: {
        Field: '@/collections/BirdChecklists/eBirdImportField#EbirdImportFieldClient',
      },
    },
  },

    // ─── Checklist Identifiers ───────────────────────────────────────
    {
      name: 'private',
      type: 'checkbox',
      label: 'Private',
      defaultValue: false,
      admin: {
        position: 'sidebar',
        description: 'Private checklists will not have a public page.',
      },
    },

    {
  name: 'featured',
  type: 'checkbox',
  defaultValue: false,
  admin: {
    position: 'sidebar',
    description: 'Show this item in a homepage section.',
  },
},

    {
      name: 'ebirdChecklistId',
      type: 'text',
      label: 'eBird Checklist ID',
      admin: {
        position: 'sidebar',
      },
      index: true,
    },

    {
      name: 'slug',
      type: 'text',
      label: 'Slug',
      index: true,
      admin: {
        position: 'sidebar',
        description: 'Public URL slug. Automatically generated from eBird checklist ID.',
        readOnly: true,
      },
      hooks: {
        beforeValidate: [
          ({ data }) => {
            // Private checklists do not receive public URLs
            if (data?.private) {
              return null
            }

            if (data?.ebirdChecklistId && !data.slug) {
              return data.ebirdChecklistId
            }

            return data?.slug
          },
        ],
      },
    },

    {
      name: 'title',
      type: 'text',
      label: 'Title',
    },

    // ─── Date & Time ─────────────────────────────────────────────────
    {
      name: 'date',
      type: 'date',
      label: 'Date',
      admin: {
        position: 'sidebar',
        date: {
          displayFormat: 'yyyy-MM-dd',
        },
      },
    },

    {
      name: 'startTime',
      type: 'text',
      label: 'Start Time',
      admin: {
        position: 'sidebar',
        width: '50%',
      },
    },

    // ─── Location ────────────────────────────────────────────────────
    {
      name: 'locationName',
      type: 'text',
      label: 'Location',
    },

    {
      name: 'locationId',
      type: 'text',
      label: 'eBird Location ID',
      admin: {
        position: 'sidebar',
      },
      index: true,
    },

    {
      name: 'latitude',
      type: 'number',
      label: 'Latitude',
      admin: {
        position: 'sidebar',
        width: '50%',
      },
    },

    {
      name: 'longitude',
      type: 'number',
      label: 'Longitude',
      admin: {
        position: 'sidebar',
        width: '50%',
      },
    },

    {
      name: 'county',
      type: 'text',
      label: 'County',
      index: true,
    },

    {
      name: 'state',
      type: 'text',
      label: 'State/Province',
      index: true,
    },

    {
      name: 'region',
      type: 'text',
      label: 'Region',
      index: true,
    },

    // ─── Protocol / Effort ───────────────────────────────────────────
    {
      name: 'protocol',
      type: 'select',
      label: 'Protocol',
      admin: {
        position: 'sidebar',
      },
      options: [
        { label: 'Traveling', value: 'Traveling' },
        { label: 'Stationary', value: 'Stationary' },
        { label: 'Incidental', value: 'Incidental' },
        { label: 'Historical', value: 'Historical' },
        { label: 'Area', value: 'Area' },
      ],
    },

    {
      name: 'duration',
      type: 'number',
      label: 'Duration (minutes)',
      admin: {
        position: 'sidebar',
        width: '50%',
      },
    },

    {
      name: 'distance',
      type: 'number',
      label: 'Distance (miles)',
      admin: {
        position: 'sidebar',
        width: '50%',
      },
    },

    {
      name: 'numberOfObservers',
      type: 'number',
      label: 'Number of Observers',
      admin: {
        position: 'sidebar',
      },
    },

    {
      name: 'speciesCount',
      type: 'number',
      label: 'Total Species',
      admin: {
        position: 'sidebar',
      },
    },

    // ─── GPS Track ───────────────────────────────────────────────────
    {
      name: 'gpsTrack',
      type: 'json',
      label: 'GPS Track Data',
      admin: {
        description:
          'Array of track points: [{ lat, lng, timestamp? }, ...]. GeoJSON-compatible.',
        style: {
          height: '300px',
          overflow: 'auto',
        },
      },
    },

    {
      name: 'trackDistanceKm',
      type: 'number',
      label: 'Track Distance (km)',
    },

    // ─── Bird Species (JSON) ─────────────────────────────────────────
    {
      name: 'species',
      type: 'json',
      label: 'Bird Species Observed',
      admin: {
        description:
          'Array of species: [{ commonName, scientificName, count, comments }, ...]. Imported from eBird CSV.',
        style: {
          height: '400px',
          overflow: 'auto',
        },
      },
    },

    // ─── Bird Species (Relationships) ───────────────────────────────
    {
      name: 'speciesRecords',
      type: 'array',
      label: 'Bird Species (Linked)',
      admin: {
        description:
          'Bird species linked to the Birds taxonomy collection. Replace the JSON field once migration is complete.',
      },
      fields: [
        {
          name: 'bird',
          type: 'relationship',
          relationTo: 'birds',
          required: true,
          label: 'Species',
          admin: {
            description: 'Linked bird species from the Birds collection.',
          },
        },
        {
          name: 'count',
          type: 'text',
          label: 'Count',
          admin: {
            width: '25%',
            description: '"X" for eBird count, or text like "1", "12", "50+".',
          },
        },
        {
          name: 'comments',
          type: 'text',
          label: 'Comments',
          admin: {
            width: '50%',
          },
        },
      ],
    },

    // ─── Notes ───────────────────────────────────────────────────────
    {
      name: 'notes',
      type: 'textarea',
      label: 'Personal Notes',
      admin: {
        description:
          'Optional notes about this checklist (not overwritten on re-import).',
      },
    },

    // ─── Import Metadata ─────────────────────────────────────────────
    {
      name: 'lastImportedAt',
      type: 'date',
      label: 'Last Imported',
      admin: {
        position: 'sidebar',
        readOnly: true,
        date: {
          displayFormat: 'yyyy-MM-dd HH:mm',
        },
      },
    },

    {
      name: 'rawImportData',
      type: 'json',
      label: 'Raw Import Data',
      admin: {
        readOnly: true,
        hidden: true,
      },
    },
  ],
}

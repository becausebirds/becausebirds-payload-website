import type { GlobalConfig } from 'payload'

export const BirdDetections: GlobalConfig = {
  slug: 'bird-detections',
  access: {
    read: () => true, // public read; only the job/admin writes
  },
  fields: [
    { name: 'date', type: 'text' },
    { name: 'fetchedAt', type: 'date' },
    { name: 'totalDetections', type: 'number', defaultValue: 0 },
    {
      name: 'birds',
      type: 'array',
      fields: [
        { name: 'name', type: 'text', required: true },
        { name: 'count', type: 'number', required: true },
      ],
    },
  ],
}

import type { CollectionConfig } from 'payload'
import {
  BoldFeature,
  FixedToolbarFeature,
  HeadingFeature,
  InlineToolbarFeature,
  ItalicFeature,
  lexicalEditor,
  ParagraphFeature,
  UnderlineFeature,
  HorizontalRuleFeature,
  LinkFeature,
} from '@payloadcms/richtext-lexical'
import {
  MetaDescriptionField,
  MetaImageField,
  MetaTitleField,
  OverviewField,
  PreviewField,
} from '@payloadcms/plugin-seo/fields'
import { slugField } from 'payload'
import { authenticated } from '../access/authenticated'
import { authenticatedOrPublished } from '../access/authenticatedOrPublished'
import { generatePreviewPath } from '../utilities/generatePreviewPath'
import { populateAuthors } from './Poetry/hooks/populateAuthors'


export const Poetry: CollectionConfig<'poetry'> = {
  slug: 'poetry',
  labels: {
    singular: 'Poem',
    plural: 'Poems',
  },
  access: {
    create: authenticated,
    delete: authenticated,
    read: authenticatedOrPublished,
    update: authenticated,
  },
  admin: {
    defaultColumns: ['title', 'slug', 'publishedAt', 'updatedAt'],
    useAsTitle: 'title',
    livePreview: {
      url: ({ data, req }) =>
        generatePreviewPath({ slug: data?.slug, collection: 'poetry', req }),
    },
    preview: (data, { req }) =>
      generatePreviewPath({ slug: data?.slug as string, collection: 'poetry', req }),
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Poem',
          fields: [
            {
              name: 'content',
              type: 'richText',
              label: false,
              required: true,
              editor: lexicalEditor({
                features: [
                  ParagraphFeature(),
                  HeadingFeature({ enabledHeadingSizes: ['h2', 'h3'] }),
                  BoldFeature(),
                  ItalicFeature(),
                  UnderlineFeature(),
                  LinkFeature({ enabledCollections: ['pages', 'posts'] }),
                  HorizontalRuleFeature(),
                  FixedToolbarFeature(),
                  InlineToolbarFeature(),
                ],
              }),
            },
            // inside fields: [...] in src/collections/Poetry.ts
{
  name: 'heroImage',
  type: 'upload',
  relationTo: 'media',
},
{
  name: 'categories',
  type: 'relationship',
  admin: { position: 'sidebar' },
  hasMany: true,
  relationTo: 'categories',
},
{
  name: 'authors',
  type: 'relationship',
  admin: { position: 'sidebar' },
  hasMany: true,
  relationTo: 'users',
},
{
  name: 'populatedAuthors',
  type: 'array',
  access: { update: () => false },
  admin: { disabled: true, readOnly: true },
  fields: [
    { name: 'id', type: 'text' },
    { name: 'name', type: 'text' },
  ],
},

          ],
        },
        {
          label: 'SEO',
          name: 'meta',
          fields: [
            OverviewField({
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
              imagePath: 'meta.image',
            }),
            MetaTitleField({ hasGenerateFn: true }),
            MetaImageField({ relationTo: 'media' }),
            MetaDescriptionField({}),
            PreviewField({
              hasGenerateFn: true,
              titlePath: 'meta.title',
              descriptionPath: 'meta.description',
            }),
          ],
        },
      ],
    },
    {
      name: 'excerpt',
      type: 'textarea',
      maxLength: 300,
      admin: { position: 'sidebar' },
    },
    {
  name: 'featured',
  type: 'checkbox',
  defaultValue: false,
  admin: {
    position: 'sidebar',
    description: 'Show this poem in the homepage "Bird poem" section. Use on one poem at a time.',
  },
},
    {
      name: 'publishedAt',
      type: 'date',
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
      hooks: {
        beforeChange: [
          ({ siblingData, value }) =>
            siblingData._status === 'published' && !value ? new Date() : value,
        ],
      },
    },
    slugField(),
  ],
  hooks: {
    afterRead: [populateAuthors],
  },
  versions: {
    drafts: { autosave: true },
    maxPerDoc: 50,
  },
}

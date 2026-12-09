import type { TaskConfig } from 'payload'
import { revalidateTag } from 'next/cache'

const API_BASE = 'https://api.haikubox.com/haikubox/3485189762C8/daily-count'
const TIME_ZONE = 'America/Los_Angeles' // the station's local day

// en-CA formats as YYYY-MM-DD
const getLocalDate = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(new Date())

export const fetchBirdDetections: TaskConfig<'fetchBirdDetections'> = {
  slug: 'fetchBirdDetections',
  retries: 2,
  schedule: [
    {
      cron: '* * * * *', // every minute (validation only; restore 15-min when done)
      queue: 'default', // must match the queue your jobs.autoRun uses
    },
  ],
  handler: async ({ req }) => {
    const date = getLocalDate()

    const res = await fetch(`${API_BASE}?date=${date}`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(15_000),
    })
    if (!res.ok) throw new Error(`Haikubox API responded ${res.status}`)

    const raw: { bird: string; count: number }[] = await res.json()

    const birds = raw
      .map((b) => ({ name: b.bird, count: b.count }))
      .sort((a, b) => b.count - a.count)

    const totalDetections = birds.reduce((sum, b) => sum + b.count, 0)

    // Passing req keeps this inside the job's transaction
    await req.payload.updateGlobal({
      slug: 'bird-detections',
      data: {
        date,
        fetchedAt: new Date().toISOString(),
        totalDetections,
        birds,
      },
      req,
    })

    // Bust the Next.js cache so the footer shows fresh data.
    // Works when the job runs inside the Next.js server process.
    try {
      revalidateTag('bird-detections', 'max')
    } catch {
      /* not in a Next request context; the 15-min cache TTL covers it */
    }

    return { output: {} }
  },
}

import { revalidatePath } from 'next/cache'
import { payloadInstance } from '@/lib/careers/db'
import { json } from '@/lib/careers/request'
import { handleHomepagePush, MAX_BODY_BYTES, payloadHomepageStore } from '@/lib/isocode-os-homepage'

export const dynamic = 'force-dynamic'

/**
 * Isocode OS sends the home page wording it publishes here, signed with
 * ISOCODE_OS_CMS_SECRET. The rules are in src/lib/isocode-os-homepage.ts; the
 * contract is docs/integrations/website-cms.md in the Isocode OS repo. Only
 * POST: reading the home page uses Payload's public GET /api/globals/homepage.
 */
export async function POST(req: Request) {
  const length = Number(req.headers.get('content-length') ?? 0)
  if (length > MAX_BODY_BYTES) return json({ ok: false, error: 'bad_payload' }, 400)

  const rawBody = await req.text()
  const answer = await handleHomepagePush({
    secret: process.env.ISOCODE_OS_CMS_SECRET,
    timestamp: req.headers.get('x-isocode-timestamp'),
    signature: req.headers.get('x-isocode-signature'),
    rawBody,
    now: Date.now(),
    store: payloadHomepageStore(payloadInstance),
    revalidate: () => revalidatePath('/'),
  })
  return json(answer.body, answer.status)
}

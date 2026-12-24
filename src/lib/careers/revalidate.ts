import { revalidatePath } from 'next/cache'

/**
 * Refresh everything that depends on which roles are open, after a role changes:
 * the careers pages (every role page too, since their nav and links follow the
 * hiring state), the homepage's hiring line and the sitemap. Best effort: outside a Next
 * request (seed / migration scripts) revalidatePath throws, and that must never
 * fail the write — the pages' 60 s ISR window catches up on its own.
 * That window is also how other Cloud Run instances catch up: each holds its own
 * cache, and this only reaches the instance that served the change.
 */
export function revalidateCareers(slugs: (string | null | undefined)[] = []) {
  try {
    for (const p of ['/', '/careers', '/careers/applicant-privacy', '/sitemap.xml']) revalidatePath(p)
    revalidatePath('/(site)/careers/roles/[slug]', 'page')
    for (const slug of new Set(slugs.filter(Boolean))) revalidatePath(`/careers/roles/${slug}`)
  } catch {
    // not in a Next request context — nothing to revalidate
  }
}

import type { MetadataRoute } from 'next'
import { getCareerRoles, visibleRoleCards } from '@/lib/careers/content'
import { canonicalCareersUrl } from '@/lib/careers/urls'

// role changes revalidate on demand; 60 s is the cross-instance backstop
export const revalidate = 60

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = process.env.NEXT_PUBLIC_SERVER_URL || 'https://isocodelabs.com'
  const roles = visibleRoleCards(await getCareerRoles())
  return [
    { url, changeFrequency: 'monthly', priority: 1 },
    { url: `${url}/about`, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${url}/quiz`, changeFrequency: 'monthly', priority: 0.8 },
    { url: canonicalCareersUrl('/'), changeFrequency: 'weekly', priority: 0.7 },
    ...roles.map((r) => ({
      url: canonicalCareersUrl(`/roles/${r.slug}`),
      changeFrequency: 'weekly' as const,
      priority: 0.6,
    })),
    { url: canonicalCareersUrl('/applicant-privacy'), changeFrequency: 'yearly', priority: 0.1 },
    { url: `${url}/privacy`, changeFrequency: 'yearly', priority: 0.2 },
    { url: `${url}/terms`, changeFrequency: 'yearly', priority: 0.2 },
  ]
}

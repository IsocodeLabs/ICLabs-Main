import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@payload-config'
import {
  applicationForm,
  careerRoles,
  careersContent,
  careersNotHiring,
  type CareerRoleSeed,
  type RoleKind,
  type RoleStatus,
} from '@/lib/seed-data'
import type { JobOpening } from '@/payload-types'
import { hiringState, isListed, isNamedRole, type HiringState } from './hiring'

export type { RoleKind, RoleStatus }
export type CareerRole = CareerRoleSeed

export type CareersContent = {
  page: typeof careersContent
  hiring: HiringState
  /** every non-archived role (incl. the open application), sorted by order */
  roles: CareerRole[]
  formIntro: string
}

const list = (rows?: { text?: string | null }[] | null) =>
  (rows ?? []).map((r) => r.text ?? '').filter(Boolean)

function toRole(o: JobOpening): CareerRole {
  return {
    title: o.title,
    slug: o.slug ?? o.roleKey,
    roleKey: o.roleKey,
    order: o.order ?? 0,
    status: (o.status ?? 'open') as RoleStatus,
    roleKind: (o.roleKind ?? 'sde') as RoleKind,
    type: (o.type ?? 'intern') as CareerRole['type'],
    dept: o.dept ?? '',
    location: o.location ?? 'Remote',
    duration: o.duration ?? '',
    payLine: o.payLine ?? '',
    baseSalaryMonthlyINR: o.baseSalaryMonthlyINR ?? null,
    blurb: o.blurb ?? '',
    about: o.about ?? '',
    responsibilities: list(o.responsibilities),
    lookingFor: list(o.lookingFor),
    stack: list(o.stack),
    compensation: o.compensation ?? '',
    footnote: o.footnote ?? '',
    hiringProcess: (o.hiringProcess ?? []).map((s) => ({
      title: s.title,
      description: s.description ?? '',
    })),
    datePosted: o.datePosted ?? o.createdAt,
    validThrough: o.validThrough ?? null,
    applicationCap: o.applicationCap ?? null,
  }
}

/**
 * What to show when the CMS can't say which roles are open: the seed roles, with
 * every named role closed. The seed file can't know what is open today, and an
 * unconfirmed role must not be advertised, so the site reads as not hiring. The
 * open application stays, as the soft landing.
 */
const unconfirmedRoles: CareerRole[] = careerRoles
  .filter((r) => r.status !== 'archived')
  .map((r) => (isNamedRole(r) ? { ...r, status: 'closed' as const } : r))

/** This instance's last successful read, so a database blip doesn't flip the site. */
let lastKnownRoles: CareerRole[] | null = null

/**
 * All roles the careers site knows about (archived excluded). When the CMS is
 * unreachable: the last roles this instance read, or unconfirmedRoles if it never
 * has (production builds run without a database). Also unconfirmedRoles when the
 * CMS hasn't been migrated to v2 (no role has a slug).
 */
export const getCareerRoles = cache(async (): Promise<CareerRole[]> => {
  try {
    const payload = await getPayload({ config })
    const res = await payload.find({
      collection: 'job-openings',
      where: { slug: { exists: true } },
      sort: 'order',
      limit: 100,
      depth: 0,
    })
    if (res.docs.length === 0) return unconfirmedRoles
    // filtered here, not in the query: "every role is archived" is a real answer
    // (not hiring), "no v2 roles at all" is not
    lastKnownRoles = res.docs.map(toRole).filter((r) => r.status !== 'archived')
    return lastKnownRoles
  } catch {
    return lastKnownRoles ?? unconfirmedRoles
  }
})

export const getHiringState = async (): Promise<HiringState> => hiringState(await getCareerRoles())

/** The careers copy for the current hiring state. */
function careersCopy({ hiring, openApplication }: HiringState): typeof careersContent {
  if (hiring) {
    return {
      ...careersContent,
      metaDescription: openApplication
        ? careersContent.metaDescription
        : careersContent.metaDescriptionNamedOnly,
    }
  }
  const { remotePoint, ...copy } = careersNotHiring
  return {
    ...careersContent,
    ...copy,
    barPoints: careersContent.barPoints.map((p) => (p.title === remotePoint.title ? remotePoint : p)),
  }
}

export async function getCareersContent(): Promise<CareersContent> {
  const roles = await getCareerRoles()
  let formIntro = applicationForm.intro
  try {
    const payload = await getPayload({ config })
    const form = await payload.findGlobal({ slug: 'application-form', depth: 0 })
    if (form?.intro) formIntro = form.intro
  } catch {
    // fallback intro
  }
  const hiring = hiringState(roles)
  return { page: careersCopy(hiring), hiring, roles, formIntro }
}

export async function getCareerRole(slug: string): Promise<CareerRole | null> {
  const roles = await getCareerRoles()
  return roles.find((r) => r.slug === slug && isNamedRole(r)) ?? null
}

/**
 * The pay line on a role card. Business Growth's full line stays on its role
 * page and in the data; the card carries a short form. Public pay copy never
 * states percentages, targets or other conditions.
 */
export const cardPayLine = (role: CareerRole) =>
  role.roleKind === 'growth' ? 'Up to ₹1 lakh/month + commissions' : role.payLine

/** Named roles that show a card: open + paused (closed/archived are hidden). */
export const visibleRoleCards = (roles: CareerRole[]) => roles.filter(isListed)

/** Roles the form's dropdown offers: open named roles, then the open application if open. */
export const applyableRoles = (roles: CareerRole[]) => [
  ...roles.filter((r) => r.roleKind !== 'open' && r.status === 'open'),
  ...roles.filter((r) => r.roleKind === 'open' && r.status === 'open'),
]

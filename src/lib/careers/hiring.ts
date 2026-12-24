import type { CareerRoleSeed, RoleKind, RoleStatus } from '@/lib/seed-data'

/**
 * The one answer to "are we hiring?". Every page, link, footer line, share
 * image and meta description reads it from here (via getHiringState() in
 * ./content), so no two places can disagree.
 */
export type HiringState = {
  /** at least one named role (anything but the open application) is open or paused */
  hiring: boolean
  /** the open application is accepting applications */
  openApplication: boolean
  /** something can be applied to on the main careers page: a named role or the open application */
  canApply: boolean
}

type RoleLike = { roleKind: RoleKind; status: RoleStatus }

export const isNamedRole = (r: RoleLike) => r.roleKind !== 'open'

/** Open and paused roles are listed; closed and archived ones are not. */
export const isListed = (r: RoleLike) =>
  isNamedRole(r) && (r.status === 'open' || r.status === 'paused')

export function hiringState(roles: RoleLike[]): HiringState {
  return {
    hiring: roles.some(isListed),
    openApplication: roles.some((r) => !isNamedRole(r) && r.status === 'open'),
    canApply: roles.some((r) => r.status === 'open'),
  }
}

/* ── Copy that names roles: built from the roles themselves, never typed out ── */

const AREA_BY_KIND: Record<RoleKind, string> = {
  growth: 'business growth',
  pm: 'product',
  sde: 'engineering',
  open: '',
}

/** "Growth" → "business growth", "Product" → "product"; "UX" stays "UX". */
const areaOf = (r: CareerRoleSeed) => {
  const dept = r.dept.trim()
  if (!dept || /^growth$/i.test(dept)) return dept ? AREA_BY_KIND.growth : AREA_BY_KIND[r.roleKind]
  return dept.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())
}

const withArticle = (title: string) =>
  `${/^[aeiou]/i.test(title) && !/^(U[A-Z]\b|uni)/i.test(title) ? 'an' : 'a'} ${title}`

/** "a", "a and b", "a, b and c" (or "a, b, and c") */
const listed = (items: string[], lastComma = false) => {
  const all = [...new Set(items)]
  if (all.length < 2) return all.join('')
  const comma = lastComma && all.length > 2 ? ',' : ''
  return `${all.slice(0, -1).join(', ')}${comma} and ${all[all.length - 1]}`
}

export type HiringCopy = { footer: string; pitch: string; metaDescription: string }

/**
 * The lines that say what we're hiring for. They name the open roles only, or the
 * paused ones when nothing named is open. Null while not hiring.
 */
export function hiringCopy(roles: CareerRoleSeed[]): HiringCopy | null {
  const shown = roles.filter(isListed)
  if (shown.length === 0) return null
  const open = shown.filter((r) => r.status === 'open')
  const named = open.length > 0 ? open : shown

  const remote = named.every((r) => /^remote$/i.test(r.location.trim()))
  const who = `${remote ? 'remote ' : ''}${named.every((r) => r.type === 'intern') ? 'interns' : 'people'}`
  const areas = named.map(areaOf).filter(Boolean)
  const inAreas = (lastComma = false) => (areas.length ? ` in ${listed(areas, lastComma)}` : '')
  const plusOpen = hiringState(roles).openApplication ? ', plus an always open application' : ''

  return {
    footer: `We’re hiring ${listed(named.map((r) => withArticle(r.title)))}.${remote ? ' Remote.' : ''}`,
    pitch: `Isocode is a small software studio. We are hiring ${who}${inAreas()}.`,
    metaDescription: `Isocode is hiring ${who}${inAreas(true)}${plusOpen}.`,
  }
}

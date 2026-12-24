import type { RoleKind, RoleStatus } from '@/lib/seed-data'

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

import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Payload } from 'payload'

/**
 * Isocode OS sends the home page wording it publishes (Web & Labs > Sites) to
 * POST /api/integrations/isocode-os/homepage. The contract is
 * docs/integrations/website-cms.md in the Isocode OS repo; both sides must match.
 *
 * Only the fields in HOMEPAGE_FIELDS can change, and only those present in a
 * call. Nothing else on the Homepage global is touched: never an array
 * (scrollBeats, narrative, whatWeBuild.body, about.body) and never
 * hero.beliefLine, which is LOCKED.
 *
 * The route (src/app/api/integrations/isocode-os/homepage/route.ts) is a thin
 * wrapper; everything here runs in tests without Next or a database.
 */
export const HOMEPAGE_FIELDS = {
  hero: ['subline'],
  whatWeBuild: ['heading'],
  labsIntro: ['heading', 'body'],
  cta: ['heading', 'body', 'quizLabel'],
  about: ['contactHeading'],
} as const

type Group = keyof typeof HOMEPAGE_FIELDS
export type HomepagePatch = { [G in Group]?: { [F in (typeof HOMEPAGE_FIELDS)[G][number]]?: string } }

export type HomepagePush = { siteVersion: number; publishedAt: string; homepage: HomepagePatch }

export const MAX_BODY_BYTES = 16 * 1024
/** Isocode OS holds at most 240 characters in a field; this leaves room and stops abuse. */
export const MAX_FIELD_LENGTH = 1000
export const MAX_SKEW_MS = 5 * 60_000
export const MIN_SECRET_LENGTH = 32

/** The parts of the Homepage global this endpoint reads: what it may change, and what it must not. */
export type HomepageDoc = {
  updatedAt?: string | null
  hero?: { beliefLine?: string | null; subline?: string | null; scrollBeats?: unknown[] | null } | null
  problem?: { narrative?: unknown[] | null } | null
  whatWeBuild?: { heading?: string | null; body?: unknown[] | null } | null
  labsIntro?: { heading?: string | null; body?: string | null } | null
  cta?: { heading?: string | null; body?: string | null; quizLabel?: string | null } | null
  about?: { contactHeading?: string | null; body?: unknown[] | null } | null
}

export type HomepageStore = {
  read: () => Promise<HomepageDoc>
  /** Writes only the fields given and returns the saved global. */
  write: (patch: HomepagePatch) => Promise<HomepageDoc>
  /** Puts back the protected parts exactly as they were (see `protectedParts`). */
  restore: (parts: ProtectedParts) => Promise<void>
}

export type PushAnswer = { status: number; body: Record<string, unknown> }

const bad = (): PushAnswer => ({ status: 400, body: { ok: false, error: 'bad_payload' } })

export function signHomepagePush(secret: string, timestamp: string, rawBody: string) {
  return createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex')
}

/** True when the signature is ours over exactly these bytes and the timestamp is within 5 minutes. */
export function verifyHomepageSignature(input: {
  secret: string
  timestamp: string | null
  signature: string | null
  rawBody: string
  now: number
}): boolean {
  const { secret, timestamp, rawBody, now } = input
  if (!timestamp || !/^\d{1,16}$/.test(timestamp)) return false
  if (Math.abs(now - Number(timestamp)) > MAX_SKEW_MS) return false
  const given = (input.signature ?? '')
    .trim()
    .replace(/^sha256=/i, '')
    .toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(given)) return false
  const expected = Buffer.from(signHomepagePush(secret, timestamp, rawBody), 'hex')
  return timingSafeEqual(Buffer.from(given, 'hex'), expected)
}

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** Text is kept as one line, like Isocode OS sends it. */
const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

/** The push, or null when anything in it breaks the contract. */
export function parseHomepagePush(rawBody: string): HomepagePush | null {
  let data: unknown
  try {
    data = JSON.parse(rawBody)
  } catch {
    return null
  }
  if (!isPlainObject(data)) return null
  const { siteVersion, publishedAt, homepage } = data
  if (typeof siteVersion !== 'number' || !Number.isSafeInteger(siteVersion) || siteVersion < 1) return null
  if (typeof publishedAt !== 'string' || Number.isNaN(Date.parse(publishedAt))) return null
  if (!isPlainObject(homepage)) return null

  const patch: HomepagePatch = {}
  for (const [group, value] of Object.entries(homepage)) {
    if (!Object.hasOwn(HOMEPAGE_FIELDS, group) || !isPlainObject(value)) return null
    const allowed: readonly string[] = HOMEPAGE_FIELDS[group as Group]
    const fields: Record<string, string> = {}
    for (const [field, text] of Object.entries(value)) {
      if (!allowed.includes(field) || typeof text !== 'string') return null
      const line = oneLine(text)
      // Isocode OS leaves out empty fields; an empty one here would blank the real page
      if (!line || line.length > MAX_FIELD_LENGTH) return null
      fields[field] = line
    }
    if (Object.keys(fields).length > 0) (patch as Record<string, Record<string, string>>)[group] = fields
  }
  return { siteVersion, publishedAt, homepage: patch }
}

/** What a write must never change. Compared before and after every write. */
export type ProtectedParts = {
  hero: { beliefLine: string | null; scrollBeats: unknown[] | null }
  problem: { narrative: unknown[] | null }
  whatWeBuild: { body: unknown[] | null }
  about: { body: unknown[] | null }
}

export function protectedParts(doc: HomepageDoc): ProtectedParts {
  return {
    hero: { beliefLine: doc.hero?.beliefLine ?? null, scrollBeats: doc.hero?.scrollBeats ?? null },
    problem: { narrative: doc.problem?.narrative ?? null },
    whatWeBuild: { body: doc.whatWeBuild?.body ?? null },
    about: { body: doc.about?.body ?? null },
  }
}

const sameParts = (a: ProtectedParts, b: ProtectedParts) => JSON.stringify(a) === JSON.stringify(b)

type Log = (level: 'info' | 'warn' | 'error', event: string, fields?: Record<string, unknown>) => void

/**
 * One call from Isocode OS, start to finish. Answers:
 * 200 saved · 400 bad payload · 401 bad or old signature · 409 the Homepage was
 * never filled in (the page shows copy kept in code, so a write would not show)
 * · 503 ISOCODE_OS_CMS_SECRET unset · 500 something broke here (Isocode OS retries).
 */
export async function handleHomepagePush(input: {
  secret: string | undefined
  timestamp: string | null
  signature: string | null
  rawBody: string
  now: number
  store: HomepageStore
  revalidate: () => void
  log?: Log
}): Promise<PushAnswer> {
  const log = input.log ?? defaultLog
  const secret = input.secret ?? ''
  if (secret.length < MIN_SECRET_LENGTH) {
    if (secret) log('error', 'isocode_os.cms_secret_too_short')
    return { status: 503, body: { ok: false, error: 'not_configured' } }
  }
  if (Buffer.byteLength(input.rawBody, 'utf8') > MAX_BODY_BYTES) return bad()

  const signed = verifyHomepageSignature({
    secret,
    timestamp: input.timestamp,
    signature: input.signature,
    rawBody: input.rawBody,
    now: input.now,
  })
  if (!signed) {
    log('warn', 'isocode_os.homepage_not_accepted')
    return { status: 401, body: { ok: false, error: 'not_accepted' } }
  }

  const push = parseHomepagePush(input.rawBody)
  if (!push) {
    log('warn', 'isocode_os.homepage_bad_payload')
    return bad()
  }
  const fields = Object.entries(push.homepage).flatMap(([g, f]) =>
    Object.keys(f ?? {}).map((k) => `${g}.${k}`),
  )
  const ids = { siteVersion: push.siteVersion, fields: fields.join(',') }

  try {
    const before = await input.store.read()
    if (!before.hero?.beliefLine) {
      log('warn', 'isocode_os.homepage_not_seeded', ids)
      return { status: 409, body: { ok: false, error: 'not_seeded' } }
    }
    if (fields.length === 0) {
      return { status: 200, body: { ok: true, updatedAt: before.updatedAt ?? null } }
    }
    const kept = protectedParts(before)
    const after = await input.store.write(push.homepage)
    if (!sameParts(kept, protectedParts(after))) {
      // A Payload change made a partial write touch more than it was given. Put it back.
      await input.store.restore(kept)
      log('error', 'isocode_os.homepage_write_touched_protected_fields', ids)
      return { status: 500, body: { ok: false, error: 'failed' } }
    }
    // Refreshes / on this instance only; other Cloud Run instances catch up within the
    // page's 5-minute revalidate window
    try {
      input.revalidate()
    } catch {
      // outside a Next request; the page's own revalidate window catches up
    }
    log('info', 'isocode_os.homepage_updated', ids)
    return {
      status: 200,
      body: { ok: true, updatedAt: after.updatedAt ?? new Date(input.now).toISOString() },
    }
  } catch (err) {
    log('error', 'isocode_os.homepage_failed', {
      ...ids,
      error: err instanceof Error ? err.message : String(err),
    })
    return { status: 500, body: { ok: false, error: 'failed' } }
  }
}

/** The Homepage global through Payload's Local API (overrideAccess: the signature is the access check). */
export function payloadHomepageStore(getPayload: () => Promise<Payload>): HomepageStore {
  return {
    read: async () =>
      (await (
        await getPayload()
      ).findGlobal({ slug: 'homepage', depth: 0, overrideAccess: true })) as HomepageDoc,
    write: async (patch) =>
      (await (
        await getPayload()
      ).updateGlobal({
        slug: 'homepage',
        data: patch,
        depth: 0,
        overrideAccess: true,
      })) as HomepageDoc,
    restore: async (parts) => {
      await (
        await getPayload()
      ).updateGlobal({
        slug: 'homepage',
        // the rows go back with their ids, exactly as they were read
        data: parts as never,
        depth: 0,
        overrideAccess: true,
      })
    },
  }
}

const defaultLog: Log = (level, event, fields = {}) => {
  const line = JSON.stringify({
    severity: level === 'info' ? 'INFO' : level === 'warn' ? 'WARNING' : 'ERROR',
    message: event,
    component: 'isocode-os',
    ...fields,
  })
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
}

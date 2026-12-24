import { createHmac } from 'node:crypto'

/**
 * Hand-off of quiz submissions to Isocode OS (app.isocodelabs.com), the team's
 * internal app, where each one becomes a sales lead with an owner. The contract
 * is docs/integrations/website-lead.md in the Isocode OS repo.
 *
 * Requests are signed with the secret both apps share: HMAC-SHA256 over
 * `${timestamp}.${body}`, sent as x-isocode-timestamp / x-isocode-signature
 * (the same shape as src/lib/careers/workspace.ts). Isocode OS refuses anything
 * more than 5 minutes from its clock, so every try is signed afresh. Sending
 * the same submissionId again is harmless: Isocode OS answers as it did the
 * first time and changes nothing.
 *
 * Off until both ISOCODE_OS_URL and WEBSITE_WEBHOOK_SECRET are set. It never
 * throws: the visitor's thank-you never depends on Isocode OS.
 */
export const ISOCODE_OS_LEAD_PATH = '/api/integrations/website/lead'

/** One try waits at most this long. */
export const ATTEMPT_TIMEOUT_MS = 4_000
/** All tries together, so the visitor is never kept waiting long. */
export const TOTAL_BUDGET_MS = 6_000
/** The first try and at most two retries. */
export const MAX_ATTEMPTS = 3
const BACKOFF_MS = [300, 900]
/** No retry starts with less time than this left. */
const MIN_ATTEMPT_MS = 500

/** Isocode OS's limits per field (website-lead.md). Longer text is cut, never refused. */
export const LEAD_LIMITS = {
  company: 160,
  contactName: 120,
  email: 254,
  note: 2_000,
  teamSize: 80,
  currentSite: 200,
  wants: 300,
  feel: 300,
} as const

export type QuizLead = {
  submissionId: string
  company: string
  contactName: string
  email: string
  answers?: {
    teamSize?: string
    currentSite?: string
    wants?: string
    feel?: string
  }
  note?: string
}

/** One quiz answer, as src/app/actions.ts receives it. */
export type QuizAnswerLike = { signalKey?: string; optionLabel?: string; prompt?: string }

/** Answers that have a field of their own on the lead. Every other one goes in the note. */
const FIELD_SIGNALS = ['companySize', 'aspiration', 'taste', 'feeling']

export type SendResult =
  | { status: 'skipped' }
  | { status: 'sent'; attempts: number; leadId?: string; duplicate?: boolean }
  | {
      status: 'failed'
      attempts: number
      /** refused: a final 4xx; gave_up: 429, 5xx or no answer on every try */
      reason: 'refused' | 'gave_up'
      httpStatus?: number
    }

type Env = Record<string, string | undefined>

export type SendDeps = {
  env?: Env
  fetch?: typeof fetch
  now?: () => number
  sleep?: (ms: number) => Promise<void>
}

/** The address and secret, or null while either is missing (then nothing is sent). */
export function isocodeOsConfig(env: Env = process.env): { url: string; secret: string } | null {
  const url = (env.ISOCODE_OS_URL ?? '').trim().replace(/\/+$/, '')
  const secret = env.WEBSITE_WEBHOOK_SECRET ?? ''
  if (!url || !secret) return null
  // https only, so a visitor's name and email never cross the internet in the clear;
  // plain http is accepted for a copy of Isocode OS on the same laptop
  const local = /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(url)
  if (!local && !/^https:\/\/[^/\s]+$/.test(url)) {
    log('warn', 'isocode_os.bad_url', {})
    return null
  }
  if (secret.length < 32) {
    // Isocode OS only accepts secrets of 32 characters or more, so a shorter one is a typo
    log('warn', 'isocode_os.secret_too_short', {})
    return null
  }
  return { url, secret }
}

export function signIsocodeOsRequest(secret: string, timestamp: string, body: string) {
  return createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')
}

const tidy = (s: unknown) => (typeof s === 'string' ? s.replace(/\s+/g, ' ').trim() : '')

/**
 * The visitor's own note (its line breaks kept; Isocode OS tidies it), then the
 * answers without a field of their own, one "question answer" line each. Written
 * by question and not by signalKey, so a question added in the CMS is never lost.
 * The visitor's words come first; an answer that would pass the limit is left out.
 */
function noteFrom(note: string | undefined, answers: QuizAnswerLike[]): string {
  let out = (note ?? '').trim().slice(0, LEAD_LIMITS.note).trim()
  let first = true
  for (const a of answers) {
    const picked = tidy(a.optionLabel)
    if (!picked || FIELD_SIGNALS.includes(a.signalKey ?? '')) continue
    const line = [tidy(a.prompt), picked].filter(Boolean).join(' ')
    const next = first ? `${out ? `${out}\n\n` : ''}From the quiz:\n${line}` : `${out}\n${line}`
    if (next.length > LEAD_LIMITS.note) continue
    out = next
    first = false
  }
  return out
}

/**
 * The quiz submission in Isocode OS's shape. Company falls back to the person's
 * name, never to the email's domain: Isocode OS matches leads on the company, and
 * every gmail.com visitor would otherwise land on one lead. The score is left out.
 */
export function quizLeadFrom(input: {
  submissionId: string
  name: string
  email: string
  company?: string
  note?: string
  answers?: QuizAnswerLike[]
}): QuizLead {
  const label = (key: string) => tidy((input.answers ?? []).find((a) => a.signalKey === key)?.optionLabel)
  const cut = (s: string, max: number) => s.slice(0, max).trim()

  const name = tidy(input.name)
  const answers: NonNullable<QuizLead['answers']> = {}
  const teamSize = cut(label('companySize'), LEAD_LIMITS.teamSize)
  const wants = cut(label('aspiration'), LEAD_LIMITS.wants)
  const feel = cut([label('taste'), label('feeling')].filter(Boolean).join(', '), LEAD_LIMITS.feel)
  if (teamSize) answers.teamSize = teamSize
  if (wants) answers.wants = wants
  if (feel) answers.feel = feel

  const lead: QuizLead = {
    submissionId: input.submissionId,
    company: cut(tidy(input.company) || name, LEAD_LIMITS.company),
    contactName: cut(name, LEAD_LIMITS.contactName),
    email: input.email.trim().slice(0, LEAD_LIMITS.email),
  }
  if (Object.keys(answers).length > 0) lead.answers = answers
  const note = noteFrom(input.note, input.answers ?? [])
  if (note) lead.note = note
  return lead
}

const realSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Retry-After in milliseconds (seconds or an HTTP date), or null. */
function retryAfterMs(value: string | null, now: number): number | null {
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000)
  const at = Date.parse(value)
  return Number.isNaN(at) ? null : Math.max(0, at - now)
}

/**
 * Send one quiz lead, signed. Retries a 429, a 5xx or no answer (same
 * submissionId, fresh timestamp), at most twice and within TOTAL_BUDGET_MS.
 * Never retries a 4xx such as 400: the same body would be refused again.
 */
export async function sendQuizLead(lead: QuizLead, deps: SendDeps = {}): Promise<SendResult> {
  const config = isocodeOsConfig(deps.env ?? process.env)
  if (!config) return { status: 'skipped' }

  const doFetch = deps.fetch ?? fetch
  const now = deps.now ?? Date.now
  const sleep = deps.sleep ?? realSleep
  const body = JSON.stringify(lead)
  const deadline = now() + TOTAL_BUDGET_MS
  const ids = { submissionId: lead.submissionId }

  let lastStatus: number | undefined
  let attempts = 0
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    attempts = attempt
    const timestamp = String(now())
    const timeout = Math.max(1, Math.floor(Math.min(ATTEMPT_TIMEOUT_MS, deadline - now())))
    let wait = BACKOFF_MS[attempt - 1] ?? 0
    try {
      const res = await doFetch(`${config.url}${ISOCODE_OS_LEAD_PATH}`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-isocode-timestamp': timestamp,
          'x-isocode-signature': signIsocodeOsRequest(config.secret, timestamp, body),
        },
        body,
        redirect: 'manual',
        signal: AbortSignal.timeout(timeout),
      })
      lastStatus = res.status
      if (res.ok) {
        const data = (await res.json().catch(() => ({}))) as { leadId?: unknown; duplicate?: unknown }
        log('info', 'isocode_os.lead_sent', { ...ids, attempt, status: res.status })
        return {
          status: 'sent',
          attempts: attempt,
          ...(typeof data.leadId === 'string' ? { leadId: data.leadId } : {}),
          ...(typeof data.duplicate === 'boolean' ? { duplicate: data.duplicate } : {}),
        }
      }
      if (res.status !== 429 && res.status < 500) {
        // 400, 401, 413, a redirect: the same call would be refused again
        log('error', 'isocode_os.lead_refused', { ...ids, attempt, status: res.status })
        return { status: 'failed', attempts: attempt, reason: 'refused', httpStatus: res.status }
      }
      if (res.status === 429) {
        const after = retryAfterMs(res.headers.get('retry-after'), now())
        if (after !== null) wait = Math.max(wait, after)
      }
      log('warn', 'isocode_os.lead_retry', { ...ids, attempt, status: res.status })
    } catch (err) {
      lastStatus = undefined
      const name = err instanceof Error ? err.name : 'Error'
      log('warn', 'isocode_os.lead_retry', { ...ids, attempt, error: name })
    }
    if (attempt === MAX_ATTEMPTS) break
    if (deadline - now() - wait < MIN_ATTEMPT_MS) break
    await sleep(wait)
  }

  log('error', 'isocode_os.lead_gave_up', { ...ids, status: lastStatus ?? null })
  return {
    status: 'failed',
    attempts,
    reason: 'gave_up',
    ...(lastStatus !== undefined ? { httpStatus: lastStatus } : {}),
  }
}

type LogFields = Record<string, string | number | boolean | null | undefined>

/** One JSON line for Cloud Logging. Ids and codes only: never a name, an email or a value. */
function log(level: 'info' | 'warn' | 'error', event: string, fields: LogFields) {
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

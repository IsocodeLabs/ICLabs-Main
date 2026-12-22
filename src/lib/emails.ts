/**
 * The founders' inboxes. This is the only place in the code where they are
 * written; everything else imports from here. No server-only imports, so it is
 * safe in client components.
 *
 * The CMS field site-settings.contactChannels.email holds the same addresses
 * as one comma separated string: read it through parseEmails().
 */
export const FOUNDER_EMAILS: readonly string[] = [
  'aryanmalhotra@isocodelabs.com',
  'devanshmishra@isocodelabs.com',
]

const EMAIL_RE = /^[^\s@,;<>?&]+@[^\s@,;<>?&]+\.[^\s@,;<>?&]{2,}$/

/** "a@x.com, b@x.com" → ['a@x.com', 'b@x.com']. Falls back to the founders if nothing valid is left. */
export function parseEmails(value?: string | null): string[] {
  const valid = (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => EMAIL_RE.test(s))
  return valid.length > 0 ? valid : [...FOUNDER_EMAILS]
}

/**
 * One draft to everyone: the first address in `to`, the rest in `cc`. Never two
 * addresses in `to`, because some Outlook versions reject the comma.
 */
export function foundersMailto(emails: readonly string[] = FOUNDER_EMAILS): string {
  const [to, ...cc] = emails
  return `mailto:${to}${cc.length > 0 ? `?cc=${cc.join(',')}` : ''}`
}

/** For sentences: "a@x.com or b@x.com". */
export function formatEmails(emails: readonly string[] = FOUNDER_EMAILS): string {
  return emails.join(' or ')
}

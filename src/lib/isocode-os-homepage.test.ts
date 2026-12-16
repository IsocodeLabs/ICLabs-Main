import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import {
  handleHomepagePush,
  parseHomepagePush,
  verifyHomepageSignature,
  MAX_SKEW_MS,
  type HomepageDoc,
  type HomepagePatch,
  type HomepageStore,
  type ProtectedParts,
} from './isocode-os-homepage'

const SECRET = 's'.repeat(48)
const NOW = Date.UTC(2026, 11, 16, 8, 32, 0)

const sign = (ts: string, body: string, secret = SECRET) =>
  createHmac('sha256', secret).update(`${ts}.${body}`).digest('hex')

const SEEDED: HomepageDoc = {
  updatedAt: '2026-12-01T00:00:00.000Z',
  hero: {
    beliefLine: 'Software, crafted with perfection.',
    subline: 'Old subline',
    scrollBeats: [{ id: 'b1', text: 'One' }],
  },
  problem: { narrative: [{ id: 'n1', text: 'Para' }] },
  whatWeBuild: { heading: 'Old heading', body: [{ id: 'w1', text: 'Body' }] },
  labsIntro: { heading: 'Labs', body: 'Old labs body' },
  cta: { heading: 'Old cta', body: 'Old cta body', quizLabel: 'Old label' },
  about: { contactHeading: 'Old contact', body: [{ id: 'a1', text: 'About' }] },
}

/** An in-memory Homepage global that merges a patch the way Payload's partial update does. */
function fakeStore(start: HomepageDoc = SEEDED, opts: { wipeArrays?: boolean; fail?: boolean } = {}) {
  let doc: HomepageDoc = structuredClone(start)
  const writes: HomepagePatch[] = []
  const restores: ProtectedParts[] = []
  const store: HomepageStore = {
    read: async () => {
      if (opts.fail) throw new Error('db down')
      return structuredClone(doc)
    },
    write: async (patch) => {
      writes.push(patch)
      const next = structuredClone(doc) as Record<string, Record<string, unknown>>
      for (const [g, fields] of Object.entries(patch)) next[g] = { ...(next[g] ?? {}), ...fields }
      if (opts.wipeArrays) next.hero = { ...next.hero, scrollBeats: [] }
      next.updatedAt = '2026-12-16T08:32:01.000Z' as never
      doc = next as HomepageDoc
      return structuredClone(doc)
    },
    restore: async (parts) => {
      restores.push(parts)
      const next = structuredClone(doc) as Record<string, Record<string, unknown>>
      for (const [g, fields] of Object.entries(parts)) next[g] = { ...(next[g] ?? {}), ...fields }
      doc = next as HomepageDoc
    },
  }
  return { store, writes, restores, doc: () => doc }
}

const BODY = {
  siteVersion: 12,
  publishedAt: '2026-12-16T08:32:00.000Z',
  homepage: {
    hero: { subline: 'Websites and apps that earn trust on sight.' },
    whatWeBuild: { heading: 'What we build' },
    labsIntro: { heading: 'Labs', body: 'Four products, built and run by the same team.' },
    cta: {
      heading: 'Tell us what you’re building.',
      body: 'Five questions, one minute.',
      quizLabel: 'Start a project',
    },
    about: { contactHeading: 'Have a question first?' },
  },
}

async function call(
  body: unknown,
  opts: {
    store?: HomepageStore
    secret?: string
    ts?: string
    sig?: string | null
    signWith?: string
  } = {},
) {
  const rawBody = typeof body === 'string' ? body : JSON.stringify(body)
  const ts = opts.ts ?? String(NOW)
  let revalidated = 0
  const answer = await handleHomepagePush({
    secret: 'secret' in opts ? opts.secret : SECRET,
    timestamp: ts,
    signature: opts.sig === undefined ? sign(ts, rawBody, opts.signWith ?? SECRET) : opts.sig,
    rawBody,
    now: NOW,
    store: opts.store ?? fakeStore().store,
    revalidate: () => {
      revalidated++
    },
    log: () => {},
  })
  return { ...answer, revalidated }
}

test('signature: right secret and fresh timestamp only, compared on the exact bytes', () => {
  const raw = JSON.stringify(BODY)
  const ts = String(NOW)
  const ok = { secret: SECRET, timestamp: ts, signature: sign(ts, raw), rawBody: raw, now: NOW }
  assert.equal(verifyHomepageSignature(ok), true)
  assert.equal(verifyHomepageSignature({ ...ok, signature: `sha256=${sign(ts, raw)}` }), true)
  assert.equal(verifyHomepageSignature({ ...ok, rawBody: raw + ' ' }), false)
  assert.equal(verifyHomepageSignature({ ...ok, signature: sign(ts, raw, 'x'.repeat(48)) }), false)
  assert.equal(verifyHomepageSignature({ ...ok, signature: null }), false)
  assert.equal(verifyHomepageSignature({ ...ok, signature: 'abc' }), false)
  assert.equal(verifyHomepageSignature({ ...ok, timestamp: null }), false)
  assert.equal(verifyHomepageSignature({ ...ok, timestamp: 'soon' }), false)
  const old = String(NOW - MAX_SKEW_MS - 1)
  assert.equal(verifyHomepageSignature({ ...ok, timestamp: old, signature: sign(old, raw) }), false)
  const ahead = String(NOW + MAX_SKEW_MS + 1)
  assert.equal(verifyHomepageSignature({ ...ok, timestamp: ahead, signature: sign(ahead, raw) }), false)
  const edge = String(NOW - MAX_SKEW_MS)
  assert.equal(verifyHomepageSignature({ ...ok, timestamp: edge, signature: sign(edge, raw) }), true)
})

test('503 while ISOCODE_OS_CMS_SECRET is unset or too short, before anything else', async () => {
  const s = fakeStore()
  assert.deepEqual(await call(BODY, { secret: undefined, store: s.store }), {
    status: 503,
    body: { ok: false, error: 'not_configured' },
    revalidated: 0,
  })
  assert.equal((await call(BODY, { secret: 'short', signWith: 'short', store: s.store })).status, 503)
  assert.equal(s.writes.length, 0)
})

test('401 for a wrong or missing signature or an old timestamp, and nothing is written', async () => {
  const s = fakeStore()
  const wrong = await call(BODY, { signWith: 'w'.repeat(48), store: s.store })
  assert.deepEqual(wrong.body, { ok: false, error: 'not_accepted' })
  assert.equal(wrong.status, 401)
  assert.equal((await call(BODY, { sig: null, store: s.store })).status, 401)
  assert.equal((await call(BODY, { ts: String(NOW - 6 * 60_000), store: s.store })).status, 401)
  assert.equal(s.writes.length, 0)
})

test('200: changes only the fields sent, keeps the belief line and every array, and refreshes /', async () => {
  const s = fakeStore()
  const res = await call(
    { siteVersion: 3, publishedAt: '2026-12-16T08:00:00Z', homepage: { hero: { subline: '  New   line ' } } },
    { store: s.store },
  )
  assert.equal(res.status, 200)
  assert.deepEqual(res.body, { ok: true, updatedAt: '2026-12-16T08:32:01.000Z' })
  assert.equal(res.revalidated, 1)
  assert.deepEqual(s.writes, [{ hero: { subline: 'New line' } }])
  const doc = s.doc()
  assert.equal(doc.hero?.subline, 'New line')
  assert.equal(doc.hero?.beliefLine, SEEDED.hero?.beliefLine)
  assert.deepEqual(doc.hero?.scrollBeats, SEEDED.hero?.scrollBeats)
  assert.deepEqual(doc.whatWeBuild, SEEDED.whatWeBuild)
  assert.deepEqual(doc.cta, SEEDED.cta)
})

test('200: the full contract example writes exactly the nine mapped fields', async () => {
  const s = fakeStore()
  const res = await call(BODY, { store: s.store })
  assert.equal(res.status, 200)
  assert.deepEqual(s.writes, [BODY.homepage])
  assert.equal(s.doc().labsIntro?.body, 'Four products, built and run by the same team.')
  assert.equal(s.doc().about?.contactHeading, 'Have a question first?')
  assert.deepEqual(s.doc().about?.body, SEEDED.about?.body)
})

test('400 for anything outside the contract, and nothing is written', async () => {
  const s = fakeStore()
  const cases: unknown[] = [
    'not json',
    '[]',
    { ...BODY, siteVersion: 1.5 },
    { ...BODY, siteVersion: '12' },
    { ...BODY, siteVersion: 0 },
    { ...BODY, publishedAt: 'yesterday' },
    { ...BODY, publishedAt: undefined },
    { ...BODY, homepage: undefined },
    { ...BODY, homepage: [] },
    { ...BODY, homepage: { hero: { beliefLine: 'A new belief' } } },
    { ...BODY, homepage: { hero: { scrollBeats: [{ text: 'x' }] } } },
    { ...BODY, homepage: { whatWeBuild: { body: [{ text: 'x' }] } } },
    { ...BODY, homepage: { labsIntro: { beliefBeat: 'x' } } },
    { ...BODY, homepage: { cta: { hatchLabel: 'x' } } },
    { ...BODY, homepage: { problem: { narrative: [] } } },
    { ...BODY, homepage: { testimonials: {} } },
    { ...BODY, homepage: { hero: 'Subline' } },
    { ...BODY, homepage: { hero: { subline: 42 } } },
    { ...BODY, homepage: { hero: { subline: null } } },
    { ...BODY, homepage: { hero: { subline: '   ' } } },
    { ...BODY, homepage: { hero: { subline: 'x'.repeat(1001) } } },
    '{"siteVersion":1,"publishedAt":"2026-12-16T08:32:00Z","homepage":{"__proto__":{"subline":"x"}}}',
    JSON.stringify({ ...BODY, homepage: { hero: { subline: 'x'.repeat(17_000) } } }),
  ]
  for (const body of cases) {
    const res = await call(body, { store: s.store })
    assert.equal(res.status, 400, `expected 400 for ${JSON.stringify(body)?.slice(0, 80)}`)
    assert.deepEqual(res.body, { ok: false, error: 'bad_payload' })
  }
  assert.equal(s.writes.length, 0)
})

test('409 when the Homepage was never filled in: the page shows code copy, so a write would not show', async () => {
  const s = fakeStore({ ...SEEDED, hero: { ...SEEDED.hero, beliefLine: null } })
  const res = await call(BODY, { store: s.store })
  assert.deepEqual(res.body, { ok: false, error: 'not_seeded' })
  assert.equal(res.status, 409)
  assert.equal(s.writes.length, 0)
})

test('an empty homepage object changes nothing and answers 200', async () => {
  const s = fakeStore()
  const res = await call({ ...BODY, homepage: {} }, { store: s.store })
  assert.deepEqual(res.body, { ok: true, updatedAt: SEEDED.updatedAt })
  assert.equal(s.writes.length, 0)
  assert.equal(res.revalidated, 0)
})

test('a write that touched an array or the belief line is put back and answered 500', async () => {
  const s = fakeStore(SEEDED, { wipeArrays: true })
  const res = await call(BODY, { store: s.store })
  assert.equal(res.status, 500)
  assert.deepEqual(res.body, { ok: false, error: 'failed' })
  assert.equal(s.restores.length, 1)
  assert.deepEqual(s.doc().hero?.scrollBeats, SEEDED.hero?.scrollBeats)
  assert.equal(res.revalidated, 0)
})

test('500 when Payload fails, so Isocode OS tries again later', async () => {
  const res = await call(BODY, { store: fakeStore(SEEDED, { fail: true }).store })
  assert.deepEqual(res.body, { ok: false, error: 'failed' })
  assert.equal(res.status, 500)
})

test('a revalidate that throws outside a Next request does not fail the save', async () => {
  const s = fakeStore()
  const rawBody = JSON.stringify(BODY)
  const ts = String(NOW)
  const res = await handleHomepagePush({
    secret: SECRET,
    timestamp: ts,
    signature: sign(ts, rawBody),
    rawBody,
    now: NOW,
    store: s.store,
    revalidate: () => {
      throw new Error('no request')
    },
    log: () => {},
  })
  assert.equal(res.status, 200)
})

test('parse: tidies each field to one line and drops empty groups', () => {
  const push = parseHomepagePush(
    JSON.stringify({
      siteVersion: 1,
      publishedAt: '2026-12-16T08:32:00.000Z',
      homepage: { cta: { quizLabel: 'Start\n a  project' }, about: {} },
    }),
  )
  assert.deepEqual(push, {
    siteVersion: 1,
    publishedAt: '2026-12-16T08:32:00.000Z',
    homepage: { cta: { quizLabel: 'Start a project' } },
  })
})

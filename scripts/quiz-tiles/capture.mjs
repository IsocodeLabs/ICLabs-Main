/**
 * Renders the quiz tiles (one HTML page each, 800 × 1000) to public/quiz/v2-*.webp.
 *
 *   node scripts/quiz-tiles/capture.mjs              # all eight
 *   node scripts/quiz-tiles/capture.mjs style-bold   # just one
 *
 * Uses your installed Chrome through `npx playwright`, so no browser is added
 * to the project. Needs a network connection (Google Fonts). /quiz/* is cached
 * for a week: after a change that must show at once, bump the v2 prefix here
 * and in seed-data.ts.
 */
import { execFile } from 'node:child_process'
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import sharp from 'sharp'

const run = promisify(execFile)
const here = path.dirname(fileURLToPath(import.meta.url))
const out = path.resolve(here, '../../public/quiz')
const MAX_BYTES = 60 * 1024
const AT_ONCE = 4

const only = process.argv.slice(2)
const names = readdirSync(here)
  .filter((f) => f.endsWith('.html'))
  .map((f) => f.replace('.html', ''))
  .filter((n) => only.length === 0 || only.includes(n))

const tmp = mkdtempSync(path.join(tmpdir(), 'quiz-tiles-'))

async function capture(name) {
  const png = path.join(tmp, `${name}.png`)
  await run('npx', [
    '-y',
    'playwright@1',
    'screenshot',
    '--channel=chrome',
    '--viewport-size=800,1000',
    '--wait-for-timeout=1200',
    pathToFileURL(path.join(here, `${name}.html`)).href,
    png,
  ])
  let quality = 88
  let webp
  do {
    webp = await sharp(png).webp({ quality, effort: 6 }).toBuffer()
    quality -= 6
  } while (webp.length > MAX_BYTES && quality > 40)
  if (webp.length > MAX_BYTES) throw new Error(`${name} is over 60 KB`)
  writeFileSync(path.join(out, `v2-${name}.webp`), webp)
  console.log(`v2-${name}.webp  ${(webp.length / 1024).toFixed(1)} KB`)
}

try {
  const queue = [...names]
  await Promise.all(
    Array.from({ length: AT_ONCE }, async () => {
      for (let name = queue.shift(); name; name = queue.shift()) await capture(name)
    }),
  )
} finally {
  rmSync(tmp, { recursive: true, force: true })
}

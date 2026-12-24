import type { HiringState } from './hiring'

/**
 * Careers share images (LinkedIn / WhatsApp / X previews), 1200×630, the careers
 * desk plate with a headline in the house type. Which one goes out follows the
 * hiring state. The words are part of the picture, so they need two
 * files, and neither names a role: the picture can't follow which ones are open.
 *
 * Next replaces — doesn't merge — a layout's openGraph when a page sets its
 * own, so every careers page that sets openGraph must list this image itself,
 * or the preview goes out with no picture.
 */
const HIRING = {
  url: '/og-careers-hiring.png',
  width: 1200,
  height: 630,
  alt: 'ISOCODELABS Careers. We’re hiring. Remote roles at a small software studio.',
}

const NOT_HIRING = {
  url: '/og-careers-not-hiring.png',
  width: 1200,
  height: 630,
  alt: 'ISOCODELABS Careers. No open roles right now. When that changes, roles will be listed here.',
}

export const careersOgImage = ({ hiring }: Pick<HiringState, 'hiring'>) =>
  hiring ? HIRING : NOT_HIRING

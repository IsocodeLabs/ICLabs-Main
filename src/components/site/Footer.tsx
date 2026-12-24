import Link from 'next/link'
import Image from 'next/image'
import { Section } from '@/components/site/Section'
import { isCareersUrl } from '@/lib/careers/urls'
import styles from './Footer.module.css'
import monogramWhite from '../../../public/assets/brand/il-monogram-white.png'

type FooterProps = {
  beliefLine: string
  navLinks: Array<{ label: string; href: string }>
  legalLinks: Array<{ label: string; href: string }>
  copyright: string
  /** left out while not hiring, and on pages that never show it */
  hiring?: { text: string; label: string; href: string } | null
}

/** Careers is its own site — it opens in a new tab so the studio page stays put. */
const newTabProps = (href: string) =>
  isCareersUrl(href)
    ? { target: '_blank', rel: 'noopener noreferrer' }
    : { rel: 'noreferrer' }

/** Quiet close — the trail resolves here on ink, the belief restated once. */
export function Footer({ beliefLine, navLinks, legalLinks, copyright, hiring }: FooterProps) {
  const year = new Date().getFullYear()
  return (
    <Section reverse flora={false} trail="center" className={styles.footer}>
      <footer className={styles.inner}>
        <div className={styles.brand}>
          <Image src={monogramWhite} alt="" className={styles.mark} sizes="20px" />
          <span className={styles.name}>ISOCODELABS</span>
        </div>
        <p className={styles.belief}>{beliefLine}</p>
        {hiring && (
          <p className={styles.hiring}>
            <span>{hiring.text}</span>
            <a href={hiring.href} {...newTabProps(hiring.href)}>
              {hiring.label}
            </a>
          </p>
        )}
        <ul className={styles.nav}>
          {navLinks.map((l) => (
            <li key={l.href}>
              {l.href.startsWith('http') ? (
                <a href={l.href} {...newTabProps(l.href)}>
                  {l.label}
                </a>
              ) : (
                <Link href={l.href.startsWith('#') ? `/${l.href}` : l.href}>{l.label}</Link>
              )}
            </li>
          ))}
        </ul>
        <div className={styles.legalRow}>
          <span>
            {copyright} {year}
          </span>
          {legalLinks.map((l) => (
            <Link key={l.href} href={l.href}>
              {l.label}
            </Link>
          ))}
        </div>
      </footer>
    </Section>
  )
}

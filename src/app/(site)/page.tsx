import { getSiteContent } from '@/lib/content'
import { WorldBackground } from '@/components/motion/WorldBackground'
import { TrailSpine } from '@/components/motion/TrailSpine'
import { Hero } from '@/components/hero/Hero'
import { Problem } from '@/components/sections/Problem'
import { WhatWeBuild } from '@/components/sections/WhatWeBuild'
import { Labs } from '@/components/sections/Labs'
import { Faq } from '@/components/sections/Faq'
import { CtaQuiz } from '@/components/sections/CtaQuiz'
import { faqContent } from '@/lib/seed-data'
import { About } from '@/components/sections/About'
import { Footer } from '@/components/site/Footer'

// ISR — CMS edits appear within a minute. Same window as the careers pages, so the
// footer's hiring line follows a role change on every instance as fast as they do.
export const revalidate = 60

export default async function HomePage() {
  const content = await getSiteContent()

  return (
    <>
      <WorldBackground />
      <div style={{ position: 'relative' }}>
        <TrailSpine />
        <main>
          {/* the hero paints its own scene; the sky world takes over below it */}
          <div data-trail="center">
            <Hero
              beliefLine={content.hero.beliefLine}
              subline={content.hero.subline}
              scrollBeats={content.hero.scrollBeats}
              primaryCta={content.hero.primaryCta}
            />
          </div>
          <Problem narrative={content.problem.narrative} stats={content.stats} />
          <WhatWeBuild
            heading={content.whatWeBuild.heading}
            body={content.whatWeBuild.body}
            items={content.whatWeBuild.items}
          />
          <Labs
            beliefBeat={content.labs.beliefBeat}
            heading={content.labs.heading}
            body={content.labs.body}
            products={content.labs.products}
          />
          <Faq {...faqContent} contactEmail={content.contact.email} />
          <CtaQuiz
            heading={content.cta.heading}
            body={content.cta.body}
            quizLabel={content.cta.quizLabel}
            hatchLabel={content.cta.hatchLabel}
            contactEmail={content.contact.email}
            stepsLabel={content.cta.stepsLabel}
            steps={content.cta.steps}
          />
          <About
            heading={content.about.heading}
            body={content.about.body}
            teamLine={content.about.teamLine}
            contactHeading={content.about.contactHeading}
            founders={content.founders}
          />
        </main>
        <Footer
          beliefLine={content.footer.beliefLine}
          navLinks={content.footer.navLinks}
          legalLinks={content.footer.legalLinks}
          copyright={content.footer.copyright}
          hiring={content.footer.hiring}
        />
      </div>
    </>
  )
}

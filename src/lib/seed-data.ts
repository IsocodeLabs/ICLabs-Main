import { FOUNDER_EMAILS, formatEmails } from './emails'

/**
 * Canonical site content — transcribed 1:1 from the copy deck (locked/FINAL
 * items only). This is both the CMS seed source and the render fallback when
 * the CMS is empty/unreachable. Never invent copy here.
 */

export const heroContent = {
  beliefLine: 'Software, crafted with perfection.',
  subline: 'Websites and apps that earn trust on sight.',
  // four beats — the hero scroll journey is timed for four; keep it at four
  scrollBeats: [
    'You live inside software all day.',
    'So does every customer who buys from you.',
    'Most of it is forgettable. That’s the whole problem.',
    'We build the other kind.',
  ],
  primaryCta: 'Start a project',
}

export const problemContent = {
  narrative: ['Customers decide whether to trust you before they read a word.'],
}

export const statsContent = [
  {
    value: '50 ms',
    label: 'for a visitor to form a first impression of your brand.',
    source: 'Lindgaard et al.',
    sourceNote: 'Lindgaard et al., 2006 (cited by Google)',
  },
  {
    value: '94%',
    label: 'of first impressions are design-related.',
    source: 'Northumbria Univ.',
    sourceNote: 'Northumbria University (via Forbes)',
  },
  {
    value: '75%',
    label: 'judge a company’s credibility on its website design.',
    source: 'Stanford',
    sourceNote: 'Stanford Web Credibility Research (Fogg)',
  },
]

export const whatWeBuildContent = {
  heading: 'What we build',
  body: [
    'Sites and apps built like products, not templates.',
    'Every moment of buying from you, considered.',
  ],
  items: ['Brand sites', 'Storefronts', 'Customer apps'],
}

export const labsContent = {
  beliefBeat: 'We build our own, too.',
  heading: 'Labs',
  body: 'Four products, built and run by the same team that would build yours.',
  products: [
    {
      name: 'CVBuddy',
      slug: 'cvbuddy',
      blurb: 'The CV tool that ends the formatting nightmare.',
      status: 'live',
      statusLabel: 'Live',
      badge: 'from ISOCODELABS',
      outboundURL: 'https://cvbuddy.isocodelabs.com',
      image: '/assets/labs/labs-cvbuddy.webp',
      order: 1,
    },
    {
      name: 'ClearQuote',
      slug: 'clearquote',
      blurb: 'Smart RFQ handling for manufacturers drowning in quote requests.',
      status: 'funded',
      statusLabel: 'Funded',
      badge: 'from ISOCODELABS',
      outboundURL: 'https://clearquote.dev',
      image: '/assets/labs/labs-clearquote.webp',
      order: 2,
    },
    {
      name: 'LifeTreeOS',
      slug: 'lifetreeos',
      blurb: 'An AI second brain that helps run the company and flags what’s breaking.',
      status: 'deeptech',
      statusLabel: 'Coming soon',
      badge: 'from ISOCODELABS',
      outboundURL: 'https://lifetreeos.isocodelabs.com',
      image: '/assets/labs/labs-lifetreeos.webp',
      order: 3,
    },
    {
      name: 'Meddesk',
      slug: 'meddesk',
      blurb: 'A customisable ERP built for how clinics actually run.',
      status: 'paying',
      statusLabel: 'Coming soon',
      badge: 'from ISOCODELABS',
      outboundURL: 'https://meddesk.isocodelabs.com',
      image: '/assets/labs/labs-meddesk.webp',
      order: 4,
    },
  ],
}

/**
 * "Coming soon" pages — one per product that hasn't launched. Served at
 * <slug>.isocodelabs.com by the host rewrite in src/middleware.ts (and at
 * /coming-soon/<slug> on the main domain). Remove a product from here, and
 * from the middleware list, the day it launches.
 */
export const comingSoonContent: Record<
  string,
  { name: string; tagline: string; body: string; canonical: string }
> = {
  lifetreeos: {
    name: 'LifeTreeOS',
    tagline: 'A second brain for your business.',
    body: 'An AI that helps run the company — and flags what’s breaking before you do. We’re building it carefully, and we won’t release it until it’s right.',
    canonical: 'https://lifetreeos.isocodelabs.com',
  },
  meddesk: {
    name: 'Meddesk',
    tagline: 'The ERP built for how clinics actually run.',
    body: 'A customisable system shaped around your clinic, not the other way round. We’re building it with care, and we’ll open the doors soon.',
    canonical: 'https://meddesk.isocodelabs.com',
  },
}

export const comingSoonCopy = {
  badge: 'Coming soon',
  notifyHeading: 'Get a note when it opens.',
  doneHeading: 'You’re on the list.',
  doneNote: 'One email, when it’s ready. Nothing else.',
  backLabel: '← isocodelabs.com',
}

export const ctaContent = {
  heading: 'Tell us what you’re building.',
  body: 'Seven quick questions, mostly about your business. We reply only if we can do it properly.',
  quizLabel: 'Start a project',
  hatchLabel: 'Or email the founders',
  // what happens after you submit — the promise, in order. The response window
  // (2 working days) is a commitment: change it here and only here.
  stepsLabel: 'What happens next',
  steps: [
    { title: 'We read it', body: 'A person on the team reads every submission.' },
    { title: 'We reply in 2 working days', body: 'If it’s a fit, you hear from us.' },
    { title: 'A call, no pitch', body: 'A conversation about your business, not a script.' },
  ],
}

/**
 * FAQ — the objections a serious buyer has before they write in. Answers are
 * commitments, so keep them true: edit here (code-side, not in the CMS).
 */
export const faqContent = {
  eyebrow: 'Questions',
  heading: 'Before you ask.',
  intro: 'The short answers. For anything else, ask us directly.',
  askLabel: 'Ask the founders',
  items: [
    {
      q: 'What does a project cost?',
      a: 'It depends on scope, so there is no price list. Once we understand your business, you get a clear written estimate before any work begins.',
    },
    {
      q: 'How long does it take?',
      a: 'It depends on the scope. We agree the timeline in writing before we start, and tell you early if anything shifts.',
    },
    {
      q: 'Who owns the code and the design?',
      a: 'You do. Everything we build for you — code, design and content — is yours, handed over at launch.',
    },
    {
      q: 'Who will I actually work with?',
      a: 'The founders and a small team, directly. No account managers, no hand-offs — you talk to the people building it.',
    },
    {
      q: 'What if we disagree on something in the final product?',
      a: 'We make sure it never comes to that. You’re kept informed at every stage — from design to choosing features — so you shape each decision, everyone stays on the same page, and the final product holds no surprises.',
    },
    {
      q: 'Is the information I share kept private?',
      a: 'Yes. We use what you send only to reply to you. No ad tracking, no cookies, nothing sold or shared.',
      link: { label: 'Read the privacy policy', href: '/privacy' },
    },
  ] as Array<{ q: string; a: string; link?: { label: string; href: string } }>,
}

export const aboutContent = {
  heading: 'About',
  body: [
    'Small team. One bar: craft.',
    'We take on only the work we know we can make right — and say so when we can’t.',
  ],
  teamLine: '',
  contactHeading: 'Have a question first?',
  // homepage teaser → links to the full /about page
  moreLink: { label: 'More about the studio', href: '/about' },
}

/**
 * The standalone /about page — a fuller statement than the homepage teaser.
 * Same voice: proof over bragging, craft first. Section framings live here so
 * they're seed-fallback-safe like everything else.
 */
export const aboutPageContent = {
  eyebrow: 'About',
  heading: 'A craftsmanship studio that happens to build software.',
  intro: [
    'Most software is made to function. We make it to be felt — because the difference is the whole business. It’s what makes a first-time visitor trust you, and a returning one stay.',
    'We build public-facing websites and apps the way a hardware company builds a product: every surface considered, every moment of using it intentional. “It works” is the floor we start from, never where we stop.',
    'We’re a small, senior team. One bar holds everything we ship — craft — and it doesn’t move, even when moving it would be cheaper or faster for us.',
    'That bar decides who we work with, too. We take on the work we know we can make right, run our own products to the same standard, and we’re honest when something isn’t for us.',
  ],
  valuesEyebrow: 'What we hold to',
  valuesHeading: 'Five things that don’t bend.',
  foundersEyebrow: 'The people',
  foundersHeading: 'Founders',
  foundersIntro:
    'We started Isocode to build the software we kept wishing existed — held to a standard we couldn’t find anywhere else.',
  contactHeading: 'Talk to our team',
  contactBody: 'Not a sales form — a real inbox a real person reads.',
}

/** The two co-founders (photos in public/assets/about; socials added via CMS). */
export const foundersContent = [
  {
    name: 'Aryan Malhotra',
    title: 'Co-founder',
    photo: '/assets/about/founder-1.jpg',
    eduLine: 'B.Tech, IIT Kharagpur',
    socials: [
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/aryan-malhotra-profile' },
    ] as Array<{ platform: string; url: string }>,
    order: 1,
  },
  {
    name: 'Devansh Mishra',
    title: 'Co-founder',
    photo: '/assets/about/founder-2.webp',
    eduLine: 'B.Tech + M.Tech, IIT Kharagpur',
    socials: [
      { platform: 'linkedin', url: 'https://www.linkedin.com/in/devansh-mishra-673a70261' },
    ] as Array<{ platform: string; url: string }>,
    order: 2,
  },
]

export const valuesContent = [
  {
    title: 'Craftsmanship',
    description: 'Software is art and precision engineering; neither alone is enough.',
    order: 1,
  },
  {
    title: '“It works” is the floor, not the goal',
    description: 'Considered beats functional.',
    order: 2,
  },
  {
    title: 'Care for the human',
    description: 'We build for the person on the other side of the screen, not a “user.”',
    order: 3,
  },
  {
    title: 'We won’t ship generic',
    description: 'Quality is never the variable that moves, even at a cost to us.',
    order: 4,
  },
  {
    title: 'Selectivity',
    description: 'We take the work we can make right, and say so.',
    order: 5,
  },
]

export const valueQuotes = [
  'Software, crafted with perfection.',
  '“It works” is where we start, not where we stop.',
  'Built for the person on the other side of the screen.',
  'Care is a design decision.',
  'Considered beats functional.',
  'The details are the product.',
  'We’d rather make it right than make it fast.',
  'Good software feels like it was made for you — because it was.',
  'Craft isn’t a luxury here. It’s the point.',
  'You live inside software all day. It should deserve you.',
]

export const footerContent = {
  beliefLine: 'Software, crafted with perfection.',
  navLinks: [
    { label: 'Home', href: '#top' },
    { label: 'What We Build', href: '#what-we-build' },
    { label: 'Labs', href: 'https://labs.isocodelabs.com' },
    { label: 'Careers', href: 'https://careers.isocodelabs.com' },
    { label: 'Contact', href: '#contact' },
  ],
  legalLinks: [
    { label: 'Privacy', href: '/privacy' },
    { label: 'Terms', href: '/terms' },
  ],
  copyright: '© Isocode Labs',
  hiring: {
    // hidden while no named role is open or paused (lib/careers/hiring.ts);
    // keep in step with careerRoles below (the open named roles)
    text: 'We’re hiring a Business Growth Intern (Sales), a Product Management Intern and a Software Engineering Intern. Remote.',
    label: 'See open roles →',
    href: 'https://careers.isocodelabs.com',
  },
}

export const contactChannels = {
  // both founders, comma separated (one text field in the CMS); see lib/emails.ts
  email: FOUNDER_EMAILS.join(', '),
  phone: '',
}

export const siteSEO = {
  metaTitle: 'ISOCODELABS — Software, crafted with perfection.',
  metaDescription: 'We craft software for those who deserve perfection.',
}

/**
 * SHORT QUIZ: seven questions, the first five about the visitor's business and
 * the last two about the project. `{company}` is replaced with their business
 * name by QuizFlow. Tiles are matched to CMS options by signalKey + value (see
 * getShortQuiz), so both must stay in step with the CMS.
 *
 * Production reads the quiz from Payload, so editing this alone does not change
 * the live quiz (see scripts/quiz-v2-content.ts).
 */
export const shortQuiz = {
  name: 'Short quiz v2',
  type: 'short' as const,
  entryHeading: 'First, tell us about your business.',
  entryCopy:
    'Seven quick questions, mostly about you. It takes about a minute, and the founders read every answer.',
  closeHeading: 'Thank you. Now we know {company} a little better.',
  closeCopy: 'Where should the founders write to you?',
  questions: [
    {
      order: 1,
      type: 'tap' as const,
      prompt: 'What does {company} do?',
      helperText: 'Pick the closest one.',
      signalKey: 'context',
      options: [
        { label: 'Manufacturing', value: 'manufacturing' },
        { label: 'Retail or online selling', value: 'retail' },
        { label: 'Hotels, food or travel', value: 'hospitality' },
        { label: 'Property or construction', value: 'property' },
        { label: 'Health or education', value: 'health-education' },
        { label: 'Professional services', value: 'services' },
        { label: 'Something else', value: 'other' },
      ],
    },
    {
      order: 2,
      type: 'tap' as const,
      prompt: 'How many people work at {company}?',
      helperText: 'A rough number is fine.',
      signalKey: 'companySize',
      options: [
        { label: '1 to 10', value: '1-10' },
        { label: '11 to 50', value: '11-50' },
        { label: '51 to 200', value: '51-200' },
        { label: 'More than 200', value: '200-plus' },
      ],
    },
    {
      order: 3,
      type: 'tap' as const,
      prompt: 'How do most customers find {company} today?',
      helperText: 'The one that brings the most business.',
      signalKey: 'none',
      options: [
        { label: 'Word of mouth', value: 'word-of-mouth' },
        { label: 'They walk in or already know us', value: 'local' },
        { label: 'Google or social media', value: 'online' },
        { label: 'Dealers, agents or marketplaces', value: 'partners' },
        { label: 'Our own sales team', value: 'sales-team' },
      ],
    },
    {
      order: 4,
      type: 'tap' as const,
      prompt: 'What gets in your way the most right now?',
      helperText: 'Pick the one that costs you the most time or customers.',
      signalKey: 'none',
      options: [
        { label: "People can't find us online", value: 'not-found' },
        { label: "Our website doesn't do us justice", value: 'site-dated' },
        { label: 'People visit, but few get in touch', value: 'few-enquiries' },
        { label: 'Too much runs on calls, WhatsApp and Excel', value: 'manual-work' },
        { label: 'Nothing is broken, we want to grow', value: 'growth' },
      ],
    },
    {
      order: 5,
      type: 'image' as const,
      prompt: 'Which one feels most like {company}?',
      helperText: 'Go with your first instinct.',
      signalKey: 'taste',
      options: [
        { label: 'Bold and striking', value: 'bold', image: '/quiz/v3-style-bold.webp' },
        { label: 'Warm and human', value: 'warm', image: '/quiz/v3-style-warm.webp' },
        { label: 'Minimal and precise', value: 'minimal', image: '/quiz/v3-style-minimal.webp' },
        { label: 'Editorial and rich', value: 'editorial', image: '/quiz/v3-style-editorial.webp' },
      ],
    },
    {
      order: 6,
      type: 'image' as const,
      prompt: 'What should we build for {company} first?',
      helperText: 'You can change your mind later.',
      signalKey: 'aspiration',
      options: [
        { label: 'A website', value: 'website', image: '/quiz/v3-build-website.webp' },
        { label: 'An online store', value: 'store', image: '/quiz/v3-build-store.webp' },
        { label: 'An app for customers', value: 'app', image: '/quiz/v3-build-app.webp' },
        { label: 'A tool for our team', value: 'internal-tool', image: '/quiz/v3-build-tool.webp' },
        { label: 'Not sure yet', value: 'not-sure' },
      ],
    },
    {
      order: 7,
      type: 'tap' as const,
      prompt: 'When would you like it live?',
      helperText: 'Just so we plan honestly.',
      signalKey: 'timeline',
      options: [
        { label: 'Within a month', value: 'under-1-month' },
        { label: 'In 1 to 3 months', value: '1-3-months' },
        { label: 'In 3 to 6 months', value: '3-6-months' },
        { label: 'Just exploring for now', value: 'exploring' },
      ],
    },
  ],
}

const LEGAL_CONTACT = formatEmails()
const LEGAL_UPDATED = 'December 22, 2026'

/**
 * Real legal pages (privacy, terms), plain-white register, indexable.
 *
 * Grounded in the facts we hold today: Isocode Labs operates isocodelabs.com and
 * is not yet incorporated, so there is no registered company name/number or
 * address to cite; contact is the founders' own inboxes; data lives on Google Cloud; the
 * site sets no cookies and runs no analytics; and these policies also cover the
 * job-application data collected on the Careers page. Written to be publishable
 * and human-readable — still worth a lawyer's pass before you rely on them, but
 * no longer a placeholder.
 *
 * Each section body is an array of paragraphs; `bullets` renders as a list.
 * The CMS `pages` collection can override any page by slug (see the route).
 */
export type LegalSection = {
  heading: string
  body?: string[]
  bullets?: string[]
}

export type LegalPage = {
  title: string
  slug: 'privacy' | 'terms'
  description: string
  updated: string
  intro: string[]
  sections: LegalSection[]
}

export const legalPages: LegalPage[] = [
  {
    title: 'Privacy Policy',
    slug: 'privacy',
    description:
      'How Isocode Labs handles the information you share through isocodelabs.com — what we collect, why, where it is stored, and your rights.',
    updated: LEGAL_UPDATED,
    intro: [
      'Isocode Labs (“Isocode”, “we”, “us”) operates isocodelabs.com. This policy explains what personal information we collect through this website, why we collect it, how we look after it, and the choices you have. We keep it deliberately short because we deliberately collect very little.',
      'Isocode Labs is an early-stage studio and is not yet incorporated as a registered company. Until it is, the point of contact for anything in this policy is a real person reachable at the address below.',
    ],
    sections: [
      {
        heading: 'The short version',
        body: [
          'We only collect information you choose to give us — when you send an enquiry, complete the fit questionnaire, or apply for a role. We use it to reply to you and, for applications, to evaluate your candidacy. We do not sell it, we do not use it for advertising, and we do not track you around the web.',
        ],
      },
      {
        heading: 'Information you give us',
        body: ['Depending on how you use the site, this can include:'],
        bullets: [
          'Enquiries & the fit questionnaire: your answers, and the contact details you submit — typically your name, email address, company, and any note you write.',
          'Job applications (Careers page): your name, email address, your answers to the application questions, and the résumé or CV file you upload (PDF).',
          'Correspondence: anything you include when you email us directly.',
        ],
      },
      {
        heading: 'Information we do not collect',
        body: [
          'This website sets no cookies, runs no analytics, and embeds no advertising or third-party tracking pixels. We do not build a profile of your browsing, and we do not fingerprint your device. Our hosting provider may process standard technical information (such as your IP address in server logs) purely to deliver and secure the site; we do not use that information to identify or track you.',
          'To make the next page open faster, the site notes in your browser’s session storage where you arrived from (for example, a link on LinkedIn) and uses that to load the pages you are most likely to open next. This stays on your device, is not sent to us, and is cleared when you close the tab.',
        ],
      },
      {
        heading: 'How we use your information',
        body: ['We use what you send us only to:'],
        bullets: [
          'Understand and respond to your enquiry, and decide whether we are a good fit to work together.',
          'Review and respond to job applications, and contact you about the role you applied for.',
          'Keep a record of our correspondence with you.',
        ],
      },
      {
        heading: 'Legal basis',
        body: [
          'We process this information on the basis of your consent, given when you choose to submit a form, and our legitimate interest in responding to enquiries and running a recruitment process. You can withdraw your consent at any time by contacting us.',
        ],
      },
      {
        heading: 'Where it is stored and who can see it',
        body: [
          'Submissions are stored on Google Cloud Platform infrastructure, which may process and store data on servers located outside your country. Access is limited to the members of Isocode who need it to respond to you or assess your application.',
          'We do not sell, rent, or trade your personal information. We share it with service providers (such as Google Cloud) only to the extent needed to operate the site and store submissions, and we require them to protect it.',
        ],
      },
      {
        heading: 'How long we keep it',
        body: [
          'We keep enquiry and questionnaire submissions for as long as needed to follow up and for a reasonable period afterwards for our records. We keep job applications for the duration of the relevant hiring process and a limited period after, in case a future role fits. You can ask us to delete your information sooner at any time.',
        ],
      },
      {
        heading: 'Your rights',
        body: ['You can ask us to:'],
        bullets: [
          'Tell you what personal information of yours we hold.',
          'Correct information that is wrong or out of date.',
          'Delete your information, or stop using it.',
        ],
      },
      {
        heading: 'Children',
        body: [
          'This website and our services are intended for adults and are not directed at children under 18. We do not knowingly collect information from children.',
        ],
      },
      {
        heading: 'Changes to this policy',
        body: [
          'We may update this policy as Isocode grows — for example, once the business is incorporated, or if we introduce new tools. When we do, we will change the “Last updated” date above. Material changes will be reflected here before they take effect.',
        ],
      },
      {
        heading: 'Contact',
        body: [
          `For any privacy question or request — access, correction, or deletion — email ${LEGAL_CONTACT}. The founders read these themselves.`,
        ],
      },
    ],
  },
  {
    title: 'Terms & Conditions',
    slug: 'terms',
    description:
      'The terms that govern your use of isocodelabs.com — acceptable use, intellectual property, enquiries and applications, and governing law.',
    updated: LEGAL_UPDATED,
    intro: [
      'These terms govern your use of isocodelabs.com. By using this website you agree to them. If you do not agree, please do not use the site.',
      'The site is operated by Isocode Labs (“Isocode”, “we”, “us”), an early-stage studio that is not yet incorporated as a registered company.',
    ],
    sections: [
      {
        heading: 'Using this site',
        body: [
          'You may browse the site and use its forms for their intended purpose — to learn about Isocode, to enquire about working with us, and to apply for roles. You agree not to misuse the site: no attempting to break, overload, probe, or gain unauthorised access to it or its systems; no scraping or automated harvesting; and no submitting content that is unlawful, misleading, or infringes someone else’s rights.',
        ],
      },
      {
        heading: 'Intellectual property',
        body: [
          'The content of this website — its text, design, layout, graphics, and the Isocode name, logo, and product names (including CVBuddy, ClearQuote, LifeTreeOS, and Meddesk) — belongs to Isocode or is used with permission, and is protected by intellectual-property laws. You may not copy, reproduce, or reuse it without our written permission, except for your own personal, non-commercial reference.',
        ],
      },
      {
        heading: 'Enquiries and the fit questionnaire',
        body: [
          'Submitting an enquiry or completing the questionnaire is a request to start a conversation — it is not an offer, a contract, or a guarantee of any kind. We are under no obligation to respond, to take on any project, or to provide any service, and any engagement we do enter into will be governed by a separate written agreement.',
        ],
      },
      {
        heading: 'Job applications',
        body: [
          'Applying for a role does not create an offer of employment or any obligation on our part to interview, respond, or hire. You confirm that the information and documents you submit are accurate and yours to share. How we handle your application data is described in our Privacy Policy.',
        ],
      },
      {
        heading: 'Our own products and external links',
        body: [
          'This site links to products we build and run, and may link to third-party websites. Links to external sites are provided for convenience; we are not responsible for their content, practices, or availability. Use of any Isocode product is governed by that product’s own terms.',
        ],
      },
      {
        heading: 'No warranties',
        body: [
          'This website is provided “as is” and “as available”, without warranties of any kind, whether express or implied. We do not warrant that the site will be uninterrupted, error-free, or free of harmful components, or that any information on it is complete or current.',
        ],
      },
      {
        heading: 'Limitation of liability',
        body: [
          'To the fullest extent permitted by law, Isocode and the people behind it will not be liable for any indirect, incidental, or consequential loss, or any loss of data, profit, or goodwill, arising from your use of — or inability to use — this website. Nothing in these terms excludes any liability that cannot lawfully be excluded.',
        ],
      },
      {
        heading: 'Governing law',
        body: [
          'These terms are governed by the laws of India. Any dispute arising out of or relating to this website or these terms is subject to the exclusive jurisdiction of the courts of Delhi, India.',
        ],
      },
      {
        heading: 'Changes to these terms',
        body: [
          'We may update these terms from time to time — for example, once the business is incorporated. The current version always lives at this address, with the “Last updated” date shown above. Continuing to use the site after a change means you accept the updated terms.',
        ],
      },
      {
        heading: 'Contact',
        body: [`Questions about these terms? Email ${LEGAL_CONTACT}.`],
      },
    ],
  },
]

/* ────────────────────────────────────────────────────────────────────────────
   Careers — the dark "craftsmanship at work" world (v3.4), Oct 2026 hiring
   cycle (v2). Copy is seed-fallback-safe; the CMS wins once roles exist there.
   Public copy states no percentages, targets or conditions for pay, and the
   PM / SDE descriptions stay generic (exact work is discussed in interviews).
   The Business Growth pay line stays in full here and on the role page; only
   the role card shows a short form (cardPayLine in lib/careers/content.ts).
   ──────────────────────────────────────────────────────────────────────────── */

export const careersContent = {
  eyebrow: 'Careers',
  heading: 'Join Isocode.',
  pitch:
    'Isocode is a small software studio. We are hiring remote interns in business growth, product and engineering.',
  metaDescription:
    'Isocode is hiring remote interns in business growth, product, and engineering, plus an always open application.',
  /** used instead while the open application is closed */
  metaDescriptionNamedOnly:
    'Isocode is hiring remote interns in business growth, product, and engineering.',
  barEyebrow: 'Hiring',
  barHeading: 'What we look for.',
  barBody: [
    'We hire few people and hold a high standard. You will own your work from the first week.',
  ],
  barPoints: [
    { title: 'Proof of work', body: 'Show us something you built, designed or sold.' },
    { title: 'Ownership', body: 'You own outcomes end to end.' },
    { title: 'Remote', body: 'Work from anywhere. Roles are six months.' },
  ],
  rolesEyebrow: 'Hiring',
  rolesHeading: 'Open roles',
  rolesNote: 'All roles are remote six-month internships.',
  openEyebrow: 'Open application',
  openHeading: 'Role not listed?',
  openBody: 'Tell us what you are good at. A founder reads every application.',
  openCta: 'Send an open application →',
  formEyebrow: 'Application',
  formHeading: 'Apply',
  formIntro: 'Round 1 is your CV and a few basic details.',
  successMessage: 'Application received. If you are shortlisted, we will email you the next steps.',
  backLabel: '← isocodelabs.com',
}

/**
 * Replaces the matching lines above while no named role is open or paused. The
 * open roles section, and its note, are hidden then. Applied by careersCopy()
 * in lib/careers/content.ts.
 */
export const careersNotHiring = {
  heading: 'We’re not hiring right now.',
  pitch: 'When that changes, roles will be listed here.',
  metaDescription:
    'Isocode is not hiring right now. When that changes, open roles will be listed on this page.',
  barEyebrow: 'How we hire',
  remotePoint: { title: 'Remote', body: 'Work from anywhere.' },
}

export type RoleKind = 'growth' | 'pm' | 'sde' | 'open'
export type RoleStatus = 'open' | 'paused' | 'closed' | 'archived'

export type CareerRoleSeed = {
  title: string
  slug: string
  roleKey: string
  order: number
  status: RoleStatus
  roleKind: RoleKind
  type: 'intern' | 'fullTime' | 'contract'
  dept: string
  location: string
  duration: string
  payLine: string
  baseSalaryMonthlyINR: number | null
  blurb: string
  about: string
  responsibilities: string[]
  lookingFor: string[]
  stack: string[]
  compensation: string
  footnote: string
  hiringProcess: { title: string; description: string }[]
  datePosted: string
  validThrough: string | null
  applicationCap: number | null
}

const CYCLE_POSTED = '2026-10-13T12:00:00.000Z' // midday UTC so no timezone shifts the day

export const careerRoles: CareerRoleSeed[] = [
  {
    title: 'Business Growth Intern (Sales)',
    slug: 'business-growth-intern',
    roleKey: 'business-growth-intern',
    order: 1,
    status: 'open',
    roleKind: 'growth',
    type: 'intern',
    dept: 'Growth',
    location: 'Remote',
    duration: '6 months',
    payLine: 'Up to ₹1,00,000 per month + uncapped commissions',
    baseSalaryMonthlyINR: null,
    blurb: 'Help Isocode find and win new business.',
    about:
      'You will help Isocode grow by finding the right businesses and building relationships with them, working closely with the founders. The exact scope of the work is discussed during the interviews.',
    responsibilities: [
      'Find businesses that could benefit from what we build',
      'Start and lead conversations with decision makers',
      'Keep a clear, organised pipeline',
      'Work closely with the founders',
    ],
    lookingFor: [
      'Confidence in conversation, in writing and on calls',
      'A good understanding of software products',
      'Discipline in follow-ups and an organised way of working',
      'Bonus: you have sold, pitched or launched something before',
    ],
    stack: [],
    compensation:
      '₹1,00,000 per month on reaching a monthly minimum target, plus an uncapped 20% commission on everything beyond that target.',
    footnote: '',
    hiringProcess: [
      { title: 'Apply', description: 'Your CV and a few basic details' },
      { title: 'Written round', description: 'Shortlisted candidates receive it by email' },
      { title: 'Interview', description: '' },
      { title: 'Founder interview', description: '' },
    ],
    datePosted: CYCLE_POSTED,
    validThrough: null,
    applicationCap: null,
  },
  {
    title: 'Product Management Intern',
    slug: 'product-manager-intern',
    roleKey: 'product-manager-intern',
    order: 2,
    status: 'open',
    roleKind: 'pm',
    type: 'intern',
    dept: 'Product',
    location: 'Remote',
    duration: '6 months',
    payLine: '₹50,000/month',
    baseSalaryMonthlyINR: 50000,
    blurb: 'Help shape what we build and how it gets built.',
    about:
      'You will work with the founders and our engineers to shape products, from the first idea to delivery. The exact scope of the work is discussed during the interviews.',
    responsibilities: [
      'Turn ideas and requirements into clear product direction',
      'Write specs and create mockups',
      'Set priorities and keep work moving on schedule',
      'Work closely with engineering and the founders',
    ],
    lookingFor: [
      'You understand software deeply enough to write a spec an engineer can build from without guessing',
      'You can turn a messy request into a clear scope, and say no to the rest',
      'You can produce clean mockups (Figma or similar)',
      'You write clearly and keep many threads organised',
    ],
    stack: [],
    compensation: '₹50,000 per month, fixed.',
    footnote: 'Start dates are confirmed at the offer stage.',
    hiringProcess: [
      { title: 'Apply', description: 'Your CV and a few basic details' },
      {
        title: 'Case assignment',
        description: 'A short PRD and mockup task, sent by email to shortlisted candidates',
      },
      { title: 'Interview', description: '' },
      { title: 'Founder interview', description: '' },
    ],
    datePosted: CYCLE_POSTED,
    validThrough: null,
    applicationCap: null,
  },
  {
    title: 'Software Engineering Intern',
    slug: 'software-engineering-intern',
    roleKey: 'swe-intern', // pre-v2 key — existing applications are filed under it
    order: 3,
    status: 'open',
    roleKind: 'sde',
    type: 'intern',
    dept: 'Engineering',
    location: 'Remote',
    duration: '6 months',
    payLine: '₹50,000/month',
    baseSalaryMonthlyINR: 50000,
    blurb: 'Build and ship software end to end. Every pull request is reviewed.',
    about:
      'You will build and ship software end to end, from the first screen to production, and own what you ship. The exact scope of the work is discussed during the interviews.',
    responsibilities: [
      'Build features end to end: frontend, backend and deployment',
      'Work from clear specs, alongside product and the founders',
      'Ship to production and own what you ship',
    ],
    lookingFor: [
      'Things you have actually built and shipped, with links',
      'Clean, readable code and good judgement about trade offs',
      'You use AI tools well and still understand every line you ship',
    ],
    stack: ['Next.js', 'React', 'TypeScript', 'Node.js', 'Python', 'FastAPI', 'AWS', 'Docker'],
    compensation: '₹50,000 per month, fixed.',
    footnote: 'Start dates are confirmed at the offer stage.',
    hiringProcess: [
      { title: 'Apply', description: 'Send us your CV' },
      { title: 'Technical interview', description: '' },
      {
        title: 'Build test',
        description: 'Build a small piece of software in a fixed time window, AI tools allowed',
      },
      { title: 'HR interview', description: '' },
    ],
    datePosted: CYCLE_POSTED,
    validThrough: null,
    applicationCap: null,
  },
  {
    title: 'Open application',
    slug: 'open-application',
    roleKey: 'open', // pre-v2 key
    order: 99,
    status: 'open',
    roleKind: 'open',
    type: 'fullTime',
    dept: 'Any',
    location: 'Remote',
    duration: '',
    payLine: '',
    baseSalaryMonthlyINR: null,
    blurb: 'Tell us what you are good at. A founder reads every application.',
    about: '',
    responsibilities: [],
    lookingFor: [],
    stack: [],
    compensation: '',
    footnote: '',
    hiringProcess: [],
    datePosted: CYCLE_POSTED,
    validThrough: null,
    applicationCap: null,
  },
]

/** Pre-v2 roles the migration archives (never deletes). */
export const archivedRoleKeys = ['sales-exec', 'design-intern']
/** v1-PRD roles, archived if they were ever created. Matched by roleKey or slug. */
export const archivedV1RoleKeys = [
  'business-development-product-manager-intern',
  'bd-pm-intern',
  'bdpm-intern',
]

/** Intro line above the form — still CMS-editable via the Application Form global. */
export const applicationForm = {
  intro: 'Everything here stays private — read only by the founders, never sold or shared.',
}

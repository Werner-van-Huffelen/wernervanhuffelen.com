/* The CV's content. Everything the document says lives here; cv.css and build.mjs
   only set it. Tailored for Source (sourceag.com): operators whose work happens in
   the greenhouse, an assistant growers hand control to step by step, one product
   across phone and desktop, and patterns engineers and coding agents build from. */

export const meta = {
  title: 'Werner van Huffelen · Product Designer · CV',
  kicker: 'Curriculum vitae / 2026',
  first: 'Werner',
  last: 'van Huffelen',
  role: 'Product designer & design engineer · Berlin · Open to relocate to the Netherlands',
  ticks: ['Zero', 'Sketched', 'Prototyped', 'Tested', 'Shipped'],
};

export const details = [
  { k: 'Based', v: 'Berlin, Germany' },
  { k: 'Email', v: 'hello@wernervanhuffelen.com', href: 'mailto:hello@wernervanhuffelen.com' },
  { k: 'Website', v: 'wernervanhuffelen.com', href: 'https://www.wernervanhuffelen.com/' },
  { k: 'Originally from', v: 'The Netherlands' },
];

export const work = [
  { k: 'GALVANY OS', v: 'wernervanhuffelen.com/galvany', href: 'https://www.wernervanhuffelen.com/galvany' },
  { k: 'Juno', v: 'junoknows.design', href: 'https://junoknows.design' },
];

export const about = [
  `I’m Werner, a hands-on product designer from the Netherlands, based in Berlin. For more than 11 years I’ve designed and built B2B SaaS for people whose real work happens away from a desk: sellers in the field, detailed planners, installer managers, lab scientists.`,
  `Today I focus on agentic products, where an agent takes the deterministic work and a person keeps the decision. At GALVANY I designed that handover, and learned that people give a tool control only once it has earned it.`,
  `I run my own research, own the design system, and prototype straight into the codebase with Claude Code, so what the team reviews and people test is the thing itself. Dutch is my first language.`,
];

export const skills = [
  'Agentic UX', 'Design systems',
  'Human-in-the-loop', 'Design engineering',
  'Prototyping in code', 'User research',
  'Usability testing', 'Customer discovery',
  'Interaction design', 'UX design',
  'UI design', 'Mobile design',
  'Product strategy', 'Stakeholder management',
];

export const tools = [
  'Claude Code', 'Figma',
  'Next.js', 'React',
  'TypeScript', 'Tailwind',
  'Vercel', 'Framer',
  'Webflow', 'Jira',
];

export const experience = [
  {
    role: 'Lead Product Designer',
    org: 'GALVANY', tag: 'Climate tech · Energy', when: 'March 2026 – now',
    bullets: [
      `First designer at GALVANY: I own every design decision, web and app. Set up the design department, hired and mentor a senior designer, and run discovery and prioritisation with the PM.`,
      `Designed the agentic pre-check in GALVANY OS: an agent checks every signed offer, a reviewer signs it off. Research showed reviewers would not give AI full authority, so a person keeps the decision and takes each finding over with one click. A check went from 10–15 minutes to 1–2.`,
      `Designed one product across a phone in the field and a desktop at the office: the mobile-first Sales Portal for partners, GALVANY OS for the teams inside. Offers built from options instead of written by hand cut first-review rejections from 30–40% to 20–25%.`,
      `Ran 15–20 interviews and usability tests across the company — sellers, detailed planners, operations, installer managers — two rounds each. People stopped working around the tool, and detailed planning went from 2 hours to about 30 minutes.`,
      `Built the design system as a coded component library and wrote the patterns down, so four engineers and their coding agents build from one vocabulary.`,
      `Design straight into the code with Claude Code: the clickable prototype on seeded data is the spec the team builds from, with no handover.`,
    ],
  },
  {
    role: 'Staff Product Designer',
    org: 'ClimatePartner GmbH', tag: 'Climate tech', when: 'January 2025 – February 2026',
    bullets: [
      `Led the end-to-end design of two carbon accounting SaaS products, built for expert users working through complex, data-heavy calculations.`,
      `Designed the Product Carbon Footprint calculator from zero to one, cutting a calculation from weeks to hours.`,
      `Ran customer interviews and research in a new, technical domain, and presented the design vision and its outcomes to board members.`,
      `Mentored designers on complex interfaces for mobile and web, and matured the design practice across the cohort.`,
    ],
  },
  {
    role: 'Lead (Founding) Product Designer',
    org: 'Affinidi', tag: 'Data security', when: 'August 2020 – December 2023',
    bullets: [
      `Founding designer: built the design practice and the products from scratch in a highly technical data security domain.`,
      `Built the design system and got it used: three product teams and four white-label credential applications on one vocabulary, taking design-to-dev handover from weeks to days.`,
      `Designed for mobile, web and the developer console as one product, and established the brand identity and guidelines across all of them.`,
      `Established and mentored a team of 4 designers; led stakeholder interviews and user research to inform and validate concepts.`,
    ],
  },
  {
    role: 'Senior Experience Designer',
    org: 'BCG Digital Ventures', tag: 'Venture building', when: 'November 2015 – August 2020',
    sub: 'Strategic Designer → Experience Designer → Senior Experience Designer',
    bullets: [
      `Designed LabTwin, a voice assistant for lab scientists: software used hands-busy, at the bench, between jobs.`,
      `Designed and launched multiple ventures and products, heycar and GoodWorker among them, in multidisciplinary teams.`,
      `Guided user research and testing, and facilitated decision workshops with clients and stakeholders.`,
      `Led entry-level experience designers and defined product design strategies within the ventures.`,
    ],
  },
];

export const education = [
  { k: 'IDEO U', v: 'Designing Strategy', y: '2022' },
  { k: 'Delft University of Technology', v: 'M.Sc. Strategic Product Design', y: '2012 – 2015' },
  { k: 'Delft University of Technology', v: 'M.Sc. Retail Design', y: '2012 – 2015' },
  { k: 'Delft University of Technology', v: 'B.Sc. Industrial Design', y: '2006 – 2012' },
];

export const languages = ['Dutch (native)', 'English (C2)', 'German (C1)'];

export const outside = `Playing games, snowboarding, and both listening to and playing electronic music.`;

export const contact = {
  lead: 'Got an idea that needs building? Or just want to',
  lead2: 'argue about design systems?',
  bold: 'Either works.',
};

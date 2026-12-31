import type { ReferenceExample } from '../types/brief';

export const HERO_PREVIEW_REQUEST = {
  sender: 'Elena Vance · Operations Lead, Northbound Goods',
  channel: 'Email Intake · Reference Example',
  rawText:
    'We need a clean customer portal where buyers can track shipments and update billing details. Ideally something fast and intuitive that integrates with our current inventory setup before next quarter.',
  highlightedSpans: [
    { text: 'customer portal', category: 'confirmed' as const },
    { text: 'track shipments', category: 'confirmed' as const },
    { text: 'update billing details', category: 'confirmed' as const },
    { text: 'fast and intuitive', category: 'unclear' as const },
    { text: 'our current inventory setup', category: 'unclear' as const },
    { text: 'before next quarter', category: 'missing' as const },
  ],
  items: [
    {
      id: 'hero-1',
      category: 'confirmed' as const,
      title: 'Customer portal with shipment tracking',
      evidence: '"customer portal where buyers can track shipments"',
      note: 'Core user-facing module explicitly requested.',
    },
    {
      id: 'hero-2',
      category: 'confirmed' as const,
      title: 'Self-service billing management',
      evidence: '"update billing details"',
      note: 'Requires account authentication and payment profile view.',
    },
    {
      id: 'hero-3',
      category: 'unclear' as const,
      title: 'Inventory system integration boundary',
      evidence: '"integrates with our current inventory setup"',
      note: 'Unspecified vendor, API availability, or sync frequency.',
    },
    {
      id: 'hero-4',
      category: 'unclear' as const,
      title: 'Performance and UX expectations',
      evidence: '"fast and intuitive"',
      note: 'Subjective quality phrase without latency or flow benchmarks.',
    },
    {
      id: 'hero-5',
      category: 'missing' as const,
      title: 'Authentication method & role permissions',
      evidence: 'Not mentioned in request',
      note: 'Unclear whether buyers use SSO, magic links, or multi-seat access.',
    },
    {
      id: 'hero-6',
      category: 'missing' as const,
      title: 'Exact delivery date & carrier data source',
      evidence: '"before next quarter" (no date)',
      note: 'Missing hard launch deadline and shipment tracking API provider.',
    },
  ],
};

export const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Paste a client request',
    description:
      'Bring in raw project messages from email threads, discovery call notes, chat messages, or RFP paragraphs without reformatting them first.',
    previewTitle: 'Raw Client Intake',
    previewBody:
      '"Hey team — we want to rebuild our clinic booking website so patients feel confident booking online. Needs to work smoothly on phones and connect with our calendar."',
    previewMeta: 'Unstructured intake · 32 words',
  },
  {
    number: '02',
    title: 'Extract project requirements',
    description:
      'Identify every functional deliverable, constraint, stakeholder expectation, and implied dependency tucked inside conversational prose.',
    previewTitle: 'Extracted Requirement Statements',
    previewBody:
      '1. Rebuild clinic booking website · 2. Online patient booking flow · 3. Mobile responsiveness · 4. Calendar system connection · 5. Trust-oriented visual redesign',
    previewMeta: '5 discrete statements isolated',
  },
  {
    number: '03',
    title: 'Classify requirements',
    description:
      'Separate what is verified from what needs definition: Confirmed deliverables, Unclear or subjective phrasing, and Missing technical or schedule decisions.',
    previewTitle: 'Three-Tier Classification',
    previewBody:
      'Confirmed: Clinic booking website, mobile support · Unclear: "feel confident", "our calendar" (provider unnamed) · Missing: HIPAA/privacy scope, launch date, payment policy',
    previewMeta: 'Confirmed / Unclear / Missing',
  },
  {
    number: '04',
    title: 'Generate clarification questions',
    description:
      'Turn each unclear phrase and missing decision into direct, non-technical questions your client can answer in minutes before quoting or coding.',
    previewTitle: 'Client Clarification Queue',
    previewBody:
      'Q1. Which calendar platform does your clinic currently use (e.g., Google Calendar, Jane, SimplePractice)? · Q2. Do patients pay or upload insurance details during booking?',
    previewMeta: 'Ready to copy for client review',
  },
  {
    number: '05',
    title: 'Create an editable brief',
    description:
      'Assemble verified scope, open decisions, and delivery boundaries into a structured project brief your team and client can refine together.',
    previewTitle: 'Structured Project Brief',
    previewBody:
      'Deliverable: Mobile-first clinic booking website. Confirmed Scope: Online scheduling flow. Pending Decisions: Calendar API provider, intake form fields, target launch week.',
    previewMeta: 'Editable document · Markdown export',
  },
];

export const CORE_FEATURES = [
  {
    id: 'extraction',
    title: 'AI Requirement Extraction',
    summary:
      'Parse unstructured client emails, call summaries, and messages into discrete, reviewable requirement statements instead of dense paragraphs.',
    artifactLabel: 'Input to Requirement Units',
    artifactContent:
      'Breaks multi-topic client paragraphs into individual functional, design, integration, and operational statements.',
    span: 'lg:col-span-2',
  },
  {
    id: 'classification',
    title: 'Confirmed / Unclear / Missing Classification',
    summary:
      'Categorize every detail by readiness so teams never treat an assumption as an approved specification.',
    artifactLabel: 'Readiness Triage',
    artifactContent:
      'Confirmed = Ready to scope · Unclear = Needs definition · Missing = Absent decision',
    span: 'lg:col-span-1',
  },
  {
    id: 'evidence',
    title: 'Evidence-Linked Findings',
    summary:
      'Trace every extracted requirement and flagged gap directly back to the exact sentence or phrase in the original client message.',
    artifactLabel: 'Source Traceability',
    artifactContent:
      'Every finding retains its verbatim quote so project leads can verify context in seconds.',
    span: 'lg:col-span-1',
  },
  {
    id: 'ambiguity',
    title: 'Ambiguity Detection',
    summary:
      'Spot subjective adjectives and loaded phrases like "modern", "quickly", "scalable", or "seamless" that mean different things to different stakeholders.',
    artifactLabel: 'Subjective Phrase Flagging',
    artifactContent:
      'Surfaces vague terms alongside concrete interpretation paths before design or code starts.',
    span: 'lg:col-span-1',
  },
  {
    id: 'missing',
    title: 'Missing Information Analysis',
    summary:
      'Detect silent gaps clients rarely mention upfront: deadlines, budget ranges, user roles, content ownership, hosting, and third-party APIs.',
    artifactLabel: 'Gap Checklist',
    artifactContent:
      'Highlights unstated constraints that commonly cause mid-sprint scope revisions.',
    span: 'lg:col-span-1',
  },
  {
    id: 'questions',
    title: 'Client Question Generation',
    summary:
      'Produce clear, client-friendly clarification questions mapped directly to each unclear or missing requirement—ready to send before kickoff.',
    artifactLabel: 'Discovery Follow-Up',
    artifactContent:
      'Converts technical gaps into concise questions clients can answer without jargon.',
    span: 'lg:col-span-1',
  },
  {
    id: 'brief',
    title: 'Editable Project Brief',
    summary:
      'Compile confirmed requirements, pending decisions, and agreed boundaries into a living project brief you can refine, share, and lock with stakeholders.',
    artifactLabel: 'Sign-Off Document',
    artifactContent:
      'Structured brief with editable scope, open questions, and timeline sections.',
    span: 'lg:col-span-2',
  },
];

export const TARGET_USERS = [
  {
    id: 'freelancers',
    audience: 'Freelancers',
    headline: 'Protect fixed-price proposals from unspoken expectations.',
    description:
      'Independent designers and developers rarely have a dedicated project manager. BriefReady helps turn casual client messages into clear scope boundaries and targeted discovery questions before you send a quote.',
    keyBenefit: 'Clarify deliverables, revision limits, and missing assets prior to contract sign-off.',
  },
  {
    id: 'dev-teams',
    audience: 'Development Teams',
    headline: 'Eliminate mid-sprint blockers caused by missing technical decisions.',
    description:
      'Engineering teams lose velocity when tickets begin with vague stakeholder requests. Surface missing API details, authentication rules, and edge cases while requirements are still in planning.',
    keyBenefit: 'Hand off verified specifications with explicit open-decision owners.',
  },
  {
    id: 'agencies',
    audience: 'Digital Agencies',
    headline: 'Standardize client intake across account managers and delivery leads.',
    description:
      'Align sales handoffs with production reality. Every client brief enters delivery with consistent classification, evidence quotes from discovery calls, and a documented trail of unresolved questions.',
    keyBenefit: 'Prevent scope disagreements between client services and engineering.',
  },
];

export const REFERENCE_EXAMPLES: ReferenceExample[] = [
  {
    id: 'modern-website',
    label: 'Short Ambiguous Request',
    audience: 'Freelancer / Studio Intake',
    sourceChannel: 'Introductory Client Message',
    rawRequest: 'Build a modern website quickly.',
    requirements: [
      {
        id: 'mw-1',
        category: 'confirmed',
        title: 'Website',
        detail: 'The primary deliverable is a web-based site rather than a native mobile app or internal desktop tool.',
        evidenceQuote: '"Build a ... website"',
        impactArea: 'Core Deliverable',
      },
      {
        id: 'mw-2',
        category: 'unclear',
        title: 'Modern',
        detail:
          'Subjective aesthetic and functional descriptor. Could mean editorial minimalism, motion-rich product showcase, dark mode, or simply a mobile-responsive layout.',
        evidenceQuote: '"modern"',
        impactArea: 'Design & UX Direction',
      },
      {
        id: 'mw-3',
        category: 'unclear',
        title: 'Quickly',
        detail:
          'Relative urgency with no concrete calendar window. "Quickly" might mean 5 days to one client and 6 weeks to another.',
        evidenceQuote: '"quickly"',
        impactArea: 'Delivery Pace',
      },
      {
        id: 'mw-4',
        category: 'missing',
        title: 'Deadline',
        detail: 'No target launch date, milestone review schedule, or external event driving the timeline.',
        impactArea: 'Project Schedule',
      },
      {
        id: 'mw-5',
        category: 'missing',
        title: 'Pages, content & purpose',
        detail: 'No mention of page count, business goal (lead capture, e-commerce, portfolio), copywriting ownership, or brand assets.',
        impactArea: 'Information Architecture',
      },
      {
        id: 'mw-6',
        category: 'missing',
        title: 'Budget & hosting ownership',
        detail: 'No budget range, CMS preference, or domain/hosting responsibilities defined.',
        impactArea: 'Commercial & Technical',
      },
    ],
    ambiguousStatements: [
      {
        id: 'mw-amb-1',
        phrase: '"modern"',
        reason: 'Lacks visual references, layout complexity, or interaction expectations.',
        interpretationOptions: [
          'Clean multi-page marketing site with standard sections',
          'Interactive product showcase with custom animations',
          'CMS-driven editorial site with blog and search',
        ],
      },
      {
        id: 'mw-amb-2',
        phrase: '"quickly"',
        reason: 'Urgency without a calendar date creates mismatched expectations on turnaround.',
        interpretationOptions: [
          'Immediate 1-week sprint with template architecture',
          'Standard 3–4 week custom design and build',
        ],
      },
    ],
    questions: [
      {
        id: 'mw-q1',
        question: 'What is your target launch date, and is it tied to a specific event or campaign?',
        relatedTo: 'Missing: Deadline',
        targetCategory: 'missing',
      },
      {
        id: 'mw-q2',
        question: 'Can you share 2–3 websites whose visual style and structure match what you mean by "modern"?',
        relatedTo: 'Unclear: Modern',
        targetCategory: 'unclear',
      },
      {
        id: 'mw-q3',
        question: 'What primary action should visitors take on the website (e.g., book a call, purchase, request a quote)?',
        relatedTo: 'Missing: Pages, content & purpose',
        targetCategory: 'missing',
      },
      {
        id: 'mw-q4',
        question: 'Will your team provide final copy, brand guidelines, and imagery, or should content creation be scoped?',
        relatedTo: 'Missing: Content ownership',
        targetCategory: 'missing',
      },
    ],
    brief: {
      projectTitle: 'Website Design & Development Brief (Draft)',
      summary:
        'Client requested a new website delivered on an accelerated timeline. Core deliverable type is confirmed, while visual direction, page scope, and exact launch date require sign-off before estimating.',
      confirmedScope: '- Deliverable: Public-facing website (confirmed)\n- Responsive behavior across desktop and mobile viewports (assumed baseline pending confirmation)',
      openDecisions:
        '- Define "modern" aesthetic using 2–3 approved reference sites\n- Confirm required page list and primary conversion goal\n- Confirm CMS editing needs and content preparation owner',
      timelineAndConstraints:
        '- Client requested delivery "quickly" — exact launch deadline is currently missing.\n- Budget band and hosting environment to be confirmed prior to kickoff.',
      nextSteps:
        'Send the 4 clarification questions above to the client and lock responses before issuing a fixed timeline or proposal.',
    },
  },
  {
    id: 'client-portal',
    label: 'Consulting Client Portal',
    audience: 'Digital Agency Intake',
    sourceChannel: 'Discovery Call Summary',
    rawRequest:
      'Our consulting partners want a secure client portal where clients can log in, download monthly reports, and message their advisor. It needs to match our brand and launch ahead of our annual summit.',
    requirements: [
      {
        id: 'cp-1',
        category: 'confirmed',
        title: 'Authenticated client portal',
        detail: 'Requires gated login for external clients to access private account resources.',
        evidenceQuote: '"secure client portal where clients can log in"',
        impactArea: 'Core Platform',
      },
      {
        id: 'cp-2',
        category: 'confirmed',
        title: 'Monthly report repository',
        detail: 'Clients must be able to view and download monthly reporting documents.',
        evidenceQuote: '"download monthly reports"',
        impactArea: 'Document Delivery',
      },
      {
        id: 'cp-3',
        category: 'confirmed',
        title: 'Client-to-advisor messaging',
        detail: 'Communication channel connecting logged-in clients with assigned advisors.',
        evidenceQuote: '"message their advisor"',
        impactArea: 'Messaging Feature',
      },
      {
        id: 'cp-4',
        category: 'unclear',
        title: 'Messaging architecture expectations',
        detail: '"Message their advisor" could mean a simple contact form routed to email or real-time threaded chat with read receipts.',
        evidenceQuote: '"message their advisor"',
        impactArea: 'Feature Complexity',
      },
      {
        id: 'cp-5',
        category: 'unclear',
        title: 'Security & compliance standard',
        detail: '"Secure" does not specify SOC 2, MFA requirements, encryption-at-rest rules, or audit logging.',
        evidenceQuote: '"secure client portal"',
        impactArea: 'Security & Auth',
      },
      {
        id: 'cp-6',
        category: 'missing',
        title: 'Annual summit date & report generation source',
        detail: 'Summit calendar date is missing, and it is unclear whether reports are uploaded as PDFs by advisors or auto-generated from data.',
        impactArea: 'Schedule & Data Flow',
      },
    ],
    ambiguousStatements: [
      {
        id: 'cp-amb-1',
        phrase: '"message their advisor"',
        reason: 'Could range from asynchronous ticket messages to real-time WebSocket chat with file attachments.',
        interpretationOptions: [
          'Asynchronous inquiry thread with email notifications',
          'Real-time in-app chat with advisor availability status',
        ],
      },
      {
        id: 'cp-amb-2',
        phrase: '"ahead of our annual summit"',
        reason: 'Event-based deadline referenced without a calendar date or code-freeze buffer.',
        interpretationOptions: ['Require exact summit date and beta testing window'],
      },
    ],
    questions: [
      {
        id: 'cp-q1',
        question: 'What is the exact date of your annual summit, and do you need a soft launch with pilot clients beforehand?',
        relatedTo: 'Missing: Annual summit date',
        targetCategory: 'missing',
      },
      {
        id: 'cp-q2',
        question: 'Are monthly reports uploaded manually as PDFs by advisors, or generated automatically from an existing database?',
        relatedTo: 'Missing: Report generation source',
        targetCategory: 'missing',
      },
      {
        id: 'cp-q3',
        question: 'Should advisor messaging work like an email-notified message thread or real-time chat?',
        relatedTo: 'Unclear: Messaging architecture',
        targetCategory: 'unclear',
      },
    ],
    brief: {
      projectTitle: 'Consulting Client Portal Brief (Draft)',
      summary:
        'Authenticated portal enabling consulting clients to access monthly reports and communicate with assigned advisors, branded to match existing firm identity.',
      confirmedScope:
        '- Client login & role separation (Client vs. Advisor)\n- Monthly report download section\n- Client-to-advisor messaging workflow\n- Brand-aligned UI styling',
      openDecisions:
        '- Confirm whether reports are manually uploaded PDFs or dynamically generated\n- Define messaging scope (async threads vs. live chat)\n- Specify security requirements (SSO, 2FA, retention policy)',
      timelineAndConstraints:
        '- Target launch: Ahead of annual summit (exact calendar date pending from client).',
      nextSteps:
        'Confirm summit date, report upload workflow, and security checklist before finalizing architecture.',
    },
  },
  {
    id: 'inventory-sync',
    label: 'Operations Dashboard Request',
    audience: 'Development Team Intake',
    sourceChannel: 'Internal Stakeholder Slack Thread',
    rawRequest:
      'We need an internal dashboard to monitor warehouse stock alerts and export weekly summaries for finance. Keep permissions tight and make sure it works alongside our current ERP.',
    requirements: [
      {
        id: 'is-1',
        category: 'confirmed',
        title: 'Internal stock alert monitoring dashboard',
        detail: 'Web dashboard displaying warehouse stock alert states for internal operations staff.',
        evidenceQuote: '"internal dashboard to monitor warehouse stock alerts"',
        impactArea: 'Core UI',
      },
      {
        id: 'is-2',
        category: 'confirmed',
        title: 'Weekly finance summary export',
        detail: 'Export capability producing weekly summary data formatted for finance review.',
        evidenceQuote: '"export weekly summaries for finance"',
        impactArea: 'Reporting',
      },
      {
        id: 'is-3',
        category: 'unclear',
        title: 'ERP integration scope',
        detail: '"Works alongside our current ERP" leaves open whether this is read-only API polling, webhook sync, or manual CSV import.',
        evidenceQuote: '"works alongside our current ERP"',
        impactArea: 'System Integration',
      },
      {
        id: 'is-4',
        category: 'unclear',
        title: 'Role-based access matrix',
        detail: '"Keep permissions tight" requires explicit definition of who views alerts versus who exports financial summaries.',
        evidenceQuote: '"Keep permissions tight"',
        impactArea: 'Access Control',
      },
      {
        id: 'is-5',
        category: 'missing',
        title: 'ERP vendor name, alert thresholds & export format',
        detail: 'No ERP system named, no stock threshold rules specified, and no file format (CSV, XLSX, PDF) selected for finance.',
        impactArea: 'Technical Specification',
      },
    ],
    ambiguousStatements: [
      {
        id: 'is-amb-1',
        phrase: '"works alongside our current ERP"',
        reason: 'Integration mechanism and data ownership are undefined.',
        interpretationOptions: [
          'Read-only API integration pulling stock counts',
          'Scheduled CSV export/import bridge',
        ],
      },
    ],
    questions: [
      {
        id: 'is-q1',
        question: 'Which ERP platform is currently in use, and does it expose a REST or GraphQL API with sandbox credentials?',
        relatedTo: 'Missing: ERP vendor name',
        targetCategory: 'missing',
      },
      {
        id: 'is-q2',
        question: 'What exact stock level or reorder rules trigger a warehouse alert?',
        relatedTo: 'Missing: Alert thresholds',
        targetCategory: 'missing',
      },
      {
        id: 'is-q3',
        question: 'Which export format (CSV, XLSX, or PDF) and columns does finance require in the weekly summary?',
        relatedTo: 'Missing: Export format',
        targetCategory: 'missing',
      },
    ],
    brief: {
      projectTitle: 'Warehouse Stock Alert & Finance Export Dashboard (Draft)',
      summary:
        'Internal operations dashboard tracking warehouse low-stock alerts with restricted role permissions and weekly finance exports connected to the company ERP.',
      confirmedScope:
        '- Internal web dashboard for warehouse alert visibility\n- Weekly summary export workflow for finance\n- Role-restricted access model',
      openDecisions:
        '- Identify ERP vendor and API access method\n- Define alert threshold logic per SKU or warehouse\n- Confirm finance export format and user role matrix',
      timelineAndConstraints:
        '- Target sprint window and staging environment access pending stakeholder confirmation.',
      nextSteps:
        'Schedule a 15-minute technical alignment with operations and ERP owner to close missing API details.',
    },
  },
];

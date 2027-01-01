import type {
  ClarificationQuestion,
  EditableBrief,
  ProjectActivityEvent,
  RequirementItem,
  SavedAnalysis,
  StructuredProjectBrief,
} from '../types/brief';

/**
 * Controlled demonstration seed for the Client Portal.
 *
 * Creates ONE interconnected project ("Northstar E-commerce Website
 * Development") shared with the demo client account. The record is marked
 * internally with `seedId` so it stays distinguishable from genuine
 * user-created analyses, and seeding is idempotent — it never duplicates
 * the project and never overwrites records the client has interacted with.
 *
 * Persistence follows the app's existing localStorage approach via
 * `saveAnalysesList`; data is local to this browser only.
 */

export const DEMO_PROJECT_ID = 'northstar-ecommerce-001';
export const DEMO_PROJECT_SEED_ID = 'northstar-demo-v1';
export const DEMO_CLIENT_EMAIL = 'client@briefready.demo';

const SEED_FLAG_KEY = 'briefready_demo_project_seeded_v1';

const RAW_REQUEST =
  'Build a modern e-commerce website with payment options, customer login and an admin dashboard. Make it fast and deliver it as soon as possible. I will provide the product images. Customers should be able to browse products and place orders. We also want an easy way to manage inventory and view sales.';

const PROJECT_DESCRIPTION =
  'The client wants a modern e-commerce website where customers can browse products, log in, purchase products and manage their accounts. The business also requires an administrative dashboard to manage products and orders.';

function iso(daysAgo: number, hoursAgo = 0): string {
  return new Date(
    Date.now() - daysAgo * 24 * 60 * 60 * 1000 - hoursAgo * 60 * 60 * 1000
  ).toISOString();
}

function req(
  id: string,
  category: RequirementItem['category'],
  title: string,
  detail: string,
  extra: Partial<RequirementItem> = {}
): RequirementItem {
  return {
    id,
    category,
    initialCategory: category,
    title,
    detail,
    verificationSource: 'original_request',
    evidenceVerified: category === 'confirmed',
    ...extra,
  };
}

function buildRequirements(): RequirementItem[] {
  return [
    // ---- Specified (7) ----
    req(
      'req-ecommerce-platform',
      'confirmed',
      'E-commerce website',
      'A modern online store where customers can browse products and place orders.',
      { evidenceQuote: 'e-commerce website' }
    ),
    req(
      'req-customer-login',
      'confirmed',
      'Customer login',
      'Registered customers can log in to access and manage their accounts.',
      { evidenceQuote: 'customer login' }
    ),
    req(
      'req-payment-options',
      'confirmed',
      'Payment functionality',
      'The store must support payment options during checkout.',
      { evidenceQuote: 'payment options' }
    ),
    req(
      'req-admin-dashboard',
      'confirmed',
      'Administrative dashboard',
      'An admin dashboard for managing the store.',
      { evidenceQuote: 'admin dashboard' }
    ),
    req(
      'req-product-browsing',
      'confirmed',
      'Product browsing',
      'Customers can browse the product catalogue on the storefront.',
      { evidenceQuote: 'browse products' }
    ),
    req(
      'req-order-placement',
      'confirmed',
      'Order placement',
      'Customers can place orders through the website.',
      { evidenceQuote: 'place orders' }
    ),
    req(
      'req-product-images',
      'confirmed',
      'Client-supplied product images',
      'The client will provide the product images used on the site.',
      { evidenceQuote: 'I will provide the product images' }
    ),
    // ---- Needs Clarification (3) ----
    req(
      'req-modern-design',
      'unclear',
      'Modern website design',
      'The request asks for a "modern" website but does not define the visual style.',
      {
        evidenceQuote: 'modern',
        whyUnclear:
          '"Modern" is subjective — the look could range from minimal to bold.',
        whatNeedsClarification:
          'Preferred visual style, colour direction and any reference websites.',
      }
    ),
    req(
      'req-fast-performance',
      'unclear',
      'Fast website performance',
      'The request asks for the site to be "fast" without a measurable target.',
      {
        evidenceQuote: 'fast',
        whyUnclear:
          '"Fast" has no agreed threshold — page load times and performance budgets differ by expectation.',
        whatNeedsClarification:
          'Acceptable page load time and any performance targets.',
      }
    ),
    req(
      'req-delivery-timeline',
      'unclear',
      'Delivery timeline',
      'The request asks for delivery "as soon as possible" without a date.',
      {
        evidenceQuote: 'as soon as possible',
        whyUnclear:
          '"As soon as possible" cannot be planned or committed to without a target date.',
        whatNeedsClarification:
          'Expected launch date or deadline for the first version.',
      }
    ),
    // ---- Not Provided (5) ----
    req(
      'req-payment-gateway',
      'missing',
      'Preferred payment gateway',
      'Payment options are required but the provider is not specified.',
      {
        whyItMatters:
          'Checkout integration cannot be finalised without a gateway decision.',
        suggestedQuestion:
          'Which payment gateway would you prefer for the e-commerce website?',
      }
    ),
    req(
      'req-delivery-deadline',
      'missing',
      'Exact delivery deadline',
      'No launch date or milestone schedule was provided.',
      {
        whyItMatters:
          'Planning, resourcing and client communication depend on a deadline.',
        suggestedQuestion:
          'What is the expected delivery date for the first version of the website?',
      }
    ),
    req(
      'req-catalogue-size',
      'missing',
      'Product catalogue size',
      'The number of products in the initial catalogue is not specified.',
      {
        whyItMatters:
          'Catalogue size affects data entry effort, search and filtering design.',
        suggestedQuestion:
          'Approximately how many products should be included in the initial product catalogue?',
      }
    ),
    req(
      'req-inventory-workflow',
      'missing',
      'Inventory management workflow',
      'Inventory management is requested but the workflow is undefined.',
      {
        whyItMatters:
          'Stock tracking rules (low-stock alerts, variants, purchase orders) must be agreed.',
        suggestedQuestion:
          'How should inventory be tracked — stock counts, low-stock alerts, or variants?',
      }
    ),
    req(
      'req-admin-permissions',
      'missing',
      'Administrator permission structure',
      'Admin access is required but roles and permissions are not defined.',
      {
        whyItMatters:
          'Who can edit products, view sales and manage orders must be decided.',
        suggestedQuestion:
          'Do you require separate administrator and inventory-manager access?',
      }
    ),
  ];
}

function buildQuestions(): ClarificationQuestion[] {
  return [
    {
      id: 'q-payment-gateway',
      question:
        'Which payment gateway would you prefer for the e-commerce website?',
      relatedTo: 'Payment functionality',
      reasonForAsking:
        'Payment options are confirmed, but the provider decision affects checkout integration, fees and payout setup.',
      priority: 'critical',
      targetCategory: 'missing',
      answered: false,
      suggestedResponse: 'We prefer Razorpay.',
    },
    {
      id: 'q-delivery-date',
      question:
        'What is the expected delivery date for the first version of the website?',
      relatedTo: 'Project delivery timeline',
      reasonForAsking:
        '"As soon as possible" needs a concrete target so the team can plan milestones.',
      priority: 'critical',
      targetCategory: 'missing',
      answered: false,
      suggestedResponse: 'We would like the first version within six weeks.',
    },
    {
      id: 'q-catalogue-size',
      question:
        'Approximately how many products should be included in the initial product catalogue?',
      relatedTo: 'Product catalogue',
      reasonForAsking:
        'Catalogue size determines data-entry effort and how search and filtering should be designed.',
      priority: 'important',
      targetCategory: 'missing',
      answered: false,
      suggestedResponse: 'We plan to launch with approximately 150 products.',
    },
    {
      id: 'q-admin-roles',
      question:
        'Do you require separate administrator and inventory-manager access?',
      relatedTo: 'Administrative dashboard and inventory management',
      reasonForAsking:
        'The admin dashboard is confirmed, but the permission structure for staff roles is undefined.',
      priority: 'important',
      targetCategory: 'missing',
      answered: false,
      suggestedResponse:
        'Yes, we need separate administrator and inventory-manager access.',
    },
    {
      id: 'q-design-reference',
      question:
        'Do you have a preferred visual design or reference website?',
      relatedTo: 'Modern website design',
      reasonForAsking:
        '"Modern" is open to interpretation — a reference helps the team match your expectations.',
      priority: 'optional',
      targetCategory: 'unclear',
      answered: false,
      suggestedResponse:
        'We prefer a minimal design with warm colours and simple navigation.',
    },
  ];
}

function buildStructuredBrief(): StructuredProjectBrief {
  return {
    projectOverview:
      'Northstar E-commerce Website Development will deliver a modern online store where customers can browse products, create accounts, place orders and pay online — backed by an administrative dashboard for managing products, orders and inventory.',
    projectObjectives:
      'Develop an e-commerce website that allows customers to browse products, access their accounts and place orders.',
    confirmedFeatures:
      '• E-commerce website\n• Customer login\n• Payment functionality\n• Administrative dashboard\n• Product browsing\n• Order placement\n• Product images supplied by the client',
    deliverables:
      '• Responsive storefront with product browsing and ordering\n• Customer account login and management\n• Checkout with payment options\n• Administrative dashboard for products, orders and sales\n• Inventory management capability',
    projectConstraints:
      '• Performance target: "fast" — measurable threshold awaiting client confirmation\n• Timeline: "as soon as possible" — target date awaiting client confirmation\n• Product images to be supplied by the client',
    clientResponsibilities:
      '• Provide product images\n• Confirm the payment gateway preference\n• Confirm the target delivery date\n• Confirm catalogue size and admin permission structure\n• Review and approve the project brief',
    developerResponsibilities:
      '• Build the storefront, customer accounts, checkout and admin dashboard within the confirmed scope\n• Implement the agreed payment gateway once confirmed\n• Prepare the project brief and incorporate client clarifications',
    unresolvedDecisions:
      '• Payment gateway — Awaiting Client Confirmation\n• Delivery deadline — Awaiting Client Confirmation\n• Product catalogue size — Awaiting Client Confirmation\n• Inventory workflow — Awaiting Client Confirmation\n• Administrator permissions — Awaiting Client Confirmation',
    clarificationQuestions:
      'Five clarification questions have been shared with the client covering the payment gateway, delivery date, catalogue size, admin roles and design preferences.',
    acceptanceCriteria:
      'The delivered website must support product browsing, customer login, order placement, payment options, an administrative dashboard and inventory management, with product images supplied by the client. Final acceptance criteria will be finalised once open decisions are confirmed.',
  };
}

function buildEditableBrief(): EditableBrief {
  return {
    projectTitle: 'Northstar E-commerce Website Development — Project Brief',
    summary:
      'A modern e-commerce website with customer accounts, payment options, order placement and an administrative dashboard for products, orders and inventory.',
    confirmedScope:
      '• E-commerce website\n• Customer login\n• Payment functionality\n• Administrative dashboard\n• Product browsing\n• Order placement\n• Product images supplied by the client',
    openDecisions:
      '• Payment gateway\n• Delivery deadline\n• Product catalogue size\n• Inventory workflow\n• Administrator permissions',
    timelineAndConstraints:
      'The client asked for fast delivery "as soon as possible" and a "fast" website — measurable targets are awaiting client confirmation. Product images will be supplied by the client.',
    nextSteps:
      'Client to answer the five clarification questions, then review and approve this brief.',
  };
}

function buildActivityLog(): ProjectActivityEvent[] {
  const events: Array<
    [ProjectActivityEvent['type'], string, ProjectActivityEvent['actor'], number, number]
  > = [
    ['project-created', 'Project "Northstar E-commerce Website Development" created by BriefReady Workspace.', 'owner', 6, 0],
    ['analysis-completed', 'Original client request submitted for requirement analysis.', 'system', 6, 1],
    ['analysis-completed', 'AI requirement analysis completed successfully.', 'system', 6, 2],
    ['analysis-completed', 'Requirements classified: 7 specified, 3 need clarification, 5 not provided.', 'system', 6, 3],
    ['analysis-completed', 'Five clarification questions generated for the client.', 'system', 6, 4],
    ['brief-shared', 'Project brief prepared and shared with the client for review.', 'owner', 5, 2],
    ['project-shared', 'Project shared with client@briefready.demo.', 'owner', 5, 0],
  ];
  return events.map(([type, message, actor, d, h], i) => ({
    id: `seed-act-${i + 1}`,
    type,
    message,
    at: iso(d, h),
    actor,
  }));
}

export function buildDemoProjectSeed(): SavedAnalysis {
  const createdAt = iso(6, 0);
  const sharedAt = iso(5, 0);
  return {
    id: DEMO_PROJECT_ID,
    seedId: DEMO_PROJECT_SEED_ID,
    projectName: 'Northstar E-commerce Website Development',
    projectCategory: 'E-commerce Website Development',
    status: 'Clarification Needed',
    description: PROJECT_DESCRIPTION,
    rawRequest: RAW_REQUEST,
    analysisSummary:
      'The request clearly specifies an e-commerce platform with customer login, payments, an admin dashboard, product browsing and ordering. Design direction, performance targets, timeline and several operational details need client clarification before the brief can be finalised.',
    requirements: buildRequirements(),
    ambiguousStatements: [
      {
        id: 'amb-modern',
        phrase: 'modern',
        reason:
          '"Modern" does not define a concrete visual style or design direction.',
        interpretationOptions: [
          'Minimal with warm colours',
          'Bold contemporary look',
          'Client-provided reference',
        ],
      },
      {
        id: 'amb-fast',
        phrase: 'fast',
        reason:
          'No measurable performance target was provided for "fast".',
        interpretationOptions: [
          'Sub-2-second page loads',
          'Sub-3-second page loads',
          'Core Web Vitals targets',
        ],
      },
      {
        id: 'amb-asap',
        phrase: 'as soon as possible',
        reason:
          'No delivery date or milestone schedule was provided.',
        interpretationOptions: [
          'Within 4 weeks',
          'Within 6 weeks',
          'Within 8 weeks',
        ],
      },
    ],
    questions: buildQuestions(),
    brief: buildEditableBrief(),
    structuredBrief: buildStructuredBrief(),
    requirementHistory: [],
    sharedWithClient: true,
    sharedClientEmail: DEMO_CLIENT_EMAIL,
    sharedAt,
    activityLog: buildActivityLog(),
    createdAt,
    updatedAt: iso(0, 1),
  };
}

/**
 * Returns the analyses list with the demo project present exactly once.
 * Idempotent: returns the input unchanged if the seed already exists or the
 * seed was previously dismissed by the user.
 */
export function ensureDemoProjectSeed(analyses: SavedAnalysis[]): SavedAnalysis[] {
  if (analyses.some((a) => a.id === DEMO_PROJECT_ID || a.seedId === DEMO_PROJECT_SEED_ID)) {
    return analyses;
  }
  try {
    if (window.localStorage.getItem(SEED_FLAG_KEY) === 'dismissed') {
      return analyses;
    }
  } catch {
    // storage unavailable — still seed in-memory
  }
  const next = [buildDemoProjectSeed(), ...analyses];
  try {
    window.localStorage.setItem(SEED_FLAG_KEY, 'seeded');
  } catch {
    // ignore
  }
  return next;
}

/**
 * Marks the demo seed as dismissed so it is not re-created automatically
 * (e.g. after the owner deletes the demonstration project).
 */
export function dismissDemoProjectSeed(): void {
  try {
    window.localStorage.setItem(SEED_FLAG_KEY, 'dismissed');
  } catch {
    // ignore
  }
}

/**
 * Removes the seeded project entirely (used by "Clear Saved Projects" so a
 * wiped workspace stays wiped until the next explicit reset).
 */
export function removeDemoProjectSeed(analyses: SavedAnalysis[]): SavedAnalysis[] {
  return analyses.filter(
    (a) => a.id !== DEMO_PROJECT_ID && a.seedId !== DEMO_PROJECT_SEED_ID
  );
}

/**
 * Safe reset: replaces any existing seed record with a fresh copy,
 * discarding client interactions on the demo project only. Genuine
 * user-created projects are untouched.
 */
export function resetDemoProjectSeed(analyses: SavedAnalysis[]): SavedAnalysis[] {
  const kept = removeDemoProjectSeed(analyses);
  try {
    window.localStorage.setItem(SEED_FLAG_KEY, 'seeded');
  } catch {
    // ignore
  }
  return [buildDemoProjectSeed(), ...kept];
}

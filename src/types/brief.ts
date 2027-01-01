export type AppRoute =
  | 'landing'
  | 'dashboard'
  | 'new-analysis'
  | 'results'
  | 'questions'
  | 'brief'
  | 'projects'
  | 'history'
  | 'settings'
  | 'support'
  | 'collaboration'
  | 'signin'
  | 'client-signin'
  | 'client-portal';

export type RequirementCategory = 'confirmed' | 'unclear' | 'missing';

export const PROJECT_CATEGORIES = [
  'Website Development',
  'E-commerce Website',
  'E-commerce Website Development',
  'Mobile Application',
  'Web Application',
  'Dashboard',
  'Software Automation',
  'Other',
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export type AnalysisStatus =
  | 'Draft'
  | 'Clarification Needed'
  | 'Brief Ready';

export type QuestionPriority = 'critical' | 'important' | 'optional';

export type VerificationSource = 'original_request' | 'client_clarification';

export interface RequirementItem {
  id: string;
  category: RequirementCategory;
  title: string;
  detail: string;
  evidenceQuote?: string;
  impactArea?: string;
  whyUnclear?: string;
  whatNeedsClarification?: string;
  whyItMatters?: string;
  suggestedQuestion?: string;
  needsReview?: boolean;
  evidenceVerified?: boolean;
  reviewReason?: string;
  verificationSource?: VerificationSource;
  initialCategory?: RequirementCategory;
  clarificationResponse?: string;
  clarifiedAt?: string;
  clientReview?: ClientRequirementReview;
}

export interface RequirementHistoryEntry {
  id: string;
  requirementId: string;
  originalRequirementTitle: string;
  originalDetailSnapshot: string;
  initialClassification: RequirementCategory;
  previousClassification: RequirementCategory;
  updatedClassification: RequirementCategory;
  previousProjectStatus: AnalysisStatus;
  updatedProjectStatus: AnalysisStatus;
  clientResponse: string;
  reasonForChange: string;
  updatedDetail: string;
  updatedAt: string;
}

export interface AmbiguousStatement {
  id: string;
  phrase: string;
  reason: string;
  interpretationOptions: string[];
}

export interface ClientQuestionResponse {
  answer: string;
  submittedAt: string;
  reviewedAt?: string;
}

export type ClientReviewAction =
  | 'confirm'
  | 'request-change'
  | 'ask-clarification';

export interface ClientRequirementReview {
  action: ClientReviewAction;
  note?: string;
  at: string;
  by: string;
}

export type BriefApprovalStatus =
  | 'awaiting-review'
  | 'changes-requested'
  | 'approved';

export interface BriefApproval {
  status: BriefApprovalStatus;
  by?: string;
  at?: string;
  note?: string;
}

export type ActivityEventType =
  | 'project-created'
  | 'analysis-completed'
  | 'project-shared'
  | 'question-answered'
  | 'requirement-reviewed'
  | 'brief-shared'
  | 'brief-approved'
  | 'brief-changes-requested'
  | 'change-request-submitted'
  | 'change-request-reviewed'
  | 'deployment-updated'
  | 'link-issue-reported';

export type DeploymentEnvironment =
  | 'production'
  | 'staging'
  | 'development'
  | 'preview';

export type DeploymentPlatform =
  | 'Vercel'
  | 'Netlify'
  | 'Render'
  | 'Railway'
  | 'AWS'
  | 'Microsoft Azure'
  | 'Google Cloud'
  | 'Firebase'
  | 'Other';

export interface DeploymentLink {
  id: string;
  /** Human label, e.g. "Production Website" or "Backend API". */
  name: string;
  url: string;
  platform: DeploymentPlatform;
  environment: DeploymentEnvironment;
  repoUrl?: string;
  docsUrl?: string;
  accessInstructions?: string;
  /** When false the link is hidden from the client portal. */
  sharedWithClient: boolean;
  /** Marks the primary project URL shown to the client. */
  isPrimary: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectActivityEvent {
  id: string;
  type: ActivityEventType;
  message: string;
  at: string;
  actor: 'owner' | 'client' | 'system';
}

export interface BriefVersionSnapshot {
  brief: EditableBrief;
  structuredBrief?: StructuredProjectBrief;
}

export interface BriefVersion {
  version: number;
  at: string;
  /** Who triggered the update. 'system' = automatic sync after requirement changes. */
  by: 'owner' | 'client' | 'system';
  summary: string;
  content: BriefVersionSnapshot;
  approvalStatus?: BriefApprovalStatus;
}

export type ChangeRequestStatus =
  | 'submitted'
  | 'under-review'
  | 'info-required'
  | 'accepted'
  | 'declined';

export interface ChangeRequest {
  id: string;
  projectId: string;
  requirementId?: string;
  requirementTitle?: string;
  explanation: string;
  submittedAt: string;
  status: ChangeRequestStatus;
  ownerResponse?: string;
  reviewedAt?: string;
  updatedAt: string;
}

export interface ClarificationQuestion {
  id: string;
  question: string;
  relatedTo: string;
  reasonForAsking?: string;
  priority?: QuestionPriority;
  targetCategory: RequirementCategory;
  answered?: boolean;
  clientResponse?: ClientQuestionResponse;
  /** Optional example answer shown to the client as a hint — never auto-submitted. */
  suggestedResponse?: string;
}

export interface EditableBrief {
  projectTitle: string;
  summary: string;
  confirmedScope: string;
  openDecisions: string;
  timelineAndConstraints: string;
  nextSteps: string;
}

export interface StructuredProjectBrief {
  projectOverview: string;
  projectObjectives: string;
  confirmedFeatures: string;
  deliverables: string;
  projectConstraints: string;
  clientResponsibilities: string;
  developerResponsibilities: string;
  unresolvedDecisions: string;
  clarificationQuestions: string;
  acceptanceCriteria: string;
}

export interface ReferenceExample {
  id: string;
  label: string;
  audience: string;
  sourceChannel: string;
  projectCategory?: ProjectCategory;
  rawRequest: string;
  requirements: RequirementItem[];
  ambiguousStatements: AmbiguousStatement[];
  questions: ClarificationQuestion[];
  brief: EditableBrief;
}

export interface SavedAnalysis {
  id: string;
  projectName: string;
  projectCategory: ProjectCategory;
  status: AnalysisStatus;
  rawRequest: string;
  optionalContext?: string;
  /** Short human-readable project description shown on the client portal. */
  description?: string;
  /** Internal marker identifying records created by the demo seed. */
  seedId?: string;
  analysisSummary?: string;
  requirements: RequirementItem[];
  ambiguousStatements: AmbiguousStatement[];
  questions: ClarificationQuestion[];
  brief: EditableBrief;
  structuredBrief?: StructuredProjectBrief;
  requirementHistory?: RequirementHistoryEntry[];
  sharedWithClient?: boolean;
  sharedClientEmail?: string;
  sharedAt?: string;
  briefApproval?: BriefApproval;
  briefVersions?: BriefVersion[];
  changeRequests?: ChangeRequest[];
  deployments?: DeploymentLink[];
  activityLog?: ProjectActivityEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkspacePreferences {
  ownerName: string;
  organizationName: string;
  defaultProjectCategory: ProjectCategory;
}

export interface AnalysisRequestPayload {
  projectName: string;
  projectCategory: ProjectCategory;
  originalRequest: string;
  optionalContext?: string;
}

export interface AnalysisResponseData {
  analysisSummary?: string;
  requirements: RequirementItem[];
  ambiguousStatements: AmbiguousStatement[];
  questions: ClarificationQuestion[];
  brief: EditableBrief;
  structuredBrief?: StructuredProjectBrief;
}

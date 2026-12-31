export type AppRoute =
  | 'landing'
  | 'dashboard'
  | 'new-analysis'
  | 'results'
  | 'questions'
  | 'brief'
  | 'workspace'
  | 'projects'
  | 'history'
  | 'settings'
  | 'support'
  | 'signin';

export type RequirementCategory = 'confirmed' | 'unclear' | 'missing';

export const PROJECT_CATEGORIES = [
  'Website Development',
  'E-commerce Website',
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

export interface ClarificationQuestion {
  id: string;
  question: string;
  relatedTo: string;
  reasonForAsking?: string;
  priority?: QuestionPriority;
  targetCategory: RequirementCategory;
  answered?: boolean;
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
  analysisSummary?: string;
  requirements: RequirementItem[];
  ambiguousStatements: AmbiguousStatement[];
  questions: ClarificationQuestion[];
  brief: EditableBrief;
  structuredBrief?: StructuredProjectBrief;
  requirementHistory?: RequirementHistoryEntry[];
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

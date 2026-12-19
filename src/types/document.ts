export type AppLanguage = "ru" | "kz" | "en";

export type DocumentTemplateId = "aosr" | "avr" | "structures" | "geodesy";

export type DocumentStatus = "draft" | "review" | "signed";

export type ParticipantRole =
  | "customer"
  | "contractor"
  | "techSupervision"
  | "authorSupervision";

export type SignatoryRole =
  | "customer"
  | "contractor"
  | "techSupervision"
  | "authorSupervision"
  | "gip"
  | "subcontractor"
  | "siteManager"
  | "ptoEngineer"
  | "geodesist";

export interface Folder {
  id: string;
  name: string;
  /** null for root folders; parent folder id for subfolders */
  parentId: string | null;
  /** Optional binding to a Kazakhstan construction document template */
  defaultTemplateType?: DocumentTemplateId | null;
  createdAt: string;
}

export interface Participant {
  role: ParticipantRole;
  roleLabel: string;
  fullName: string;
  position: string;
  organization: string;
  /** Base64 PNG data URL from HTML5 Canvas signature pad */
  signatureDataUrl: string | null;
  /** EDS signature state (PKCS#12 key file or local NCALayer WebSocket) */
  edsSigned: boolean;
  edsSignedAt: string | null;
  edsCertificateId: string | null;
  edsKeyFileName?: string | null;
  edsSignatureHash?: string | null;
  edsSignerIin?: string | null;
  edsSource?: "pkcs12_file" | "ncalayer_ws" | null;
}

export interface ConstructionDocument {
  id: string;
  /** Parent folder id in the file manager */
  folderId: string | null;
  /** Optional linked construction project ID from DB */
  projectId?: string | null;
  /** Optional custom display name when renamed in the file manager */
  fileName?: string;
  number: string;
  templateId: DocumentTemplateId;
  objectName: string;
  objectAddress: string;
  city: string;
  date: string;
  workStartDate: string;
  workEndDate: string;
  workName: string;
  /** AI-assisted editable fields */
  workDescription: string;
  materials: string;
  normativeCompliance: string;
  nextWorkPermission: string;
  /** Optional attachments list (geodesic schemes, lab protocols, passports) */
  attachments: string;
  copiesCount: number;
  status: DocumentStatus;
  participants: Record<ParticipantRole, Participant>;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentTemplateMeta {
  id: DocumentTemplateId;
  shortTitle: string;
  title: string;
  officialHeader: string;
  standardRef: string;
  category: string;
  description: string;
  isPrimary?: boolean;
  defaultNextWorkHint: string;
  sectionTitles: {
    workDescription: string;
    materials: string;
    normativeCompliance: string;
    nextWorkPermission: string;
  };
}

export interface GenerateDocRequest {
  docType: DocumentTemplateId;
  workName: string;
  objectName?: string;
  language?: AppLanguage;
  estimateContext?: AiEstimateContextPayload | null;
}

export interface GenerateDocResponse {
  mode: "llm" | "mock";
  model: string;
  matchedScenario?: string;
  workDescription: string;
  materials: string;
  normativeCompliance: string;
  nextWorkPermission: string;
  suggestedAttachments: string;
  normativeCodes: string[];
}

/* ============================================================================
 * Database User, Signatory, Project, Certificate & Audit Types
 * ========================================================================== */

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  position: string;
  organization: string;
  bin: string;
  phone: string;
  city: string;
  createdAt: string;
  updatedAt: string;
}

export interface SignatoryRecord {
  id: string;
  userId: string;
  role: SignatoryRole;
  fullName: string;
  position: string;
  organization: string;
  bin: string;
  attestationNumber: string;
  orderInfo: string;
  phone: string;
  email: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ConstructionProjectRecord {
  id: string;
  userId: string;
  name: string;
  address: string;
  city: string;
  cadastralNumber: string;
  permitNumber: string;
  customerOrg: string;
  contractorOrg: string;
  status: "active" | "completed" | "paused";
  createdAt: string;
  updatedAt: string;
}

export interface MaterialCertificateRecord {
  id: string;
  userId: string;
  materialName: string;
  standardCode: string;
  certificateNumber: string;
  supplier: string;
  validUntil: string;
  createdAt: string;
}

export interface ActivityLogRecord {
  id: string;
  userId: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string;
  createdAt: string;
}


/* ============================================================================
 * Construction Progress Tracker & Trello Kanban Board Types
 * ========================================================================== */

export type ConstructionStageId =
  | "geodesy"
  | "foundation"
  | "frame"
  | "envelope"
  | "mep"
  | "finishing";

export type TrackerColumnId =
  | "planned"
  | "in_progress"
  | "blocked"
  | "review"
  | "done";

export type TaskPriority = "low" | "medium" | "high" | "critical";

export interface TaskChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface ConstructionTask {
  id: string;
  projectKey: string;
  projectName: string;
  title: string;
  description: string;
  stage: ConstructionStageId;
  status: TrackerColumnId;
  /** Completion percentage 0..100 */
  progress: number;
  priority: TaskPriority;
  assignee: string;
  dueDate: string;
  /** Reason why work paused/stopped (especially for "blocked" column) */
  blockerReason: string;
  linkedTemplateId: DocumentTemplateId | null;
  checklist: TaskChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

/* ============================================================================
 * Interactive Document AI Co-Pilot & Standalone AI Document Studio Types
 * ========================================================================== */

export type EditableAiDocField =
  | "workDescription"
  | "materials"
  | "normativeCompliance"
  | "nextWorkPermission"
  | "attachments";

export type AiDetailLevel = "concise" | "standard" | "detailed";

export interface AiAssistRequest {
  docType: DocumentTemplateId;
  language?: AppLanguage;
  prompt: string;
  targetFields: EditableAiDocField[];
  detailLevel: AiDetailLevel;
  currentDoc: {
    objectName: string;
    workName: string;
    workDescription: string;
    materials: string;
    normativeCompliance: string;
    nextWorkPermission: string;
    attachments: string;
  };
  estimateContext?: AiEstimateContextPayload | null;
}

export interface AiAssistResponse {
  mode: "llm" | "mock";
  model: string;
  reply: string;
  updatedFields: Partial<Record<EditableAiDocField, string>>;
  appliedKeys: EditableAiDocField[];
}

export type AiStudioCategory =
  | "tz"
  | "ppr"
  | "explanatory"
  | "inspection"
  | "defect"
  | "letter"
  | "analytics"
  | "custom";

export type AiStudioStyle = "official_kz" | "technical_snrk" | "executive";

export interface AiStudioRequest {
  prompt: string;
  docCategory: AiStudioCategory;
  targetPages: number;
  detailLevel: AiDetailLevel;
  style: AiStudioStyle;
  language?: AppLanguage;
  projectName?: string;
  currentContent?: string;
  estimateContext?: AiEstimateContextPayload | null;
}

export interface AiStudioResponse {
  mode: "llm" | "mock";
  model: string;
  title: string;
  reply: string;
  content: string;
  estimatedPages: number;
  wordCount: number;
  sectionsCount: number;
}

/* ============================================================================
 * Uploaded Estimates (Смета / ВОР / Спецификация) Context for AI
 * ========================================================================== */

export type EstimateMaterialCategory =
  | "concrete"
  | "rebar"
  | "formwork"
  | "earthwork"
  | "waterproofing"
  | "masonry"
  | "electrical"
  | "plumbing"
  | "finishing"
  | "other";

export interface EstimateItem {
  code: string;
  name: string;
  unit: string;
  quantity: number;
  unitPrice?: number | null;
  totalPrice?: number | null;
  category: EstimateMaterialCategory;
}

export interface EstimateSummary {
  totalItems: number;
  concreteM3: number;
  concreteGrades: string[];
  rebarTons: number;
  rebarGrades: string[];
  formworkM2: number;
  earthworkM3: number;
  waterproofingM2: number;
  masonryM3: number;
  cableMeters: number;
  totalCostKzt: number;
}

export interface UploadedEstimateDoc {
  id: string;
  fileName: string;
  fileType: "xlsx" | "xls" | "csv" | "docx" | "txt" | "pdf";
  uploadedAt: string;
  enabledForAi: boolean;
  items: EstimateItem[];
  summary: EstimateSummary;
  /** Compact plain-text / table representation for LLM prompt grounding */
  rawText: string;
}

export interface AiEstimateContextPayload {
  fileNames: string[];
  summary: EstimateSummary;
  items: EstimateItem[];
  rawText: string;
}

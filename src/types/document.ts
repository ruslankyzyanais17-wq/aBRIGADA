export type DocumentTemplateId = "aosr" | "avr" | "structures" | "geodesy";

export type DocumentStatus = "draft" | "review" | "signed";

export type ParticipantRole =
  | "customer"
  | "contractor"
  | "techSupervision"
  | "authorSupervision";

export interface Participant {
  role: ParticipantRole;
  roleLabel: string;
  fullName: string;
  position: string;
  organization: string;
  /** Base64 PNG data URL from HTML5 Canvas signature pad */
  signatureDataUrl: string | null;
  /** Stubbed NCALayer EDS signature state */
  edsSigned: boolean;
  edsSignedAt: string | null;
  edsCertificateId: string | null;
}

export interface ConstructionDocument {
  id: string;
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

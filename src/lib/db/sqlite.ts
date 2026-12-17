import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import {
  ActivityLogRecord,
  ConstructionDocument,
  ConstructionProjectRecord,
  DocumentStatus,
  DocumentTemplateId,
  Folder,
  MaterialCertificateRecord,
  Participant,
  ParticipantRole,
  SignatoryRecord,
  SignatoryRole,
  UserProfile,
} from "@/types/document";
import { INITIAL_DEFAULT_FOLDERS } from "@/data/defaultFolders";
import { INITIAL_MOCK_DOCUMENTS } from "@/data/mockDocuments";

const globalForDb = globalThis as unknown as {
  __abrigadaDb?: DatabaseSync;
};

function resolveDbPath(): string {
  const custom = process.env.ABRIGADA_DB_PATH?.trim();
  if (custom) return custom;

  if (process.env.VERCEL) {
    return path.join("/tmp", "abrigada.db");
  }

  const localDir = path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(localDir, { recursive: true });
    return path.join(localDir, "abrigada.db");
  } catch {
    // Fallback for read-only serverless filesystems
    return path.join("/tmp", "abrigada.db");
  }
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      position TEXT NOT NULL DEFAULT '',
      organization TEXT NOT NULL DEFAULT '',
      bin TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT 'г. Астана',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);

    CREATE TABLE IF NOT EXISTS signatories (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role TEXT NOT NULL,
      full_name TEXT NOT NULL,
      position TEXT NOT NULL DEFAULT '',
      organization TEXT NOT NULL DEFAULT '',
      bin TEXT NOT NULL DEFAULT '',
      attestation_number TEXT NOT NULL DEFAULT '',
      order_info TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      is_default INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_signatories_user ON signatories(user_id);

    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT 'г. Астана',
      cadastral_number TEXT NOT NULL DEFAULT '',
      permit_number TEXT NOT NULL DEFAULT '',
      customer_org TEXT NOT NULL DEFAULT '',
      contractor_org TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'active',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_projects_user ON projects(user_id);

    CREATE TABLE IF NOT EXISTS material_certificates (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      material_name TEXT NOT NULL,
      standard_code TEXT NOT NULL DEFAULT '',
      certificate_number TEXT NOT NULL DEFAULT '',
      supplier TEXT NOT NULL DEFAULT '',
      valid_until TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_certs_user ON material_certificates(user_id);

    CREATE TABLE IF NOT EXISTS folders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      parent_id TEXT,
      default_template_type TEXT,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_folders_user ON folders(user_id);

    CREATE TABLE IF NOT EXISTS documents (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      folder_id TEXT,
      project_id TEXT,
      file_name TEXT NOT NULL DEFAULT '',
      number TEXT NOT NULL,
      template_id TEXT NOT NULL,
      object_name TEXT NOT NULL DEFAULT '',
      object_address TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL DEFAULT '',
      work_start_date TEXT NOT NULL DEFAULT '',
      work_end_date TEXT NOT NULL DEFAULT '',
      work_name TEXT NOT NULL DEFAULT '',
      work_description TEXT NOT NULL DEFAULT '',
      materials TEXT NOT NULL DEFAULT '',
      normative_compliance TEXT NOT NULL DEFAULT '',
      next_work_permission TEXT NOT NULL DEFAULT '',
      attachments TEXT NOT NULL DEFAULT '',
      copies_count INTEGER NOT NULL DEFAULT 4,
      status TEXT NOT NULL DEFAULT 'draft',
      participants_json TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_documents_user ON documents(user_id);
    CREATE INDEX IF NOT EXISTS idx_documents_folder ON documents(folder_id);

    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      summary TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_logs_user ON activity_logs(user_id);
  `);
}

export function getDb(): DatabaseSync {
  if (!globalForDb.__abrigadaDb) {
    const dbPath = resolveDbPath();
    const db = new DatabaseSync(dbPath);
    initSchema(db);
    globalForDb.__abrigadaDb = db;
  }
  return globalForDb.__abrigadaDb;
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
}

export function logActivity(
  userId: string,
  action: string,
  entityType: string,
  entityId: string | null,
  summary: string
): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO activity_logs (id, user_id, action, entity_type, entity_id, summary, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    generateId("log"),
    userId,
    action,
    entityType,
    entityId,
    summary,
    new Date().toISOString()
  );
}

/* ============================================================================
 * Row Mappers
 * ========================================================================== */

export function mapUserRow(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id),
    email: String(row.email),
    fullName: String(row.full_name ?? ""),
    position: String(row.position ?? ""),
    organization: String(row.organization ?? ""),
    bin: String(row.bin ?? ""),
    phone: String(row.phone ?? ""),
    city: String(row.city ?? "г. Астана"),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapSignatoryRow(row: Record<string, unknown>): SignatoryRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    role: String(row.role) as SignatoryRole,
    fullName: String(row.full_name ?? ""),
    position: String(row.position ?? ""),
    organization: String(row.organization ?? ""),
    bin: String(row.bin ?? ""),
    attestationNumber: String(row.attestation_number ?? ""),
    orderInfo: String(row.order_info ?? ""),
    phone: String(row.phone ?? ""),
    email: String(row.email ?? ""),
    isDefault: Number(row.is_default ?? 0) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapProjectRow(
  row: Record<string, unknown>
): ConstructionProjectRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name ?? ""),
    address: String(row.address ?? ""),
    city: String(row.city ?? "г. Астана"),
    cadastralNumber: String(row.cadastral_number ?? ""),
    permitNumber: String(row.permit_number ?? ""),
    customerOrg: String(row.customer_org ?? ""),
    contractorOrg: String(row.contractor_org ?? ""),
    status: (row.status as ConstructionProjectRecord["status"]) || "active",
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapCertificateRow(
  row: Record<string, unknown>
): MaterialCertificateRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    materialName: String(row.material_name ?? ""),
    standardCode: String(row.standard_code ?? ""),
    certificateNumber: String(row.certificate_number ?? ""),
    supplier: String(row.supplier ?? ""),
    validUntil: String(row.valid_until ?? ""),
    createdAt: String(row.created_at),
  };
}

export function mapFolderRow(row: Record<string, unknown>): Folder {
  return {
    id: String(row.id),
    name: String(row.name),
    parentId: row.parent_id ? String(row.parent_id) : null,
    defaultTemplateType: row.default_template_type
      ? (String(row.default_template_type) as DocumentTemplateId)
      : null,
    createdAt: String(row.created_at),
  };
}

export function mapDocumentRow(
  row: Record<string, unknown>
): ConstructionDocument {
  let participants: Record<ParticipantRole, Participant>;
  try {
    participants = JSON.parse(String(row.participants_json));
  } catch {
    participants = INITIAL_MOCK_DOCUMENTS[0].participants;
  }

  return {
    id: String(row.id),
    folderId: row.folder_id ? String(row.folder_id) : null,
    projectId: row.project_id ? String(row.project_id) : null,
    fileName: String(row.file_name ?? ""),
    number: String(row.number ?? ""),
    templateId: String(row.template_id) as DocumentTemplateId,
    objectName: String(row.object_name ?? ""),
    objectAddress: String(row.object_address ?? ""),
    city: String(row.city ?? ""),
    date: String(row.date ?? ""),
    workStartDate: String(row.work_start_date ?? ""),
    workEndDate: String(row.work_end_date ?? ""),
    workName: String(row.work_name ?? ""),
    workDescription: String(row.work_description ?? ""),
    materials: String(row.materials ?? ""),
    normativeCompliance: String(row.normative_compliance ?? ""),
    nextWorkPermission: String(row.next_work_permission ?? ""),
    attachments: String(row.attachments ?? ""),
    copiesCount: Number(row.copies_count ?? 4),
    status: (String(row.status) as DocumentStatus) || "draft",
    participants,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function mapActivityLogRow(
  row: Record<string, unknown>
): ActivityLogRecord {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    action: String(row.action),
    entityType: String(row.entity_type),
    entityId: row.entity_id ? String(row.entity_id) : null,
    summary: String(row.summary),
    createdAt: String(row.created_at),
  };
}

/* ============================================================================
 * New User Workspace Seeding (Default Folders, Signatories, Project, Certs, Demo Docs)
 * ========================================================================== */

export function seedNewUserWorkspace(
  userId: string,
  userFullName: string,
  userOrganization: string
): void {
  const db = getDb();
  const now = new Date().toISOString();

  // 1. Seed 4 standard RK PTO folders scoped to this user
  const folderIdMap = new Map<string, string>();
  const insertFolder = db.prepare(
    `INSERT INTO folders (id, user_id, name, parent_id, default_template_type, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  );

  for (const def of INITIAL_DEFAULT_FOLDERS) {
    const scopedId = `${def.id}__${userId}`;
    folderIdMap.set(def.id, scopedId);
    insertFolder.run(
      scopedId,
      userId,
      def.name,
      null,
      def.defaultTemplateType ?? null,
      now
    );
  }

  // 2. Seed starter signatories directory (Customer, Contractor, Tech Supervision, Author Supervision / GIP)
  const insertSignatory = db.prepare(
    `INSERT INTO signatories
      (id, user_id, role, full_name, position, organization, bin, attestation_number, order_info, phone, email, is_default, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  const starterSignatories: Array<{
    role: SignatoryRole;
    fullName: string;
    position: string;
    organization: string;
    bin: string;
    attestationNumber: string;
    orderInfo: string;
    phone: string;
    isDefault: number;
  }> = [
    {
      role: "customer",
      fullName: "Сагындыков Ерлан Болатович",
      position: "Руководитель проекта",
      organization: "ТОО «Qazaq Stroy Development»",
      bin: "190540012345",
      attestationNumber: "",
      orderInfo: "Приказ № 14-П от 12.01.2026",
      phone: "+7 (701) 555-12-34",
      isDefault: 1,
    },
    {
      role: "contractor",
      fullName: userFullName || "Ахметов Нурлан Серикович",
      position: "Начальник участка / Инженер ПТО",
      organization: userOrganization || "ТОО «Астана-Монолит Строй»",
      bin: "170840023456",
      attestationNumber: "Лицензия СМР I кат. № 21018492",
      orderInfo: "Приказ № 28-ОД от 18.01.2026",
      phone: "+7 (702) 444-56-78",
      isDefault: 1,
    },
    {
      role: "techSupervision",
      fullName: "Искаков Даурен Кайратович",
      position: "Аттестованный эксперт технадзора",
      organization: "ТОО «КазТехНадзор Эксперт»",
      bin: "150340034567",
      attestationNumber: "Аттестат эксперта № 01482",
      orderInfo: "Договор ТН № 44/2026",
      phone: "+7 (777) 333-89-10",
      isDefault: 1,
    },
    {
      role: "gip",
      fullName: "Ким Елена Владимировна",
      position: "Главный инженер проекта (ГИП)",
      organization: "ТОО «ПИ КазГражданПроект»",
      bin: "140940045678",
      attestationNumber: "Аттестат ГИП № 00914",
      orderInfo: "Приказ о назначении АН № 09 от 20.01.2026",
      phone: "+7 (705) 222-45-67",
      isDefault: 1,
    },
  ];

  for (const s of starterSignatories) {
    insertSignatory.run(
      generateId("sig"),
      userId,
      s.role,
      s.fullName,
      s.position,
      s.organization,
      s.bin,
      s.attestationNumber,
      s.orderInfo,
      s.phone,
      "",
      s.isDefault,
      now,
      now
    );
  }

  // 3. Seed starter construction project
  const starterProjectId = generateId("proj");
  db.prepare(
    `INSERT INTO projects
      (id, user_id, name, address, city, cadastral_number, permit_number, customer_org, contractor_org, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    starterProjectId,
    userId,
    "ЖК «Nomad Residence», Блок А (16 этажей)",
    "г. Астана, район Есиль, пересечение ул. Сыганак и пр. Туран, уч. 14",
    "г. Астана",
    "21-318-042-119",
    "Уведомление ГАСК № KZ-71-2026-0412",
    "ТОО «Qazaq Stroy Development»",
    userOrganization || "ТОО «Астана-Монолит Строй»",
    "active",
    now,
    now
  );

  // 4. Seed starter material certificates (СТ РК / ГОСТ)
  const insertCert = db.prepare(
    `INSERT INTO material_certificates
      (id, user_id, material_name, standard_code, certificate_number, supplier, valid_until, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );

  insertCert.run(
    generateId("cert"),
    userId,
    "Бетон товарный БСТ В25 П4 F150 W6",
    "СТ РК 2463-2014 / ГОСТ 26633-2015",
    "Паспорт качества № 418-Б",
    "ТОО «Астана-Бетон»",
    "2027-06-30",
    now
  );
  insertCert.run(
    generateId("cert"),
    userId,
    "Арматура периодического профиля А500С Ø16 мм",
    "ГОСТ 34028-2016",
    "Сертификат № 112-М",
    "АО «Qarmet»",
    "2027-12-31",
    now
  );

  // 5. Seed initial sample documents so the user immediately sees working documents in their profile
  const insertDoc = db.prepare(
    `INSERT INTO documents
      (id, user_id, folder_id, project_id, file_name, number, template_id, object_name, object_address, city,
       date, work_start_date, work_end_date, work_name, work_description, materials, normative_compliance,
       next_work_permission, attachments, copies_count, status, participants_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const mockDoc of INITIAL_MOCK_DOCUMENTS) {
    const mappedFolderId = mockDoc.folderId
      ? folderIdMap.get(mockDoc.folderId) ?? null
      : null;
    insertDoc.run(
      generateId("doc"),
      userId,
      mappedFolderId,
      starterProjectId,
      mockDoc.fileName ?? "",
      mockDoc.number,
      mockDoc.templateId,
      mockDoc.objectName,
      mockDoc.objectAddress,
      mockDoc.city,
      mockDoc.date,
      mockDoc.workStartDate,
      mockDoc.workEndDate,
      mockDoc.workName,
      mockDoc.workDescription,
      mockDoc.materials,
      mockDoc.normativeCompliance,
      mockDoc.nextWorkPermission,
      mockDoc.attachments,
      mockDoc.copiesCount,
      mockDoc.status,
      JSON.stringify(mockDoc.participants),
      now,
      now
    );
  }

  logActivity(
    userId,
    "registered",
    "user",
    userId,
    `Создан аккаунт и инициализировано хранилище ПТО (${userFullName})`
  );
}

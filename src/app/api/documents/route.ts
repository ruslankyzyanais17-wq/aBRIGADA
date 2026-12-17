import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import {
  generateId,
  getDb,
  logActivity,
  mapDocumentRow,
  mapFolderRow,
} from "@/lib/db/sqlite";
import { findDefaultFolderIdForTemplate } from "@/data/defaultFolders";
import { ConstructionDocument } from "@/types/document";

export async function GET() {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ documents: rows.map(mapDocumentRow) });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const doc = (await request.json()) as ConstructionDocument;
    const db = getDb();
    const userFolders = db
      .prepare(`SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC`)
      .all(user.id)
      .map(mapFolderRow);
    const folderIds = new Set(userFolders.map((f) => f.id));

    const resolvedFolderId =
      doc.folderId && folderIds.has(doc.folderId)
        ? doc.folderId
        : findDefaultFolderIdForTemplate(doc.templateId, userFolders);

    const now = new Date().toISOString();
    const docId = doc.id || generateId("doc");

    const existing = db
      .prepare(`SELECT id FROM documents WHERE id = ? AND user_id = ?`)
      .get(docId, user.id);

    if (existing) {
      db.prepare(
        `UPDATE documents SET
          folder_id = ?, project_id = ?, file_name = ?, number = ?, template_id = ?,
          object_name = ?, object_address = ?, city = ?, date = ?,
          work_start_date = ?, work_end_date = ?, work_name = ?,
          work_description = ?, materials = ?, normative_compliance = ?,
          next_work_permission = ?, attachments = ?, copies_count = ?,
          status = ?, participants_json = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`
      ).run(
        resolvedFolderId,
        doc.projectId ?? null,
        doc.fileName ?? "",
        doc.number ?? "",
        doc.templateId ?? "aosr",
        doc.objectName ?? "",
        doc.objectAddress ?? "",
        doc.city ?? "",
        doc.date ?? "",
        doc.workStartDate ?? "",
        doc.workEndDate ?? "",
        doc.workName ?? "",
        doc.workDescription ?? "",
        doc.materials ?? "",
        doc.normativeCompliance ?? "",
        doc.nextWorkPermission ?? "",
        doc.attachments ?? "",
        Number(doc.copiesCount ?? 4),
        doc.status ?? "draft",
        JSON.stringify(doc.participants),
        now,
        docId,
        user.id
      );

      logActivity(
        user.id,
        "doc_updated",
        "document",
        docId,
        `Обновлён документ ${doc.number} (${doc.workName || doc.fileName || "без названия"})`
      );
    } else {
      db.prepare(
        `INSERT INTO documents
          (id, user_id, folder_id, project_id, file_name, number, template_id, object_name, object_address, city,
           date, work_start_date, work_end_date, work_name, work_description, materials, normative_compliance,
           next_work_permission, attachments, copies_count, status, participants_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      ).run(
        docId,
        user.id,
        resolvedFolderId,
        doc.projectId ?? null,
        doc.fileName ?? "",
        doc.number ?? "",
        doc.templateId ?? "aosr",
        doc.objectName ?? "",
        doc.objectAddress ?? "",
        doc.city ?? "",
        doc.date ?? "",
        doc.workStartDate ?? "",
        doc.workEndDate ?? "",
        doc.workName ?? "",
        doc.workDescription ?? "",
        doc.materials ?? "",
        doc.normativeCompliance ?? "",
        doc.nextWorkPermission ?? "",
        doc.attachments ?? "",
        Number(doc.copiesCount ?? 4),
        doc.status ?? "draft",
        JSON.stringify(doc.participants),
        doc.createdAt || now,
        now
      );

      logActivity(
        user.id,
        "doc_created",
        "document",
        docId,
        `Создан документ ${doc.number} (${doc.workName || doc.fileName || "без названия"})`
      );
    }

    const savedRow = db
      .prepare(`SELECT * FROM documents WHERE id = ? AND user_id = ?`)
      .get(docId, user.id);
    const allRows = db
      .prepare(
        `SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC`
      )
      .all(user.id);

    return NextResponse.json(
      {
        document: savedRow ? mapDocumentRow(savedRow) : null,
        documents: allRows.map(mapDocumentRow),
      },
      { status: existing ? 200 : 201 }
    );
  } catch (error) {
    console.error("POST /api/documents error:", error);
    return NextResponse.json(
      { error: "Ошибка сохранения документа." },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { getDb, mapDocumentRow, mapFolderRow } from "@/lib/db/sqlite";
import { findDefaultFolderIdForTemplate } from "@/data/defaultFolders";

export async function POST(request: NextRequest) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    action: "move" | "autoSort" | "restore";
    ids?: string[];
    targetFolderId?: string;
    previousState?: Array<{ id: string; folderId: string | null }>;
  };

  const db = getDb();
  const now = new Date().toISOString();

  if (body.action === "move" && body.targetFolderId && Array.isArray(body.ids)) {
    const stmt = db.prepare(
      `UPDATE documents SET folder_id = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    );
    for (const id of body.ids) {
      stmt.run(body.targetFolderId, now, id, user.id);
    }
  } else if (body.action === "restore" && Array.isArray(body.previousState)) {
    const stmt = db.prepare(
      `UPDATE documents SET folder_id = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    );
    for (const entry of body.previousState) {
      stmt.run(entry.folderId, now, entry.id, user.id);
    }
  } else if (body.action === "autoSort") {
    const folders = db
      .prepare(`SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC`)
      .all(user.id)
      .map(mapFolderRow);
    const docs = db
      .prepare(`SELECT * FROM documents WHERE user_id = ?`)
      .all(user.id)
      .map(mapDocumentRow);
    const idSet = Array.isArray(body.ids) ? new Set(body.ids) : null;
    const stmt = db.prepare(
      `UPDATE documents SET folder_id = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    );
    for (const doc of docs) {
      if (idSet && !idSet.has(doc.id)) continue;
      const target = findDefaultFolderIdForTemplate(doc.templateId, folders);
      if (target) {
        stmt.run(target, now, doc.id, user.id);
      }
    }
  }

  const allRows = db
    .prepare(
      `SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ documents: allRows.map(mapDocumentRow) });
}

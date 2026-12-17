import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { getDb, logActivity, mapDocumentRow } from "@/lib/db/sqlite";

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM documents WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);

  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json({ document: mapDocumentRow(row) });
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    fileName?: string;
    folderId?: string | null;
  };
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM documents WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);
  if (!row) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const now = new Date().toISOString();
  if (typeof body.fileName === "string") {
    const trimmed = body.fileName.trim();
    const currentWorkName = String(row.work_name ?? "");
    db.prepare(
      `UPDATE documents SET file_name = ?, work_name = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    ).run(
      trimmed,
      currentWorkName.trim() ? currentWorkName : trimmed,
      now,
      params.id,
      user.id
    );
    logActivity(
      user.id,
      "doc_renamed",
      "document",
      params.id,
      `Документ переименован в «${trimmed}»`
    );
  }

  if (body.folderId !== undefined) {
    db.prepare(
      `UPDATE documents SET folder_id = ?, updated_at = ? WHERE id = ? AND user_id = ?`
    ).run(body.folderId, now, params.id, user.id);
  }

  const allRows = db
    .prepare(
      `SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ documents: allRows.map(mapDocumentRow) });
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const row = db
    .prepare(`SELECT number FROM documents WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);

  db.prepare(`DELETE FROM documents WHERE id = ? AND user_id = ?`).run(
    params.id,
    user.id
  );

  if (row) {
    logActivity(
      user.id,
      "doc_deleted",
      "document",
      params.id,
      `Удалён документ ${String(row.number)}`
    );
  }

  const allRows = db
    .prepare(
      `SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ documents: allRows.map(mapDocumentRow) });
}

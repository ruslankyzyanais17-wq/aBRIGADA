import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import {
  getDb,
  logActivity,
  mapDocumentRow,
  mapFolderRow,
} from "@/lib/db/sqlite";
import { getDescendantFolderIds } from "@/data/defaultFolders";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { name?: string };
  const newName = (body.name ?? "").trim();
  if (!newName) {
    return NextResponse.json({ error: "Укажите название папки." }, { status: 400 });
  }

  const db = getDb();
  db.prepare(`UPDATE folders SET name = ? WHERE id = ? AND user_id = ?`).run(
    newName,
    params.id,
    user.id
  );

  logActivity(
    user.id,
    "folder_renamed",
    "folder",
    params.id,
    `Папка переименована в «${newName}»`
  );

  const rows = db
    .prepare(`SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC`)
    .all(user.id);

  return NextResponse.json({ folders: rows.map(mapFolderRow) });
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
  const folderRows = db
    .prepare(`SELECT * FROM folders WHERE user_id = ?`)
    .all(user.id);
  const allFolders = folderRows.map(mapFolderRow);
  const target = allFolders.find((f) => f.id === params.id);
  const descendants = getDescendantFolderIds(params.id, allFolders);
  const idsToRemove = [params.id, ...descendants];

  const delFolder = db.prepare(
    `DELETE FROM folders WHERE id = ? AND user_id = ?`
  );
  const delDocs = db.prepare(
    `DELETE FROM documents WHERE folder_id = ? AND user_id = ?`
  );

  for (const fid of idsToRemove) {
    delDocs.run(fid, user.id);
    delFolder.run(fid, user.id);
  }

  if (target) {
    logActivity(
      user.id,
      "folder_deleted",
      "folder",
      params.id,
      `Удалена папка «${target.name}»`
    );
  }

  const remainingFolders = db
    .prepare(`SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC`)
    .all(user.id)
    .map(mapFolderRow);
  const remainingDocs = db
    .prepare(
      `SELECT * FROM documents WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id)
    .map(mapDocumentRow);

  return NextResponse.json({
    folders: remainingFolders,
    documents: remainingDocs,
  });
}

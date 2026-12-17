import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { generateId, getDb, logActivity, mapFolderRow } from "@/lib/db/sqlite";
import { DocumentTemplateId } from "@/types/document";

export async function GET() {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC`
    )
    .all(user.id);

  return NextResponse.json({ folders: rows.map(mapFolderRow) });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      parentId?: string | null;
      defaultTemplateType?: DocumentTemplateId | null;
    };

    const name = (body.name ?? "").trim() || "Новая папка";
    const id = generateId("folder");
    const now = new Date().toISOString();

    const db = getDb();
    db.prepare(
      `INSERT INTO folders (id, user_id, name, parent_id, default_template_type, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.id,
      name,
      body.parentId ?? null,
      body.defaultTemplateType ?? null,
      now
    );

    logActivity(user.id, "folder_created", "folder", id, `Создана папка «${name}»`);

    const allRows = db
      .prepare(
        `SELECT * FROM folders WHERE user_id = ? ORDER BY created_at ASC`
      )
      .all(user.id);
    const createdRow = db
      .prepare(`SELECT * FROM folders WHERE id = ? AND user_id = ?`)
      .get(id, user.id);

    return NextResponse.json(
      {
        folder: createdRow ? mapFolderRow(createdRow) : null,
        folders: allRows.map(mapFolderRow),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/folders error:", error);
    return NextResponse.json(
      { error: "Ошибка создания папки." },
      { status: 500 }
    );
  }
}

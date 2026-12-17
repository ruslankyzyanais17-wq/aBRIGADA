import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { getDb, logActivity, mapProjectRow } from "@/lib/db/sqlite";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const existing = db
    .prepare(`SELECT * FROM projects WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = (await request.json()) as {
    name?: string;
    address?: string;
    city?: string;
    cadastralNumber?: string;
    permitNumber?: string;
    customerOrg?: string;
    contractorOrg?: string;
    status?: "active" | "completed" | "paused";
  };

  const now = new Date().toISOString();
  const name = (body.name ?? String(existing.name)).trim();
  db.prepare(
    `UPDATE projects SET
      name = ?, address = ?, city = ?, cadastral_number = ?, permit_number = ?,
      customer_org = ?, contractor_org = ?, status = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    name,
    (body.address ?? String(existing.address ?? "")).trim(),
    (body.city ?? String(existing.city ?? "г. Астана")).trim(),
    (body.cadastralNumber ?? String(existing.cadastral_number ?? "")).trim(),
    (body.permitNumber ?? String(existing.permit_number ?? "")).trim(),
    (body.customerOrg ?? String(existing.customer_org ?? "")).trim(),
    (body.contractorOrg ?? String(existing.contractor_org ?? "")).trim(),
    body.status ?? String(existing.status ?? "active"),
    now,
    params.id,
    user.id
  );

  const rows = db
    .prepare(
      `SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ projects: rows.map(mapProjectRow) });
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
  const existing = db
    .prepare(`SELECT name FROM projects WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);

  db.prepare(`DELETE FROM projects WHERE id = ? AND user_id = ?`).run(
    params.id,
    user.id
  );

  if (existing) {
    logActivity(
      user.id,
      "project_deleted",
      "project",
      params.id,
      `Удалён объект «${String(existing.name)}»`
    );
  }

  const rows = db
    .prepare(
      `SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ projects: rows.map(mapProjectRow) });
}

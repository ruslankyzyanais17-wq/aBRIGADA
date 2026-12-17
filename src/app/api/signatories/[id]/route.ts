import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { getDb, logActivity, mapSignatoryRow } from "@/lib/db/sqlite";
import { SignatoryRole } from "@/types/document";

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
    .prepare(`SELECT * FROM signatories WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const body = (await request.json()) as {
    role?: SignatoryRole;
    fullName?: string;
    position?: string;
    organization?: string;
    bin?: string;
    attestationNumber?: string;
    orderInfo?: string;
    phone?: string;
    email?: string;
    isDefault?: boolean;
  };

  const role = body.role ?? (String(existing.role) as SignatoryRole);
  const fullName = (body.fullName ?? String(existing.full_name)).trim();
  const isDefault =
    body.isDefault !== undefined
      ? body.isDefault
        ? 1
        : 0
      : Number(existing.is_default ?? 0);

  if (isDefault) {
    db.prepare(
      `UPDATE signatories SET is_default = 0 WHERE user_id = ? AND role = ? AND id != ?`
    ).run(user.id, role, params.id);
  }

  const now = new Date().toISOString();
  db.prepare(
    `UPDATE signatories SET
      role = ?, full_name = ?, position = ?, organization = ?, bin = ?,
      attestation_number = ?, order_info = ?, phone = ?, email = ?, is_default = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    role,
    fullName,
    (body.position ?? String(existing.position ?? "")).trim(),
    (body.organization ?? String(existing.organization ?? "")).trim(),
    (body.bin ?? String(existing.bin ?? "")).trim(),
    (body.attestationNumber ?? String(existing.attestation_number ?? "")).trim(),
    (body.orderInfo ?? String(existing.order_info ?? "")).trim(),
    (body.phone ?? String(existing.phone ?? "")).trim(),
    (body.email ?? String(existing.email ?? "")).trim(),
    isDefault,
    now,
    params.id,
    user.id
  );

  logActivity(
    user.id,
    "signatory_updated",
    "signatory",
    params.id,
    `Обновлён участник: ${fullName}`
  );

  const rows = db
    .prepare(
      `SELECT * FROM signatories WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ signatories: rows.map(mapSignatoryRow) });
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
    .prepare(`SELECT full_name FROM signatories WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);

  db.prepare(`DELETE FROM signatories WHERE id = ? AND user_id = ?`).run(
    params.id,
    user.id
  );

  if (existing) {
    logActivity(
      user.id,
      "signatory_deleted",
      "signatory",
      params.id,
      `Удалён участник: ${String(existing.full_name)}`
    );
  }

  const rows = db
    .prepare(
      `SELECT * FROM signatories WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ signatories: rows.map(mapSignatoryRow) });
}

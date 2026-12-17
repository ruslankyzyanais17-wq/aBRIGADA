import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { getDb, mapCertificateRow } from "@/lib/db/sqlite";

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  db.prepare(
    `DELETE FROM material_certificates WHERE id = ? AND user_id = ?`
  ).run(params.id, user.id);

  const rows = db
    .prepare(
      `SELECT * FROM material_certificates WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ certificates: rows.map(mapCertificateRow) });
}

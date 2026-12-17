import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import {
  generateId,
  getDb,
  logActivity,
  mapCertificateRow,
} from "@/lib/db/sqlite";

export async function GET() {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM material_certificates WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ certificates: rows.map(mapCertificateRow) });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    materialName?: string;
    standardCode?: string;
    certificateNumber?: string;
    supplier?: string;
    validUntil?: string;
  };

  const materialName = (body.materialName ?? "").trim();
  if (!materialName) {
    return NextResponse.json(
      { error: "Укажите наименование материала." },
      { status: 400 }
    );
  }

  const id = generateId("cert");
  const now = new Date().toISOString();
  const db = getDb();
  db.prepare(
    `INSERT INTO material_certificates
      (id, user_id, material_name, standard_code, certificate_number, supplier, valid_until, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.id,
    materialName,
    (body.standardCode ?? "").trim(),
    (body.certificateNumber ?? "").trim(),
    (body.supplier ?? "").trim(),
    (body.validUntil ?? "").trim(),
    now
  );

  logActivity(
    user.id,
    "certificate_added",
    "certificate",
    id,
    `Добавлен сертификат: ${materialName}`
  );

  const rows = db
    .prepare(
      `SELECT * FROM material_certificates WHERE user_id = ? ORDER BY created_at DESC`
    )
    .all(user.id);

  return NextResponse.json(
    { certificates: rows.map(mapCertificateRow) },
    { status: 201 }
  );
}

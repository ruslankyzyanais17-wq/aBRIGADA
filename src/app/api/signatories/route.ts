import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import {
  generateId,
  getDb,
  logActivity,
  mapSignatoryRow,
} from "@/lib/db/sqlite";
import { SignatoryRole } from "@/types/document";

const VALID_ROLES = new Set<SignatoryRole>([
  "customer",
  "contractor",
  "techSupervision",
  "authorSupervision",
  "gip",
  "subcontractor",
  "siteManager",
  "ptoEngineer",
  "geodesist",
]);

export async function GET() {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM signatories WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ signatories: rows.map(mapSignatoryRow) });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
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

    const role: SignatoryRole =
      body.role && VALID_ROLES.has(body.role) ? body.role : "contractor";
    const fullName = (body.fullName ?? "").trim();

    if (!fullName) {
      return NextResponse.json(
        { error: "Укажите ФИО участника." },
        { status: 400 }
      );
    }

    const db = getDb();
    const now = new Date().toISOString();
    const id = generateId("sig");
    const isDefault = body.isDefault ? 1 : 0;

    if (isDefault) {
      db.prepare(
        `UPDATE signatories SET is_default = 0 WHERE user_id = ? AND role = ?`
      ).run(user.id, role);
    }

    db.prepare(
      `INSERT INTO signatories
        (id, user_id, role, full_name, position, organization, bin, attestation_number, order_info, phone, email, is_default, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      user.id,
      role,
      fullName,
      (body.position ?? "").trim(),
      (body.organization ?? "").trim(),
      (body.bin ?? "").trim(),
      (body.attestationNumber ?? "").trim(),
      (body.orderInfo ?? "").trim(),
      (body.phone ?? "").trim(),
      (body.email ?? "").trim(),
      isDefault,
      now,
      now
    );

    logActivity(
      user.id,
      "signatory_added",
      "signatory",
      id,
      `Добавлен участник: ${fullName} (${role})`
    );

    const rows = db
      .prepare(
        `SELECT * FROM signatories WHERE user_id = ? ORDER BY is_default DESC, created_at DESC`
      )
      .all(user.id);
    const created = db
      .prepare(`SELECT * FROM signatories WHERE id = ?`)
      .get(id);

    return NextResponse.json(
      {
        signatory: created ? mapSignatoryRow(created) : null,
        signatories: rows.map(mapSignatoryRow),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/signatories error:", error);
    return NextResponse.json(
      { error: "Ошибка сохранения участника." },
      { status: 500 }
    );
  }
}

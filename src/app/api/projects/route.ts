import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import {
  generateId,
  getDb,
  logActivity,
  mapProjectRow,
} from "@/lib/db/sqlite";

export async function GET() {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ projects: rows.map(mapProjectRow) });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  const name = (body.name ?? "").trim();
  if (!name) {
    return NextResponse.json(
      { error: "Укажите название объекта строительства." },
      { status: 400 }
    );
  }

  const id = generateId("proj");
  const now = new Date().toISOString();
  const db = getDb();
  db.prepare(
    `INSERT INTO projects
      (id, user_id, name, address, city, cadastral_number, permit_number, customer_org, contractor_org, status, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.id,
    name,
    (body.address ?? "").trim(),
    (body.city ?? "").trim() || "г. Астана",
    (body.cadastralNumber ?? "").trim(),
    (body.permitNumber ?? "").trim(),
    (body.customerOrg ?? "").trim(),
    (body.contractorOrg ?? "").trim(),
    body.status || "active",
    now,
    now
  );

  logActivity(
    user.id,
    "project_added",
    "project",
    id,
    `Добавлен объект строительства «${name}»`
  );

  const rows = db
    .prepare(
      `SELECT * FROM projects WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ projects: rows.map(mapProjectRow) }, { status: 201 });
}

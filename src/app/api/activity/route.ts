import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { getDb, mapActivityLogRow } from "@/lib/db/sqlite";

export async function GET() {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM activity_logs WHERE user_id = ? ORDER BY created_at DESC LIMIT 50`
    )
    .all(user.id);

  return NextResponse.json({ logs: rows.map(mapActivityLogRow) });
}

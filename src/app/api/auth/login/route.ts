import { NextRequest, NextResponse } from "next/server";
import { getDb, mapUserRow } from "@/lib/db/sqlite";
import {
  createSession,
  setSessionCookie,
  verifyPassword,
} from "@/lib/db/auth";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";

    if (!email || !password) {
      return NextResponse.json(
        { error: "Введите email и пароль." },
        { status: 400 }
      );
    }

    const db = getDb();
    const row = db
      .prepare(`SELECT * FROM users WHERE email = ?`)
      .get(email);

    if (!row || !verifyPassword(password, String(row.password_hash))) {
      return NextResponse.json(
        { error: "Неверный email или пароль." },
        { status: 401 }
      );
    }

    const user = mapUserRow(row);
    const session = createSession(user.id);
    setSessionCookie(session.token, session.expiresAt);

    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    console.error("POST /api/auth/login error:", error);
    return NextResponse.json(
      { error: "Ошибка при входе в систему." },
      { status: 500 }
    );
  }
}

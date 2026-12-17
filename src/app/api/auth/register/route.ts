import { NextRequest, NextResponse } from "next/server";
import {
  generateId,
  getDb,
  mapUserRow,
  seedNewUserWorkspace,
} from "@/lib/db/sqlite";
import {
  createSession,
  hashPassword,
  setSessionCookie,
} from "@/lib/db/auth";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      fullName?: string;
      position?: string;
      organization?: string;
      bin?: string;
      phone?: string;
      city?: string;
    };

    const email = (body.email ?? "").trim().toLowerCase();
    const password = body.password ?? "";
    const fullName = (body.fullName ?? "").trim();

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "Укажите корректный email." },
        { status: 400 }
      );
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Пароль должен содержать минимум 6 символов." },
        { status: 400 }
      );
    }
    if (!fullName) {
      return NextResponse.json(
        { error: "Укажите ФИО." },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db
      .prepare(`SELECT id FROM users WHERE email = ?`)
      .get(email);
    if (existing) {
      return NextResponse.json(
        { error: "Пользователь с таким email уже зарегистрирован." },
        { status: 409 }
      );
    }

    const userId = generateId("usr");
    const now = new Date().toISOString();
    const passwordHash = hashPassword(password);
    const position = (body.position ?? "").trim();
    const organization = (body.organization ?? "").trim();
    const bin = (body.bin ?? "").trim();
    const phone = (body.phone ?? "").trim();
    const city = (body.city ?? "").trim() || "г. Астана";

    db.prepare(
      `INSERT INTO users
        (id, email, password_hash, full_name, position, organization, bin, phone, city, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      userId,
      email,
      passwordHash,
      fullName,
      position,
      organization,
      bin,
      phone,
      city,
      now,
      now
    );

    seedNewUserWorkspace(userId, fullName, organization);

    const session = createSession(userId);
    setSessionCookie(session.token, session.expiresAt);

    const userRow = db
      .prepare(`SELECT * FROM users WHERE id = ?`)
      .get(userId);

    return NextResponse.json(
      { user: userRow ? mapUserRow(userRow) : null },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/auth/register error:", error);
    return NextResponse.json(
      { error: "Ошибка при регистрации пользователя." },
      { status: 500 }
    );
  }
}

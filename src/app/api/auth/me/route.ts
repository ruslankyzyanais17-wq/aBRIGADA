import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { getDb, logActivity, mapUserRow } from "@/lib/db/sqlite";

export async function GET() {
  try {
    const user = getSessionUser();
    return NextResponse.json({ user }, { status: 200 });
  } catch (error) {
    console.error("GET /api/auth/me error:", error);
    return NextResponse.json({ user: null }, { status: 200 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = getSessionUser();
    if (!user) {
      return NextResponse.json({ error: "Необходима авторизация." }, { status: 401 });
    }

    const body = (await request.json()) as {
      fullName?: string;
      position?: string;
      organization?: string;
      bin?: string;
      phone?: string;
      city?: string;
    };

    const fullName = (body.fullName ?? user.fullName).trim();
    if (!fullName) {
      return NextResponse.json(
        { error: "ФИО не может быть пустым." },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const db = getDb();
    db.prepare(
      `UPDATE users
       SET full_name = ?, position = ?, organization = ?, bin = ?, phone = ?, city = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      fullName,
      (body.position ?? user.position).trim(),
      (body.organization ?? user.organization).trim(),
      (body.bin ?? user.bin).trim(),
      (body.phone ?? user.phone).trim(),
      (body.city ?? user.city).trim() || "г. Астана",
      now,
      user.id
    );

    logActivity(
      user.id,
      "profile_updated",
      "user",
      user.id,
      `Обновлены данные профиля (${fullName})`
    );

    const updatedRow = db
      .prepare(`SELECT * FROM users WHERE id = ?`)
      .get(user.id);

    return NextResponse.json(
      { user: updatedRow ? mapUserRow(updatedRow) : user },
      { status: 200 }
    );
  } catch (error) {
    console.error("PATCH /api/auth/me error:", error);
    return NextResponse.json(
      { error: "Ошибка обновления профиля." },
      { status: 500 }
    );
  }
}

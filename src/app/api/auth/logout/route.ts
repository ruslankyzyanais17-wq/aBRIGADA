import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  clearSessionCookie,
  deleteSession,
  SESSION_COOKIE_NAME,
} from "@/lib/db/auth";

export async function POST() {
  try {
    const token = cookies().get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      deleteSession(token);
    }
    clearSessionCookie();
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error) {
    console.error("POST /api/auth/logout error:", error);
    clearSessionCookie();
    return NextResponse.json({ ok: true }, { status: 200 });
  }
}

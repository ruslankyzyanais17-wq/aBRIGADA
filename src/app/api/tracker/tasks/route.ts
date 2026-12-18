import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { generateId, getDb, logActivity } from "@/lib/db/sqlite";
import {
  ensureTasksTable,
  listOrSeedTasksForUser,
  mapTaskRow,
} from "@/lib/db/trackerDb";
import { ConstructionTask } from "@/types/document";

export async function GET() {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tasks = listOrSeedTasksForUser(user.id);
  return NextResponse.json({ tasks });
}

export async function POST(request: NextRequest) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensureTasksTable();
  const body = (await request.json()) as Partial<ConstructionTask>;
  const title = (body.title ?? "").trim();

  if (!title) {
    return NextResponse.json(
      { error: "Укажите название задачи строительства." },
      { status: 400 }
    );
  }

  const id = generateId("task");
  const now = new Date().toISOString();
  const status = body.status || "planned";
  const progress =
    status === "done"
      ? 100
      : Math.max(0, Math.min(100, Number(body.progress ?? 0)));

  const db = getDb();
  db.prepare(
    `INSERT INTO construction_tasks
      (id, user_id, project_key, project_name, title, description, stage, status, progress, priority,
       assignee, due_date, blocker_reason, linked_template_id, checklist_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    user.id,
    (body.projectKey ?? "nomad-residence-block-a").trim(),
    (body.projectName ?? "ЖК «Nomad Residence», Блок А (16 этажей)").trim(),
    title,
    (body.description ?? "").trim(),
    body.stage || "frame",
    status,
    progress,
    body.priority || "medium",
    (body.assignee ?? "").trim(),
    (body.dueDate ?? "").trim(),
    (body.blockerReason ?? "").trim(),
    body.linkedTemplateId ?? null,
    JSON.stringify(Array.isArray(body.checklist) ? body.checklist : []),
    now,
    now
  );

  logActivity(
    user.id,
    "task_created",
    "task",
    id,
    `Добавлена задача в планировщик: «${title}»`
  );

  const rows = db
    .prepare(
      `SELECT * FROM construction_tasks WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json(
    { tasks: rows.map(mapTaskRow), createdId: id },
    { status: 201 }
  );
}

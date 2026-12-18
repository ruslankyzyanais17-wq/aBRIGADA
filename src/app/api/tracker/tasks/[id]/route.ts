import { NextRequest, NextResponse } from "next/server";
import { getSessionUser } from "@/lib/db/auth";
import { getDb, logActivity } from "@/lib/db/sqlite";
import { ensureTasksTable, mapTaskRow } from "@/lib/db/trackerDb";
import { ConstructionTask } from "@/types/document";

interface Params {
  params: { id: string };
}

export async function PATCH(request: NextRequest, { params }: Params) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensureTasksTable();
  const db = getDb();
  const existingRow = db
    .prepare(`SELECT * FROM construction_tasks WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);

  if (!existingRow) {
    return NextResponse.json({ error: "Задача не найдена" }, { status: 404 });
  }

  const existing = mapTaskRow(existingRow);
  const body = (await request.json()) as Partial<ConstructionTask>;

  const nextStatus = body.status ?? existing.status;
  let nextProgress =
    body.progress !== undefined
      ? Math.max(0, Math.min(100, Number(body.progress)))
      : existing.progress;

  if (nextStatus === "done" && body.progress === undefined) {
    nextProgress = 100;
  }

  const now = new Date().toISOString();

  db.prepare(
    `UPDATE construction_tasks
     SET project_key = ?, project_name = ?, title = ?, description = ?, stage = ?, status = ?,
         progress = ?, priority = ?, assignee = ?, due_date = ?, blocker_reason = ?,
         linked_template_id = ?, checklist_json = ?, updated_at = ?
     WHERE id = ? AND user_id = ?`
  ).run(
    body.projectKey ?? existing.projectKey,
    body.projectName ?? existing.projectName,
    (body.title ?? existing.title).trim(),
    (body.description ?? existing.description).trim(),
    body.stage ?? existing.stage,
    nextStatus,
    nextProgress,
    body.priority ?? existing.priority,
    (body.assignee ?? existing.assignee).trim(),
    (body.dueDate ?? existing.dueDate).trim(),
    (body.blockerReason ?? existing.blockerReason).trim(),
    body.linkedTemplateId !== undefined
      ? body.linkedTemplateId
      : existing.linkedTemplateId,
    JSON.stringify(body.checklist ?? existing.checklist),
    now,
    params.id,
    user.id
  );

  const rows = db
    .prepare(
      `SELECT * FROM construction_tasks WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ tasks: rows.map(mapTaskRow) });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const user = getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  ensureTasksTable();
  const db = getDb();
  const existingRow = db
    .prepare(`SELECT title FROM construction_tasks WHERE id = ? AND user_id = ?`)
    .get(params.id, user.id);

  if (!existingRow) {
    return NextResponse.json({ error: "Задача не найдена" }, { status: 404 });
  }

  db.prepare(`DELETE FROM construction_tasks WHERE id = ? AND user_id = ?`).run(
    params.id,
    user.id
  );

  logActivity(
    user.id,
    "task_deleted",
    "task",
    params.id,
    `Удалена задача планировщика: «${String(existingRow.title)}»`
  );

  const rows = db
    .prepare(
      `SELECT * FROM construction_tasks WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(user.id);

  return NextResponse.json({ tasks: rows.map(mapTaskRow) });
}

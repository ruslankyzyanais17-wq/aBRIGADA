import {
  ConstructionStageId,
  ConstructionTask,
  DocumentTemplateId,
  TaskChecklistItem,
  TaskPriority,
  TrackerColumnId,
} from "@/types/document";
import { INITIAL_TRACKER_TASKS } from "@/data/trackerDefaults";
import { generateId, getDb } from "./sqlite";

let tableInitialized = false;

export function ensureTasksTable(): void {
  if (tableInitialized) return;
  const db = getDb();
  db.exec(`
    CREATE TABLE IF NOT EXISTS construction_tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      project_key TEXT NOT NULL,
      project_name TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      stage TEXT NOT NULL DEFAULT 'frame',
      status TEXT NOT NULL DEFAULT 'planned',
      progress INTEGER NOT NULL DEFAULT 0,
      priority TEXT NOT NULL DEFAULT 'medium',
      assignee TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL DEFAULT '',
      blocker_reason TEXT NOT NULL DEFAULT '',
      linked_template_id TEXT,
      checklist_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_tasks_user ON construction_tasks(user_id);
  `);
  tableInitialized = true;
}

export function mapTaskRow(row: Record<string, unknown>): ConstructionTask {
  let checklist: TaskChecklistItem[] = [];
  try {
    const parsed = JSON.parse(String(row.checklist_json ?? "[]"));
    if (Array.isArray(parsed)) checklist = parsed;
  } catch {
    checklist = [];
  }

  return {
    id: String(row.id),
    projectKey: String(row.project_key ?? ""),
    projectName: String(row.project_name ?? ""),
    title: String(row.title ?? ""),
    description: String(row.description ?? ""),
    stage: (String(row.stage) as ConstructionStageId) || "frame",
    status: (String(row.status) as TrackerColumnId) || "planned",
    progress: Math.max(0, Math.min(100, Number(row.progress ?? 0))),
    priority: (String(row.priority) as TaskPriority) || "medium",
    assignee: String(row.assignee ?? ""),
    dueDate: String(row.due_date ?? ""),
    blockerReason: String(row.blocker_reason ?? ""),
    linkedTemplateId: row.linked_template_id
      ? (String(row.linked_template_id) as DocumentTemplateId)
      : null,
    checklist,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export function listOrSeedTasksForUser(userId: string): ConstructionTask[] {
  ensureTasksTable();
  const db = getDb();

  const existing = db
    .prepare(
      `SELECT * FROM construction_tasks WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(userId);

  if (existing.length > 0) {
    return existing.map(mapTaskRow);
  }

  const now = new Date().toISOString();
  const insertTask = db.prepare(
    `INSERT INTO construction_tasks
      (id, user_id, project_key, project_name, title, description, stage, status, progress, priority,
       assignee, due_date, blocker_reason, linked_template_id, checklist_json, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );

  for (const task of INITIAL_TRACKER_TASKS) {
    insertTask.run(
      generateId("task"),
      userId,
      task.projectKey,
      task.projectName,
      task.title,
      task.description,
      task.stage,
      task.status,
      task.progress,
      task.priority,
      task.assignee,
      task.dueDate,
      task.blockerReason,
      task.linkedTemplateId,
      JSON.stringify(task.checklist),
      now,
      now
    );
  }

  const seeded = db
    .prepare(
      `SELECT * FROM construction_tasks WHERE user_id = ? ORDER BY updated_at DESC`
    )
    .all(userId);
  return seeded.map(mapTaskRow);
}

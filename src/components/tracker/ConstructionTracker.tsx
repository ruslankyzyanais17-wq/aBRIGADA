"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  Database,
  FilePlus2,
  GripVertical,
  Hammer,
  Kanban,
  PauseCircle,
  Pencil,
  Plus,
  RotateCcw,
  User,
} from "lucide-react";
import {
  ConstructionProjectRecord,
  ConstructionStageId,
  ConstructionTask,
  TaskPriority,
  TrackerColumnId,
} from "@/types/document";
import {
  CONSTRUCTION_STAGES,
  DEFAULT_TRACKER_PROJECT_KEY,
  INITIAL_TRACKER_TASKS,
  TRACKER_COLUMNS,
} from "@/data/trackerDefaults";
import { useAuth } from "@/lib/auth/AuthContext";
import { formatRuDate } from "@/lib/utils";
import { TaskModal } from "./TaskModal";

const TRACKER_LOCAL_STORAGE_KEY = "abrigada_tracker_tasks_v1";

const PRIORITY_META: Record<
  TaskPriority,
  { label: string; className: string }
> = {
  low: { label: "Низкий", className: "bg-slate-100 text-slate-600" },
  medium: { label: "Средний", className: "bg-sky-50 text-sky-800" },
  high: { label: "Высокий", className: "bg-amber-50 text-amber-800" },
  critical: { label: "Критический", className: "bg-red-50 text-red-700" },
};

function loadGuestTasks(): ConstructionTask[] {
  if (typeof window === "undefined") return INITIAL_TRACKER_TASKS;
  try {
    const raw = window.localStorage.getItem(TRACKER_LOCAL_STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        TRACKER_LOCAL_STORAGE_KEY,
        JSON.stringify(INITIAL_TRACKER_TASKS)
      );
      return INITIAL_TRACKER_TASKS;
    }
    const parsed = JSON.parse(raw) as ConstructionTask[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : INITIAL_TRACKER_TASKS;
  } catch {
    return INITIAL_TRACKER_TASKS;
  }
}

function saveGuestTasks(tasks: ConstructionTask[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TRACKER_LOCAL_STORAGE_KEY, JSON.stringify(tasks));
}

export function ConstructionTracker() {
  const { user, loading: authLoading } = useAuth();
  const [tasks, setTasks] = useState<ConstructionTask[]>([]);
  const [dbProjects, setDbProjects] = useState<ConstructionProjectRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [selectedProjectKey, setSelectedProjectKey] = useState<string>(
    DEFAULT_TRACKER_PROJECT_KEY
  );
  const [stageFilter, setStageFilter] = useState<ConstructionStageId | "all">(
    "all"
  );

  // Drag & Drop State
  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] =
    useState<TrackerColumnId | null>(null);

  // Modal State
  const [modalState, setModalState] = useState<{
    mode: "create" | "edit";
    task: Partial<ConstructionTask>;
  } | null>(null);

  useEffect(() => {
    if (authLoading) return;
    let cancelled = false;

    const load = async () => {
      if (user) {
        try {
          const [tasksRes, projectsRes] = await Promise.all([
            fetch("/api/tracker/tasks", { cache: "no-store" }),
            fetch("/api/projects", { cache: "no-store" }),
          ]);
          if (cancelled) return;
          if (tasksRes.ok) {
            const data = (await tasksRes.json()) as {
              tasks: ConstructionTask[];
            };
            setTasks(data.tasks);
          } else {
            setTasks(loadGuestTasks());
          }
          if (projectsRes.ok) {
            const pData = (await projectsRes.json()) as {
              projects: ConstructionProjectRecord[];
            };
            setDbProjects(pData.projects);
          }
        } catch {
          if (!cancelled) setTasks(loadGuestTasks());
        }
      } else {
        setTasks(loadGuestTasks());
      }
      if (!cancelled) setLoaded(true);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  // Unique projects list (combining tasks + user's DB projects)
  const projectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of tasks) {
      if (!map.has(t.projectKey)) {
        map.set(t.projectKey, t.projectName);
      }
    }
    for (const p of dbProjects) {
      if (!Array.from(map.values()).includes(p.name)) {
        map.set(p.id, p.name);
      }
    }
    if (map.size === 0) {
      map.set(
        DEFAULT_TRACKER_PROJECT_KEY,
        "ЖК «Nomad Residence», Блок А (16 этажей)"
      );
    }
    return Array.from(map.entries()).map(([key, name]) => ({ key, name }));
  }, [tasks, dbProjects]);

  useEffect(() => {
    if (
      loaded &&
      projectOptions.length > 0 &&
      !projectOptions.some((p) => p.key === selectedProjectKey)
    ) {
      setSelectedProjectKey(projectOptions[0].key);
    }
  }, [loaded, projectOptions, selectedProjectKey]);

  const selectedProjectName =
    projectOptions.find((p) => p.key === selectedProjectKey)?.name ??
    "ЖК «Nomad Residence», Блок А (16 этажей)";

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectKey === selectedProjectKey),
    [tasks, selectedProjectKey]
  );

  const visibleTasks = useMemo(() => {
    if (stageFilter === "all") return projectTasks;
    return projectTasks.filter((t) => t.stage === stageFilter);
  }, [projectTasks, stageFilter]);

  // Compute stage-level progress & overall object progress (%)
  const stageStats = useMemo(() => {
    return CONSTRUCTION_STAGES.map((stage) => {
      const stageTasks = projectTasks.filter((t) => t.stage === stage.id);
      const count = stageTasks.length;
      const avgProgress =
        count > 0
          ? Math.round(
              stageTasks.reduce((sum, item) => sum + item.progress, 0) / count
            )
          : 0;
      const blockedCount = stageTasks.filter(
        (t) => t.status === "blocked"
      ).length;
      const activeCount = stageTasks.filter(
        (t) => t.status === "in_progress" || t.status === "review"
      ).length;
      const isDone = count > 0 && stageTasks.every((t) => t.status === "done");

      return {
        ...stage,
        count,
        progress: avgProgress,
        blockedCount,
        activeCount,
        isDone,
      };
    });
  }, [projectTasks]);

  const overallProgress = useMemo(() => {
    if (projectTasks.length === 0) return 0;
    const sum = projectTasks.reduce((acc, item) => acc + item.progress, 0);
    return Math.round(sum / projectTasks.length);
  }, [projectTasks]);

  // Determine which stage the object is currently on
  const currentActiveStage = useMemo(() => {
    const blockedStage = stageStats.find((s) => s.blockedCount > 0);
    if (blockedStage) return blockedStage;
    const inProgressStage = stageStats.find((s) => s.activeCount > 0);
    if (inProgressStage) return inProgressStage;
    const firstIncomplete = stageStats.find((s) => s.count > 0 && !s.isDone);
    if (firstIncomplete) return firstIncomplete;
    return stageStats[stageStats.length - 1];
  }, [stageStats]);

  const blockedTasks = useMemo(
    () => projectTasks.filter((t) => t.status === "blocked"),
    [projectTasks]
  );

  const activeTasks = useMemo(
    () => projectTasks.filter((t) => t.status === "in_progress"),
    [projectTasks]
  );

  /* ==========================================================================
   * CRUD Operations (SQLite when logged in, LocalStorage in guest mode)
   * ======================================================================== */

  const handleSaveTask = async (payload: Partial<ConstructionTask>) => {
    const isEdit = Boolean(payload.id);

    if (user) {
      const url = isEdit
        ? `/api/tracker/tasks/${encodeURIComponent(payload.id!)}`
        : "/api/tracker/tasks";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const data = (await res.json()) as { tasks: ConstructionTask[] };
        setTasks(data.tasks);
      }
    } else {
      const now = new Date().toISOString();
      let next: ConstructionTask[];
      if (isEdit) {
        next = tasks.map((t) =>
          t.id === payload.id
            ? {
                ...t,
                ...payload,
                updatedAt: now,
              }
            : t
        );
      } else {
        const created: ConstructionTask = {
          id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          projectKey: payload.projectKey || selectedProjectKey,
          projectName: payload.projectName || selectedProjectName,
          title: payload.title || "Новая задача",
          description: payload.description || "",
          stage: payload.stage || "frame",
          status: payload.status || "planned",
          progress: payload.status === "done" ? 100 : payload.progress ?? 0,
          priority: payload.priority || "medium",
          assignee: payload.assignee || "",
          dueDate: payload.dueDate || "",
          blockerReason: payload.blockerReason || "",
          linkedTemplateId: payload.linkedTemplateId ?? null,
          checklist: payload.checklist ?? [],
          createdAt: now,
          updatedAt: now,
        };
        next = [created, ...tasks];
      }
      setTasks(next);
      saveGuestTasks(next);
    }

    setModalState(null);
  };

  const handleDeleteTask = async (taskId: string) => {
    if (user) {
      const res = await fetch(
        `/api/tracker/tasks/${encodeURIComponent(taskId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const data = (await res.json()) as { tasks: ConstructionTask[] };
        setTasks(data.tasks);
      }
    } else {
      const next = tasks.filter((t) => t.id !== taskId);
      setTasks(next);
      saveGuestTasks(next);
    }
    setModalState(null);
  };

  const handleMoveTaskColumn = async (
    taskId: string,
    targetColumn: TrackerColumnId
  ) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task || task.status === targetColumn) return;

    const nextProgress =
      targetColumn === "done"
        ? 100
        : targetColumn === "planned"
        ? 0
        : task.progress === 0
        ? 25
        : task.progress === 100
        ? 85
        : task.progress;

    await handleSaveTask({
      id: task.id,
      status: targetColumn,
      progress: nextProgress,
    });
  };

  const handleResetDemo = () => {
    if (user) return;
    setTasks(INITIAL_TRACKER_TASKS);
    saveGuestTasks(INITIAL_TRACKER_TASKS);
    setSelectedProjectKey(DEFAULT_TRACKER_PROJECT_KEY);
    setStageFilter("all");
  };

  return (
    <div className="space-y-6">
      {/* Header & Project Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-navy-950">
              Ход строительства и Trello-планировщик
            </h1>
            {user && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Database className="w-3 h-3" />
                SQLite DB
              </span>
            )}
          </div>
          <p className="text-sm text-graphite-600 mt-1">
            Отслеживайте стадию объекта, процент готовности, текущие СМР и точки
            остановки (блокеры) на интерактивной Kanban-доске
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 bg-white border border-graphite-300 rounded-lg px-3 py-2 shadow-sm">
            <Building2 className="w-4 h-4 text-navy-800 shrink-0" />
            <select
              value={selectedProjectKey}
              onChange={(e) => {
                setSelectedProjectKey(e.target.value);
                setStageFilter("all");
              }}
              aria-label="Выбор объекта строительства"
              className="text-xs font-bold text-navy-950 bg-transparent focus:outline-none max-w-[280px]"
            >
              {projectOptions.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {!user && (
            <button
              type="button"
              onClick={handleResetDemo}
              title="Восстановить демо-задачи"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-200 bg-white text-xs font-medium text-graphite-600 hover:bg-graphite-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Сброс демо</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              setModalState({
                mode: "create",
                task: {
                  projectKey: selectedProjectKey,
                  projectName: selectedProjectName,
                  stage: stageFilter === "all" ? "frame" : stageFilter,
                  status: "in_progress",
                  progress: 20,
                },
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Новая задача</span>
          </button>
        </div>
      </div>

      {/* HERO STATUS PANEL: Overall %, Current Stage, Active Works & Where It Stopped */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Overall Progress & Current Stage Card */}
        <div className="xl:col-span-5 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                Общая готовность объекта
              </span>
              <h2 className="text-base font-bold mt-1 leading-snug">
                {selectedProjectName}
              </h2>
            </div>
            <div className="text-right shrink-0">
              <div className="text-4xl font-extrabold tracking-tight text-white">
                {overallProgress}%
              </div>
              <div className="text-[11px] text-navy-200">
                {projectTasks.filter((t) => t.status === "done").length} из{" "}
                {projectTasks.length} этапов
              </div>
            </div>
          </div>

          {/* Main Percentage Bar */}
          <div className="space-y-2">
            <div className="w-full h-3 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400 transition-all duration-500"
                style={{ width: `${overallProgress}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 text-sky-200 font-semibold">
                <Hammer className="w-3.5 h-3.5" />
                Текущая стадия: {currentActiveStage?.label}
              </span>
              <span className="text-navy-200">
                В работе: <strong className="text-white">{activeTasks.length}</strong>{" "}
                • Остановлено:{" "}
                <strong className="text-red-300">{blockedTasks.length}</strong>
              </span>
            </div>
          </div>
        </div>

        {/* WHERE CONSTRUCTION STOPPED (Blockers) & CURRENT ACTIVE WORKS */}
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Where It Stopped / Blockers */}
          <div className="bg-white rounded-2xl border border-red-200 p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-red-100">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
                  <AlertOctagon className="w-4 h-4 text-red-600" />
                  Где остановилась стройка (Блокеры)
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700">
                  {blockedTasks.length}
                </span>
              </div>

              {blockedTasks.length === 0 ? (
                <div className="py-5 text-center space-y-1">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                  <p className="text-xs font-semibold text-graphite-700">
                    Остановок и критических блокеров нет
                  </p>
                  <p className="text-[11px] text-graphite-500">
                    Строительство идет по графику
                  </p>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2 max-h-[135px] overflow-y-auto pr-1">
                  {blockedTasks.map((bt) => {
                    const st = CONSTRUCTION_STAGES.find(
                      (s) => s.id === bt.stage
                    );
                    return (
                      <button
                        key={bt.id}
                        type="button"
                        onClick={() =>
                          setModalState({ mode: "edit", task: bt })
                        }
                        className="w-full text-left rounded-xl bg-red-50/70 hover:bg-red-50 border border-red-200/80 p-2.5 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-bold text-red-700">
                            {st?.shortLabel} • {bt.progress}%
                          </span>
                          <span className="text-[10px] text-red-600 font-semibold">
                            На паузе
                          </span>
                        </div>
                        <p className="text-xs font-bold text-graphite-900 mt-0.5 line-clamp-1">
                          {bt.title}
                        </p>
                        {bt.blockerReason && (
                          <p className="text-[11px] text-red-800 mt-1 line-clamp-2 leading-snug">
                            {bt.blockerReason}
                          </p>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Active Works Right Now */}
          <div className="bg-white rounded-2xl border border-graphite-200 p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-graphite-100">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-950">
                  <Clock className="w-4 h-4 text-sky-600" />
                  Какие работы ведутся сейчас
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800">
                  {activeTasks.length}
                </span>
              </div>

              {activeTasks.length === 0 ? (
                <div className="py-5 text-center text-xs text-graphite-500">
                  Нет активных работ в колонке «В работе»
                </div>
              ) : (
                <div className="mt-2.5 space-y-2 max-h-[135px] overflow-y-auto pr-1">
                  {activeTasks.map((at) => {
                    const st = CONSTRUCTION_STAGES.find(
                      (s) => s.id === at.stage
                    );
                    return (
                      <button
                        key={at.id}
                        type="button"
                        onClick={() =>
                          setModalState({ mode: "edit", task: at })
                        }
                        className="w-full text-left rounded-xl bg-graphite-50 hover:bg-navy-50/50 border border-graphite-200 p-2.5 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10.5px] font-semibold text-navy-800">
                            {st?.shortLabel}
                          </span>
                          <span className="text-[11px] font-mono font-bold text-sky-700">
                            {at.progress}%
                          </span>
                        </div>
                        <p className="text-xs font-bold text-graphite-900 mt-0.5 line-clamp-1">
                          {at.title}
                        </p>
                        <div className="w-full h-1.5 rounded-full bg-graphite-200 mt-1.5 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-sky-600"
                            style={{ width: `${at.progress}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 6-STAGE VISUAL PIPELINE (Filterable by clicking any stage) */}
      <div className="bg-white rounded-2xl border border-graphite-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-navy-950">
              Стадии строительства объекта (прогресс по этапам)
            </h2>
            <p className="text-xs text-graphite-500">
              Нажмите на любую стадию, чтобы отфильтровать карточки на
              Trello-доске ниже
            </p>
          </div>

          {stageFilter !== "all" && (
            <button
              type="button"
              onClick={() => setStageFilter("all")}
              className="px-2.5 py-1 rounded-lg bg-navy-50 text-navy-900 border border-navy-200 text-xs font-semibold hover:bg-navy-100"
            >
              Показать все стадии
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {stageStats.map((st) => {
            const isSelected = stageFilter === st.id;
            const isCurrent = currentActiveStage?.id === st.id;

            return (
              <button
                key={st.id}
                type="button"
                onClick={() =>
                  setStageFilter((prev) => (prev === st.id ? "all" : st.id))
                }
                className={`text-left rounded-xl border p-3 transition-all ${
                  isSelected
                    ? "border-navy-900 bg-navy-50 ring-2 ring-navy-900/15"
                    : st.blockedCount > 0
                    ? "border-red-300 bg-red-50/40 hover:border-red-400"
                    : st.isDone
                    ? "border-emerald-200 bg-emerald-50/40 hover:border-emerald-300"
                    : isCurrent
                    ? "border-sky-300 bg-sky-50/40 hover:border-sky-400"
                    : "border-graphite-200 bg-white hover:border-navy-300"
                }`}
              >
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-graphite-500">
                    Этап {st.order}
                  </span>
                  {st.blockedCount > 0 ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-700">
                      <PauseCircle className="w-3 h-3" />
                      Стоп
                    </span>
                  ) : st.isDone ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  ) : isCurrent ? (
                    <span className="text-[10px] font-bold text-sky-700">
                      Сейчас
                    </span>
                  ) : null}
                </div>

                <div className="text-xs font-bold text-navy-950 truncate">
                  {st.shortLabel}
                </div>

                <div className="mt-2 flex items-center justify-between text-[11px]">
                  <span className="text-graphite-500">{st.count} задач</span>
                  <span className="font-mono font-bold text-navy-900">
                    {st.progress}%
                  </span>
                </div>

                <div className="w-full h-1.5 rounded-full bg-graphite-200 mt-1 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      st.blockedCount > 0
                        ? "bg-red-500"
                        : st.isDone
                        ? "bg-emerald-500"
                        : "bg-navy-800"
                    }`}
                    style={{ width: `${st.progress}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* TRELLO KANBAN BOARD (5 Drag & Drop Columns) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Kanban className="w-4 h-4 text-navy-800" />
            <h2 className="text-sm font-bold text-navy-950">
              Планировщик работ (Trello Kanban — перетаскивайте карточки между
              статусами)
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5 items-start">
          {TRACKER_COLUMNS.map((col) => {
            const colTasks = visibleTasks.filter((t) => t.status === col.id);
            const isDropTarget = dragOverColumn === col.id;

            return (
              <div
                key={col.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.dataTransfer.dropEffect = "move";
                  setDragOverColumn(col.id);
                }}
                onDragLeave={() =>
                  setDragOverColumn((prev) => (prev === col.id ? null : prev))
                }
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverColumn(null);
                  const id =
                    draggingTaskId || e.dataTransfer.getData("text/plain");
                  if (id) {
                    handleMoveTaskColumn(id, col.id);
                  }
                  setDraggingTaskId(null);
                }}
                className={`rounded-xl border border-t-4 ${col.accentClass} transition-all flex flex-col min-h-[420px] ${
                  isDropTarget
                    ? "bg-sky-50/80 border-navy-600 ring-2 ring-navy-700/20"
                    : "bg-graphite-100/75 border-graphite-200"
                }`}
              >
                {/* Column Header */}
                <div className="p-3 border-b border-graphite-200/80 flex items-center justify-between gap-2 bg-white/80 rounded-t-lg">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${col.headerDotClass}`}
                      />
                      <h3 className="text-xs font-bold text-navy-950 truncate">
                        {col.title}
                      </h3>
                    </div>
                    <p className="text-[10.5px] text-graphite-500 mt-0.5 truncate">
                      {col.subtitle}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${col.badgeClass}`}
                  >
                    {colTasks.length}
                  </span>
                </div>

                {/* Column Cards */}
                <div className="p-2.5 space-y-2.5 flex-1">
                  {colTasks.map((task) => {
                    const stageMeta = CONSTRUCTION_STAGES.find(
                      (s) => s.id === task.stage
                    );
                    const priorityMeta = PRIORITY_META[task.priority];
                    const doneChecks = task.checklist.filter(
                      (c) => c.done
                    ).length;

                    return (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggingTaskId(task.id);
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", task.id);
                        }}
                        onDragEnd={() => {
                          setDraggingTaskId(null);
                          setDragOverColumn(null);
                        }}
                        className={`bg-white rounded-xl border p-3 shadow-sm hover:shadow-md transition-all cursor-grab active:cursor-grabbing space-y-2.5 ${
                          draggingTaskId === task.id
                            ? "opacity-45 scale-[0.98]"
                            : task.status === "blocked"
                            ? "border-red-300"
                            : "border-graphite-200 hover:border-navy-300"
                        }`}
                      >
                        {/* Top Badges + Edit Trigger */}
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1 min-w-0">
                            <GripVertical className="w-3.5 h-3.5 text-graphite-300 shrink-0" />
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-navy-50 text-navy-800 border border-navy-200/60 truncate">
                              {stageMeta?.shortLabel}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${priorityMeta.className}`}
                            >
                              {priorityMeta.label}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({ mode: "edit", task })
                            }
                            aria-label="Редактировать задачу"
                            className="p-1 rounded text-graphite-400 hover:text-navy-900 hover:bg-graphite-100 shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Title */}
                        <button
                          type="button"
                          onClick={() => setModalState({ mode: "edit", task })}
                          className="text-left block w-full text-xs font-bold text-navy-950 hover:text-navy-700 leading-snug"
                        >
                          {task.title}
                        </button>

                        {/* Blocker Alert */}
                        {task.blockerReason && (
                          <div className="rounded-lg bg-red-50 border border-red-200 px-2 py-1.5 text-[10.5px] text-red-800 leading-snug">
                            <strong className="font-bold">Остановка: </strong>
                            {task.blockerReason}
                          </div>
                        )}

                        {/* Progress Bar (%) */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10.5px]">
                            <span className="text-graphite-500">Готовность</span>
                            <span className="font-mono font-bold text-navy-900">
                              {task.progress}%
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-graphite-100 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                task.status === "blocked"
                                  ? "bg-red-500"
                                  : task.progress === 100
                                  ? "bg-emerald-500"
                                  : "bg-navy-800"
                              }`}
                              style={{ width: `${task.progress}%` }}
                            />
                          </div>
                        </div>

                        {/* Metadata & Quick Create Act Link */}
                        <div className="pt-1.5 border-t border-graphite-100 flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] text-graphite-500">
                          <div className="flex flex-wrap items-center gap-2 min-w-0">
                            {task.checklist.length > 0 && (
                              <span className="inline-flex items-center gap-1 font-medium">
                                <CheckSquare className="w-3 h-3 text-navy-700" />
                                {doneChecks}/{task.checklist.length}
                              </span>
                            )}
                            {task.dueDate && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {formatRuDate(task.dueDate)}
                              </span>
                            )}
                          </div>

                          {task.linkedTemplateId && (
                            <Link
                              href={`/editor?template=${task.linkedTemplateId}`}
                              title="Создать исполнительный акт по этой работе"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-navy-50 hover:bg-navy-100 text-navy-800 font-semibold transition-colors"
                            >
                              <FilePlus2 className="w-3 h-3" />
                              <span>Акт</span>
                            </Link>
                          )}
                        </div>

                        {task.assignee && (
                          <div className="flex items-center gap-1 text-[10.5px] text-graphite-500 truncate">
                            <User className="w-3 h-3 shrink-0 text-graphite-400" />
                            <span className="truncate">{task.assignee}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Quick Add Card in Column */}
                  <button
                    type="button"
                    onClick={() =>
                      setModalState({
                        mode: "create",
                        task: {
                          projectKey: selectedProjectKey,
                          projectName: selectedProjectName,
                          stage: stageFilter === "all" ? "frame" : stageFilter,
                          status: col.id,
                          progress: col.id === "done" ? 100 : 0,
                        },
                      })
                    }
                    className="w-full py-2 px-2.5 rounded-lg border border-dashed border-graphite-300 text-xs font-medium text-graphite-500 hover:text-navy-900 hover:border-navy-400 hover:bg-white transition-colors flex items-center justify-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Добавить карточку</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Create / Edit Task Modal */}
      {modalState && (
        <TaskModal
          mode={modalState.mode}
          initialTask={modalState.task}
          projectKey={selectedProjectKey}
          projectName={selectedProjectName}
          onClose={() => setModalState(null)}
          onSave={handleSaveTask}
          onDelete={
            modalState.mode === "edit" ? handleDeleteTask : undefined
          }
        />
      )}
    </div>
  );
}

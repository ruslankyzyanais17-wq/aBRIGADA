"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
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
  Scale,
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
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  localizeTrackerTask,
  NEW_MODULES_I18N,
} from "@/lib/i18n/newModulesTranslations";
import { formatRuDate } from "@/lib/utils";
import { loadEstimateDocs, subscribeEstimateDocs } from "@/lib/estimateStore";
import {
  AuditStageStat,
  buildAuditRowsFromEstimates,
  computeAuditReport,
  evaluateStageBudgetRisk,
  loadSavedAuditState,
  subscribeAuditState,
} from "@/lib/estimateAudit";
import { TaskModal } from "./TaskModal";

function formatShortKzt(amount: number): string {
  const abs = Math.abs(amount);
  if (abs >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1).replace(".", ",")} млн ₸`;
  }
  if (abs >= 1_000) {
    return `${Math.round(amount / 1_000)} тыс ₸`;
  }
  return `${Math.round(amount)} ₸`;
}

const TRACKER_LOCAL_STORAGE_KEY = "abrigada_tracker_tasks_v1";

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  low: "bg-slate-100 text-slate-600",
  medium: "bg-sky-50 text-sky-800",
  high: "bg-amber-50 text-amber-800",
  critical: "bg-red-50 text-red-700",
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
  const { language } = useLanguage();
  const tr = NEW_MODULES_I18N[language].tracker;

  const [tasks, setTasks] = useState<ConstructionTask[]>([]);
  const [dbProjects, setDbProjects] = useState<ConstructionProjectRecord[]>([]);
  const [loaded, setLoaded] = useState(false);

  const [selectedProjectKey, setSelectedProjectKey] = useState<string>(
    DEFAULT_TRACKER_PROJECT_KEY
  );
  const [stageFilter, setStageFilter] = useState<ConstructionStageId | "all">(
    "all"
  );
  const [stageAuditMap, setStageAuditMap] = useState<
    Partial<Record<ConstructionStageId, AuditStageStat>>
  >({});

  // Live sync stage budgets from Estimate Audit (/audit) or uploaded estimates
  useEffect(() => {
    const syncAudit = () => {
      const saved = loadSavedAuditState();
      if (saved && saved.rows.length > 0) {
        const rep = computeAuditReport(saved.rows);
        const map: Partial<Record<ConstructionStageId, AuditStageStat>> = {};
        rep.byStage.forEach((s) => {
          map[s.stage] = s;
        });
        setStageAuditMap(map);
        return;
      }

      const docs = loadEstimateDocs();
      if (docs.length > 0) {
        const rep = computeAuditReport(buildAuditRowsFromEstimates(docs[0]));
        const map: Partial<Record<ConstructionStageId, AuditStageStat>> = {};
        rep.byStage.forEach((s) => {
          map[s.stage] = s;
        });
        setStageAuditMap(map);
      } else {
        setStageAuditMap({});
      }
    };

    syncAudit();
    const unsubAudit = subscribeAuditState(syncAudit);
    const unsubDocs = subscribeEstimateDocs(syncAudit);
    return () => {
      unsubAudit();
      unsubDocs();
    };
  }, []);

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

  // Localize demo tasks smoothly for active language
  const displayTasks = useMemo(
    () => tasks.map((task) => localizeTrackerTask(task, language)),
    [tasks, language]
  );

  const projectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of displayTasks) {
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
        language === "en"
          ? 'RC "Nomad Residence", Block A (16 floors)'
          : language === "kz"
          ? "«Nomad Residence» ТК, А блогы (16 қабат)"
          : "ЖК «Nomad Residence», Блок А (16 этажей)"
      );
    }
    return Array.from(map.entries()).map(([key, name]) => ({ key, name }));
  }, [displayTasks, dbProjects, language]);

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
    projectOptions.find((p) => p.key === selectedProjectKey)?.name ?? "";

  const projectTasks = useMemo(
    () => displayTasks.filter((t) => t.projectKey === selectedProjectKey),
    [displayTasks, selectedProjectKey]
  );

  const visibleTasks = useMemo(() => {
    if (stageFilter === "all") return projectTasks;
    return projectTasks.filter((t) => t.stage === stageFilter);
  }, [projectTasks, stageFilter]);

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
        label: tr.stages[stage.id].label,
        shortLabel: tr.stages[stage.id].shortLabel,
        count,
        progress: avgProgress,
        blockedCount,
        activeCount,
        isDone,
      };
    });
  }, [projectTasks, tr.stages]);

  const overallProgress = useMemo(() => {
    if (projectTasks.length === 0) return 0;
    const sum = projectTasks.reduce((acc, item) => acc + item.progress, 0);
    return Math.round(sum / projectTasks.length);
  }, [projectTasks]);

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
          title: payload.title || tr.newTaskBtn,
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
              {tr.pageTitle}
            </h1>
            {user && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <Database className="w-3 h-3" />
                SQLite DB
              </span>
            )}
          </div>
          <p className="text-sm text-graphite-600 mt-1">{tr.pageSubtitle}</p>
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
              aria-label={tr.selectProjectAria}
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
              title={tr.resetDemoTitle}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-graphite-200 bg-white text-xs font-medium text-graphite-600 hover:bg-graphite-100"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{tr.resetDemo}</span>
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
            <span>{tr.newTaskBtn}</span>
          </button>
        </div>
      </div>

      {/* HERO STATUS PANEL */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-5 bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-300">
                {tr.overallReadiness}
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
                {tr.stagesOf(
                  projectTasks.filter((t) => t.status === "done").length,
                  projectTasks.length
                )}
              </div>
            </div>
          </div>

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
                {tr.currentStagePrefix}
                {currentActiveStage?.label}
              </span>
              <span className="text-navy-200">
                {tr.inWorkShort}{" "}
                <strong className="text-white">{activeTasks.length}</strong> •{" "}
                {tr.stoppedShort}{" "}
                <strong className="text-red-300">{blockedTasks.length}</strong>
              </span>
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Blockers */}
          <div className="bg-white rounded-2xl border border-red-200 p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-red-100">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
                  <AlertOctagon className="w-4 h-4 text-red-600" />
                  {tr.blockersTitle}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700">
                  {blockedTasks.length}
                </span>
              </div>

              {blockedTasks.length === 0 ? (
                <div className="py-5 text-center space-y-1">
                  <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
                  <p className="text-xs font-semibold text-graphite-700">
                    {tr.noBlockersTitle}
                  </p>
                  <p className="text-[11px] text-graphite-500">
                    {tr.noBlockersSubtitle}
                  </p>
                </div>
              ) : (
                <div className="mt-2.5 space-y-2 max-h-[135px] overflow-y-auto pr-1">
                  {blockedTasks.map((bt) => (
                    <button
                      key={bt.id}
                      type="button"
                      onClick={() => setModalState({ mode: "edit", task: bt })}
                      className="w-full text-left rounded-xl bg-red-50/70 hover:bg-red-50 border border-red-200/80 p-2.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-bold text-red-700">
                          {tr.stages[bt.stage].shortLabel} • {bt.progress}%
                        </span>
                        <span className="text-[10px] text-red-600 font-semibold">
                          {tr.pausedBadge}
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
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Active Works */}
          <div className="bg-white rounded-2xl border border-graphite-200 p-4 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-graphite-100">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-navy-950">
                  <Clock className="w-4 h-4 text-sky-600" />
                  {tr.activeWorksTitle}
                </span>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-800">
                  {activeTasks.length}
                </span>
              </div>

              {activeTasks.length === 0 ? (
                <div className="py-5 text-center text-xs text-graphite-500">
                  {tr.noActiveWorks}
                </div>
              ) : (
                <div className="mt-2.5 space-y-2 max-h-[135px] overflow-y-auto pr-1">
                  {activeTasks.map((at) => (
                    <button
                      key={at.id}
                      type="button"
                      onClick={() => setModalState({ mode: "edit", task: at })}
                      className="w-full text-left rounded-xl bg-graphite-50 hover:bg-navy-50/50 border border-graphite-200 p-2.5 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10.5px] font-semibold text-navy-800">
                          {tr.stages[at.stage].shortLabel}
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
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 6-STAGE PIPELINE + LIVE MID-STAGE OVERPAYMENT CONTROL */}
      <div className="bg-white rounded-2xl border border-graphite-200 p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-navy-950">
              {tr.pipelineTitle}
            </h2>
            <p className="text-xs text-graphite-500">{tr.pipelineSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={
                stageFilter === "all" ? "/audit" : `/audit?stage=${stageFilter}`
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 text-red-800 border border-red-200 text-xs font-semibold hover:bg-red-100 transition-colors"
            >
              <Scale className="w-3.5 h-3.5 text-red-600" />
              <span>
                {language === "kz"
                  ? "Кезеңдік артық төлем аудиті"
                  : language === "en"
                  ? "Stage Overpayment Audit"
                  : "Аудит переплат по этапам"}
              </span>
              <ArrowUpRight className="w-3 h-3" />
            </Link>

            {stageFilter !== "all" && (
              <button
                type="button"
                onClick={() => setStageFilter("all")}
                className="px-2.5 py-1 rounded-lg bg-navy-50 text-navy-900 border border-navy-200 text-xs font-semibold hover:bg-navy-100"
              >
                {tr.showAllStages}
              </button>
            )}
          </div>
        </div>

        {/* Live Early-Warning Alert Banner for Mid-Stage Overpayments */}
        {(() => {
          const alerts = stageStats
            .map((st) => {
              const bud = stageAuditMap[st.id];
              const risk = evaluateStageBudgetRisk(bud, st.progress);
              return { st, bud, risk };
            })
            .filter(
              (x) => x.risk.level === "overpaid" || x.risk.level === "burn_risk"
            );

          if (alerts.length === 0) return null;

          return (
            <div className="rounded-xl bg-red-50/90 border border-red-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs text-red-900 space-y-1">
                  <div className="font-bold">
                    {language === "kz"
                      ? "Назар аударыңыз: ағымдағы кезеңдерде сметадан ауытқу анықталды!"
                      : language === "en"
                      ? "Early Warning: Active construction stages are exceeding estimate budget!"
                      : "Раннее предупреждение: выявлены переплаты прямо во время текущих этапов!"}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {alerts.map(({ st, bud, risk }) => (
                      <Link
                        key={st.id}
                        href={`/audit?stage=${st.id}`}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-red-200 text-[11px] font-semibold text-red-800 hover:bg-red-100 transition-colors"
                      >
                        <span>
                          {st.shortLabel} ({st.progress}%):
                        </span>
                        <span className="font-mono font-extrabold text-red-700">
                          {risk.level === "overpaid" && bud
                            ? `+${formatShortKzt(bud.overpayment)}`
                            : `траты ${risk.budgetUsedPercent}% (прогноз +${formatShortKzt(
                                risk.forecastOverpay
                              )})`}
                        </span>
                        <ArrowUpRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                </div>
              </div>

              <Link
                href={`/audit?stage=${alerts[0].st.id}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold shrink-0 transition-colors"
              >
                <span>
                  {language === "kz"
                    ? "Тексеру"
                    : language === "en"
                    ? "Inspect Stage"
                    : "Открыть разбор"}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          );
        })()}

        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2.5">
          {stageStats.map((st) => {
            const isSelected = stageFilter === st.id;
            const isCurrent = currentActiveStage?.id === st.id;
            const bud = stageAuditMap[st.id];
            const risk = evaluateStageBudgetRisk(bud, st.progress);

            return (
              <div
                key={st.id}
                role="button"
                tabIndex={0}
                onClick={() =>
                  setStageFilter((prev) => (prev === st.id ? "all" : st.id))
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setStageFilter((prev) => (prev === st.id ? "all" : st.id));
                  }
                }}
                className={`text-left rounded-xl border p-3 transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "border-navy-900 bg-navy-50 ring-2 ring-navy-900/15"
                    : risk.level === "overpaid" || st.blockedCount > 0
                    ? "border-red-300 bg-red-50/40 hover:border-red-400"
                    : risk.level === "burn_risk"
                    ? "border-amber-300 bg-amber-50/40 hover:border-amber-400"
                    : st.isDone
                    ? "border-emerald-200 bg-emerald-50/40 hover:border-emerald-300"
                    : isCurrent
                    ? "border-sky-300 bg-sky-50/40 hover:border-sky-400"
                    : "border-graphite-200 bg-white hover:border-navy-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-graphite-500">
                      {tr.stagePrefix} {st.order}
                    </span>
                    {st.blockedCount > 0 ? (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-red-700">
                        <PauseCircle className="w-3 h-3" />
                        {tr.stopTag}
                      </span>
                    ) : st.isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : isCurrent ? (
                      <span className="text-[10px] font-bold text-sky-700">
                        {tr.nowTag}
                      </span>
                    ) : null}
                  </div>

                  <div className="text-xs font-bold text-navy-950 truncate">
                    {st.shortLabel}
                  </div>

                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-graphite-500">
                      {st.count} {tr.tasksUnit}
                    </span>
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
                </div>

                {/* Live Stage Budget / Overpayment Indicator */}
                {bud && bud.itemsCount > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-graphite-200/80 space-y-1">
                    <div className="flex items-center justify-between gap-1 text-[10px]">
                      {risk.level === "overpaid" ? (
                        <span className="font-bold text-red-700 truncate">
                          Переплата +{formatShortKzt(bud.overpayment)}
                        </span>
                      ) : risk.level === "burn_risk" ? (
                        <span className="font-bold text-amber-800 truncate">
                          Траты {risk.budgetUsedPercent}% &gt; {st.progress}%
                        </span>
                      ) : (
                        <span className="font-semibold text-emerald-700 truncate">
                          Смета: {bud.budgetUsedPercent}% (OK)
                        </span>
                      )}
                    </div>
                    <Link
                      href={`/audit?stage=${st.id}`}
                      onClick={(e) => e.stopPropagation()}
                      className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-navy-700 hover:text-navy-950 hover:underline"
                    >
                      <span>
                        {language === "kz"
                          ? "Кезең аудиті"
                          : language === "en"
                          ? "Stage audit"
                          : "Аудит этапа"}
                      </span>
                      <ArrowUpRight className="w-2.5 h-2.5" />
                    </Link>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* TRELLO KANBAN BOARD */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Kanban className="w-4 h-4 text-navy-800" />
            <h2 className="text-sm font-bold text-navy-950">
              {tr.kanbanTitle}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5 items-start">
          {TRACKER_COLUMNS.map((col) => {
            const colTasks = visibleTasks.filter((t) => t.status === col.id);
            const isDropTarget = dragOverColumn === col.id;
            const colCopy = tr.columns[col.id];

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
                <div className="p-3 border-b border-graphite-200/80 flex items-center justify-between gap-2 bg-white/80 rounded-t-lg">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${col.headerDotClass}`}
                      />
                      <h3 className="text-xs font-bold text-navy-950 truncate">
                        {colCopy.title}
                      </h3>
                    </div>
                    <p className="text-[10.5px] text-graphite-500 mt-0.5 truncate">
                      {colCopy.subtitle}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${col.badgeClass}`}
                  >
                    {colTasks.length}
                  </span>
                </div>

                <div className="p-2.5 space-y-2.5 flex-1">
                  {colTasks.map((task) => {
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
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1 min-w-0">
                            <GripVertical className="w-3.5 h-3.5 text-graphite-300 shrink-0" />
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-navy-50 text-navy-800 border border-navy-200/60 truncate">
                              {tr.stages[task.stage].shortLabel}
                            </span>
                            <span
                              className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${PRIORITY_STYLE[task.priority]}`}
                            >
                              {tr.priorities[task.priority]}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setModalState({ mode: "edit", task })
                            }
                            aria-label={tr.editTaskAria}
                            className="p-1 rounded text-graphite-400 hover:text-navy-900 hover:bg-graphite-100 shrink-0"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => setModalState({ mode: "edit", task })}
                          className="text-left block w-full text-xs font-bold text-navy-950 hover:text-navy-700 leading-snug"
                        >
                          {task.title}
                        </button>

                        {task.blockerReason && (
                          <div className="rounded-lg bg-red-50 border border-red-200 px-2 py-1.5 text-[10.5px] text-red-800 leading-snug">
                            <strong className="font-bold">
                              {tr.stopPrefix}
                            </strong>
                            {task.blockerReason}
                          </div>
                        )}

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[10.5px]">
                            <span className="text-graphite-500">
                              {tr.readinessLabel}
                            </span>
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
                              title={tr.actBtnTitle}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-navy-50 hover:bg-navy-100 text-navy-800 font-semibold transition-colors"
                            >
                              <FilePlus2 className="w-3 h-3" />
                              <span>{tr.actBtn}</span>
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
                    <span>{tr.addCardBtn}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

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

"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckSquare,
  Plus,
  Save,
  Trash2,
  X,
} from "lucide-react";
import {
  ConstructionStageId,
  ConstructionTask,
  DocumentTemplateId,
  TaskChecklistItem,
  TaskPriority,
  TrackerColumnId,
} from "@/types/document";
import { CONSTRUCTION_STAGES, TRACKER_COLUMNS } from "@/data/trackerDefaults";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { NEW_MODULES_I18N } from "@/lib/i18n/newModulesTranslations";

interface TaskModalProps {
  mode: "create" | "edit";
  initialTask: Partial<ConstructionTask>;
  projectKey: string;
  projectName: string;
  onClose: () => void;
  onSave: (taskData: Partial<ConstructionTask>) => void;
  onDelete?: (taskId: string) => void;
}

export function TaskModal({
  mode,
  initialTask,
  projectKey,
  projectName,
  onClose,
  onSave,
  onDelete,
}: TaskModalProps) {
  const { language } = useLanguage();
  const tr = NEW_MODULES_I18N[language].tracker;
  const m = tr.modal;

  const [title, setTitle] = useState(initialTask.title ?? "");
  const [description, setDescription] = useState(initialTask.description ?? "");
  const [stage, setStage] = useState<ConstructionStageId>(
    initialTask.stage ?? "frame"
  );
  const [status, setStatus] = useState<TrackerColumnId>(
    initialTask.status ?? "planned"
  );
  const [progress, setProgress] = useState<number>(initialTask.progress ?? 0);
  const [priority, setPriority] = useState<TaskPriority>(
    initialTask.priority ?? "medium"
  );
  const [assignee, setAssignee] = useState(initialTask.assignee ?? "");
  const [dueDate, setDueDate] = useState(
    initialTask.dueDate ?? new Date().toISOString().slice(0, 10)
  );
  const [blockerReason, setBlockerReason] = useState(
    initialTask.blockerReason ?? ""
  );
  const [linkedTemplateId, setLinkedTemplateId] = useState<
    DocumentTemplateId | ""
  >(initialTask.linkedTemplateId ?? "aosr");
  const [checklist, setChecklist] = useState<TaskChecklistItem[]>(
    initialTask.checklist ?? []
  );
  const [newCheckText, setNewCheckText] = useState("");

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const recalcFromChecklist = (items: TaskChecklistItem[]) => {
    if (items.length === 0) return;
    const doneCount = items.filter((i) => i.done).length;
    const pct = Math.round((doneCount / items.length) * 100);
    setProgress(pct);
    if (pct === 100 && status !== "done") {
      setStatus("done");
    }
  };

  const handleAddChecklistItem = () => {
    const text = newCheckText.trim();
    if (!text) return;
    const next = [
      ...checklist,
      {
        id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        text,
        done: false,
      },
    ];
    setChecklist(next);
    setNewCheckText("");
    recalcFromChecklist(next);
  };

  const handleToggleChecklist = (id: string) => {
    const next = checklist.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item
    );
    setChecklist(next);
    recalcFromChecklist(next);
  };

  const handleRemoveChecklist = (id: string) => {
    const next = checklist.filter((item) => item.id !== id);
    setChecklist(next);
    recalcFromChecklist(next);
  };

  const handleStatusChange = (nextStatus: TrackerColumnId) => {
    setStatus(nextStatus);
    if (nextStatus === "done") {
      setProgress(100);
    } else if (nextStatus === "planned" && progress === 100) {
      setProgress(0);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    onSave({
      id: initialTask.id,
      projectKey: initialTask.projectKey || projectKey,
      projectName: initialTask.projectName || projectName,
      title: title.trim(),
      description: description.trim(),
      stage,
      status,
      progress: status === "done" ? 100 : progress,
      priority,
      assignee: assignee.trim(),
      dueDate,
      blockerReason: blockerReason.trim(),
      linkedTemplateId: linkedTemplateId || null,
      checklist,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/45 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl bg-white border border-graphite-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-graphite-200 bg-graphite-50/70 flex items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-navy-950">
              {mode === "create" ? m.createTitle : m.editTitle}
            </h3>
            <p className="text-xs text-graphite-500 mt-0.5 truncate">
              {m.objectPrefix}
              {initialTask.projectName || projectName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-graphite-400 hover:text-graphite-700 hover:bg-graphite-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          id="tracker-task-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-5 space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-graphite-700 mb-1">
              {m.taskTitleLabel}
            </label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={m.taskTitlePlaceholder}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {m.stageLabel}
              </label>
              <select
                value={stage}
                onChange={(e) =>
                  setStage(e.target.value as ConstructionStageId)
                }
                className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20"
              >
                {CONSTRUCTION_STAGES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {tr.stages[st.id].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {m.columnLabel}
              </label>
              <select
                value={status}
                onChange={(e) =>
                  handleStatusChange(e.target.value as TrackerColumnId)
                }
                className="w-full px-3 py-2 text-xs font-medium rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20"
              >
                {TRACKER_COLUMNS.map((col) => (
                  <option key={col.id} value={col.id}>
                    {tr.columns[col.id].title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Progress Slider */}
          <div className="rounded-xl bg-navy-50/70 border border-navy-200/80 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-navy-950">{m.progressLabel}</span>
              <span className="font-mono font-bold text-navy-900 bg-white px-2 py-0.5 rounded border border-navy-200">
                {progress}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-navy-900 cursor-pointer"
            />
          </div>

          {/* Blocker Reason Box */}
          <div
            className={`rounded-xl border p-3.5 space-y-1.5 ${
              status === "blocked"
                ? "bg-red-50 border-red-200"
                : "bg-graphite-50 border-graphite-200"
            }`}
          >
            <label className="flex items-center gap-1.5 text-xs font-bold text-graphite-800">
              <AlertTriangle
                className={`w-3.5 h-3.5 ${
                  status === "blocked" ? "text-red-600" : "text-graphite-400"
                }`}
              />
              <span>
                {m.blockerLabel}{" "}
                {status === "blocked"
                  ? m.blockerRequiredHint
                  : m.blockerOptionalHint}
              </span>
            </label>
            <textarea
              rows={2}
              value={blockerReason}
              onChange={(e) => setBlockerReason(e.target.value)}
              placeholder={m.blockerPlaceholder}
              className="w-full px-3 py-1.5 text-xs rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {m.priorityLabel}
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300 bg-white"
              >
                <option value="low">{tr.priorities.low}</option>
                <option value="medium">{tr.priorities.medium}</option>
                <option value="high">{tr.priorities.high}</option>
                <option value="critical">{tr.priorities.critical}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {m.assigneeLabel}
              </label>
              <input
                type="text"
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                placeholder={m.assigneePlaceholder}
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {m.dueDateLabel}
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {m.linkedActLabel}
              </label>
              <select
                value={linkedTemplateId}
                onChange={(e) =>
                  setLinkedTemplateId(
                    e.target.value as DocumentTemplateId | ""
                  )
                }
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300 bg-white"
              >
                <option value="">{m.noLink}</option>
                <option value="aosr">{m.actOptions.aosr}</option>
                <option value="avr">{m.actOptions.avr}</option>
                <option value="structures">{m.actOptions.structures}</option>
                <option value="geodesy">{m.actOptions.geodesy}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-graphite-700 mb-1">
                {m.descriptionLabel}
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={m.descriptionPlaceholder}
                className="w-full px-3 py-2 text-xs rounded-lg border border-graphite-300"
              />
            </div>
          </div>

          {/* Checklist (Auto-calculates %) */}
          <div className="space-y-2 pt-1 border-t border-graphite-200">
            <label className="flex items-center gap-1.5 text-xs font-bold text-navy-950">
              <CheckSquare className="w-3.5 h-3.5 text-navy-700" />
              <span>{m.checklistLabel}</span>
            </label>

            <div className="space-y-1.5">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-graphite-50 border border-graphite-200 text-xs"
                >
                  <label className="flex items-center gap-2 cursor-pointer flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={item.done}
                      onChange={() => handleToggleChecklist(item.id)}
                      className="rounded border-graphite-300 text-navy-900"
                    />
                    <span
                      className={
                        item.done
                          ? "line-through text-graphite-400"
                          : "text-graphite-800"
                      }
                    >
                      {item.text}
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveChecklist(item.id)}
                    className="text-graphite-400 hover:text-red-600 p-0.5"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newCheckText}
                onChange={(e) => setNewCheckText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddChecklistItem();
                  }
                }}
                placeholder={m.checklistPlaceholder}
                className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-graphite-300"
              />
              <button
                type="button"
                onClick={handleAddChecklistItem}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-navy-50 text-navy-900 border border-navy-200 text-xs font-semibold hover:bg-navy-100"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{m.addBtn}</span>
              </button>
            </div>
          </div>
        </form>

        <div className="px-5 py-3.5 border-t border-graphite-200 bg-graphite-50 flex items-center justify-between gap-2">
          <div>
            {mode === "edit" && initialTask.id && onDelete && (
              <button
                type="button"
                onClick={() => onDelete(initialTask.id!)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{m.deleteBtn}</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-graphite-300 bg-white text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
            >
              {m.cancelBtn}
            </button>
            <button
              type="submit"
              form="tracker-task-form"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{m.saveBtn}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

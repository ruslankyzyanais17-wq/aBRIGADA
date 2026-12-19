"use client";

import React, { useEffect, useState } from "react";
import {
  Bot,
  Check,
  CheckCircle2,
  Loader2,
  Send,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  X,
} from "lucide-react";
import {
  AiAssistResponse,
  AiDetailLevel,
  AppLanguage,
  ConstructionDocument,
  EditableAiDocField,
} from "@/types/document";
import { NEW_MODULES_I18N } from "@/lib/i18n/newModulesTranslations";
import { getOpenAiHeaders } from "@/lib/openaiClient";
import { buildActiveEstimateContext } from "@/lib/estimateStore";
import { EstimateSourcePanel } from "@/components/ai/EstimateSourcePanel";
import {
  VoiceMicButton,
  VoiceSpeakerToggle,
  VoiceStatusBar,
  speakAiText,
  useVoiceAssistant,
} from "@/components/ai/VoiceAssistantControls";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
  model?: string;
  updatedFields?: Partial<Record<EditableAiDocField, string>>;
  applied?: boolean;
}

interface DocumentAiSidebarProps {
  doc: ConstructionDocument;
  language: AppLanguage;
  onApplyFields: (fields: Partial<Record<EditableAiDocField, string>>) => void;
  onClose?: () => void;
}

const FIELD_KEYS: EditableAiDocField[] = [
  "workDescription",
  "materials",
  "normativeCompliance",
  "nextWorkPermission",
  "attachments",
];

const DETAIL_KEYS: AiDetailLevel[] = ["concise", "standard", "detailed"];

export function DocumentAiSidebar({
  doc,
  language,
  onApplyFields,
  onClose,
}: DocumentAiSidebarProps) {
  const tr = NEW_MODULES_I18N[language].aiSidebar;

  const [selectedFields, setSelectedFields] = useState<EditableAiDocField[]>([
    "workDescription",
    "materials",
    "normativeCompliance",
    "nextWorkPermission",
  ]);
  const [detailLevel, setDetailLevel] = useState<AiDetailLevel>("standard");
  const [autoApply, setAutoApply] = useState(true);
  const [promptInput, setPromptInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [voiceTtsEnabled, setVoiceTtsEnabled] = useState(false);
  const [lastBackup, setLastBackup] = useState<Partial<
    Record<EditableAiDocField, string>
  > | null>(null);

  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: "welcome",
      role: "assistant",
      text: tr.welcome,
    },
  ]);

  // Keep welcome message synchronized with selected language
  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) => (m.id === "welcome" ? { ...m, text: tr.welcome } : m))
    );
  }, [tr.welcome]);

  const toggleField = (field: EditableAiDocField) => {
    setSelectedFields((prev) =>
      prev.includes(field)
        ? prev.length > 1
          ? prev.filter((f) => f !== field)
          : prev
        : [...prev, field]
    );
  };

  const applyWithBackup = (
    fields: Partial<Record<EditableAiDocField, string>>,
    messageId?: string
  ) => {
    const backup: Partial<Record<EditableAiDocField, string>> = {};
    (Object.keys(fields) as EditableAiDocField[]).forEach((k) => {
      backup[k] = doc[k];
    });
    setLastBackup(backup);
    onApplyFields(fields);

    if (messageId) {
      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, applied: true } : m))
      );
    }
  };

  const handleUndo = () => {
    if (!lastBackup) return;
    onApplyFields(lastBackup);
    setLastBackup(null);
  };

  const handleSend = async (customPrompt?: string) => {
    const text = (customPrompt ?? promptInput).trim();
    if (!text || loading) return;

    const userMsg: ChatEntry = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!customPrompt) setPromptInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai-assist", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...getOpenAiHeaders() },
        body: JSON.stringify({
          docType: doc.templateId,
          language,
          prompt: text,
          targetFields: selectedFields,
          detailLevel,
          currentDoc: {
            objectName: doc.objectName,
            workName: doc.workName,
            workDescription: doc.workDescription,
            materials: doc.materials,
            normativeCompliance: doc.normativeCompliance,
            nextWorkPermission: doc.nextWorkPermission,
            attachments: doc.attachments,
          },
          estimateContext: buildActiveEstimateContext(),
        }),
      });

      const data = (await response.json()) as AiAssistResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || tr.errorFallback);
      }

      const hasUpdates = Object.keys(data.updatedFields || {}).length > 0;
      const assistantId = `a-${Date.now()}`;

      if (autoApply && hasUpdates) {
        applyWithBackup(data.updatedFields);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: assistantId,
          role: "assistant",
          text: data.reply,
          model: data.model,
          updatedFields: hasUpdates ? data.updatedFields : undefined,
          applied: autoApply && hasUpdates,
        },
      ]);
      if (voiceTtsEnabled) {
        speakAiText(data.reply, language);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: err instanceof Error ? err.message : tr.errorFallback,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const voice = useVoiceAssistant({
    language,
    currentText: promptInput,
    onTextChange: setPromptInput,
    onAutoSend: (finalText) => {
      setPromptInput("");
      void handleSend(finalText);
    },
  });

  return (
    <aside className="bg-white rounded-xl border border-graphite-200 shadow-sm flex flex-col overflow-hidden h-[calc(100vh-140px)] min-h-[560px]">
      {/* Header */}
      <div className="px-4 py-3 bg-gradient-to-r from-navy-950 to-navy-800 text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            <Bot className="w-4 h-4 text-sky-300" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-bold truncate">{tr.title}</h3>
            <p className="text-[10.5px] text-navy-200 truncate">
              {tr.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <VoiceSpeakerToggle
            enabled={voiceTtsEnabled}
            language={language}
            onToggle={() => setVoiceTtsEnabled((v) => !v)}
            variant="dark"
          />
          {lastBackup && (
            <button
              type="button"
              onClick={handleUndo}
              title={tr.undoTitle}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white/15 hover:bg-white/25 text-[10.5px] font-semibold text-sky-200 transition-colors"
            >
              <Undo2 className="w-3 h-3" />
              <span>{tr.undo}</span>
            </button>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={tr.closeAria}
              className="p-1 rounded-md text-navy-200 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Flexible Field & Detail Settings */}
      <div className="p-3 border-b border-graphite-200 bg-graphite-50/70 space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-navy-950">
            <SlidersHorizontal className="w-3.5 h-3.5 text-navy-700" />
            {tr.fieldsTitle}
          </span>
          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-graphite-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoApply}
              onChange={(e) => setAutoApply(e.target.checked)}
              className="rounded border-graphite-300 text-navy-900 focus:ring-navy-800"
            />
            <span>{tr.autoApply}</span>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FIELD_KEYS.map((key) => {
            const active = selectedFields.includes(key);
            return (
              <button
                key={key}
                type="button"
                onClick={() => toggleField(key)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border transition-colors ${
                  active
                    ? "bg-navy-900 text-white border-navy-900"
                    : "bg-white text-graphite-600 border-graphite-300 hover:bg-graphite-100"
                }`}
              >
                {active && <Check className="w-3 h-3 text-sky-300" />}
                <span>{tr.fields[key]}</span>
              </button>
            );
          })}
        </div>

        {/* Detail Level Switcher */}
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] text-graphite-500 font-medium">
            {tr.detailLabel}
          </span>
          {DETAIL_KEYS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setDetailLevel(lvl)}
              className={`px-2 py-0.5 rounded text-[11px] font-semibold transition-colors ${
                detailLevel === lvl
                  ? "bg-navy-100 text-navy-950 border border-navy-300"
                  : "text-graphite-600 hover:bg-graphite-100"
              }`}
            >
              {tr.details[lvl]}
            </button>
          ))}
        </div>

        <EstimateSourcePanel
          language={language}
          compact
          defaultOpen={false}
        />
      </div>

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-white">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${
              msg.role === "user" ? "items-end" : "items-start"
            }`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                msg.role === "user"
                  ? "bg-navy-900 text-white"
                  : "bg-graphite-100 text-graphite-900 border border-graphite-200"
              }`}
            >
              <p className="whitespace-pre-line">{msg.text}</p>

              {msg.model && (
                <div className="mt-1.5 text-[10px] text-graphite-500">
                  {msg.model}
                </div>
              )}

              {msg.updatedFields && (
                <div className="mt-2 pt-2 border-t border-graphite-200 flex items-center justify-between gap-2">
                  {msg.applied ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {tr.appliedBadge}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        applyWithBackup(msg.updatedFields!, msg.id)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-navy-900 text-white text-[11px] font-semibold hover:bg-navy-800"
                    >
                      <Sparkles className="w-3 h-3 text-sky-300" />
                      {tr.applyBtn}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-graphite-500 px-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-navy-800" />
            <span>{tr.thinking}</span>
          </div>
        )}
      </div>

      {/* Quick Prompts + Input */}
      <div className="p-3 border-t border-graphite-200 bg-graphite-50/70 space-y-2">
        <div className="flex flex-wrap gap-1">
          {tr.quickCommands.map((cmd) => (
            <button
              key={cmd.label}
              type="button"
              disabled={loading}
              onClick={() => handleSend(cmd.prompt)}
              className="px-2 py-1 rounded-md bg-white border border-graphite-200 hover:border-navy-400 hover:bg-navy-50 text-[10.5px] font-medium text-graphite-700 hover:text-navy-950 transition-colors disabled:opacity-50"
            >
              {cmd.label}
            </button>
          ))}
        </div>

        <VoiceStatusBar
          language={language}
          phase={voice.phase}
          elapsedSec={voice.elapsedSec}
          modelProgress={voice.modelProgress}
          engineLabel={voice.engineLabel}
          audioLevel={voice.audioLevel}
          liveFinalText={voice.liveFinalText}
          liveInterimText={voice.liveInterimText}
          whisperProfile={voice.whisperProfile}
          usingCloudStt={voice.usingCloudStt}
          onChangeWhisperProfile={voice.setWhisperProfile}
          error={voice.error}
          canSend={Boolean(promptInput.trim())}
          onStop={() => voice.stop(false)}
          onStopAndSend={() => voice.stop(true)}
          onClearError={voice.clearError}
        />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (voice.isActive) voice.stop(false);
            handleSend();
          }}
          className="flex items-end gap-1.5"
        >
          <textarea
            rows={2}
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                if (voice.isActive) voice.stop(false);
                handleSend();
              }
            }}
            placeholder={tr.placeholder}
            className="flex-1 px-3 py-2 text-xs rounded-lg border border-graphite-300 bg-white focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800 resize-none"
          />
          <VoiceMicButton
            language={language}
            phase={voice.phase}
            disabled={loading}
            onToggle={voice.toggle}
          />
          <button
            type="submit"
            disabled={loading || !promptInput.trim()}
            aria-label={tr.sendAria}
            className="p-2.5 rounded-lg bg-navy-900 text-white hover:bg-navy-800 disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </aside>
  );
}

"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  Database,
  FileKey2,
  KeyRound,
  Plus,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import {
  Participant,
  ParticipantRole,
  SignatoryRecord,
  SignatoryRole,
} from "@/types/document";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import {
  PROFILE_TRANSLATIONS,
  SIGNATORY_ROLE_LABELS,
} from "@/lib/i18n/profileTranslations";
import { SignatureCanvas } from "./SignatureCanvas";
import { EdsSignResult, NcaLayerModal } from "./NcaLayerModal";

interface ParticipantCardProps {
  participant: Participant;
  onChange: (updated: Participant) => void;
  documentRef?: string;
  signatories?: SignatoryRecord[];
  onQuickSaveSignatory?: (participant: Participant) => Promise<void>;
}

const PREFERRED_ROLES: Record<ParticipantRole, SignatoryRole[]> = {
  customer: ["customer"],
  contractor: ["contractor", "siteManager", "ptoEngineer", "subcontractor"],
  techSupervision: ["techSupervision"],
  authorSupervision: ["authorSupervision", "gip"],
};

export function ParticipantCard({
  participant,
  onChange,
  documentRef = "DOC",
  signatories = [],
  onQuickSaveSignatory,
}: ParticipantCardProps) {
  const { language, t } = useLanguage();
  const cdb = PROFILE_TRANSLATIONS[language].constructorDb;
  const sigRoleLabels = SIGNATORY_ROLE_LABELS[language];

  const [ncaModalOpen, setNcaModalOpen] = useState(false);
  const [savingToDb, setSavingToDb] = useState(false);
  const [savedToDb, setSavedToDb] = useState(false);

  const handleField = (
    field: "fullName" | "position" | "organization",
    value: string
  ) => {
    onChange({
      ...participant,
      [field]: value,
    });
  };

  const handlePickSignatory = (signatoryId: string) => {
    const found = signatories.find((s) => s.id === signatoryId);
    if (!found) return;
    const positionWithAttest = found.attestationNumber
      ? `${found.position || sigRoleLabels[found.role]} (${found.attestationNumber})`
      : found.position || sigRoleLabels[found.role];

    onChange({
      ...participant,
      fullName: found.fullName,
      position: positionWithAttest,
      organization: found.organization,
    });
  };

  const handleSaveToDirectory = async () => {
    if (!onQuickSaveSignatory || !participant.fullName.trim()) return;
    setSavingToDb(true);
    try {
      await onQuickSaveSignatory(participant);
      setSavedToDb(true);
      window.setTimeout(() => setSavedToDb(false), 3000);
    } finally {
      setSavingToDb(false);
    }
  };

  const handleEdsButtonClick = () => {
    if (participant.edsSigned) {
      onChange({
        ...participant,
        edsSigned: false,
        edsSignedAt: null,
        edsCertificateId: null,
        edsKeyFileName: null,
        edsSignatureHash: null,
        edsSignerIin: null,
        edsSource: null,
      });
      return;
    }

    setNcaModalOpen(true);
  };

  const handleEdsSigned = (result: EdsSignResult) => {
    onChange({
      ...participant,
      edsSigned: true,
      edsSignedAt: result.edsSignedAt,
      edsCertificateId: result.edsCertificateId,
      edsKeyFileName: result.edsKeyFileName,
      edsSignatureHash: result.edsSignatureHash,
      edsSignerIin: result.edsSignerIin,
      edsSource: result.edsSource,
    });
    setNcaModalOpen(false);
  };

  const isSigned =
    participant.edsSigned || Boolean(participant.signatureDataUrl);
  const roleLabel = t.roles[participant.role] || participant.roleLabel;

  // Sort preferred matching roles first in dropdown
  const preferred = new Set(PREFERRED_ROLES[participant.role] ?? []);
  const sortedSignatories = [...signatories].sort((a, b) => {
    const aMatch = preferred.has(a.role) ? 0 : 1;
    const bMatch = preferred.has(b.role) ? 0 : 1;
    if (aMatch !== bMatch) return aMatch - bMatch;
    if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
    return a.fullName.localeCompare(b.fullName);
  });

  return (
    <div className="rounded-xl border border-graphite-200 bg-white p-4 space-y-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-graphite-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-navy-50 text-navy-800 flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-bold text-navy-950">{roleLabel}</h4>
        </div>

        <div className="flex items-center gap-1.5">
          {onQuickSaveSignatory && (
            <button
              type="button"
              onClick={handleSaveToDirectory}
              disabled={savingToDb || !participant.fullName.trim()}
              className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border border-navy-200 bg-navy-50/70 text-navy-800 hover:bg-navy-100 transition-colors disabled:opacity-50"
            >
              {savedToDb ? (
                <>
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  <span className="text-emerald-700">{cdb.savedToDbBadge}</span>
                </>
              ) : (
                <>
                  <Plus className="w-3 h-3" />
                  <span>{cdb.saveSignatoryQuickBtn}</span>
                </>
              )}
            </button>
          )}

          <span
            className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${
              isSigned
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-slate-100 text-slate-600 border-slate-200"
            }`}
          >
            {isSigned ? (
              <>
                <CheckCircle2 className="w-3 h-3" />
                {t.participant.signed}
              </>
            ) : (
              t.participant.awaitingSignature
            )}
          </span>
        </div>
      </div>

      {/* Signatory Picker from User's SQLite Directory */}
      {sortedSignatories.length > 0 && (
        <div className="flex items-center gap-2 rounded-lg bg-navy-50/60 border border-navy-200/70 px-2.5 py-1.5">
          <Database className="w-3.5 h-3.5 text-navy-700 shrink-0" />
          <select
            defaultValue=""
            onChange={(e) => {
              if (e.target.value) {
                handlePickSignatory(e.target.value);
                e.target.value = "";
              }
            }}
            className="w-full bg-transparent text-xs font-medium text-navy-950 focus:outline-none cursor-pointer"
          >
            <option value="">{cdb.pickSignatoryPlaceholder}</option>
            {sortedSignatories.map((sig) => (
              <option key={sig.id} value={sig.id}>
                [{sigRoleLabels[sig.role]}] {sig.fullName}
                {sig.organization ? ` — ${sig.organization}` : ""}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-medium text-graphite-600 mb-1">
            {t.participant.fullNameLabel}
          </label>
          <input
            type="text"
            value={participant.fullName}
            onChange={(e) => handleField("fullName", e.target.value)}
            placeholder={t.participant.fullNamePlaceholder}
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-graphite-600 mb-1">
            {t.participant.positionLabel}
          </label>
          <input
            type="text"
            value={participant.position}
            onChange={(e) => handleField("position", e.target.value)}
            placeholder={t.participant.positionPlaceholder}
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-graphite-600 mb-1">
            {t.participant.organizationLabel}
          </label>
          <input
            type="text"
            value={participant.organization}
            onChange={(e) => handleField("organization", e.target.value)}
            placeholder={t.participant.organizationPlaceholder}
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
          />
        </div>
      </div>

      {/* HTML5 Canvas Signature */}
      <SignatureCanvas
        value={participant.signatureDataUrl}
        onChange={(dataUrl) =>
          onChange({
            ...participant,
            signatureDataUrl: dataUrl,
          })
        }
      />

      {/* NCALayer / PKCS#12 EDS Button & Verification Info */}
      <div className="pt-1 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleEdsButtonClick}
            className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
              participant.edsSigned
                ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                : "bg-navy-900 text-white hover:bg-navy-800"
            }`}
          >
            {participant.edsSigned ? (
              <>
                <XCircle className="w-3.5 h-3.5" />
                <span>{t.participant.revokeEds}</span>
              </>
            ) : (
              <>
                <KeyRound className="w-3.5 h-3.5" />
                <span>{t.participant.signEds}</span>
              </>
            )}
          </button>

          {participant.edsSigned && participant.edsCertificateId && (
            <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50/70 px-2.5 py-1 rounded-md border border-emerald-200/80 min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {t.participant.ncaAuthority} • {participant.edsCertificateId} (
                {participant.edsSignedAt})
              </span>
            </div>
          )}
        </div>

        {participant.edsSigned && participant.edsKeyFileName && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-graphite-600 bg-graphite-50 border border-graphite-200 rounded-lg px-2.5 py-1.5">
            <span className="inline-flex items-center gap-1 font-medium text-navy-900 truncate max-w-full">
              <FileKey2 className="w-3 h-3 text-navy-700 shrink-0" />
              <span className="truncate">{participant.edsKeyFileName}</span>
            </span>
            {participant.edsSignerIin && (
              <span className="font-mono text-graphite-600">
                IIN/BIN: {participant.edsSignerIin}
              </span>
            )}
            {participant.edsSignatureHash && (
              <span className="font-mono text-graphite-500">
                SHA-256: {participant.edsSignatureHash.slice(0, 14)}…
              </span>
            )}
          </div>
        )}
      </div>

      {ncaModalOpen && (
        <NcaLayerModal
          participant={participant}
          roleLabel={roleLabel}
          documentRef={documentRef}
          language={language}
          onClose={() => setNcaModalOpen(false)}
          onSigned={handleEdsSigned}
        />
      )}
    </div>
  );
}

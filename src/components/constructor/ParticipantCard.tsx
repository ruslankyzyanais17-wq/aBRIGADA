"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { Participant } from "@/types/document";
import { SignatureCanvas } from "./SignatureCanvas";

interface ParticipantCardProps {
  participant: Participant;
  onChange: (updated: Participant) => void;
}

export function ParticipantCard({
  participant,
  onChange,
}: ParticipantCardProps) {
  const [signingNca, setSigningNca] = useState(false);

  const handleField = (
    field: "fullName" | "position" | "organization",
    value: string
  ) => {
    onChange({
      ...participant,
      [field]: value,
    });
  };

  const handleEdsToggle = () => {
    if (participant.edsSigned) {
      onChange({
        ...participant,
        edsSigned: false,
        edsSignedAt: null,
        edsCertificateId: null,
      });
      return;
    }

    setSigningNca(true);
    // Simulated NCALayer WebSocket handshake (stub for MVP)
    window.setTimeout(() => {
      const now = new Date();
      const timestamp = `${now.toISOString().slice(0, 10)} ${String(
        now.getHours()
      ).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
      const randomSerial = `NCA-KZ-${Math.floor(
        100000000000 + Math.random() * 899999999999
      )}`;

      onChange({
        ...participant,
        edsSigned: true,
        edsSignedAt: timestamp,
        edsCertificateId: randomSerial,
      });
      setSigningNca(false);
    }, 650);
  };

  const isSigned =
    participant.edsSigned || Boolean(participant.signatureDataUrl);

  return (
    <div className="rounded-xl border border-graphite-200 bg-white p-4 space-y-3 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-graphite-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-navy-50 text-navy-800 flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <h4 className="text-sm font-bold text-navy-950">
            {participant.roleLabel}
          </h4>
        </div>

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
              Подписано
            </>
          ) : (
            "Ожидает подписи"
          )}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="sm:col-span-2">
          <label className="block text-[11px] font-medium text-graphite-600 mb-1">
            ФИО представителя
          </label>
          <input
            type="text"
            value={participant.fullName}
            onChange={(e) => handleField("fullName", e.target.value)}
            placeholder="Например: Ахметов Нурлан Серикович"
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-graphite-600 mb-1">
            Должность
          </label>
          <input
            type="text"
            value={participant.position}
            onChange={(e) => handleField("position", e.target.value)}
            placeholder="Инженер ПТО / Прораб"
            className="w-full px-3 py-1.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
          />
        </div>

        <div>
          <label className="block text-[11px] font-medium text-graphite-600 mb-1">
            Наименование организации
          </label>
          <input
            type="text"
            value={participant.organization}
            onChange={(e) => handleField("organization", e.target.value)}
            placeholder="ТОО «...»"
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

      {/* NCALayer EDS Stub Button & Status */}
      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleEdsToggle}
          disabled={signingNca}
          className={`inline-flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
            participant.edsSigned
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
              : "bg-navy-900 text-white hover:bg-navy-800"
          } disabled:opacity-60`}
        >
          {signingNca ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Подключение к NCALayer...</span>
            </>
          ) : participant.edsSigned ? (
            <>
              <XCircle className="w-3.5 h-3.5" />
              <span>Отозвать ЭЦП (NCALayer)</span>
            </>
          ) : (
            <>
              <KeyRound className="w-3.5 h-3.5" />
              <span>Подписать ЭЦП (NCALayer)</span>
            </>
          )}
        </button>

        {participant.edsSigned && participant.edsCertificateId && (
          <div className="inline-flex items-center gap-1.5 text-[11px] text-emerald-700 bg-emerald-50/70 px-2.5 py-1 rounded-md border border-emerald-200/80">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              НУЦ РК • {participant.edsCertificateId} ({participant.edsSignedAt})
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

"use client";

import React from "react";
import { ConstructionDocument, ParticipantRole } from "@/types/document";
import { DOCUMENT_TEMPLATES } from "@/data/templates";
import { formatOfficialActDate, formatRuDate } from "@/lib/utils";

interface A4DocumentPreviewProps {
  document: ConstructionDocument;
  previewRef?: React.RefObject<HTMLDivElement>;
}

const PARTICIPANT_ORDER: ParticipantRole[] = [
  "customer",
  "contractor",
  "techSupervision",
  "authorSupervision",
];

const ACT_INTRO_ACTION: Record<ConstructionDocument["templateId"], string> = {
  aosr: "произвели осмотр скрытых работ, выполненных подрядной организацией",
  avr: "произвели приемку выполненных строительно-монтажных работ, произведенных подрядной организацией",
  structures:
    "произвели осмотр и промежуточную приемку ответственных конструкций, выполненных подрядной организацией",
  geodesy:
    "произвели освидетельствование и приемку геодезической разбивочной основы, подготовленной организацией",
};

export function A4DocumentPreview({
  document: doc,
  previewRef,
}: A4DocumentPreviewProps) {
  const template = DOCUMENT_TEMPLATES[doc.templateId];

  return (
    <div
      ref={previewRef}
      id="a4-document-preview"
      className="a4-sheet bg-white text-black font-serif w-[210mm] min-h-[297mm] px-[16mm] py-[14mm] shadow-a4 border border-graphite-200 text-[10.5pt] leading-[1.38] print:shadow-none print:border-0 print:w-full print:min-h-0 print:p-0"
    >
      {/* Top Normative Reference Stamp */}
      <div className="flex justify-between items-start text-[8.5pt] text-slate-700 mb-3 border-b border-black/30 pb-1.5">
        <div>
          <span className="font-semibold">Республика Казахстан</span> •
          Исполнительная строительная документация
        </div>
        <div className="text-right font-semibold">{template.standardRef}</div>
      </div>

      {/* Object Header */}
      <div className="mb-3 space-y-1 text-[9.5pt]">
        <div className="flex gap-2">
          <span className="font-bold shrink-0">Объект строительства:</span>
          <span className="flex-1 border-b border-black/60 pb-0.5">
            {doc.objectName || "____________________________________________"}
          </span>
        </div>
        <div className="flex gap-2">
          <span className="font-bold shrink-0">Адрес объекта:</span>
          <span className="flex-1 border-b border-black/60 pb-0.5">
            {doc.objectAddress || "___________________________________________"}
          </span>
        </div>
      </div>

      {/* Official Document Title */}
      <div className="text-center my-4">
        <h1 className="text-[12.5pt] font-bold uppercase tracking-wide">
          {template.officialHeader}
        </h1>
        <div className="text-[10.5pt] font-bold mt-1">
          № {doc.number || "_____"}
        </div>
        <div className="flex justify-between items-center mt-2 text-[9.5pt]">
          <span>{doc.city || "г. Астана"}</span>
          <span>{formatOfficialActDate(doc.date)}</span>
        </div>
      </div>

      {/* Commission Participants Intro */}
      <div className="mb-3">
        <p className="font-bold text-[9.5pt] mb-1.5">
          Настоящий акт составлен представителями:
        </p>
        <div className="space-y-1 text-[9.2pt]">
          {PARTICIPANT_ORDER.map((role) => {
            const p = doc.participants[role];
            return (
              <div key={role} className="grid grid-cols-[175px_1fr] gap-2">
                <span className="font-semibold">{p.roleLabel}:</span>
                <span className="border-b border-black/45 pb-0.5">
                  {[p.organization, p.position, p.fullName]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </span>
              </div>
            );
          })}
        </div>
        <p className="mt-2 text-[9.5pt] italic">
          {ACT_INTRO_ACTION[doc.templateId]}{" "}
          <span className="not-italic font-semibold">
            {doc.participants.contractor.organization || "____________________"}
          </span>
          , и составили настоящий акт о нижеследующем:
        </p>
      </div>

      {/* Main Numbered Clauses */}
      <div className="space-y-3 text-[9.8pt]">
        {/* Section 1 */}
        <div>
          <p className="font-bold">{template.sectionTitles.workDescription}:</p>
          <div className="mt-1 pl-2 border-l-2 border-black/25 space-y-1">
            <p className="font-bold">
              {doc.workName ||
                "[Укажите наименование выполненных работ в левой панели]"}
            </p>
            <p className="whitespace-pre-line text-justify">
              {doc.workDescription ||
                "Описание предъявленных к освидетельствованию работ будет автоматически заполнено после нажатия «Заполнить с помощью AI (по нормам РК)»."}
            </p>
          </div>
        </div>

        {/* Section 2 */}
        <div>
          <p className="font-bold">{template.sectionTitles.materials}:</p>
          <p className="mt-1 pl-2 border-l-2 border-black/25 whitespace-pre-line text-justify">
            {doc.materials ||
              "Перечень примененных материалов, конструкций и изделий с указанием паспортов качества и сертификатов СТ РК / ГОСТ."}
          </p>
        </div>

        {/* Section 3 */}
        <div>
          <p className="font-bold">
            {template.sectionTitles.normativeCompliance}:
          </p>
          <p className="mt-1 pl-2 border-l-2 border-black/25 whitespace-pre-line text-justify">
            {doc.normativeCompliance ||
              "Ссылки на проектную документацию и действующие нормативы РК (СН РК, СП РК, СТ РК, ГОСТ)."}
          </p>
        </div>

        {/* Dates Row */}
        <div className="grid grid-cols-2 gap-4 pt-0.5 text-[9.5pt]">
          <div>
            <span className="font-bold">Дата начала работ: </span>
            <span className="underline underline-offset-2">
              {formatRuDate(doc.workStartDate)}
            </span>
          </div>
          <div>
            <span className="font-bold">Дата окончания работ: </span>
            <span className="underline underline-offset-2">
              {formatRuDate(doc.workEndDate)}
            </span>
          </div>
        </div>

        {/* Section 4 */}
        <div>
          <p className="font-bold">
            {template.sectionTitles.nextWorkPermission}:
          </p>
          <p className="mt-1 pl-2 border-l-2 border-black/25 whitespace-pre-line text-justify">
            {doc.nextWorkPermission || template.defaultNextWorkHint}
          </p>
        </div>

        {/* Attachments & Copies */}
        <div className="text-[9.2pt] space-y-1 pt-1">
          {doc.attachments.trim() && (
            <div>
              <span className="font-bold">Приложения к акту: </span>
              <div className="whitespace-pre-line pl-2 mt-0.5">
                {doc.attachments}
              </div>
            </div>
          )}
          <p>
            Настоящий акт составлен в{" "}
            <span className="font-bold">{doc.copiesCount || 4}</span>{" "}
            экземплярах, имеющих одинаковую юридическую силу.
          </p>
        </div>
      </div>

      {/* Signatures Table */}
      <div className="mt-5 pt-3 border-t border-black/60">
        <p className="font-bold text-[9.8pt] mb-2.5 uppercase tracking-wide">
          Подписи представителей комиссии:
        </p>

        <div className="grid grid-cols-1 gap-2.5">
          {PARTICIPANT_ORDER.map((role) => {
            const p = doc.participants[role];
            return (
              <div
                key={role}
                className="grid grid-cols-[155px_1fr_140px] items-center gap-3 py-1.5 border-b border-black/20 last:border-b-0"
              >
                <div className="text-[8.8pt] leading-tight">
                  <div className="font-bold">{p.roleLabel}</div>
                  <div className="text-slate-700 text-[8pt] mt-0.5">
                    {p.position || "Должность"}
                  </div>
                </div>

                {/* Graphical Signature + EDS Stamp */}
                <div className="flex items-center gap-2 min-h-[42px]">
                  <div className="w-[125px] h-[40px] border-b border-black/60 flex items-center justify-center relative">
                    {p.signatureDataUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={p.signatureDataUrl}
                        alt={`Подпись: ${p.roleLabel}`}
                        className="max-h-[38px] max-w-[120px] object-contain"
                      />
                    ) : (
                      <span className="text-[7.5pt] text-slate-400 italic">
                        подпись
                      </span>
                    )}
                  </div>

                  {p.edsSigned && (
                    <div className="border-[1.5px] border-navy-800 rounded px-1.5 py-0.5 text-[6.8pt] leading-tight text-navy-900 font-sans bg-navy-50/40 shrink-0">
                      <div className="font-bold uppercase tracking-tight">
                        ПОДПИСАНО ЭЦП (НУЦ РК)
                      </div>
                      <div className="text-[6.2pt] text-navy-700">
                        {p.edsCertificateId}
                      </div>
                      <div className="text-[6.2pt] text-navy-700">
                        {p.edsSignedAt}
                      </div>
                    </div>
                  )}
                </div>

                <div className="text-right text-[8.8pt] leading-tight">
                  <div className="font-semibold">{p.fullName || "Ф.И.О."}</div>
                  <div className="text-[7.5pt] text-slate-600 truncate">
                    {p.organization}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Document Footer ID */}
      <div className="mt-5 pt-2 border-t border-black/20 flex justify-between text-[7.5pt] text-slate-500 font-sans">
        <span>Сформировано в системе ЭДО aBRIGADA (Республика Казахстан)</span>
        <span>
          ID документа: {doc.id} • {doc.number}
        </span>
      </div>
    </div>
  );
}

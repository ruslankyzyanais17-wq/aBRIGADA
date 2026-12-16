"use client";

import React, { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DocumentConstructor } from "@/components/constructor/DocumentConstructor";
import { DocumentTemplateId } from "@/types/document";

function isTemplateId(value: string | null): value is DocumentTemplateId {
  return (
    value === "aosr" ||
    value === "avr" ||
    value === "structures" ||
    value === "geodesy"
  );
}

function ConstructorWithParams() {
  const searchParams = useSearchParams();
  const templateParam = searchParams.get("template");
  const folderIdParam = searchParams.get("folderId");

  const initialTemplateId: DocumentTemplateId = isTemplateId(templateParam)
    ? templateParam
    : "aosr";

  return (
    <DocumentConstructor
      initialTemplateId={initialTemplateId}
      initialFolderId={folderIdParam}
    />
  );
}

export default function ConstructorPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-sm text-graphite-500">
          Загрузка конструктора документа...
        </div>
      }
    >
      <ConstructorWithParams />
    </Suspense>
  );
}

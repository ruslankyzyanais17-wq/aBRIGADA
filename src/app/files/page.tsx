import React, { Suspense } from "react";
import { FileManager } from "@/components/drive/FileManager";

export default function FilesDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="py-16 text-center text-sm text-graphite-500">
          Загрузка файлового менеджера...
        </div>
      }
    >
      <FileManager />
    </Suspense>
  );
}

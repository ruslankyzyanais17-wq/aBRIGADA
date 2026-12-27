import React, { Suspense } from "react";
import { CompanyOnboarding } from "@/components/saas/CompanyOnboarding";

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-graphite-500">
          Загрузка кабинета регистрации...
        </div>
      }
    >
      <CompanyOnboarding />
    </Suspense>
  );
}

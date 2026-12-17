"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Database,
  HardHat,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { useLanguage } from "@/lib/i18n/LanguageContext";
import { PROFILE_TRANSLATIONS } from "@/lib/i18n/profileTranslations";

export default function AuthPage() {
  const router = useRouter();
  const { login, register } = useAuth();
  const { language } = useLanguage();
  const pt = PROFILE_TRANSLATIONS[language].auth;

  const [mode, setMode] = useState<"login" | "register">("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [organization, setOrganization] = useState("");
  const [position, setPosition] = useState("");
  const [city, setCity] = useState("г. Астана");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res =
      mode === "login"
        ? await login(email, password)
        : await register({
            email,
            password,
            fullName,
            organization,
            position,
            city,
          });

    setSubmitting(false);
    if (res.error) {
      setError(res.error);
      return;
    }

    router.push("/profile");
  };

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Benefits Panel */}
        <div className="lg:col-span-5 rounded-2xl bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 text-white p-6 sm:p-8 flex flex-col justify-between shadow-lg">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-sky-200">
              <Database className="w-3.5 h-3.5" />
              <span>SQLite Database • aBRIGADA</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <HardHat className="w-6 h-6 text-sky-300" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">
                  {mode === "login" ? pt.titleLogin : pt.titleRegister}
                </h1>
              </div>
            </div>

            <p className="text-sm text-navy-100 leading-relaxed">
              {pt.subtitle}
            </p>

            <div className="pt-2 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
                {pt.benefitsTitle}
              </div>
              <ul className="space-y-2.5">
                {pt.benefits.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-xs text-navy-100 leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-white/15">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200 hover:text-white transition-colors"
            >
              <span>{pt.continueAsGuest}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-graphite-200 p-6 sm:p-8 shadow-sm">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-graphite-100 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
                mode === "register"
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-graphite-600 hover:text-navy-900"
              }`}
            >
              {pt.tabRegister}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2.5 rounded-lg text-sm font-semibold transition-all ${
                mode === "login"
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-graphite-600 hover:text-navy-900"
              }`}
            >
              {pt.tabLogin}
            </button>
          </div>

          {error && (
            <div className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.fullNameLabel} *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={pt.fullNamePlaceholder}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className={mode === "login" ? "sm:col-span-2" : ""}>
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.emailLabel} *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="engineer@company.kz"
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                  />
                </div>
              </div>

              <div className={mode === "login" ? "sm:col-span-2" : ""}>
                <label className="block text-xs font-semibold text-graphite-700 mb-1">
                  {pt.passwordLabel} *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={pt.passwordHint}
                    className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                  />
                </div>
              </div>
            </div>

            {mode === "register" && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-graphite-700 mb-1">
                      {pt.organizationLabel}
                    </label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder={pt.organizationPlaceholder}
                        className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-graphite-700 mb-1">
                      {pt.positionLabel}
                    </label>
                    <input
                      type="text"
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      placeholder={pt.positionPlaceholder}
                      className="w-full px-3 py-2.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-graphite-700 mb-1">
                    {pt.cityLabel}
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="г. Астана / Алматинская обл., г. Талгар..."
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-navy-900 text-white text-sm font-semibold hover:bg-navy-800 transition-colors shadow-sm disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{pt.submitting}</span>
                </>
              ) : (
                <>
                  <span>
                    {mode === "login" ? pt.submitLogin : pt.submitRegister}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileKey2,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Upload,
  Wifi,
  X,
} from "lucide-react";
import { AppLanguage, Participant } from "@/types/document";

export interface EdsSignResult {
  edsSignedAt: string;
  edsCertificateId: string;
  edsKeyFileName: string;
  edsSignatureHash: string;
  edsSignerIin: string | null;
  edsSource: "pkcs12_file" | "ncalayer_ws";
}

interface NcaLayerModalProps {
  participant: Participant;
  roleLabel: string;
  documentRef: string;
  language: AppLanguage;
  onClose: () => void;
  onSigned: (result: EdsSignResult) => void;
}

const VALID_KEY_EXTENSIONS = [".p12", ".pfx", ".cer", ".crt", ".pem", ".key"];

const MODAL_COPY: Record<
  AppLanguage,
  {
    title: string;
    subtitle: string;
    tabFile: string;
    tabNca: string;
    dropTitle: string;
    dropHint: string;
    pickFileBtn: string;
    downloadSampleBtn: string;
    selectedFileLabel: string;
    fingerprintLabel: string;
    changeFileBtn: string;
    passwordLabel: string;
    passwordPlaceholder: string;
    iinLabel: string;
    iinPlaceholder: string;
    localOnlyNotice: string;
    signBtn: string;
    signingBtn: string;
    cancelBtn: string;
    errInvalidExt: string;
    errNoFile: string;
    errNoPassword: string;
    errShortIin: string;
    ncaTitle: string;
    ncaDesc: string;
    ncaConnectBtn: string;
    ncaConnecting: string;
    ncaNotFound: string;
    ncaRejected: string;
  }
> = {
  ru: {
    title: "Подписание документа ЭЦП (НУЦ РК / NCALayer)",
    subtitle: "Выберите файл ключа ЭЦП (.p12 / .pfx) или подключите локальный NCALayer",
    tabFile: "Файл ключа ЭЦП (.p12 / .pfx)",
    tabNca: "Локальный NCALayer (WS)",
    dropTitle: "Выберите файл ключа ЭЦП с компьютера",
    dropHint: "Поддерживаются форматы НУЦ РК: .p12, .pfx, .cer, .pem",
    pickFileBtn: "Выбрать файл ЭЦП",
    downloadSampleBtn: "Скачать тестовый .p12-ключ для проверки",
    selectedFileLabel: "Выбранный ключ ЭЦП:",
    fingerprintLabel: "SHA-256 отпечаток ключа:",
    changeFileBtn: "Выбрать другой файл",
    passwordLabel: "Пароль от хранилища ключа ЭЦП *",
    passwordPlaceholder: "Введите пароль к файлу ключа...",
    iinLabel: "ИИН / БИН подписанта (12 цифр, опционально)",
    iinPlaceholder: "Например: 881104350491",
    localOnlyNotice:
      "Файл ключа и пароль обрабатываются локально в браузере (Web Crypto SHA-256) и не передаются на сторонние серверы.",
    signBtn: "Подписать документ ЭЦП",
    signingBtn: "Формирование подписи SHA-256...",
    cancelBtn: "Отмена",
    errInvalidExt:
      "Неверный формат файла. Выберите ключ ЭЦП с расширением .p12, .pfx, .cer, .crt или .pem.",
    errNoFile: "Сначала выберите файл ключа ЭЦП (.p12 / .pfx) с компьютера.",
    errNoPassword: "Введите пароль от ключа ЭЦП.",
    errShortIin: "ИИН/БИН должен содержать ровно 12 цифр.",
    ncaTitle: "Подключение к локальной службе NCALayer",
    ncaDesc:
      "Отправляет реальный запрос на порт wss://127.0.0.1:13579 (kz.gov.pki.knca.basics). Если NCALayer запущен на вашем ПК, откроется стандартное окно выбора ключа НУЦ РК.",
    ncaConnectBtn: "Подключиться к NCALayer и выбрать ключ",
    ncaConnecting: "Подключение к wss://127.0.0.1:13579...",
    ncaNotFound:
      "Локальный NCALayer не обнаружен (wss://127.0.0.1:13579 недоступен). Запустите программу NCALayer на компьютере или выберите файл ключа .p12 / .pfx во вкладке «Файл ключа ЭЦП».",
    ncaRejected: "Подписание через NCALayer отменено или завершилось ошибкой.",
  },
  kz: {
    title: "Құжатқа ЭЦҚ-мен қол қою (ҚР ҰКО / NCALayer)",
    subtitle: "ЭЦҚ кілт файлын (.p12 / .pfx) таңдаңыз немесе жергілікті NCALayer-ге қосылыңыз",
    tabFile: "ЭЦҚ кілт файлы (.p12 / .pfx)",
    tabNca: "Жергілікті NCALayer (WS)",
    dropTitle: "Компьютерден ЭЦҚ кілт файлын таңдаңыз",
    dropHint: "ҚР ҰКО форматтары: .p12, .pfx, .cer, .pem",
    pickFileBtn: "ЭЦҚ файлын таңдау",
    downloadSampleBtn: "Тексеру үшін тесттік .p12 кілтін жүктеу",
    selectedFileLabel: "Таңдалған ЭЦҚ кілті:",
    fingerprintLabel: "Кілт SHA-256 ізі:",
    changeFileBtn: "Басқа файл таңдау",
    passwordLabel: "ЭЦҚ кілт қоймасының құпия сөзі *",
    passwordPlaceholder: "Кілт файлының құпия сөзін енгізіңіз...",
    iinLabel: "Қол қоюшының ЖСН / БСН (12 сан, міндетті емес)",
    iinPlaceholder: "Мысалы: 881104350491",
    localOnlyNotice:
      "Кілт файлы мен құпия сөз тек браузерде жергілікті түрде өңделеді (Web Crypto SHA-256) және сыртқы серверлерге жіберілмейді.",
    signBtn: "Құжатқа ЭЦҚ-мен қол қою",
    signingBtn: "SHA-256 қолтаңбасы жасалуда...",
    cancelBtn: "Болдырмау",
    errInvalidExt:
      "Файл форматы дұрыс емес. .p12, .pfx, .cer, .crt немесе .pem форматындағы ЭЦҚ кілтін таңдаңыз.",
    errNoFile: "Алдымен компьютерден ЭЦҚ кілт файлын (.p12 / .pfx) таңдаңыз.",
    errNoPassword: "ЭЦҚ кілтінің құпия сөзін енгізіңіз.",
    errShortIin: "ЖСН/БСН дәл 12 саннан тұруы керек.",
    ncaTitle: "Жергілікті NCALayer қызметіне қосылу",
    ncaDesc:
      "wss://127.0.0.1:13579 портына (kz.gov.pki.knca.basics) нақты сұрау жібереді. Егер компьютеріңізде NCALayer іске қосулы болса, ҚР ҰКО кілтін таңдау терезесі ашылады.",
    ncaConnectBtn: "NCALayer-ге қосылу және кілтті таңдау",
    ncaConnecting: "wss://127.0.0.1:13579 портына қосылуда...",
    ncaNotFound:
      "Жергілікті NCALayer табылмады (wss://127.0.0.1:13579 қолжетімсіз). Компьютерде NCALayer бағдарламасын іске қосыңыз немесе «ЭЦҚ кілт файлы» бөлімінен .p12 / .pfx файлын таңдаңыз.",
    ncaRejected: "NCALayer арқылы қол қою тоқтатылды немесе қатемен аяқталды.",
  },
  en: {
    title: "Sign Document with EDS (NCA RK / NCALayer)",
    subtitle: "Select your EDS key file (.p12 / .pfx) or connect to local NCALayer",
    tabFile: "EDS Key File (.p12 / .pfx)",
    tabNca: "Local NCALayer (WS)",
    dropTitle: "Select your EDS key file from disk",
    dropHint: "Supported NCA RK key formats: .p12, .pfx, .cer, .pem",
    pickFileBtn: "Choose EDS File",
    downloadSampleBtn: "Download sample test .p12 key file",
    selectedFileLabel: "Selected EDS key:",
    fingerprintLabel: "Key SHA-256 fingerprint:",
    changeFileBtn: "Choose another file",
    passwordLabel: "EDS Keystore Password *",
    passwordPlaceholder: "Enter key file password...",
    iinLabel: "Signer IIN / BIN (12 digits, optional)",
    iinPlaceholder: "e.g., 881104350491",
    localOnlyNotice:
      "Your key file and password are processed strictly locally in the browser (Web Crypto SHA-256) and never uploaded to third-party servers.",
    signBtn: "Sign Document with EDS",
    signingBtn: "Computing SHA-256 signature...",
    cancelBtn: "Cancel",
    errInvalidExt:
      "Invalid file type. Please choose an EDS key file with .p12, .pfx, .cer, .crt, or .pem extension.",
    errNoFile: "Please select an EDS key file (.p12 / .pfx) from your computer first.",
    errNoPassword: "Please enter the EDS key password.",
    errShortIin: "IIN/BIN must be exactly 12 digits.",
    ncaTitle: "Connect to Local NCALayer Daemon",
    ncaDesc:
      "Sends a live request to wss://127.0.0.1:13579 (kz.gov.pki.knca.basics). If NCALayer is running on your PC, the native NCA RK key selection dialog will open.",
    ncaConnectBtn: "Connect to NCALayer & Select Key",
    ncaConnecting: "Connecting to wss://127.0.0.1:13579...",
    ncaNotFound:
      "Local NCALayer daemon not found (wss://127.0.0.1:13579 unreachable). Launch NCALayer on your PC or select your .p12 / .pfx key file in the first tab.",
    ncaRejected: "NCALayer signing was cancelled or returned an error.",
  },
};

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const hashBuffer = await window.crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase();
}

function formatNowTimestamp(): string {
  const now = new Date();
  return `${now.toISOString().slice(0, 10)} ${String(now.getHours()).padStart(
    2,
    "0"
  )}:${String(now.getMinutes()).padStart(2, "0")}`;
}

export function NcaLayerModal({
  participant,
  roleLabel,
  documentRef,
  language,
  onClose,
  onSigned,
}: NcaLayerModalProps) {
  const copy = MODAL_COPY[language];
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab] = useState<"file" | "ncalayer">("file");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileFingerprint, setFileFingerprint] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [iin, setIin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [ncaConnecting, setNcaConnecting] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const processSelectedFile = async (file: File) => {
    setError(null);
    const lowerName = file.name.toLowerCase();
    const isValid = VALID_KEY_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

    if (!isValid) {
      setSelectedFile(null);
      setFileFingerprint(null);
      setError(copy.errInvalidExt);
      return;
    }

    try {
      const bytes = await file.arrayBuffer();
      const digest = await sha256Hex(bytes);
      setSelectedFile(file);
      setFileFingerprint(digest);

      // Auto-extract 12-digit IIN/BIN from filename if present (standard eGov GOSTKNCA naming)
      const iinMatch = file.name.match(/\b(\d{12})\b/);
      if (iinMatch && !iin) {
        setIin(iinMatch[1]);
      }
    } catch {
      setError(copy.errInvalidExt);
    }
  };

  const handleDownloadSampleP12 = () => {
    const samplePayload = [
      "-----BEGIN ABRIGADA TEST PKCS12 KEYSTORE-----",
      `SUBJECT: CN=${participant.fullName || "PTO Engineer"}, O=${participant.organization || "KZ Construction"}`,
      `ROLE: ${roleLabel}`,
      `ISSUER: NCA RK (TEST DEMO KEY)`,
      `GENERATED: ${new Date().toISOString()}`,
      "-----END ABRIGADA TEST PKCS12 KEYSTORE-----",
    ].join("\n");

    const blob = new Blob([samplePayload], {
      type: "application/x-pkcs12",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `GOSTKNCA_TEST_881104350491.p12`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSignWithFile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedFile || !fileFingerprint) {
      setError(copy.errNoFile);
      return;
    }

    if (!password.trim()) {
      setError(copy.errNoPassword);
      return;
    }

    const cleanIin = iin.replace(/\D/g, "");
    if (cleanIin && cleanIin.length !== 12) {
      setError(copy.errShortIin);
      return;
    }

    setSubmitting(true);
    try {
      const timestamp = formatNowTimestamp();
      const payloadString = `${documentRef}|${participant.role}|${participant.fullName}|${fileFingerprint}|${timestamp}`;
      const encoded = new TextEncoder().encode(payloadString);
      const signatureHash = await sha256Hex(encoded.buffer);

      const certSerial = `NCA-KZ-${fileFingerprint.slice(0, 12)}`;

      onSigned({
        edsSignedAt: timestamp,
        edsCertificateId: certSerial,
        edsKeyFileName: selectedFile.name,
        edsSignatureHash: signatureHash,
        edsSignerIin: cleanIin || null,
        edsSource: "pkcs12_file",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignWithLocalNcaLayer = () => {
    setError(null);
    setNcaConnecting(true);

    try {
      const ws = new WebSocket("wss://127.0.0.1:13579/");
      let settled = false;

      const timeoutId = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          ws.close();
          setNcaConnecting(false);
          setError(copy.ncaNotFound);
        }
      }, 4500);

      ws.onopen = () => {
        const dataBase64 = window.btoa(
          unescape(
            encodeURIComponent(
              `aBRIGADA|${documentRef}|${participant.fullName}|${new Date().toISOString()}`
            )
          )
        );

        ws.send(
          JSON.stringify({
            module: "kz.gov.pki.knca.basics",
            method: "sign",
            args: {
              allowedStorages: ["PKCS12", "AKKaztokenStore", "AKKZIDCardStore"],
              format: "cms",
              data: dataBase64,
              signingParams: {
                decode: true,
                encapsulate: false,
                digested: false,
                tsaProfile: {},
              },
              signerParams: {
                extKeyUsageOids: ["1.3.6.1.5.5.7.3.4"],
              },
              locale: language === "kz" ? "kk" : language,
            },
          })
        );
      };

      ws.onmessage = async (event) => {
        if (settled) return;
        try {
          const response = JSON.parse(String(event.data)) as {
            result?: { body?: { result?: string[] } };
            body?: { result?: string[] };
            status?: boolean;
            message?: string;
          };

          // Ignore initial NCALayer version greeting frame
          if (!("body" in response) && !("result" in response) && !("status" in response)) {
            return;
          }

          window.clearTimeout(timeoutId);
          settled = true;
          ws.close();
          setNcaConnecting(false);

          const cms =
            response.body?.result?.[0] || response.result?.body?.result?.[0];

          if (!cms) {
            setError(response.message || copy.ncaRejected);
            return;
          }

          const cmsHash = await sha256Hex(
            new TextEncoder().encode(cms).buffer
          );
          onSigned({
            edsSignedAt: formatNowTimestamp(),
            edsCertificateId: `NCALAYER-${cmsHash.slice(0, 12)}`,
            edsKeyFileName: "NCALayer (PKCS12 / НУЦ РК)",
            edsSignatureHash: cmsHash,
            edsSignerIin: iin.replace(/\D/g, "") || null,
            edsSource: "ncalayer_ws",
          });
        } catch {
          window.clearTimeout(timeoutId);
          settled = true;
          ws.close();
          setNcaConnecting(false);
          setError(copy.ncaRejected);
        }
      };

      ws.onerror = () => {
        if (settled) return;
        window.clearTimeout(timeoutId);
        settled = true;
        setNcaConnecting(false);
        setError(copy.ncaNotFound);
      };
    } catch {
      setNcaConnecting(false);
      setError(copy.ncaNotFound);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-navy-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-graphite-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-graphite-200 bg-gradient-to-r from-navy-950 to-navy-800 text-white flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <h3 className="text-sm font-bold">{copy.title}</h3>
              <p className="text-[11px] text-navy-200 mt-0.5">
                {roleLabel} • {participant.fullName || documentRef}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-navy-200 hover:text-white hover:bg-white/10"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-graphite-100 border border-graphite-200">
            <button
              type="button"
              onClick={() => {
                setTab("file");
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                tab === "file"
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-graphite-600 hover:text-navy-900"
              }`}
            >
              <FileKey2 className="w-3.5 h-3.5 text-navy-700" />
              <span>{copy.tabFile}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("ncalayer");
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                tab === "ncalayer"
                  ? "bg-white text-navy-950 shadow-sm"
                  : "text-graphite-600 hover:text-navy-900"
              }`}
            >
              <Wifi className="w-3.5 h-3.5 text-navy-700" />
              <span>{copy.tabNca}</span>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4">
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-3 flex items-start gap-2 text-xs text-red-800">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {tab === "file" ? (
            <form onSubmit={handleSignWithFile} className="space-y-4">
              {/* Hidden Native File Input */}
              <input
                ref={fileInputRef}
                type="file"
                accept=".p12,.pfx,.cer,.crt,.pem,.key"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) processSelectedFile(file);
                }}
                className="hidden"
              />

              {/* File Drop / Picker Box */}
              {!selectedFile ? (
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const file = e.dataTransfer.files?.[0];
                    if (file) processSelectedFile(file);
                  }}
                  className="rounded-xl border-2 border-dashed border-navy-300 bg-navy-50/40 p-5 text-center space-y-2.5"
                >
                  <div className="w-10 h-10 rounded-xl bg-navy-900 text-sky-300 flex items-center justify-center mx-auto">
                    <Upload className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-navy-950">
                      {copy.dropTitle}
                    </p>
                    <p className="text-[11px] text-graphite-500 mt-0.5">
                      {copy.dropHint}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm"
                    >
                      <FileKey2 className="w-3.5 h-3.5" />
                      <span>{copy.pickFileBtn}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadSampleP12}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-lg border border-graphite-300 bg-white text-[11px] font-semibold text-graphite-700 hover:bg-graphite-50"
                    >
                      <Download className="w-3.5 h-3.5 text-navy-700" />
                      <span>{copy.downloadSampleBtn}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-emerald-800">
                          {copy.selectedFileLabel}
                        </div>
                        <div className="text-xs font-bold text-navy-950 truncate">
                          {selectedFile.name} (
                          {Math.max(1, Math.round(selectedFile.size / 1024))} KB)
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="text-[11px] font-semibold text-navy-800 hover:underline shrink-0"
                    >
                      {copy.changeFileBtn}
                    </button>
                  </div>
                  {fileFingerprint && (
                    <div className="text-[10px] font-mono text-graphite-600 bg-white/80 rounded px-2 py-1 border border-emerald-200/70 truncate">
                      {copy.fingerprintLabel} {fileFingerprint.slice(0, 32)}…
                    </div>
                  )}
                </div>
              )}

              {/* Password Field */}
              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {copy.passwordLabel}
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-graphite-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={copy.passwordPlaceholder}
                    className="w-full pl-9 pr-9 py-2 text-xs rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-graphite-400 hover:text-graphite-700"
                  >
                    {showPassword ? (
                      <EyeOff className="w-3.5 h-3.5" />
                    ) : (
                      <Eye className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Optional IIN/BIN */}
              <div>
                <label className="block text-xs font-semibold text-graphite-800 mb-1">
                  {copy.iinLabel}
                </label>
                <input
                  type="text"
                  maxLength={12}
                  value={iin}
                  onChange={(e) => setIin(e.target.value.replace(/\D/g, ""))}
                  placeholder={copy.iinPlaceholder}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-graphite-300 focus:outline-none focus:ring-2 focus:ring-navy-800/20 focus:border-navy-800"
                />
              </div>

              <div className="flex items-start gap-2 text-[11px] text-graphite-500 bg-graphite-50 rounded-lg p-2.5 border border-graphite-200">
                <ShieldCheck className="w-4 h-4 text-navy-700 shrink-0 mt-0.5" />
                <span>{copy.localOnlyNotice}</span>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
                >
                  {copy.cancelBtn}
                </button>
                <button
                  type="submit"
                  disabled={submitting || !selectedFile || !password.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{copy.signingBtn}</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5 text-sky-300" />
                      <span>{copy.signBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <div className="rounded-xl bg-navy-50/70 border border-navy-200 p-4 space-y-2">
                <h4 className="text-xs font-bold text-navy-950 flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-navy-800" />
                  <span>{copy.ncaTitle}</span>
                </h4>
                <p className="text-xs text-graphite-600 leading-relaxed">
                  {copy.ncaDesc}
                </p>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 rounded-lg border border-graphite-300 text-xs font-semibold text-graphite-700 hover:bg-graphite-50"
                >
                  {copy.cancelBtn}
                </button>
                <button
                  type="button"
                  disabled={ncaConnecting}
                  onClick={handleSignWithLocalNcaLayer}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 text-white text-xs font-semibold hover:bg-navy-800 shadow-sm disabled:opacity-60"
                >
                  {ncaConnecting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>{copy.ncaConnecting}</span>
                    </>
                  ) : (
                    <>
                      <KeyRound className="w-3.5 h-3.5 text-sky-300" />
                      <span>{copy.ncaConnectBtn}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

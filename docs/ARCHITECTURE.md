# Архитектура платформы aBRIGADA (MVP)

## 1. Общая схема потоков данных

```text
[Пользователь (ПТО / Прораб / Технадзор)]
        │
        ├──► Дашборд / Реестр (src/app/page.tsx)
        │        └── LocalStorage CRUD (src/lib/storage.ts)
        │
        ├──► Библиотека шаблонов РК (src/app/templates/page.tsx)
        │        └── Метаданные шаблонов (src/data/templates.ts)
        │
        └──► Конструктор документа (src/app/constructor/page.tsx)
                 ├── Левая панель: Форма + Canvas подписи + ЭЦП NCALayer (заглушка)
                 ├── Правая панель: Live Preview A4 (A4DocumentPreview.tsx)
                 ├── AI-запрос ──► POST /api/generate-doc
                 │                     ├── Есть OPENAI_API_KEY ──► OpenAI-совместимая LLM (системный промпт ПТО РК)
                 │                     └── Нет ключа ──► Mock-движок РК (src/data/mockAiResponses.ts)
                 └── Экспорт PDF ──► html2canvas + jsPDF / @media print A4 (src/lib/pdfExport.ts)
```

## 2. Модель данных документа (`ConstructionDocument`)

- `id` — уникальный идентификатор документа
- `number` — регистрационный номер акта (например, `АОСР-2026-014`)
- `templateId` — тип шаблона (`aosr` | `avr` | `structures` | `geodesy`)
- `objectName`, `objectAddress`, `city` — реквизиты строительного объекта
- `date`, `workStartDate`, `workEndDate` — даты акта и производства работ
- `workName` — наименование выполненных работ (основной вход для AI)
- `workDescription`, `materials`, `normativeCompliance`, `nextWorkPermission` — 4 содержательных поля, генерируемые AI и редактируемые пользователем
- `attachments`, `copiesCount` — приложения и число экземпляров
- `status` — статус жизненного цикла (`draft` | `review` | `signed`)
- `participants` — словарь из 4 ролей (`customer`, `contractor`, `techSupervision`, `authorSupervision`), каждая из которых хранит ФИО, должность, организацию, графическую подпись (`signatureDataUrl`) и статус ЭЦП NCALayer (`edsSigned`, `edsSignedAt`, `edsCertificateId`).

## 3. Подготовка к боевой интеграции NCALayer и БД

1. **NCALayer (НУЦ РК):** на этапе MVP используется UI-заглушка в `ParticipantCard.tsx`. Для боевой версии достаточно заменить имитацию в `handleEdsToggle` на WebSocket-клиент к локальному сервису `wss://127.0.0.1:13579/` (`createCAdESFromBase64` / `signXml`) и проверку подписи на бэкенде.
2. **База данных (SQLite/PostgreSQL + Prisma):** весь доступ к хранилищу инкапсулирован в `src/lib/storage.ts`, что позволяет переключить сохранение и чтение на REST API `/api/documents` без переписывания компонентов конструктора.
3. **Локализация RU/KZ:** справочники шаблонов и статусов вынесены в отдельные модули (`src/data/templates.ts`, `src/lib/utils.ts`), что упрощает подключение `next-intl` для добавления казахского языка.

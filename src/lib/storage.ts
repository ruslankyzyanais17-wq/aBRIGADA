import { ConstructionDocument } from "@/types/document";
import { INITIAL_MOCK_DOCUMENTS } from "@/data/mockDocuments";

const STORAGE_KEY = "abrigada_edo_documents_v1";

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function getDocuments(): ConstructionDocument[] {
  if (!isBrowser()) {
    return INITIAL_MOCK_DOCUMENTS;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(INITIAL_MOCK_DOCUMENTS)
      );
      return INITIAL_MOCK_DOCUMENTS;
    }

    const parsed = JSON.parse(raw) as ConstructionDocument[];
    if (!Array.isArray(parsed)) {
      return INITIAL_MOCK_DOCUMENTS;
    }
    return parsed;
  } catch {
    return INITIAL_MOCK_DOCUMENTS;
  }
}

export function getDocumentById(id: string): ConstructionDocument | null {
  const docs = getDocuments();
  return docs.find((doc) => doc.id === id) ?? null;
}

export function saveDocument(doc: ConstructionDocument): ConstructionDocument[] {
  const docs = getDocuments();
  const updatedDoc: ConstructionDocument = {
    ...doc,
    updatedAt: new Date().toISOString(),
  };

  const exists = docs.some((item) => item.id === doc.id);
  const nextDocs = exists
    ? docs.map((item) => (item.id === doc.id ? updatedDoc : item))
    : [updatedDoc, ...docs];

  if (isBrowser()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDocs));
  }

  return nextDocs;
}

export function deleteDocument(id: string): ConstructionDocument[] {
  const docs = getDocuments();
  const nextDocs = docs.filter((item) => item.id !== id);
  if (isBrowser()) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextDocs));
  }
  return nextDocs;
}

export function resetDemoDocuments(): ConstructionDocument[] {
  if (isBrowser()) {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(INITIAL_MOCK_DOCUMENTS)
    );
  }
  return INITIAL_MOCK_DOCUMENTS;
}

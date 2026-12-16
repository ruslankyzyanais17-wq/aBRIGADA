import { DocumentConstructor } from "@/components/constructor/DocumentConstructor";

interface DocumentDetailPageProps {
  params: {
    id: string;
  };
}

export default function DocumentDetailPage({
  params,
}: DocumentDetailPageProps) {
  return <DocumentConstructor documentId={params.id} />;
}

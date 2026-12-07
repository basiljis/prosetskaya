import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/legal-page";
import { marketingConsent } from "@/lib/legal-copy";
export const Route = createFileRoute("/marketing-consent")({ head: () => ({ meta: [
  { title: "Согласие на рекламную рассылку — Юлия Просецкая" }, { name: "description", content: "Согласие на рекламную рассылку в галерее Юлии Просецкой." }, { property: "og:title", content: "Согласие на рекламную рассылку — галерея Юлии Просецкой" }, { property: "og:description", content: "Согласие на рекламную рассылку на сайте художницы." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }), component: () => <LegalPage title="Согласие на рекламную рассылку" sections={marketingConsent} /> });
